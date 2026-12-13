import { createContext, useState } from "react";


export const InterviewContext = createContext();

export const InterviewProvider = ({ children }) => {
    const [loading, setLoading] = useState(false);
    const [report, setReport] = useState(null);
    const [reports, setReports] = useState(null);
    const [reportId, setReportId] = useState(null)

    return <InterviewContext.Provider value={{loading , setLoading , report ,reports,  setReport , setReports , reportId , setReportId}}>
        {children}
    </InterviewContext.Provider>

}