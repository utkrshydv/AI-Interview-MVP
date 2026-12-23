import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import MatchPage from "../pages/MatchPage";
import { runMatch } from "../services/matchApi";

vi.mock("../services/matchApi", () => ({
  runMatch: vi.fn(),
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

const MATCH_RESULT = {
  score: 53,
  label: "fair",
  matched_keywords: ["Python"],
  partially_matched_keywords: ["SQL"],
  missing_keywords: ["Docker"],
  strengths: ["Python experience"],
  gaps: ["Docker is not evidenced in your resume"],
  tips: ["Add containerization evidence if applicable"],
  requirement_breakdown: [
    {
      requirement: "Python",
      category: "required",
      evidence_level: "evidenced",
      resume_evidence: ["Python"],
      explanation: "Listed in skills.",
    },
    {
      requirement: "Docker",
      category: "preferred",
      evidence_level: "not_found",
      resume_evidence: [],
      explanation: "Not mentioned in profile.",
    },
  ],
};

const MatchWrapper = () => {
  const [jobDescription, setJobDescription] = useState("");
  return (
    <MatchPage
      profile={PROFILE}
      jobDescription={jobDescription}
      onJobDescriptionChange={setJobDescription}
    />
  );
};

describe("MatchPage", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  test("uses the demo JD, runs matching, and renders evidence results", async () => {
    runMatch.mockResolvedValueOnce(MATCH_RESULT);
    render(<MatchWrapper />);

    fireEvent.click(
      screen.getByRole("button", { name: /use sample job description/i })
    );
    fireEvent.click(screen.getByRole("button", { name: /compare resume/i }));

    await waitFor(() => {
      expect(runMatch).toHaveBeenCalledWith(
        expect.objectContaining({
          profile: PROFILE,
          jobDescription: expect.stringContaining("Junior Backend Engineer"),
        })
      );
    });

    expect(
      await screen.findByLabelText("Match score")
    ).toHaveTextContent("53/100");
    expect(screen.getByText(/fair alignment/i)).toBeInTheDocument();
    expect(
      screen.getByText(/not an ATS score or a hiring probability/i)
    ).toBeInTheDocument();
    expect(screen.getAllByText(/Not evidenced in your resume/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/How this score is calculated/i)).toBeInTheDocument();
    expect(screen.getByText(/Python experience/i)).toBeInTheDocument();
  });

  test("shows an error message when matching fails", async () => {
    runMatch.mockRejectedValueOnce(new Error("AI service timed out."));
    render(<MatchWrapper />);

    fireEvent.click(
      screen.getByRole("button", { name: /use sample job description/i })
    );
    fireEvent.click(screen.getByRole("button", { name: /compare resume/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "AI service timed out."
    );
  });
});
