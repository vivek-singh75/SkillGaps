import axios from "axios";

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL,
    withCredentials: true,
});

export async function generateTargetedResume() {
    try {
        const response = await api.post(
            "/api/resume/generate",
            {},
            {
                responseType: "blob",
            }
        );

        return response.data;
    } catch (error) {
        const blobData = error?.response?.data;

        if (blobData instanceof Blob) {
            try {
                const text = await blobData.text();
                const parsed = JSON.parse(text);
                if (parsed?.message) {
                    error.message = parsed.message;
                }
            } catch {
                // Keep original error if blob is not JSON
            }
        }

        throw error;
    }
}