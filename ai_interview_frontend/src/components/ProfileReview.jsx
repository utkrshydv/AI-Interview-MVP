import { useEffect, useRef, useState } from "react";
import {
  createEmptyEducation,
  createEmptyExperience,
  createEmptyLink,
  createEmptyProject,
  parseCommaList,
  parseLines,
} from "../utils/profile";

const DraftListInput = ({ label, items, onChange, placeholder }) => {
  const [text, setText] = useState(items.join(", "));
  const lastEmittedRef = useRef(items.join("\u0000"));

  useEffect(() => {
    const key = items.join("\u0000");
    if (key !== lastEmittedRef.current) {
      setText(items.join(", "));
      lastEmittedRef.current = key;
    }
  }, [items]);

  const handleChange = (event) => {
    const raw = event.target.value;
    setText(raw);
    const next = parseCommaList(raw);
    lastEmittedRef.current = next.join("\u0000");
    onChange(next);
  };

  return (
    <div className="field">
      <label>
        <span className="field__label">{label}</span>
        <textarea
          rows={2}
          value={text}
          onChange={handleChange}
          placeholder={placeholder}
        />
      </label>
    </div>
  );
};

const DraftLinesInput = ({ label, items, onChange, placeholder }) => {
  const [text, setText] = useState(items.join("\n"));
  const lastEmittedRef = useRef(items.join("\u0000"));

  useEffect(() => {
    const key = items.join("\u0000");
    if (key !== lastEmittedRef.current) {
      setText(items.join("\n"));
      lastEmittedRef.current = key;
    }
  }, [items]);

  const handleChange = (event) => {
    const raw = event.target.value;
    setText(raw);
    const next = parseLines(raw);
    lastEmittedRef.current = next.join("\u0000");
    onChange(next);
  };

  return (
    <div className="field">
      <label>
        <span className="field__label">{label}</span>
        <textarea
          rows={3}
          value={text}
          onChange={handleChange}
          placeholder={placeholder}
        />
      </label>
    </div>
  );
};

