# AI Interview Platform Service

FastAPI backend for resume parsing, personalized interview question generation, session lifecycle management, and automated answer evaluation.

## Environment Variables

- `OPENAI_API_KEY` (required): OpenAI API key
- `OPENAI_MODEL` (optional, default: `gpt-4.1-mini`): Model used for question generation and evaluation
- `MAX_RESUME_SIZE_BYTES` (optional, default: `5242880`): Maximum allowed resume PDF size in bytes
- `LOG_LEVEL` (optional, default: `INFO`): Application log level

## Running Locally

```bash
cd ai_interview_service
python -m venv venv
# Activate venv, then:
pip install -r requirements.txt
fastapi dev main.py
```

Swagger UI: http://localhost:8000/docs

## Running Tests

```bash
cd ai_interview_service
python -m unittest discover -s tests -v
```

## Attribution

Originally bootstrapped from the LoopKaka AI Interview Platform starter project.
