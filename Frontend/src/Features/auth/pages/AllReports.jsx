import React, { useEffect, useState } from "react";
import "../../../style/AllReport.scss";
import { useInterview } from "../hooks/useInterview";
import { useNavigate } from "react-router-dom";
import Loading from "../components/loadingAnimation/Loading";

const getErrorMessage = (error, fallback) => {
  return (
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    error?.message ||
    fallback
  );
};

const AllReports = () => {
  const { loading, getReports } = useInterview();
  const navigate = useNavigate();

  const [reports, setReports] = useState([]);
  const [userDetails, setUserDetails] = useState(null);
  const [pageError, setPageError] = useState("");
  const [isFetching, setIsFetching] = useState(true);

  const loadReports = async (isCancelled = () => false) => {
    setIsFetching(true);
    setPageError("");

    try {
      const data = await getReports();
      if (isCancelled()) return;

      setReports(data?.reportData || []);
      setUserDetails(data?.userDetails || null);
    } catch (error) {
      if (!isCancelled()) {
        console.error("getReports failed:", error);
        setReports([]);
        setUserDetails(null);
        setPageError(
          getErrorMessage(
            error,
            "Failed to load your interview reports. Please try again."
          )
        );
      }
    } finally {
      if (!isCancelled()) {
        setIsFetching(false);
      }
    }
  };

  useEffect(() => {
    let ignore = false;
    loadReports(() => ignore);

    return () => {
      ignore = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleViewReport = (reportId) => {
    if (!reportId) {
      setPageError("Report ID is not available.");
      return;
    }

    navigate(`/interview/${reportId}`);
  };

  if (loading || isFetching) {
    return (
      <main>
        <Loading />
      </main>
    );
  }

  return (
    <div className="outer_box">
      <div className="header">
        <h2 className="Head">Your All Reports</h2>

        <p className="sub_heading">
          View and manage your previous interview reports
        </p>
      </div>

      {pageError && (
        <div
          role="alert"
          style={{
            maxWidth: "600px",
            margin: "20px auto",
            padding: "14px 18px",
            borderRadius: "8px",
            border: "1px solid #f5c2c7",
            backgroundColor: "#f8d7da",
            color: "#842029",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "12px",
          }}
        >
          <span>{pageError}</span>
          <button
            type="button"
            className="view_btn"
            onClick={() => loadReports()}
          >
            Try Again
          </button>
        </div>
      )}

      {!pageError && reports.length === 0 && (
        <div style={{ textAlign: "center", padding: "32px 16px" }}>
          <p>You don&apos;t have any interview reports yet.</p>
          <button
            type="button"
            className="view_btn"
            style={{ marginTop: "12px" }}
            onClick={() => navigate("/generate-Report")}
          >
            Generate Your First Report
          </button>
        </div>
      )}

      {!pageError && reports.length > 0 && (
        <div className="reports_container">
          {reports.map((report) => (
            <div className="inner_box" key={report._id}>
              <div className="report_info">
                <div className="namedate">
                  <h3 className="name">{userDetails?.username}</h3>

                  <p className="createdAt">
                    Created At <br />
                    <span>
                      {new Date(report.createdAt).toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </span>
                  </p>
                </div>

                <div className="title">{report.title}</div>
              </div>

              <div className="score_box">
                <span className="score_label">Match Score</span>

                <span className="score">{report.matchScore}%</span>
              </div>

              <button
                type="button"
                className="view_btn"
                onClick={() => handleViewReport(report._id)}
              >
                View Report
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AllReports;