const ProfileReview = ({ profile, onChange }) => {
  const updateField = (field, value) => {
    onChange({ ...profile, [field]: value });
  };

  const updateEntry = (section, index, patch) => {
    const next = profile[section].map((entry, entryIndex) =>
      entryIndex === index ? { ...entry, ...patch } : entry
    );
    onChange({ ...profile, [section]: next });
  };

  const addEntry = (section, factory) => {
    onChange({ ...profile, [section]: [...profile[section], factory()] });
  };

  const removeEntry = (section, index) => {
    onChange({
      ...profile,
      [section]: profile[section].filter((_, entryIndex) => entryIndex !== index),
    });
  };

  return (
    <div className="profile-review">
      <section className="form-section">
        <h3>Contact details</h3>
        <div className="form-grid form-grid--three">
          <div className="field">
            <label>
              <span className="field__label">Full name</span>
              <input
                type="text"
                value={profile.name}
                onChange={(event) => updateField("name", event.target.value)}
                placeholder="Your name"
              />
            </label>
          </div>
          <div className="field">
            <label>
              <span className="field__label">Email</span>
              <input
                type="email"
                value={profile.email}
                onChange={(event) => updateField("email", event.target.value)}
                placeholder="you@example.com"
              />
            </label>
          </div>
          <div className="field">
            <label>
              <span className="field__label">Phone</span>
              <input
                type="text"
                value={profile.phone}
                onChange={(event) => updateField("phone", event.target.value)}
                placeholder="Phone number"
              />
            </label>
          </div>
        </div>

        <div className="subsection">
          <div className="subsection__header">
            <h4>Links</h4>
            <button
              type="button"
              className="btn btn--ghost btn--small"
              onClick={() => addEntry("links", createEmptyLink)}
            >
              Add link
            </button>
          </div>
          {profile.links.length === 0 && (
            <p className="hint">No links added yet.</p>
          )}
          {profile.links.map((link, index) => (
            <div className="inline-row" key={index}>
              <label className="sr-only" htmlFor={`link-type-${index}`}>
                Link {index + 1} type
              </label>
              <select
                id={`link-type-${index}`}
                aria-label={`Link ${index + 1} type`}
                value={link.type}
                onChange={(event) =>
                  updateEntry("links", index, { type: event.target.value })
                }
              >
                <option value="linkedin">LinkedIn</option>
                <option value="github">GitHub</option>
                <option value="portfolio">Portfolio</option>
                <option value="other">Other</option>
              </select>
              <input
                type="url"
                aria-label={`Link ${index + 1} URL`}
                value={link.url}
                onChange={(event) =>
                  updateEntry("links", index, { url: event.target.value })
                }
                placeholder="https://..."
              />
              <button
                type="button"
                className="btn btn--ghost btn--small"
                onClick={() => removeEntry("links", index)}
                aria-label={`Remove link ${index + 1}`}
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      </section>

      <section className="form-section">
        <h3>Summary</h3>
        <div className="field">
          <label>
            <span className="field__label">Professional summary</span>
            <textarea
              rows={4}
              value={profile.summary}
              onChange={(event) => updateField("summary", event.target.value)}
              placeholder="Short summary of your background and goals"
            />
          </label>
        </div>
      </section>

      <section className="form-section">
        <h3>Skills</h3>
        <DraftListInput
          label="Skills (comma-separated)"
          items={profile.skills}
          onChange={(next) => updateField("skills", next)}
          placeholder="Python, FastAPI, SQL"
        />
      </section>

      <section className="form-section">
        <div className="subsection__header">
          <h3>Experience</h3>
          <button
            type="button"
            className="btn btn--ghost btn--small"
            onClick={() => addEntry("experience", createEmptyExperience)}
          >
            Add experience
          </button>
        </div>
        {profile.experience.length === 0 && (
          <p className="hint">No experience entries yet.</p>
        )}
        {profile.experience.map((entry, index) => (
          <div className="entry-card" key={index}>
            <div className="form-grid form-grid--two">
              <div className="field">
                <label>
                  <span className="field__label">
                    Experience {index + 1} title
                  </span>
                  <input
                    type="text"
                    value={entry.title}
                    onChange={(event) =>
                      updateEntry("experience", index, {
                        title: event.target.value,
                      })
                    }
                    placeholder="Job title"
                  />
                </label>
              </div>
              <div className="field">
                <label>
                  <span className="field__label">
                    Experience {index + 1} company
                  </span>
                  <input
                    type="text"
                    value={entry.company}
                    onChange={(event) =>
                      updateEntry("experience", index, {
                        company: event.target.value,
                      })
                    }
                    placeholder="Company"
                  />
                </label>
              </div>
              <div className="field">
                <label>
                  <span className="field__label">
                    Experience {index + 1} start date
                  </span>
                  <input
                    type="text"
                    value={entry.start_date}
                    onChange={(event) =>
                      updateEntry("experience", index, {
                        start_date: event.target.value,
                      })
                    }
                    placeholder="e.g. May 2025"
                  />
                </label>
              </div>
              <div className="field">
                <label>
                  <span className="field__label">
                    Experience {index + 1} end date
                  </span>
                  <input
                    type="text"
                    value={entry.end_date}
                    onChange={(event) =>
                      updateEntry("experience", index, {
                        end_date: event.target.value,
                      })
                    }
                    placeholder="e.g. Aug 2025 or Present"
                  />
                </label>
              </div>
            </div>
            <DraftLinesInput
              label={`Experience ${index + 1} bullets (one per line)`}
              items={entry.bullets}
              onChange={(next) =>
                updateEntry("experience", index, { bullets: next })
              }
              placeholder="Describe what you did"
            />
            <button
              type="button"
              className="btn btn--ghost btn--small btn--danger-text"
              onClick={() => removeEntry("experience", index)}
              aria-label={`Remove experience ${index + 1}`}
            >
              Remove experience
            </button>
          </div>
        ))}
      </section>

      <section className="form-section">
        <div className="subsection__header">
          <h3>Education</h3>
          <button
            type="button"
            className="btn btn--ghost btn--small"
            onClick={() => addEntry("education", createEmptyEducation)}
          >
            Add education
          </button>
        </div>
        {profile.education.length === 0 && (
          <p className="hint">No education entries yet.</p>
        )}
        {profile.education.map((entry, index) => (
          <div className="entry-card" key={index}>
            <div className="form-grid form-grid--two">
              <div className="field">
                <label>
                  <span className="field__label">
                    Education {index + 1} degree
                  </span>
                  <input
                    type="text"
                    value={entry.degree}
                    onChange={(event) =>
                      updateEntry("education", index, {
                        degree: event.target.value,
                      })
                    }
                    placeholder="Degree"
                  />
                </label>
              </div>
              <div className="field">
                <label>
                  <span className="field__label">
                    Education {index + 1} institution
                  </span>
                  <input
                    type="text"
                    value={entry.institution}
                    onChange={(event) =>
                      updateEntry("education", index, {
                        institution: event.target.value,
                      })
                    }
                    placeholder="Institution"
                  />
                </label>
              </div>
              <div className="field">
                <label>
                  <span className="field__label">
                    Education {index + 1} dates
                  </span>
                  <input
                    type="text"
                    value={entry.dates}
                    onChange={(event) =>
                      updateEntry("education", index, {
                        dates: event.target.value,
                      })
                    }
                    placeholder="e.g. 2022 - 2026"
                  />
                </label>
              </div>
              <div className="field">
                <label>
                  <span className="field__label">
                    Education {index + 1} details
                  </span>
                  <input
                    type="text"
                    value={entry.details}
                    onChange={(event) =>
                      updateEntry("education", index, {
                        details: event.target.value,
                      })
                    }
                    placeholder="Coursework, honours"
                  />
                </label>
              </div>
            </div>
            <button
              type="button"
              className="btn btn--ghost btn--small btn--danger-text"
              onClick={() => removeEntry("education", index)}
              aria-label={`Remove education ${index + 1}`}
            >
              Remove education
            </button>
          </div>
        ))}
      </section>

      <section className="form-section">
        <div className="subsection__header">
          <h3>Projects</h3>
          <button
            type="button"
            className="btn btn--ghost btn--small"
            onClick={() => addEntry("projects", createEmptyProject)}
          >
            Add project
          </button>
        </div>
        {profile.projects.length === 0 && (
          <p className="hint">No project entries yet.</p>
        )}
        {profile.projects.map((entry, index) => (
          <div className="entry-card" key={index}>
            <div className="field">
              <label>
                <span className="field__label">
                  Project {index + 1} name
                </span>
                <input
                  type="text"
                  value={entry.name}
                  onChange={(event) =>
                    updateEntry("projects", index, {
                      name: event.target.value,
                    })
                  }
                  placeholder="Project name"
                />
              </label>
            </div>
            <div className="field">
              <label>
                <span className="field__label">
                  Project {index + 1} description
                </span>
                <textarea
                  rows={2}
                  value={entry.description}
                  onChange={(event) =>
                    updateEntry("projects", index, {
                      description: event.target.value,
                    })
                  }
                  placeholder="What the project does"
                />
              </label>
            </div>
            <DraftListInput
              label={`Project ${index + 1} tech (comma-separated)`}
              items={entry.tech}
              onChange={(next) =>
                updateEntry("projects", index, { tech: next })
              }
              placeholder="Python, React"
            />
            <DraftLinesInput
              label={`Project ${index + 1} bullets (one per line)`}
              items={entry.bullets}
              onChange={(next) =>
                updateEntry("projects", index, { bullets: next })
              }
              placeholder="Describe what you built or learned"
            />
            <button
              type="button"
              className="btn btn--ghost btn--small btn--danger-text"
              onClick={() => removeEntry("projects", index)}
              aria-label={`Remove project ${index + 1}`}
            >
              Remove project
            </button>
          </div>
        ))}
      </section>

      <section className="form-section">
        <h3>Certifications</h3>
        <DraftLinesInput
          label="Certifications (one per line)"
          items={profile.certifications}
          onChange={(next) => updateField("certifications", next)}
          placeholder="Certificate names"
        />
      </section>
    </div>
  );
};

export default ProfileReview;
