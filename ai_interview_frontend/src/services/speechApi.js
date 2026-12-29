import { apiClient, extractApiErrorMessage } from "./apiClient";

export const fetchSpeechStatus = async () => {
  try {
    const response = await apiClient.get("/speech/status");
    return response.data;
  } catch (error) {
    return {
      provider: "browser",
      configured: false,
      tts_available: false,
      stt_available: false,
    };
  }
};

export const synthesizeSpeech = async ({ text, language, voice, signal }) => {
  try {
    const response = await apiClient.post(
      "/speech/tts",
      { text, language, voice },
      { responseType: "blob", signal }
    );
    return response.data;
  } catch (error) {
    if (error?.code === "ERR_CANCELED") {
      throw error;
    }
    throw new Error(
      extractApiErrorMessage(error, "Unable to synthesize speech with Gnani.ai.")
    );
  }
};

export const transcribeAudio = async ({
  blob,
  filename = "recording.wav",
  languageCode,
}) => {
  try {
    const formData = new FormData();
    formData.append("audio_file", blob, filename);
    if (languageCode) {
      formData.append("language_code", languageCode);
    }
    const response = await apiClient.post("/speech/stt", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
    return response.data;
  } catch (error) {
    throw new Error(
      extractApiErrorMessage(
        error,
        "Unable to transcribe your audio. Please try again or type your answer."
      )
    );
  }
};

export const cleanTranscript = async ({ transcript, question = "", language = "en-IN" }) => {
  try {
    const response = await apiClient.post("/speech/clean-transcript", {
      transcript,
      question,
      language,
    });
    return response.data;
  } catch (error) {
    throw new Error(
      extractApiErrorMessage(
        error,
        "Unable to clean up your transcript right now. You can edit it manually."
      )
    );
  }
};
