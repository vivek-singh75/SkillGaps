const mongoose = require("mongoose")
const userModel = require('../models/userModel');
const tokenBlackListModel =  require("../models/blacklist.model");
const interviewReportModel = require("../models/interviewReport.model")
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const config = require("../config/config");
const crypto = require("crypto");
const { sendVerificationEmail } = require("../services/email.service");
const AppError = require("../utils/AppError")

/**
 * 
 * @name registerUserController
 * @api  /api/auth/register
 * @action this api is used to register new user 
 */

async function registerUserController(req, res) {
    try {
        const { username, email, password } = req.body;

        if (!username || !email || !password) {
            return next(new AppError("Enter All Details", 400));
        }

        const existingUser = await userModel.findOne({
            $or: [{ username }, { email }]
        });

        if (existingUser) {

            // User exists but has not verified email
            if (!existingUser.isVerified) {
                return next(new AppError("Account Already Exists But Email is Not verified", 400));
            }

            // User exists and is already verified
            return next(new AppError("User Allready Exist", 409));
        }

        const hash = await bcrypt.hash(password, 10);

        // Generate verification token
        const verificationToken = crypto
            .randomBytes(32)
            .toString("hex");

        const user = await userModel.create({
            username,
            email,
            password: hash,

            isVerified: false,

            verificationToken,

            verificationTokenExpires:
                new Date(Date.now() + 15 * 60 * 1000),

            verificationExpiresAt:
                new Date(Date.now() + 24 * 60 * 60 * 1000),

            resendCount: 0,
            lastResendAt: null
        });

        // Send verification email
        await sendVerificationEmail(
            user.email,
            verificationToken
        );

        return res.status(201).json({
            message: "Account Created. Please Check Your Email and verify email.",
            needsVerification: true,
            user: {
                userId: user._id,
                username: user.username,
                email: user.email
            }
        });

    } catch (error) {

        console.error("Register error:", error);

        return next(error)
    }
}


async function resendEmailController(req, res, next) {
    let remainingSeconds = 0;

    try {
        const { email } = req.body;

        if (!email) {
            return next(new AppError("Email is required", 400));
        }

        const user = await userModel.findOne({ email });

        if (!user) {
            return next(new AppError("Account not found", 404));
        }

        // =========================
        // ALREADY VERIFIED
        // =========================

        if (user.isVerified) {
            return next(new AppError("Email is already verified", 400));
        }

        // =========================
        // MAXIMUM 3 RESENDS
        // =========================

        if (user.resendCount >= 3) {
            return next(
                new AppError(
                    "You have reached the maximum resend limit. Please try again later.",
                    429
                )
            );
        }

        // =========================
        // 1 MINUTE COOLDOWN
        // =========================

        if (user.lastResendAt) {
            const oneMinute = 60 * 1000;
            const timePassed = Date.now() - new Date(user.lastResendAt).getTime();

            if (timePassed < oneMinute) {
                remainingSeconds = Math.ceil((oneMinute - timePassed) / 1000);

                const err = new AppError(
                    `Please wait ${remainingSeconds} seconds before requesting another email.`,
                    429
                );
                err.remainingSeconds = remainingSeconds;
                err.remainingResends = Math.max(0, 3 - (user.resendCount || 0));

                return next(err);
            }
        }

        // =========================
        // GENERATE NEW TOKEN
        // =========================

        const verificationToken = crypto.randomBytes(32).toString("hex");

        user.verificationToken = verificationToken;
        user.verificationTokenExpires = new Date(Date.now() + 15 * 60 * 1000);

        user.resendCount = (user.resendCount || 0) + 1;
        user.lastResendAt = new Date();

        await user.save();

        // =========================
        // SEND EMAIL
        // =========================

        await sendVerificationEmail(user.email, verificationToken);

        return res.status(200).json({
            success: true,
            message: "Verification email sent successfully.",
            remainingResends: Math.max(0, 3 - user.resendCount),
            cooldownSeconds: 60
        });
    } catch (error) {
        return next(error);
    }
}


async function verifyEmailController(req, res, next) {

    try {

        const { token } = req.query;

        if (!token) {
            return next(new AppError("Verification token is missing", 400));
        }

        const user = await userModel.findOne({
            verificationToken: token,
            verificationTokenExpires: {
                $gt: new Date()
            }
        });

        if (!user) {
            return next(new AppError("Invalid or expired verification link", 400));
        }

        // Verify user
        user.isVerified = true;

        // Remove verification data
        user.verificationToken = undefined;
        user.verificationTokenExpires = undefined;

        // Cancel 24-hour auto deletion
        user.verificationExpiresAt = undefined;

        await user.save();

        return res.status(200).json({
            success: true,
            message: "Email verified successfully"
        });

    } catch (error) {
        return next(error);
    }
}


async function loginController(req, res, next) {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return next(new AppError("Email and password are required", 400));
        }

        const user = await userModel.findOne({ email });

        if (!user) {
            return next(new AppError("User does not exist", 404));
        }

        const isPasswordValid = await bcrypt.compare(password, user.password);

        if (!isPasswordValid) {
            return next(new AppError("Password is invalid", 401));
        }

        const token = jwt.sign(
            {
                userId: user._id
            },
            config.JWT_KEY,
            {
                expiresIn: "15d"
            }
        );

        res.cookie("token", token, {
            httpOnly: true,
            secure: true,
            sameSite: "none",
            path: "/",
            maxAge: 15 * 24 * 60 * 60 * 1000
        });

        return res.status(200).json({
            success: true,
            message: "User logged in successfully",
            user: {
                id: user._id,
                username: user.username,
                email: user.email
            }
        });
    } catch (error) {
        return next(error);
    }
}

