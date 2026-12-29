import { DownloadIcon, PrinterIcon } from "../components/Icons";
import ResumePreview from "../components/ResumePreview";

const PreviewPage = ({ profile }) => (
  <div className="page preview-page">
    <header className="page-header no-print">
      <div>
        <p className="eyebrow">04 / Preview</p>
        <h1>Preview your resume</h1>
        <p className="hint">
          Clean, ATS-friendly layout generated live from your profile. Export
          options are coming soon.
        </p>
      </div>
      <div className="page-header__actions no-print">
        <span className="coming-soon-button" data-tooltip="Coming soon">
          <button
            type="button"
            className="btn btn--secondary"
            aria-disabled="true"
          >
            <PrinterIcon size={15} />
            Print / Save as PDF
          </button>
        </span>
        <span className="coming-soon-button" data-tooltip="Coming soon">
          <button
            type="button"
            className="btn btn--primary"
            aria-disabled="true"
          >
            <DownloadIcon size={15} />
            Download .tex
          </button>
        </span>
      </div>
    </header>

    <div className="preview-stage">
      <ResumePreview profile={profile} />
    </div>
  </div>
);

export default PreviewPage;
