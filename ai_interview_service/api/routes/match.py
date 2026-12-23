from fastapi import APIRouter, Depends

from api.dependencies import enforce_ai_limits, get_ai_client
from core.config import Settings, get_settings
from schemas.match import MatchRequest, MatchResponse
from services.ai_client import InterviewAIClient
from services.match_service import MatchService
from utils.request_validation import validate_tool_request

router = APIRouter(tags=["Match"])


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
