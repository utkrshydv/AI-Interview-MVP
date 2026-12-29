import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import InterviewPage from "../pages/InterviewPage";
import {
  endInterviewSession,
  fetchInterviewReport,
  generateInterviewQuestionsFromProfile,
  startInterviewSession,
  submitInterviewAnswer,
} from "../services/interviewApi";
import { cleanTranscript, fetchSpeechStatus } from "../services/speechApi";

vi.mock("../services/speechApi", () => ({
  fetchSpeechStatus: vi.fn(),
  synthesizeSpeech: vi.fn(),
  transcribeAudio: vi.fn(),
  cleanTranscript: vi.fn(),
}));

vi.mock("../services/interviewApi", () => ({
  generateInterviewQuestionsFromProfile: vi.fn(),
  startInterviewSession: vi.fn(),
  submitInterviewAnswer: vi.fn(),
  endInterviewSession: vi.fn(),
  fetchInterviewReport: vi.fn(),
}));

const PROFILE = {
  name: "Jordan Taylor",
  email: "",
  phone: "",
  links: [],
  summary: "Backend student",
  skills: ["Python"],
  experience: [],
  education: [],
  projects: [],
  certifications: [],
};

const mockSpeechEnvironment = () => {
  window.speechSynthesis = {
    speak: vi.fn((utterance) => {
      utterance.onend?.();
    }),
    cancel: vi.fn(),
  };
  window.SpeechSynthesisUtterance = vi.fn(function (text) {
    this.text = text;
    this.onend = null;
    this.onerror = null;
  });
};

