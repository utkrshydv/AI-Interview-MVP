import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import App from "./App";

describe("App shell", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
  });

  test("shows the landing page and loads the synthetic demo profile", () => {
    render(<App />);

    expect(
      screen.getByRole("heading", { name: /prepare for your next role/i })
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: /try synthetic demo resume/i })
    );

    expect(
      screen.getByRole("heading", { name: /review your profile/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/synthetic demo data/i)).toBeInTheDocument();
    expect(screen.getByLabelText("Full name")).toHaveValue("Jordan Taylor");

    const stored = JSON.parse(
      window.sessionStorage.getItem("ai_interview_profile")
    );
    expect(stored.name).toBe("Jordan Taylor");
  });

  test("navigates between tools and resets the session", () => {
    render(<App />);

    fireEvent.click(
      screen.getByRole("button", { name: /try synthetic demo resume/i })
    );
    fireEvent.click(screen.getByRole("button", { name: "Match" }));

    expect(
      screen.getByRole("heading", { name: /compare your resume/i })
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Improve" }));
    expect(
      screen.getByRole("heading", { name: /improve your resume/i })
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Preview" }));
    expect(
      screen.getByRole("heading", { name: /preview your resume/i })
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Interview" }));
    expect(
      screen.getByRole("heading", { name: /practice interview/i })
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /start over/i }));
    expect(
      screen.getByRole("heading", { name: /prepare for your next role/i })
    ).toBeInTheDocument();
    expect(
      window.sessionStorage.getItem("ai_interview_profile")
    ).toBeNull();
  });
});
