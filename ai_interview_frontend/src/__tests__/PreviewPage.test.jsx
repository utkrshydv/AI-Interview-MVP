import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import PreviewPage from "../pages/PreviewPage";

const PROFILE = {
  name: "Jordan Taylor",
  email: "jordan@example.com",
  phone: "555-0100",
  links: [{ type: "github", url: "https://github.com/jordan" }],
  summary: "Backend student building APIs.",
  skills: ["Python", "React"],
  experience: [
    {
      title: "Intern",
      company: "Acme",
      start_date: "May 2025",
      end_date: "Aug 2025",
      bullets: ["Built APIs"],
    },
  ],
  education: [
    {
      education_level: "school",
      institution: "Springfield High",
      school_class: "12th",
      passing_year: "2022",
      marks: "92%",
      board: "CBSE",
    },
    {
      education_level: "graduation",
      degree: "B.S. Computer Science",
      institution: "State University",
      start_year: "2022",
      end_year: "2026",
      cgpa: "3.8/4.0",
    },
  ],
  projects: [
    {
      name: "Recipe Box",
      description: "Stores recipes\nSimple search",
      tech: ["Python", "Docker"],
      bullets: [],
    },
  ],
  certifications: ["Meta Certificate"],
};

describe("PreviewPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    URL.createObjectURL = vi.fn(() => "blob:resume");
    URL.revokeObjectURL = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  test("renders a structured resume preview", () => {
    render(<PreviewPage profile={PROFILE} />);

    expect(
      screen.getByRole("heading", { name: /preview your resume/i })
    ).toBeInTheDocument();
    const resume = screen.getByRole("article", { name: /resume preview/i });
    expect(resume).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Jordan Taylor" })).toBeInTheDocument();
    expect(screen.getByText("jordan@example.com")).toBeInTheDocument();
    expect(screen.getByText("Python, React")).toBeInTheDocument();
    expect(screen.getByText("Intern")).toBeInTheDocument();
    expect(screen.getByText("Acme")).toBeInTheDocument();
    expect(screen.getByText("Class 12th")).toBeInTheDocument();
    expect(screen.getByText("Springfield High")).toBeInTheDocument();
    expect(screen.getByText("B.S. Computer Science")).toBeInTheDocument();
    expect(screen.getByText("State University")).toBeInTheDocument();
    expect(screen.getByText(/CGPA: 3\.8\/4\.0/)).toBeInTheDocument();
    expect(screen.getByText("Simple search")).toBeInTheDocument();
  });

  test("marks export actions as coming soon and does not download or print", () => {
    const printSpy = vi.spyOn(window, "print").mockImplementation(() => {});
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => {});
    render(<PreviewPage profile={PROFILE} />);

    for (const name of [/print \/ save as pdf/i, /download \.tex/i]) {
      const button = screen.getByRole("button", { name });
      expect(button).toHaveAttribute("aria-disabled", "true");
      expect(button.closest(".coming-soon-button")).toHaveAttribute(
        "data-tooltip",
        "Coming soon"
      );
      fireEvent.click(button);
    }

    expect(printSpy).not.toHaveBeenCalled();
    expect(clickSpy).not.toHaveBeenCalled();
    expect(URL.createObjectURL).not.toHaveBeenCalled();
  });
});
