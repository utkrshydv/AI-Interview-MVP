from typing import Optional

from pydantic import BaseModel, Field


class SpeechStatusResponse(BaseModel):
    """Availability status for server-side Gnani.ai TTS/STT."""

    provider: str = "browser"
    configured: bool = False
    tts_available: bool = False
    stt_available: bool = False
    default_voice: str = ""
    default_language: str = "en-IN"


class SpeechTTSRequest(BaseModel):
    """Payload for synthesizing interviewer speech via Gnani.ai."""

    text: str = Field(min_length=1, max_length=2000)
    language: Optional[str] = Field(default=None, max_length=20)
    voice: Optional[str] = Field(default=None, max_length=64)


class SpeechSTTResponse(BaseModel):
    """Normalized transcript response from Gnani.ai STT."""

    transcript: str = ""
    detected_language_code: str = ""
    model: str = ""


class CleanTranscriptRequest(BaseModel):
    """Payload for polishing a raw speech transcript without changing meaning."""

    transcript: str = Field(min_length=1, max_length=20000)
    question: Optional[str] = Field(default="", max_length=2000)
    language: Optional[str] = Field(default="en-IN", max_length=20)


class CleanTranscriptResponse(BaseModel):
    """Cleaned transcript preserving the speaker's original meaning and emotion."""

    cleaned_transcript: str = ""
