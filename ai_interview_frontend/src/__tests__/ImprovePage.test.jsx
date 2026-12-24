import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import ImprovePage from "../pages/ImprovePage";
import { improveResume } from "../services/improveApi";

vi.mock("../services/improveApi", () => ({
  improveResume: vi.fn(),
}));

const PROFILE = {
  name: "Jordan Taylor",
  email: "",
  phone: "",
  links: [],
  summary: "Student building APIs.",
  skills: ["Python"],
  experience: [],
  education: [],
  projects: [],
  certifications: [],
};

const IMPROVE_RESULT = {
  summary: "Focus on concrete details.",
  suggestions: [
    {
      section: "summary",
      issue: "Too brief",
      before: "Student building APIs.",
      after: "Student who builds tested Python APIs.",
      priority: "high",
      explanation: "Adds clarity using existing facts.",
      needs_user_input: false,
      follow_up_question: "",
    },
    {
      section: "experience",
      issue: "No experience listed",
      before: "",
      after: "",
      priority: "medium",
      explanation: "More detail needed.",
      needs_user_input: true,
      follow_up_question: "What projects or roles would you like to add?",
    },
  ],
};

describe("ImprovePage", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: vi.fn().mockResolvedValue(undefined) },
      configurable: true,
    });
  });

  test("works without a JD and renders before/after suggestions", async () => {
    improveResume.mockResolvedValueOnce(IMPROVE_RESULT);
    render(
      <ImprovePage
        profile={PROFILE}
        jobDescription=""
        onJobDescriptionChange={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: /improve resume/i }));

    await waitFor(() => {
      expect(improveResume).toHaveBeenCalledWith({
        profile: PROFILE,
        jobDescription: "",
      });
    });

    expect(await screen.findByText("Student building APIs.")).toBeInTheDocument();
    expect(
      screen.getByText("Student who builds tested Python APIs.")
    ).toBeInTheDocument();
    expect(
      screen.getByText("What projects or roles would you like to add?")
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /copy rewrite/i }));
    await waitFor(() => {
      expect(navigator.clipboard.writeText).toHaveBeenCalledWith(
        "Student who builds tested Python APIs."
      );
    });
  });

  test("applies a grounded rewrite to the shared profile", async () => {
    improveResume.mockResolvedValueOnce(IMPROVE_RESULT);
    const onApplySuggestion = vi.fn();
    render(
      <ImprovePage
        profile={PROFILE}
        jobDescription=""
        onJobDescriptionChange={vi.fn()}
        onApplySuggestion={onApplySuggestion}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: /improve resume/i }));
    await screen.findByText("Student who builds tested Python APIs.");

    fireEvent.click(screen.getByRole("button", { name: /apply to profile/i }));

    expect(onApplySuggestion).toHaveBeenCalledTimes(1);
    expect(onApplySuggestion.mock.calls[0][0]).toEqual(
      expect.objectContaining({
        summary: "Student who builds tested Python APIs.",
      })
    );
    expect(
      await screen.findByText(/rewrite applied to your profile/i)
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /applied to profile/i })
    ).toBeDisabled();
  });
});
