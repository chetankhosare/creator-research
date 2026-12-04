/**
 * Creator Research publication document engine.
 *
 * - Builds a branded publication PDF: cover/metadata page + manuscript content.
 * - PDF submissions preserve their original pages (a branded cover and running
 *   header/footer are added around them, the original is never overwritten).
 * - DOCX submissions are typeset into the Creator Research academic layout.
 * - Generates publication certificates.
 */

import {
  PDFDocument,
  type PDFFont,
  type PDFPage,
  StandardFonts,
  degrees,
  rgb,
  type RGB,
} from "pdf-lib";
import mammoth from "mammoth";

const PAGE: [number, number] = [595.28, 841.89]; // A4 portrait
const LANDSCAPE: [number, number] = [841.89, 595.28]; // A4 landscape

type Fonts = {
  serif: PDFFont;
  serifBold: PDFFont;
  serifItalic: PDFFont;
  sans: PDFFont;
  sansBold: PDFFont;
};

type Palette = {
  primary: RGB;
  accent: RGB;
  ink: RGB;
  muted: RGB;
  line: RGB;
  soft: RGB;
};

export type PublicationAuthor = {
  fullName: string;
  email: string;
  institution: string;
  department: string | null;
  country: string;
  isCorresponding: boolean;
};

export type PublicationTemplateData = {
  headerText: string;
  footerText: string;
  primaryColor: string;
  accentColor: string;
};

export type PublicationDocumentInput = {
  paper: {
    paperId: string;
    title: string;
    abstract: string;
    keywords: string[];
    subject: string;
    researchType: string;
    categoryName: string;
    authors: PublicationAuthor[];
  };
  publication: {
    date: Date;
    volumeNumber: number;
    volumeYear: number;
    issueNumber: number;
    pageStart: number | null;
    pageEnd: number | null;
  };
  template: PublicationTemplateData | null;
  original?: { buffer: Buffer; mimeType: string } | null;
  originalText?: string | null;
  preview?: boolean;
};

function hexToRgb(hex: string | undefined, fallback: RGB): RGB {
  if (!hex) return fallback;
  const match = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex.trim());
  if (!match) return fallback;
  return rgb(
    parseInt(match[1]!, 16) / 255,
    parseInt(match[2]!, 16) / 255,
    parseInt(match[3]!, 16) / 255,
  );
}

/** Standard PDF fonts use WinAnsi: replace characters they cannot encode. */
function pdfSafe(text: string) {
  return text
    .replace(/\r\n/g, "\n")
    .replace(/\t/g, "    ")
    .replace(
      /[^\x20-\x7E\u00A0-\u00FF\u2013\u2014\u2018\u2019\u201C\u201D\u2022\u2026\n]/g,
      "?",
    )
    .trimEnd();
}

function wrapText(
  font: PDFFont,
  text: string,
  size: number,
  maxWidth: number,
): string[] {
  const lines: string[] = [];
  for (const paragraph of pdfSafe(text).split("\n")) {
    const words = paragraph.split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      lines.push("");
      continue;
    }
    let line = "";
    for (const word of words) {
      const candidate = line ? `${line} ${word}` : word;
      if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
        line = candidate;
        continue;
      }
      if (line) lines.push(line);
      let chunk = word;
      while (font.widthOfTextAtSize(chunk, size) > maxWidth && chunk.length > 1) {
        let cut = chunk.length;
        while (
          cut > 1 &&
          font.widthOfTextAtSize(chunk.slice(0, cut), size) > maxWidth
        ) {
          cut -= 1;
        }
        lines.push(chunk.slice(0, cut));
        chunk = chunk.slice(cut);
      }
      line = chunk;
    }
    if (line) lines.push(line);
  }
  return lines;
}

function drawCentered(
  page: PDFPage,
  text: string,
  y: number,
  size: number,
  font: PDFFont,
  color: RGB,
) {
  const width = font.widthOfTextAtSize(pdfSafe(text), size);
  page.drawText(pdfSafe(text), {
    x: (page.getWidth() - width) / 2,
    y,
    size,
    font,
    color,
  });
}

