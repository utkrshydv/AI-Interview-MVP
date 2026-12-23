const asString = (value) => (typeof value === "string" ? value : "");

const asStringList = (value) =>
  Array.isArray(value)
    ? value.filter((item) => typeof item === "string")
    : [];

const asLinks = (value) =>
  Array.isArray(value)
    ? value
        .filter((item) => item && typeof item === "object")
        .map((item) => ({
          type: ["linkedin", "github", "portfolio", "other"].includes(item.type)
            ? item.type
            : "other",
          url: asString(item.url),
        }))
    : [];

const asExperience = (value) =>
  Array.isArray(value)
    ? value.filter((item) => item && typeof item === "object").map((item) => ({
        title: asString(item.title),
        company: asString(item.company),
        start_date: asString(item.start_date),
        end_date: asString(item.end_date),
        bullets: asStringList(item.bullets),
      }))
    : [];

const asEducation = (value) =>
  Array.isArray(value)
    ? value.filter((item) => item && typeof item === "object").map((item) => ({
        degree: asString(item.degree),
        institution: asString(item.institution),
        dates: asString(item.dates),
        details: asString(item.details),
      }))
    : [];

const asProjects = (value) =>
  Array.isArray(value)
    ? value.filter((item) => item && typeof item === "object").map((item) => ({
        name: asString(item.name),
        description: asString(item.description),
        tech: asStringList(item.tech),
        bullets: asStringList(item.bullets),
      }))
    : [];

export const createEmptyProfile = () => ({
  name: "",
  email: "",
  phone: "",
  links: [],
  summary: "",
  skills: [],
  experience: [],
  education: [],
  projects: [],
  certifications: [],
});

export const createEmptyLink = () => ({ type: "other", url: "" });

export const createEmptyExperience = () => ({
  title: "",
  company: "",
  start_date: "",
  end_date: "",
  bullets: [],
});

export const createEmptyEducation = () => ({
  degree: "",
  institution: "",
  dates: "",
  details: "",
});

export const createEmptyProject = () => ({
  name: "",
  description: "",
  tech: [],
  bullets: [],
});

export const normalizeProfile = (raw) => {
  if (!raw || typeof raw !== "object") {
    return null;
  }
  return {
    name: asString(raw.name),
    email: asString(raw.email),
    phone: asString(raw.phone),
    links: asLinks(raw.links),
    summary: asString(raw.summary),
    skills: asStringList(raw.skills),
    experience: asExperience(raw.experience),
    education: asEducation(raw.education),
    projects: asProjects(raw.projects),
    certifications: asStringList(raw.certifications),
  };
};

export const parseCommaList = (text) =>
  text
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

export const parseLines = (text) =>
  text
    .split("\n")
    .map((line) => line.replace(/^[-•*]\s*/, "").trim())
    .filter(Boolean);

export const profileHasContent = (profile) => {
  if (!profile) return false;
  return Boolean(
    profile.name.trim() ||
      profile.summary.trim() ||
      profile.skills.length ||
      profile.experience.length ||
      profile.education.length ||
      profile.projects.length ||
      profile.certifications.length
  );
};
