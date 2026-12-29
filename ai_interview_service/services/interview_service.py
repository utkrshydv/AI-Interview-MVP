import uuid
from typing import Optional
from fastapi import HTTPException, status

from models.interview import CandidateAnswer, InterviewSession, InterviewStatus
from store.session_store import SessionStore


class InterviewService:
    """Manages interview session lifecycle and answer progression."""

    def __init__(self, store: SessionStore) -> None:
        self._store = store

    def create_session(
        self,
        questions: list[str],
        intro_text: str,
        candidate_name: str = "",
        spoken_questions: Optional[list[str]] = None,
        spoken_intro_text: str = "",
    ) -> InterviewSession:
        """Create and persist a new interview session."""
        aligned_spoken = [
            spoken_questions[idx].strip()
            if spoken_questions
            and idx < len(spoken_questions)
            and spoken_questions[idx].strip()
            else question
            for idx, question in enumerate(questions)
        ]
        session = InterviewSession(
            session_id=str(uuid.uuid4()),
            questions=questions,
            spoken_questions=aligned_spoken,
            intro_text=intro_text,
            spoken_intro_text=spoken_intro_text.strip() or intro_text,
            candidate_name=candidate_name,
        )
        return self._store.create(session)

    def get_session(self, session_id: str) -> InterviewSession:
        """Return a session regardless of status, or raise 404."""
        session = self._store.get(session_id)
        if not session:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Interview Session Not Found",
            )
        return session

    def get_active_session(self, session_id: str) -> InterviewSession:
        """Return an in-progress session, or raise 404 if missing or completed."""
        session = self.get_session(session_id)
        if session.status == InterviewStatus.COMPLETED:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Interview Session Not Found",
            )
        return session

    def start_session(self, session_id: str) -> tuple[str, str]:
        """Return the intro text and first question for an active session."""
        intro_text, first_question, _, _ = self.start_session_with_spoken(session_id)
        return intro_text, first_question

    def start_session_with_spoken(self, session_id: str) -> tuple[str, str, str, str]:
        """Return display and TTS-friendly intro text and first question."""
        session = self.get_active_session(session_id)
        if not session.questions:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Interview session has no questions.",
            )
        spoken_intro = session.spoken_intro_text or session.intro_text
        spoken_first = (
            session.spoken_questions[0]
            if session.spoken_questions
            else session.questions[0]
        )
        return session.intro_text, session.questions[0], spoken_intro, spoken_first

    def get_spoken_question(self, session_id: str, question_text: str) -> str:
        """Return the TTS-friendly variant for a question already in the session."""
        session = self.get_session(session_id)
        try:
            idx = session.questions.index(question_text)
        except ValueError:
            return question_text
        if idx < len(session.spoken_questions) and session.spoken_questions[idx]:
            return session.spoken_questions[idx]
        return question_text

    def submit_answer(
        self,
        session_id: str,
        answer: Optional[str],
        skip: bool,
    ) -> Optional[str]:
        """Record an answer or skip and return the next question, or None if ended."""
        session = self.get_active_session(session_id)
        if session.current_index >= len(session.questions):
            session.status = InterviewStatus.COMPLETED
            self._store.save(session)
            return None

        question = session.questions[session.current_index]
        session.answers.append(
            CandidateAnswer(
                question=question,
                answer=None if skip else answer,
                skip=skip,
            )
        )
        session.current_index += 1

        if session.current_index >= len(session.questions):
            session.status = InterviewStatus.COMPLETED
            self._store.save(session)
            return None

        self._store.save(session)
        return session.questions[session.current_index]

    def end_session(self, session_id: str) -> InterviewSession:
        """Mark an active interview session as completed."""
        session = self.get_active_session(session_id)
        session.status = InterviewStatus.COMPLETED
        self._store.save(session)
        return session

    def get_cached_report(self, session_id: str) -> Optional[dict]:
        """Return a previously generated report for the session, if present."""
        session = self.get_session(session_id)
        return session.report

    def save_report(self, session_id: str, report: dict) -> None:
        """Cache the generated report on the session."""
        session = self.get_session(session_id)
        session.report = report
        self._store.save(session)