function superscript(index: number) {
  const map = ["⁰", "¹", "²", "³", "⁴", "⁵", "⁶", "⁷", "⁸", "⁹"];
  return String(index)
    .split("")
    .map((digit) => map[Number(digit)] ?? "")
    .join("");
}

class Writer {
  page!: PDFPage;
  y = 0;
  readonly marginX = 58;
  readonly marginTop = 76;
  readonly marginBottom = 64;

  constructor(
    readonly doc: PDFDocument,
    readonly fonts: Fonts,
    private colors: Palette,
    private headerText: string,
    private paperId: string,
  ) {}

  get contentWidth() {
    return this.page.getWidth() - this.marginX * 2;
  }

  newPage() {
    this.page = this.doc.addPage(PAGE);
    const height = this.page.getHeight();
    // running header band
    this.page.drawRectangle({
      x: 0,
      y: height - 26,
      width: this.page.getWidth(),
      height: 26,
      color: this.colors.primary,
    });
    this.page.drawText(pdfSafe(this.headerText.toUpperCase()), {
      x: this.marginX,
      y: height - 17,
      size: 6.5,
      font: this.fonts.sans,
      color: rgb(1, 1, 1),
    });
    const idWidth = this.fonts.sans.widthOfTextAtSize(this.paperId, 6.5);
    this.page.drawText(this.paperId, {
      x: this.page.getWidth() - this.marginX - idWidth,
      y: height - 17,
      size: 6.5,
      font: this.fonts.sans,
      color: rgb(1, 1, 1),
    });
    this.y = height - this.marginTop;
  }

  ensure(height: number) {
    if (this.y - height < this.marginBottom) this.newPage();
  }

  para(
    text: string,
    options: {
      font?: PDFFont;
      size?: number;
      lineHeight?: number;
      color?: RGB;
      spaceAfter?: number;
      align?: "left" | "center";
    } = {},
  ) {
    const font = options.font ?? this.fonts.serif;
    const size = options.size ?? 10;
    const lineHeight = options.lineHeight ?? size * 1.5;
    const color = options.color ?? this.colors.ink;
    const lines = wrapText(font, text, size, this.contentWidth);
    for (const line of lines) {
      this.ensure(lineHeight);
      const lineWidth = font.widthOfTextAtSize(line, size);
      const x =
        options.align === "center"
          ? this.marginX + (this.contentWidth - lineWidth) / 2
          : this.marginX;
      this.page.drawText(line, { x, y: this.y - size, size, font, color });
      this.y -= lineHeight;
    }
    this.y -= options.spaceAfter ?? 0;
  }

  heading(text: string) {
    this.ensure(72);
    this.y -= 10;
    this.page.drawText(pdfSafe(text.toUpperCase()), {
      x: this.marginX,
      y: this.y - 11,
      size: 11,
      font: this.fonts.serifBold,
      color: this.colors.primary,
    });
    this.y -= 18;
    this.page.drawLine({
      start: { x: this.marginX, y: this.y },
      end: { x: this.marginX + this.contentWidth, y: this.y },
      thickness: 0.8,
      color: this.colors.accent,
    });
    this.y -= 14;
  }

  rule(thickness = 0.5, color?: RGB) {
    this.ensure(12);
    this.page.drawLine({
      start: { x: this.marginX, y: this.y },
      end: { x: this.marginX + this.contentWidth, y: this.y },
      thickness,
      color: color ?? this.colors.line,
    });
    this.y -= 12;
  }

  spacer(height: number) {
    this.y -= height;
  }

