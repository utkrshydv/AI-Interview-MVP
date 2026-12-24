import unittest
from unittest.mock import AsyncMock, patch

from fastapi.testclient import TestClient

from api.dependencies import get_ai_client
from api.routes.interview import get_interview_service
from core.config import Settings, get_settings
from core.limits import PeriodQuota, SlidingWindowRateLimiter
from main import app
from schemas.improve import ImproveLLMResponse, Suggestion
from schemas.match import MatchAnalysis, RequirementEvidence
from schemas.resume import (
    ExperienceEntry,
    ProfileLink,
    ResumeProfile,
)
from services.interview_service import InterviewService
from store.session_store import InMemorySessionStore

PROFILE_PAYLOAD = {
    "name": "Jane Doe",
    "email": "",
    "phone": "",
    "links": [],
    "summary": "some existing text",
    "skills": ["Python"],
    "experience": [
        {
            "title": "Intern",
            "company": "Acme",
            "start_date": "2025",
            "end_date": "2025",
            "bullets": ["Built APIs"],
        }
    ],
    "education": [],
    "projects": [],
    "certifications": [],
}


class FakeToolsAIClient:
    def __init__(self) -> None:
        self.generate_calls = 0
        self.evaluate_calls = 0
        self.generate_args = {}
        self.improve_suggestions = [
            Suggestion(
                section="summary",
                issue="Too brief",
                before="some existing text",
                after="some existing text with more detail",
                priority="high",
                explanation="Keeps existing facts and adds clarity.",
            ),
            Suggestion(
                section="experience",
                issue="Invented source",
                before="invented text not in profile",
                after="something",
                priority="medium",
                explanation="Should be removed.",
            ),
            Suggestion(
                section="summary",
                issue="New metric",
                before="some existing text",
                after="some existing text with 99% impact",
                priority="medium",
                explanation="Should be removed.",
            ),
        ]

    async def parse_resume(self, resume_text: str) -> ResumeProfile:
        return ResumeProfile(
            name="Jane Doe",
            email="not provided",
            phone="",
            links=[ProfileLink(type="other", url="https://www.linkedin.com/in/jane")],
            summary="Backend student.",
            skills=["Python", "python", "SQL"],
            experience=[
                ExperienceEntry(
                    title="Intern",
                    company="Acme",
                    start_date="2025",
                    end_date="2025",
                    bullets=["Built APIs"],
                )
            ],
        )

    async def analyze_match(
        self, profile: ResumeProfile, job_description: str
    ) -> MatchAnalysis:
        return MatchAnalysis(
            requirement_breakdown=[
                RequirementEvidence(
                    requirement="Python",
                    category="required",
                    evidence_level="evidenced",
                    resume_evidence=["Python"],
                    explanation="Listed in skills.",
                ),
                RequirementEvidence(
                    requirement="SQL",
                    category="required",
                    evidence_level="partial",
                    resume_evidence=["Built APIs"],
                    explanation="Related data work.",
                ),
                RequirementEvidence(
                    requirement="Docker",
                    category="preferred",
                    evidence_level="not_found",
                    explanation="Not mentioned in profile.",
                ),
            ],
            strengths=["Python experience"],
            gaps=["Docker is not evidenced in your resume"],
            tips=["Add containerization evidence if applicable"],
        )

    async def improve_resume(
        self, profile: ResumeProfile, job_description: str
    ) -> ImproveLLMResponse:
        return ImproveLLMResponse(
            summary="Focus on concrete details.",
            suggestions=list(self.improve_suggestions),
        )

    async def generate_questions_and_intro(
        self, job_title: str, job_description: str, resume_text: str
    ) -> dict:
        self.generate_calls += 1
        self.generate_args = {
            "job_title": job_title,
            "job_description": job_description,
            "resume_text": resume_text,
        }
        return {
            "questions": ["Q1?", "Q2?", "Q3?"],
            "introText": "Welcome to your practice interview.",
            "candidate_name": "Jane Doe",
        }

    async def evaluate_answers(self, answers) -> dict:
        self.evaluate_calls += 1
        return {
            "score": "67%",
            "correct_answer": 2,
            "improvment_area": ["Add measurable outcomes."],
            "summary": "Good practice run.",
            "question_feedback": [
                {
                    "question": "Q1?",
                    "answer_summary": "Answer summary.",
                    "feedback": "Clear explanation.",
                    "sampleAnswer": "A strong example answer.",
                }
            ],
        }


