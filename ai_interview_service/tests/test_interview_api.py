import unittest
from unittest.mock import AsyncMock, patch
from fastapi import HTTPException, status
from fastapi.testclient import TestClient

from api.routes.interview import get_ai_client, get_interview_service
from core.limits import PeriodQuota, SlidingWindowRateLimiter
from main import app
from services.interview_service import InterviewService
from store.session_store import InMemorySessionStore


class FakeAIClient:
    """In-memory stub for InterviewAIClient."""

    def __init__(self, should_fail: bool = False) -> None:
        self.should_fail = should_fail
        self.evaluate_calls = 0

    async def generate_questions_and_intro(
        self,
        job_title: str,
        job_description: str,
        resume_text: str,
    ) -> dict:
        if self.should_fail:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="AI service returned an invalid response format.",
            )
        return {
            "questions": [
                f"Explain your experience relevant to {job_title}.",
                "How do you handle debugging in production?",
            ],
            "introText": f"Hello, welcome to your {job_title} interview.",
            "candidate_name": "Candidate",
        }

    async def evaluate_answers(self, answers) -> dict:
        self.evaluate_calls += 1
        if self.should_fail:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Failed to communicate with AI service.",
            )
        return {
            "score": "50%",
            "correct_answer": 1,
            "improvment_area": ["Provide more concrete metrics in answers."],
            "summary": "Solid start; add more specifics.",
            "question_feedback": [
                {
                    "question": "Explain your experience relevant to Backend Engineer.",
                    "answer_summary": "Built FastAPI services.",
                    "feedback": "Good example; add outcomes.",
                    "sampleAnswer": "Describe a concrete FastAPI service and its impact.",
                }
            ],
        }


