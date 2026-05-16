import PDFDocument from "pdfkit";
import fs from "fs-extra";

const SECTION_ORDER = [
  "Executive Summary",
  "Introduction",
  "Key Findings",
  "Detailed Analysis",
  "Statistics and Data",
  "Advantages / Opportunities",
  "Challenges / Risks",
  "Recommendations",
  "Conclusion",
  "References / Sources",
];

const SECTION_ALIASES = [
  { name: "Executive Summary", variants: ["executive summary"] },
  { name: "Introduction", variants: ["introduction"] },
  { name: "Key Findings", variants: ["key findings"] },
  { name: "Detailed Analysis", variants: ["detailed analysis"] },
  { name: "Statistics and Data", variants: ["statistics and data"] },
  {
    name: "Advantages / Opportunities",
    variants: ["advantages opportunities", "advantages and opportunities"],
  },
  {
    name: "Challenges / Risks",
    variants: ["challenges risks", "challenges and risks", "challenges"],
  },
  { name: "Recommendations", variants: ["recommendations"] },
  { name: "Conclusion", variants: ["conclusion"] },
  {
    name: "References / Sources",
    variants: ["references", "sources", "references sources"],
  },
];

const BODY_FONT_SIZE = 12;
const BODY_LEADING = 4;
const TABLE_CELL_PADDING = 5;

function isLikelyHeading(line) {
  return Boolean(toCanonicalSectionName(line));
}

function normalizeHeadingText(line) {
  return (line || "")
    .trim()
    .replace(/^#{1,6}\s*/, "")
    .replace(/^\*\*(.+)\*\*$/u, "$1")
    .replace(/^\*(.+)\*$/u, "$1")
    .replace(/^\d+\.\s*/, "")
    .replace(/^\s*title\s*[:\-]?\s*/i, "title ")
    .replace(/\s*:\s*$/u, "")
    .replace(/[\-\u2013\u2014/]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function toCanonicalSectionName(line) {
  const normalized = normalizeHeadingText(line);
  for (const entry of SECTION_ALIASES) {
    if (entry.variants.includes(normalized)) {
      return entry.name;
    }
  }
  return null;
}

function extractTitle(lines, fallbackTopic) {
  let previousWasTitleLabel = false;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    if (/^---+$/u.test(trimmed)) continue;

    if (
      /^\*\*\s*title\s*\*\*$/i.test(trimmed) ||
      /^title\s*:?$/i.test(trimmed)
    ) {
      previousWasTitleLabel = true;
      continue;
    }

    if (previousWasTitleLabel) {
      return trimmed.replace(/^\*\*(.+)\*\*$/u, "$1").trim();
    }

    if (isLikelyHeading(trimmed)) continue;
    if (/^#{1,6}\s*\d+\./.test(trimmed)) continue;
    if (/^\d+\./.test(trimmed)) continue;
    if (/^title\s*:\s*/i.test(trimmed)) {
      return trimmed.replace(/^title\s*:\s*/i, "").trim();
    }

    return trimmed.replace(/^\*\*(.+)\*\*$/u, "$1").trim();
  }

  return fallbackTopic || "Research Report";
}

function normalizeBullets(text) {
  return (text || "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      if (/^[-*•]/.test(line)) {
        return line.replace(/^[-*•]\s*/, "• ");
      }
      if (/^\d+[.)]/.test(line)) {
        return line;
      }
      return line;
    })
    .join("\n");
}

function parseReportSections(lines) {
  const entries = [];
  let current = null;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (/^---+$/u.test(line)) continue;

    if (!line) {
      if (current) current.lines.push("");
      continue;
    }

    const canonicalHeading = toCanonicalSectionName(line);
    if (canonicalHeading) {
      if (current) entries.push(current);
      current = { name: canonicalHeading, lines: [] };
      continue;
    }

    if (/^\d+\./.test(line) && current && current.lines.length > 0) {
      current.lines.push(line);
      continue;
    }

    if (current) {
      current.lines.push(line);
    }
  }

  if (current) entries.push(current);

  const sectionMap = new Map();
  for (const entry of entries) {
    const cleaned = entry.lines.join("\n").trim();
    sectionMap.set(entry.name, cleaned);
  }

  return sectionMap;
}

