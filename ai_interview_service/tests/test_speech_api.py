import unittest

import httpx
from fastapi.testclient import TestClient

from api.dependencies import get_ai_client, get_speech_client
from core.limits import PeriodQuota, SlidingWindowRateLimiter
from main import app
from schemas.speech import CleanTranscriptResponse
from services.speech_service import GnaniSpeechClient, normalize_for_tts


class NormalizeForTTSTests(unittest.TestCase):
    def test_normalizes_technical_and_testing_terms(self) -> None:
        raw = "How do you run `pytest` and CI/CD for a FastAPI app with PostgreSQL and user_id in app.py?"
        normalized = normalize_for_tts(raw)
        self.assertNotIn("`", normalized)
        self.assertIn("py test", normalized)
        self.assertIn("C I C D", normalized)
        self.assertIn("Fast A P I", normalized)
        self.assertIn("post gres Q L", normalized)
        self.assertIn("user id", normalized)
        self.assertIn("dot P Y", normalized)


class GnaniSpeechClientTests(unittest.IsolatedAsyncioTestCase):
    async def test_synthesize_normalizes_and_caches_audio(self) -> None:
        calls = 0
        captured = {}

        def handler(request: httpx.Request) -> httpx.Response:
            nonlocal calls
            calls += 1
            captured["url"] = str(request.url)
            captured["api_key"] = request.headers.get("X-API-Key-ID")
            captured["body"] = request.content.decode("utf-8")
            return httpx.Response(
                200,
                headers={"content-type": "audio/wav"},
                content=b"RIFFmockwav",
            )

        http_client = httpx.AsyncClient(transport=httpx.MockTransport(handler))
        client = GnaniSpeechClient(
            api_key="test-key",
            base_url="https://api.vachana.ai",
            tts_voice="Mahendra",
            client=http_client,
        )
        try:
            audio1, mime1, hit1 = await client.synthesize(
                "Explain FastAPI and pytest.", language="en-US"
            )
            audio2, mime2, hit2 = await client.synthesize(
                "Explain FastAPI and pytest.", language="en-US"
            )
        finally:
            await http_client.aclose()

        self.assertEqual(calls, 1)
        self.assertFalse(hit1)
        self.assertTrue(hit2)
        self.assertEqual(audio1, audio2)
        self.assertEqual(mime1, "audio/wav")
        self.assertEqual(mime2, "audio/wav")
        self.assertEqual(
            captured["url"], "https://api.vachana.ai/api/v1/tts/inference"
        )
        self.assertEqual(captured["api_key"], "test-key")
        self.assertIn('"language":"en-IN"', captured["body"])
        self.assertIn('"voice":"Mahendra"', captured["body"])
        self.assertIn("Fast A P I", captured["body"])
        self.assertIn("py test", captured["body"])

    async def test_transcribe_returns_normalized_transcript(self) -> None:
        def handler(request: httpx.Request) -> httpx.Response:
            self.assertEqual(str(request.url), "https://api.vachana.ai/stt/v3")
            self.assertEqual(request.headers.get("X-API-Key-ID"), "test-key")
            return httpx.Response(
                200,
                json={
                    "success": True,
                    "transcript": "I built REST APIs with FastAPI.",
                    "detected_language_code": "en-IN",
                    "model": "prisma-v3.0",
                },
            )

        http_client = httpx.AsyncClient(transport=httpx.MockTransport(handler))
        client = GnaniSpeechClient(api_key="test-key", client=http_client)
        try:
            result = await client.transcribe(b"RIFFbytes", "answer.wav", "audio/wav")
        finally:
            await http_client.aclose()

        self.assertEqual(result["transcript"], "I built REST APIs with FastAPI.")
        self.assertEqual(result["detected_language_code"], "en-IN")
        self.assertEqual(result["model"], "prisma-v3.0")


