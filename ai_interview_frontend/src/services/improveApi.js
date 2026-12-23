import { apiClient, extractApiErrorMessage } from "./apiClient";

export const improveResume = async ({ profile, jobDescription }) => {
  try {
    const response = await apiClient.post("/resume/improve", {
      profile,
      job_description: jobDescription || "",
    });
    return response.data;
  } catch (error) {
    throw new Error(
      extractApiErrorMessage(error, "Failed to generate resume suggestions.")
    );
  }
};
