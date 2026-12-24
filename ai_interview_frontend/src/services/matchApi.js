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

export const runMultipleMatches = async ({ profile, jobDescriptions }) => {
  try {
    const response = await apiClient.post("/match/multiple", {
      profile,
      job_descriptions: jobDescriptions,
    });
    return response.data;
  } catch (error) {
    throw new Error(
      extractApiErrorMessage(
        error,
        "Failed to compare your resume with these jobs."
      )
    );
  }
};