function buildReferencesList(text) {
  const cleaned = (text || "").trim();
  if (!cleaned) return [];

  const numbered = cleaned.match(/(?:^|\n)(\d+\.\s[\s\S]*?)(?=\n\d+\.\s|$)/g);
  if (numbered && numbered.length) {
    return numbered
      .map((entry) =>
        entry
          .replace(/^\n/u, "")
          .trim()
          .replace(/\s*\n\s*/g, " "),
      )
      .filter(Boolean);
  }

  return cleaned
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => line.replace(/^[-*•]\s*/, ""));
}

function hasRenderableContent(value) {
  return Boolean(value && value.trim());
}

function isMarkdownTableLine(line) {
  return /^\s*\|.*\|\s*$/u.test(line.trim());
}

function isTableSeparatorLine(line) {
  return /^\s*\|?\s*:?-{3,}:?(?:\s*\|\s*:?-{3,}:?)*\s*\|?\s*$/u.test(
    line.trim(),
  );
}

function splitTableRow(line) {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((cell) => cell.trim());
}

function getMaxColumnCount(rows) {
  return rows.reduce((max, row) => Math.max(max, row.length), 0);
}

function normalizeTableRows(lines) {
  const rows = lines
    .map((line) => line.trim())
    .filter((line) => line && isMarkdownTableLine(line));

  if (!rows.length) return [];

  const parsed = rows.map(splitTableRow).filter((row) => row.length > 0);
  return parsed.filter(
    (row) => !isTableSeparatorLine(`| ${row.join(" | ")} |`),
  );
}

function renderMarkdownTable(doc, lines) {
  const rows = normalizeTableRows(lines);
  if (!rows.length) return false;

  const columnCount = getMaxColumnCount(rows);
  if (!columnCount) return false;

  const usableWidth =
    doc.page.width - doc.page.margins.left - doc.page.margins.right;
  const columnWidth = usableWidth / columnCount;
  const drawRow = (row, options = {}) => {
    const cells = [...row];
    while (cells.length < columnCount) cells.push("");

    const textWidths = cells.map(() => columnWidth - TABLE_CELL_PADDING * 2);
    const rowHeight = Math.max(
      ...cells.map((cell, index) =>
        Math.max(
          18,
          doc.heightOfString(cell || " ", {
            width: textWidths[index],
            align: "left",
          }) +
            TABLE_CELL_PADDING * 2,
        ),
      ),
    );

    const bottomLimit = doc.page.height - doc.page.margins.bottom - 20;
    if (doc.y + rowHeight > bottomLimit) {
      doc.addPage();
      if (options.headerRow) {
        drawRow(options.headerRow, {
          headerRow: options.headerRow,
          header: true,
        });
      }
    }

    const startX = doc.page.margins.left;
    let currentX = startX;

    cells.forEach((cell, index) => {
      if (options.header) {
        doc.save();
        doc
          .rect(currentX, doc.y, columnWidth, rowHeight)
          .fillAndStroke("#EDEDED", "#666666");
        doc.restore();
      } else {
        doc.rect(currentX, doc.y, columnWidth, rowHeight).stroke("#888888");
      }

      doc
        .font(options.header ? "Helvetica-Bold" : "Helvetica")
        .fontSize(options.header ? 10 : 9)
        .fillColor("#111111")
        .text(
          cell || "",
          currentX + TABLE_CELL_PADDING,
          doc.y + TABLE_CELL_PADDING,
          {
            width: columnWidth - TABLE_CELL_PADDING * 2,
            align: "left",
          },
        );

      currentX += columnWidth;
      if (index === cells.length - 1) {
        doc.moveDown(rowHeight / 13);
      }
    });

    doc.y += rowHeight;
  };

  const [headerRow, ...bodyRows] = rows;
  drawRow(headerRow, { header: true, headerRow });
  bodyRows.forEach((row) => drawRow(row, { headerRow }));
  doc.moveDown(0.6);
  return true;
}

