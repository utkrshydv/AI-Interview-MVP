export const DEMO_PROFILE = {
  name: "Jordan Taylor",
  email: "jordan.taylor@example.com",
  phone: "555-0100",
  links: [
    {
      type: "linkedin",
      url: "https://www.linkedin.com/in/jordan-taylor-demo",
    },
    {
      type: "github",
      url: "https://github.com/jordan-taylor-demo",
    },
    {
      type: "portfolio",
      url: "https://jordan-taylor-demo.vercel.app",
    },
  ],
  summary:
    "Computer science student focused on backend development and reliable web services, with project experience building Python APIs, relational data models, and automated tests.",
  skills: [
    "Python",
    "FastAPI",
    "SQL",
    "PostgreSQL",
    "REST APIs",
    "Git",
    "Docker",
    "JavaScript",
    "React",
    "Unit Testing",
  ],
  experience: [
    {
      title: "Software Engineering Intern",
      company: "Northwind Labs (synthetic)",
      start_date: "May 2025",
      end_date: "Aug 2025",
      bullets: [
        "Built internal REST endpoints with FastAPI for a reporting dashboard used by the operations team.",
        "Wrote unit tests for invoice-processing services and fixed validation bugs found during code review.",
        "Documented API setup steps so new interns could run the service locally.",
      ],
    },
    {
      title: "Teaching Assistant, Data Structures",
      company: "State University (synthetic)",
      start_date: "Sep 2024",
      end_date: "Dec 2024",
      bullets: [
        "Held weekly lab sessions covering lists, trees, hash tables, and algorithm complexity.",
        "Reviewed student code submissions and explained debugging strategies during office hours.",
      ],
    },
  ],
  education: [
    {
      education_level: "graduation",
      degree: "B.S. Computer Science",
      institution: "State University (synthetic)",
      start_year: "2022",
      end_year: "2026",
      cgpa: "3.8/4.0",
      school_class: "",
      passing_year: "",
      marks: "",
      board: "",
    },
  ],
  projects: [
    {
      name: "Recipe Box API",
      description:
        "A REST service for storing recipes, ingredients, and meal plans with user-owned collections.\nDesigned normalized tables for recipes and ingredients with foreign keys and indexes.\nAdded request validation and integration tests for create, update, and search endpoints.\nContainerized the API and database for local development with Docker Compose.",
      tech: ["Python", "FastAPI", "PostgreSQL", "Docker"],
    },
    {
      name: "Study Group Scheduler",
      description:
        "A small React application for coordinating study sessions across class groups.\nImplemented forms for creating sessions and showing availability conflicts.\nConnected the interface to a mock REST API and handled loading and error states.",
      tech: ["React", "JavaScript", "REST APIs"],
    },
  ],
  certifications: ["Meta Back-End Developer Professional Certificate (in progress)"],
};
