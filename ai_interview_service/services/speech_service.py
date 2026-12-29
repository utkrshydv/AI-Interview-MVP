import logging
import re
import threading
import time
from collections import OrderedDict
from typing import Optional

import httpx
from fastapi import HTTPException, status

logger = logging.getLogger(__name__)

_TTS_CACHE_MAX_ITEMS = 128
_TTS_CACHE_TTL_SECONDS = 3_600

_SUPPORTED_AUDIO_EXTENSIONS = {
    "audio/wav": "recording.wav",
    "audio/x-wav": "recording.wav",
    "audio/wave": "recording.wav",
    "audio/mpeg": "recording.mp3",
    "audio/mp3": "recording.mp3",
    "audio/ogg": "recording.ogg",
    "audio/flac": "recording.flac",
    "audio/aac": "recording.aac",
    "audio/mp4": "recording.m4a",
    "audio/m4a": "recording.m4a",
    "audio/x-m4a": "recording.m4a",
}

# Safety-net pronunciation normalization for technical/testing terms that slip
# past LLM-generated spoken variants.
_SPOKEN_REPLACEMENTS: tuple[tuple[re.Pattern[str], str], ...] = (
    (re.compile(r"\bCI/CD\b", re.IGNORECASE), "C I C D"),
    (re.compile(r"\bFastAPI\b", re.IGNORECASE), "Fast A P I"),
    (re.compile(r"\bPostgreSQL\b", re.IGNORECASE), "post gres Q L"),
    (re.compile(r"\bPyPDF2\b", re.IGNORECASE), "pie P D F two"),
    (re.compile(r"\bpytest\b", re.IGNORECASE), "py test"),
    (re.compile(r"\bunittest\b", re.IGNORECASE), "unit test"),
    (re.compile(r"\basyncio\b", re.IGNORECASE), "async I O"),
    (re.compile(r"\bOAuth\b", re.IGNORECASE), "O auth"),
    (re.compile(r"\bJSON\b"), "jay-son"),
    (re.compile(r"\bSQL\b"), "sequel"),
    (re.compile(r"\bAPI(s)?\b"), lambda m: "A P Is" if m.group(1) else "A P I"),
    (re.compile(r"\bHTTP(S)?\b"), lambda m: "H T T P S" if m.group(1) else "H T T P"),
    (re.compile(r"\bJWT(s)?\b"), lambda m: "J W Ts" if m.group(1) else "J W T"),
    (re.compile(r"\bORM(s)?\b"), lambda m: "O R Ms" if m.group(1) else "O R M"),
    (re.compile(r"\bTDD\b"), "T D D"),
    (re.compile(r"\bBDD\b"), "B D D"),
    (re.compile(r"\bE2E\b", re.IGNORECASE), "end to end"),
    (re.compile(r"\bSDK\b"), "S D K"),
    (re.compile(r"\bASGI\b"), "A S G I"),
    (re.compile(r"\bREST\b"), "rest"),
    (re.compile(r"\.py\b", re.IGNORECASE), " dot P Y"),
    (re.compile(r"\.jsx?\b", re.IGNORECASE), " dot J S"),
)


def normalize_for_tts(text: str) -> str:
    """Apply lightweight, safe pronunciation cleanup before sending text to TTS."""
    cleaned = text.replace("`", "").strip()
    for pattern, replacement in _SPOKEN_REPLACEMENTS:
        cleaned = pattern.sub(replacement, cleaned)
    # Split snake_case tokens into natural spaced words
    cleaned = re.sub(r"([a-zA-Z0-9])_([a-zA-Z0-9])", r"\1 \2", cleaned)
    cleaned = re.sub(r"\s+", " ", cleaned).strip()
    return cleaned


