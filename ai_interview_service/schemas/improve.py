from typing import Annotated, Literal

from pydantic import BaseModel, Field, StringConstraints

from schemas.resume import ResumeProfile

MediumStr = Annotated[str, StringConstraints(strip_whitespace=True, max_length=3000)]
LongStr = Annotated[str, StringConstraints(strip_whitespace=True, max_length=5000)]
ShortStr = Annotated[str, StringConstraints(strip_whitespace=True, max_length=400)]


class ImproveRequest(BaseModel):
    profile: ResumeProfile
    job_description: str = Field(default="", max_length=50000)


class Suggestion(BaseModel):
    section: Literal["summary", "experience", "education", "projects", "skills"]
    issue: MediumStr = ""
    before: LongStr = ""
    after: LongStr = ""
    priority: Literal["high", "medium", "low"] = "medium"
    explanation: MediumStr = ""
    needs_user_input: bool = False
    follow_up_question: ShortStr = ""


class ImproveResponse(BaseModel):
    summary: MediumStr = ""
    suggestions: list[Suggestion] = Field(default_factory=list, max_length=8)


class ImproveLLMResponse(BaseModel):
    """Raw AI improvement payload before server-side grounding and capping."""

    summary: MediumStr = ""
    suggestions: list[Suggestion] = Field(default_factory=list, max_length=25)
