export const PRINT_STYLES = `
@page {
  size: A4 portrait;
  margin: 12mm 14mm;
}

* {
  box-sizing: border-box;
}

html,
body {
  margin: 0;
  padding: 0;
  background: #ffffff;
  color: #000000;
}

body {
  font-family: Arial, Helvetica, "Segoe UI", sans-serif;
  font-size: 10pt;
  line-height: 1.38;
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
}

.resume-sheet {
  width: 100%;
  max-width: none;
  min-height: 0;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 0;
  box-shadow: none;
  color: #000000;
  line-height: 1.38;
}

.resume-header {
  text-align: center;
  border-bottom: 1.5pt solid #000000;
  padding-bottom: 6pt;
  margin: 0 0 10pt;
  break-inside: avoid;
  page-break-inside: avoid;
}

.resume-header h1 {
  font-size: 22pt;
  line-height: 1.15;
  letter-spacing: 0.2pt;
  margin: 0 0 4pt;
}

.resume-contact {
  display: flex;
  justify-content: center;
  flex-wrap: wrap;
  gap: 2pt 9pt;
  font-size: 9pt;
  line-height: 1.35;
  color: #000000;
}

.resume-contact span,
.resume-contact a {
  white-space: normal;
  overflow-wrap: anywhere;
}

.resume-contact a {
  color: #000000;
  text-decoration: none;
}

.resume-section {
  margin: 0 0 10pt;
  break-inside: auto;
}

.resume-section:last-child {
  margin-bottom: 0;
}

.resume-section h2 {
  font-size: 10.5pt;
  line-height: 1.2;
  text-transform: uppercase;
  letter-spacing: 0.8pt;
  border-bottom: 0.75pt solid #000000;
  padding-bottom: 2pt;
  margin: 0 0 5pt;
  break-after: avoid;
  page-break-after: avoid;
}

.resume-section p {
  font-size: 10pt;
  margin: 0 0 3pt;
  white-space: pre-wrap;
  orphans: 3;
  widows: 3;
}

.resume-entry {
  margin: 0 0 7pt;
  break-inside: avoid;
  page-break-inside: avoid;
}

.resume-entry:last-child {
  margin-bottom: 0;
}

.resume-entry__header {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: baseline;
  gap: 8pt;
  margin: 0 0 2pt;
  break-after: avoid;
  page-break-after: avoid;
}

.resume-entry__header strong {
  font-size: 10pt;
  font-weight: 700;
}

.resume-entry__dates {
  font-size: 9pt;
  color: #000000;
  white-space: nowrap;
  text-align: right;
}

.resume-bullets {
  list-style: disc outside;
  margin: 1pt 0 0;
  padding-left: 14pt;
  font-size: 9.5pt;
}

.resume-bullets li {
  margin: 0 0 1.5pt;
  orphans: 2;
  widows: 2;
  break-inside: avoid;
  page-break-inside: avoid;
}
`;

const escapeHtml = (value) =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

export const buildPrintDocument = (markup, title = "Resume") => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(title)}</title>
<style>
${PRINT_STYLES}
</style>
</head>
<body>
${markup}
</body>
</html>`;

export const printResumeElement = (element, title = "Resume") => {
  if (!element || typeof document === "undefined") {
    return false;
  }

  document
    .querySelectorAll('iframe[data-resume-print-frame="true"]')
    .forEach((existingFrame) => existingFrame.remove());

  const iframe = document.createElement("iframe");
  iframe.dataset.resumePrintFrame = "true";
  iframe.setAttribute("aria-hidden", "true");
  iframe.setAttribute("tabindex", "-1");
  iframe.title = "Resume print frame";
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  iframe.style.opacity = "0";
  iframe.style.pointerEvents = "none";
  document.body.appendChild(iframe);

  const frameDocument = iframe.contentDocument;
  const frameWindow = iframe.contentWindow;
  if (!frameDocument || !frameWindow) {
    iframe.remove();
    return false;
  }

  frameDocument.open();
  frameDocument.write(buildPrintDocument(element.outerHTML, title));
  frameDocument.close();

  let cleanedUp = false;
  const cleanup = () => {
    if (cleanedUp) {
      return;
    }
    cleanedUp = true;
    window.setTimeout(() => iframe.remove(), 0);
  };
  frameWindow.addEventListener("afterprint", cleanup, { once: true });

  window.setTimeout(() => {
    try {
      frameWindow.focus();
      frameWindow.print();
    } catch (error) {
      cleanup();
      window.print();
    }
  }, 100);
  return true;
};
