import "../assets/css/showcaseMockups.css";

const RING_RADIUS = 38;
const RING_CIRC = 2 * Math.PI * RING_RADIUS;
const RING_OFFSET = RING_CIRC - 0.9 * RING_CIRC;

export const MatchMockup = () => (
  <div className="sm-canvas" aria-hidden="true">
    <div className="sm-row-between">
      <div>
        <div className="sm-title">Backend &amp; Applied AI Engineer Intern</div>
        <div className="sm-sub">
          Strong alignment · 11 matched · 0 partial · 1 not evidenced
        </div>
      </div>
      <div style={{ display: "flex", gap: 6 }}>
        <span className="sm-btn sm-btn--outline">Copy summary</span>
        <span className="sm-btn sm-btn--cobalt">Improve resume</span>
      </div>
    </div>

    <div className="sm-match-grid">
      <div className="sm-card">
        <div className="sm-score-row">
          <div className="sm-donut">
            <svg width="92" height="92" viewBox="0 0 92 92">
              <circle
                cx="46"
                cy="46"
                r={RING_RADIUS}
                fill="none"
                stroke="#ecece8"
                strokeWidth="8"
              />
              <circle
                cx="46"
                cy="46"
                r={RING_RADIUS}
                fill="none"
                stroke="#3155f5"
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={RING_CIRC}
                strokeDashoffset={RING_OFFSET}
              />
            </svg>
            <div className="sm-donut__center">
              <span className="sm-donut__num">90</span>
              <span className="sm-donut__den">/100</span>
            </div>
          </div>

          <div className="sm-bars">
            {[
              { label: "Required", pct: "100%", color: "#3155f5" },
              { label: "Preferred", pct: "67%", color: "#3155f5" },
              { label: "Evidenced", pct: "92%", color: "#6da300" },
              { label: "Partial", pct: "0%", color: "#ffd65a" },
            ].map((bar) => (
              <div className="sm-bar-row" key={bar.label}>
                <span className="sm-bar-label">{bar.label}</span>
                <div className="sm-bar-track">
                  <div
                    className="sm-bar-fill"
                    style={{ width: bar.pct, background: bar.color }}
                  />
                </div>
                <span className="sm-bar-val">{bar.pct}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="sm-sub" style={{ borderTop: "1px solid #f0f0ed", paddingTop: 8 }}>
          Weighted 70% required / 30% preferred · evidence alignment, not an ATS score.
        </div>
      </div>

      <div className="sm-card sm-card--subtle">
        <span className="sm-eyebrow sm-eyebrow--cobalt">Evidence viewer</span>
        <p className="sm-quote">
          “Built and maintained async FastAPI endpoints backed by MongoDB and Pydantic v2.”{" "}
          <span className="sm-tag sm-tag--cobalt">required</span>
        </p>
        <p className="sm-quote">
          “Added automated pytest and pytest-asyncio regression tests for core workflows.”{" "}
          <span className="sm-tag sm-tag--cobalt">required</span>
        </p>
      </div>
    </div>

    <div className="sm-req-list">
      <div className="sm-req-item">
        <span>Strong proficiency in Python, SQL, and REST API development</span>
        <span className="sm-tag sm-tag--lime">Evidenced in resume</span>
      </div>
      <div className="sm-req-item">
        <span>Experience with CI/CD pipelines and cloud deployment</span>
        <span className="sm-tag sm-tag--coral">Not evidenced</span>
      </div>
    </div>
  </div>
);

export const ImproveMockup = ({ variant = "full" }) => {
  const isCompact = variant === "hero";
  return (
    <div
      className={`sm-canvas ${isCompact ? "sm-canvas--tight" : ""}`}
      aria-hidden="true"
    >
      {!isCompact && (
        <div className="sm-row-between">
          <span className="sm-eyebrow sm-eyebrow--coral">Grounded suggestions</span>
          <div className="sm-improve-stats" style={{ maxWidth: 290, width: "100%" }}>
            <div className="sm-mini-stat">
              <strong>4</strong>
              <span>Total</span>
            </div>
            <div className="sm-mini-stat">
              <strong>1</strong>
              <span>High</span>
            </div>
            <div className="sm-mini-stat">
              <strong>3</strong>
              <span>Medium</span>
            </div>
          </div>
        </div>
      )}

      <div className="sm-diff-card">
        <div className="sm-row-between">
          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
            <span className="sm-tag sm-tag--cobalt">Projects</span>
            <span className="sm-tag sm-tag--coral">high priority</span>
          </div>
          {isCompact && (
            <span className="sm-eyebrow sm-eyebrow--coral">1-click apply</span>
          )}
        </div>
        <p className="sm-diff-issue">
          Tighten backend project phrasing to emphasize async architecture and automated testing.
        </p>
        <div className="sm-diff-grid">
          <div className="sm-diff-box sm-diff-box--before">
            <span className="sm-diff-label">Before</span>
            <span>
              Built an async FastAPI backend for product catalog, carts, and orders. Wrote 296 unit tests with pytest and containerised with Docker.
            </span>
          </div>
          <div className="sm-diff-box sm-diff-box--after">
            <span className="sm-diff-label">Suggested rewrite</span>
            <span>
              Architected an async FastAPI REST API across route, service, and repository layers with MongoDB &amp; Pydantic v2, backed by 296 pytest-asyncio tests and Docker Compose.
            </span>
            <div className="sm-diff-actions">
              <span className="sm-btn sm-btn--outline" style={{ padding: "4px 8px", fontSize: "0.6875rem" }}>
                Copy
              </span>
              <span className="sm-btn sm-btn--cobalt" style={{ padding: "4px 9px", fontSize: "0.6875rem" }}>
                Apply to profile
              </span>
            </div>
          </div>
        </div>
      </div>

      {!isCompact && (
        <div className="sm-diff-card sm-diff-card--medium">
          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
            <span className="sm-tag sm-tag--cobalt">Summary</span>
            <span className="sm-tag sm-tag--yellow">medium priority</span>
          </div>
          <p className="sm-diff-issue">
            Lead with target backend and ML pipeline experience already verified in your profile.
          </p>
          <div className="sm-diff-grid">
            <div className="sm-diff-box sm-diff-box--before">
              <span className="sm-diff-label">Before</span>
              <span>
                CS undergraduate focused on Python and React apps with interest in APIs and ML.
              </span>
            </div>
            <div className="sm-diff-box sm-diff-box--after">
              <span className="sm-diff-label">Suggested rewrite</span>
              <span>
                CS undergraduate (9.33 CGPA) building async FastAPI services, layered backends, and recommendation pipelines tested with pytest.
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const InterviewMockup = () => (
  <div className="sm-canvas" aria-hidden="true">
    <div className="sm-row-between">
      <div>
        <div className="sm-eyebrow sm-eyebrow--lime">05 / Live practice</div>
        <div className="sm-title">Backend &amp; Applied AI Interview</div>
      </div>
      <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
        <span className="sm-tag sm-tag--black">Voice + Text</span>
        <span className="sm-tag sm-tag--lime">Listening</span>
      </div>
    </div>

    <div className="sm-interview-grid">
      <div className="sm-int-sidebar">
        <span className="sm-eyebrow">Progress · 5 Qs</span>
        <div className="sm-q-pill sm-q-pill--done">
          <span>Q01 · Intro</span>
          <span>Answered</span>
        </div>
        <div className="sm-q-pill sm-q-pill--active">
          <span>Q02 · APIs</span>
          <span>Current</span>
        </div>
        <div className="sm-q-pill sm-q-pill--skip">
          <span>Q03 · SQL</span>
          <span>Skipped</span>
        </div>
        <div className="sm-q-pill">
          <span>Q04 · Testing</span>
          <span>Pending</span>
        </div>
        <div className="sm-q-pill">
          <span>Q05 · ML</span>
          <span>Pending</span>
        </div>
      </div>

      <div className="sm-int-stage">
        <div className="sm-q-card">
          <div className="sm-orb">
            <div className="sm-eq">
              <i />
              <i />
              <i />
              <i />
              <i />
            </div>
          </div>
          <div>
            <span className="sm-eyebrow sm-eyebrow--cobalt">Question 02</span>
            <p className="sm-q-text">
              How did you separate HTTP routes, business logic, and repository queries in your FastAPI backend?
            </p>
          </div>
        </div>

        <div className="sm-transcript-box">
          <div className="sm-row-between">
            <span className="sm-eyebrow sm-eyebrow--lime">Live browser transcript</span>
            <span className="sm-tag sm-tag--muted">Clean up transcript</span>
          </div>
          <p className="sm-live-line">
            “In the e-commerce service, route handlers only validate Pydantic v2 payloads and call service functions, while the repository layer isolates MongoDB queries so each layer can be unit tested with pytest-asyncio…”
            <span className="sm-cursor" />
          </p>
          <div className="sm-row-between" style={{ marginTop: "auto" }}>
            <span className="sm-btn sm-btn--outline">Replay question</span>
            <div style={{ display: "flex", gap: 6 }}>
              <span className="sm-btn sm-btn--outline">Skip</span>
              <span className="sm-btn sm-btn--cobalt">Submit answer</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
);

export const ProfileMockup = () => (
  <div className="sm-canvas" aria-hidden="true">
    <div className="sm-row-between">
      <div>
        <div className="sm-eyebrow">01 / Profile</div>
        <div className="sm-title">Review your profile</div>
      </div>
      <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
        <span className="sm-tag sm-tag--yellow">Demo data</span>
        <span className="sm-btn sm-btn--cobalt">Continue to Match →</span>
      </div>
    </div>

    <div className="sm-profile-grid">
      <div className="sm-p-nav">
        <div className="sm-p-nav-item sm-p-nav-item--active">
          <span>Contact details</span>
          <span className="sm-p-check">✓</span>
        </div>
        <div className="sm-p-nav-item">
          <span>Summary</span>
          <span className="sm-p-check">✓</span>
        </div>
        <div className="sm-p-nav-item">
          <span>Skills (29)</span>
          <span className="sm-p-check">✓</span>
        </div>
        <div className="sm-p-nav-item">
          <span>Experience (2)</span>
          <span className="sm-p-check">✓</span>
        </div>
        <div className="sm-p-nav-item">
          <span>Projects (3)</span>
          <span className="sm-p-check">✓</span>
        </div>
        <div className="sm-p-progress">
          <div className="sm-row-between" style={{ fontSize: "0.6875rem", fontWeight: 700 }}>
            <span>Completeness</span>
            <span style={{ fontVariantNumeric: "tabular-nums" }}>100%</span>
          </div>
          <div className="sm-p-progress-bar" />
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <div className="sm-card" style={{ gap: 10 }}>
          <span className="sm-eyebrow">Contact details</span>
          <div className="sm-field-grid">
            <div className="sm-field-box">
              <span className="sm-field-label">Full name</span>
              <span className="sm-field-val">Utkarsh Yadav</span>
            </div>
            <div className="sm-field-box">
              <span className="sm-field-label">Email</span>
              <span className="sm-field-val">utkrshydv.jobs@gmail.com</span>
            </div>
          </div>
        </div>

        <div className="sm-card" style={{ gap: 10 }}>
          <div className="sm-row-between">
            <span className="sm-eyebrow">Parsed skills</span>
            <span className="sm-tag sm-tag--lime">29 detected</span>
          </div>
          <div className="sm-chips">
            {[
              "Python",
              "FastAPI",
              "Pydantic",
              "SQL",
              "MongoDB",
              "pytest-asyncio",
              "Docker",
              "React.js",
              "scikit-learn",
              "PyTorch",
              "Hugging Face",
            ].map((skill) => (
              <span className="sm-chip" key={skill}>
                {skill}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  </div>
);

export const MatchImproveInset = () => (
  <div className="sm-canvas sm-canvas--tight" aria-hidden="true">
    <div className="sm-inset-split">
      <div className="sm-inset-score">
        <div className="sm-donut sm-donut--sm">
          <svg width="68" height="68" viewBox="0 0 92 92">
            <circle
              cx="46"
              cy="46"
              r={RING_RADIUS}
              fill="none"
              stroke="#ecece8"
              strokeWidth="9"
            />
            <circle
              cx="46"
              cy="46"
              r={RING_RADIUS}
              fill="none"
              stroke="#3155f5"
              strokeWidth="9"
              strokeLinecap="round"
              strokeDasharray={RING_CIRC}
              strokeDashoffset={RING_OFFSET}
            />
          </svg>
          <div className="sm-donut__center">
            <span className="sm-donut__num" style={{ fontSize: "1.125rem" }}>90</span>
            <span className="sm-donut__den">/100</span>
          </div>
        </div>
        <span className="sm-tag sm-tag--lime">Strong fit</span>
      </div>

      <div className="sm-inset-diff">
        <div className="sm-row-between">
          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
            <span className="sm-tag sm-tag--cobalt">Match &amp; Improve</span>
            <span className="sm-tag sm-tag--coral">high priority</span>
          </div>
          <span className="sm-eyebrow sm-eyebrow--coral">1-click apply</span>
        </div>
        <div className="sm-diff-grid">
          <div className="sm-diff-box sm-diff-box--before">
            <span className="sm-diff-label">Before</span>
            <span>
              Built a FastAPI backend with MongoDB and wrote tests using pytest.
            </span>
          </div>
          <div className="sm-diff-box sm-diff-box--after">
            <span className="sm-diff-label">Suggested rewrite</span>
            <span>
              Architected a layered async FastAPI API with MongoDB &amp; 296 pytest-asyncio tests.
            </span>
          </div>
        </div>
      </div>
    </div>
  </div>
);

export const PreviewMockup = () => (
  <div className="sm-canvas sm-canvas--graph" aria-hidden="true">
    <div className="sm-ats-sheet">
      <div className="sm-ats-head">
        <strong>Utkarsh Yadav</strong>
        <span>utkrshydv.jobs@gmail.com · +91 1234567890 · github.com/utkrshydv</span>
      </div>

      <div className="sm-ats-sec">
        <h4>Summary</h4>
        <p>
          Computer Science undergraduate (CGPA: 9.33) building async FastAPI services, layered backend APIs, and recommendation pipelines with strong automated test coverage.
        </p>
      </div>

      <div className="sm-ats-sec">
        <h4>Skills</h4>
        <p>
          Python, SQL, FastAPI, Pydantic, MongoDB, MySQL, pytest, pytest-asyncio, Docker, React.js, scikit-learn, PyTorch, Hugging Face
        </p>
      </div>

      <div className="sm-ats-sec">
        <h4>Experience</h4>
        <div className="sm-ats-role">
          <span>Backend Engineering Intern</span>
          <span>May 2025 – Jul 2025</span>
        </div>
        <div className="sm-ats-org">Example Tech Labs</div>
        <ul>
          <li>Built async FastAPI endpoints backed by MongoDB and Pydantic v2 validation.</li>
          <li>Added automated pytest-asyncio regression suites and Docker Compose setups.</li>
        </ul>
      </div>

      <div className="sm-ats-sec">
        <h4>Projects</h4>
        <div className="sm-ats-role">
          <span>Fashion Commerce Backend</span>
          <span>Python, FastAPI, Docker</span>
        </div>
        <ul>
          <li>Separated routes, services, and repositories; achieved 89% coverage across 296 tests.</li>
        </ul>
      </div>
    </div>
  </div>
);
