import { useRef, useState } from "react";
import { parseResumePdf } from "../services/resumeApi";
import { normalizeProfile } from "../utils/profile";

const ALLOWED_FILE_TYPES = ["application/pdf"];
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;

const LandingPage = ({ onProfileParsed, onLoadDemo }) => {
  const [file, setFile] = useState(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const inputRef = useRef(null);

  const validateAndSetFile = (candidate) => {
    if (!candidate) {
      return;
    }
    if (!ALLOWED_FILE_TYPES.includes(candidate.type)) {
      setErrorMessage("Only PDF files are allowed.");
      setFile(null);
      return;
    }
    if (candidate.size > MAX_FILE_SIZE_BYTES) {
      setErrorMessage("File size must be under 5MB.");
      setFile(null);
      return;
    }
    setErrorMessage("");
    setFile(candidate);
  };

  const handleFileChange = (event) => {
    validateAndSetFile(event.target.files?.[0]);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    validateAndSetFile(event.dataTransfer.files?.[0]);
  };

  const handleParse = async (event) => {
    event.preventDefault();
    if (!file) {
      setErrorMessage("Please choose a PDF resume first.");
      return;
    }

    setLoading(true);
    setErrorMessage("");
    try {
      const data = await parseResumePdf(file);
      const normalized = normalizeProfile(data);
      if (!normalized) {
        throw new Error("The resume parser returned an unexpected profile.");
      }
      onProfileParsed(normalized);
    } catch (error) {
      setErrorMessage(
        error?.message || "Unable to parse the resume. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const openFilePicker = () => {
    inputRef.current?.click();
  };

  return (
    <div className="page">
      <section className="hero">
        <div className="hero__content">
          <p className="eyebrow">Resume matching · Resume improvement · Interview practice</p>
          <h1>Prepare for your next role with one shared resume profile</h1>
          <p className="hero__copy">
            Upload a resume or try the synthetic demo, review and edit the
            parsed profile, then compare it with a job description, get
            concrete rewrites, and practise an interview — without uploading
            again.
          </p>
        </div>

        <div className="card upload-card">
          <h2>Start with your resume</h2>
          <form onSubmit={handleParse} noValidate>
            {errorMessage && (
              <p className="alert alert--error" role="alert">
                {errorMessage}
              </p>
            )}

            <div
              className="dropzone"
              onDragOver={(event) => event.preventDefault()}
              onDrop={handleDrop}
              onClick={openFilePicker}
              role="button"
              tabIndex={0}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  openFilePicker();
                }
              }}
            >
              <strong>Choose a PDF resume</strong>
              <span>Drag and drop or click to browse (PDF, max 5 MB)</span>
              <input
                ref={inputRef}
                id="resume-upload"
                aria-label="Resume PDF"
                className="sr-only"
                type="file"
                accept=".pdf,application/pdf"
                onChange={handleFileChange}
              />
            </div>
            {file && (
              <p className="file-name" aria-live="polite">
                Selected: {file.name} ({Math.ceil(file.size / 1024)} KB)
              </p>
            )}

            <button
              type="submit"
              className="btn btn--primary"
              disabled={loading || !file}
            >
              {loading ? "Reading your resume…" : "Parse resume"}
            </button>

            <div className="divider">
              <span>or</span>
            </div>

            <button
              type="button"
              className="btn btn--secondary"
              onClick={onLoadDemo}
              disabled={loading}
            >
              Try synthetic demo resume
            </button>
            <p className="hint">
              The demo loads a prebuilt synthetic profile instantly without an
              AI call. No real personal information is included.
            </p>
          </form>
          <p className="hint">
            Your PDF is sent to the backend for AI parsing. Extracted resume
            text is not stored in your browser; only the edited profile and job
            description are kept in this browser tab&apos;s temporary session
            storage.
          </p>
        </div>
      </section>

      <section className="feature-grid">
        <article className="card feature-card">
          <h3>Resume ↔ Job description match</h3>
          <p>
            See which job requirements are evidenced, partially evidenced, or
            not evidenced in your resume, with supporting evidence for each.
          </p>
        </article>
        <article className="card feature-card">
          <h3>Resume improvement</h3>
          <p>
            Get prioritised, section-specific suggestions with concrete
            before-and-after rewrites grounded in your existing profile.
          </p>
        </article>
        <article className="card feature-card">
          <h3>Interview practice</h3>
          <p>
            Practise resume-aware questions by speech or typing, then review
            question-specific feedback in a practice report.
          </p>
        </article>
      </section>

      <p className="disclaimer">
        AI outputs are suggestions and may need human review. This tool does
        not invent experience, and it does not replace professional advice.
      </p>
    </div>
  );
};

export default LandingPage;
