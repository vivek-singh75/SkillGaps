import {
    generateInterviewReport ,
    getInterviewReportById , 
    getAllInterviewReports ,
    jobSuggestionByReportId} from "../services/Interview.api"

import { useContext } from "react"
import { InterviewContext } from "../../interview/Interview.context.jsx"


export const useInterview =  () => {
    const context = useContext(InterviewContext);
    
    if(!context){
        throw new Error("useInterview must be in InterviewProvider"); 
    }

    const {loading , setLoading , report ,setReport , 
        reports, setReports , reportId , setReportId} = context

    const generateReport = async (data) => {
        try {
            setLoading(true);

            const response = await generateInterviewReport(data);

            const interviewReport = response.interviewReport;
            
            const reportData = {
                _id: interviewReport._id,
                matchScore: interviewReport.matchScore,
                atsScore: interviewReport.atsScore,    //remove this zero after adding ats score to all reports
                technicalQuestion: interviewReport.technicalQuestion,
                behavioralQuestion: interviewReport.behavioralQuestion,
                skillGap: interviewReport.skillGap,
                preparationPlan: interviewReport.preparationPlan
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

    const getReportById = async (interviewId) =>{

        let response = null
        setReportId(interviewId)
        try{
            setLoading(true)
            response = await getInterviewReportById(interviewId)

            const interviewReport = response.interviewReport;
                const reportData = {
                    _id: interviewReport._id,
                    matchScore: interviewReport.matchScore,
                    atsScore: interviewReport.atsScore,
                    technicalQuestion: interviewReport.technicalQuestion,
                    behavioralQuestion: interviewReport.behavioralQuestion,
                    skillGap: interviewReport.skillGap,
                    preparationPlan: interviewReport.preparationPlan
            };

            setReport(reportData);

            return reportData;
        } catch (error) {
            console.log(error)
        } finally {
            setLoading(false)
        }
    }

    const getReports = async () => {
        setLoading(true);

        try {
            const response = await getAllInterviewReports();

            const interviewReports = response?.interviewReport;
            const userDetails=  response?.userDetails;

            const reportData = interviewReports.map((report) => ({
                _id: report._id,
                matchScore: report.matchScore,
                atsScore: report.atsScore,
                title: report.title,
                user: report.user,
                createdAt: report.createdAt
            }));

            console.log("FULL RESPONSE:", response);
            console.log("USER DETAILS:", response?.userDetails);
            console.log("INTERVIEW REPORT:", response?.interviewReport);

            setReports(reportData);

            return{ 
                reportData ,
                userDetails
            };

        } catch (error) {
            console.log(`error in getReports ${error}`);
             return {
                reportData: [],
                userDetails: null,
                };
        } finally {
            setLoading(false);
        }
    };

    async function handleJobSuggestionByReportId(reportId) {
        try {
            setLoading(true)

            const response = await jobSuggestionByReportId(reportId)

            return response;

        } catch (error) {
            console.log(error)
        } finally{
            setLoading(false)
        }
    }

    return {loading ,
        report, 
        reports ,
        reportId,
        generateReport , 
        getReportById , 
        getReports , 
        handleJobSuggestionByReportId
        }
}