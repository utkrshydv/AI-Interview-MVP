import { useRef, useState } from "react";
import {
  ArrowRightIcon,
  CheckIcon,
  EyeIcon,
  FileTextIcon,
  MicIcon,
  SparklesIcon,
  TargetIcon,
  UploadIcon,
} from "../components/Icons";
import { parseResumePdf } from "../services/resumeApi";
import { normalizeProfile } from "../utils/profile";

const ALLOWED_FILE_TYPES = ["application/pdf"];
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;

const WORKFLOW_STEPS = [
  "Profile",
  "Match",
  "Improve",
  "Preview",
  "Interview",
];

const TOOLS = [
  {
    number: "01",
    title: "Match",
    description:
      "Compare your resume against job descriptions and see how your experience supports each requirement.",
    icon: TargetIcon,
  },
  {
    number: "02",
    title: "Improve",
    description:
      "Get prioritized, factual suggestions to strengthen your resume without invented details.",
    icon: SparklesIcon,
  },
  {
    number: "03",
    title: "Preview",
    description:
      "Review your resume in a clean, ATS-friendly document layout built live from your profile.",
    icon: EyeIcon,
  },
  {
    number: "04",
    title: "Interview",
    description:
      "Practice technical interviews with voice or typed responses and structured feedback.",
    icon: MicIcon,
  },
];

const LandingPage = ({ onProfileParsed, onLoadDemo }) => {
  const [file, setFile] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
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

  const handleDragOver = (event) => {
    event.preventDefault();
    if (!isDragging) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = (event) => {
    if (!event.currentTarget.contains(event.relatedTarget)) {
      setIsDragging(false);
    }
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setIsDragging(false);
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
    <div className="landing-page">
      <section className="landing-workspace">
        <div className="landing-hero__intro">
          <p className="eyebrow">Resume workspace</p>
          <h1>Prepare for your next role.</h1>
          <p className="landing-hero__lede">
            A single workspace to review your resume, understand job
            requirements, improve your profile, and practice interviews.
          </p>

          <ol className="workflow-strip" aria-label="Workflow steps">
            {WORKFLOW_STEPS.map((step, index) => (
              <li
                key={step}
                style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
              >
                <span
                  className={`workflow-strip__step ${
                    index === 0 ? "is-lead" : ""
                  }`}
                >
                  {step}
                </span>
                {index < WORKFLOW_STEPS.length - 1 && (
                  <span className="workflow-strip__arrow" aria-hidden="true">
                    →
                  </span>
                )}
              </li>
            ))}
          </ol>

          <ul className="landing-highlights">
            <li>
              <CheckIcon size={14} />
              No account needed
            </li>
            <li>
              <CheckIcon size={14} />
              Voice or typed interviews
            </li>
            <li>
              <CheckIcon size={14} />
              Grounded AI — zero invented facts
            </li>
          </ul>
        </div>

        <div className="start-panel">
          <div className="start-panel__head">
            <span className="start-panel__label">Start with your resume</span>
            <span className="start-panel__meta">PDF · max 5 MB</span>
          </div>

          <form onSubmit={handleParse} noValidate>
            {errorMessage && (
              <p className="alert alert--error" role="alert">
                {errorMessage}
              </p>
            )}

            <div
              className={`dropzone ${isDragging ? "is-dragging" : ""}`}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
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
              <span className="dropzone__icon">
                <UploadIcon size={18} />
              </span>
              <strong>Choose a PDF resume</strong>
              <span>Drag and drop, or click to browse</span>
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
                <FileTextIcon size={15} />
                Selected: {file.name} ({Math.ceil(file.size / 1024)} KB)
              </p>
            )}

            <button
              type="submit"
              className="btn btn--primary btn--block"
              disabled={loading || !file}
            >
              {loading ? "Reading your resume…" : "Parse resume"}
              {!loading && <ArrowRightIcon size={15} />}
            </button>

            <div className="divider">
              <span>or</span>
            </div>

            <button
              type="button"
              className="btn btn--secondary btn--block"
              onClick={onLoadDemo}
              disabled={loading}
            >
              Try synthetic demo resume
            </button>
          </form>

          <p className="start-panel__note">
            The demo loads a sample profile with no AI call. Parsed text is sent
            to the backend; your profile stays in this tab.
          </p>
        </div>
      </section>

      <section className="landing-section">
        <div className="section-intro">
          <p className="eyebrow">Workspace</p>
          <h2>One profile. Four tools.</h2>
          <p>
            Review your details once, then move across matching, rewriting,
            preview, and interview practice without uploading again.
          </p>
        </div>

        <ol className="tool-index">
          {TOOLS.map(({ number, title, description, icon: ToolIcon }) => (
            <li key={number}>
              <div className="tool-index__top">
                <span className="tool-index__num">{number}</span>
                <ToolIcon size={16} className="tool-index__icon" />
              </div>
              <h3>{title}</h3>
              <p>{description}</p>
            </li>
          ))}
        </ol>
      </section>

      <p className="disclaimer landing-disclaimer" aria-hidden="true" style={{ display: "none" }} />
    </div>
  );
};

export default LandingPage;
