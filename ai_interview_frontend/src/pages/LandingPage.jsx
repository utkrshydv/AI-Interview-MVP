import { useRef, useState } from "react";
import { parseResumePdf } from "../services/resumeApi";
import { normalizeProfile } from "../utils/profile";

const ALLOWED_FILE_TYPES = ["application/pdf"];
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;

const FEATURE_PAIRS = [
  {
    icon: "M12 3v3m0 12v3M3 12h3m12 0h3M12 7a5 5 0 1 0 0 10a5 5 0 0 0 0-10Z",
    title: "Evidence-based matching",
    caption: "Know what your resume proves.",
  },
  {
    icon: "m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z",
    title: "Grounded rewrites",
    caption: "Sharper wording, no invented facts.",
  },
  {
    icon: "M7 3h7l4 4v14H7V3Zm7 0v4h4M10 12h5M10 16h5",
    title: "One-click apply",
    caption: "Update your shared profile instantly.",
  },
  {
    icon: "M4 19V5m0 14h16M8 15v-4m4 4V8m4 7v-2",
    title: "ATS-friendly preview",
    caption: "See the clean, structured layout.",
  },
  {
    icon: "M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3Zm-6 8a6 6 0 0 0 12 0M12 17v4M9 21h6",
    title: "Voice or typed practice",
    caption: "Answer the way you feel comfortable.",
  },
  {
    icon: "M4 6h16M4 12h10M4 18h13M18 15l2 2-2 2",
    title: "Structured feedback",
    caption: "Review strengths and next steps.",
  },
];