async function logoutController(req, res, next) {
    try {
        const token = req.cookies?.token;

        if (!token) {
            return next(new AppError("User is not logged in", 401));
        }

        await tokenBlackListModel.create({
            token
        });

        res.clearCookie("token", {
            httpOnly: true,
            secure: true,
            sameSite: "none",
            path: "/"
        });

        return res.status(200).json({
            success: true,
            message: "Logout successful"
        });
    } catch (error) {
        return next(error);
    }
}


async function getMe(req, res, next) {
    try {
        const token = req.cookies?.token;

        // No token = not logged in
        if (!token) {
            return res.status(200).json({
                success: true,
                user: null
            });
        }

        // Check blacklist
        const isBlacklisted = await tokenBlackListModel.findOne({
            token
        });

        if (isBlacklisted) {
            return res.status(200).json({
                success: true,
                user: null
            });
        }

        // Verify token
        const decoded = jwt.verify(token, config.JWT_KEY);

        // Find user
        const user = await userModel.findById(decoded.userId)
            .select("-password");

        if (!user) {
            return res.status(200).json({
                success: true,
                user: null
            });
        }

        return res.status(200).json({
            success: true,
            user
        });

    } catch (error) {
        // Expired / invalid JWT ko graceful { user: null } hi rakha hai
        if (error.name === "JsonWebTokenError" || error.name === "TokenExpiredError") {
            return res.status(200).json({
                success: true,
                user: null
            });
        }

        // Baaki unexpected DB/server errors centralized errorMiddleware ko bhejein
        return next(error);
    }
}

async function updateUserDetails(req, res, next) {
  try {
    const userId = req.user.userId;

    const { username, email } = req.body;

    const user = await userModel.findById(userId);

    if (!user) {
      return next(new AppError("User not found", 404));
    }

    // Email change ho raha hai
    if (email && email.toLowerCase() !== user.email) {
      const existingUser = await userModel.findOne({
        email: email.toLowerCase(),
        _id: { $ne: userId },
      });

      if (existingUser) {
        return next(
          new AppError("Email is already registered with another account", 409)
        );
      }
    }

    user.username = username ?? user.username;
    user.email = email ? email.toLowerCase() : user.email;

    await user.save();

    return res.status(200).json({
      success: true,
      message: "User details updated successfully",
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
      },
    });
  } catch (error) {
    return next(error);
  }
}


async function updateUserpassword(req, res, next) {
    try {
        const user = req.user;
        const { newPassword, currentPassword, confirmPassword } = req.body;

        if (!user || !user.userId) {
            return next(new AppError("Unauthorized: user details not available", 401));
        }

        if (!currentPassword || !newPassword || !confirmPassword) {
            return next(
                new AppError("Current password, new password, and confirm password are required", 400)
            );
        }

        if (newPassword !== confirmPassword) {
            return next(
                new AppError("New password and confirm password do not match", 400)
            );
        }

        const userDetails = await userModel.findById(user.userId);

        if (!userDetails) {
            return next(new AppError("User not found", 404));
        }

        const isCurrentPasswordValid = await bcrypt.compare(
            currentPassword,
            userDetails.password
        );

        if (!isCurrentPasswordValid) {
            return next(new AppError("Current password is invalid", 401));
        }

        const hashedPassword = await bcrypt.hash(newPassword, 10);

        await userModel.findByIdAndUpdate(user.userId, {
            password: hashedPassword
        });

        return res.status(200).json({
            success: true,
            message: "Password changed successfully"
        });
    } catch (error) {
        return next(error);
    }
}


async function deleteAccController(req, res, next) {
    try {
        const user = req.user?.userId;
        const { password } = req.body;

        if (!user) {
            return next(new AppError("User not available", 401));
        }

        if (!password) {
            return next(new AppError("Please enter your password", 400));
        }

        const userDetails = await userModel.findById(user);

        if (!userDetails) {
            return next(new AppError("User details not found", 404));
        }

        const isCurrentPasswordValid = await bcrypt.compare(
            password,
            userDetails.password
        );

        if (!isCurrentPasswordValid) {
            return next(new AppError("Password is invalid or incorrect", 401));
        }

        /*=====================================
          MongoDB Transaction
        =====================================*/

        const session = await mongoose.startSession();

        try {
            session.startTransaction();

            // Delete all interview reports
            await interviewReportModel.deleteMany(
                { user: user },
                { session }
            );

            // Delete user
            await userModel.findByIdAndDelete(
                user,
                { session }
            );

            // Commit transaction
            await session.commitTransaction();
        } catch (error) {
            // Rollback everything
            await session.abortTransaction();

            // Send error to outer catch
            throw error;
        } finally {
            session.endSession();
        }

        return res.status(200).json({
            success: true,
            message: "Account deleted successfully"
        });
    } catch (error) {
        return next(error);
    }
}







module.exports = {
    registerUserController,
    resendEmailController,
    verifyEmailController,
    loginController,
    logoutController,
    getMe,
    deleteAccController,
    updateUserDetails,
    updateUserpassword
}