import unittest
from unittest.mock import AsyncMock, patch

from fastapi import HTTPException

from models.interview import InterviewSession
from schemas.improve import ImproveLLMResponse, Suggestion
from schemas.match import RequirementEvidence
from schemas.resume import ProfileLink, ResumeProfile
from services.ai_client import InterviewAIClient
from services.improve_service import ImproveService
from services.match_service import calculate_match_score, normalize_requirements
from services.resume_service import (
    derive_job_title,
    format_profile_as_text,
    sanitize_profile,
)
from store.session_store import InMemorySessionStore


class MatchServiceUnitTests(unittest.TestCase):
    def test_score_weighting_required_and_preferred(self) -> None:
        requirements = [
            RequirementEvidence(
                requirement="R1",
                category="required",
                evidence_level="partial",
                resume_evidence=["e"],
            ),
            RequirementEvidence(
                requirement="P1",
                category="preferred",
                evidence_level="evidenced",
                resume_evidence=["e"],
            ),
        ]
        score, label = calculate_match_score(requirements)
        self.assertEqual(score, 65)
        self.assertEqual(label, "good")

    def test_score_single_category_and_empty(self) -> None:
        self.assertEqual(calculate_match_score([]), (0, "poor"))

        only_required = [
            RequirementEvidence(
                requirement="R1",
                category="required",
                evidence_level="evidenced",
                resume_evidence=["e"],
            )
        ]
        self.assertEqual(calculate_match_score(only_required), (100, "strong"))

        only_preferred = [
            RequirementEvidence(
                requirement="P1",
                category="preferred",
                evidence_level="partial",
                resume_evidence=["e"],
            )
        ]
        self.assertEqual(calculate_match_score(only_preferred), (50, "fair"))

    def test_label_bands(self) -> None:
        for level, expected_score, expected_label in [
            ("not_found", 0, "poor"),
            ("partial", 50, "fair"),
            ("evidenced", 100, "strong"),
        ]:
            requirements = [
                RequirementEvidence(
                    requirement="R",
                    category="required",
                    evidence_level=level,
                    resume_evidence=["e"] if level != "not_found" else [],
                )
            ]
            self.assertEqual(
                calculate_match_score(requirements),
                (expected_score, expected_label),
            )

    def test_missing_evidence_is_downgraded(self) -> None:
        requirements = [
            RequirementEvidence(
                requirement="Python",
                category="required",
                evidence_level="evidenced",
                resume_evidence=[],
                explanation="No quote.",
            ),
            RequirementEvidence(
                requirement="",
                category="required",
                evidence_level="evidenced",
                resume_evidence=["x"],
            ),
        ]
        normalized = normalize_requirements(requirements)
        self.assertEqual(len(normalized), 1)
        self.assertEqual(normalized[0].evidence_level, "not_found")


