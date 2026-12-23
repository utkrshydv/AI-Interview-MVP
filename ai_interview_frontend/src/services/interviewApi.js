import { apiClient, extractApiErrorMessage } from "./apiClient";

const INTERVIEW_PREFIX = "/interview";

export const generateInterviewQuestions = async (formData) => {
  try {
    const response = await apiClient.post(
      `${INTERVIEW_PREFIX}/generate-question`,
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      }
    );
    return response.data;
  } catch (error) {
    throw new Error(
      extractApiErrorMessage(error, "Failed to generate interview questions.")
    );
  }
};

export const generateInterviewQuestionsFromProfile = async ({
  profile,
  jobDescription,
}) => {
  try {
    const response = await apiClient.post(
      `${INTERVIEW_PREFIX}/generate-question-from-profile`,
      {
        profile,
        job_description: jobDescription || "",
      }
    );
    return response.data;
  } catch (error) {
    throw new Error(
      extractApiErrorMessage(error, "Failed to generate interview questions.")
    );
  }
};

export const startInterviewSession = async (sessionId) => {
  try {
    const response = await apiClient.get(
      `${INTERVIEW_PREFIX}/start/${sessionId}`
    );
    return response.data;
  } catch (error) {
    throw new Error(
      extractApiErrorMessage(error, "Failed to start interview session.")
    );
  }
};

export const submitInterviewAnswer = async (payload) => {
  try {
    const response = await apiClient.post(`${INTERVIEW_PREFIX}/submit`, payload);
    return response.data;
  } catch (error) {
    throw new Error(
      extractApiErrorMessage(error, "Failed to submit your answer.")
    );
  }
};

export const endInterviewSession = async (sessionId) => {
  try {
    const response = await apiClient.put(
      `${INTERVIEW_PREFIX}/end/${sessionId}`
    );
    return response.data;
  } catch (error) {
    throw new Error(
      extractApiErrorMessage(error, "Failed to end the interview.")
    );
  }
};

export const fetchInterviewReport = async (sessionId) => {
  try {
    const response = await apiClient.get(
      `${INTERVIEW_PREFIX}/report/${sessionId}`
    );
    return response.data;
  } catch (error) {
    throw new Error(
      extractApiErrorMessage(error, "Failed to load the interview report.")
    );
  }
};