describe("InterviewPage", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    window.sessionStorage.clear();
    fetchSpeechStatus.mockResolvedValue({
      provider: "browser",
      configured: false,
      tts_available: false,
      stt_available: false,
    });
    mockSpeechEnvironment();
    delete window.SpeechRecognition;
    delete window.webkitSpeechRecognition;
  });

  test("runs a typed interview from the shared profile through to the report", async () => {
    generateInterviewQuestionsFromProfile.mockResolvedValueOnce({
      session_id: "sess-1",
    });
    startInterviewSession.mockResolvedValueOnce({
      introText: "Welcome!",
      firstQuestion: "Question 1",
    });
    submitInterviewAnswer
      .mockResolvedValueOnce({ interviewEnded: false, nextQuestion: "Question 2" })
      .mockResolvedValueOnce({ interviewEnded: true, nextQuestion: null });
    fetchInterviewReport.mockResolvedValueOnce({
      result: {
        score: "100%",
        correct_answer: 1,
        improvment_area: ["Great job!"],
        summary: "Excellent practice.",
        question_feedback: [],
      },
    });

    render(<InterviewPage profile={PROFILE} jobDescription="Backend role" />);
    fireEvent.click(screen.getByRole("button", { name: /start interview/i }));

    expect(
      await screen.findByText("Question 1")
    ).toBeInTheDocument();
    expect(generateInterviewQuestionsFromProfile).toHaveBeenCalledWith({
      profile: PROFILE,
      jobDescription: "Backend role",
    });

    expect(
      screen.getByRole("button", { name: "Type answer" })
    ).toHaveAttribute("aria-pressed", "true");

    fireEvent.click(screen.getByRole("button", { name: "Speak answer" }));
    expect(
      screen.getByText(/speech recognition is not available in this browser/i)
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Type answer" }));

    const answerBox = screen.getByLabelText("Your answer");
    expect(answerBox).toBeInTheDocument();

    fireEvent.change(answerBox, { target: { value: "Typed answer one" } });
    fireEvent.click(screen.getByRole("button", { name: /submit answer/i }));

    await waitFor(() => {
      expect(submitInterviewAnswer).toHaveBeenCalledWith({
        session_id: "sess-1",
        answer: "Typed answer one",
        skip: false,
      });
    });

    expect(await screen.findByText("Question 2")).toBeInTheDocument();
    const answerBox2 = screen.getByLabelText("Your answer");
    fireEvent.change(answerBox2, { target: { value: "Typed answer two" } });
    fireEvent.click(screen.getByRole("button", { name: /submit answer/i }));

    expect(await screen.findByText("Interview Report")).toBeInTheDocument();
    expect(screen.getByText("100%")).toBeInTheDocument();
    expect(screen.getByText("Excellent practice.")).toBeInTheDocument();
  });

  test("supports skipping and manually ending the interview", async () => {
    generateInterviewQuestionsFromProfile.mockResolvedValueOnce({
      session_id: "sess-1",
    });
    startInterviewSession.mockResolvedValueOnce({
      introText: "Welcome!",
      firstQuestion: "Question 1",
    });
    submitInterviewAnswer.mockResolvedValueOnce({
      interviewEnded: false,
      nextQuestion: "Question 2",
    });
    endInterviewSession.mockResolvedValueOnce({ interviewEnded: true });
    fetchInterviewReport.mockResolvedValueOnce({
      result: {
        score: "0%",
        correct_answer: 0,
        improvment_area: ["Try answering more questions."],
      },
    });

    render(<InterviewPage profile={PROFILE} jobDescription="Backend role" />);
    fireEvent.click(screen.getByRole("button", { name: /start interview/i }));
    await screen.findByText("Question 1");

    fireEvent.click(screen.getByRole("button", { name: /skip question/i }));
    await waitFor(() => {
      expect(submitInterviewAnswer).toHaveBeenCalledWith({
        session_id: "sess-1",
        answer: "",
        skip: true,
      });
    });

    fireEvent.click(screen.getByRole("button", { name: /end interview/i }));
    await waitFor(() => {
      expect(endInterviewSession).toHaveBeenCalledWith("sess-1");
    });
    expect(await screen.findByText("Interview Report")).toBeInTheDocument();
  });

  test("shows an error alert when skipping fails", async () => {
    generateInterviewQuestionsFromProfile.mockResolvedValueOnce({
      session_id: "sess-1",
    });
    startInterviewSession.mockResolvedValueOnce({
      introText: "Welcome!",
      firstQuestion: "Question 1",
    });
    submitInterviewAnswer.mockRejectedValueOnce(new Error("Network error"));

    render(<InterviewPage profile={PROFILE} jobDescription="Backend role" />);
    fireEvent.click(screen.getByRole("button", { name: /start interview/i }));
    await screen.findByText("Question 1");

    fireEvent.click(screen.getByRole("button", { name: /skip question/i }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Network error");
  });

  test("captures spoken transcripts into an editable field and stops on edit", async () => {
    const recognitionInstance = {
      start: vi.fn(),
      stop: vi.fn(),
      continuous: false,
      lang: "",
      interimResults: false,
      onresult: null,
      onerror: null,
      onend: null,
    };
    window.SpeechRecognition = vi.fn(() => recognitionInstance);

    generateInterviewQuestionsFromProfile.mockResolvedValueOnce({
      session_id: "sess-1",
    });
    startInterviewSession.mockResolvedValueOnce({
      introText: "Welcome!",
      firstQuestion: "Question 1",
    });
    submitInterviewAnswer.mockResolvedValueOnce({
      interviewEnded: true,
      nextQuestion: null,
    });
    fetchInterviewReport.mockResolvedValueOnce({
      result: {
        score: "50%",
        correct_answer: 0,
        improvment_area: ["Add detail."],
      },
    });

    render(<InterviewPage profile={PROFILE} jobDescription="Backend role" />);
    fireEvent.click(screen.getByRole("button", { name: /start interview/i }));
    await screen.findByText("Question 1");

    expect(recognitionInstance.start).toHaveBeenCalled();
    expect(
      screen.getByRole("checkbox", { name: /auto-submit after 3 seconds/i })
    ).not.toBeChecked();

    act(() => {
      recognitionInstance.onresult({
        resultIndex: 0,
        results: [
          Object.assign([{ transcript: "Spoken answer" }], { isFinal: true }),
        ],
      });
    });

    const answerBox = screen.getByLabelText("Your answer");
    expect(answerBox).toHaveValue("Spoken answer");

    fireEvent.change(answerBox, { target: { value: "Edited answer" } });
    expect(recognitionInstance.stop).toHaveBeenCalled();
    expect(answerBox).toHaveValue("Edited answer");

    fireEvent.click(screen.getByRole("button", { name: /submit answer/i }));
    await waitFor(() => {
      expect(submitInterviewAnswer).toHaveBeenCalledWith({
        session_id: "sess-1",
        answer: "Edited answer",
        skip: false,
      });
    });
  });

  test("cleans up the transcript and allows undoing the cleanup", async () => {
    cleanTranscript.mockResolvedValueOnce({
      cleaned_transcript: "I use FastAPI and pytest daily.",
    });
    generateInterviewQuestionsFromProfile.mockResolvedValueOnce({
      session_id: "sess-1",
    });
    startInterviewSession.mockResolvedValueOnce({
      introText: "Welcome!",
      firstQuestion: "Question 1",
    });

    render(<InterviewPage profile={PROFILE} jobDescription="Backend role" />);
    fireEvent.click(screen.getByRole("button", { name: /start interview/i }));
    await screen.findByText("Question 1");

    const answerBox = screen.getByLabelText("Your answer");
    fireEvent.change(answerBox, {
      target: { value: "i use fast a p i and pie test daily" },
    });

    fireEvent.click(
      screen.getByRole("button", { name: /clean up transcript/i })
    );

    await waitFor(() => {
      expect(answerBox).toHaveValue("I use FastAPI and pytest daily.");
    });

    fireEvent.click(screen.getByRole("button", { name: /undo cleanup/i }));
    expect(answerBox).toHaveValue("i use fast a p i and pie test daily");
  });
});
