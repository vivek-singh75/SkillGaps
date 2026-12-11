import axios from "axios";

const api = axios.create({
    baseURL : import.meta.env.VITE_API_URL,
    withCredentials: true
});

export async function generateTargetedResume() {
    const response = await api.post(
        "/api/resume/generate",
        {},
        {
            responseType: "blob"
        }
    );

    return response.data;
}