  table(rows: [string, string][]) {
    const labelWidth = 130;
    const rowHeight = 24;
    for (const [label, value] of rows) {
      this.ensure(rowHeight + 4);
      this.page.drawRectangle({
        x: this.marginX,
        y: this.y - rowHeight,
        width: labelWidth,
        height: rowHeight,
        color: this.colors.soft,
      });
      this.page.drawText(pdfSafe(label), {
        x: this.marginX + 10,
        y: this.y - 16,
        size: 7.5,
        font: this.fonts.sansBold,
        color: this.colors.muted,
      });
      const valueLines = wrapText(
        this.fonts.serif,
        value,
        9,
        this.contentWidth - labelWidth - 20,
      );
      this.page.drawText(valueLines[0] ?? "", {
        x: this.marginX + labelWidth + 10,
        y: this.y - 16,
        size: 9,
        font: this.fonts.serif,
        color: this.colors.ink,
      });
      this.page.drawLine({
        start: { x: this.marginX, y: this.y - rowHeight },
        end: { x: this.marginX + this.contentWidth, y: this.y - rowHeight },
        thickness: 0.5,
        color: this.colors.line,
      });
      this.y -= rowHeight;
    }
    this.y -= 8;
  }
}

/* -------------------------------------------------------------------------- */
/* Cover page                                                                 */
/* -------------------------------------------------------------------------- */

