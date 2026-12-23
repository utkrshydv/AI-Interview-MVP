import io
import logging
import PyPDF2
from fastapi import HTTPException, UploadFile, status

logger = logging.getLogger(__name__)

ALLOWED_CONTENT_TYPES = ("application/pdf",)


async def validate_pdf_upload(resume: UploadFile, max_size_bytes: int) -> None:
    """Validate uploaded resume file size and MIME type."""
    resume.file.seek(0, 2)
    size = resume.file.tell()
    resume.file.seek(0)

    if size > max_size_bytes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File size should not exceed 5MB.",
        )

    if resume.content_type not in ALLOWED_CONTENT_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only PDF files are supported.",
        )


async def extract_pdf_text(resume: UploadFile) -> str:
    """Extract plain text from an uploaded PDF resume."""
    content = await resume.read()

    try:
        reader = PyPDF2.PdfReader(io.BytesIO(content))
        extracted = " ".join(page.extract_text() or "" for page in reader.pages).strip()
    except Exception as exc:
        logger.warning("Failed to parse uploaded PDF: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unable to read the uploaded PDF file.",
        ) from exc

    if not extracted:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                "No readable text could be extracted from this PDF. "
                "Please upload a PDF that contains selectable text "
                "(scanned or image-only PDFs are not supported)."
            ),
        )

    return extracted