const FeatureIcon = ({ path }) => (
  <svg
    className="feature-pair__icon"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.6"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d={path} />
  </svg>
);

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
    <div className="landing-page">
      <section className="hero">
        <span className="hero__word" aria-hidden="true">
          PREPARE
        </span>

        <div className="hero__inner">
          <div className="hero__content">
            <p className="eyebrow eyebrow--light">
              Resume matching · Resume improvement · Interview practice
            </p>
            <h1>Prepare for your next role with one shared resume profile</h1>
            <p className="hero__copy">
              Upload a resume or try the synthetic demo, review and edit the
              parsed profile, then compare it with a job description, get
              concrete rewrites, and practise an interview — without uploading
              again.
            </p>
            <div className="hero__chips" aria-label="Platform highlights">
              <span className="hero-chip">Evidence-based matching</span>
              <span className="hero-chip">Grounded rewrites</span>
              <span className="hero-chip">No sign-up</span>
            </div>
          </div>

          <div className="hero__side">
            <div className="hero-stats" aria-label="Platform at a glance">
              <div className="glass-stat">
                <span className="glass-stat__value">04</span>
                <span className="glass-stat__label">Connected tools</span>
              </div>
              <div className="glass-stat">
                <span className="glass-stat__value">01</span>
                <span className="glass-stat__label">Shared profile</span>
              </div>
              <div className="glass-stat">
                <span className="glass-stat__value">00</span>
                <span className="glass-stat__label">Repeat uploads</span>
              </div>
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
                  The demo loads a prebuilt synthetic profile instantly without
                  an AI call. No real personal information is included.
                </p>
              </form>
              <p className="hint">
                Your PDF is sent to the backend for AI parsing. Extracted resume
                text is not stored in your browser; only the edited profile and
                job description are kept in this browser tab&apos;s temporary
                session storage.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="landing-section feature-grid">
        <div className="feature-intro">
          <p className="eyebrow">One profile · every step</p>
          <h2>From raw resume to interview-ready clarity.</h2>
          <p className="feature-intro__copy">
            Every tool reads from the same reviewed profile, so your evidence,
            rewrites, preview, and practice stay consistent from start to
            finish.
          </p>

          <div className="feature-pairs">
            {FEATURE_PAIRS.map((feature) => (
              <div className="feature-pair" key={feature.title}>
                <span className="feature-pair__badge">
                  <FeatureIcon path={feature.icon} />
                </span>
                <div>
                  <strong>{feature.title}</strong>
                  <span>{feature.caption}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="feature-showcase">
          <div className="feature-showcase__visual" aria-hidden="true">
            <span className="showcase-orbit showcase-orbit--one" />
            <span className="showcase-orbit showcase-orbit--two" />
            <span className="showcase-orbit showcase-orbit--three" />
          </div>

          <div className="analysis-card">
            <div className="analysis-card__top">
              <span>System analysis</span>
              <span className="status-pill">
                <span className="status-dot" />
                Profile synced
              </span>
            </div>
            <div className="analysis-row">
              <div className="analysis-row__label">
                <span>Match alignment</span>
                <strong>82%</strong>
              </div>
              <div className="analysis-bar">
                <span style={{ width: "82%" }} />
              </div>
            </div>
            <div className="analysis-row">
              <div className="analysis-row__label">
                <span>Resume clarity</span>
                <strong>74%</strong>
              </div>
              <div className="analysis-bar">
                <span style={{ width: "74%" }} />
              </div>
            </div>
            <div className="analysis-row">
              <div className="analysis-row__label">
                <span>Interview readiness</span>
                <strong>68%</strong>
              </div>
              <div className="analysis-bar">
                <span style={{ width: "68%" }} />
              </div>
            </div>
          </div>

          <div className="feature-showcase__caption">
            <span>Live workspace preview</span>
            <strong>Everything updates from one source of truth.</strong>
          </div>
        </div>
      </section>

      <section className="landing-dark">
        <div className="landing-dark__grid" aria-hidden="true" />
        <div className="landing-dark__inner">
          <div className="landing-dark__content">
            <p className="eyebrow eyebrow--light">Built for focus</p>
            <h2>Three moves. One continuous workflow.</h2>
            <p className="landing-dark__copy">
              Stop re-uploading the same resume for every tool. Build one clean
              profile, then move from match analysis to practice without losing
              context.
            </p>

            <div className="steps">
              <article className="step-card">
                <span className="step-card__number">01</span>
                <div>
                  <h3>Upload or load a demo profile</h3>
                  <p>
                    Parse a PDF once, then correct any extraction details in a
                    structured editor.
                  </p>
                </div>
              </article>
              <article className="step-card">
                <span className="step-card__number">02</span>
                <div>
                  <h3>Compare, rewrite, and preview</h3>
                  <p>
                    Inspect requirement evidence, apply grounded rewrites, and
                    check the clean ATS-friendly layout.
                  </p>
                </div>
              </article>
              <article className="step-card">
                <span className="step-card__number">03</span>
                <div>
                  <h3>Practise and review feedback</h3>
                  <p>
                    Answer resume-aware questions by voice or text, then read a
                    structured practice report.
                  </p>
                </div>
              </article>
            </div>
          </div>

          <div className="mockup-wrap" aria-hidden="true">
            <div className="mockup-window">
              <div className="mockup-window__bar">
                <span className="mockup-dots">
                  <span />
                  <span />
                  <span />
                </span>
                <span>interview-session.ts</span>
              </div>
              <div className="mockup-code">
                <p>
                  <span className="code-dim">const</span> profile ={" "}
                  <span className="code-emerald">await</span> parse
                  <span className="code-punctuation">(</span>resume
                  <span className="code-punctuation">);</span>
                </p>
                <p>
                  <span className="code-dim">const</span> match ={" "}
                  <span className="code-emerald">await</span> compare
                  <span className="code-punctuation">(</span>profile, jd
                  <span className="code-punctuation">);</span>
                </p>
                <p>
                  <span className="code-dim">const</span> questions ={" "}
                  <span className="code-emerald">generate</span>
                  <span className="code-punctuation">(</span>profile, match
                  <span className="code-punctuation">);</span>
                </p>
                <p>
                  <span className="code-dim">await</span>{" "}
                  <span className="code-emerald">practise</span>
                  <span className="code-punctuation">(</span>questions
                  <span className="code-punctuation">);</span>
                </p>
              </div>
              <div className="mockup-glass-row">
                <div className="mockup-glass">
                  <span>Match score</span>
                  <strong>82 / 100</strong>
                </div>
                <div className="mockup-glass">
                  <span>Next question</span>
                  <strong>04 / 06</strong>
                </div>
              </div>
              <span className="status-tag">
                <span className="status-dot" />
                Session live
              </span>
            </div>
          </div>
        </div>
      </section>

      <section className="landing-bento">
        <div className="bento-heading">
          <div>
            <p className="eyebrow">Inside the workspace</p>
            <h2>Four tools. One shared source of truth.</h2>
          </div>
          <p className="hint">
            Start with the profile, then move through matching, improvement,
            preview, and interview practice in any order.
          </p>
        </div>

        <div className="bento-grid">
          <article className="bento-card">
            <div className="bento-card__visual bento-card__visual--match">
              <span>01 / Match</span>
            </div>
            <div className="bento-card__body">
              <h3>Resume ↔ JD match</h3>
              <p>
                See which job requirements are evidenced, partially evidenced,
                or not evidenced in your resume, with supporting evidence.
              </p>
              <ul className="bento-features">
                <li>Evidence quotes for every requirement</li>
                <li>Single role or up to five side-by-side</li>
              </ul>
              <span className="bento-card__cta">
                Included in workspace <span aria-hidden="true">→</span>
              </span>
            </div>
          </article>

          <article className="bento-card">
            <div className="bento-card__visual bento-card__visual--improve">
              <span>02 / Improve</span>
            </div>
            <div className="bento-card__body">
              <h3>Grounded resume improvement</h3>
              <p>
                Get prioritised, section-specific suggestions with concrete
                before-and-after rewrites grounded in your existing profile.
              </p>
              <ul className="bento-features">
                <li>Facts stay anchored to your profile</li>
                <li>Apply rewrites or copy them manually</li>
              </ul>
              <span className="bento-card__cta">
                Included in workspace <span aria-hidden="true">→</span>
              </span>
            </div>
          </article>

          <article className="bento-card">
            <div className="bento-card__visual bento-card__visual--interview">
              <span>03 / Interview</span>
            </div>
            <div className="bento-card__body">
              <h3>Interview practice</h3>
              <p>
                Practise resume-aware questions by speech or typing, then
                review question-specific feedback in a practice report.
              </p>
              <ul className="bento-features">
                <li>Questions tailored to your profile</li>
                <li>Editable transcripts and clear feedback</li>
              </ul>
              <span className="bento-card__cta">
                Included in workspace <span aria-hidden="true">→</span>
              </span>
            </div>
          </article>
        </div>
      </section>

      <p className="disclaimer landing-disclaimer">
        AI outputs are suggestions and may need human review. This tool does
        not invent experience, and it does not replace professional advice.
      </p>
    </div>
  );
};

export default LandingPage;
