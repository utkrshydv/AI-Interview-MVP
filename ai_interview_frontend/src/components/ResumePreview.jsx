import {
  formatLinkLabel,
  getCertifications,
  getEducationEntries,
  getExperienceEntries,
  getProfileLinks,
  getProjectEntries,
  getSkills,
  getSummary,
} from "../utils/resumeFormat";

const ResumeSection = ({ title, children }) => (
  <section className="resume-section">
    <h2>{title}</h2>
    {children}
  </section>
);

const ResumePreview = ({ profile }) => {
  if (!profile) {
    return null;
  }

  const summary = getSummary(profile);
  const links = getProfileLinks(profile);
  const skills = getSkills(profile);
  const experience = getExperienceEntries(profile);
  const education = getEducationEntries(profile);
  const projects = getProjectEntries(profile);
  const certifications = getCertifications(profile);
  const contacts = [
    (profile.email || "").trim(),
    (profile.phone || "").trim(),
  ].filter(Boolean);

  return (
    <article className="resume-sheet" aria-label="Resume preview">
      <header className="resume-header">
        <h1>{profile.name?.trim() || "Your Name"}</h1>
        {(contacts.length > 0 || links.length > 0) && (
          <div className="resume-contact">
            {contacts.map((contact) => (
              <span key={contact}>{contact}</span>
            ))}
            {links.map((link, index) => (
              <a
                key={`${link.url}-${index}`}
                href={link.url}
                target="_blank"
                rel="noreferrer"
              >
                {formatLinkLabel(link)}: {link.url}
              </a>
            ))}
          </div>
        )}
      </header>

      {summary && (
        <ResumeSection title="Summary">
          <p>{summary}</p>
        </ResumeSection>
      )}

      {skills.length > 0 && (
        <ResumeSection title="Skills">
          <p>{skills.join(", ")}</p>
        </ResumeSection>
      )}

      {experience.length > 0 && (
        <ResumeSection title="Experience">
          {experience.map((entry, index) => (
            <div className="resume-entry" key={index}>
              {(entry.title || entry.dates) && (
                <div className="resume-entry__header">
                  {entry.title && <strong>{entry.title}</strong>}
                  {entry.dates && (
                    <span className="resume-entry__dates">{entry.dates}</span>
                  )}
                </div>
              )}
              {entry.bullets.length > 0 && (
                <ul className="resume-bullets">
                  {entry.bullets.map((bullet, bulletIndex) => (
                    <li key={bulletIndex}>{bullet}</li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </ResumeSection>
      )}

      {education.length > 0 && (
        <ResumeSection title="Education">
          {education.map((entry, index) => (
            <div className="resume-entry" key={index}>
              {(entry.title || entry.meta) && (
                <div className="resume-entry__header">
                  {entry.title && <strong>{entry.title}</strong>}
                  {entry.meta && (
                    <span className="resume-entry__dates">{entry.meta}</span>
                  )}
                </div>
              )}
              {entry.details && <p>{entry.details}</p>}
            </div>
          ))}
        </ResumeSection>
      )}

      {projects.length > 0 && (
        <ResumeSection title="Projects">
          {projects.map((project, index) => (
            <div className="resume-entry" key={index}>
              {(project.name || project.tech.length > 0) && (
                <div className="resume-entry__header">
                  {project.name && <strong>{project.name}</strong>}
                  {project.tech.length > 0 && (
                    <span className="resume-entry__dates">
                      {project.tech.join(", ")}
                    </span>
                  )}
                </div>
              )}
              {project.lines.length > 0 && (
                <ul className="resume-bullets">
                  {project.lines.map((line, lineIndex) => (
                    <li key={lineIndex}>{line}</li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </ResumeSection>
      )}

      {certifications.length > 0 && (
        <ResumeSection title="Certifications">
          <ul className="resume-bullets">
            {certifications.map((certification, index) => (
              <li key={index}>{certification}</li>
            ))}
          </ul>
        </ResumeSection>
      )}
    </article>
  );
};

export default ResumePreview;
