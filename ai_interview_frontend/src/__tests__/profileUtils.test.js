import { describe, expect, test } from "vitest";
import { applySuggestionToProfile } from "../utils/profile";

const PROFILE = {
  name: "Jordan Taylor",
  email: "",
  phone: "",
  links: [],
  summary: "Student building APIs.",
  skills: ["Python", "SQL"],
  experience: [
    {
      title: "Intern",
      company: "Acme",
      start_date: "May 2025",
      end_date: "Aug 2025",
      bullets: ["Built APIs", "Wrote tests"],
    },
  ],
  education: [
    {
      education_level: "school",
      degree: "",
      institution: "Springfield High",
      start_year: "",
      end_year: "",
      cgpa: "",
      school_class: "12th",
      passing_year: "2022",
      marks: "92%",
      board: "CBSE",
      details: "",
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
  certifications: [],
};

describe("applySuggestionToProfile", () => {
  test("replaces a summary rewrite without mutating the original profile", () => {
    const next = applySuggestionToProfile(PROFILE, {
      section: "summary",
      before: "Student building APIs.",
      after: "Student building tested Python APIs.",
      needs_user_input: false,
    });

    expect(next.summary).toBe("Student building tested Python APIs.");
    expect(PROFILE.summary).toBe("Student building APIs.");
    expect(next).not.toBe(PROFILE);
  });

  test("matches whitespace and case differences from the verified suggestion", () => {
    const next = applySuggestionToProfile(PROFILE, {
      section: "summary",
      before: "student   building apis.",
      after: "Backend-focused student building APIs.",
      needs_user_input: false,
    });

    expect(next.summary).toBe("Backend-focused student building APIs.");
  });

  test("applies skill, experience, education, and project rewrites", () => {
    const skills = applySuggestionToProfile(PROFILE, {
      section: "skills",
      before: "Python",
      after: "Python, FastAPI",
      needs_user_input: false,
    });
    expect(skills.skills).toEqual(["Python", "FastAPI", "SQL"]);

    const experience = applySuggestionToProfile(PROFILE, {
      section: "experience",
      before: "Wrote tests",
      after: "Wrote automated tests",
      needs_user_input: false,
    });
    expect(experience.experience[0].bullets).toEqual([
      "Built APIs",
      "Wrote automated tests",
    ]);

    const education = applySuggestionToProfile(PROFILE, {
      section: "education",
      before: "CBSE",
      after: "CBSE Board",
      needs_user_input: false,
    });
    expect(education.education[0].board).toBe("CBSE Board");

    const projects = applySuggestionToProfile(PROFILE, {
      section: "projects",
      before: "Simple search",
      after: "Fast full-text search",
      needs_user_input: false,
    });
    expect(projects.projects[0].description).toBe(
      "Stores recipes\nFast full-text search"
    );
    expect(projects.projects[0].tech).toEqual(["Python", "Docker"]);
  });

  test("refuses suggestions that need input or cannot be located", () => {
    expect(
      applySuggestionToProfile(PROFILE, {
        section: "summary",
        before: "Anything",
        after: "New text",
        needs_user_input: true,
      })
    ).toBeNull();
    expect(
      applySuggestionToProfile(PROFILE, {
        section: "summary",
        before: "Not in the summary",
        after: "New text",
        needs_user_input: false,
      })
    ).toBeNull();
  });
});
