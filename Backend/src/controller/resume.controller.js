const interviewReportModel = require("../models/interviewReport.model");

const { generateTargetedResume } = require("../services/ai.services");
const AppError = require("../utils/AppError")


async function generateResumeController(req, res, next) {
    try {
        const userId = req.user?.userId;

        if (!userId) {
            return next(new AppError("Unauthorized: user not found", 401));
        }

        // Get user's latest interview report
        const interviewReport = await interviewReportModel
            .findOne({ user: userId })
            .sort({ createdAt: -1 });

        if (!interviewReport) {
            return next(new AppError("Interview report not found", 404));
        }

        const {
            resume,
            jobDescription,
            selfDescription
        } = interviewReport;

        if (!resume || !jobDescription || !selfDescription) {
            return next(
                new AppError("Required interview data is missing", 400)
            );
        }

        const {
            pdfBuffer
        } = await generateTargetedResume({
            resume,
            jobDescription,
            selfDescription
        });

        if (!pdfBuffer) {
            return next(
                new AppError("Failed to generate PDF buffer", 500)
            );
        }

        res.set({
            "Content-Type": "application/pdf",
            "Content-Disposition": "attachment; filename=targeted-resume.pdf"
        });

        return res.status(200).send(pdfBuffer);
    } catch (error) {
        return next(error);
    }
}


module.exports = {
    generateResumeController
};