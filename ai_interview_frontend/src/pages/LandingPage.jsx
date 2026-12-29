import { useEffect, useRef, useState } from "react";
import { ArrowRightIcon, FileTextIcon, UploadIcon } from "../components/Icons";
import { parseResumePdf } from "../services/resumeApi";
import { normalizeProfile } from "../utils/profile";
import {
  ImproveMockup,
  InterviewMockup,
  MatchImproveInset,
  MatchMockup,
  PreviewMockup,
  ProfileMockup,
} from "../components/ShowcaseMockups";
import logoMark from "../assets/images/logo-mark.png";
import "../assets/css/vibrantHome.css";

const ALLOWED_FILE_TYPES = ["application/pdf"];
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;

const WORKFLOW_STEPS = [
  {
    num: "01",
    title: "Profile",
    tone: "black",
    description:
      "Parse once, edit cleanly, and keep one structured source of truth.",
  },
  {
    num: "02",
    title: "Match",
    tone: "cobalt",
    description:
      "Compare up to five roles with quoted evidence and 70/30 scoring.",
  },
  {
    num: "03",
    title: "Improve",
    tone: "coral",
    description:
      "Apply side-by-side rewrites grounded in facts already on your resume.",
  },
  {
    num: "04",
    title: "Preview",
    tone: "yellow",
    description:
      "Inspect a crisp black-and-white ATS layout updating as you edit.",
  },
  {
    num: "05",
    title: "Interview",
    tone: "lime",
    description:
      "Practice resume-aware questions by voice or typing with clear feedback.",
  },
];

const EXPLORER_TABS = [
  {
    id: "profile",
    num: "01",
    label: "Profile",
    dot: "#171717",
    headline: "Your career data, structured once.",
    description:
      "Review parsed contact details, skills, experience, projects, education, and certifications with live completeness tracking.",
    render: () => <ProfileMockup />,
  },
  {
    id: "match",
    num: "02",
    label: "Match",
    dot: "#3155F5",
    headline: "Evidence alignment over guesswork.",
    description:
      "Score your profile against target job descriptions with required/preferred breakdowns, quoted proof, and gap tracking.",
    render: () => <MatchMockup />,
  },
  {
    id: "improve",
    num: "03",
    label: "Improve",
    dot: "#FF705D",
    headline: "Before-and-after clarity.",
    description:
      "Prioritized suggestions highlight exact weak spots and offer sharper wording you can apply in a single click.",
    render: () => <ImproveMockup />,
  },
  {
    id: "preview",
    num: "04",
    label: "Preview",
    dot: "#FFD65A",
    headline: "Clean, ATS-ready output.",
    description:
      "Keep a sharp print-friendly document layout inside the workspace while your profile evolves.",
    render: () => <PreviewMockup />,
  },
  {
    id: "interview",
    num: "05",
    label: "Interview",
    dot: "#9ED422",
    headline: "Focused mock practice.",
    description:
      "Switch effortlessly between spoken audio with live transcription, transcript cleanup, and typed answers.",
    render: () => <InterviewMockup />,
  },
];

const ProductFrame = ({ label, children, autoHeight = false }) => (
  <div className="vm-frame">
    <div className="vm-frame__bar">
      <span className="vm-frame__dots" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      <span>{label}</span>
    </div>
    <div
      className={
        autoHeight
          ? "vm-frame__mockup vm-frame__mockup--auto"
          : "vm-frame__mockup"
      }
    >
      {children}
    </div>
  </div>
);

