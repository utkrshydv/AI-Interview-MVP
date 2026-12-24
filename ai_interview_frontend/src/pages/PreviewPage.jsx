import ResumePreview from "../components/ResumePreview";

const PreviewPage = ({ profile }) => (
  <div className="page preview-page">
    <header className="page-header no-print">
      <div>
        <p className="eyebrow">Preview &amp; export</p>
        <h1>Preview your resume</h1>
        <p className="hint">
          Review the clean, ATS-friendly version built from your profile.
          Export options are coming soon.
        </p>
      </div>
      <div className="page-header__actions no-print">
        <span className="coming-soon-button" data-tooltip="Coming soon">
          <button
            type="button"
            className="btn btn--ghost"
            aria-disabled="true"
          >
            Print / Save as PDF
          </button>
        </span>
        <span className="coming-soon-button" data-tooltip="Coming soon">
          <button
            type="button"
            className="btn btn--primary"
            aria-disabled="true"
          >
            Download .tex
          </button>
        </span>
      </div>
    </header>

    <ResumePreview profile={profile} />
  </div>
);

export default PreviewPage;
