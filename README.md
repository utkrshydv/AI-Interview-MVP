# AI Interview Platform

Upload your resume once, see how well it fits a job, improve it without making anything up, and practice the interview out loud.

## Working Demo

![AI Interview Platform workflow demo](./assets/workflow_demo.gif)

## What It Does

Most job prep tools make you copy and paste your resume everywhere. This app keeps everything in one simple workspace:

1. **Profile**
   Upload a PDF resume (or load the built-in sample profile) and edit your details once. Every other tool pulls from this profile automatically.

2. **Match**
   Paste up to 5 job descriptions to see how well your resume actually supports each requirement. You get a clear 70/30 score (required vs. preferred), matching skills, gaps, and exact quotes from your resume as proof.

3. **Improve**
   Get prioritized, side-by-side before-and-after rewrites based strictly on facts already in your profile. No invented metrics or fake experience. Copy any suggestion or apply it to your profile in one click.

4. **Preview**
   Check how your resume looks in a clean, ATS-friendly layout that updates live as you edit your profile.

5. **Interview**
   Practice resume-specific questions out loud or by typing. Questions are spoken with natural AI voice, your spoken answers are transcribed live in the browser (with optional cleanup that keeps your meaning intact), and you can skip, replay, or type anytime.

6. **Report**
   At the end of the interview, get an overall score, color-coded feedback for every answered and skipped question, sample answers, and practical notes on what to tighten next.

## Tech Stack

- **Frontend:** React, Vite, HTML/CSS (`Plus Jakarta Sans` + `Hanken Grotesk`), Vitest
- **Backend:** Python, FastAPI, Pydantic
- **AI & Speech:** OpenAI-compatible LLM API (works with Gemini/OpenAI), Gnani.ai TTS/STT, Web Speech API
- **Deployment configs:** Render (`render.yaml`) and Vercel (`vercel.json`)
