import { apiClient, extractApiErrorMessage } from "./apiClient";

export const parseResumePdf = async (file) => {
  try {
    const formData = new FormData();
    formData.append("resume", file);
    const response = await apiClient.post("/resume/parse", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
    return response.data;
  } catch (error) {
    throw new Error(
      extractApiErrorMessage(error, "Failed to parse the resume. Please try again.")
    );
  }
};
