import { useState } from "react";
import { ArrowRightIcon, InfoIcon } from "./Icons";
import {
  generateInterviewQuestionsFromProfile,
  startInterviewSession,
} from "../services/interviewApi";

const InterviewSetupForm = ({ profile, jobDescription, onInterviewStarted }) => {
  const [errorMessage, setErrorMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const targetRole = jobDescription?.trim()
    ? jobDescription
        .trim()
        .split("\n")[0]
        .replace(/^[#*\-\s]+/, "")
        .slice(0, 100)
    : "General role (no job description provided)";

  const skills = Array.isArray(profile?.skills) ? profile.skills : [];
  const shownSkills = skills.slice(0, 6);
  const extraSkillCount = Math.max(0, skills.length - shownSkills.length);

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
    <div className="interview-setup-wrap">
      <form className="start-form" onSubmit={handleSubmit} noValidate>
        <div>
          <p className="eyebrow">05 / Interview</p>
          <h1>Practice interview</h1>
          <p className="hint" style={{ marginTop: 6 }}>
            Questions use your reviewed profile and current job description.
            Answer by voice or text at your own pace.
          </p>
        </div>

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
            <dt>Focus skills</dt>
            <dd>
              {shownSkills.length > 0 ? (
                <>
                  {shownSkills.join(", ")}
                  {extraSkillCount > 0 && (
                    <span className="hint"> (+{extraSkillCount} more)</span>
                  )}
                </>
              ) : (
                "Based on your profile"
              )}
            </dd>
          </div>
        </dl>

        <div className="callout callout--demo">
          <InfoIcon size={15} />
          <p>
            Sessions are temporary and live only in server memory. Typed answers
            are always available.
          </p>
        </div>

        <button
          type="submit"
          className="btn btn--primary"
          disabled={loading || !profile}
        >
          {loading ? "Generating questions…" : "Start interview"}
          {!loading && <ArrowRightIcon size={15} />}
        </button>
      </form>
    </div>
  );
};

export default InterviewSetupForm;
