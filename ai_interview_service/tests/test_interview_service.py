import unittest
from fastapi import HTTPException

from models.interview import InterviewStatus
from services.interview_service import InterviewService
from store.session_store import InMemorySessionStore


class InterviewServiceTests(unittest.TestCase):
    def setUp(self) -> None:
        self.store = InMemorySessionStore()
        self.service = InterviewService(self.store)

    def test_create_and_start_session(self) -> None:
        session = self.service.create_session(
            questions=["What is REST?", "Explain async/await."],
            intro_text="Welcome to your interview.",
            candidate_name="Alex",
        )

        intro, first_question = self.service.start_session(session.session_id)
        self.assertEqual(intro, "Welcome to your interview.")
        self.assertEqual(first_question, "What is REST?")
        self.assertEqual(session.status, InterviewStatus.IN_PROGRESS)

    def test_start_session_without_questions_raises_bad_request(self) -> None:
        session = self.service.create_session(questions=[], intro_text="Hi")
        with self.assertRaises(HTTPException) as ctx:
            self.service.start_session(session.session_id)
        self.assertEqual(ctx.exception.status_code, 400)

    def test_submit_answers_and_complete_on_last_question(self) -> None:
        session = self.service.create_session(
            questions=["Q1", "Q2"],
            intro_text="Intro",
        )

        next_q = self.service.submit_answer(session.session_id, "Answer 1", skip=False)
        self.assertEqual(next_q, "Q2")
        self.assertEqual(session.status, InterviewStatus.IN_PROGRESS)
        self.assertEqual(len(session.answers), 1)
        self.assertEqual(session.answers[0].answer, "Answer 1")
        self.assertFalse(session.answers[0].skip)

        next_q = self.service.submit_answer(session.session_id, "Ignored", skip=True)
        self.assertIsNone(next_q)
        self.assertEqual(session.status, InterviewStatus.COMPLETED)
        self.assertEqual(len(session.answers), 2)
        self.assertIsNone(session.answers[1].answer)
        self.assertTrue(session.answers[1].skip)

    def test_submit_after_completion_raises_not_found(self) -> None:
        session = self.service.create_session(questions=["Q1"], intro_text="Intro")
        self.service.submit_answer(session.session_id, "A1", skip=False)

        with self.assertRaises(HTTPException) as ctx:
            self.service.submit_answer(session.session_id, "A2", skip=False)
        self.assertEqual(ctx.exception.status_code, 404)

    def test_manual_end_session_blocks_further_actions(self) -> None:
        session = self.service.create_session(questions=["Q1", "Q2"], intro_text="Intro")
        ended = self.service.end_session(session.session_id)
        self.assertEqual(ended.status, InterviewStatus.COMPLETED)

        with self.assertRaises(HTTPException) as ctx:
            self.service.start_session(session.session_id)
        self.assertEqual(ctx.exception.status_code, 404)

        # Report retrieval still works via get_session
        fetched = self.service.get_session(session.session_id)
        self.assertEqual(fetched.session_id, session.session_id)

    def test_missing_session_raises_not_found(self) -> None:
        with self.assertRaises(HTTPException) as ctx:
            self.service.get_session("non-existent-id")
        self.assertEqual(ctx.exception.status_code, 404)


if __name__ == "__main__":
    unittest.main()
