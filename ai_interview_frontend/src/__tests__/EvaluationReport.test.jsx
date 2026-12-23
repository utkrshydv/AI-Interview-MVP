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

  test("renders fallback values when report is missing", () => {
    render(<EvaluationReport report={null} />);

    expect(screen.getAllByText("N/A")).toHaveLength(2);
  });
});
