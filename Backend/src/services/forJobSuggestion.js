const { GoogleGenAI, Type } = require("@google/genai");
const AppError = require("../utils/AppError");
const config = require("../config/config");

const apiKey = config.GOOGLE_GENAI_API_KEY || process.env.GOOGLE_GENAI_API_KEY;
const ai = new GoogleGenAI({ apiKey });

async function extractJobQueryFromResume(resumeText) {
  if (!apiKey) {
    throw new AppError("GOOGLE_GENAI_API_KEY is not configured", 500);
  }

  if (!resumeText || typeof resumeText !== "string" || !resumeText.trim()) {
    throw new AppError("Resume text is required to extract job query", 400);
  }

  const allowedExperiences = new Set([
    "no_experience",
    "under_3_years_experience",
    "more_than_3_years_experience",
  ]);

  try {
    const prompt = `
Analyze the resume text below and return the single best standard job title and experience level for searching jobs in India.

Rules:
1. Extract only ONE primary, standard job title (e.g., "Full Stack Developer", "Software Engineer", "Frontend Developer", "Backend Developer", "Data Analyst", "AI Engineer").
2. Infer the role from the candidate's headline, core technical skills, and projects if no explicit job title is stated.
3. Classify the candidate's total full-time professional work experience (exclude college projects and short internships) into exactly one of these values:
  - "no_experience": Students, freshers, or 0 years of full-time experience.
  - "under_3_years_experience": More than 0 and up to 3 years of full-time experience.
  - "more_than_3_years_experience": More than 3 years of full-time experience.
4. Always set location to "India" and countryCode to "in".

Resume Text:
"""
${resumeText.trim()}
"""
`;

    const response = await ai.models.generateContent({
      model: "gemini-3.1-flash-lite",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            role: {
              type: Type.STRING,
              description: "Single best standard job title",
            },
            experience: {
              type: Type.STRING,
              enum: [
                "no_experience",
                "under_3_years_experience",
                "more_than_3_years_experience",
              ],
              description: "Candidate experience level mapped to JSearch job_requirements filter",
            },
            location: {
              type: Type.STRING,
              description: "Always India",
            },
            countryCode: {
              type: Type.STRING,
              description: "Always in",
            },
          },
          required: ["role", "experience", "location", "countryCode"],
        },
      },
    });

    if (!response?.text) {
      throw new AppError("Empty response received from Gemini AI", 502);
    }

    let parsed;
    try {
      parsed = JSON.parse(response.text);
    } catch (parseError) {
      throw new AppError("Invalid JSON returned by Gemini AI", 502);
    }

    const role = typeof parsed?.role === "string" ? parsed.role.trim() : "";
    if (!role) {
      throw new AppError("Gemini AI did not return a valid job role", 502);
    }

    const experience = allowedExperiences.has(parsed?.experience)
      ? parsed.experience
      : "no_experience";

    return {
      role,
      experience,
      location: parsed?.location?.trim() || "India",
      countryCode: parsed?.countryCode?.trim() || "in",
    };
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }

    throw new AppError(
      error?.message || "Failed to extract job query from resume",
      502
    );
  }
}

module.exports = extractJobQueryFromResume;