function drawCover(
  doc: PDFDocument,
  page: PDFPage,
  fonts: Fonts,
  colors: Palette,
  input: PublicationDocumentInput,
) {
  const { paper, publication } = input;
  const width = page.getWidth();
  const height = page.getHeight();
  const margin = 54;
  const contentWidth = width - margin * 2;

  // Brand band
  page.drawRectangle({
    x: 0,
    y: height - 122,
    width,
    height: 122,
    color: colors.primary,
  });
  page.drawRectangle({
    x: 0,
    y: height - 126,
    width,
    height: 4,
    color: colors.accent,
  });

  page.drawText("CREATOR RESEARCH", {
    x: margin,
    y: height - 66,
    size: 24,
    font: fonts.serifBold,
    color: rgb(1, 1, 1),
  });
  page.drawText("RESEARCH PUBLICATION  ·  DIGITAL RESEARCH LIBRARY", {
    x: margin,
    y: height - 84,
    size: 7.5,
    font: fonts.sans,
    color: rgb(0.72, 0.8, 0.89),
  });

  const idLabel = "REGISTRATION ID";
  const idLabelWidth = fonts.sans.widthOfTextAtSize(idLabel, 7);
  page.drawText(idLabel, {
    x: width - margin - idLabelWidth,
    y: height - 60,
    size: 7,
    font: fonts.sans,
    color: rgb(0.72, 0.8, 0.89),
  });
  const idWidth = fonts.sansBold.widthOfTextAtSize(paper.paperId, 12);
  page.drawText(pdfSafe(paper.paperId), {
    x: width - margin - idWidth,
    y: height - 78,
    size: 12,
    font: fonts.sansBold,
    color: rgb(1, 1, 1),
  });

  let y = height - 170;

  page.drawText(`${paper.categoryName.toUpperCase()}  ·  ${paper.researchType.toUpperCase()}`, {
    x: margin,
    y,
    size: 7.5,
    font: fonts.sansBold,
    color: colors.accent,
  });
  y -= 22;

  // Title
  let titleSize = 23;
  let titleLines = wrapText(fonts.serifBold, paper.title, titleSize, contentWidth);
  if (titleLines.length > 3) {
    titleSize = 19;
    titleLines = wrapText(fonts.serifBold, paper.title, titleSize, contentWidth);
  }
  if (titleLines.length > 6) {
    titleSize = 16;
    titleLines = wrapText(fonts.serifBold, paper.title, titleSize, contentWidth);
  }
  const titleLineHeight = titleSize * 1.22;
  for (const line of titleLines.slice(0, 9)) {
    page.drawText(line, {
      x: margin,
      y: y - titleSize,
      size: titleSize,
      font: fonts.serifBold,
      color: colors.primary,
      lineHeight: titleLineHeight,
    });
    y -= titleLineHeight;
  }
  y -= 12;

  // Authors with affiliation superscripts
  const affiliations: { key: string; label: string; index: number }[] = [];
  const authorLabels = paper.authors.map((author) => {
    const key = `${author.institution}|${author.department ?? ""}|${author.country}`;
    let entry = affiliations.find((item) => item.key === key);
    if (!entry) {
      entry = {
        key,
        label: [author.department, author.institution, author.country]
          .filter(Boolean)
          .join(", "),
        index: affiliations.length + 1,
      };
      affiliations.push(entry);
    }
    return `${author.fullName}${superscript(entry.index)}`;
  });

  const authorLines = wrapText(fonts.serif, authorLabels.join(", "), 10.5, contentWidth);
  for (const line of authorLines.slice(0, 4)) {
    page.drawText(line, {
      x: margin,
      y: y - 10.5,
      size: 10.5,
      font: fonts.serif,
      color: colors.ink,
    });
    y -= 14;
  }
  y -= 4;

  for (const affiliation of affiliations.slice(0, 8)) {
    const lines = wrapText(
      fonts.sans,
      `${superscript(affiliation.index)} ${affiliation.label}`,
      7.5,
      contentWidth,
    );
    for (const line of lines.slice(0, 2)) {
      page.drawText(line, {
        x: margin,
        y: y - 7.5,
        size: 7.5,
        font: fonts.sans,
        color: colors.muted,
      });
      y -= 10;
    }
  }

  const corresponding = paper.authors.find((author) => author.isCorresponding);
  if (corresponding) {
    y -= 2;
    page.drawText(
      pdfSafe(`Corresponding author: ${corresponding.fullName} · ${corresponding.email}`),
      {
        x: margin,
        y: y - 7.5,
        size: 7.5,
        font: fonts.sans,
        color: colors.muted,
      },
    );
    y -= 16;
  }

  y -= 10;

  // Abstract panel (truncated for the cover; full text remains in the manuscript)
  const abstractText =
    paper.abstract.length > 900 ? `${paper.abstract.slice(0, 900).trimEnd()}…` : paper.abstract;
  const abstractLines = wrapText(fonts.serif, abstractText, 8.8, contentWidth - 32);
  const maxAbstractLines = Math.max(
    4,
    Math.min(abstractLines.length, Math.floor((y - 250) / 12.4)),
  );
  const shownLines = abstractLines.slice(0, maxAbstractLines);
  const panelHeight = 34 + shownLines.length * 12.4 + 12;

  page.drawRectangle({
    x: margin,
    y: y - panelHeight,
    width: contentWidth,
    height: panelHeight,
    color: colors.soft,
    borderColor: colors.line,
    borderWidth: 0.5,
  });
  page.drawText("ABSTRACT", {
    x: margin + 16,
    y: y - 18,
    size: 7,
    font: fonts.sansBold,
    color: colors.accent,
  });
  let abstractY = y - 34;
  for (const line of shownLines) {
    page.drawText(line, {
      x: margin + 16,
      y: abstractY - 8.8,
      size: 8.8,
      font: fonts.serif,
      color: colors.ink,
    });
    abstractY -= 12.4;
  }
  y -= panelHeight + 16;

  // Keywords
  const keywordLines = wrapText(
    fonts.serif,
    `Keywords: ${paper.keywords.join(", ")}`,
    8.5,
    contentWidth,
  );
  for (const line of keywordLines.slice(0, 3)) {
    page.drawText(line, {
      x: margin,
      y: y - 8.5,
      size: 8.5,
      font: fonts.serifItalic,
      color: colors.ink,
    });
    y -= 12;
  }

  // Metadata grid pinned to the lower area
  const metadataY = 186;
  page.drawLine({
    start: { x: margin, y: metadataY + 48 },
    end: { x: width - margin, y: metadataY + 48 },
    thickness: 0.6,
    color: colors.line,
  });
  const volumeIssue = `Volume ${publication.volumeNumber}, Issue ${publication.issueNumber} (${publication.volumeYear})`;
  const dateLabel = publication.date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
  const metadata: [string, string][] = [
    ["Publication", "Creator Research Digital Library"],
    ["Volume & Issue", volumeIssue],
    ["Published", dateLabel],
    ["Subject", paper.subject],
  ];
  let metaY = metadataY + 30;
  for (const [label, value] of metadata) {
    page.drawText(label.toUpperCase(), {
      x: margin,
      y: metaY,
      size: 6.5,
      font: fonts.sansBold,
      color: colors.muted,
    });
    page.drawText(pdfSafe(value), {
      x: margin + 120,
      y: metaY,
      size: 8.5,
      font: fonts.serif,
      color: colors.ink,
    });
    metaY -= 16;
  }

  page.drawText(
    pdfSafe(
      "Formatted with the official Creator Research publication template. The original submitted manuscript is preserved separately and remains unaltered.",
    ),
    {
      x: margin,
      y: 88,
      size: 6.5,
      font: fonts.sans,
      color: colors.muted,
      maxWidth: contentWidth,
      lineHeight: 9,
    },
  );

  if (input.preview) {
    page.drawText("PREVIEW — NOT YET PUBLISHED", {
      x: 112,
      y: 390,
      size: 30,
      font: fonts.sansBold,
      color: rgb(0.7, 0.74, 0.78),
      opacity: 0.35,
      rotate: degrees(34),
    });
  }
}

