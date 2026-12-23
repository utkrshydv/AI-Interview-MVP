import { useState } from "react";
import {
  generateInterviewQuestionsFromProfile,
  startInterviewSession,
} from "../services/interviewApi";

const InterviewSetupForm = ({ profile, jobDescription, onInterviewStarted }) => {
  const [errorMessage, setErrorMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const targetRole = jobDescription?.trim()
    ? jobDescription.trim().split("\n")[0].replace(/^[#*\-\s]+/, "").slice(0, 100)
    : "General role (no job description provided)";

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!profile) {
      setErrorMessage("No profile loaded. Please add your resume first.");
      return;
    }

    setLoading(true);
    setErrorMessage("");

    try {
      const generated = await generateInterviewQuestionsFromProfile({
        profile,
        jobDescription,
      });
      const sessionData = await startInterviewSession(generated.session_id);
      onInterviewStarted(sessionData, generated.session_id);
    } catch (error) {
      setErrorMessage(
        error?.message || "Unable to start interview. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="narrow-container">
      <form className="card start-form" onSubmit={handleSubmit} noValidate>
        <h1>Practice Interview</h1>
        <p className="hint">
          Questions are generated from the profile you reviewed and, if
          provided, the current job description. You can answer by speaking or
          typing.
        </p>

        {errorMessage && (
          <p className="alert alert--error" role="alert">
            {errorMessage}
          </p>
        )}

        <dl className="summary-list">
          <div>
            <dt>Candidate</dt>
            <dd>{profile?.name?.trim() || "Not specified"}</dd>
          </div>
          <div>
            <dt>Target role</dt>
            <dd>{targetRole}</dd>
          </div>
          <div>
            <dt>Summary of focus</dt>
            <dd>
              {profile?.skills?.length
                ? profile.skills.slice(0, 6).join(", ")
                : "Based on your profile"}
            </dd>
          </div>
        </dl>

        <div className="callout">
          <p>
            Interview sessions are temporary and kept in server memory. A
            backend restart or expiry will end an active session. Speech
            recognition depends on your browser; typed answers are always
            available.
          </p>
        </div>

        <button type="submit" className="btn btn--primary" disabled={loading || !profile}>
          {loading ? "Generating questions…" : "Start Interview"}
        </button>
      </form>
    </div>
  );
};

export default InterviewSetupForm;
