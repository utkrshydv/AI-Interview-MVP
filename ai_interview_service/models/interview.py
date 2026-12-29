from enum import Enum
from typing import Optional

from pydantic import BaseModel, Field


class InterviewStatus(str, Enum):
    """Lifecycle status of an interview session."""

    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"


class CandidateAnswer(BaseModel):
    """Recorded candidate response for a single interview question."""

    question: str
    answer: Optional[str] = None
    skip: bool = False


class InterviewSession(BaseModel):
    """Domain state for an active or completed interview session."""

    session_id: str
    questions: list[str] = Field(default_factory=list)
    spoken_questions: list[str] = Field(default_factory=list)
    status: InterviewStatus = InterviewStatus.IN_PROGRESS
    answers: list[CandidateAnswer] = Field(default_factory=list)
    current_index: int = 0
    intro_text: str = ""
    spoken_intro_text: str = ""
    candidate_name: str = ""
    report: Optional[dict] = None
