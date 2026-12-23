from fastapi import APIRouter, Depends, File, UploadFile

from api.dependencies import enforce_ai_limits, get_ai_client
from core.config import Settings, get_settings
from schemas.improve import ImproveRequest, ImproveResponse
from schemas.resume import ResumeProfile
from services.ai_client import InterviewAIClient
from services.improve_service import ImproveService
from services.resume_service import ResumeService
from utils.pdf_extractor import extract_pdf_text, validate_pdf_upload
from utils.request_validation import validate_tool_request

router = APIRouter(prefix="/resume", tags=["Resume"])


@router.post(
    "/parse",
    response_model=ResumeProfile,
    dependencies=[Depends(enforce_ai_limits)],
)
async def parse_resume(
    resume: UploadFile = File(...),
    settings: Settings = Depends(get_settings),
    ai_client: InterviewAIClient = Depends(get_ai_client),
) -> ResumeProfile:
    """Validate an uploaded PDF resume and return a structured profile."""
    await validate_pdf_upload(resume, settings.max_resume_size_bytes)
    resume_text = await extract_pdf_text(resume)
    return await ResumeService(ai_client).parse_resume(resume_text)


@router.post(
    "/improve",
    response_model=ImproveResponse,
    dependencies=[Depends(enforce_ai_limits)],
)
async def improve_resume(
    request: ImproveRequest,
    settings: Settings = Depends(get_settings),
    ai_client: InterviewAIClient = Depends(get_ai_client),
) -> ImproveResponse:
    """Return grounded, section-specific suggestions for improving a profile."""
    validate_tool_request(request.profile, request.job_description, settings)
    return await ImproveService(ai_client).improve_profile(
        request.profile, request.job_description
    )