/* -------------------------------------------------------------------------- */
/* DOCX typesetting                                                           */
/* -------------------------------------------------------------------------- */

const SECTION_HEADINGS =
  /^(abstract|keywords|introduction|background|literature review|related work|methodology|methods|materials and methods|results|results and discussion|discussion|conclusion|conclusions|references|bibliography|acknowledg(e)?ments?|appendix|limitations|future work)$/i;

function renderManuscript(writer: Writer, text: string) {
  const blocks = text
    .split(/\n+/)
    .map((block) => block.replace(/\s+/g, " ").trim())
    .filter(Boolean);

  for (const block of blocks) {
    const isHeading =
      SECTION_HEADINGS.test(block) ||
      (block.length <= 90 &&
        /^[A-Z0-9][A-Z0-9\s&/,:()-]{3,}$/.test(block) &&
        !/[a-z]/.test(block));

    if (isHeading) {
      writer.heading(block);
    } else if (block.length <= 90 && /^\d+\.\s+[A-Z]/.test(block)) {
      writer.para(block, {
        font: writer.fonts.serifBold,
        size: 10.5,
        lineHeight: 16,
        spaceAfter: 3,
      });
    } else {
      writer.para(block, {
        size: 10,
        lineHeight: 15.5,
        spaceAfter: 6,
      });
    }
  }
}

/* -------------------------------------------------------------------------- */
/* Public API                                                                 */
/* -------------------------------------------------------------------------- */

