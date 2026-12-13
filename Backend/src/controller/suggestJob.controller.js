const interviewReportModel = require("../models/interviewReport.model")
const extractJobQueryFromResume = require("../services/forJobSuggestion")


async function jobSuggestion(req , res) {
    try {
      const userId = req.user.userId
      const {reportId} =  req.params; 
      const page_no = req.params || 1

      if(!reportId){
            return res.status(500).json({
                success: false,
                message: "Report Data Not Availble"
            })
      }

      const resumeText = await interviewReportModel.findById(reportId).select("resume user");

      if(!resumeText){
            return res.status(404).json({
                success: false,
                message: "Resume Not Availble"
            })
        }
      
      const aiResponse = await extractJobQueryFromResume(resumeText)

      if(!aiResponse){
        return res.status(500).json({
            success: false,
            message: "Gemini Response Error"
          })
        }

        const jobsData = await fetchJobs( page_no ,aiResponse.role , 
           aiResponse.location , aiResponse.country ,aiResponse.experience) 

        if(!jobsData){
            return res.status(404).json({
                success: false,
                message: "no job data availble"
            })
        }

        console.log(jobsData)

        res.status(200).json({
          success : true,
          jobsData
        })

    } catch (error) {
        console.log(error)
        return res.status(500).json({
            success : false,
            message : error.massage
        })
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
    throw new Error("Missing RAPIDAPI_KEY in environment variables");
  }

  const params = new URLSearchParams({
    query: `${role} in ${location}`,
    num_pages: page_no,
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
    console.error("Unexpected jobs API response:", {
      status: response.status,
      body: result,
    });
    return [];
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