function addSectionHeading(doc, heading, level = 1) {
  const size = level === 1 ? 16 : 13;
  const color = level === 1 ? "#111111" : "#333333";

  doc.moveDown(level === 1 ? 0.8 : 0.4);
  doc.font("Helvetica-Bold").fontSize(size).fillColor(color).text(heading, {
    align: "left",
  });
  doc.moveDown(0.35);
}

function addBodyText(doc, text) {
  const normalized = normalizeBullets(text);
  const chunks = normalized
    .split(/\n\s*\n/)
    .map((chunk) => chunk.trim())
    .filter(Boolean);

  if (!chunks.length) {
    doc
      .font("Helvetica-Oblique")
      .fontSize(BODY_FONT_SIZE)
      .fillColor("#666666")
      .text("No content available.", {
        align: "left",
      });
    return;
  }

  for (const chunk of chunks) {
    const lines = chunk.split("\n").filter(Boolean);
    const isTableBlock =
      lines.length >= 2 && lines.every((line) => /^\|.*\|$/u.test(line.trim()));

    if (isTableBlock) {
      if (renderMarkdownTable(doc, lines)) {
        continue;
      }

      doc.font("Courier").fontSize(9).fillColor("#111111");
      for (const line of lines) {
        doc.text(line.replace(/\s+/g, " "), {
          align: "left",
        });
      }
      doc.moveDown(0.5);
      continue;
    }

    const bulletLines = chunk.split("\n").filter((line) => /^•\s/.test(line));
    if (
      bulletLines.length === chunk.split("\n").filter(Boolean).length &&
      bulletLines.length > 0
    ) {
      doc
        .font("Helvetica")
        .fontSize(BODY_FONT_SIZE)
        .fillColor("#111111")
        .list(
          bulletLines.map((line) => line.replace(/^•\s*/, "")),
          {
            bulletRadius: 1.8,
            indent: 16,
          },
        );
      doc.moveDown(0.25);
      continue;
    }

    doc
      .font("Helvetica")
      .fontSize(BODY_FONT_SIZE)
      .fillColor("#111111")
      .text(chunk, {
        align: "justify",
        lineGap: BODY_LEADING,
      });
    doc.moveDown(0.6);
  }
}