export async function buildPublicationPdf(
  input: PublicationDocumentInput,
): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const fonts: Fonts = {
    serif: await doc.embedFont(StandardFonts.TimesRoman),
    serifBold: await doc.embedFont(StandardFonts.TimesRomanBold),
    serifItalic: await doc.embedFont(StandardFonts.TimesRomanItalic),
    sans: await doc.embedFont(StandardFonts.Helvetica),
    sansBold: await doc.embedFont(StandardFonts.HelveticaBold),
  };
  const colors: Palette = {
    primary: hexToRgb(input.template?.primaryColor, rgb(0.043, 0.125, 0.22)),
    accent: hexToRgb(input.template?.accentColor, rgb(0.122, 0.396, 0.659)),
    ink: rgb(0.09, 0.13, 0.18),
    muted: rgb(0.42, 0.47, 0.53),
    line: rgb(0.86, 0.85, 0.81),
    soft: rgb(0.972, 0.965, 0.945),
  };

  const headerText = "Creator Research · Research Publication";
  const paperId = input.paper.paperId;

  const cover = doc.addPage(PAGE);
  drawCover(doc, cover, fonts, colors, input);

  const writer = new Writer(doc, fonts, colors, headerText, paperId);

  const originalPdf =
    input.original?.mimeType === "application/pdf" ? input.original.buffer : null;

  if (originalPdf) {
    try {
      const source = await PDFDocument.load(originalPdf, { ignoreEncryption: true });
      const copied = await doc.copyPages(source, source.getPageIndices());
      for (const page of copied) {
        doc.addPage(page);
        const pageWidth = page.getWidth();
        const pageHeight = page.getHeight();
        page.drawText("CREATOR RESEARCH", {
          x: 40,
          y: pageHeight - 22,
          size: 6,
          font: fonts.sans,
          color: colors.muted,
        });
        const idWidth = fonts.sans.widthOfTextAtSize(paperId, 6);
        page.drawText(paperId, {
          x: pageWidth - 40 - idWidth,
          y: pageHeight - 22,
          size: 6,
          font: fonts.sans,
          color: colors.muted,
        });
      }
    } catch {
      writer.newPage();
      writer.heading("Manuscript");
      writer.para(
        "The original manuscript could not be embedded automatically in this formatted preview. Please contact the editorial office.",
        { size: 10 },
      );
    }
  } else {
    const text =
      input.originalText ??
      (input.original
        ? (await mammoth.extractRawText({ buffer: input.original.buffer })).value
        : null);

    writer.newPage();
    if (text && text.trim().length > 0) {
      renderManuscript(writer, text);
    } else {
      writer.para(
        "The manuscript body could not be extracted from the submitted file. The original document remains available in the submission record.",
        { size: 10 },
      );
    }
  }

  // Running footer + page numbers on every page
  const pages = doc.getPages();
  const footerNote = input.template?.footerText || "Creator Research · Digital Research Library";
  pages.forEach((page, index) => {
    const pageWidth = page.getWidth();
    page.drawLine({
      start: { x: 40, y: 42 },
      end: { x: pageWidth - 40, y: 42 },
      thickness: 0.4,
      color: colors.line,
    });
    page.drawText(pdfSafe(footerNote), {
      x: 40,
      y: 30,
      size: 6,
      font: fonts.sans,
      color: colors.muted,
    });
    const label = `Page ${index + 1} of ${pages.length}`;
    const width = fonts.sans.widthOfTextAtSize(label, 6);
    page.drawText(label, {
      x: pageWidth - 40 - width,
      y: 30,
      size: 6,
      font: fonts.sans,
      color: colors.muted,
    });
  });

  return doc.save();
}

export async function extractDocxText(buffer: Buffer) {
  const result = await mammoth.extractRawText({ buffer });
  return result.value;
}

/* -------------------------------------------------------------------------- */
/* Certificate                                                                */
/* -------------------------------------------------------------------------- */