const LandingPage = ({ onProfileParsed, onLoadDemo }) => {
  const [file, setFile] = useState(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("match");
  const inputRef = useRef(null);
  const pageRef = useRef(null);

  useEffect(() => {
    const root = pageRef.current;
    if (!root || typeof window === "undefined") {
      return undefined;
    }
    const items = root.querySelectorAll(".vm-reveal");
    const reduced = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)"
    )?.matches;

    if (reduced || typeof window.IntersectionObserver === "undefined") {
      items.forEach((el) => el.classList.add("is-visible"));
      return undefined;
    }

    const observer = new window.IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );

    items.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const validateAndSetFile = (candidate) => {
    if (!candidate) return;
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

  const handleUploadTrigger = () => {
    inputRef.current?.click();
  };

  const handleParse = async (event) => {
    event?.preventDefault();
    if (!file) {
      handleUploadTrigger();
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

  const selectedExplorer =
    EXPLORER_TABS.find((tab) => tab.id === activeTab) || EXPLORER_TABS[0];

  return (
    <div
      ref={pageRef}
      className="vm-page"
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault();
        validateAndSetFile(event.dataTransfer.files?.[0]);
      }}
    >
      <input
        ref={inputRef}
        id="resume-upload"
        aria-label="Resume PDF"
        className="sr-only"
        type="file"
        accept=".pdf,application/pdf"
        onChange={handleFileChange}
      />

      {/* 1. Hero */}
      <section className="vm-hero">
        <div className="vm-container vm-hero__grid">
          <div className="vm-hero__copy">
            <span className="vm-kicker">
              <span className="vm-kicker__tag">00</span>
              Resume to interview workspace
            </span>

            <h1 className="vm-hero__title">
              Practice the interview. Fix the resume
              <span className="vm-hero__dot">.</span>
            </h1>

            <p className="vm-hero__subtitle">
              AI mock interviews, match scores, and grounded resume rewrites
              from one PDF.
            </p>

            <div className="vm-actions">
              <button
                type="button"
                className="vm-btn vm-btn--cobalt"
                onClick={file ? handleParse : handleUploadTrigger}
                disabled={loading}
              >
                <UploadIcon size={16} />
                {loading
                  ? "Reading your resume…"
                  : file
                    ? "Parse resume"
                    : "Upload and parse your resume"}
              </button>
              <button
                type="button"
                className="vm-btn vm-btn--outline"
                onClick={onLoadDemo}
                disabled={loading}
              >
                Explore with synthetic demo data
                <ArrowRightIcon size={15} />
              </button>
            </div>

            {errorMessage && (
              <p className="vm-upload-error" role="alert">
                {errorMessage}
              </p>
            )}

            {file && (
              <form
                className="vm-upload-tray"
                onSubmit={handleParse}
                noValidate
              >
                <span className="vm-upload-tray__file" aria-live="polite">
                  <FileTextIcon size={15} />
                  Selected: {file.name} ({Math.ceil(file.size / 1024)} KB)
                </span>
                <div className="button-row">
                  <button
                    type="button"
                    className="vm-btn vm-btn--outline vm-btn--sm"
                    onClick={handleUploadTrigger}
                    disabled={loading}
                  >
                    Change
                  </button>
                  <button
                    type="submit"
                    className="vm-btn vm-btn--cobalt vm-btn--sm"
                    disabled={loading}
                  >
                    {loading ? "Parsing…" : "Continue"}
                  </button>
                </div>
              </form>
            )}

            <ul className="vm-hero__specs" aria-label="Workspace highlights">
              <li>
                <span className="vm-spec-dot vm-spec-dot--cobalt" aria-hidden="true" />
                PDF up to 5 MB
              </li>
              <li>
                <span className="vm-spec-dot vm-spec-dot--lime" aria-hidden="true" />
                Voice &amp; text practice
              </li>
              <li>
                <span className="vm-spec-dot vm-spec-dot--coral" aria-hidden="true" />
                Zero invented facts
              </li>
            </ul>
          </div>

          <div className="vm-hero-stage" aria-label="Product preview composition">
            <div className="vm-hero-stage__cobalt-block" aria-hidden="true" />
            <div className="vm-hero-stage__yellow-square" aria-hidden="true" />

            <div className="vm-hero-stage__badge">
              <span>LIVE AI</span>
              <span>·</span>
              <span>VOICE + TEXT</span>
            </div>

            <div className="vm-hero-stage__primary">
              <ProductFrame label="workspace / interview" autoHeight>
                <InterviewMockup />
              </ProductFrame>
            </div>

            <div className="vm-hero-stage__inset">
              <div className="vm-hero-stage__inset-bar">
                <span>match &amp; improve / resume</span>
                <span className="vm-hero-stage__inset-dot" aria-hidden="true" />
              </div>
              <MatchImproveInset />
            </div>
          </div>
        </div>
      </section>

      {/* 2. Five-step workflow */}
      <section id="how-it-works" className="vm-workflow">
        <div className="vm-container vm-reveal">
          <div className="vm-section-head">
            <div>
              <span className="vm-kicker">
                <span className="vm-kicker__tag vm-kicker__tag--black">01</span>
                How it works
              </span>
              <h2>One profile. Five sharp tools.</h2>
            </div>
            <p>
              Upload once and move seamlessly from editing to evidence-backed
              matching, rewriting, ATS preview, and mock interviews.
            </p>
          </div>

          <ol className="vm-workflow-grid">
            {WORKFLOW_STEPS.map((step) => (
              <li
                key={step.num}
                className={`vm-workflow-card vm-workflow-card--${step.tone}`}
              >
                <span className="vm-workflow-card__num">{step.num}</span>
                <h3>{step.title}</h3>
                <p>{step.description}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 3. Product Showcases */}
      <div id="features">
        <section className="vm-showcase-band">
          <div className="vm-container">
            <article className="vm-showcase-row vm-reveal">
              <div className="vm-showcase-row__copy">
                <span className="vm-kicker">
                  <span className="vm-kicker__tag vm-kicker__tag--cobalt">
                    02 · Match
                  </span>
                  Evidence scoring
                </span>
                <h2>Know exactly where you stand.</h2>
                <p>
                  Every job requirement is checked strictly against quotes in
                  your resume — no opaque black-box ratings, no fabricated skill
                  claims.
                </p>
                <div className="vm-metric-strip">
                  <div>
                    <strong>70 / 30</strong>
                    <span>Required vs. preferred</span>
                  </div>
                  <div>
                    <strong>Up to 5</strong>
                    <span>Roles ranked together</span>
                  </div>
                  <div>
                    <strong>Quoted</strong>
                    <span>Resume proof shown</span>
                  </div>
                </div>
              </div>
              <div className="vm-showcase-row__visual">
                <div className="vm-color-panel vm-color-panel--cobalt">
                  <ProductFrame label="workspace / match" autoHeight>
                    <MatchMockup />
                  </ProductFrame>
                </div>
              </div>
            </article>
          </div>
        </section>

        <section className="vm-showcase-band vm-showcase-band--lime">
          <div className="vm-container">
            <article className="vm-showcase-row vm-showcase-row--reverse vm-reveal">
              <div className="vm-showcase-row__copy">
                <span className="vm-kicker">
                  <span className="vm-kicker__tag vm-kicker__tag--black">
                    03 · Improve
                  </span>
                  Grounded editing
                </span>
                <h2>Sharp rewrites, zero fiction.</h2>
                <p>
                  Compare your original phrasing side by side with targeted
                  improvements prioritized by impact. Copy or apply directly to
                  your profile in one click.
                </p>
                <div className="vm-metric-strip">
                  <div>
                    <strong>High → Low</strong>
                    <span>Priority indicators</span>
                  </div>
                  <div>
                    <strong>Diff view</strong>
                    <span>Before &amp; after</span>
                  </div>
                  <div>
                    <strong>1-click</strong>
                    <span>Apply to profile</span>
                  </div>
                </div>
              </div>
              <div className="vm-showcase-row__visual">
                <div className="vm-color-panel vm-color-panel--black">
                  <ProductFrame label="workspace / improve" autoHeight>
                    <ImproveMockup />
                  </ProductFrame>
                </div>
              </div>
            </article>
          </div>
        </section>

        <section className="vm-showcase-band">
          <div className="vm-container">
            <article className="vm-showcase-row vm-reveal">
              <div className="vm-showcase-row__copy">
                <span className="vm-kicker">
                  <span className="vm-kicker__tag vm-kicker__tag--coral">
                    05 · Interview
                  </span>
                  Voice &amp; text
                </span>
                <h2>Practice before the real room.</h2>
                <p>
                  Answer resume-specific questions out loud with live browser
                  transcription and optional transcript cleanup, or type your
                  responses at your own pace.
                </p>
                <div className="vm-metric-strip">
                  <div>
                    <strong>Spoken</strong>
                    <span>Natural interviewer TTS</span>
                  </div>
                  <div>
                    <strong>Live STT</strong>
                    <span>Cleanup &amp; undo ready</span>
                  </div>
                  <div>
                    <strong>Color-coded</strong>
                    <span>Progress &amp; report</span>
                  </div>
                </div>
              </div>
              <div className="vm-showcase-row__visual">
                <div className="vm-color-panel vm-color-panel--coral">
                  <ProductFrame label="workspace / interview" autoHeight>
                    <InterviewMockup />
                  </ProductFrame>
                </div>
              </div>
            </article>
          </div>
        </section>
      </div>

      {/* 4. Interactive Workspace Explorer */}
      <section id="showcase" className="vm-explorer">
        <div className="vm-container vm-reveal">
          <div className="vm-section-head">
            <div>
              <span className="vm-kicker">
                <span className="vm-kicker__tag vm-kicker__tag--yellow">
                  Showcase
                </span>
                Inside the workspace
              </span>
              <h2>Inspect every screen.</h2>
            </div>
          </div>

          <div
            className="vm-explorer-tabs"
            role="tablist"
            aria-label="Workspace screens"
          >
            {EXPLORER_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                className={`vm-explorer-tab ${
                  activeTab === tab.id ? "is-active" : ""
                }`}
                onClick={() => setActiveTab(tab.id)}
              >
                <span
                  className="vm-explorer-dot"
                  style={{ background: tab.dot }}
                  aria-hidden="true"
                />
                <span>{tab.label}</span>
              </button>
            ))}
          </div>

          <div
            key={selectedExplorer.id}
            className="vm-explorer-panel vm-tab-stage"
          >
            <div className="vm-explorer-copy">
              <span className="vm-kicker">
                {selectedExplorer.num} · {selectedExplorer.label}
              </span>
              <h3>{selectedExplorer.headline}</h3>
              <p>{selectedExplorer.description}</p>
            </div>
            <ProductFrame
              label={`workspace / ${selectedExplorer.id}`}
              autoHeight
            >
              {selectedExplorer.render()}
            </ProductFrame>
          </div>
        </div>
      </section>

      {/* 5. Final CTA */}
      <section id="get-started" className="vm-final-cta">
        <div className="vm-container vm-final-cta__inner vm-reveal">
          <div className="vm-accent-bar" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
          </div>
          <h2>Start with your resume.</h2>
          <p>
            Upload a PDF to parse your profile instantly, or open the workspace
            right now with synthetic sample data. No account required.
          </p>
          <div className="vm-actions">
            <button
              type="button"
              className="vm-btn vm-btn--lime"
              onClick={handleUploadTrigger}
              disabled={loading}
            >
              <UploadIcon size={16} />
              Upload and parse your resume
            </button>
            <button
              type="button"
              className="vm-btn vm-btn--ghost-light"
              onClick={onLoadDemo}
              disabled={loading}
            >
              Explore with synthetic demo data
              <ArrowRightIcon size={15} />
            </button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="vm-footer">
        <div className="vm-footer__inner">
          <span className="vm-footer__brand">
            <img
              src={logoMark}
              alt=""
              width={24}
              height={24}
              className="vm-footer__mark"
            />
            AI Interview Platform
          </span>
          <div className="vm-footer__links">
            <a href="#features">Features</a>
            <a href="#how-it-works">How it works</a>
            <a href="#showcase">Showcase</a>
            <a href="#get-started">Get started</a>
          </div>
          <span>Session stays in this tab · AI output requires review</span>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
