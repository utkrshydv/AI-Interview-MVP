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

const EDUCATION_LEVELS = [
  "school",
  "graduation",
  "post_graduation",
  "diploma",
  "other",
];

const normalizeEducationLevel = (item) => {
  const raw = asString(item.education_level).toLowerCase();
  if (EDUCATION_LEVELS.includes(raw)) {
    return raw;
  }
  if (
    asString(item.school_class) ||
    asString(item.passing_year) ||
    asString(item.marks) ||
    asString(item.board)
  ) {
    return "school";
  }
  const degree = asString(item.degree).toLowerCase();
  if (degree.includes("post") || degree.includes("master") || degree.includes("mba")) {
    return "post_graduation";
  }
  if (degree.includes("diploma")) {
    return "diploma";
  }
  return "graduation";
};

const splitYearRange = (text) => {
  const years = asString(text).match(/\d{4}/g);
  if (!years || years.length === 0) {
    return ["", ""];
  }
  if (years.length === 1) {
    return [years[0], ""];
  }
  return [years[0], years[years.length - 1]];
};

const normalizeSchoolClass = (value) => {
  const text = asString(value).toLowerCase();
  if (text.includes("12")) return "12th";
  if (text.includes("10")) return "10th";
  return "";
};

const asEducation = (value) =>
  Array.isArray(value)
    ? value.filter((item) => item && typeof item === "object").map((item) => {
        const educationLevel = normalizeEducationLevel(item);
        const [legacyStart, legacyEnd] = splitYearRange(item.dates);
        return {
          education_level: educationLevel,
          degree: asString(item.degree),
          institution: asString(item.institution),
          start_year: asString(item.start_year) || legacyStart,
          end_year: asString(item.end_year) || legacyEnd,
          cgpa: asString(item.cgpa),
          school_class: normalizeSchoolClass(item.school_class),
          passing_year: asString(item.passing_year),
          marks: asString(item.marks),
          board: asString(item.board),
          details: asString(item.details),
        };
      })
    : [];

const combineProjectDescription = (item) => {
  const description = asString(item.description).trim();
  const highlights = asStringList(item.bullets)
    .map((line) => line.trim())
    .filter(Boolean);
  if (description && highlights.length > 0) {
    return `${description}\n${highlights.join("\n")}`;
  }
  return description || highlights.join("\n");
};

const asProjects = (value) =>
  Array.isArray(value)
    ? value.filter((item) => item && typeof item === "object").map((item) => ({
        name: asString(item.name),
        description: combineProjectDescription(item),
        tech: asStringList(item.tech),
        bullets: [],
      }))
    : [];

const asCertifications = (value) =>
  Array.isArray(value)
    ? value
        .map((item) => {
          if (typeof item === "string") {
            return { name: item.trim(), url: "" };
          }
          if (item && typeof item === "object") {
            return {
              name: asString(item.name).trim(),
              url: asString(item.url).trim(),
            };
          }
          return null;
        })
        .filter((item) => item && (item.name || item.url))
    : [];

export const createEmptyCertification = () => ({ name: "", url: "" });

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
  education_level: "graduation",
  degree: "",
  institution: "",
  start_year: "",
  end_year: "",
  cgpa: "",
  school_class: "",
  passing_year: "",
  marks: "",
  board: "",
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
    certifications: asCertifications(raw.certifications),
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

const escapeRegExp = (value) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const replaceOnce = (text, before, after) => {
  const source = asString(text);
  const needle = asString(before).trim();
  const replacement = asString(after).trim();
  if (!source || !needle || !replacement) {
    return null;
  }
  const exactIndex = source.indexOf(needle);
  if (exactIndex !== -1) {
    return (
      source.slice(0, exactIndex) +
      replacement +
      source.slice(exactIndex + needle.length)
    );
  }
  const pattern = new RegExp(
    needle.split(/\s+/).map(escapeRegExp).join("\\s+"),
    "i"
  );
  const match = source.match(pattern);
  if (!match) {
    return null;
  }
  return (
    source.slice(0, match.index) +
    replacement +
    source.slice(match.index + match[0].length)
  );
};

const replaceInFields = (entry, fields, before, after) => {
  const next = { ...entry };
  for (const field of fields) {
    if (typeof next[field] !== "string") {
      continue;
    }
    const replaced = replaceOnce(next[field], before, after);
    if (replaced !== null) {
      next[field] = replaced;
      return next;
    }
  }
  return null;
};

const replaceInBullets = (entry, before, after) => {
  let changed = false;
  const bullets = asStringList(entry.bullets).map((bullet) => {
    if (changed) {
      return bullet;
    }
    const replaced = replaceOnce(bullet, before, after);
    if (replaced === null) {
      return bullet;
    }
    changed = true;
    return replaced;
  });
  return changed ? { ...entry, bullets } : null;
};

const replaceInCommaList = (items, before, after) => {
  const list = asStringList(items);
  const replaced = replaceOnce(list.join(", "), before, after);
  return replaced === null ? null : parseCommaList(replaced);
};

const applyToEntries = (entries, replacer) => {
  let applied = false;
  const nextEntries = (Array.isArray(entries) ? entries : []).map((entry) => {
    if (applied || !entry || typeof entry !== "object") {
      return entry;
    }
    const next = replacer(entry);
    if (next) {
      applied = true;
      return next;
    }
    return entry;
  });
  return applied ? nextEntries : null;
};

export const applySuggestionToProfile = (profile, suggestion) => {
  if (!profile || !suggestion || suggestion.needs_user_input) {
    return null;
  }
  const before = asString(suggestion.before).trim();
  const after = asString(suggestion.after).trim();
  if (!before || !after) {
    return null;
  }

  if (suggestion.section === "summary") {
    const summary = replaceOnce(profile.summary, before, after);
    return summary === null ? null : { ...profile, summary };
  }

  if (suggestion.section === "skills") {
    const skills = replaceInCommaList(profile.skills, before, after);
    return skills === null ? null : { ...profile, skills };
  }

  if (suggestion.section === "experience") {
    const experience = applyToEntries(profile.experience, (entry) => {
      return (
        replaceInFields(
          entry,
          ["title", "company", "start_date", "end_date"],
          before,
          after
        ) || replaceInBullets(entry, before, after)
      );
    });
    return experience === null ? null : { ...profile, experience };
  }

  if (suggestion.section === "education") {
    const education = applyToEntries(profile.education, (entry) => {
      return replaceInFields(
        entry,
        [
          "education_level",
          "degree",
          "institution",
          "start_year",
          "end_year",
          "cgpa",
          "school_class",
          "passing_year",
          "marks",
          "board",
          "dates",
          "details",
        ],
        before,
        after
      );
    });
    return education === null ? null : { ...profile, education };
  }

  if (suggestion.section === "projects") {
    const projects = applyToEntries(profile.projects, (entry) => {
      const fieldOrBullet =
        replaceInFields(entry, ["name", "description"], before, after) ||
        replaceInBullets(entry, before, after);
      if (fieldOrBullet) {
        return fieldOrBullet;
      }
      const tech = replaceInCommaList(entry.tech, before, after);
      return tech === null ? null : { ...entry, tech };
    });
    return projects === null ? null : { ...profile, projects };
  }

  return null;
};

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
