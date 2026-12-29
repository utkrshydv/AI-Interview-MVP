from typing import Optional

from fastapi import APIRouter, Depends, File, Form, HTTPException, Response, UploadFile, status

from api.dependencies import enforce_ai_limits, get_ai_client, get_speech_client
from core.config import Settings, get_settings
from schemas.speech import (
    CleanTranscriptRequest,
    CleanTranscriptResponse,
    SpeechSTTResponse,
    SpeechStatusResponse,
    SpeechTTSRequest,
)
from services.ai_client import InterviewAIClient
from services.speech_service import GnaniSpeechClient

router = APIRouter(prefix="/speech", tags=["Speech"])


@router.get("/status", response_model=SpeechStatusResponse)
async def speech_status(
    speech_client: GnaniSpeechClient = Depends(get_speech_client),
) -> SpeechStatusResponse:
    """Report whether Gnani.ai TTS/STT is configured without exposing secrets."""
    configured = speech_client.is_configured
    return SpeechStatusResponse(
        provider="gnani" if configured else "browser",
        configured=configured,
        tts_available=configured,
        stt_available=configured,
        default_voice=speech_client.default_voice if configured else "",
        default_language=speech_client.default_language,
    )


@router.post("/tts", dependencies=[Depends(enforce_ai_limits)])
async def text_to_speech(
    request: SpeechTTSRequest,
    speech_client: GnaniSpeechClient = Depends(get_speech_client),
) -> Response:
    """Convert interviewer text to WAV audio via Gnani.ai (cached in memory)."""
    audio_bytes, media_type, cache_hit = await speech_client.synthesize(
        text=request.text,
        language=request.language,
        voice=request.voice,
    )
    return Response(
        content=audio_bytes,
        media_type=media_type,
        headers={
            "Cache-Control": "private, max-age=3600",
            "X-TTS-Cache": "HIT" if cache_hit else "MISS",
        },
    )


@router.post(
    "/stt",
    response_model=SpeechSTTResponse,
    dependencies=[Depends(enforce_ai_limits)],
)
async def speech_to_text(
    audio_file: UploadFile = File(...),
    language_code: Optional[str] = Form(default=None),
    settings: Settings = Depends(get_settings),
    speech_client: GnaniSpeechClient = Depends(get_speech_client),
) -> SpeechSTTResponse:
    """Transcribe a recorded candidate answer via Gnani.ai STT."""
    content = await audio_file.read(settings.max_audio_size_bytes + 1)
    if len(content) > settings.max_audio_size_bytes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                "Audio recording is too large. Maximum size is "
                f"{settings.max_audio_size_bytes // (1024 * 1024)}MB."
            ),
        )

    result = await speech_client.transcribe(
        audio_bytes=content,
        filename=audio_file.filename or "recording.wav",
        content_type=audio_file.content_type or "audio/wav",
        language_code=language_code,
    )
    return SpeechSTTResponse(**result)


@router.post(
    "/clean-transcript",
    response_model=CleanTranscriptResponse,
    dependencies=[Depends(enforce_ai_limits)],
)
async def clean_transcript(
    request: CleanTranscriptRequest,
    ai_client: InterviewAIClient = Depends(get_ai_client),
) -> CleanTranscriptResponse:
    """Clean ASR errors, punctuation, and misheard tech terms without altering meaning."""
    cleaned = request.transcript.strip()
    if not cleaned:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Transcript cannot be empty.",
        )
    return await ai_client.clean_transcript(
        transcript=cleaned,
        question=request.question or "",
        language=request.language or "en-IN",
    )
