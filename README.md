# AI Interview Platform

A resume-aware interview preparation prototype with four connected tools:

1. **Resume ↔ JD match** — deterministic rubric scoring for one job or up to five side-by-side comparisons, with evidence levels and gaps.
2. **Grounded resume improvement** — section-specific before/after rewrites that never invent facts, with one-click apply to the shared profile.
3. **Resume preview** — ATS-friendly resume preview; download and print export options are marked as coming soon.
4. **Interview practice** — resume-aware questions, speech or typed answers, and structured feedback.

The frontend and backend are independently runnable as two local dev servers.

---

## Features

- **Shared profile workflow:** upload a PDF resume or load the synthetic demo profile, review and edit every field, then use it across all tools. Profile and job description are stored in browser `sessionStorage` for the current tab.
- **Resume ↔ JD match:** the LLM extracts requirement evidence only; the backend calculates the score with a fixed rubric (required 70% / preferred 30%, evidenced=1, partial=0.5, not found=0). Results show matched/partial/missing keywords, strengths, gaps, tips, and per-requirement evidence. Add up to five job descriptions to rank roles and inspect each one's detailed evidence.
- **Grounded resume improvement:** suggestions must reference existing profile text, are filtered server-side against `before` text found in the declared section, reject invented numeric metrics, are capped and sorted by priority, and ask a follow-up question when the section has no content to rewrite. Applicable rewrites can be applied to the shared profile directly (or copied for manual editing).
- **Resume preview:** generates a clean structured preview from the current profile in an A4-style layout. Print and LaTeX export buttons are disabled and show a "Coming soon" tooltip.
- **Resume-aware interview practice:** questions are tailored to the shared profile and optional job description. Questions are spoken with `SpeechSynthesis`; answers can be spoken with `SpeechRecognition` or typed. Transcripts are editable, editing stops listening, and auto-submit after silence is off by default.
- **Practice report:** overall practice score, strong-answer count, improvement areas, summary, and per-question feedback with sample answers. Reports are cached per session and deliberately framed as practice feedback, not a hiring prediction.
- **Public-demo safeguards:** per-IP sliding-window rate limiting, daily AI call quota, request size and length caps, session TTL/max-session eviction, validated JSON from AI providers, request timeouts, retries with JSON-mode fallback, CORS allowlist, and prompt-injection delimiters around untrusted resume/JD text.

---

## Tech Stack

- **Backend:** FastAPI, Python 3.11, Pydantic Settings, Async OpenAI SDK, PyPDF2
- **Frontend:** React 19, Vite 6, Axios, Web Speech API (`SpeechSynthesis` & `SpeechRecognition`)
- **Testing:** Python `unittest` + FastAPI `TestClient`; Vitest + Testing Library + jsdom

---

## Project Structure

```text
ai_interview_platform-main/
├── ai_interview_service/            # FastAPI backend
│   ├── main.py                      # App factory, lifespan, CORS, routers
│   ├── core/                        # config.py, logging.py, limits.py
│   ├── api/
│   │   ├── dependencies.py          # AI client dependency, rate/quota guard
│   │   └── routes/                  # resume.py, match.py, interview.py
│   ├── schemas/                     # resume, match, improve, interview models
│   ├── models/                      # internal session/interview state
│   ├── store/                       # SessionStore + TTL/max-size in-memory store
│   ├── services/                    # ai_client, prompts, resume/match/improve/interview
│   ├── utils/                       # PDF extraction, request validation
│   └── tests/                       # API + service unit tests
└── ai_interview_frontend/           # React + Vite frontend
    └── src/
        ├── pages/                   # Landing, ProfileHub, Match, Improve, Preview, Interview
        ├── components/              # ProfileReview, MatchResults, ImprovementSuggestion,
        │                            # ResumePreview, InterviewSetupForm, InterviewStage, EvaluationReport
        ├── hooks/                   # useSpeechRecognition
        ├── services/                # apiClient, resumeApi, matchApi, improveApi, interviewApi
        ├── data/                    # synthetic demo profile + sample job description
        ├── utils/                   # profile helpers, resumeFormat, latex, clipboard, constants, speech synthesis
        ├── assets/                  # app.css and interview animations
        ├── __tests__/               # component & page tests
        └── App.test.jsx             # app shell/session integration test
```

---

## API Overview

| Method | Path | Request | Response |
| --- | --- | --- | --- |
| `GET` | `/health` | — | `{"status":"ok"}` |
| `POST` | `/resume/parse` | multipart `resume` PDF | `ResumeProfile` |
| `POST` | `/resume/improve` | `{profile, job_description}` | `ImproveResponse` |
| `POST` | `/match` | `{profile, job_description}` | `MatchResponse` |
| `POST` | `/match/multiple` | `{profile, job_descriptions: string[]}` (1–5) | `MultiMatchResponse` |
| `POST` | `/interview/generate-question-from-profile` | `{profile, job_description}` | `{session_id}` |
| `POST` | `/interview/generate-question` | multipart `job_title`, `job_description`, `resume` PDF | `{session_id}` |
| `GET` | `/interview/start/{session_id}` | — | `{introText, firstQuestion}` |
| `POST` | `/interview/submit` | `{session_id, answer, skip}` | `{interviewEnded, nextQuestion}` |
| `PUT` | `/interview/end/{session_id}` | — | `{interviewEnded: true}` |
| `GET` | `/interview/report/{session_id}` | — | `{result: EvaluationReport}` |