async function generateResearchPDF(content, topic) {
  const outputDir = "./outputs";
  await fs.ensureDir(outputDir);

  const fileTopic = topic || "research_paper";
  const displayTopic = fileTopic.split("_").join(" ");

  const doc = new PDFDocument({
    size: "A4",
    bufferPages: true,
    margins: {
      top: 50,
      bottom: 50,
      left: 60,
      right: 60,
    },
  });

  const outputPath = `${outputDir}/${fileTopic}.pdf`;
  const stream = fs.createWriteStream(outputPath);
  doc.pipe(stream);

  const normalizedContent = (content || "").replace(/\r/g, "");
  const lines = normalizedContent.split("\n");
  const reportTitle = extractTitle(lines, displayTopic);
  const sections = parseReportSections(lines);
  const tocEntries = [];

  const titlePage = () => {
    doc
      .font("Helvetica-Bold")
      .fontSize(24)
      .fillColor("#111111")
      .text(reportTitle, {
        align: "center",
      });

    doc.moveDown(2);
    doc
      .font("Helvetica")
      .fontSize(13)
      .fillColor("#444444")
      .text("Research Report", {
        align: "center",
      });

    doc.moveDown(0.75);
    doc
      .font("Helvetica")
      .fontSize(10)
      .fillColor("#666666")
      .text(`Generated on ${new Date().toLocaleDateString()}`, {
        align: "center",
      });
  };

  const renderSection = (heading, body, options = {}) => {
    if (options.references) {
      const references = buildReferencesList(body);
      if (!references.length) {
        return false;
      }

      doc.addPage();
      tocEntries.push({ title: heading, page: doc.bufferedPageRange().count });

      addSectionHeading(doc, heading, options.level || 1);

      references.forEach((reference, index) => {
        doc
          .font("Helvetica")
          .fontSize(10)
          .fillColor("#111111")
          .text(`${index + 1}. ${reference}`, {
            indent: 0,
            align: "left",
            lineGap: 3,
          });
        doc.moveDown(0.25);
      });

      return true;
    }

    if (!hasRenderableContent(body)) {
      return false;
    }

    doc.addPage();
    tocEntries.push({ title: heading, page: doc.bufferedPageRange().count });

    addSectionHeading(doc, heading, options.level || 1);

    addBodyText(doc, body);
    return true;
  };

  titlePage();
  doc.addPage();
  const tocPageIndex = doc.bufferedPageRange().count - 1;

  const executiveSummary = sections.get("Executive Summary") || "";
  const introduction = sections.get("Introduction") || "";
  const keyFindings = sections.get("Key Findings") || "";
  const detailedAnalysis = sections.get("Detailed Analysis") || "";
  const statisticsAndData = sections.get("Statistics and Data") || "";
  const advantages = sections.get("Advantages / Opportunities") || "";
  const challenges = sections.get("Challenges / Risks") || "";
  const recommendations = sections.get("Recommendations") || "";
  const conclusion = sections.get("Conclusion") || "";
  const references = sections.get("References / Sources") || "";

  const customSections = [];
  for (const [sectionName, body] of sections.entries()) {
    if (!SECTION_ORDER.includes(sectionName)) {
      customSections.push({ sectionName, body });
    }
  }

  const orderedSections = [
    { heading: "Executive Summary", body: executiveSummary },
    { heading: "Introduction", body: introduction },
    { heading: "Key Findings", body: keyFindings },
    { heading: "Detailed Analysis", body: detailedAnalysis },
    { heading: "Statistics and Data", body: statisticsAndData },
    { heading: "Advantages / Opportunities", body: advantages },
    { heading: "Challenges / Risks", body: challenges },
    { heading: "Recommendations", body: recommendations },
    { heading: "Conclusion", body: conclusion },
  ];

  const mainSectionEntries = orderedSections.filter(
    (entry) => entry.body && entry.body.trim(),
  );
  const extraEntries = customSections.filter(
    (entry) => entry.body && entry.body.trim(),
  );

  for (const entry of mainSectionEntries) {
    renderSection(entry.heading, entry.body, { level: 1 });
  }

  for (const entry of extraEntries) {
    renderSection(entry.sectionName, entry.body, { level: 2 });
  }

  renderSection("References / Sources", references, {
    level: 1,
    references: true,
  });

  doc.switchToPage(tocPageIndex);
  doc
    .font("Helvetica-Bold")
    .fontSize(18)
    .fillColor("#111111")
    .text("Table of Contents");
  doc.moveDown(0.75);

  for (const entry of tocEntries) {
    const leftX = doc.page.margins.left;
    const rightX =
      doc.page.width -
      doc.page.margins.right -
      doc.widthOfString(String(entry.page));
    const lineY = doc.y;
    const availableWidth = rightX - leftX - 10;

    doc
      .font("Helvetica")
      .fontSize(11)
      .fillColor("#222222")
      .text(entry.title, leftX, lineY, {
        width: availableWidth,
      });
    doc.text(String(entry.page), rightX, lineY);
    doc.moveDown(0.7);
  }

  const pageCount = doc.bufferedPageRange().count;
  for (let index = 0; index < pageCount; index++) {
    doc.switchToPage(index);
    doc
      .font("Helvetica")
      .fontSize(9)
      .fillColor("#777777")
      .text(`Page ${index + 1}`, 0, doc.page.height - 40, {
        align: "center",
      });
  }

  doc.switchToPage(tocPageIndex);
  doc.end();

  return new Promise((resolve, reject) => {
    stream.on("finish", () => resolve(outputPath));
    stream.on("error", (err) => reject(err));
  });
}

export default generateResearchPDF;
