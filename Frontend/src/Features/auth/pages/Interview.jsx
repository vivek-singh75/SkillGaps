import React, { useState, useEffect } from "react";
import "../../../style/interview.scss";
import { useInterview } from "../hooks/useInterview.js";
import { useParams } from "react-router-dom";
import Loading from "../components/loadingAnimation/Loading.jsx";

const getErrorMessage = (error, fallback) => {
    return (
        error?.response?.data?.message ||
        error?.response?.data?.error ||
        error?.message ||
        fallback
    );
};

const InterviewReport = () => {
    const [activeSection, setActiveSection] = useState("technical");
    const [expandedQuestion, setExpandedQuestion] = useState(null);
    const [pageError, setPageError] = useState("");
    const [isFetching, setIsFetching] = useState(true);

    const { interviewId } = useParams();
    const { loading, report, getReportById } = useInterview();

    const loadReport = async (isCancelled = () => false) => {
        if (!interviewId) {
            setPageError("Interview report ID is missing.");
            setIsFetching(false);
            return;
        }

        setIsFetching(true);
        setPageError("");

        try {
            await getReportById(interviewId);
        } catch (error) {
            if (!isCancelled()) {
                console.error("Failed to fetch interview report:", error);
                setPageError(
                    getErrorMessage(
                        error,
                        "Failed to load interview report. Please try again."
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
        loadReport(() => ignore);

        return () => {
            ignore = true;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [interviewId]);

    const toggleQuestion = (id) => {
        setExpandedQuestion(expandedQuestion === id ? null : id);
    };

    const renderQuestions = (questions = [], type) => {
        if (!questions.length) {
            return (
                <p className="empty-state-text">
                    No questions available in this section.
                </p>
            );
        }

        return (
            <div className="questions-wrapper">
                {questions.map((item, index) => {
                    const questionId = `${type}-${index}`;
                    const isExpanded = expandedQuestion === questionId;

                    return (
                        <div
                            className={`question-item ${
                                isExpanded ? "expanded" : ""
                            }`}
                            key={questionId}
                        >
                            <button
                                type="button"
                                className="question-header"
                                onClick={() => toggleQuestion(questionId)}
                            >
                                <div className="question-number">
                                    Q{index + 1}
                                </div>

                                <div className="question-text">
                                    {item.question}
                                </div>

                                <span
                                    className={`dropdown-icon ${
                                        isExpanded ? "open" : ""
                                    }`}
                                >
                                    ⌄
                                </span>
                            </button>

                            <div
                                className={`question-answer ${
                                    isExpanded ? "visible" : ""
                                }`}
                            >
                                <div className="answer-container">
                                    <div className="answer-section">
                                        <span className="answer-label intention">
                                            INTENTION
                                        </span>

                                        <p>{item.intention}</p>
                                    </div>

                                    <div className="answer-section">
                                        <span className="answer-label model">
                                            MODEL ANSWER
                                        </span>

                                        <p>{item.answer}</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>
        );
    };

    if (loading || isFetching) {
        return (
            <main className="interview-report">
                <Loading />
            </main>
        );
    }

    if (pageError) {
        return (
            <main className="interview-report">
                <div
                    role="alert"
                    style={{
                        maxWidth: "560px",
                        margin: "48px auto",
                        padding: "20px 24px",
                        borderRadius: "10px",
                        border: "1px solid #f5c2c7",
                        backgroundColor: "#f8d7da",
                        color: "#842029",
                        textAlign: "center",
                    }}
                >
                    <p style={{ marginBottom: "14px" }}>{pageError}</p>
                    <button
                        type="button"
                        onClick={() => loadReport()}
                        style={{
                            padding: "8px 16px",
                            borderRadius: "6px",
                            border: "none",
                            backgroundColor: "#842029",
                            color: "#fff",
                            cursor: "pointer",
                        }}
                    >
                        Try Again
                    </button>
                </div>
            </main>
        );
    }

    return (
        <main className="interview-report">
            <div className="report-shell">
                <aside className="left-panel">
                    <div className="navigation-title">SECTIONS</div>

                    <nav className="section-navigation">
                        <button
                            type="button"
                            className={
                                activeSection === "technical"
                                    ? "navigation-item active"
                                    : "navigation-item"
                            }
                            onClick={() => {
                                setActiveSection("technical");
                                setExpandedQuestion(null);
                            }}
                        >
                            <span className="nav-number">01</span>

                            <span>Technical Questions</span>
                        </button>

                        <button
                            type="button"
                            className={
                                activeSection === "behavioral"
                                    ? "navigation-item active"
                                    : "navigation-item"
                            }
                            onClick={() => {
                                setActiveSection("behavioral");
                                setExpandedQuestion(null);
                            }}
                        >
                            <span className="nav-number">02</span>

                            <span>Behavioral Questions</span>
                        </button>

                        <button
                            type="button"
                            className={
                                activeSection === "roadmap"
                                    ? "navigation-item active"
                                    : "navigation-item"
                            }
                            onClick={() => {
                                setActiveSection("roadmap");
                                setExpandedQuestion(null);
                            }}
                        >
                            <span className="nav-number">03</span>

                            <span>Preparation Roadmap</span>
                        </button>
                    </nav>
                </aside>

                <section className="content-panel">
                    <header className="content-heading">
                        {activeSection === "technical" && (
                            <>
                                <div>
                                    <span className="section-label">
                                        01 / TECHNICAL
                                    </span>

                                    <h1>Technical Questions</h1>
                                </div>

                                <span className="question-count">
                                    {report?.technicalQuestion?.length || 0}{" "}
                                    questions
                                </span>
                            </>
                        )}

                        {activeSection === "behavioral" && (
                            <>
                                <div>
                                    <span className="section-label">
                                        02 / BEHAVIORAL
                                    </span>

                                    <h1>Behavioral Questions</h1>
                                </div>

                                <span className="question-count">
                                    {report?.behavioralQuestion?.length || 0}{" "}
                                    questions
                                </span>
                            </>
                        )}

                        {activeSection === "roadmap" && (
                            <>
                                <div>
                                    <span className="section-label">
                                        03 / PREPARATION
                                    </span>

                                    <h1>Preparation Roadmap</h1>
                                </div>

                                <span className="question-count">
                                    {report?.preparationPlan?.length || 0} days
                                </span>
                            </>
                        )}
                    </header>

                    <div className="heading-line" />

                    {activeSection === "technical" &&
                        renderQuestions(
                            report?.technicalQuestion || [],
                            "technical"
                        )}

                    {activeSection === "behavioral" &&
                        renderQuestions(
                            report?.behavioralQuestion || [],
                            "behavioral"
                        )}

                    {activeSection === "roadmap" && (
                        <div className="roadmap-wrapper">
                            {report?.preparationPlan?.map((item) => (
                                <div
                                    className="roadmap-item"
                                    key={item.day}
                                >
                                    <div className="roadmap-marker">
                                        {String(item.day).padStart(2, "0")}
                                    </div>

                                    <div className="roadmap-details">
                                        <span>DAY {item.day}</span>

                                        <h2>{item.focus}</h2>

                                        <ul>
                                            {item.tasks?.map((task, index) => (
                                                <li key={index}>{task}</li>
                                            ))}
                                        </ul>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

                <aside className="right-panel">
                    <div className="matchAtsScore">
                        <div className="score-circle">
                            <div className="score-heading">MATCH SCORE</div>

                            <strong>{report?.matchScore || 0}</strong>

                            <span>%</span>
                        </div>

                        <div className="score-message">
                            Profile analysis complete
                        </div>

                        <div className="score-circle">
                            <div className="score-heading">ATS SCORE</div>

                            <strong>{report?.atsScore || 0}</strong>

                            <span>%</span>
                        </div>
                    </div>

                    <div className="right-divider" />

                    <div className="skills-heading">SKILL GAPS</div>

                    <div className="skill-list">
                        {report?.skillGap?.map((skill, index) => (
                            <div
                                className={`skill-tag ${skill.severity}`}
                                key={index}
                            >
                                {skill.skills}
                            </div>
                        ))}
                    </div>
                </aside>
            </div>
        </main>
    );
};

export default InterviewReport;