Interactive docs are available at `http://localhost:8000/docs` when the backend is running.

---

## Environment Variables

Backend (`ai_interview_service/.env`):

| Variable | Default | Purpose |
| --- | --- | --- |
| `OPENAI_API_KEY` | empty | API key for your provider (required for AI calls) |
| `OPENAI_BASE_URL` | empty | Base URL of an OpenAI-compatible provider; empty = official OpenAI |
| `OPENAI_MODEL` | `gpt-4.1-mini` | Chat completion model |
| `CORS_ORIGINS` | `["http://localhost:5173","http://127.0.0.1:5173","http://localhost:3000","http://127.0.0.1:3000"]` | JSON list of allowed browser origins |
| `MAX_RESUME_SIZE_BYTES` | `5242880` | Maximum PDF upload size (5 MB) |
| `MAX_JOB_DESCRIPTION_CHARS` | `12000` | Maximum job description length |
| `MAX_PROFILE_CHARS` | `40000` | Maximum serialized profile length |
| `AI_TIMEOUT_SECONDS` | `30` | Provider request timeout |
| `AI_RATE_LIMIT_PER_MINUTE` | `60` | Per-IP sliding-window AI request limit |
| `AI_DAILY_CALL_LIMIT` | `300` | Daily AI call quota per IP |
| `AI_QUOTA_PERIOD_SECONDS` | `86400` | Quota window length |
| `SESSION_TTL_SECONDS` | `3600` | In-memory interview session TTL |
| `MAX_SESSIONS` | `100` | Maximum retained interview sessions |
| `TRUST_PROXY_HEADERS` | `false` | Use `X-Forwarded-For` for client IP behind a trusted proxy |
| `LOG_LEVEL` | `INFO` | Application log level |

Frontend (`ai_interview_frontend/.env`, optional):
- `VITE_API_BASE_URL` (default: `http://localhost:8000`): backend base URL. Only `VITE_*` public values belong here.

Any OpenAI-compatible API works (Groq, Google Gemini, OpenRouter, local Ollama, etc.):
- **Groq (free tier):** `OPENAI_BASE_URL=https://api.groq.com/openai/v1`, `OPENAI_MODEL=llama-3.3-70b-versatile`
- **Gemini (free tier):** `OPENAI_BASE_URL=https://generativelanguage.googleapis.com/v1beta/openai/`, `OPENAI_MODEL=gemini-2.5-flash`
- **Ollama (local, offline):** `OPENAI_BASE_URL=http://localhost:11434/v1`, `OPENAI_MODEL=llama3.2`, `OPENAI_API_KEY=ollama`

> Never commit real keys. The example files contain placeholders only; keep real values in ignored local `.env` files or deployment secrets.

---

## Running the Application

### Running Locally

Run the backend and frontend in separate terminals.

**Backend:**
```bash
cd ai_interview_service
python -m venv venv
# Activate venv (Windows: venv\Scripts\activate), then:
pip install -r requirements.txt
copy .env.example .env   # then fill in OPENAI_API_KEY
fastapi dev main.py
```

**Frontend:**
```bash
cd ai_interview_frontend
npm install
npm run dev
```

- Frontend dev server: http://localhost:5173
- Production build: `npm run build` then `npm run preview`

---

## Running Tests

**Backend:**
```bash
cd ai_interview_service
python -m unittest discover -s tests -v
```

**Frontend:**
```bash
cd ai_interview_frontend
npm test          # single run (Vitest)
npm run test:watch
```

---

## Deployment & Security Notes

- **API keys stay server-side.** Only the backend reads `OPENAI_API_KEY`; Vite exposes only `VITE_*` variables to browser code. Rotate any key that was ever committed or shared before deploying.
- **CORS and limits are configurable.** Set `CORS_ORIGINS` to your deployed frontend origin, adjust rate/quota limits for expected traffic, and enable `TRUST_PROXY_HEADERS=true` only behind a proxy that overwrites forwarded client IP headers.
- **Sessions and limits are in-memory.** Run a single backend worker or move sessions/limit counters to shared storage (e.g. Redis) before horizontal scaling.
- **This is a prototype, not a public hardened service.** Add authentication, abuse monitoring, and persistent storage before exposing it broadly.
- The demo profile and job description are synthetic and clearly labeled in the UI.

---

## Attribution

Originally bootstrapped from the LoopKaka AI Interview Platform starter project and refactored into a modular, independently structured codebase.
