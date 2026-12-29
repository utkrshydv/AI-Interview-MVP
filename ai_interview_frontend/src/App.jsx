import { useEffect, useState } from "react";
import LandingPage from "./pages/LandingPage";
import ProfileHub from "./pages/ProfileHub";
import MatchPage from "./pages/MatchPage";
import ImprovePage from "./pages/ImprovePage";
import PreviewPage from "./pages/PreviewPage";
import InterviewPage from "./pages/InterviewPage";
import { RotateCcwIcon } from "./components/Icons";
import logoFull from "./assets/images/logo-full.png";
import { DEMO_PROFILE } from "./data/demoProfile";
import { createEmptyProfile, normalizeProfile } from "./utils/profile";
import { clearTtsCache } from "./utils/speechSynthesis";

const STORAGE_KEYS = {
  profile: "ai_interview_profile",
  jobDescription: "ai_interview_job_description",
  isDemo: "ai_interview_is_demo",
  interviewSession: "ai_interview_session",
};

const NAV_ITEMS = [
  { id: "profile", label: "Profile" },
  { id: "match", label: "Match" },
  { id: "improve", label: "Improve" },
  { id: "preview", label: "Preview" },
  { id: "interview", label: "Interview" },
];

const readSession = (key) => {
  try {
    return window.sessionStorage.getItem(key);
  } catch (error) {
    return null;
  }
};

const writeSession = (key, value) => {
  try {
    if (value === null) {
      window.sessionStorage.removeItem(key);
    } else {
      window.sessionStorage.setItem(key, value);
    }
  } catch (error) {
    // Session storage may be unavailable (private mode / quota); state still works.
  }
};

const loadInitialProfile = () => {
  const raw = readSession(STORAGE_KEYS.profile);
  if (!raw) {
    return null;
  }
  try {
    return normalizeProfile(JSON.parse(raw));
  } catch (error) {
    return null;
  }
};

function App() {
  const [profile, setProfile] = useState(loadInitialProfile);
  const [jobDescription, setJobDescription] = useState(
    () => readSession(STORAGE_KEYS.jobDescription) || ""
  );
  const [isDemo, setIsDemo] = useState(
    () => readSession(STORAGE_KEYS.isDemo) === "true"
  );
  const [view, setView] = useState(profile ? "profile" : "landing");

  useEffect(() => {
    writeSession(
      STORAGE_KEYS.profile,
      profile ? JSON.stringify(profile) : null
    );
  }, [profile]);

  useEffect(() => {
    writeSession(STORAGE_KEYS.jobDescription, jobDescription || null);
  }, [jobDescription]);

  useEffect(() => {
    writeSession(STORAGE_KEYS.isDemo, isDemo ? "true" : "false");
  }, [isDemo]);

  useEffect(() => {
    const root = document.documentElement;
    const previousBehavior = root.style.scrollBehavior;
    root.style.scrollBehavior = "auto";
    root.scrollTop = 0;
    document.body.scrollTop = 0;
    root.style.scrollBehavior = previousBehavior;
  }, [view]);

  const handleProfileParsed = (nextProfile) => {
    setProfile(nextProfile);
    setIsDemo(false);
    setJobDescription("");
    setView("profile");
  };

  const handleLoadDemo = () => {
    setProfile(normalizeProfile(DEMO_PROFILE) || createEmptyProfile());
    setIsDemo(true);
    setJobDescription("");
    setView("profile");
  };

  const handleNavigate = (target) => {
    if (target === "landing") {
      setView("landing");
      return;
    }
    if (!profile) {
      setView("landing");
      return;
    }
    setView(target);
  };

  const handleReset = () => {
    setProfile(null);
    setJobDescription("");
    setIsDemo(false);
    setView("landing");
    clearTtsCache();
    writeSession(STORAGE_KEYS.profile, null);
    writeSession(STORAGE_KEYS.jobDescription, null);
    writeSession(STORAGE_KEYS.isDemo, null);
    writeSession(STORAGE_KEYS.interviewSession, null);
  };

  const isLanding = view === "landing";

  return (
    <div
      className={`app-shell ${isLanding ? "app-shell--vibrant" : ""}`}
      data-view={view}
    >
      {isLanding ? (
        <header className="vm-header">
          <div className="vm-header__inner">
            <button
              type="button"
              className="vm-brand"
              onClick={() => handleNavigate("landing")}
              aria-label="AI Interview Platform"
            >
              <img
                src={logoFull}
                alt="AI Interview Platform"
                className="vm-brand__logo"
                width={611}
                height={120}
              />
            </button>

            <nav className="vm-nav" aria-label="Primary">
              <a href="#features">Features</a>
              <a href="#how-it-works">How it works</a>
              <a href="#showcase">Showcase</a>
            </nav>

            <a href="#get-started" className="vm-header__cta">
              Get started
            </a>
          </div>
        </header>
      ) : (
        <header className="app-header">
          <div className="app-header__inner">
            <button
              type="button"
              className="brand"
              onClick={() => handleNavigate("landing")}
              aria-label="AI Interview Platform"
            >
              <img
                src={logoFull}
                alt="AI Interview Platform"
                className="brand__logo"
                width={611}
                height={120}
              />
            </button>

            <nav className="app-nav" aria-label="Primary">
              {NAV_ITEMS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={view === item.id ? "is-active" : ""}
                  aria-current={view === item.id ? "page" : undefined}
                  disabled={!profile}
                  onClick={() => handleNavigate(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </nav>

            <div className="app-header__actions">
              {isDemo && <span className="badge badge--demo">Demo data</span>}
              {profile && (
                <button
                  type="button"
                  className="btn btn--ghost btn--small"
                  onClick={handleReset}
                >
                  <RotateCcwIcon size={14} />
                  Start over
                </button>
              )}
            </div>
          </div>
        </header>
      )}

      <main className="app-main">
        <div key={view} className={isLanding ? undefined : "view-transition"}>
          {view === "landing" && (
            <LandingPage
              onProfileParsed={handleProfileParsed}
              onLoadDemo={handleLoadDemo}
            />
          )}

          {view === "profile" && (
            <ProfileHub
              profile={profile}
              onChange={setProfile}
              isDemo={isDemo}
              onNavigate={handleNavigate}
            />
          )}

          {view === "match" && (
            <MatchPage
              profile={profile}
              jobDescription={jobDescription}
              onJobDescriptionChange={setJobDescription}
              onNavigate={handleNavigate}
            />
          )}

          {view === "improve" && (
            <ImprovePage
              profile={profile}
              jobDescription={jobDescription}
              onJobDescriptionChange={setJobDescription}
              onApplySuggestion={setProfile}
            />
          )}

          {view === "preview" && <PreviewPage profile={profile} />}

          {view === "interview" && (
            <InterviewPage
              profile={profile}
              jobDescription={jobDescription}
            />
          )}
        </div>
      </main>

      {!isLanding && (
        <footer className="app-footer">
          Session data stays in this tab. AI output requires review. Interview
          sessions are temporary.
        </footer>
      )}
    </div>
  );
}

export default App;