class ResumeServiceUnitTests(unittest.TestCase):
    def test_sanitize_profile_and_format(self) -> None:
        profile = ResumeProfile(
            name=" not provided ",
            email="n/a",
            phone="",
            links=[
                ProfileLink(type="other", url="https://github.com/demo"),
                ProfileLink(type="linkedin", url=""),
                ProfileLink(type="portfolio", url="https://example.com"),
            ],
            summary="Student",
            skills=["Python", " python ", "SQL"],
            experience=[],
            education=[],
            projects=[],
            certifications=["None"],
        )
        sanitized = sanitize_profile(profile)
        self.assertEqual(sanitized.name, "")
        self.assertEqual(sanitized.email, "")
        self.assertEqual(
            [(link.type, link.url) for link in sanitized.links],
            [("github", "https://github.com/demo"), ("portfolio", "https://example.com")],
        )
        self.assertEqual(sanitized.skills, ["Python", "SQL"])
        self.assertEqual(sanitized.certifications, [])

        text = format_profile_as_text(sanitized)
        self.assertIn("Student", text)
        self.assertIn("Skills: Python, SQL", text)

    def test_derive_job_title(self) -> None:
        self.assertEqual(derive_job_title(""), "Target Role")
        self.assertEqual(
            derive_job_title("# Backend Intern\nWe need Python"), "Backend Intern"
        )

    def test_education_details_accepts_list_from_ai(self) -> None:
        profile = ResumeProfile.model_validate(
            {
                "education": [
                    {
                        "degree": "BSc Computer Science",
                        "details": ["GPA 3.8", "Coursework in databases"],
                    }
                ]
            }
        )
        self.assertEqual(
            profile.education[0].details,
            "GPA 3.8; Coursework in databases",
        )

    def test_education_levels_and_fields_are_normalized_and_formatted(self) -> None:
        profile = ResumeProfile.model_validate(
            {
                "education": [
                    {
                        "education_level": "Bachelor's",
                        "degree": "B.Tech Computer Science",
                        "institution": "Example College",
                        "start_year": "2021",
                        "end_year": "2025",
                        "cgpa": "8.7/10",
                    },
                    {
                        "education_level": "school",
                        "institution": "Example School",
                        "school_class": "class 12",
                        "passing_year": "2021",
                        "marks": "92%",
                        "board": "CBSE",
                    },
                ]
            }
        )
        self.assertEqual(profile.education[0].education_level, "graduation")
        self.assertEqual(profile.education[1].school_class, "12th")

        sanitized = sanitize_profile(profile)
        self.assertEqual(len(sanitized.education), 2)
        text = format_profile_as_text(sanitized)
        self.assertIn("B.Tech Computer Science | Example College | 2021 - 2025 | 8.7/10", text)
        self.assertIn("Example School | 12th | 2021 | 92% | CBSE", text)

    def test_certifications_accept_strings_and_links(self) -> None:
        profile = ResumeProfile.model_validate(
            {
                "certifications": [
                    "Legacy Certificate",
                    {
                        "name": "Meta Backend Certificate",
                        "url": "https://example.com/meta-cert",
                    },
                ]
            }
        )
        sanitized = sanitize_profile(profile)
        self.assertEqual(len(sanitized.certifications), 2)
        self.assertEqual(sanitized.certifications[0].name, "Legacy Certificate")
        self.assertEqual(sanitized.certifications[0].url, "")
        self.assertEqual(
            sanitized.certifications[1].url, "https://example.com/meta-cert"
        )
        text = format_profile_as_text(sanitized)
        self.assertIn("- Legacy Certificate", text)
        self.assertIn(
            "- Meta Backend Certificate (https://example.com/meta-cert)", text
        )


class FakeImproveAI:
    def __init__(self, suggestions):
        self._suggestions = suggestions

    async def improve_resume(self, profile, job_description):
        return ImproveLLMResponse(summary="Summary", suggestions=self._suggestions)


class ImproveServiceUnitTests(unittest.IsolatedAsyncioTestCase):
    def setUp(self) -> None:
        self.profile = ResumeProfile(
            name="Jane",
            summary="Student building APIs.",
            skills=["Python"],
        )

    async def test_grounding_rules(self) -> None:
        suggestions = [
            Suggestion(
                section="summary",
                issue="Valid rewrite",
                before="Student building APIs.",
                after="Student who builds APIs.",
                priority="low",
                explanation="Clearer.",
            ),
            Suggestion(
                section="experience",
                issue="Wrong section",
                before="Student building APIs.",
                after="Rewritten.",
                priority="high",
                explanation="Drop: declared section has no match.",
            ),
            Suggestion(
                section="skills",
                issue="Empty section missing info",
                before="",
                after="",
                priority="high",
                explanation="Needs input.",
                needs_user_input=True,
                follow_up_question="",
            ),
            Suggestion(
                section="summary",
                issue="Fabricated metric",
                before="Student building APIs.",
                after="Student building APIs with 40% faster delivery.",
                priority="medium",
                explanation="Drop: new number.",
            ),
        ]
        service = ImproveService(FakeImproveAI(suggestions))
        result = await service.improve_profile(self.profile, "")
        self.assertEqual(len(result.suggestions), 1)
        self.assertEqual(result.suggestions[0].issue, "Valid rewrite")

    async def test_needs_user_input_for_empty_section(self) -> None:
        suggestions = [
            Suggestion(
                section="experience",
                issue="No experience listed",
                before="",
                after="",
                priority="high",
                explanation="Need details.",
                needs_user_input=True,
                follow_up_question="",
            )
        ]
        service = ImproveService(FakeImproveAI(suggestions))
        result = await service.improve_profile(self.profile, "")
        self.assertEqual(len(result.suggestions), 1)
        self.assertTrue(result.suggestions[0].needs_user_input)
        self.assertTrue(result.suggestions[0].follow_up_question)

    async def test_caps_and_sorts_suggestions(self) -> None:
        suggestions = [
            Suggestion(
                section="summary",
                issue=f"Issue {index}",
                before="Student building APIs.",
                after="Student who builds APIs.",
                priority="low" if index < 9 else "high",
                explanation="Clearer.",
            )
            for index in range(10)
        ]
        service = ImproveService(FakeImproveAI(suggestions))
        result = await service.improve_profile(self.profile, "")
        self.assertEqual(len(result.suggestions), 8)
        self.assertEqual(result.suggestions[0].priority, "high")

    async def test_all_invalid_raises_502(self) -> None:
        suggestions = [
            Suggestion(
                section="summary",
                issue="Invalid",
                before="Invented source text",
                after="Rewritten.",
                priority="high",
                explanation="Invalid.",
            )
        ]
        service = ImproveService(FakeImproveAI(suggestions))
        with self.assertRaises(HTTPException) as ctx:
            await service.improve_profile(self.profile, "")
        self.assertEqual(ctx.exception.status_code, 502)