class ToolsAPITests(unittest.TestCase):
    def setUp(self) -> None:
        self.store = InMemorySessionStore()
        self.service = InterviewService(self.store)
        self.ai_client = FakeToolsAIClient()

        app.state.rate_limiter = SlidingWindowRateLimiter(100000, 60)
        app.state.ai_quota = PeriodQuota(100000, 86400)

        app.dependency_overrides[get_ai_client] = lambda: self.ai_client
        app.dependency_overrides[get_interview_service] = lambda: self.service
        self.client = TestClient(app)

    def tearDown(self) -> None:
        app.dependency_overrides.clear()

    def test_health_endpoint(self) -> None:
        resp = self.client.get("/health")
        self.assertEqual(resp.status_code, 200)
        self.assertEqual(resp.json(), {"status": "ok"})

    @patch("api.routes.resume.extract_pdf_text", new_callable=AsyncMock)
    def test_parse_resume_sanitizes_profile(self, mock_extract: AsyncMock) -> None:
        mock_extract.return_value = "Jane Doe resume text"
        resp = self.client.post(
            "/resume/parse",
            files={"resume": ("resume.pdf", b"%PDF-1.4 dummy", "application/pdf")},
        )
        self.assertEqual(resp.status_code, 200)
        body = resp.json()
        self.assertEqual(body["name"], "Jane Doe")
        self.assertEqual(body["email"], "")
        self.assertEqual(body["links"][0]["type"], "linkedin")
        self.assertEqual(body["skills"], ["Python", "SQL"])

    def test_parse_resume_rejects_non_pdf(self) -> None:
        resp = self.client.post(
            "/resume/parse",
            files={"resume": ("resume.txt", b"plain text", "text/plain")},
        )
        self.assertEqual(resp.status_code, 400)

    def test_match_calculates_deterministic_score(self) -> None:
        resp = self.client.post(
            "/match",
            json={
                "profile": PROFILE_PAYLOAD,
                "job_description": "Python, SQL and Docker",
            },
        )
        self.assertEqual(resp.status_code, 200)
        body = resp.json()
        # required avg (1.0 + 0.5) / 2 * 0.7 = 0.525 -> 53, fair
        self.assertEqual(body["score"], 53)
        self.assertEqual(body["label"], "fair")
        self.assertEqual(body["matched_keywords"], ["Python"])
        self.assertEqual(body["partially_matched_keywords"], ["SQL"])
        self.assertEqual(body["missing_keywords"], ["Docker"])

    def test_match_multiple_returns_results_in_request_order(self) -> None:
        job_descriptions = ["Python, SQL and Docker", "Backend Engineer"]
        resp = self.client.post(
            "/match/multiple",
            json={"profile": PROFILE_PAYLOAD, "job_descriptions": job_descriptions},
        )
        self.assertEqual(resp.status_code, 200)
        results = resp.json()["results"]
        self.assertEqual(len(results), 2)
        self.assertEqual(
            [result["job_description"] for result in results], job_descriptions
        )
        for result in results:
            self.assertEqual(result["score"], 53)
            self.assertEqual(result["label"], "fair")

    def test_match_multiple_validates_job_descriptions(self) -> None:
        empty = self.client.post(
            "/match/multiple",
            json={"profile": PROFILE_PAYLOAD, "job_descriptions": []},
        )
        self.assertEqual(empty.status_code, 400)

        too_many = self.client.post(
            "/match/multiple",
            json={
                "profile": PROFILE_PAYLOAD,
                "job_descriptions": ["Python"] * 6,
            },
        )
        self.assertEqual(too_many.status_code, 400)

        blank = self.client.post(
            "/match/multiple",
            json={"profile": PROFILE_PAYLOAD, "job_descriptions": ["  "]},
        )
        self.assertEqual(blank.status_code, 400)

        too_long = self.client.post(
            "/match/multiple",
            json={
                "profile": PROFILE_PAYLOAD,
                "job_descriptions": ["x" * 12001],
            },
        )
        self.assertEqual(too_long.status_code, 400)

    def test_match_requires_job_description_and_limits_length(self) -> None:
        empty = self.client.post(
            "/match", json={"profile": PROFILE_PAYLOAD, "job_description": "  "}
        )
        self.assertEqual(empty.status_code, 400)

        too_long = self.client.post(
            "/match",
            json={"profile": PROFILE_PAYLOAD, "job_description": "x" * 12001},
        )
        self.assertEqual(too_long.status_code, 400)

    def test_profile_size_limit_rejected_before_ai_call(self) -> None:
        app.dependency_overrides[get_settings] = lambda: Settings(
            openai_api_key="test", max_profile_chars=10
        )
        resp = self.client.post(
            "/match",
            json={"profile": PROFILE_PAYLOAD, "job_description": "Python"},
        )
        self.assertEqual(resp.status_code, 400)
        self.assertIn("too large", resp.json()["detail"])

    def test_improve_filters_ungrounded_suggestions(self) -> None:
        resp = self.client.post(
            "/resume/improve",
            json={"profile": PROFILE_PAYLOAD, "job_description": "Python role"},
        )
        self.assertEqual(resp.status_code, 200)
        body = resp.json()
        self.assertEqual(body["summary"], "Focus on concrete details.")
        self.assertEqual(len(body["suggestions"]), 1)
        self.assertEqual(body["suggestions"][0]["before"], "some existing text")
        self.assertEqual(
            body["suggestions"][0]["after"],
            "some existing text with more detail",
        )

    def test_improve_works_without_job_description(self) -> None:
        resp = self.client.post(
            "/resume/improve",
            json={"profile": PROFILE_PAYLOAD},
        )
        self.assertEqual(resp.status_code, 200)

    def test_improve_all_invalid_suggestions_returns_controlled_error(self) -> None:
        self.ai_client.improve_suggestions = [
            Suggestion(
                section="summary",
                issue="Fake",
                before="not present anywhere",
                after="new text",
                priority="high",
                explanation="Invalid.",
            )
        ]
        resp = self.client.post(
            "/resume/improve",
            json={"profile": PROFILE_PAYLOAD, "job_description": ""},
        )
        self.assertEqual(resp.status_code, 502)
        self.assertIn("could not be verified", resp.json()["detail"])

    def test_profile_interview_and_cached_report(self) -> None:
        create = self.client.post(
            "/interview/generate-question-from-profile",
            json={
                "profile": PROFILE_PAYLOAD,
                "job_description": "Backend Engineer\nPython and SQL",
            },
        )
        self.assertEqual(create.status_code, 200)
        session_id = create.json()["session_id"]
        self.assertEqual(self.ai_client.generate_calls, 1)
        self.assertIn("Jane Doe", self.ai_client.generate_args["resume_text"])
        self.assertEqual(self.ai_client.generate_args["job_title"], "Backend Engineer")

        start = self.client.get(f"/interview/start/{session_id}")
        self.assertEqual(start.status_code, 200)
        self.assertEqual(start.json()["firstQuestion"], "Q1?")

        submit = self.client.post(
            "/interview/submit",
            json={"session_id": session_id, "answer": "My answer", "skip": False},
        )
        self.assertEqual(submit.status_code, 200)

        report_1 = self.client.get(f"/interview/report/{session_id}")
        report_2 = self.client.get(f"/interview/report/{session_id}")
        self.assertEqual(report_1.status_code, 200)
        self.assertEqual(report_2.status_code, 200)
        self.assertEqual(report_1.json(), report_2.json())
        self.assertEqual(self.ai_client.evaluate_calls, 1)
        self.assertEqual(
            report_1.json()["result"]["question_feedback"][0]["sampleAnswer"],
            "A strong example answer.",
        )

    def test_profile_interview_rejects_empty_profile(self) -> None:
        profile = ResumeProfile().model_dump()
        resp = self.client.post(
            "/interview/generate-question-from-profile",
            json={"profile": profile, "job_description": "Backend role"},
        )
        self.assertEqual(resp.status_code, 400)

    def test_rate_limit_returns_429(self) -> None:
        app.state.rate_limiter = SlidingWindowRateLimiter(1, 60)
        payload = {"profile": PROFILE_PAYLOAD, "job_description": "Python"}
        first = self.client.post("/match", json=payload)
        second = self.client.post("/match", json=payload)
        self.assertEqual(first.status_code, 200)
        self.assertEqual(second.status_code, 429)

    def test_quota_exhausted_returns_503(self) -> None:
        app.state.ai_quota = PeriodQuota(0, 86400)
        resp = self.client.post(
            "/match",
            json={"profile": PROFILE_PAYLOAD, "job_description": "Python"},
        )
        self.assertEqual(resp.status_code, 503)


if __name__ == "__main__":
    unittest.main()
