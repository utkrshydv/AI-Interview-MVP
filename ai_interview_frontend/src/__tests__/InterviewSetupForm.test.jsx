import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import InterviewSetupForm from "../components/InterviewSetupForm";
import {
  generateInterviewQuestionsFromProfile,
  startInterviewSession,
} from "../services/interviewApi";

vi.mock("../services/interviewApi", () => ({
  generateInterviewQuestionsFromProfile: vi.fn(),
  startInterviewSession: vi.fn(),
}));

const PROFILE = {
  name: "Jordan Taylor",
  email: "",
  phone: "",
  links: [],
  summary: "Backend student",
  skills: ["Python", "SQL"],
  experience: [],
  education: [],
  projects: [],
  certifications: [],
};

describe("InterviewSetupForm", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  test("starts an interview from the shared profile", async () => {
    const onInterviewStarted = vi.fn();
    generateInterviewQuestionsFromProfile.mockResolvedValueOnce({
      session_id: "sess-1",
    });
    startInterviewSession.mockResolvedValueOnce({
      introText: "Welcome!",
      firstQuestion: "Tell me about your Python work.",
    });

    render(
      <InterviewSetupForm
        profile={PROFILE}
        jobDescription="Junior Backend Engineer"
        onInterviewStarted={onInterviewStarted}
      />
    );

    expect(screen.getByText("Jordan Taylor")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /start interview/i }));

    await waitFor(() => {
      expect(generateInterviewQuestionsFromProfile).toHaveBeenCalledWith({
        profile: PROFILE,
        jobDescription: "Junior Backend Engineer",
      });
    });
    expect(startInterviewSession).toHaveBeenCalledWith("sess-1");
    expect(onInterviewStarted).toHaveBeenCalledWith(
      {
        introText: "Welcome!",
        firstQuestion: "Tell me about your Python work.",
      },
      "sess-1"
    );
  });

  test("shows an API error and re-enables the button on failure", async () => {
    generateInterviewQuestionsFromProfile.mockRejectedValueOnce(
      new Error("AI service is temporarily unavailable.")
    );

    render(
      <InterviewSetupForm
        profile={PROFILE}
        jobDescription=""
        onInterviewStarted={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: /start interview/i }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      /temporarily unavailable/i
    );
    expect(
      screen.getByRole("button", { name: /start interview/i })
    ).not.toBeDisabled();
  });
});
