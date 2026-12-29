import {
  formatLinkLabel,
  getCertifications,
  getEducationEntries,
  getExperienceEntries,
  getProfileLinks,
  getProjectEntries,
  getSkills,
  getSummary,
} from "./resumeFormat";

const LATEX_ESCAPES = {
  "\\": "\\textbackslash{}",
  "{": "\\{",
  "}": "\\}",
  $: "\\$",
  "&": "\\&",
  "#": "\\#",
  "^": "\\^{}",
  _: "\\_",
  "~": "\\textasciitilde{}",
  "%": "\\%",
  "–": "--",
  "—": "---",
  "·": "$\\cdot$",
  "•": "-",
  "…": "\\ldots{}",
  "‘": "`",
  "’": "'",
  "“": "``",
  "”": "''",
};

export const escapeLatex = (value) => {
  const text = value == null ? "" : String(value);
  return text.replace(
    /[\\{}$&#^_~%–—·•…‘’“”]/g,
    (character) => LATEX_ESCAPES[character]
  );
};

const itemize = (items) => [
  "\\begin{itemize}[leftmargin=*,nosep]",
  ...items.map((item) => `  \\item ${escapeLatex(item)}`),
  "\\end{itemize}",
];

export const buildLatexResume = (profile) => {
  const lines = [
    "\\documentclass[11pt]{article}",
    "\\usepackage[utf8]{inputenc}",
    "\\usepackage[T1]{fontenc}",
    "\\usepackage[margin=0.75in]{geometry}",
    "\\usepackage{enumitem}",
    "\\setlength{\\parindent}{0pt}",
    "\\pagestyle{empty}",
    "",
    "\\begin{document}",
    "",
    "\\begin{center}",
  ];

  const name = (profile?.name || "").trim() || "Resume";
  lines.push(`{\\LARGE \\textbf{${escapeLatex(name)}}}`);

  const contactParts = [];
  const email = (profile?.email || "").trim();
  const phone = (profile?.phone || "").trim();
  if (email) {
    contactParts.push(escapeLatex(email));
  }
  if (phone) {
    contactParts.push(escapeLatex(phone));
  }
  for (const link of getProfileLinks(profile)) {
    contactParts.push(
      `${escapeLatex(formatLinkLabel(link))}: ${escapeLatex(link.url)}`
    );
  }
  if (contactParts.length > 0) {
    lines.push("\\\\[4pt]");
    lines.push(contactParts.join(" $\\cdot$ "));
  }
  lines.push("\\end{center}", "");

  const addSection = (title, bodyLines) => {
    if (!bodyLines || bodyLines.length === 0) {
      return;
    }
    lines.push(`\\section*{${escapeLatex(title)}}`);
    lines.push(...bodyLines, "");
  };

  const summary = getSummary(profile);
  if (summary) {
    addSection("Summary", [escapeLatex(summary)]);
  }

  const skills = getSkills(profile);
  if (skills.length > 0) {
    addSection("Skills", [skills.map(escapeLatex).join(", ")]);
  }

  const experience = getExperienceEntries(profile);
  if (experience.length > 0) {
    const body = [];
    for (const entry of experience) {
      if (entry.title || entry.dates) {
        const heading = [
          entry.title ? `\\textbf{${escapeLatex(entry.title)}}` : "",
          entry.dates ? `\\hfill ${escapeLatex(entry.dates)}` : "",
        ]
          .filter(Boolean)
          .join(" ");
        body.push(heading);
      }
      if (entry.bullets.length > 0) {
        body.push(...itemize(entry.bullets));
      }
      body.push("");
    }
    addSection("Experience", body);
  }

  const education = getEducationEntries(profile);
  if (education.length > 0) {
    const body = [];
    for (const entry of education) {
      if (entry.title || entry.meta) {
        const heading = [
          entry.title ? `\\textbf{${escapeLatex(entry.title)}}` : "",
          entry.meta ? `\\hfill ${escapeLatex(entry.meta)}` : "",
        ]
          .filter(Boolean)
          .join(" ");
        body.push(heading);
      }
      if (entry.details) {
        body.push(escapeLatex(entry.details));
      }
      body.push("");
    }
    addSection("Education", body);
  }

  const projects = getProjectEntries(profile);
  if (projects.length > 0) {
    const body = [];
    for (const project of projects) {
      const tech = project.tech.length
        ? ` \\textit{(${project.tech.map(escapeLatex).join(", ")})}`
        : "";
      if (project.name || tech) {
        body.push(`\\textbf{${escapeLatex(project.name)}}${tech}`);
      }
      if (project.lines.length > 0) {
        body.push(...itemize(project.lines));
      }
      body.push("");
    }
    addSection("Projects", body);
  }

  const certifications = getCertifications(profile);
  if (certifications.length > 0) {
    addSection(
      "Certifications",
      itemize(
        certifications.map((cert) =>
          cert.url ? `${cert.name} (${cert.url})` : cert.name
        )
      )
    );
  }

  lines.push("\\end{document}", "");
  return lines.join("\n");
};

export const downloadLatexResume = (profile, fileName = "resume.tex") => {
  const content = buildLatexResume(profile);
  if (typeof document === "undefined") {
    return content;
  }
  const blob = new Blob([content], {
    type: "application/x-tex;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  return content;
};
