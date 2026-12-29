from schemas.resume import (
    CertificationEntry,
    EducationEntry,
    ExperienceEntry,
    ProfileLink,
    ProjectEntry,
    ResumeProfile,
)
from services.ai_client import InterviewAIClient

_SENTINEL_VALUES = {
    "",
    "-",
    "n/a",
    "na",
    "none",
    "null",
    "not provided",
    "not specified",
    "unknown",
}


def _clean_text(value: str) -> str:
    stripped = value.strip()
    return "" if stripped.lower() in _SENTINEL_VALUES else stripped


def _clean_list(values: list[str]) -> list[str]:
    cleaned: list[str] = []
    seen: set[str] = set()
    for value in values:
        text = _clean_text(value)
        key = text.lower()
        if text and key not in seen:
            seen.add(key)
            cleaned.append(text)
    return cleaned


def infer_link_type(url: str) -> str:
    """Infer a link type from its URL domain where possible."""
    lowered = url.lower()
    if "linkedin.com" in lowered:
        return "linkedin"
    if "github.com" in lowered:
        return "github"
    if any(
        hint in lowered
        for hint in (
            "portfolio",
            "vercel.app",
            "netlify.app",
            "notion.site",
            "github.io",
            "about.me",
        )
    ):
        return "portfolio"
    return "other"


def sanitize_profile(profile: ResumeProfile) -> ResumeProfile:
    """Remove placeholder sentinel values and normalise link types."""
    links: list[ProfileLink] = []
    for link in profile.links:
        url = _clean_text(link.url)
        if not url:
            continue
        inferred = infer_link_type(url)
        link_type = inferred if inferred != "other" else link.type
        links.append(ProfileLink(type=link_type, url=url))

    experience: list[ExperienceEntry] = []
    for entry in profile.experience:
        cleaned = ExperienceEntry(
            title=_clean_text(entry.title),
            company=_clean_text(entry.company),
            start_date=_clean_text(entry.start_date),
            end_date=_clean_text(entry.end_date),
            bullets=_clean_list(entry.bullets),
        )
        if cleaned.title or cleaned.company or cleaned.bullets:
            experience.append(cleaned)

    education: list[EducationEntry] = []
    for entry in profile.education:
        cleaned = EducationEntry(
            education_level=entry.education_level,
            degree=_clean_text(entry.degree),
            institution=_clean_text(entry.institution),
            start_year=_clean_text(entry.start_year),
            end_year=_clean_text(entry.end_year),
            cgpa=_clean_text(entry.cgpa),
            school_class=entry.school_class,
            passing_year=_clean_text(entry.passing_year),
            marks=_clean_text(entry.marks),
            board=_clean_text(entry.board),
            dates=_clean_text(entry.dates),
            details=_clean_text(entry.details),
        )
        if (
            cleaned.degree
            or cleaned.institution
            or cleaned.start_year
            or cleaned.end_year
            or cleaned.cgpa
            or cleaned.school_class
            or cleaned.passing_year
            or cleaned.marks
            or cleaned.board
            or cleaned.dates
            or cleaned.details
        ):
            education.append(cleaned)

    projects: list[ProjectEntry] = []
    for entry in profile.projects:
        cleaned = ProjectEntry(
            name=_clean_text(entry.name),
            description=_clean_text(entry.description),
            tech=_clean_list(entry.tech),
            bullets=_clean_list(entry.bullets),
        )
        if cleaned.name or cleaned.description or cleaned.bullets:
            projects.append(cleaned)

    certifications: list[CertificationEntry] = []
    seen_certs: set[tuple[str, str]] = set()
    for cert in profile.certifications:
        name = _clean_text(cert.name)
        url = _clean_text(cert.url)
        if not name:
            continue
        key = (name.lower(), url.lower())
        if key not in seen_certs:
            seen_certs.add(key)
            certifications.append(CertificationEntry(name=name, url=url))

    return ResumeProfile(
        name=_clean_text(profile.name),
        email=_clean_text(profile.email),
        phone=_clean_text(profile.phone),
        links=links,
        summary=_clean_text(profile.summary),
        skills=_clean_list(profile.skills),
        experience=experience,
        education=education,
        projects=projects,
        certifications=certifications,
    )


def format_profile_as_text(profile: ResumeProfile) -> str:
    """Flatten a structured profile into readable text for interview prompts."""
    sections: list[str] = []

    if profile.name:
        sections.append(profile.name)

    contact_parts = [
        part
        for part in (
            profile.email,
            profile.phone,
            *(link.url for link in profile.links),
        )
        if part
    ]
    if contact_parts:
        sections.append("Contact: " + " | ".join(contact_parts))

    if profile.summary:
        sections.append(f"Summary:\n{profile.summary}")

    if profile.skills:
        sections.append("Skills: " + ", ".join(profile.skills))

    if profile.experience:
        lines = ["Experience:"]
        for entry in profile.experience:
            dates = " - ".join(
                part for part in (entry.start_date, entry.end_date) if part
            )
            header = " | ".join(
                part
                for part in (entry.title, entry.company, dates)
                if part
            )
            if header:
                lines.append(header)
            lines.extend(f"- {bullet}" for bullet in entry.bullets)
        sections.append("\n".join(lines))

    if profile.education:
        lines = ["Education:"]
        for entry in profile.education:
            if entry.education_level == "school":
                parts = (
                    entry.institution,
                    entry.school_class,
                    entry.passing_year,
                    entry.marks,
                    entry.board,
                )
            else:
                duration = entry.dates or " - ".join(
                    part
                    for part in (entry.start_year, entry.end_year)
                    if part
                )
                parts = (
                    entry.degree,
                    entry.institution,
                    duration,
                    entry.cgpa,
                )
            header = " | ".join(part for part in parts if part)
            if header:
                lines.append(header)
            if entry.details:
                lines.append(entry.details)
        sections.append("\n".join(lines))

    if profile.projects:
        lines = ["Projects:"]
        for entry in profile.projects:
            header = entry.name
            if entry.description:
                header = f"{header}: {entry.description}" if header else entry.description
            if header:
                lines.append(header)
            if entry.tech:
                lines.append("Tech: " + ", ".join(entry.tech))
            lines.extend(f"- {bullet}" for bullet in entry.bullets)
        sections.append("\n".join(lines))

    if profile.certifications:
        cert_lines = ["Certifications:"]
        for cert in profile.certifications:
            if cert.url:
                cert_lines.append(f"- {cert.name} ({cert.url})")
            else:
                cert_lines.append(f"- {cert.name}")
        sections.append("\n".join(cert_lines))

    return "\n\n".join(section for section in sections if section.strip())


def derive_job_title(job_description: str) -> str:
    """Derive a short job title for interview context from the job description."""
    lines = [
        line.strip(" \t#*-:–—")
        for line in job_description.splitlines()
        if line.strip()
    ]
    if not lines:
        return "Target Role"
    for line in lines[:3]:
        if len(line) <= 120:
            return line
    return lines[0][:120]


class ResumeService:
    """Parses resume text into a validated, sanitised ResumeProfile."""

    def __init__(self, ai_client: InterviewAIClient) -> None:
        self._ai_client = ai_client

    async def parse_resume(self, resume_text: str) -> ResumeProfile:
        """Parse resume text with the AI provider and sanitise the result."""
        profile = await self._ai_client.parse_resume(resume_text)
        return sanitize_profile(profile)
