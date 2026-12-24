# AI Interview Platform

A resume-aware interview preparation workspace that turns one reviewed profile into job matching, grounded resume rewrites, preview, and mock interviews.
Built with a FastAPI backend and React/Vite frontend, powered by any OpenAI-compatible AI provider.

## Features

- **Shared profile:** Upload a PDF resume or load the synthetic demo, then review and edit every field once for all tools.
- **Resume ↔ JD match:** Evidence-based scoring for one or up to five job descriptions, with matched, partial, and missing requirements.
- **Grounded improvement:** Section-specific before/after rewrites without invented facts, plus one-click apply to the profile.
- **Resume preview:** Clean, ATS-friendly resume layout. Print and LaTeX export are coming soon.
- **Interview practice:** Resume-aware questions with spoken or typed answers and editable transcripts.
- **Practice report:** Per-question feedback, sample answers, strengths, and areas to improve.

## Setup

1. Clone the repository and enter the project folder.
2. Backend: `cd ai_interview_service`, create and activate a virtual environment, then run `pip install -r requirements.txt`.
3. Copy `.env.example` to `.env` and set `OPENAI_API_KEY`. Optionally set `OPENAI_BASE_URL` and `OPENAI_MODEL` for another OpenAI-compatible provider.
4. Start the backend with `fastapi dev main.py` at `http://localhost:8000`.
5. Frontend: in a new terminal, `cd ai_interview_frontend`, run `npm install`, then `npm run dev` and open `http://localhost:5173`.
6. Optional tests: run `python -m unittest discover -s tests -v` from `ai_interview_service` and `npm test` from `ai_interview_frontend`.

## Currently Working On

- Refining the visual design and reducing rough edges across the interface.
- Integrating dedicated TTS and STT APIs for the interview voice flow, with browser speech APIs as fallback.
- Polishing the shared profile, matching, improvement, preview, and interview flows end to end.
- General cleanup, responsiveness, and reliability improvements.