class GnaniSpeechClient:
    """Async client for Gnani.ai (Vachana) TTS and STT REST endpoints."""

    def __init__(
        self,
        api_key: str,
        base_url: str = "https://api.vachana.ai",
        tts_model: str = "timbre-v3.0",
        tts_voice: str = "Shivani",
        tts_language: str = "en-IN",
        tts_sample_rate: int = 48_000,
        stt_model: str = "prisma-v3.0",
        stt_language: str = "en-IN",
        timeout_seconds: float = 30.0,
        client: Optional[httpx.AsyncClient] = None,
        cache_max_items: int = _TTS_CACHE_MAX_ITEMS,
        cache_ttl_seconds: int = _TTS_CACHE_TTL_SECONDS,
    ) -> None:
        self._api_key = (api_key or "").strip()
        self._base_url = (base_url or "https://api.vachana.ai").rstrip("/")
        self._tts_model = tts_model
        self._tts_voice = tts_voice
        self._tts_language = tts_language
        self._tts_sample_rate = tts_sample_rate
        self._stt_model = stt_model
        self._stt_language = stt_language
        self._timeout_seconds = timeout_seconds
        self._client = client
        self._owns_client = client is None

        self._cache_max_items = max(0, cache_max_items)
        self._cache_ttl_seconds = max(1, cache_ttl_seconds)
        self._cache_lock = threading.Lock()
        self._tts_cache: OrderedDict[tuple[str, ...], tuple[float, bytes, str]] = (
            OrderedDict()
        )

    @property
    def is_configured(self) -> bool:
        return bool(self._api_key)

    @property
    def default_voice(self) -> str:
        return self._tts_voice

    @property
    def default_language(self) -> str:
        return self._tts_language

    def _get_client(self) -> httpx.AsyncClient:
        if self._client is None:
            self._client = httpx.AsyncClient(timeout=self._timeout_seconds)
        return self._client

    async def close(self) -> None:
        if self._client is not None and self._owns_client:
            await self._client.aclose()
            self._client = None

    def _ensure_configured(self) -> None:
        if not self.is_configured:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Gnani.ai speech service is not configured.",
            )

    def _normalize_language(self, language: Optional[str], fallback: str) -> str:
        value = (language or "").strip()
        if not value:
            return fallback
        if value.lower() in {"en-us", "en-gb", "en"}:
            return fallback
        return value

    def _cache_get(self, key: tuple[str, ...]) -> Optional[tuple[bytes, str]]:
        if self._cache_max_items == 0:
            return None
        now = time.monotonic()
        with self._cache_lock:
            entry = self._tts_cache.get(key)
            if entry is None:
                return None
            created_at, audio_bytes, media_type = entry
            if now - created_at > self._cache_ttl_seconds:
                self._tts_cache.pop(key, None)
                return None
            self._tts_cache.move_to_end(key)
            return audio_bytes, media_type

    def _cache_put(
        self, key: tuple[str, ...], audio_bytes: bytes, media_type: str
    ) -> None:
        if self._cache_max_items == 0:
            return
        with self._cache_lock:
            self._tts_cache[key] = (time.monotonic(), audio_bytes, media_type)
            self._tts_cache.move_to_end(key)
            while len(self._tts_cache) > self._cache_max_items:
                self._tts_cache.popitem(last=False)

    def _handle_upstream_error(self, operation: str, response: httpx.Response) -> None:
        logger.warning(
            "Gnani.ai %s request failed with status %s.",
            operation,
            response.status_code,
        )
        if response.status_code in (401, 403):
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Speech service authentication failed. Check GNANI_API_KEY.",
            )
        if response.status_code == 429:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Speech service is busy right now. Please try again shortly.",
            )
        if response.status_code >= 500:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Speech service is temporarily unavailable.",
            )
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Speech service could not process the {operation} request.",
        )

    async def synthesize(
        self,
        text: str,
        language: Optional[str] = None,
        voice: Optional[str] = None,
    ) -> tuple[bytes, str, bool]:
        """Synthesize text to WAV audio bytes via Gnani.ai TTS with caching.

        Returns (audio_bytes, media_type, cache_hit).
        """
        self._ensure_configured()

        spoken_text = normalize_for_tts(text)
        if not spoken_text:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Text for speech synthesis cannot be empty.",
            )

        selected_voice = (voice or "").strip() or self._tts_voice
        selected_language = self._normalize_language(language, self._tts_language)
        cache_key = (
            self._tts_model,
            selected_voice,
            selected_language,
            str(self._tts_sample_rate),
            spoken_text,
        )

        cached = self._cache_get(cache_key)
        if cached is not None:
            return cached[0], cached[1], True

        payload = {
            "text": spoken_text,
            "voice": selected_voice,
            "model": self._tts_model,
            "language": selected_language,
            "audio_config": {
                "sample_rate": self._tts_sample_rate,
                "encoding": "linear_pcm",
                "container": "wav",
            },
        }

        try:
            response = await self._get_client().post(
                f"{self._base_url}/api/v1/tts/inference",
                headers={
                    "X-API-Key-ID": self._api_key,
                    "Content-Type": "application/json",
                },
                json=payload,
            )
        except httpx.TimeoutException as exc:
            logger.warning("Gnani.ai TTS request timed out.")
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Speech synthesis timed out. Falling back to browser voice.",
            ) from exc
        except httpx.HTTPError as exc:
            logger.warning("Gnani.ai TTS connection failed: %s", type(exc).__name__)
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Speech service is temporarily unavailable.",
            ) from exc

        if response.status_code != 200:
            self._handle_upstream_error("TTS", response)

        audio_bytes = response.content
        if not audio_bytes:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Speech service returned empty audio.",
            )

        content_type = (
            response.headers.get("content-type", "audio/wav").split(";")[0].strip()
        )
        if not content_type.startswith("audio/"):
            content_type = "audio/wav"

        self._cache_put(cache_key, audio_bytes, content_type)
        return audio_bytes, content_type, False

    async def transcribe(
        self,
        audio_bytes: bytes,
        filename: str = "recording.wav",
        content_type: str = "audio/wav",
        language_code: Optional[str] = None,
    ) -> dict[str, str]:
        """Transcribe short audio bytes via Gnani.ai STT v3."""
        self._ensure_configured()

        if not audio_bytes:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Uploaded audio file is empty.",
            )

        base_mime = (content_type or "audio/wav").split(";")[0].strip().lower()
        safe_filename = filename or _SUPPORTED_AUDIO_EXTENSIONS.get(
            base_mime, "recording.wav"
        )
        normalized_lang = self._normalize_language(language_code, self._stt_language)

        try:
            response = await self._get_client().post(
                f"{self._base_url}/stt/v3",
                headers={"X-API-Key-ID": self._api_key},
                data={
                    "model": self._stt_model,
                    "language_code": normalized_lang,
                },
                files={
                    "audio_file": (
                        safe_filename,
                        audio_bytes,
                        base_mime or "audio/wav",
                    ),
                },
            )
        except httpx.TimeoutException as exc:
            logger.warning("Gnani.ai STT request timed out.")
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Transcription timed out. Please try again or type your answer.",
            ) from exc
        except httpx.HTTPError as exc:
            logger.warning("Gnani.ai STT connection failed: %s", type(exc).__name__)
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Speech transcription service is temporarily unavailable.",
            ) from exc

        if response.status_code != 200:
            self._handle_upstream_error("STT", response)

        try:
            payload = response.json()
        except ValueError as exc:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Speech transcription service returned invalid JSON.",
            ) from exc

        transcript = (
            payload.get("transcript")
            or payload.get("text")
            or payload.get("transcription")
            or ""
        )
        if not isinstance(transcript, str):
            transcript = ""

        return {
            "transcript": transcript.strip(),
            "detected_language_code": str(payload.get("detected_language_code") or ""),
            "model": str(payload.get("model") or self._stt_model),
        }