class InterviewAPITests(unittest.TestCase):
    def setUp(self) -> None:
        self.store = InMemorySessionStore()
        self.service = InterviewService(self.store)
        self.ai_client = FakeAIClient()

        app.state.rate_limiter = SlidingWindowRateLimiter(100000, 60)
        app.state.ai_quota = PeriodQuota(100000, 86400)

        app.dependency_overrides[get_interview_service] = lambda: self.service
        app.dependency_overrides[get_ai_client] = lambda: self.ai_client
        self.client = TestClient(app)

    def tearDown(self) -> None:
        app.dependency_overrides.clear()

    @patch("api.routes.interview.extract_pdf_text", new_callable=AsyncMock)
    def test_full_interview_lifecycle(self, mock_extract_pdf: AsyncMock) -> None:
        mock_extract_pdf.return_value = "Jane Doe - Backend Engineer with Python experience."

        # 1. Generate questions
        create_resp = self.client.post(
            "/interview/generate-question",
            data={
                "job_title": "Backend Engineer",
                "job_description": "Python and FastAPI",
            },
            files={"resume": ("resume.pdf", b"%PDF-1.4 dummy", "application/pdf")},
        )
        self.assertEqual(create_resp.status_code, 200)
        session_id = create_resp.json()["session_id"]
        self.assertTrue(session_id)

        # 2. Start interview
        start_resp = self.client.get(f"/interview/start/{session_id}")
        self.assertEqual(start_resp.status_code, 200)
        self.assertEqual(
            start_resp.json(),
            {
                "introText": "Hello, welcome to your Backend Engineer interview.",
                "firstQuestion": "Explain your experience relevant to Backend Engineer.",
                "spokenIntroText": "Hello, welcome to your Backend Engineer interview.",
                "spokenFirstQuestion": "Explain your experience relevant to Backend Engineer.",
            },
        )

        # 3. Submit first answer
        submit_1 = self.client.post(
            "/interview/submit",
            json={"session_id": session_id, "answer": "I built FastAPI services.", "skip": False},
        )
        self.assertEqual(submit_1.status_code, 200)
        self.assertEqual(
            submit_1.json(),
            {
                "interviewEnded": False,
                "nextQuestion": "How do you handle debugging in production?",
                "spokenNextQuestion": "How do you handle debugging in production?",
            },
        )

        # 4. Skip second (last) question -> interview ends
        submit_2 = self.client.post(
            "/interview/submit",
            json={"session_id": session_id, "answer": "", "skip": True},
        )
        self.assertEqual(submit_2.status_code, 200)
        self.assertEqual(
            submit_2.json(),
            {
                "interviewEnded": True,
                "nextQuestion": None,
                "spokenNextQuestion": None,
            },
        )

        # 5. Submitting again after completion returns 404
        submit_after_end = self.client.post(
            "/interview/submit",
            json={"session_id": session_id, "answer": "Late", "skip": False},
        )
        self.assertEqual(submit_after_end.status_code, 404)

        # 6. Fetch report
        report_resp = self.client.get(f"/interview/report/{session_id}")
        self.assertEqual(report_resp.status_code, 200)
        self.assertEqual(
            report_resp.json(),
            {
                "result": {
                    "score": "50%",
                    "correct_answer": 1,
                    "improvment_area": ["Provide more concrete metrics in answers."],
                    "summary": "Solid start; add more specifics.",
                    "question_feedback": [
                        {
                            "question": "Explain your experience relevant to Backend Engineer.",
                            "answer_summary": "Built FastAPI services.",
                            "feedback": "Good example; add outcomes.",
                            "sampleAnswer": "Describe a concrete FastAPI service and its impact.",
                        }
                    ],
                }
            },
        )

        # 7. Report is cached for the session (no second AI call)
        cached_resp = self.client.get(f"/interview/report/{session_id}")
        self.assertEqual(cached_resp.status_code, 200)
        self.assertEqual(cached_resp.json(), report_resp.json())
        self.assertEqual(self.ai_client.evaluate_calls, 1)

    def test_generate_question_rejects_non_pdf(self) -> None:
        resp = self.client.post(
            "/interview/generate-question",
            data={"job_title": "Engineer", "job_description": "Desc"},
            files={"resume": ("resume.txt", b"plain text", "text/plain")},
        )
        self.assertEqual(resp.status_code, 400)

    def test_generate_question_rejects_oversized_pdf(self) -> None:
        oversized = b"0" * (5 * 1024 * 1024 + 1)
        resp = self.client.post(
            "/interview/generate-question",
            data={"job_title": "Engineer", "job_description": "Desc"},
            files={"resume": ("big.pdf", oversized, "application/pdf")},
        )
        self.assertEqual(resp.status_code, 400)

    @patch("api.routes.interview.extract_pdf_text", new_callable=AsyncMock)
    def test_generate_question_propagates_ai_gateway_error(
        self, mock_extract_pdf: AsyncMock
    ) -> None:
        mock_extract_pdf.return_value = "Resume text"
        app.dependency_overrides[get_ai_client] = lambda: FakeAIClient(should_fail=True)

        resp = self.client.post(
            "/interview/generate-question",
            data={"job_title": "Engineer", "job_description": "Desc"},
            files={"resume": ("resume.pdf", b"%PDF-1.4", "application/pdf")},
        )
        self.assertEqual(resp.status_code, 502)

    def test_manual_end_interview_and_missing_session_errors(self) -> None:
        session = self.service.create_session(
            questions=["Q1", "Q2"],
            intro_text="Intro",
        )

        end_resp = self.client.put(f"/interview/end/{session.session_id}")
        self.assertEqual(end_resp.status_code, 200)
        self.assertEqual(end_resp.json(), {"interviewEnded": True})

        # Ending again returns 404
        end_again = self.client.put(f"/interview/end/{session.session_id}")
        self.assertEqual(end_again.status_code, 404)

        # Unknown session returns 404
        self.assertEqual(self.client.get("/interview/start/unknown").status_code, 404)
        self.assertEqual(self.client.get("/interview/report/unknown").status_code, 404)


if __name__ == "__main__":
    unittest.main()
