import threading

from fastapi import Depends, HTTPException, Request, status

from core.config import Settings, get_settings
from core.limits import PeriodQuota, SlidingWindowRateLimiter
from services.ai_client import InterviewAIClient
from services.speech_service import GnaniSpeechClient

_fallback_lock = threading.Lock()
_fallback_limiter: SlidingWindowRateLimiter | None = None
_fallback_quota: PeriodQuota | None = None


def _get_limiters(
    request: Request, settings: Settings
) -> tuple[SlidingWindowRateLimiter, PeriodQuota]:
    limiter = getattr(request.app.state, "rate_limiter", None)
    quota = getattr(request.app.state, "ai_quota", None)
    if isinstance(limiter, SlidingWindowRateLimiter) and isinstance(
        quota, PeriodQuota
    ):
        return limiter, quota

    global _fallback_limiter, _fallback_quota
    with _fallback_lock:
        if _fallback_limiter is None:
            _fallback_limiter = SlidingWindowRateLimiter(
                settings.ai_rate_limit_per_minute, 60
            )
        if _fallback_quota is None:
            _fallback_quota = PeriodQuota(
                settings.ai_daily_call_limit, settings.ai_quota_period_seconds
            )
        return _fallback_limiter, _fallback_quota


def _client_key(request: Request, settings: Settings) -> str:
    if settings.trust_proxy_headers:
        forwarded = request.headers.get("x-forwarded-for", "")
        if forwarded:
            return forwarded.split(",")[0].strip()
    if request.client and request.client.host:
        return request.client.host
    return "unknown"


def enforce_ai_limits(
    request: Request, settings: Settings = Depends(get_settings)
) -> None:
    """Apply per-IP rate limiting and the application-wide AI call quota."""
    limiter, quota = _get_limiters(request, settings)

    if not limiter.allow(_client_key(request, settings)):
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many requests. Please wait a minute and try again.",
        )

    if not quota.consume():
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=(
                "The demo AI quota has been reached for now. "
                "Please try again later."
            ),
        )


def get_ai_client(
    request: Request, settings: Settings = Depends(get_settings)
) -> InterviewAIClient:
    """Dependency provider reusing the application-lifecycle AI client."""
    client = getattr(request.app.state, "ai_client", None)
    if isinstance(client, InterviewAIClient):
        return client
    return InterviewAIClient(
        api_key=settings.openai_api_key,
        base_url=settings.openai_base_url,
        model=settings.openai_model,
        timeout_seconds=settings.ai_timeout_seconds,
    )


def get_speech_client(
    request: Request, settings: Settings = Depends(get_settings)
) -> GnaniSpeechClient:
    """Dependency provider reusing the application-lifecycle Gnani speech client."""
    client = getattr(request.app.state, "speech_client", None)
    if isinstance(client, GnaniSpeechClient):
        return client
    return GnaniSpeechClient(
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
