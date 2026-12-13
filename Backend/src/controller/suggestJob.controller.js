const interviewReportModel = require("../models/interviewReport.model");
const extractJobQueryFromResume = require("../services/forJobSuggestion");
const AppError = require("../utils/AppError");


async function jobSuggestion(req, res, next) {

    try {
        const userId = req.user?.userId;
        const { reportId } = req.params;
        const rawPage = req.query?.page ?? req.params?.page ?? 1;
        const pageNo =
            typeof rawPage === "object"
                ? 1
                : Math.max(1, Number.parseInt(rawPage, 10) || 1);

        if (!userId) {
            return next(new AppError("Unauthorized: user not found", 401));
        }

        if (!reportId) {
            return next(new AppError("Report ID is required", 400));
        }

        const reportDoc = await interviewReportModel
            .findOne({ _id: reportId, user: userId })
            .select("resume user");

        if (!reportDoc) {
            return next(new AppError("Interview report not found", 404));
        }

        if (!reportDoc.resume) {
            return next(new AppError("Resume not available in report", 404));
        }

        const aiResponse = await extractJobQueryFromResume(reportDoc.resume);


        if (!aiResponse || !aiResponse.role) {
            return next(
                new AppError("Gemini response error: could not extract job query", 502)
            );
        }

        const jobsData = await fetchJobs(
            pageNo,
            aiResponse.role,
            aiResponse.location || "India",
            aiResponse.countryCode || aiResponse.country || "in",
            aiResponse.experience || ""
        );

        if (!jobsData) {
            return next(new AppError("No job data available", 404));
        }

        return res.status(200).json({
            success: true,
            jobsData
        });
    } catch (error) {
        return next(error);
    }
}

module.exports= {
    jobSuggestion
}



async function fetchJobs(
  page_no,
  role,
  location = "India",
  country = "in",
  experience = "" // Optional: "no_experience" | "under_3_years_experience" | "more_than_3_years_experience" | "no_degree"
) {
  if (!process.env.RAPIDAPI_KEY) {
    throw new AppError("Missing RAPIDAPI_KEY in environment variables", 500);
  }

  if (!role || typeof role !== "string" || !role.trim()) {
    throw new AppError("Role is required to fetch jobs", 400);
  }

  const normalizedPageNo = Math.max(1, Number(page_no) || 1);

  const params = new URLSearchParams({
    query: `${role.trim()} in ${location}`,
    num_pages: String(normalizedPageNo),
    country, // e.g. "in" for India, "us" for US
    date_posted: "all", // "all" | "today" | "3days" | "week" | "month"
  });

  // Sirf tab add karein jab valid experience filter pass ho
  if (experience) {
    params.set("job_requirements", experience);
  }

  const url = `https://jsearch.p.rapidapi.com/search-v2?${params.toString()}`;

  const response = await fetch(url, {
    method: "GET",
    headers: {
      "x-rapidapi-key": process.env.RAPIDAPI_KEY,
      "x-rapidapi-host": "jsearch.p.rapidapi.com",
    },
  });

  const result = await response.json().catch(() => null);

  const jobsList = Array.isArray(result?.data)
    ? result.data
    : Array.isArray(result?.data?.jobs)
    ? result.data.jobs
    : Array.isArray(result?.data?.data)
    ? result.data.data
    : null;

  if (!response.ok || !jobsList) {
    throw new AppError(
      result?.message || "Failed to fetch jobs from external provider",
      response.status >= 400 ? response.status : 502
    );
  }

  return jobsList.map((job) => {
    const exp = job.job_required_experience || {};
    const months = exp.required_experience_in_months;

    // Readable experience label generate karna
    let experienceLabel = "Not specified";
    if (exp.no_experience_required) {
      experienceLabel = "Fresher / No experience required";
    } else if (typeof months === "number") {
      const years = Math.round((months / 12) * 10) / 10;
      experienceLabel = years >= 1 ? `${years}+ yrs` : `${months} months`;
    }

    return {
      jobId: job.job_id,
      title: job.job_title,
      company: job.employer_name,
      location: `${job.job_city || ""}, ${job.job_country || ""}`.replace(/^,\s*|,\s*$/g, ""),
      experience: experienceLabel, // e.g., "Fresher / No experience required", "2+ yrs", "Not specified"
      experienceDetails: {
        noExperienceRequired: Boolean(exp.no_experience_required),
        requiredMonths: months ?? null,
        experienceMentioned: Boolean(exp.experience_mentioned),
      },
      description: job.job_description,
      applyLink: job.job_apply_link,
      postedAt: job.job_posted_at_datetime_utc,
    };
  });
}