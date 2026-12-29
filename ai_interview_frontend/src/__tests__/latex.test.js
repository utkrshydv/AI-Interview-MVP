import { describe, expect, test } from "vitest";
import { buildLatexResume, escapeLatex } from "../utils/latex";

const PROFILE = {
  name: "A_B & Co",
  email: "a_b@example.com",
  phone: "555-0100",
  links: [
    { type: "github", url: "https://github.com/a_b" },
    { type: "linkedin", url: "https://www.linkedin.com/in/a-b" },
  ],
  summary: "Builds $ APIs with 20% faster responses.",
  skills: ["C++", "Python", "React"],
  experience: [
    {
      title: "Software Intern",
      company: "Acme & Sons",
      start_date: "May 2025",
      end_date: "Aug 2025",
      bullets: ["Cut costs by 20%", "Wrote tests for 15 endpoints"],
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
      name: "Recipe_Box",
      description: "Storage for recipes\nFast search",
      tech: ["Python", "Docker"],
      bullets: [],
    },
  ],
  certifications: ["Meta Certificate (in progress)"],
};

describe("LaTeX export", () => {
  test("escapes special characters and typography", () => {
    expect(escapeLatex("C++ & React_100% {x} #1 ~ $ ^ \\")).toBe(
      "C++ \\& React\\_100\\% \\{x\\} \\#1 \\textasciitilde{} \\$ \\^{} \\textbackslash{}"
    );
    expect(escapeLatex("A – B — C · D… “quoted”")).toBe(
      "A -- B --- C $\\cdot$ D\\ldots{} ``quoted''"
    );
  });

  test("builds a complete, escaped resume document", () => {
    const tex = buildLatexResume(PROFILE);

    expect(tex).toContain("\\documentclass[11pt]{article}");
    expect(tex).toContain("\\begin{document}");
    expect(tex).toContain("\\end{document}");
    expect(tex).toContain("\\textbf{A\\_B \\& Co}");
    expect(tex).toContain("Builds \\$ APIs with 20\\% faster responses.");
    expect(tex).toContain("C++, Python, React");
    expect(tex).toContain("CBSE $\\cdot$ 2022 $\\cdot$ 92\\%");
    expect(tex).toContain("Class 12th $\\cdot$ Springfield High");
    expect(tex).toContain("CGPA: 3.8/4.0");
    expect(tex).toContain("Recipe\\_Box");
    expect(tex).toContain("Cut costs by 20\\%");
    expect(tex).toContain("GitHub: https://github.com/a\\_b");
    for (const section of [
      "Summary",
      "Skills",
      "Experience",
      "Education",
      "Projects",
      "Certifications",
    ]) {
      expect(tex).toContain(`\\section*{${section}}`);
    }
  });

  test("omits empty sections", () => {
    const tex = buildLatexResume({ name: "Jordan Taylor" });
    expect(tex).not.toContain("\\section*");
    expect(tex).toContain("Jordan Taylor");
  });
});