class SessionStoreUnitTests(unittest.TestCase):
    def test_max_sessions_evicts_oldest(self) -> None:
        store = InMemorySessionStore(ttl_seconds=3600, max_sessions=2)
        s1 = store.create(InterviewSession(session_id="s1"))
        s2 = store.create(InterviewSession(session_id="s2"))
        s3 = store.create(InterviewSession(session_id="s3"))
        self.assertIsNone(store.get(s1.session_id))
        self.assertIsNotNone(store.get(s2.session_id))
        self.assertIsNotNone(store.get(s3.session_id))

    def test_sessions_expire(self) -> None:
        store = InMemorySessionStore(ttl_seconds=60, max_sessions=10)
        with patch("store.session_store.time.monotonic", return_value=100.0):
            store.create(InterviewSession(session_id="s1"))
        with patch("store.session_store.time.monotonic", return_value=161.0):
            self.assertIsNone(store.get("s1"))


class AIClientParsingTests(unittest.TestCase):
    def test_parse_json_strips_code_fences_and_extracts_object(self) -> None:
        self.assertEqual(
            InterviewAIClient._parse_json('```json\n{"a": 1}\n```'), {"a": 1}
        )
        self.assertEqual(
            InterviewAIClient._parse_json('Here you go: {"a": {"b": 2}} done'),
            {"a": {"b": 2}},
        )

    def test_parse_json_rejects_non_object(self) -> None:
        with self.assertRaises(Exception):
            InterviewAIClient._parse_json("[1, 2, 3]")
        with self.assertRaises(Exception):
            InterviewAIClient._parse_json("")


class AIClientSchemaRetryTests(unittest.IsolatedAsyncioTestCase):
    async def test_retries_once_when_schema_validation_fails(self) -> None:
        from pydantic import BaseModel

        class Payload(BaseModel):
            value: int

        client = InterviewAIClient(api_key="", model="test-model")
        client._complete_json = AsyncMock(
            side_effect=[{"value": "not-an-int"}, {"value": "7"}]
        )

        result = await client._complete_structured("prompt", Payload)

        self.assertEqual(result.value, 7)
        self.assertEqual(client._complete_json.await_count, 2)

    async def test_raises_502_after_repeated_schema_failures(self) -> None:
        from pydantic import BaseModel

        class Payload(BaseModel):
            value: int

        client = InterviewAIClient(api_key="", model="test-model")
        client._complete_json = AsyncMock(return_value={"value": "bad"})

        with self.assertRaises(HTTPException) as ctx:
            await client._complete_structured("prompt", Payload)

        self.assertEqual(ctx.exception.status_code, 502)
        self.assertEqual(client._complete_json.await_count, 2)


if __name__ == "__main__":
    unittest.main()
