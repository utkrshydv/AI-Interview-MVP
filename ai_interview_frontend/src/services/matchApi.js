import { apiClient, extractApiErrorMessage } from "./apiClient";

export const runMatch = async ({ profile, jobDescription }) => {
  try {
    const response = await apiClient.post("/match", {
      profile,
      job_description: jobDescription,
    });
    return response.data;
  } catch (error) {
    throw new Error(
      extractApiErrorMessage(error, "Failed to compare your resume.")
    );
  }
};
