import re

from fastapi import HTTPException, status

from schemas.improve import ImproveResponse, Suggestion
from schemas.resume import ResumeProfile
from services.ai_client import InterviewAIClient

MAX_SUGGESTIONS = 8
_PRIORITY_ORDER = {"high": 0, "medium": 1, "low": 2}
_NUMBER_RE = re.compile(r"\d+(?:[.,]\d+)?%?")


def _normalize(text: str) -> str:
    return re.sub(r"\s+", " ", text).strip().lower()


def _section_texts(profile: ResumeProfile) -> dict[str, str]:
    experience_parts: list[str] = []
    for entry in profile.experience:
        experience_parts.extend(
            [
                entry.title,
                entry.company,
                entry.start_date,
                entry.end_date,
                *entry.bullets,
            ]
        )

    education_parts: list[str] = []
    for entry in profile.education:
        education_parts.extend(
            [
                entry.education_level,
                entry.degree,
                entry.institution,
                entry.start_year,
                entry.end_year,
                entry.cgpa,
                entry.school_class,
                entry.passing_year,
                entry.marks,
                entry.board,
                entry.dates,
                entry.details,
            ]
        )

    project_parts: list[str] = []
    for entry in profile.projects:
        project_parts.extend(
            [entry.name, entry.description, *entry.tech, *entry.bullets]
        )

    return {
        "summary": profile.summary,
        "experience": " ".join(part for part in experience_parts if part),
        "education": " ".join(part for part in education_parts if part),
        "projects": " ".join(part for part in project_parts if part),
        "skills": ", ".join(profile.skills),
    }


def _exists_in_section(before: str, section_text: str) -> bool:
    normalized_before = _normalize(before)
    if not normalized_before:
        return False
    return normalized_before in _normalize(section_text)


def _introduces_new_metrics(before: str, after: str, section_text: str) -> bool:
    """Reject rewrites that introduce numbers/metrics absent from the source."""
    source_numbers = set(_NUMBER_RE.findall(f"{section_text} {before}"))
    after_numbers = _NUMBER_RE.findall(after)
    return any(number not in source_numbers for number in after_numbers)


def _ground_and_filter(
    profile: ResumeProfile, suggestions: list[Suggestion]
) -> tuple[list[Suggestion], int]:
    section_texts = _section_texts(profile)
    valid: list[Suggestion] = []

    for suggestion in suggestions:
        section_text = section_texts[suggestion.section]
        before = suggestion.before.strip()
        after = suggestion.after.strip()
        needs_input = suggestion.needs_user_input

        if before:
            if not _exists_in_section(before, section_text):
                continue
            if after:
                if _introduces_new_metrics(before, after, section_text):
                    continue
            elif not needs_input:
                continue
        else:
            if not needs_input:
                continue
            if _normalize(section_text):
                continue

        follow_up = suggestion.follow_up_question.strip()
        if needs_input and not follow_up:
            follow_up = (
                "What specific detail, result, or context would you like to add here?"
            )

        valid.append(
            suggestion.model_copy(
                update={
                    "before": before,
                    "after": after,
                    "follow_up_question": follow_up,
                }
            )
        )

    valid.sort(key=lambda item: _PRIORITY_ORDER[item.priority])
    return valid, len(suggestions)


class ImproveService:
    """Generates grounded, verified resume improvement suggestions."""

    def __init__(self, ai_client: InterviewAIClient) -> None:
        self._ai_client = ai_client

    async def improve_profile(
        self, profile: ResumeProfile, job_description: str
    ) -> ImproveResponse:
        raw = await self._ai_client.improve_resume(profile, job_description)
        valid, total = _ground_and_filter(profile, raw.suggestions)

        if total > 0 and not valid:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=(
                    "AI improvement suggestions could not be verified against "
                    "your resume. Please try again."
                ),
            )

        return ImproveResponse(
            summary=raw.summary,
            suggestions=valid[:MAX_SUGGESTIONS],
        )
