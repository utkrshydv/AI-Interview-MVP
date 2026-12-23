import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, test } from "vitest";
import ProfileReview from "../components/ProfileReview";
import { createEmptyProfile } from "../utils/profile";

const Wrapper = ({ initial }) => {
  const [profile, setProfile] = useState(initial);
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

  test("adds and removes experience entries", () => {
    render(<Wrapper initial={createEmptyProfile()} />);

    fireEvent.click(screen.getByRole("button", { name: /add experience/i }));
    expect(screen.getByLabelText("Experience 1 title")).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: /remove experience 1/i })
    );
    expect(screen.queryByLabelText("Experience 1 title")).not.toBeInTheDocument();
  });
});
