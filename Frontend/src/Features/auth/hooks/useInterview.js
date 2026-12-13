import {
  generateInterviewReport,
  getInterviewReportById,
  getAllInterviewReports,
  jobSuggestionByReportId,
} from "../services/Interview.api";

import { useContext } from "react";
import { InterviewContext } from "../../interview/Interview.context.jsx";

export const useInterview = () => {
  const context = useContext(InterviewContext);

  if (!context) {
    throw new Error("useInterview must be in InterviewProvider");
  }

  const {
    loading,
    setLoading,
    report,
    setReport,
    reports,
    setReports,
    reportId,
    setReportId,
  } = context;

  const generateReport = async (data) => {
    try {
      setLoading(true);

      const response = await generateInterviewReport(data);

      const interviewReport = response.interviewReport;

      const reportData = {
        _id: interviewReport._id,
        matchScore: interviewReport.matchScore,
        atsScore: interviewReport.atsScore, // remove this zero after adding ats score to all reports
        technicalQuestion: interviewReport.technicalQuestion,
        behavioralQuestion: interviewReport.behavioralQuestion,
        skillGap: interviewReport.skillGap,
        preparationPlan: interviewReport.preparationPlan,
      };

      setReport(reportData);

      return reportData;
    } catch (error) {
      console.error("Generate interview report error:", error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const getReportById = async (interviewId) => {
    setReportId(interviewId);
    setLoading(true);

    try {
      const response = await getInterviewReportById(interviewId);

      const interviewReport = response.interviewReport;
      const reportData = {
        _id: interviewReport._id,
        matchScore: interviewReport.matchScore,
        atsScore: interviewReport.atsScore,
        technicalQuestion: interviewReport.technicalQuestion,
        behavioralQuestion: interviewReport.behavioralQuestion,
        skillGap: interviewReport.skillGap,
        preparationPlan: interviewReport.preparationPlan,
      };

      setReport(reportData);

      return reportData;
    } catch (error) {
      console.error("Get report by ID error:", error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const getReports = async () => {
    setLoading(true);

    try {
      const response = await getAllInterviewReports();

      const interviewReports = response?.interviewReport;
      const userDetails = response?.userDetails || null;

      const reportData = Array.isArray(interviewReports)
        ? interviewReports.map((item) => ({
            _id: item._id,
            matchScore: item.matchScore,
            atsScore: item.atsScore,
            title: item.title,
            user: item.user,
            createdAt: item.createdAt,
          }))
        : [];

      console.log("FULL RESPONSE:", response);
      console.log("USER DETAILS:", response?.userDetails);
      console.log("INTERVIEW REPORT:", response?.interviewReport);

      setReports(reportData);

      return {
        reportData,
        userDetails,
      };
    } catch (error) {
      console.error("Error in getReports:", error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  async function handleJobSuggestionByReportId(targetReportId , targetPage) {
    setLoading(true);

    try {
      const response = await jobSuggestionByReportId(targetReportId , targetPage);
      return response;
    } catch (error) {
      console.error("Job suggestion error:", error);
      throw error;
    } finally {
      setLoading(false);
    }
  }

  return {
    loading,
    report,
    reports,
    reportId,
    generateReport,
    getReportById,
    getReports,
    handleJobSuggestionByReportId,
  };
};