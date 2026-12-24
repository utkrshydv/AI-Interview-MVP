import asyncio
from fractions import Fraction
from typing import Literal

from schemas.match import (
    MatchResponse,
    RequirementEvidence,
)
from services.ai_client import InterviewAIClient
from schemas.resume import ResumeProfile

EVIDENCE_VALUES = {
    "evidenced": Fraction(1),
    "partial": Fraction(1, 2),
    "not_found": Fraction(0),
}

WEIGHT_REQUIRED = Fraction(7, 10)
WEIGHT_PREFERRED = Fraction(3, 10)


def label_for_score(score: int) -> Literal["poor", "fair", "good", "strong"]:
    """Map a 0-100 score to a fixed label band."""
    if score <= 39:
        return "poor"
    if score <= 64:
        return "fair"
    if score <= 84:
        return "good"
    return "strong"


def calculate_match_score(
    requirements: list[RequirementEvidence],
) -> tuple[int, Literal["poor", "fair", "good", "strong"]]:
    """Calculate the deterministic evidence-alignment score.

    Rubric:
    - Each requirement is scored evidenced=1.0, partial=0.5, not_found=0.0.
    - Required requirements carry 70% of the weight and preferred 30% when both
      categories exist.
    - If only one category exists, that category carries the full score.
    - The weighted average is converted to an integer 0-100.
    - Labels: 0-39 poor, 40-64 fair, 65-84 good, 85-100 strong.
    """
    if not requirements:
        return 0, "poor"

    required = [r for r in requirements if r.category == "required"]
    preferred = [r for r in requirements if r.category == "preferred"]

    def average(items: list[RequirementEvidence]) -> Fraction:
        total = sum(
            (EVIDENCE_VALUES[r.evidence_level] for r in items), Fraction(0)
        )
        return total / len(items)

    if required and preferred:
        ratio = WEIGHT_REQUIRED * average(required) + WEIGHT_PREFERRED * average(
            preferred
        )
    elif required:
        ratio = average(required)
    else:
        ratio = average(preferred)

    # Round half-up using exact fractions to avoid floating-point drift.
    score = max(0, min(100, int(ratio * 100 + Fraction(1, 2))))
    return score, label_for_score(score)


def normalize_requirements(
    requirements: list[RequirementEvidence],
) -> list[RequirementEvidence]:
    """Enforce that positive evidence levels include actual resume evidence."""
    normalized: list[RequirementEvidence] = []
    for item in requirements[:20]:
        requirement = item.requirement.strip()
        if not requirement:
            continue

        evidence = [e.strip() for e in item.resume_evidence if e.strip()][:3]
        level = item.evidence_level
        if level != "not_found" and not evidence:
            level = "not_found"
        if level == "not_found":
            evidence = []

        normalized.append(
            RequirementEvidence(
                requirement=requirement,
                category=item.category,
                evidence_level=level,
                resume_evidence=evidence,
                explanation=item.explanation,
            )
        )
    return normalized


class MatchService:
    """Produces evidence-based resume-to-JD matches with a server-side score."""

    def __init__(self, ai_client: InterviewAIClient) -> None:
        self._ai_client = ai_client

    async def match_profile(
        self, profile: ResumeProfile, job_description: str
    ) -> MatchResponse:
        analysis = await self._ai_client.analyze_match(profile, job_description)
        requirements = normalize_requirements(analysis.requirement_breakdown)
        score, label = calculate_match_score(requirements)

        matched = [
            r.requirement for r in requirements if r.evidence_level == "evidenced"
        ]
        partial = [
            r.requirement for r in requirements if r.evidence_level == "partial"
        ]
        missing = [
            r.requirement for r in requirements if r.evidence_level == "not_found"
        ]

        return MatchResponse(
            score=score,
            label=label,
            matched_keywords=matched,
            partially_matched_keywords=partial,
            missing_keywords=missing,
            strengths=analysis.strengths,
            gaps=analysis.gaps,
            tips=analysis.tips,
            requirement_breakdown=requirements,
        )

    async def match_profiles(
        self, profile: ResumeProfile, job_descriptions: list[str]
    ) -> list[MatchResponse]:
        """Match one profile against several job descriptions, preserving order."""
        semaphore = asyncio.Semaphore(2)

        async def match_one(job_description: str) -> MatchResponse:
            async with semaphore:
                return await self.match_profile(profile, job_description)

        return list(
            await asyncio.gather(
                *(match_one(job_description) for job_description in job_descriptions)
            )
        )
