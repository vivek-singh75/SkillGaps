import { useEffect, useState } from "react";
import "../../../style/JobSuggestionsPage.scss";
import { useInterview } from "../hooks/useInterview.js";

const JobSuggestionsPage = () => {
  const { loading, reportId, handleJobSuggestionByReportId } = useInterview();
  const [jobsData, setJobsData] = useState([]);
  const [error, setError] = useState(null);
  const [isFetching, setIsFetching] = useState(false);
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);

  useEffect(() => {
    if (!reportId) return;

    let ignore = false;

    const fetchData = async () => {
      setIsFetching(true);
      setError(null);
      try {
        const res = await handleJobSuggestionByReportId(reportId);
        if (ignore) return;
        const list = Array.isArray(res) ? res : res?.jobsData || [];
        setJobsData(list);
      } catch (err) {
        if (!ignore) {
          console.log(err);
          setError(err?.message || "Failed to load jobs");
        }
      } finally {
        if (!ignore) {
          setIsFetching(false);
          setHasLoadedOnce(true);
        }
      }
    };

    fetchData();

    return () => {
      ignore = true;
    };
  }, [reportId]);

  const showLoading = loading || isFetching || (!reportId && !hasLoadedOnce && jobsData.length === 0 && !error);

  return (
    <section className="sg-jobs-page">
      <div className="sg-jobs-container">
        <header className="sg-jobs-header">
          <div className="sg-pill-badge">
            <span className="sg-pill-dot" />
            Suggested Jobs
          </div>
          <h1 className="sg-jobs-title">
            Suggested <span className="sg-jobs-title-accent">Jobs.</span>
          </h1>
          <p className="sg-jobs-subtitle">
            Jobs matched to your resume profile.
          </p>
        </header>

        {showLoading && <p className="sg-state-text">Loading jobs...</p>}
        {!showLoading && error && <p className="sg-state-text">{error}</p>}
        {!showLoading && !error && hasLoadedOnce && jobsData.length === 0 && (
          <p className="sg-state-text">No jobs found.</p>
        )}

        {!showLoading && !error && jobsData.length > 0 && (
          <div className="sg-jobs-list">
            {jobsData.map((job) => {
              const shortDesc = job.description
                ? job.description.replace(/\s+/g, " ").trim().slice(0, 110) +
                  (job.description.length > 110 ? "..." : "")
                : "";

              return (
                <div key={job.jobId} className="sg-job-row">
                  <div className="sg-job-main">
                    <div>
                      <h2 className="sg-job-title">{job.title}</h2>
                      <p className="sg-job-company">{job.company}</p>

                      <div className="sg-job-meta">
                        <span>{job.experience}</span>
                        <span>•</span>
                        <span>{job.location || "Remote / India"}</span>
                      </div>

                      {shortDesc && <p className="sg-job-snippet">{shortDesc}</p>}
                    </div>

                    <div className="sg-company-avatar">
                      {(job.company || "J").charAt(0).toUpperCase()}
                    </div>
                  </div>

                  <div className="sg-job-bottom">
                    <span className="sg-job-date">
                      {job.postedAt
                        ? new Date(job.postedAt).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })
                        : "Recently posted"}
                    </span>
                    {job.applyLink && (
                      <a
                        href={job.applyLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="sg-apply-btn"
                      >
                        Apply
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};

export default JobSuggestionsPage;