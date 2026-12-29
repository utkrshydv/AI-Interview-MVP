import { render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import EvaluationReport from "../components/EvaluationReport";

describe("EvaluationReport", () => {
  test("renders score, strong answers, feedback, and question feedback", () => {
    render(
      <EvaluationReport
        report={{
          score: "80%",
          correct_answer: 4,
          improvment_area: [
            "Elaborate on system design trade-offs.",
            "Include concrete latency metrics.",
          ],
          summary: "Strong practice run.",
          question_feedback: [
            {
              question: "Explain REST.",
              answer_summary: "Described resources and verbs.",
              feedback: "Clear explanation; add caching details.",
              sampleAnswer: "REST models resources accessed with standard HTTP verbs.",
            },
          ],
        }}
      />
    );

    expect(screen.getByText("80%")).toBeInTheDocument();
    expect(screen.getByText("4")).toBeInTheDocument();
    expect(
      screen.getByText("Elaborate on system design trade-offs.")
    ).toBeInTheDocument();
    expect(screen.getByText(/not a measure of employability/i)).toBeInTheDocument();
    expect(screen.getByText("Explain REST.")).toBeInTheDocument();
    expect(
      screen.getByText(/REST models resources accessed with standard HTTP verbs/i)
    ).toBeInTheDocument();
  });

  test("renders loading text when report is missing", () => {
    render(<EvaluationReport report={null} />);

    expect(screen.getAllByText("Loading…")).toHaveLength(2);
  });

  test("color-codes answered and skipped question cards", () => {
    render(
      <EvaluationReport
        questionHistory={[
          { question: "Explain REST.", status: "answered" },
          { question: "Explain Docker.", status: "skipped" },
        ]}
        report={{
          score: "50%",
          correct_answer: 1,
          improvment_area: ["Review Docker basics."],
          question_feedback: [
            {
              question: "Explain REST.",
              answer_summary: "Described HTTP verbs.",
              feedback: "Good answer.",
            },
            {
              question: "Explain Docker.",
              answer_summary: "Skipped.",
              feedback: "Try explaining containers next time.",
            },
          ],
        }}
      />
    );

    const restCard = screen.getByText("Explain REST.").closest("article");
    const dockerCard = screen.getByText("Explain Docker.").closest("article");
    expect(restCard).toHaveClass("is-answered");
    expect(dockerCard).toHaveClass("is-skipped");
  });
});
