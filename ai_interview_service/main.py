from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from api.routes.interview import router as interview_router
from api.routes.match import router as match_router
from api.routes.resume import router as resume_router
from api.routes.speech import router as speech_router
from core.config import get_settings
from core.limits import PeriodQuota, SlidingWindowRateLimiter
from core.logging import configure_logging
from services.ai_client import InterviewAIClient
from services.speech_service import GnaniSpeechClient


@asynccontextmanager
async def lifespan(application: FastAPI):
    """Create shared AI and limit resources for the application lifecycle."""
    settings = get_settings()
    application.state.ai_client = InterviewAIClient(
        api_key=settings.openai_api_key,
        base_url=settings.openai_base_url,
        model=settings.openai_model,
        timeout_seconds=settings.ai_timeout_seconds,
    )
    application.state.rate_limiter = SlidingWindowRateLimiter(
        settings.ai_rate_limit_per_minute, 60
    )
    application.state.ai_quota = PeriodQuota(
        settings.ai_daily_call_limit, settings.ai_quota_period_seconds
    )
    application.state.speech_client = GnaniSpeechClient(
        api_key=settings.gnani_api_key,
        base_url=settings.gnani_base_url,
        tts_model=settings.gnani_tts_model,
        tts_voice=settings.gnani_tts_voice,
        tts_language=settings.gnani_tts_language,
        tts_sample_rate=settings.gnani_tts_sample_rate,
        stt_model=settings.gnani_stt_model,
        stt_language=settings.gnani_stt_language,
        timeout_seconds=settings.gnani_timeout_seconds,
    )
    try:
        yield
    finally:
        client = getattr(application.state, "ai_client", None)
        if client is not None:
            await client.close()
        speech_client = getattr(application.state, "speech_client", None)
        if speech_client is not None:
            await speech_client.close()


def create_app() -> FastAPI:
    """Create and configure the FastAPI application."""
    settings = get_settings()
    configure_logging(settings.log_level)

    application = FastAPI(
        version="0.1.0",
        title="AI Interview Platform Service",
        description=(
            "Backend API for resume matching, resume improvement, "
            "and AI interview practice"
        ),
        lifespan=lifespan,
    )

    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=False,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    application.include_router(interview_router)
    application.include_router(resume_router)
    application.include_router(match_router)
    application.include_router(speech_router)

    @application.get("/health", tags=["Health"])
    async def health() -> dict[str, str]:
        """Report application availability without exposing configuration."""
        return {"status": "ok"}

    return application


app = create_app()
