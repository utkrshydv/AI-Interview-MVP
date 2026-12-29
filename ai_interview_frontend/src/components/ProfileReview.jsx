import { useEffect, useId, useRef, useState } from "react";
import CollapsibleSection from "./CollapsibleSection";
import {
  AwardIcon,
  BriefcaseIcon,
  ExternalLinkIcon,
  FileTextIcon,
  FolderCodeIcon,
  GraduationCapIcon,
  LayersIcon,
  PlusIcon,
  TrashIcon,
  UserIcon,
} from "./Icons";
import { normalizeSafeUrl } from "../utils/resumeFormat";
import {
  createEmptyEducation,
  createEmptyExperience,
  createEmptyLink,
  createEmptyProject,
  parseCommaList,
  parseLines,
} from "../utils/profile";

const DraftListInput = ({ label, items, onChange, placeholder, singleLine = false, rows = 3 }) => {
  const inputId = useId();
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
      <label htmlFor={inputId}>
        <span className="field__label">{label}</span>
      </label>
      {singleLine ? (
        <input
          id={inputId}
          name={inputId}
          type="text"
          value={text}
          onChange={handleChange}
          placeholder={placeholder}
        />
      ) : (
        <textarea
          id={inputId}
          name={inputId}
          className="auto-grow-textarea"
          rows={rows}
          value={text}
          onChange={handleChange}
          placeholder={placeholder}
        />
      )}
    </div>
  );
};

const DraftLinesInput = ({ label, items, onChange, placeholder }) => {
  const inputId = useId();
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
      <label htmlFor={inputId}>
        <span className="field__label">{label}</span>
      </label>
      <textarea
        id={inputId}
        name={inputId}
        className="auto-grow-textarea"
        rows={3}
        value={text}
        onChange={handleChange}
        placeholder={placeholder}
      />
    </div>
  );
};

const truncatePreview = (text, max = 72) => {
  const trimmed = (text || "").trim();
  if (!trimmed) return "";
  return trimmed.length > max ? `${trimmed.slice(0, max - 1)}…` : trimmed;
};

