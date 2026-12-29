export const DEMO_PROFILE = {
  name: "Utkarsh Yadav",
  email: "utkrshydv.jobs@gmail.com",
  phone: "+91 1234567890",
  links: [
    {
      type: "github",
      url: "https://github.com/utkrshydv",
    },
  ],
  summary:
    "Computer Science undergraduate (CGPA: 9.33) focused on building Python and React applications. Hands-on experience designing async FastAPI services, structuring backend systems into API, service, and data layers, and developing recommendation and ML pipelines. Emphasises automated testing, edge-case handling, maintainable APIs, and clear technical documentation.",
  skills: [
    "Python",
    "JavaScript",
    "SQL",
    "FastAPI",
    "Pydantic",
    "Node.js",
    "Express.js",
    "REST APIs",
    "Asynchronous programming",
    "React.js",
    "Vite",
    "HTML",
    "CSS",
    "MongoDB",
    "MySQL",
    "pandas",
    "NumPy",
    "SciPy",
    "scikit-learn",
    "PyTorch",
    "Hugging Face",
    "pytest",
    "pytest-asyncio",
    "HTTPX",
    "Git",
    "Docker",
    "Docker Compose",
    "Linux",
    "API documentation",
  ],
  experience: [
    {
      title: "Backend Engineering Intern",
      company: "Example Tech Labs",
      start_date: "May 2025",
      end_date: "Jul 2025",
      bullets: [
        "Built and maintained async FastAPI endpoints backed by MongoDB and Pydantic v2 validation.",
        "Added automated pytest and pytest-asyncio regression tests for core API workflows.",
        "Containerised local development services using Docker and Docker Compose.",
      ],
    },
    {
      title: "Undergraduate Research Assistant — ML Systems",
      company: "KIIT AI Study Group",
      start_date: "Jan 2025",
      end_date: "Apr 2025",
      bullets: [
        "Evaluated content-based and collaborative ranking baselines using offline validation splits.",
        "Documented data preprocessing pipelines and reproducible experiment scripts.",
      ],
    },
  ],
  education: [
    {
      education_level: "graduation",
      degree: "B.Tech in Computer Science Engineering",
      institution: "Kalinga Institute of Industrial Technology",
      start_year: "2023",
      end_year: "2027",
      cgpa: "9.33",
      school_class: "",
      passing_year: "",
      marks: "",
      board: "",
      details:
        "Relevant Coursework: Data Structures and Algorithms, Object-Oriented Programming, Database Management Systems, Operating Systems, Computer Networks",
    },
  ],
  projects: [
    {
      name: "Fashion Commerce Backend",
      description:
        "Built an async FastAPI backend for product catalog, full-text search, inventory, carts, and order management, backed by MongoDB and Pydantic v2.\nApplied layered architecture separating HTTP routes, business services, and repository-level database access.\nImplemented scheduled async jobs for low-stock alerts and automatic cancellation of stale unpaid orders.\nWrote 296 unit and integration tests with pytest and pytest-asyncio; project README reports 89% coverage.\nContainerised the API and MongoDB using a multi-stage Docker build and Docker Compose.",
      tech: ["Python", "FastAPI", "MongoDB", "pytest", "Docker"],
    },
    {
      name: "Personalised Product Recommendation Engine",
      description:
        "Developed a recommendation service combining content-based filtering, item-item collaborative filtering, Truncated SVD, and popularity baselines.\nBuilt hybrid ranking with Reciprocal Rank Fusion and score blending, plus live user-profile updates from interaction events.\nImplemented time-aware offline evaluation, ranking metrics, and validation-based fusion-weight tuning to guard against temporal data leakage.\nAdded 184 tests covering ranking invariants, temporal splits, storage contracts, and end-to-end API behaviour.",
      tech: ["Python", "FastAPI", "scikit-learn", "SciPy", "MongoDB"],
    },
    {
      name: "NewsPortal – AI-Powered News Aggregation and Verification",
      description:
        "Built a multi-service news platform with React frontend, Express API, MongoDB persistence, and a separate FastAPI ML service.\nImplemented personalised news discovery using user preferences and reading interactions, alongside bookmarks and reading history.\nIntegrated dataset-specific ML ensembles and DistilBERT inference with external fact-check and web-evidence retrieval workflows.",
      tech: ["React", "FastAPI", "Node.js", "MongoDB"],
    },
  ],
  certifications: [
    {
      name: "DeepLearning.AI — Building Systems with LLMs",
      url: "https://example.com/certificates/llm-systems",
    },
    {
      name: "Docker & Container Fundamentals",
      url: "",
    },
  ],
};
