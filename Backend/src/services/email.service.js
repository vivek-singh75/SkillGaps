const { BrevoClient } = require("@getbrevo/brevo");
const AppError = require("../utils/AppError")

const brevo = new BrevoClient({
    apiKey: process.env.BREVO_API_KEY
});

async function sendVerificationEmail(email, token) {
    if (!email || typeof email !== "string" || !email.trim() || !token) {
        throw new AppError("Recipient email and verification token are required", 400);
    }

    if (!process.env.EMAIL_FROM || !process.env.FRONTEND_URL) {
        throw new AppError(
            "EMAIL_FROM and FRONTEND_URL environment variables must be configured",
            500
        );
    }

    const cleanFrontendUrl = process.env.FRONTEND_URL.replace(/\/+$/, "");
    const verificationUrl = `${cleanFrontendUrl}/#/verify-email?token=${encodeURIComponent(token)}`;

    try {
        await brevo.transactionalEmails.sendTransacEmail({
            sender: {
                email: process.env.EMAIL_FROM,
                name: "SkillGaps"
            },
            to: [
                {
                    email: email.trim().toLowerCase()
                }
            ],
            subject: "Verify your SkillGaps account",
            htmlContent: `
                <html>
                    <body>
                        <h2>Welcome to SkillGaps 👋</h2>

                        <p>Please verify your email address.</p>

                        <p>
                            <a
                                href="${verificationUrl}"
                                style="
                                    display:inline-block;
                                    padding:12px 20px;
                                    background:#6366f1;
                                    color:white;
                                    text-decoration:none;
                                    border-radius:6px;
                                "
                            >
                                Verify Email
                            </a>
                        </p>

                        <p>
                            This link will expire in 15 minutes.
                        </p>
                    </body>
                </html>
            `
        });
    } catch (error) {
        if (error instanceof AppError) {
            throw error;
        }
        throw new AppError(
            error?.message || "Failed to send verification email via Brevo",
            502
        );
    }
}


async function sendOTP(userEmail, otp) {
    if (!userEmail || !otp) {
        throw new AppError("Recipient email and OTP are required", 400);
    }

    if (!process.env.EMAIL_FROM) {
        throw new AppError("Sender email (EMAIL_FROM) is not configured", 500);
    }

    try {
        await brevo.transactionalEmails.sendTransacEmail({
            sender: {
                email: process.env.EMAIL_FROM,
                name: "SkillGaps"
            },
            to: [{
                email: userEmail.trim().toLowerCase()
            }],
            subject: "Reset Password OTP",
            htmlContent: `
            <html>
            <body style="font-family: Arial; color: #333;">
                <h2>SkillGaps - Password Reset</h2>
                <p>Your OTP for resetting your password is:</p>
                <h1 style="color: #2563eb; letter-spacing: 5px;">${otp}</h1>
                <p>This OTP is valid for 5 minutes.</p>
                <p>Do not share this OTP with anyone.</p>
                <p>If you didn't request this, ignore this email.</p>
                <p>Regards,<br>Team SkillGaps</p>
            </body>
            </html>
            `
        });
    } catch (error) {
        if (error instanceof AppError) {
            throw error;
        }
        throw new AppError(
            error?.message || "Failed to send OTP email via Brevo",
            502
        );
    }
}


module.exports = {
    sendVerificationEmail,
    sendOTP
};