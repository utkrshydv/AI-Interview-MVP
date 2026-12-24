import ProfileReview from "../components/ProfileReview";

const ProfileHub = ({ profile, onChange, isDemo, onNavigate }) => {
  if (!profile) {
    return (
      <div className="page">
        <div className="card">
          <h1>Profile hub</h1>
          <p>No profile loaded. Start by uploading a resume or loading the demo.</p>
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

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <p className="eyebrow">Step 1 of 4</p>
          <h1>Review your profile</h1>
          <p className="hint">
            Correct any extraction mistakes or add missing details. All three
            tools use this single profile. Changes are kept in this tab&apos;s
            temporary session storage.
          </p>
        </div>
        <div className="page-header__actions">
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => onNavigate("match")}
          >
            Continue to Match
          </button>
        </div>
      </header>

      {isDemo && (
        <div className="callout callout--demo" role="note">
          <strong>Synthetic demo data</strong>
          <p>
            This profile is preloaded sample data with a fictional person and
            organisations. You can edit every field just like an uploaded
            resume.
          </p>
        </div>
      )}

      <div className="card">
        <ProfileReview profile={profile} onChange={onChange} />
      </div>

      <div className="card next-actions">
        <h2>Choose your next step</h2>
        <div className="tool-grid">
          <button
            type="button"
            className="tool-card"
            onClick={() => onNavigate("match")}
          >
            <strong>Match with a job description</strong>
            <span>Check requirement evidence and alignment.</span>
          </button>
          <button
            type="button"
            className="tool-card"
            onClick={() => onNavigate("improve")}
          >
            <strong>Improve my resume</strong>
            <span>Get grounded before-and-after suggestions.</span>
          </button>
          <button
            type="button"
            className="tool-card"
            onClick={() => onNavigate("preview")}
          >
            <strong>Preview your resume</strong>
            <span>Review the clean layout. Export options coming soon.</span>
          </button>
          <button
            type="button"
            className="tool-card"
            onClick={() => onNavigate("interview")}
          >
            <strong>Practise an interview</strong>
            <span>Answer resume-aware questions by speech or text.</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default ProfileHub;
