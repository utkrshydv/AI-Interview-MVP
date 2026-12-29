import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import LandingPage from "../pages/LandingPage";
import { parseResumePdf } from "../services/resumeApi";

vi.mock("../services/resumeApi", () => ({
  parseResumePdf: vi.fn(),
}));

const makePdfFile = (name = "resume.pdf") =>
  new File(["%PDF-1.4"], name, { type: "application/pdf" });

describe("LandingPage", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  test("loads the demo without calling the parse API", () => {
    const onLoadDemo = vi.fn();
    render(
      <LandingPage onProfileParsed={vi.fn()} onLoadDemo={onLoadDemo} />
    );

    const demoButtons = screen.getAllByRole("button", {
      name: /explore with synthetic demo data/i,
    });
    fireEvent.click(demoButtons[0]);

    expect(onLoadDemo).toHaveBeenCalledTimes(1);
    expect(parseResumePdf).not.toHaveBeenCalled();
  });

  test("rejects non-PDF uploads", async () => {
    render(<LandingPage onProfileParsed={vi.fn()} onLoadDemo={vi.fn()} />);

    const txtFile = new File(["hello"], "resume.txt", { type: "text/plain" });
    fireEvent.change(screen.getByLabelText("Resume PDF"), {
      target: { files: [txtFile] },
    });

    expect(await screen.findByRole("alert")).toHaveTextContent(
      /only pdf files are allowed/i
    );
    expect(parseResumePdf).not.toHaveBeenCalled();
  });

  test("parses a selected PDF and passes the normalized profile", async () => {
    const onProfileParsed = vi.fn();
    parseResumePdf.mockResolvedValueOnce({ name: "Jane Doe", skills: ["Python"] });

    render(
      <LandingPage onProfileParsed={onProfileParsed} onLoadDemo={vi.fn()} />
    );

    const pdfFile = makePdfFile();
    fireEvent.change(screen.getByLabelText("Resume PDF"), {
      target: { files: [pdfFile] },
    });
    expect(screen.getByText(/selected: resume.pdf/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /^parse resume$/i }));

    await waitFor(() => {
      expect(parseResumePdf).toHaveBeenCalledWith(pdfFile);
    });
    expect(onProfileParsed).toHaveBeenCalledWith(
      expect.objectContaining({ name: "Jane Doe", skills: ["Python"] })
    );
  });

  test("shows a clear error when parsing fails", async () => {
    parseResumePdf.mockRejectedValueOnce(
      new Error("No readable text could be extracted from this PDF.")
    );

    render(<LandingPage onProfileParsed={vi.fn()} onLoadDemo={vi.fn()} />);

    fireEvent.change(screen.getByLabelText("Resume PDF"), {
      target: { files: [makePdfFile()] },
    });
    fireEvent.click(screen.getByRole("button", { name: /^parse resume$/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      /no readable text could be extracted/i
    );
  });

  test("switches workspace explorer tabs", () => {
    render(<LandingPage onProfileParsed={vi.fn()} onLoadDemo={vi.fn()} />);

    fireEvent.click(screen.getByRole("tab", { name: /improve/i }));
    expect(
      screen.getByRole("heading", { name: /before-and-after clarity/i })
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: /preview/i }));
    expect(
      screen.getByRole("heading", { name: /clean, ats-ready output/i })
    ).toBeInTheDocument();
  });
});
