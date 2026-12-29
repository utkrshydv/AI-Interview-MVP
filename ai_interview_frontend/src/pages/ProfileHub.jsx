import { useMemo, useState } from "react";
import {
  ArrowRightIcon,
  AwardIcon,
  BriefcaseIcon,
  CheckCircleIcon,
  EyeIcon,
  FileTextIcon,
  FolderCodeIcon,
  GraduationCapIcon,
  InfoIcon,
  LayersIcon,
  MicIcon,
  SparklesIcon,
  TargetIcon,
  UserIcon,
} from "../components/Icons";
import ProfileReview from "../components/ProfileReview";

const SECTION_META = [
  { id: "contact", label: "Contact details", icon: UserIcon },
  { id: "summary", label: "Summary", icon: FileTextIcon },
  { id: "skills", label: "Skills", icon: LayersIcon },
  { id: "experience", label: "Experience", icon: BriefcaseIcon },
  { id: "education", label: "Education", icon: GraduationCapIcon },
  { id: "projects", label: "Projects", icon: FolderCodeIcon },
  { id: "certifications", label: "Certifications", icon: AwardIcon },
];

const getSectionCompletion = (profile) => ({
  contact: Boolean(
    profile.name?.trim() ||
      profile.email?.trim() ||
      profile.phone?.trim() ||
      profile.links?.length
  ),
  summary: Boolean(profile.summary?.trim()),
  skills: Boolean(profile.skills?.length),
  experience: Boolean(profile.experience?.length),
  education: Boolean(profile.education?.length),
  projects: Boolean(profile.projects?.length),
  certifications: Boolean(profile.certifications?.length),
});

const ProfileHub = ({ profile, onChange, isDemo, onNavigate }) => {
  const [activeSection, setActiveSection] = useState("contact");

  const completion = useMemo(
    () => (profile ? getSectionCompletion(profile) : {}),
    [profile]
  );

  if (!profile) {
    return (
      <div className="page">
        <div className="empty-state">
          <span className="empty-state__icon">
            <UserIcon size={18} />
          </span>
          <h1>Profile hub</h1>
          <p className="hint">
            No profile loaded. Start by uploading a resume or loading the demo.
          </p>
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => onNavigate("landing")}
          >
            Go to start page
          </button>
        </div>
      </div>
    );
  }

  const completedCount = SECTION_META.filter((s) => completion[s.id]).length;
  const totalSections = SECTION_META.length;
  const completionPct = Math.round((completedCount / totalSections) * 100);

  const handleJump = (sectionId) => {
    setActiveSection(sectionId);
    const el = document.getElementById(`profile-section-${sectionId}`);
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <p className="eyebrow">01 / Profile</p>
          <h1>Review your profile</h1>
          <p className="hint">
            Verify and edit the details parsed from your resume. Every tool uses
            this profile.
          </p>
        </div>
        <div className="page-header__actions">
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => onNavigate("match")}
          >
            Continue to Match
            <ArrowRightIcon size={15} />
          </button>
        </div>
      </header>

      {isDemo && (
        <div className="callout callout--demo" role="note">
          <InfoIcon size={16} />
          <div>
            <strong>Synthetic demo data</strong>
            <p>
              Preloaded sample profile for testing. Every field is editable.
            </p>
          </div>
        </div>
      )}

      <div className="workspace-split">
        <aside className="section-sidebar" aria-label="Profile sections">
          <p className="section-sidebar__label">Sections</p>
          <nav className="section-nav">
            {SECTION_META.map(({ id, label, icon: SectionIcon }) => {
              const done = completion[id];
              return (
                <button
                  key={id}
                  type="button"
                  className={activeSection === id ? "is-active" : ""}
                  onClick={() => handleJump(id)}
                >
                  <span className="section-nav__left">
                    <SectionIcon size={15} />
                    <span>{label}</span>
                  </span>
                  {done ? (
                    <CheckCircleIcon
                      size={14}
                      style={{ color: "var(--success-ink)" }}
                    />
                  ) : (
                    <span className="section-status-dot" aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="completion-box">
            <div className="completion-box__head">
              <strong>Profile completeness</strong>
              <span>{completionPct}%</span>
            </div>
            <div
              className="progress-bar"
              role="progressbar"
              aria-valuenow={completionPct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Profile completeness"
            >
              <div
                className="progress-bar__fill"
                style={{ width: `${completionPct}%` }}
              />
            </div>
            <p className="completion-box__meta">
              {completedCount} of {totalSections} sections filled
            </p>
          </div>
        </aside>

        <div>
          <ProfileReview
            profile={profile}
            onChange={onChange}
            onSectionFocus={setActiveSection}
          />

          <div className="next-actions">
            <h2>Next step</h2>
            <div className="tool-grid">
              <button
                type="button"
                className="tool-card"
                onClick={() => onNavigate("match")}
              >
                <span className="tool-card__top">
                  <TargetIcon size={16} />
                  <ArrowRightIcon size={14} />
                </span>
                <strong>Match</strong>
                <span>Check requirement evidence.</span>
              </button>
              <button
                type="button"
                className="tool-card"
                onClick={() => onNavigate("improve")}
              >
                <span className="tool-card__top">
                  <SparklesIcon size={16} />
                  <ArrowRightIcon size={14} />
                </span>
                <strong>Improve</strong>
                <span>Get grounded rewrites.</span>
              </button>
              <button
                type="button"
                className="tool-card"
                onClick={() => onNavigate("preview")}
              >
                <span className="tool-card__top">
                  <EyeIcon size={16} />
                  <ArrowRightIcon size={14} />
                </span>
                <strong>Preview</strong>
                <span>Review the resume layout.</span>
              </button>
              <button
                type="button"
                className="tool-card"
                onClick={() => onNavigate("interview")}
              >
                <span className="tool-card__top">
                  <MicIcon size={16} />
                  <ArrowRightIcon size={14} />
                </span>
                <strong>Interview</strong>
                <span>Practice by voice or text.</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProfileHub;