export async function buildCertificatePdf(input: {
  paperId: string;
  title: string;
  authors: string;
  volume: string;
  issue: string;
  volumeYear: number;
  date: Date;
  primaryColor?: string;
  accentColor?: string;
}): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const page = doc.addPage(LANDSCAPE);
  const width = page.getWidth();
  const height = page.getHeight();

  const serif = await doc.embedFont(StandardFonts.TimesRoman);
  const serifBold = await doc.embedFont(StandardFonts.TimesRomanBold);
  const serifItalic = await doc.embedFont(StandardFonts.TimesRomanItalic);
  const sans = await doc.embedFont(StandardFonts.Helvetica);
  const sansBold = await doc.embedFont(StandardFonts.HelveticaBold);

  const primary = hexToRgb(input.primaryColor, rgb(0.043, 0.125, 0.22));
  const accent = hexToRgb(input.accentColor, rgb(0.122, 0.396, 0.659));

  page.drawRectangle({ x: 0, y: 0, width, height, color: rgb(0.984, 0.976, 0.957) });
  page.drawRectangle({
    x: 26,
    y: 26,
    width: width - 52,
    height: height - 52,
    borderColor: primary,
    borderWidth: 1.5,
  });
  page.drawRectangle({
    x: 34,
    y: 34,
    width: width - 68,
    height: height - 68,
    borderColor: accent,
    borderWidth: 0.6,
  });
  page.drawRectangle({ x: 26, y: height - 34, width: width - 52, height: 8, color: primary });
  page.drawRectangle({ x: 26, y: 26, width: width - 52, height: 8, color: primary });

  drawCentered(page, "CREATOR RESEARCH", height - 92, 21, serifBold, primary);
  drawCentered(
    page,
    "RESEARCH SUBMISSION  ·  EDITORIAL REVIEW  ·  DIGITAL PUBLICATION",
    height - 110,
    7,
    sans,
    rgb(0.42, 0.47, 0.53),
  );

  drawCentered(page, "CERTIFICATE OF PUBLICATION", height - 158, 25, serifBold, primary);

  page.drawLine({
    start: { x: width / 2 - 70, y: height - 175 },
    end: { x: width / 2 + 70, y: height - 175 },
    thickness: 1.5,
    color: accent,
  });

  drawCentered(page, "This is to certify that the research paper entitled", height - 210, 11, serif, rgb(0.25, 0.29, 0.34));

  const titleLines = wrapText(serifItalic, input.title, 16, width - 220).slice(0, 4);
  let titleY = height - 244;
  for (const line of titleLines) {
    drawCentered(page, line, titleY, 16, serifItalic, primary);
    titleY -= 22;
  }

  drawCentered(page, "by", titleY - 6, 11, serif, rgb(0.25, 0.29, 0.34));

  const authorLines = wrapText(serifBold, input.authors, 13, width - 220).slice(0, 3);
  let authorY = titleY - 34;
  for (const line of authorLines) {
    drawCentered(page, line, authorY, 13, serifBold, rgb(0.09, 0.13, 0.18));
    authorY -= 18;
  }

  const dateLabel = input.date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  const statement = `has been published in Creator Research, Volume ${input.volume}, Issue ${input.issue} (${input.volumeYear}) on ${dateLabel}, under registration ID ${input.paperId}.`;
  const statementLines = wrapText(serif, statement, 10.5, width - 260);
  let statementY = authorY - 16;
  for (const line of statementLines) {
    drawCentered(page, line, statementY, 10.5, serif, rgb(0.25, 0.29, 0.34));
    statementY -= 16;
  }

  const baseY = 96;
  page.drawLine({
    start: { x: 110, y: baseY + 26 },
    end: { x: 300, y: baseY + 26 },
    thickness: 0.8,
    color: primary,
  });
  page.drawText("Creator Research Editorial Office", {
    x: 110,
    y: baseY + 12,
    size: 9,
    font: sansBold,
    color: primary,
  });
  page.drawText("Publication authority", {
    x: 110,
    y: baseY,
    size: 7.5,
    font: sans,
    color: rgb(0.42, 0.47, 0.53),
  });

  const idWidth = sansBold.widthOfTextAtSize(input.paperId, 9);
  page.drawText(input.paperId, {
    x: width - 110 - idWidth,
    y: baseY + 12,
    size: 9,
    font: sansBold,
    color: primary,
  });
  page.drawLine({
    start: { x: width - 300, y: baseY + 26 },
    end: { x: width - 110, y: baseY + 26 },
    thickness: 0.8,
    color: primary,
  });
  page.drawText("Registration ID", {
    x: width - 110 - sans.widthOfTextAtSize("Registration ID", 7.5),
    y: baseY,
    size: 7.5,
    font: sans,
    color: rgb(0.42, 0.47, 0.53),
  });

  return doc.save();
}