const ProfileReview = ({ profile, onChange, onSectionFocus }) => {
  const [openSections, setOpenSections] = useState({
    contact: true,
    summary: true,
    skills: true,
    experience: true,
    education: true,
    projects: true,
    certifications: true,
  });
  const [certName, setCertName] = useState("");
  const [certUrl, setCertUrl] = useState("");

  const normalizedCerts = (Array.isArray(profile.certifications)
    ? profile.certifications
    : []
  ).map((item) =>
    typeof item === "string"
      ? { name: item, url: "" }
      : { name: item?.name || "", url: item?.url || "" }
  );

  const handleAddCertification = () => {
    const trimmedName = certName.trim();
    if (!trimmedName) {
      return;
    }
    const next = [
      ...normalizedCerts,
      { name: trimmedName, url: certUrl.trim() },
    ];
    updateField("certifications", next);
    setCertName("");
    setCertUrl("");
    ensureOpen("certifications");
  };

  const handleRemoveCertification = (index) => {
    updateField(
      "certifications",
      normalizedCerts.filter((_, entryIndex) => entryIndex !== index)
    );
  };

  const toggleSection = (key) => {
    setOpenSections((current) => ({ ...current, [key]: !current[key] }));
    onSectionFocus?.(key);
  };

  const ensureOpen = (key) => {
    setOpenSections((current) => ({ ...current, [key]: true }));
    onSectionFocus?.(key);
  };

  const updateField = (field, value) => {
    onChange({ ...profile, [field]: value });
  };

  const updateEntry = (section, index, patch) => {
    const next = profile[section].map((entry, entryIndex) =>
      entryIndex === index ? { ...entry, ...patch } : entry
    );
    onChange({ ...profile, [section]: next });
  };

  const addEntry = (section, factory, prepend = false) => {
    const nextEntries = prepend
      ? [factory(), ...profile[section]]
      : [...profile[section], factory()];
    onChange({ ...profile, [section]: nextEntries });
    if (section !== "links") {
      ensureOpen(section);
    }
  };

  const removeEntry = (section, index) => {
    onChange({
      ...profile,
      [section]: profile[section].filter((_, entryIndex) => entryIndex !== index),
    });
  };

  return (
    <div className="profile-review">
      <CollapsibleSection
        id="profile-section-contact"
        title="Contact details"
        icon={<UserIcon size={15} />}
        preview={[profile.name, profile.email].filter(Boolean).join(" · ")}
        complete={Boolean(
          profile.name?.trim() ||
            profile.email?.trim() ||
            profile.phone?.trim() ||
            profile.links?.length
        )}
        open={openSections.contact}
        onToggle={() => toggleSection("contact")}
      >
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
              className="btn btn--secondary btn--small"
              onClick={() => addEntry("links", createEmptyLink)}
            >
              <PlusIcon size={13} />
              Add link
            </button>
          </div>
          {profile.links.length === 0 && (
            <p className="hint">No links yet.</p>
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
                className="btn btn--ghost btn--small btn--danger-text"
                onClick={() => removeEntry("links", index)}
                aria-label={`Remove link ${index + 1}`}
              >
                <TrashIcon size={13} />
                Remove
              </button>
            </div>
          ))}
        </div>
      </CollapsibleSection>

      <CollapsibleSection
        id="profile-section-summary"
        title="Summary"
        icon={<FileTextIcon size={15} />}
        preview={truncatePreview(profile.summary)}
        complete={Boolean(profile.summary?.trim())}
        open={openSections.summary}
        onToggle={() => toggleSection("summary")}
      >
        <div className="field">
          <label>
            <span className="field__label">Professional summary</span>
            <textarea
              rows={4}
              value={profile.summary}
              onChange={(event) => updateField("summary", event.target.value)}
              placeholder="Brief professional summary"
            />
          </label>
        </div>
      </CollapsibleSection>

      <CollapsibleSection
        id="profile-section-skills"
        title="Skills"
        icon={<LayersIcon size={15} />}
        count={profile.skills.length}
        preview={truncatePreview(profile.skills.join(", "))}
        complete={profile.skills.length > 0}
        open={openSections.skills}
        onToggle={() => toggleSection("skills")}
      >
        <DraftListInput
          label="Skills (comma-separated)"
          items={profile.skills}
          onChange={(next) => updateField("skills", next)}
          placeholder="Python, FastAPI, SQL"
        />
        {profile.skills.length > 0 && (
          <ul className="chip-list" aria-label="Saved skills preview">
            {profile.skills.map((skill, index) => (
              <li className="chip" key={`${skill}-${index}`}>
                {skill}
              </li>
            ))}
          </ul>
        )}
      </CollapsibleSection>

      <CollapsibleSection
        id="profile-section-experience"
        title="Experience"
        icon={<BriefcaseIcon size={15} />}
        count={profile.experience.length}
        preview={truncatePreview(
          profile.experience.map((item) => item.title || item.company).filter(Boolean).join(" · ")
        )}
        complete={profile.experience.length > 0}
        open={openSections.experience}
        onToggle={() => toggleSection("experience")}
        actions={
          <button
            type="button"
            className="btn btn--secondary btn--small"
            onClick={() => addEntry("experience", createEmptyExperience, true)}
          >
            <PlusIcon size={13} />
            Add experience
          </button>
        }
      >
        {profile.experience.length === 0 && (
          <p className="hint">No experience yet.</p>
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
              placeholder="Achievements and responsibilities"
            />
            <div className="entry-card__footer">
              <button
                type="button"
                className="btn btn--ghost btn--small btn--danger-text"
                onClick={() => removeEntry("experience", index)}
                aria-label={`Remove experience ${index + 1}`}
              >
                <TrashIcon size={13} />
                Remove experience
              </button>
            </div>
          </div>
        ))}
      </CollapsibleSection>

      <CollapsibleSection
        id="profile-section-education"
        title="Education"
        icon={<GraduationCapIcon size={15} />}
        count={profile.education.length}
        preview={truncatePreview(
          profile.education.map((item) => item.degree || item.institution).filter(Boolean).join(" · ")
        )}
        complete={profile.education.length > 0}
        open={openSections.education}
        onToggle={() => toggleSection("education")}
        actions={
          <button
            type="button"
            className="btn btn--secondary btn--small"
            onClick={() => addEntry("education", createEmptyEducation, true)}
          >
            <PlusIcon size={13} />
            Add education
          </button>
        }
      >
        {profile.education.length === 0 && (
          <p className="hint">No education yet.</p>
        )}
        {profile.education.map((entry, index) => {
          const isSchool = entry.education_level === "school";
          return (
            <div className="entry-card" key={index}>
              <div className="field">
                <label>
                  <span className="field__label">
                    Education {index + 1} level
                  </span>
                  <select
                    aria-label={`Education ${index + 1} level`}
                    value={entry.education_level}
                    onChange={(event) =>
                      updateEntry("education", index, {
                        education_level: event.target.value,
                      })
                    }
                  >
                    <option value="school">School (Class 10th / 12th)</option>
                    <option value="graduation">
                      Graduation (Bachelor&apos;s)
                    </option>
                    <option value="post_graduation">
                      Post Graduation (Master&apos;s)
                    </option>
                    <option value="diploma">Diploma</option>
                    <option value="other">Other</option>
                  </select>
                </label>
              </div>

              {isSchool ? (
                <div className="form-grid form-grid--two">
                  <div className="field">
                    <label>
                      <span className="field__label">
                        Education {index + 1} school name
                      </span>
                      <input
                        type="text"
                        value={entry.institution}
                        onChange={(event) =>
                          updateEntry("education", index, {
                            institution: event.target.value,
                          })
                        }
                        placeholder="School name"
                      />
                    </label>
                  </div>
                  <div className="field">
                    <label>
                      <span className="field__label">
                        Education {index + 1} class
                      </span>
                      <select
                        aria-label={`Education ${index + 1} class`}
                        value={entry.school_class}
                        onChange={(event) =>
                          updateEntry("education", index, {
                            school_class: event.target.value,
                          })
                        }
                      >
                        <option value="">Select class</option>
                        <option value="10th">Class 10th</option>
                        <option value="12th">Class 12th</option>
                      </select>
                    </label>
                  </div>
                  <div className="field">
                    <label>
                      <span className="field__label">
                        Education {index + 1} year of passing
                      </span>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={entry.passing_year}
                        onChange={(event) =>
                          updateEntry("education", index, {
                            passing_year: event.target.value,
                          })
                        }
                        placeholder="e.g. 2022"
                      />
                    </label>
                  </div>
                  <div className="field">
                    <label>
                      <span className="field__label">
                        Education {index + 1} marks
                      </span>
                      <input
                        type="text"
                        value={entry.marks}
                        onChange={(event) =>
                          updateEntry("education", index, {
                            marks: event.target.value,
                          })
                        }
                        placeholder="e.g. 92% or 9.1 CGPA"
                      />
                    </label>
                  </div>
                  <div className="field">
                    <label>
                      <span className="field__label">
                        Education {index + 1} education board
                      </span>
                      <input
                        type="text"
                        value={entry.board}
                        onChange={(event) =>
                          updateEntry("education", index, {
                            board: event.target.value,
                          })
                        }
                        placeholder="e.g. CBSE, ICSE, State Board"
                      />
                    </label>
                  </div>
                </div>
              ) : (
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
                        placeholder="e.g. B.Tech in Computer Science"
                      />
                    </label>
                  </div>
                  <div className="field">
                    <label>
                      <span className="field__label">
                        Education {index + 1} institution name
                      </span>
                      <input
                        type="text"
                        value={entry.institution}
                        onChange={(event) =>
                          updateEntry("education", index, {
                            institution: event.target.value,
                          })
                        }
                        placeholder="College / university name"
                      />
                    </label>
                  </div>
                  <div className="field">
                    <label>
                      <span className="field__label">
                        Education {index + 1} start year
                      </span>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={entry.start_year}
                        onChange={(event) =>
                          updateEntry("education", index, {
                            start_year: event.target.value,
                          })
                        }
                        placeholder="e.g. 2022"
                      />
                    </label>
                  </div>
                  <div className="field">
                    <label>
                      <span className="field__label">
                        Education {index + 1} end year
                      </span>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={entry.end_year}
                        onChange={(event) =>
                          updateEntry("education", index, {
                            end_year: event.target.value,
                          })
                        }
                        placeholder="e.g. 2026"
                      />
                    </label>
                  </div>
                  <div className="field">
                    <label>
                      <span className="field__label">
                        Education {index + 1} CGPA
                      </span>
                      <input
                        type="text"
                        value={entry.cgpa}
                        onChange={(event) =>
                          updateEntry("education", index, {
                            cgpa: event.target.value,
                          })
                        }
                        placeholder="e.g. 8.5/10"
                      />
                    </label>
                  </div>
                </div>
              )}

              <div className="entry-card__footer">
                <button
                  type="button"
                  className="btn btn--ghost btn--small btn--danger-text"
                  onClick={() => removeEntry("education", index)}
                  aria-label={`Remove education ${index + 1}`}
                >
                  <TrashIcon size={13} />
                  Remove education
                </button>
              </div>
            </div>
          );
        })}
      </CollapsibleSection>

      <CollapsibleSection
        id="profile-section-projects"
        title="Projects"
        icon={<FolderCodeIcon size={15} />}
        count={profile.projects.length}
        preview={truncatePreview(
          profile.projects.map((item) => item.name).filter(Boolean).join(" · ")
        )}
        complete={profile.projects.length > 0}
        open={openSections.projects}
        onToggle={() => toggleSection("projects")}
        actions={
          <button
            type="button"
            className="btn btn--secondary btn--small"
            onClick={() => addEntry("projects", createEmptyProject, true)}
          >
            <PlusIcon size={13} />
            Add project
          </button>
        }
      >
        {profile.projects.length === 0 && (
          <p className="hint">No projects yet.</p>
        )}
        {profile.projects.map((entry, index) => (
          <div className="entry-card" key={index}>
            <div className="field">
              <label>
                <span className="field__label">Project {index + 1} name</span>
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
                  className="auto-grow-textarea"
                  rows={5}
                  value={entry.description}
                  onChange={(event) =>
                    updateEntry("projects", index, {
                      description: event.target.value,
                    })
                  }
                  placeholder="What it does and what you built"
                />
              </label>
            </div>
            <DraftListInput
              label={`Project ${index + 1} tech (comma-separated)`}
              items={entry.tech}
              singleLine
              onChange={(next) =>
                updateEntry("projects", index, { tech: next })
              }
              placeholder="Python, React"
            />
            <div className="entry-card__footer">
              <button
                type="button"
                className="btn btn--ghost btn--small btn--danger-text"
                onClick={() => removeEntry("projects", index)}
                aria-label={`Remove project ${index + 1}`}
              >
                <TrashIcon size={13} />
                Remove project
              </button>
            </div>
          </div>
        ))}
      </CollapsibleSection>

      <CollapsibleSection
        id="profile-section-certifications"
        title="Certifications"
        icon={<AwardIcon size={15} />}
        count={normalizedCerts.length}
        preview={truncatePreview(
          normalizedCerts
            .map((cert) => cert.name)
            .filter(Boolean)
            .join(" · ")
        )}
        complete={normalizedCerts.length > 0}
        open={openSections.certifications}
        onToggle={() => toggleSection("certifications")}
      >
        {normalizedCerts.length > 0 ? (
          <ul className="cert-bullet-list" aria-label="Certifications">
            {normalizedCerts.map((cert, index) => {
              const safeHref = normalizeSafeUrl(cert.url);
              return (
                <li className="cert-bullet-item" key={`${cert.name}-${index}`}>
                  <div className="cert-bullet-item__main">
                    <span className="cert-bullet-item__name">{cert.name}</span>
                    {safeHref && (
                      <a
                        className="cert-bullet-item__link"
                        href={safeHref}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <ExternalLinkIcon size={12} />
                        View credential
                      </a>
                    )}
                  </div>
                  <button
                    type="button"
                    className="btn btn--ghost btn--small btn--danger-text"
                    onClick={() => handleRemoveCertification(index)}
                    aria-label={`Remove certification ${index + 1}`}
                  >
                    <TrashIcon size={13} />
                    Remove
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="hint">
            No certifications found in your resume. Add a certificate name and
            optional verification link below.
          </p>
        )}

        <div className="entry-card cert-add-card">
          <div className="form-grid form-grid--two">
            <div className="field">
              <label>
                <span className="field__label">Certificate name</span>
                <input
                  type="text"
                  value={certName}
                  onChange={(event) => setCertName(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      handleAddCertification();
                    }
                  }}
                  placeholder="e.g. AWS Certified Cloud Practitioner"
                />
              </label>
            </div>
            <div className="field">
              <label>
                <span className="field__label">
                  Certificate link (optional)
                </span>
                <input
                  type="url"
                  value={certUrl}
                  onChange={(event) => setCertUrl(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      handleAddCertification();
                    }
                  }}
                  placeholder="https://..."
                />
              </label>
            </div>
          </div>
          <div>
            <button
              type="button"
              className="btn btn--secondary btn--small"
              onClick={handleAddCertification}
              disabled={!certName.trim()}
            >
              <PlusIcon size={13} />
              Add certification
            </button>
          </div>
        </div>
      </CollapsibleSection>
    </div>
  );
};

export default ProfileReview;
