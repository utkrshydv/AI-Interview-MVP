const asText = (value) => (typeof value === "string" ? value.trim() : "");

export const formatDateRange = (start, end) => {
  const from = asText(start);
  const to = asText(end);
  if (from && to) {
    return from === to ? from : `${from} – ${to}`;
  }
  return from || to;
};

export const getProfileLinks = (profile) =>
  (Array.isArray(profile?.links) ? profile.links : [])
    .map((link) => ({
      type: asText(link?.type) || "other",
      url: asText(link?.url),
    }))
    .filter((link) => link.url);

export const formatLinkLabel = (link) => {
  const labels = {
    linkedin: "LinkedIn",
    github: "GitHub",
    portfolio: "Portfolio",
    other: "Link",
  };
  return labels[link.type] || "Link";
};

export const getSummary = (profile) => asText(profile?.summary);

export const getSkills = (profile) =>
  (Array.isArray(profile?.skills) ? profile.skills : [])
    .map(asText)
    .filter(Boolean);

export const normalizeSafeUrl = (value) => {
  const raw = asText(value);
  if (!raw) return "";
  if (/^https?:\/\//i.test(raw)) return raw;
  if (/^[a-z][a-z0-9+.-]*:/i.test(raw)) return "";
  return `https://${raw}`;
};

export const getCertifications = (profile) =>
  (Array.isArray(profile?.certifications) ? profile.certifications : [])
    .map((item) => {
      if (typeof item === "string") {
        return { name: asText(item), url: "" };
      }
      if (item && typeof item === "object") {
        return { name: asText(item.name), url: asText(item.url) };
      }
      return { name: "", url: "" };
    })
    .filter((item) => item.name);

export const getExperienceEntries = (profile) =>
  (Array.isArray(profile?.experience) ? profile.experience : [])
    .map((entry) => ({
      role: asText(entry?.title),
      company: asText(entry?.company),
      title: [asText(entry?.title), asText(entry?.company)]
        .filter(Boolean)
        .join(" — "),
      dates: formatDateRange(entry?.start_date, entry?.end_date),
      bullets: (Array.isArray(entry?.bullets) ? entry.bullets : [])
        .map(asText)
        .filter(Boolean),
    }))
    .filter(
      (entry) => entry.title || entry.dates || entry.bullets.length > 0
    );

export const getEducationEntries = (profile) =>
  (Array.isArray(profile?.education) ? profile.education : [])
    .map((entry) => {
      if (asText(entry?.education_level) === "school") {
        const classLabel = asText(entry?.school_class)
          ? `Class ${asText(entry.school_class)}`
          : "";
        return {
          heading: classLabel || asText(entry?.institution),
          institution: classLabel ? asText(entry?.institution) : "",
          title: [classLabel, asText(entry?.institution)]
            .filter(Boolean)
            .join(" — "),
          meta: [
            asText(entry?.board),
            asText(entry?.passing_year),
            asText(entry?.marks),
          ]
            .filter(Boolean)
            .join(" · "),
          details: asText(entry?.details),
        };
      }
      const degree = asText(entry?.degree);
      const institution = asText(entry?.institution);
      return {
        heading: degree || institution,
        institution: degree ? institution : "",
        title: [degree, institution].filter(Boolean).join(" — "),
        meta: [
          formatDateRange(entry?.start_year, entry?.end_year) ||
            asText(entry?.dates),
          asText(entry?.cgpa) ? `CGPA: ${asText(entry.cgpa)}` : "",
        ]
          .filter(Boolean)
          .join(" · "),
        details: asText(entry?.details),
      };
    })
    .filter((entry) => entry.title || entry.meta || entry.details);

export const getProjectEntries = (profile) =>
  (Array.isArray(profile?.projects) ? profile.projects : [])
    .map((entry) => {
      const description = asText(entry?.description);
      const legacyBullets = (Array.isArray(entry?.bullets) ? entry.bullets : [])
        .map(asText)
        .filter(Boolean);
      const lines = [description, ...legacyBullets]
        .flatMap((value) => value.split(/\r?\n/))
        .map((line) => line.replace(/^[-•*]\s*/, "").trim())
        .filter(Boolean);
      return {
        name: asText(entry?.name),
        tech: (Array.isArray(entry?.tech) ? entry.tech : [])
          .map(asText)
          .filter(Boolean),
        lines,
      };
    })
    .filter((entry) => entry.name || entry.tech.length > 0 || entry.lines.length > 0);
