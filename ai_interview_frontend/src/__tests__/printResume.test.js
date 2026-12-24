import { describe, expect, test } from "vitest";
import { buildPrintDocument, printResumeElement } from "../utils/printResume";

describe("printResume", () => {
  test("builds an isolated A4 print document with the resume markup", () => {
    const html = buildPrintDocument(
      '<article class="resume-sheet"><h1>Jordan Taylor</h1></article>',
      'Jane <Doe> & "Co"'
    );

    expect(html).toContain("<!doctype html>");
    expect(html).toContain(
      "<title>Jane &lt;Doe&gt; &amp; &quot;Co&quot;</title>"
    );
    expect(html).toContain("@page");
    expect(html).toContain("size: A4 portrait");
    expect(html).toContain("margin: 12mm 14mm");
    expect(html).toContain(
      '<article class="resume-sheet"><h1>Jordan Taylor</h1></article>'
    );
    expect(html).toContain("font-size: 10pt");
  });

  test("returns false when there is no resume element to print", () => {
    expect(printResumeElement(null)).toBe(false);
  });
});
