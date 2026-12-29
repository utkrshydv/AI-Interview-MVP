from typing import Optional

from pydantic import BaseModel, Field

from schemas.resume import ResumeProfile


class GenerateQuestionsResponse(BaseModel):
    """Response returned after generating interview questions."""

    session_id: str


class ProfileInterviewRequest(BaseModel):
    """Request payload for generating interview questions from a structured profile."""

    profile: ResumeProfile
    job_description: str = Field(default="", max_length=50000)


class StartInterviewResponse(BaseModel):
    """Response returned when starting an interview session."""

    introText: str
    firstQuestion: str
    spokenIntroText: Optional[str] = None
    spokenFirstQuestion: Optional[str] = None


class SubmitAnswerRequest(BaseModel):
    """Request payload for submitting or skipping an interview answer."""

    session_id: str
    answer: Optional[str] = Field(default=None, max_length=20000)
    skip: bool = False


class SubmitAnswerResponse(BaseModel):
    """Response returned after recording an answer or skip."""

    interviewEnded: bool
    nextQuestion: Optional[str] = None
    spokenNextQuestion: Optional[str] = None


class EndInterviewResponse(BaseModel):
    """Response returned when ending an interview manually."""

    interviewEnded: bool


class QuestionFeedback(BaseModel):
    """Question-specific feedback from the practice evaluation."""

    question: str = ""
    answer_summary: str = ""
    feedback: str = ""
    sampleAnswer: str = ""


class EvaluationReport(BaseModel):
    """Structured AI evaluation of the candidate's interview answers."""

    score: str = "0%"
    correct_answer: int = 0
    improvment_area: list[str] = Field(default_factory=list)
    summary: str = ""
    question_feedback: list[QuestionFeedback] = Field(default_factory=list)


class InterviewReportResponse(BaseModel):
    """Response wrapper for the final interview evaluation report."""

    result: EvaluationReport
