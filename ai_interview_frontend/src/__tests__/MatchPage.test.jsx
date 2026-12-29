import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import MatchPage from "../pages/MatchPage";
import { runMatch, runMultipleMatches } from "../services/matchApi";

vi.mock("../services/matchApi", () => ({
  runMatch: vi.fn(),
  runMultipleMatches: vi.fn(),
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
          jobDescription: expect.stringContaining(
            "Backend & Applied AI Engineer Intern"
          ),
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

  test("compares multiple job descriptions and switches detail view", async () => {
    runMultipleMatches.mockResolvedValueOnce({
      results: [
        {
          ...MATCH_RESULT,
          job_description: "First Role\nPython and Docker",
          score: 72,
          label: "good",
          strengths: ["First role strength"],
        },
        {
          ...MATCH_RESULT,
          job_description: "Second Role\nSQL",
          score: 40,
          label: "fair",
          strengths: ["Second role strength"],
        },
      ],
    });
    render(<MatchWrapper />);

    fireEvent.click(
      screen.getByRole("button", { name: /use sample job description/i })
    );
    fireEvent.click(
      screen.getByRole("button", { name: /add another job description/i })
    );
    fireEvent.change(screen.getByLabelText("Job description 2"), {
      target: { value: "Data Engineer\nSQL and Docker" },
    });
    fireEvent.click(screen.getByRole("button", { name: /compare 2 jobs/i }));

    await waitFor(() => {
      expect(runMultipleMatches).toHaveBeenCalledWith({
        profile: PROFILE,
        jobDescriptions: [
          expect.stringContaining("Backend & Applied AI Engineer Intern"),
          "Data Engineer\nSQL and Docker",
        ],
      });
    });

    expect(
      await screen.findByRole("heading", { name: /job comparison/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /view details for first role/i })
    ).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("First role strength")).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: /view details for second role/i })
    );
    expect(await screen.findByText("Second role strength")).toBeInTheDocument();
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
