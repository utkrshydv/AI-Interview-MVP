from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status

from api.dependencies import enforce_ai_limits, get_ai_client
from core.config import Settings, get_settings
from schemas.interview import (
    EndInterviewResponse,
    EvaluationReport,
    GenerateQuestionsResponse,
    InterviewReportResponse,
    ProfileInterviewRequest,
    StartInterviewResponse,
    SubmitAnswerRequest,
    SubmitAnswerResponse,
)
from services.ai_client import InterviewAIClient
from services.interview_service import InterviewService
from services.resume_service import derive_job_title, format_profile_as_text
from store.session_store import InMemorySessionStore
from utils.pdf_extractor import extract_pdf_text, validate_pdf_upload
from utils.request_validation import validate_tool_request

router = APIRouter(prefix="/interview", tags=["Interview"])

_settings = get_settings()
_session_store = InMemorySessionStore(
    ttl_seconds=_settings.session_ttl_seconds,
    max_sessions=_settings.max_sessions,
)
_interview_service = InterviewService(_session_store)


def get_interview_service() -> InterviewService:
    """Dependency provider for InterviewService."""
    return _interview_service


@router.post(
    "/generate-question",
    response_model=GenerateQuestionsResponse,
    dependencies=[Depends(enforce_ai_limits)],
)
async def generate_questions(
    job_title: str = Form(...),
    job_description: str = Form(...),
    resume: UploadFile = File(...),
    settings: Settings = Depends(get_settings),
    interview_service: InterviewService = Depends(get_interview_service),
    ai_client: InterviewAIClient = Depends(get_ai_client),
) -> GenerateQuestionsResponse:
    """Validate uploaded resume, generate tailored questions, and create a session."""
    if len(job_description) > settings.max_job_description_chars:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                "Job description is too long. Maximum length is "
                f"{settings.max_job_description_chars} characters."
            ),
        )

    await validate_pdf_upload(resume, settings.max_resume_size_bytes)
    resume_text = await extract_pdf_text(resume)

    generated = await ai_client.generate_questions_and_intro(
        job_title=job_title,
        job_description=job_description,
        resume_text=resume_text,
    )

    session = interview_service.create_session(
        questions=generated["questions"],
        spoken_questions=generated.get("spoken_questions"),
        intro_text=generated["introText"],
        spoken_intro_text=generated.get("spokenIntroText", ""),
        candidate_name=generated.get("candidate_name", ""),
    )
    return GenerateQuestionsResponse(session_id=session.session_id)


@router.post(
    "/generate-question-from-profile",
    response_model=GenerateQuestionsResponse,
    dependencies=[Depends(enforce_ai_limits)],
)
async def generate_questions_from_profile(
    request: ProfileInterviewRequest,
    settings: Settings = Depends(get_settings),
    interview_service: InterviewService = Depends(get_interview_service),
    ai_client: InterviewAIClient = Depends(get_ai_client),
) -> GenerateQuestionsResponse:
    """Generate tailored questions from a structured profile and create a session."""
    validate_tool_request(request.profile, request.job_description, settings)

    resume_text = format_profile_as_text(request.profile)
    if not resume_text.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Resume profile is empty. Please add some resume details first.",
        )

    job_description = request.job_description.strip()
    job_title = derive_job_title(job_description)

    generated = await ai_client.generate_questions_and_intro(
        job_title=job_title,
        job_description=job_description or "No job description was provided.",
        resume_text=resume_text,
    )

    session = interview_service.create_session(
        questions=generated["questions"],
        spoken_questions=generated.get("spoken_questions"),
        intro_text=generated["introText"],
        spoken_intro_text=generated.get("spokenIntroText", ""),
        candidate_name=generated.get("candidate_name", ""),
    )
    return GenerateQuestionsResponse(session_id=session.session_id)


@router.get("/start/{session_id}", response_model=StartInterviewResponse)
async def start_interview(
    session_id: str,
    interview_service: InterviewService = Depends(get_interview_service),
) -> StartInterviewResponse:
    """Return the spoken intro and first question for an active session."""
    intro_text, first_question, spoken_intro, spoken_first = (
        interview_service.start_session_with_spoken(session_id)
    )
    return StartInterviewResponse(
        introText=intro_text,
        firstQuestion=first_question,
        spokenIntroText=spoken_intro,
        spokenFirstQuestion=spoken_first,
    )


@router.post("/submit", response_model=SubmitAnswerResponse)
async def submit_answer(
    request: SubmitAnswerRequest,
    interview_service: InterviewService = Depends(get_interview_service),
) -> SubmitAnswerResponse:
    """Record a candidate's answer or skip and return the next question if any."""
    next_question = interview_service.submit_answer(
        session_id=request.session_id,
        answer=request.answer,
        skip=request.skip,
    )
    if next_question is None:
        return SubmitAnswerResponse(interviewEnded=True)

    spoken_next = interview_service.get_spoken_question(
        request.session_id, next_question
    )
    return SubmitAnswerResponse(
        interviewEnded=False,
        nextQuestion=next_question,
        spokenNextQuestion=spoken_next,
    )


@router.put("/end/{session_id}", response_model=EndInterviewResponse)
async def end_interview(
    session_id: str,
    interview_service: InterviewService = Depends(get_interview_service),
) -> EndInterviewResponse:
    """Manually terminate an active interview session."""
    interview_service.end_session(session_id)
    return EndInterviewResponse(interviewEnded=True)


@router.get(
    "/report/{session_id}",
    response_model=InterviewReportResponse,
    dependencies=[Depends(enforce_ai_limits)],
)
async def get_report(
    session_id: str,
    interview_service: InterviewService = Depends(get_interview_service),
    ai_client: InterviewAIClient = Depends(get_ai_client),
) -> InterviewReportResponse:
    """Return the cached evaluation report, generating it once if needed."""
    cached = interview_service.get_cached_report(session_id)
    if cached is not None:
        return InterviewReportResponse(result=cached)

    session = interview_service.get_session(session_id)
    evaluation = await ai_client.evaluate_answers(session.answers)
    report = EvaluationReport.model_validate(evaluation).model_dump()
    interview_service.save_report(session_id, report)
    return InterviewReportResponse(result=report)
