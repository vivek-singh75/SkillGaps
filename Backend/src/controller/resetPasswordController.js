
const userModel = require("../models/userModel");
const resetPasswordModel = require("../models/resetPasswordModel");
const { sendOTP } = require("../services/email.service");

const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const AppError = require("../utils/AppError");



// Common function: Generate and save OTP
async function generateAndSendOTP(user) {
    if (!user?._id || !user?.email) {
        throw new AppError("Valid user details are required to send OTP", 400);
    }

    const otp = crypto.randomInt(1000, 10000).toString();
    const otpHash = await bcrypt.hash(otp, 10);
    const expireAt = new Date(Date.now() + 5 * 60 * 1000);

    await resetPasswordModel.findOneAndUpdate(
        { userId: user._id },
        {
            $set: {
                email: user.email.toLowerCase(),
                otpHash,
                expireAt,
                attempt: 0,
                verified: false,
                resetTokenHash: null,
                resetTokenExpireAt: null,
            },
        },
        {
            new: true,
            upsert: true,
            setDefaultsOnInsert: true,
        }
    );

    await sendOTP(user.email, otp);
}

// 1. Verify Email / Send OTP
async function verifyEmail(req, res, next) {
    try {
        const { email } = req.body;

        if (!email || typeof email !== "string" || !email.trim()) {
            return next(new AppError("Email not provided", 400));
        }

        const normalizedEmail = email.trim().toLowerCase();
        const user = await userModel.findOne({ email: normalizedEmail });

        // Generic response to avoid email enumeration
        if (!user) {
            return res.status(200).json({
                success: true,
                message: "If the account exists, an OTP will be sent."
            });
        }

        await generateAndSendOTP(user);

        return res.status(200).json({
            success: true,
            message: "OTP sent successfully"
        });
    } catch (error) {
        return next(error);
    }
}


// 2. Verify OTP
async function verifyOTP(req, res, next) {
    try {
        const { otp, email } = req.body;

        if (!otp || !email || typeof email !== "string" || !email.trim()) {
            return next(new AppError("Email and OTP are required", 400));
        }

        const normalizedEmail = email.trim().toLowerCase();
        const otpData = await resetPasswordModel.findOne({ email: normalizedEmail });

        if (!otpData) {
            return next(new AppError("Invalid or expired OTP", 400));
        }

        // Check OTP state before bcrypt comparison
        if (
            otpData.verified ||
            !otpData.otpHash ||
            !otpData.expireAt ||
            otpData.expireAt <= new Date()
        ) {
            return next(new AppError("Invalid or expired OTP", 401));
        }

        if (otpData.attempt >= 5) {
            return next(
                new AppError("Maximum attempts reached. Please resend OTP.", 429)
            );
        }

        const isOtpCorrect = await bcrypt.compare(
            otp.toString().trim(),
            otpData.otpHash
        );

        // Incorrect OTP: increment attempt in one query
        if (!isOtpCorrect) {
            const failedAttempt = await resetPasswordModel.findOneAndUpdate(
                {
                    _id: otpData._id,
                    verified: false,
                    expireAt: { $gt: new Date() },
                    attempt: { $lt: 5 }
                },
                {
                    $inc: { attempt: 1 }
                },
                { new: true }
            );

            if (!failedAttempt) {
                return next(
                    new AppError(
                        "Maximum attempts reached or OTP expired. Please resend OTP.",
                        429
                    )
                );
            }

            const isMaxReached = failedAttempt.attempt >= 5;
            return next(
                new AppError(
                    isMaxReached
                        ? "Maximum attempts reached. Please resend OTP."
                        : "Incorrect OTP",
                    isMaxReached ? 429 : 401
                )
            );
        }

        // Correct OTP: generate reset token
        const resetToken = crypto.randomBytes(32).toString("hex");

        const resetTokenHash = crypto
            .createHash("sha256")
            .update(resetToken)
            .digest("hex");

        const resetTokenExpireAt = new Date(
            Date.now() + 10 * 60 * 1000
        );

        // One atomic update
        const afterUpdate = await resetPasswordModel.findOneAndUpdate(
            {
                _id: otpData._id,
                verified: false,
                expireAt: { $gt: new Date() },
                attempt: { $lt: 5 }
            },
            {
                $set: {
                    verified: true,
                    otpHash: null,
                    resetTokenHash,
                    resetTokenExpireAt,
                    expireAt: resetTokenExpireAt
                }
            },
            { new: true }
        );

        if (!afterUpdate) {
            return next(new AppError("OTP is invalid or expired", 401));
        }

        return res.status(200).json({
            success: true,
            message: "OTP verification successful",
            resetToken
        });
    } catch (error) {
        return next(error);
    }
}


// 3. Resend OTP
async function resendOTP(req, res, next) {
    try {
        const { email } = req.body;

        if (!email || typeof email !== "string" || !email.trim()) {
            return next(new AppError("Email not provided", 400));
        }

        const normalizedEmail = email.trim().toLowerCase();
        const user = await userModel.findOne({ email: normalizedEmail });

        if (!user) {
            return res.status(200).json({
                success: true,
                message: "If the account exists, an OTP will be sent."
            });
        }

        // Replace old OTP with new OTP
        await generateAndSendOTP(user);

        return res.status(200).json({
            success: true,
            message: "New OTP sent successfully"
        });
    } catch (error) {
        return next(error);
    }
}


async function updatePasswordController(req, res, next) {
    try {
        const { resetToken, email, newPassword } = req.body;

        if (!resetToken || !email || !newPassword || typeof email !== "string" || !email.trim()) {
            return next(
                new AppError("Token or Email or Password is not Received", 400)
            );
        }

        const normalizedEmail = email.trim().toLowerCase();
        const resetPassword = await resetPasswordModel.findOne({ email: normalizedEmail });

        if (!resetPassword || !resetPassword.verified || !resetPassword.resetTokenHash) {
            return next(
                new AppError("Token is Expired or Invalid", 400)
            );
        }

        if (
            resetPassword.resetTokenExpireAt &&
            resetPassword.resetTokenExpireAt <= new Date()
        ) {
            return next(
                new AppError("Token is Expired or Invalid", 401)
            );
        }

        const resetTokenHash = crypto
            .createHash("sha256")
            .update(resetToken.toString().trim())
            .digest("hex");

        const isTokenIsValid = resetTokenHash === resetPassword.resetTokenHash;

        if (!isTokenIsValid) {
            return next(
                new AppError("Token is Invalid", 401)
            );
        }

        const passwordhash = await bcrypt.hash(newPassword, 10);

        const updatePassword = await userModel.findOneAndUpdate(
            { email: normalizedEmail },
            {
                $set: {
                    password: passwordhash
                }
            },
            { new: true }
        );

        if (!updatePassword) {
            return next(
                new AppError("Password Updation Failed", 404)
            );
        }

        await resetPasswordModel.deleteOne({ _id: resetPassword._id });

        return res.status(200).json({
            success: true,
            message: "Password Change Successful"
        });
    } catch (error) {
        return next(error);
    }
}



module.exports = {
    verifyEmail,
    verifyOTP,
    resendOTP,
    updatePasswordController
};
