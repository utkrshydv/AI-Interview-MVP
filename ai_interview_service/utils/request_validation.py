from fastapi import HTTPException, status

from core.config import Settings
from schemas.resume import ResumeProfile, profile_serialized_size


def validate_tool_request(
    profile: ResumeProfile,
    job_description: str,
    settings: Settings,
    require_job_description: bool = False,
) -> None:
    """Reject oversized or invalid tool requests before calling the AI provider."""
    if require_job_description and not job_description.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please provide a job description.",
        )

    if len(job_description) > settings.max_job_description_chars:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                "Job description is too long. Maximum length is "
                f"{settings.max_job_description_chars} characters."
            ),
        )

    if profile_serialized_size(profile) > settings.max_profile_chars:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Resume profile data is too large. Please shorten it and try again.",
        )
