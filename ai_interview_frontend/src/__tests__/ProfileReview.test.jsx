import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, test } from "vitest";
import ProfileReview from "../components/ProfileReview";
import { createEmptyProfile, normalizeProfile } from "../utils/profile";

const Wrapper = ({ initial }) => {
  const [profile, setProfile] = useState(() => normalizeProfile(initial));
  return <ProfileReview profile={profile} onChange={setProfile} />;
};

describe("ProfileReview", () => {
  test("edits basic fields and list values", () => {
    const initial = {
      ...createEmptyProfile(),
      name: "Jordan Taylor",
      skills: ["Python"],
    };
    render(<Wrapper initial={initial} />);

    const nameInput = screen.getByLabelText("Full name");
    fireEvent.change(nameInput, { target: { value: "Jordan T." } });
    expect(nameInput).toHaveValue("Jordan T.");

    const skillsInput = screen.getByLabelText("Skills (comma-separated)");
    fireEvent.change(skillsInput, { target: { value: "Python, SQL" } });
    expect(skillsInput).toHaveValue("Python, SQL");
  });

  test("adds new experience entries at the top and removes them", () => {
    const initial = {
      ...createEmptyProfile(),
      experience: [
        {
          title: "Existing role",
          company: "Acme",
          start_date: "2024",
          end_date: "2025",
          bullets: [],
        },
      ],
    };
    render(<Wrapper initial={initial} />);

    fireEvent.click(screen.getByRole("button", { name: /add experience/i }));
    const titles = screen.getAllByLabelText(/Experience \d+ title/i);
    expect(titles).toHaveLength(2);
    expect(titles[0]).toHaveValue("");
    expect(titles[1]).toHaveValue("Existing role");

    fireEvent.click(
      screen.getByRole("button", { name: /remove experience 1/i })
    );
    expect(screen.getAllByLabelText(/Experience \d+ title/i)).toHaveLength(1);
    expect(screen.getByLabelText("Experience 1 title")).toHaveValue(
      "Existing role"
    );
  });

  test("combines project description and bullets into one field", () => {
    const initial = {
      ...createEmptyProfile(),
      projects: [
        {
          name: "Demo API",
          description: "Builds APIs.",
          tech: ["Python"],
          bullets: ["Added tests.", "Wrote docs."],
        },
      ],
    };
    render(<Wrapper initial={initial} />);

    expect(screen.queryByLabelText(/bullets/i)).not.toBeInTheDocument();
    expect(screen.getByLabelText("Project 1 description")).toHaveValue(
      "Builds APIs.\nAdded tests.\nWrote docs."
    );

    fireEvent.change(screen.getByLabelText("Project 1 description"), {
      target: { value: "Combined project description" },
    });
    expect(screen.getByLabelText("Project 1 description")).toHaveValue(
      "Combined project description"
    );
  });

  test("shows college fields by default and switches to school fields", () => {
    render(<Wrapper initial={createEmptyProfile()} />);

    fireEvent.click(screen.getByRole("button", { name: /add education/i }));

    expect(screen.getByLabelText("Education 1 degree")).toBeInTheDocument();
    expect(
      screen.getByLabelText("Education 1 institution name")
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Education 1 start year")).toBeInTheDocument();
    expect(screen.getByLabelText("Education 1 end year")).toBeInTheDocument();
    expect(screen.getByLabelText("Education 1 CGPA")).toBeInTheDocument();
    expect(
      screen.queryByLabelText("Education 1 education board")
    ).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Education 1 level"), {
      target: { value: "school" },
    });

    expect(screen.getByLabelText("Education 1 school name")).toBeInTheDocument();
    expect(screen.getByLabelText("Education 1 class")).toBeInTheDocument();
    expect(
      screen.getByLabelText("Education 1 year of passing")
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Education 1 marks")).toBeInTheDocument();
    expect(
      screen.getByLabelText("Education 1 education board")
    ).toBeInTheDocument();
    expect(screen.queryByLabelText("Education 1 degree")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Education 1 CGPA")).not.toBeInTheDocument();
  });

  test("adds, displays, and removes certifications with optional links", () => {
    render(<Wrapper initial={createEmptyProfile()} />);

    expect(
      screen.getByText(/no certifications found in your resume/i)
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Certificate name"), {
      target: { value: "AWS Cloud Practitioner" },
    });
    fireEvent.change(screen.getByLabelText("Certificate link (optional)"), {
      target: { value: "https://example.com/aws-cert" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: /add certification/i })
    );

    expect(screen.getByText("AWS Cloud Practitioner")).toBeInTheDocument();
    const link = screen.getByRole("link", { name: /view credential/i });
    expect(link).toHaveAttribute("href", "https://example.com/aws-cert");

    fireEvent.click(
      screen.getByRole("button", { name: /remove certification 1/i })
    );
    expect(
      screen.queryByText("AWS Cloud Practitioner")
    ).not.toBeInTheDocument();
  });
});
