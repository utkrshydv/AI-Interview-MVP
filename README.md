# AI Interview Platform

A resume-aware interview preparation workspace that turns one reviewed profile into job matching (1–5 roles), grounded resume rewrites, ATS-friendly preview, and mock technical interviews with voice and text.

Built with a **FastAPI** backend and **React + Vite** frontend, powered by any OpenAI-compatible LLM API (plus optional **Gnani.ai** TTS/STT).

## Features

- **Shared profile hub:** Upload a PDF resume or load the one-click demo profile, then review and edit every section (including bulleted certifications with optional verification links) once for all tools.
- **Resume ↔ JD match:** Split-layout comparison dashboard with circular score rings, deterministic `70/30` weighted evidence scoring for 1–5 job descriptions, and an evidence viewer.
- **Grounded resume improvement:** Side-by-side before/after rewrites verified against your profile, with one-click copy and apply to profile.
- **Resume preview:** Clean, ATS-friendly A4 document layout updated live from your profile.
- **Practice interview:** Resume-aware questions with **Gnani.ai** natural TTS (with LLM pronunciation variants, `48 kHz` audio, and caching), live browser speech-to-text, optional **LLM transcript cleanup** (preserves meaning and emotion), and typed answers always available.
- **Practice report:** Color-coded answered/skipped question feedback cards, sample answers, overall score, and actionable improvement notes.

## Local Setup

1. **Backend** (`http://localhost:8000`):
   ```bash
   cd ai_interview_service
   python -m venv venv
   # Windows PowerShell: .\venv\Scripts\Activate.ps1
   # macOS/Linux: source venv/bin/activate
   pip install -r requirements.txt
   cp .env.example .env   # Set OPENAI_API_KEY (and optional GNANI_API_KEY)
   fastapi dev main.py
   ```
2. **Frontend** (`http://localhost:5173`):
   ```bash
   cd ai_interview_frontend
   npm install
   npm run dev
   ```
3. **Tests:**
   - Backend: `python -m unittest discover -s tests -v` (from `ai_interview_service`)
   - Frontend: `npm test` (from `ai_interview_frontend`)

## Deploying Your Public Demo (Render + Vercel)

### 1. Backend on Render
1. Push your repo to GitHub (`.env` is gitignored).
2. On [Render](https://render.com/), create a **New Blueprint** from this repository (it detects [`render.yaml`](render.yaml)) or create a **Web Service** with root dir `ai_interview_service`:
   - Build: `pip install -r requirements.txt`
   - Start: `uvicorn main:app --host 0.0.0.0 --port $PORT`
   - Health check: `/health`
   - Keep **1 instance** (interview sessions are stored in memory).
3. Add environment variables in the Render dashboard:
   - `OPENAI_API_KEY` (required)
   - `OPENAI_BASE_URL` / `OPENAI_MODEL` (defaults to Gemini `gemini-2.5-flash`)
   - `GNANI_API_KEY` (optional, enables Gnani TTS/STT)
   - `GNANI_TTS_VOICE` (optional, e.g. `Mahendra` or `Sunaina`)
   - `CORS_ORIGINS` = `["https://your-app.vercel.app"]`

### 2. Frontend on Vercel
1. On [Vercel](https://vercel.com/), import the repository and set **Root Directory** to `ai_interview_frontend` (uses [`vercel.json`](ai_interview_frontend/vercel.json)).
2. Set environment variable:
   - `VITE_API_BASE_URL` = `https://your-backend.onrender.com`
3. Deploy, then update Render's `CORS_ORIGINS` with your exact Vercel URL.

> **Notes for visitors:** AI outputs are suggestions and require review. Interview sessions live in server memory (free hosts may spin down after inactivity). Set `demoProfile.js` contact details to placeholders if you prefer not to publish personal contact info on a public demo.
