import asyncio
import json
import logging
import re
from typing import Any, Optional

from fastapi import HTTPException, status
from openai import (
    APIConnectionError,
    APIStatusError,
    APITimeoutError,
    AsyncOpenAI,
    AuthenticationError,
    BadRequestError,
    RateLimitError,
)
from pydantic import ValidationError

from models.interview import CandidateAnswer
from schemas.improve import ImproveLLMResponse
from schemas.interview import EvaluationReport
from schemas.match import MatchAnalysis
from schemas.resume import ResumeProfile
from schemas.speech import CleanTranscriptResponse
from services.prompts import (
    build_evaluation_prompt,
    build_improve_prompt,
    build_match_prompt,
    build_question_generation_prompt,
    build_resume_parse_prompt,
    build_transcript_cleanup_prompt,
)

logger = logging.getLogger(__name__)

_CODE_FENCE_RE = re.compile(r"^```(?:json)?\s*|\s*```$", re.IGNORECASE)
_TRANSIENT_STATUS_CODES = {500, 502, 503, 504}
_JSON_MODE_RETRY_HINTS = ("response_format", "json_object", "response format", "json mode")


class InterviewAIClient:
    """Async OpenAI-compatible client for resume tools and interview practice."""

    def __init__(
        self,
        api_key: str,
        model: str,
        base_url: str = "",
        client: Optional[AsyncOpenAI] = None,
        timeout_seconds: float = 30.0,
    ) -> None:
        self._api_key = api_key
        self._model = model
        self._base_url = base_url
        self._client = client
        self._owns_client = client is None
        self._timeout_seconds = timeout_seconds

    def _get_client(self) -> AsyncOpenAI:
        if self._client is None:
            kwargs: dict[str, Any] = {
                "api_key": self._api_key or None,
                "timeout": self._timeout_seconds,
                "max_retries": 0,
            }
            if self._base_url:
                kwargs["base_url"] = self._base_url
            self._client = AsyncOpenAI(**kwargs)
        return self._client

    async def close(self) -> None:
        """Close the underlying provider client if this instance created it."""
        if self._client is not None and self._owns_client:
            await self._client.close()
            self._client = None

    @staticmethod
    def _parse_json(content: str) -> dict[str, Any]:
        text = _CODE_FENCE_RE.sub("", content.strip()).strip()
        if not text:
            raise json.JSONDecodeError("Empty AI response", content, 0)
        try:
            parsed = json.loads(text)
        except json.JSONDecodeError:
            start, end = text.find("{"), text.rfind("}")
            if start != -1 and end > start:
                parsed = json.loads(text[start : end + 1])
            else:
                raise
        if not isinstance(parsed, dict):
            raise json.JSONDecodeError("Expected a JSON object", text, 0)
        return parsed

    @staticmethod
    def _is_json_mode_rejection(exc: BadRequestError) -> bool:
        message = str(exc).lower()
        return any(hint in message for hint in _JSON_MODE_RETRY_HINTS)

    async def _request_completion(self, system_prompt: str, json_mode: bool) -> str:
        params: dict[str, Any] = {
            "model": self._model,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": "Respond now with the JSON object only."},
            ],
        }
        if json_mode:
            params["response_format"] = {"type": "json_object"}

        retry_delays = (0.5, 1.5)
        for attempt in range(len(retry_delays) + 1):
            try:
                response = await self._get_client().chat.completions.create(**params)
                return response.choices[0].message.content or ""
            except (APITimeoutError, APIConnectionError):
                if attempt < len(retry_delays):
                    await asyncio.sleep(retry_delays[attempt])
                    continue
                raise
            except APIStatusError as exc:
                if (
                    exc.status_code in _TRANSIENT_STATUS_CODES
                    and attempt < len(retry_delays)
                ):
                    await asyncio.sleep(retry_delays[attempt])
                    continue
                raise
        raise RuntimeError("Unreachable retry loop exit")

    async def _complete_json(self, system_prompt: str) -> dict[str, Any]:
        try:
            try:
                content = await self._request_completion(system_prompt, json_mode=True)
            except BadRequestError as exc:
                if not self._is_json_mode_rejection(exc):
                    raise
                logger.warning("AI provider rejected JSON mode; retrying without it.")
                content = await self._request_completion(system_prompt, json_mode=False)
            return self._parse_json(content)
        except HTTPException:
            raise
        except json.JSONDecodeError as exc:
            logger.error("AI provider returned invalid JSON: %s", exc.msg)
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="AI service returned an invalid response format.",
            ) from exc
        except AuthenticationError as exc:
            logger.error("AI provider authentication failed.")
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="AI service is not configured correctly. Please try again later.",
            ) from exc
        except RateLimitError as exc:
            logger.warning("AI provider rate limit reached.")
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="AI service is currently busy. Please try again shortly.",
            ) from exc
        except APITimeoutError as exc:
            logger.warning("AI provider request timed out.")
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="AI service timed out. Please try again.",
            ) from exc
        except APIConnectionError as exc:
            logger.warning("AI provider connection failed.")
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="AI service is temporarily unavailable. Please try again later.",
            ) from exc
        except APIStatusError as exc:
            if exc.status_code == 429:
                detail = "AI service is currently busy. Please try again shortly."
                code = status.HTTP_503_SERVICE_UNAVAILABLE
            elif exc.status_code in _TRANSIENT_STATUS_CODES:
                detail = "AI service is temporarily unavailable. Please try again later."
                code = status.HTTP_503_SERVICE_UNAVAILABLE
            elif exc.status_code in (400, 401, 403, 404):
                detail = "AI service could not process the request."
                code = status.HTTP_502_BAD_GATEWAY
            else:
                detail = "Failed to communicate with AI service."
                code = status.HTTP_502_BAD_GATEWAY
            logger.error(
                "AI provider request failed with status %s.", exc.status_code
            )
            raise HTTPException(status_code=code, detail=detail) from exc
        except Exception as exc:
            logger.error("AI provider request failed: %s", type(exc).__name__)
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Failed to communicate with AI service.",
            ) from exc

    async def _complete_structured(self, system_prompt: str, model_cls: type):
        last_error: Optional[ValidationError] = None
        for attempt in range(2):
            data = await self._complete_json(system_prompt)
            try:
                return model_cls.model_validate(data)
            except ValidationError as exc:
                last_error = exc
                logger.error(
                    "AI response failed schema validation with %s error(s)%s.",
                    exc.error_count(),
                    " (retrying once)" if attempt == 0 else "",
                )
                for error in exc.errors():
                    logger.debug(
                        "Schema validation failure at %s: %s",
                        list(error.get("loc", ())),
                        error.get("type"),
                    )
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="AI service returned an unexpected response. Please try again.",
        ) from last_error

    async def parse_resume(self, resume_text: str) -> ResumeProfile:
        """Parse resume text into a validated ResumeProfile."""
        prompt = build_resume_parse_prompt(resume_text)
        return await self._complete_structured(prompt, ResumeProfile)

    async def analyze_match(
        self, profile: ResumeProfile, job_description: str
    ) -> MatchAnalysis:
        """Extract and classify job requirements with profile evidence."""
        prompt = build_match_prompt(
            profile.model_dump_json(), job_description
        )
        return await self._complete_structured(prompt, MatchAnalysis)

    async def improve_resume(
        self, profile: ResumeProfile, job_description: str
    ) -> ImproveLLMResponse:
        """Generate raw, structured resume improvement suggestions."""
        prompt = build_improve_prompt(
            profile.model_dump_json(), job_description
        )
        return await self._complete_structured(prompt, ImproveLLMResponse)

    async def generate_questions_and_intro(
        self,
        job_title: str,
        job_description: str,
        resume_text: str,
    ) -> dict[str, Any]:
        """Generate interview questions, intro text, and candidate name."""
        prompt = build_question_generation_prompt(
            job_title=job_title,
            job_description=job_description,
            resume_text=resume_text,
        )
        data = await self._complete_json(prompt)

        raw_questions = data.get("questions")
        raw_spoken_questions = data.get("spoken_questions")
        intro_text = data.get("introText")
        raw_spoken_intro = data.get("spokenIntroText")
        raw_name = data.get("candidate_name", "Candidate")

        questions = (
            [q.strip() for q in raw_questions if isinstance(q, str) and q.strip()]
            if isinstance(raw_questions, list)
            else []
        )
        questions = questions[:10]

        spoken_list = (
            [q.strip() if isinstance(q, str) else "" for q in raw_spoken_questions]
            if isinstance(raw_spoken_questions, list)
            else []
        )
        spoken_questions = [
            spoken_list[idx] if idx < len(spoken_list) and spoken_list[idx] else q
            for idx, q in enumerate(questions)
        ]

        if (
            not questions
            or not isinstance(intro_text, str)
            or not intro_text.strip()
            or not isinstance(raw_name, str)
        ):
            logger.error("AI question generation payload was incomplete.")
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="AI service returned incomplete interview questions.",
            )

        clean_intro = intro_text.strip()
        spoken_intro = (
            raw_spoken_intro.strip()
            if isinstance(raw_spoken_intro, str) and raw_spoken_intro.strip()
            else clean_intro
        )

        return {
            "questions": questions,
            "spoken_questions": spoken_questions,
            "introText": clean_intro,
            "spokenIntroText": spoken_intro,
            "candidate_name": raw_name.strip() or "Candidate",
        }

    async def evaluate_answers(self, answers: list[CandidateAnswer]) -> dict[str, Any]:
        """Evaluate candidate answers and return validated structured feedback."""
        prompt = build_evaluation_prompt(answers)
        report = await self._complete_structured(prompt, EvaluationReport)
        return report.model_dump()

    async def clean_transcript(
        self,
        transcript: str,
        question: str = "",
        language: str = "en-IN",
    ) -> CleanTranscriptResponse:
        """Lightly clean a raw speech transcript without altering meaning or emotion."""
        prompt = build_transcript_cleanup_prompt(
            transcript=transcript,
            question=question,
            language=language,
        )
        return await self._complete_structured(prompt, CleanTranscriptResponse)
