const { PDFParse } = require("pdf-parse");
const { generateInterviewReport } = require("../services/ai.services");
const interviewReportModel = require("../models/interviewReport.model");
const userModel = require("../models/userModel");
const AppError = require("../utils/AppError")


async function interviewController(req, res, next) {
  let parser;

  try {
    const resumeFile = req.file;

    if (!resumeFile || !resumeFile.buffer) {
      return next(new AppError("Resume PDF file is required", 400));
    }

    const { jobDescription } = req.body;
    let { selfDescription } = req.body;

    if (!jobDescription || !jobDescription.trim()) {
      return next(new AppError("Job description is required", 400));
    }

    if (!req.user?.userId) {
      return next(new AppError("Unauthorized: user not found", 401));
    }

    parser = new PDFParse({
      data: resumeFile.buffer,
    });

    const pdfData = await parser.getText();
    const resumeContent = pdfData?.text?.trim();

    if (!resumeContent) {
      return next(new AppError("Could not extract text from the uploaded PDF", 400));
    }

    selfDescription = selfDescription || "take all information from resume";

    const interviewReportByAi = await generateInterviewReport({
      resume: resumeContent,
      selfDescription,
      jobDescription,
    });

    const interviewReport = await interviewReportModel.create({
      user: req.user.userId,
      resume: resumeContent,
      selfDescription,
      jobDescription,
      ...interviewReportByAi,
    });

    return res.status(201).json({
      success: true,
      message: "Interview report generated successfully",
      interviewReport,
    });
  } catch (error) {
    return next(error);
  } finally {
    if (parser) {
      await parser.destroy().catch(() => {});
    }
  }
}

async function getInterviewReportById(req, res, next) {
    try {
        const { interviewId } = req.params;

        if (!interviewId) {
            return next(new AppError("Interview ID is required", 400));
        }

        if (!req.user?.userId) {
            return next(new AppError("Unauthorized: user not found", 401));
        }

        const interviewReport = await interviewReportModel.findOne({
            _id: interviewId,
            user: req.user.userId
        });

        if (!interviewReport) {
            return next(new AppError("No interview report found", 404));
        }

        return res.status(200).json({
            success: true,
            message: "Interview report fetched",
            interviewReport
        });
    } catch (error) {
        return next(error);
    }
}
 
async function getAllInterviewReportBy(req, res, next) {
  try {
    const userId = req.user?.userId;

    if (!userId) {
      return next(new AppError("Unauthorized: user not found", 401));
    }

    const [interviewReport, userDetails] = await Promise.all([
      interviewReportModel
        .find({ user: userId })
        .sort({ createdAt: -1 })
        .select(
          "-resume -selfDescription -jobDescription -__v -technicalQuestion -behavioralQuestion -skillGap -preparationPlan"
        ),
      userModel.findById(userId).select("_id username"),
    ]);

    if (!userDetails) {
      return next(new AppError("User not found", 404));
    }

    return res.status(200).json({
      success: true,
      message: "Interview report fetched successfully",
      userDetails,
      interviewReport,
    });
  } catch (error) {
    return next(error);
  }
}


module.exports= { 
    interviewController, 
    getInterviewReportById,
    getAllInterviewReportBy

}