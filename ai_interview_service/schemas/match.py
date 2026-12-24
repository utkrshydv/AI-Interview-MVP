from typing import Annotated, Literal

from pydantic import BaseModel, Field, StringConstraints

from schemas.resume import ResumeProfile

ShortStr = Annotated[str, StringConstraints(strip_whitespace=True, max_length=300)]
EvidenceStr = Annotated[str, StringConstraints(strip_whitespace=True, max_length=600)]
MediumStr = Annotated[str, StringConstraints(strip_whitespace=True, max_length=1500)]
TipStr = Annotated[str, StringConstraints(strip_whitespace=True, max_length=600)]


class MatchRequest(BaseModel):
    profile: ResumeProfile
    job_description: str = Field(default="", max_length=50000)


class RequirementEvidence(BaseModel):
    requirement: ShortStr = ""
    category: Literal["required", "preferred"] = "required"
    evidence_level: Literal["evidenced", "partial", "not_found"] = "not_found"
    resume_evidence: list[EvidenceStr] = Field(default_factory=list, max_length=5)
    explanation: MediumStr = ""


class MatchAnalysis(BaseModel):
    """Validated requirement analysis produced by the AI layer."""

    requirement_breakdown: list[RequirementEvidence] = Field(
        default_factory=list, max_length=25
    )
    strengths: list[ShortStr] = Field(default_factory=list, max_length=10)
    gaps: list[ShortStr] = Field(default_factory=list, max_length=10)
    tips: list[TipStr] = Field(default_factory=list, max_length=10)


class MultiMatchRequest(BaseModel):
    profile: ResumeProfile
    job_descriptions: list[str] = Field(default_factory=list)


class MatchResponse(BaseModel):
    score: int = Field(ge=0, le=100)
    label: Literal["poor", "fair", "good", "strong"]
    matched_keywords: list[ShortStr] = Field(default_factory=list, max_length=25)
    partially_matched_keywords: list[ShortStr] = Field(
        default_factory=list, max_length=25
    )
    missing_keywords: list[ShortStr] = Field(default_factory=list, max_length=25)
    strengths: list[ShortStr] = Field(default_factory=list, max_length=10)
    gaps: list[ShortStr] = Field(default_factory=list, max_length=10)
    tips: list[TipStr] = Field(default_factory=list, max_length=10)
    requirement_breakdown: list[RequirementEvidence] = Field(
        default_factory=list, max_length=25
    )


class MultiMatchResult(MatchResponse):
    job_description: str = ""


class MultiMatchResponse(BaseModel):
    results: list[MultiMatchResult] = Field(default_factory=list, max_length=5)
