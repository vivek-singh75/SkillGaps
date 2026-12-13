import { useEffect, useState } from "react";
import "../../../style/JobSuggestionsPage.scss";
import { useInterview } from "../hooks/useInterview.js";

const extractErrorMessage = (err, fallback = "Failed to load jobs") => {
  return (
    err?.response?.data?.message ||
    err?.response?.data?.error ||
    err?.message ||
    fallback
  );
};

const extractJobsList = (res) => {
  if (Array.isArray(res)) return res;
  if (Array.isArray(res?.jobsData)) return res.jobsData;
  if (Array.isArray(res?.jobsData?.jobs)) return res.jobsData.jobs;
  if (Array.isArray(res?.jobs)) return res.jobs;
  return [];
};

const extractPaginationMeta = (res, currentPage, listLength) => {
  const meta = res?.pagination || res?.jobsData?.pagination || {};
  const totalPages =
    Number(
      res?.totalPages ??
        res?.jobsData?.totalPages ??
        meta?.totalPages ??
        0
    ) || 0;

  const explicitHasNext =
    typeof (res?.hasNextPage ?? res?.hasMore ?? meta?.hasNextPage ?? meta?.hasMore) ===
    "boolean"
      ? Boolean(res?.hasNextPage ?? res?.hasMore ?? meta?.hasNextPage ?? meta?.hasMore)
      : null;

  const hasNextPage =
    explicitHasNext !== null
      ? explicitHasNext
      : totalPages > 0
        ? currentPage < totalPages
        : listLength > 0;

  return { totalPages, hasNextPage };
};

const JobSuggestionsPage = () => {
  const { loading, reportId, handleJobSuggestionByReportId } = useInterview();
  const [jobsData, setJobsData] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [hasNextPage, setHasNextPage] = useState(true);
  const [error, setError] = useState("");
  const [isFetching, setIsFetching] = useState(false);
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);
  

  const loadJobs = async (targetReportId, targetPage = 1, isCancelled = () => false) => {
    if (!targetReportId) return;

    setIsFetching(true);
    setError("");

    try {
      const res = await handleJobSuggestionByReportId(targetReportId, targetPage);
      if (isCancelled()) return;

      const list = extractJobsList(res);
      const pagination = extractPaginationMeta(res, targetPage, list.length);

      setJobsData(list);
      setTotalPages(pagination.totalPages);
      setHasNextPage(pagination.hasNextPage);
    } catch (err) {
      if (!isCancelled()) {
        console.error("Error fetching job suggestions:", err);
        setError(extractErrorMessage(err, "Failed to load jobs"));
      }
    } finally {
      if (!isCancelled()) {
        setIsFetching(false);
        setHasLoadedOnce(true);
      }
    }
  };

  useEffect(() => {
    setPage(1);
  }, [reportId]);

  useEffect(() => {
    if (!reportId) return;

    let ignore = false;
    loadJobs(reportId, page, () => ignore);

    return () => {
      ignore = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reportId, page]);

  const handlePrevPage = () => {
    if (isFetching || loading || page <= 1) return;
    setPage((prev) => prev - 1);
  };

  const handleNextPage = () => {
    if (isFetching || loading || !hasNextPage) return;
    setPage((prev) => prev + 1);
  };

  const showLoading = loading || isFetching;
  const missingReportId = !loading && !isFetching && !reportId;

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

        {missingReportId && (
          <div className="sg-state-text" role="alert">
            <p>Interview report ID is missing. Please open a report first.</p>
          </div>
        )}

        {!showLoading && !missingReportId && error && (
          <div className="sg-state-text" role="alert">
            <p>{error}</p>
            <button
              type="button"
              className="sg-apply-btn"
              onClick={() => loadJobs(reportId, page)}
            >
              Try Again
            </button>
          </div>
        )}

        {!showLoading &&
          !missingReportId &&
          !error &&
          hasLoadedOnce &&
          jobsData.length === 0 && (
            <p className="sg-state-text">
              {page > 1 ? `No more jobs found on page ${page}.` : "No jobs found."}
            </p>
          )}

        {!showLoading && !missingReportId && !error && jobsData.length > 0 && (
          <div className="sg-jobs-list">
            {jobsData.map((job, idx) => {
              const shortDesc = job.description
                ? job.description.replace(/\s+/g, " ").trim().slice(0, 110) +
                  (job.description.length > 110 ? "..." : "")
                : "";

              return (
                <div key={job.jobId || job._id || idx} className="sg-job-row">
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

        {!missingReportId && hasLoadedOnce && (
          <div
            className="sg-pagination"
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "14px",
              marginTop: "24px",
            }}
          >
            <button
              type="button"
              className="sg-apply-btn"
              onClick={handlePrevPage}
              disabled={showLoading || page <= 1}
            >
              Previous
            </button>

            <span className="sg-state-text" style={{ margin: 0 }}>
              {totalPages > 0 ? `Page ${page} of ${totalPages}` : `Page ${page}`}
            </span>

            <button
              type="button"
              className="sg-apply-btn"
              onClick={handleNextPage}
              disabled={showLoading || !hasNextPage}
            >
              Next
            </button>
          </div>
        )}
      </div>
    </section>
  );
};

export default JobSuggestionsPage;