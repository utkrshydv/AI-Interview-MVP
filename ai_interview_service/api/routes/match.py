from fastapi import APIRouter, Depends, HTTPException, status

from api.dependencies import enforce_ai_limits, get_ai_client
from core.config import Settings, get_settings
from schemas.match import (
    MatchRequest,
    MatchResponse,
    MultiMatchRequest,
    MultiMatchResponse,
    MultiMatchResult,
)
from services.ai_client import InterviewAIClient
from services.match_service import MatchService
from utils.request_validation import validate_tool_request

router = APIRouter(tags=["Match"])

MAX_JOB_DESCRIPTIONS = 5


@router.post(
    "/match",
    response_model=MatchResponse,
    dependencies=[Depends(enforce_ai_limits)],
)
async def match_resume(
    request: MatchRequest,
    settings: Settings = Depends(get_settings),
    ai_client: InterviewAIClient = Depends(get_ai_client),
) -> MatchResponse:
    """Compare a structured profile against a job description."""
    validate_tool_request(
        request.profile,
        request.job_description,
        settings,
        require_job_description=True,
    )
    return await MatchService(ai_client).match_profile(
        request.profile, request.job_description
    )


@router.post(
    "/match/multiple",
    response_model=MultiMatchResponse,
    dependencies=[Depends(enforce_ai_limits)],
)
async def match_multiple_resumes(
    request: MultiMatchRequest,
    settings: Settings = Depends(get_settings),
    ai_client: InterviewAIClient = Depends(get_ai_client),
) -> MultiMatchResponse:
    """Compare a structured profile against up to five job descriptions."""
    descriptions = [description.strip() for description in request.job_descriptions]
    if not descriptions:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please provide at least one job description.",
        )
    if len(descriptions) > MAX_JOB_DESCRIPTIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                f"You can compare up to {MAX_JOB_DESCRIPTIONS} job descriptions "
                "at a time."
            ),
        )
    for description in descriptions:
        if not description:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Each job description must contain some text.",
            )
        validate_tool_request(request.profile, description, settings)

    matches = await MatchService(ai_client).match_profiles(
        request.profile, descriptions
    )
    return MultiMatchResponse(
        results=[
            MultiMatchResult(job_description=description, **match.model_dump())
            for description, match in zip(descriptions, matches)
        ]
    )