class FakeSpeechClient:
    def __init__(self, configured: bool = True) -> None:
        self._configured = configured
        self._seen = set()

    @property
    def is_configured(self) -> bool:
        return self._configured

    @property
    def default_voice(self) -> str:
        return "Mahendra"

    @property
    def default_language(self) -> str:
        return "en-IN"

    async def synthesize(self, text: str, language=None, voice=None):
        hit = text in self._seen
        self._seen.add(text)
        return b"RIFFfakeaudio", "audio/wav", hit

    async def transcribe(self, audio_bytes, filename, content_type, language_code=None):
        return {
            "transcript": "Mocked Gnani transcript.",
            "detected_language_code": "en-IN",
            "model": "prisma-v3.0",
        }


class SpeechAPITests(unittest.TestCase):
    def setUp(self) -> None:
        app.state.rate_limiter = SlidingWindowRateLimiter(1000, 60)
        app.state.ai_quota = PeriodQuota(1000, 86400)
        self.client = TestClient(app)

    def tearDown(self) -> None:
        app.dependency_overrides.clear()

    def test_status_reports_unconfigured_and_configured(self) -> None:
        app.dependency_overrides[get_speech_client] = lambda: FakeSpeechClient(False)
        unconfigured = self.client.get("/speech/status")
        self.assertEqual(unconfigured.status_code, 200)
        self.assertEqual(unconfigured.json()["provider"], "browser")
        self.assertFalse(unconfigured.json()["configured"])

        app.dependency_overrides[get_speech_client] = lambda: FakeSpeechClient(True)
        configured = self.client.get("/speech/status")
        self.assertEqual(configured.status_code, 200)
        self.assertEqual(configured.json()["provider"], "gnani")
        self.assertTrue(configured.json()["tts_available"])
        self.assertTrue(configured.json()["stt_available"])

    def test_tts_returns_wav_audio_with_cache_header(self) -> None:
        fake = FakeSpeechClient(True)
        app.dependency_overrides[get_speech_client] = lambda: fake
        first = self.client.post("/speech/tts", json={"text": "Tell me about REST."})
        second = self.client.post("/speech/tts", json={"text": "Tell me about REST."})
        self.assertEqual(first.status_code, 200)
        self.assertEqual(first.headers["content-type"], "audio/wav")
        self.assertEqual(first.headers["x-tts-cache"], "MISS")
        self.assertEqual(second.headers["x-tts-cache"], "HIT")
        self.assertEqual(first.content, b"RIFFfakeaudio")

    def test_stt_returns_transcript(self) -> None:
        app.dependency_overrides[get_speech_client] = lambda: FakeSpeechClient(True)
        resp = self.client.post(
            "/speech/stt",
            files={"audio_file": ("answer.wav", b"RIFFbytes", "audio/wav")},
            data={"language_code": "en-IN"},
        )
        self.assertEqual(resp.status_code, 200)
        self.assertEqual(resp.json()["transcript"], "Mocked Gnani transcript.")

    def test_clean_transcript_polishes_text(self) -> None:
        class FakeCleanAI:
            async def clean_transcript(self, transcript, question="", language="en-IN"):
                self.captured = (transcript, question, language)
                return CleanTranscriptResponse(
                    cleaned_transcript="I used FastAPI and pytest for testing."
                )

        fake_ai = FakeCleanAI()
        app.dependency_overrides[get_ai_client] = lambda: fake_ai
        resp = self.client.post(
            "/speech/clean-transcript",
            json={
                "transcript": "i used fast a p i and pie test for testing",
                "question": "How do you test FastAPI services?",
                "language": "en-IN",
            },
        )
        self.assertEqual(resp.status_code, 200)
        self.assertEqual(
            resp.json()["cleaned_transcript"],
            "I used FastAPI and pytest for testing.",
        )

    def test_clean_transcript_rejects_blank(self) -> None:
        resp = self.client.post(
            "/speech/clean-transcript",
            json={"transcript": "   "},
        )
        self.assertEqual(resp.status_code, 400)
