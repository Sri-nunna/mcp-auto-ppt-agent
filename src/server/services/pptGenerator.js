import fs from "fs";
import path from "path";
import pptxgen from "pptxgenjs";
import { buildSlideContent } from "./contentEngine.js";

const THEMES = {
  corporate: {
    bg: "F6F8FB",
    panel: "FFFFFF",
    title: "0E1A2B",
    body: "2B3A4D",
    accent: "0A84FF",
    accentSoft: "DCEBFF"
  },
  creative: {
    bg: "FFF7ED",
    panel: "FFFBF5",
    title: "1F2937",
    body: "374151",
    accent: "F97316",
    accentSoft: "FFE4CF"
  },
  minimal: {
    bg: "FFFFFF",
    panel: "F8FAFC",
    title: "111827",
    body: "4B5563",
    accent: "059669",
    accentSoft: "DDF5EB"
  },
  academic: {
    bg: "F8FAFC",
    panel: "FFFFFF",
    title: "0F172A",
    body: "334155",
    accent: "2563EB",
    accentSoft: "DCE7FF"
  }
};

function slugify(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 60);
}

function nowFileStamp() {
  return new Date().toISOString().replace(/[.:]/g, "-");
}

function addSlideFrame(pptx, slide, theme, slideNo, totalSlides) {
  slide.background = { color: theme.bg };

  slide.addShape(pptx.ShapeType.rect, {
    x: 0,
    y: 0,
    w: 0.18,
    h: 7.5,
    fill: { color: theme.accent },
    line: { color: theme.accent, transparency: 100 }
  });

  slide.addShape(pptx.ShapeType.rect, {
    x: 0.28,
    y: 0.25,
    w: 12.78,
    h: 6.85,
    fill: { color: theme.panel, transparency: 2 },
    line: { color: theme.accentSoft, pt: 1 }
  });

  slide.addText(`Slide ${slideNo} of ${totalSlides}`, {
    x: 10.75,
    y: 6.95,
    w: 2.2,
    h: 0.24,
    fontFace: "Aptos",
    color: "64748B",
    fontSize: 9,
    align: "right"
  });
}

function addTitleSlide(pptx, slide, slideData, theme, topic, totalSlides) {
  addSlideFrame(pptx, slide, theme, 1, totalSlides);

  slide.addShape(pptx.ShapeType.roundRect, {
    x: 0.62,
    y: 0.7,
    w: 4.1,
    h: 0.36,
    fill: { color: theme.accentSoft },
    line: { color: theme.accentSoft, transparency: 100 },
    radius: 0.08
  });

  slide.addText("AI-ASSISTED PRESENTATION", {
    x: 0.82,
    y: 0.77,
    w: 3.6,
    h: 0.22,
    fontFace: "Aptos",
    color: theme.accent,
    fontSize: 10,
    bold: true,
    align: "center"
  });

  slide.addText(slideData.title || topic, {
    x: 0.7,
    y: 1.35,
    w: 8.6,
    h: 1.35,
    fontFace: "Aptos Display",
    color: theme.title,
    bold: true,
    fontSize: 44
  });

  if (slideData.subtitle) {
    slide.addText(slideData.subtitle, {
      x: 0.75,
      y: 2.75,
      w: 8.1,
      h: 0.46,
      fontFace: "Aptos",
      color: theme.body,
      fontSize: 17,
      italic: true
    });
  }

  const bullets = Array.isArray(slideData.bullets) ? slideData.bullets : [];
  const bulletRuns = bullets.slice(0, 3).map((text) => ({
    text: String(text),
    options: { bullet: { indent: 14 } }
  }));

  slide.addText(bulletRuns, {
    x: 0.95,
    y: 3.45,
    w: 7.7,
    h: 2.1,
    fontFace: "Aptos",
    color: theme.body,
    fontSize: 20,
    paraSpaceAfterPt: 11,
    valign: "top"
  });

  slide.addShape(pptx.ShapeType.roundRect, {
    x: 9.08,
    y: 1.15,
    w: 3.6,
    h: 4.8,
    fill: { color: theme.accentSoft },
    line: { color: theme.accentSoft, transparency: 100 },
    radius: 0.12
  });

  slide.addText("Executive Snapshot", {
    x: 9.38,
    y: 1.45,
    w: 3.1,
    h: 0.4,
    fontFace: "Aptos Display",
    color: theme.title,
    fontSize: 16,
    bold: true
  });

  slide.addText("Fresh narrative, structure, and recommendations are generated each run for the same topic.", {
    x: 9.38,
    y: 1.95,
    w: 2.95,
    h: 1.5,
    fontFace: "Aptos",
    color: theme.body,
    fontSize: 13,
    valign: "top"
  });

  slide.addText(`Generated on ${new Date().toLocaleString()}`, {
    x: 9.38,
    y: 5.28,
    w: 2.95,
    h: 0.5,
    fontFace: "Aptos",
    color: "475569",
    fontSize: 10
  });
}

function addContentSlide(pptx, slide, slideData, theme, idx, totalSlides) {
  const kind = String(slideData.kind || "action");
  const splitKinds = new Set(["comparison", "tradeoffs", "stakeholders", "policy-shifts"]);
  const metricKinds = new Set(["metrics", "evidence", "signals", "live-snapshot", "economics", "return"]);
  const decisionKinds = new Set(["decision", "action", "risks"]);

  addSlideFrame(pptx, slide, theme, idx + 1, totalSlides);

  slide.addText(slideData.title || `Slide ${idx + 1}`, {
    x: 0.72,
    y: 0.58,
    w: 9.8,
    h: 0.72,
    fontFace: "Aptos Display",
    color: theme.title,
    bold: true,
    fontSize: 31
  });

  if (slideData.subtitle) {
    slide.addText(slideData.subtitle, {
      x: 0.75,
      y: 1.28,
      w: 9.4,
      h: 0.42,
      fontFace: "Aptos",
      color: theme.body,
      fontSize: 15,
      italic: true
    });
  }

  const bullets = Array.isArray(slideData.bullets) ? slideData.bullets : [];
  const primaryBullets = bullets.slice(0, 3).map((text) => ({
    text: String(text),
    options: { bullet: { indent: 14 } }
  }));

  if (splitKinds.has(kind)) {
    slide.addShape(pptx.ShapeType.roundRect, {
      x: 0.85,
      y: 2.0,
      w: 5.7,
      h: 4.05,
      fill: { color: theme.accentSoft },
      line: { color: theme.accentSoft, transparency: 100 },
      radius: 0.1
    });

    slide.addShape(pptx.ShapeType.roundRect, {
      x: 6.9,
      y: 2.0,
      w: 5.7,
      h: 4.05,
      fill: { color: theme.panel },
      line: { color: theme.accentSoft, pt: 1 },
      radius: 0.1
    });

    slide.addText(primaryBullets.length ? primaryBullets : [{ text: "Content generated dynamically." }], {
      x: 1.05,
      y: 2.25,
      w: 5.15,
      h: 3.55,
      fontFace: "Aptos",
      color: theme.body,
      fontSize: 20,
      paraSpaceAfterPt: 10,
      valign: "top"
    });

    slide.addText(kind === "comparison" ? "Option lens" : "Stakeholder lens", {
      x: 7.2,
      y: 2.28,
      w: 2.3,
      h: 0.25,
      fontFace: "Aptos Display",
      color: theme.title,
      fontSize: 15,
      bold: true
    });

    slide.addText(
      kind === "comparison"
        ? "Show the tradeoff clearly and let the audience compare paths."
        : "Map who cares, what they need, and where the decision pressure sits.",
      {
        x: 7.2,
        y: 2.65,
        w: 5.0,
        h: 0.8,
        fontFace: "Aptos",
        color: theme.body,
        fontSize: 13,
        valign: "top"
      }
    );

    slide.addText(
      kind === "comparison"
        ? "This slide type changes based on topic family, not a fixed agenda."
        : "Use live signals to anchor the right decision maker lens.",
      {
        x: 7.2,
        y: 3.62,
        w: 5.0,
        h: 1.0,
        fontFace: "Aptos",
        color: theme.body,
        fontSize: 13,
        italic: true,
        valign: "top"
      }
    );

    slide.addText("Generated by MCP Agent", {
      x: 10.9,
      y: 5.54,
      w: 1.9,
      h: 0.2,
      fontFace: "Aptos",
      color: "475569",
      fontSize: 9,
      align: "right"
    });
    return;
  }

  if (metricKinds.has(kind)) {
    slide.addShape(pptx.ShapeType.roundRect, {
      x: 0.92,
      y: 2.05,
      w: 6.65,
      h: 3.9,
      fill: { color: theme.panel },
      line: { color: theme.accentSoft, pt: 1 },
      radius: 0.1
    });

    slide.addShape(pptx.ShapeType.roundRect, {
      x: 7.95,
      y: 2.05,
      w: 4.6,
      h: 3.9,
      fill: { color: theme.accentSoft },
      line: { color: theme.accentSoft, transparency: 100 },
      radius: 0.1
    });

    slide.addText(primaryBullets.length ? primaryBullets : [{ text: "Content generated dynamically." }], {
      x: 1.1,
      y: 2.25,
      w: 5.9,
      h: 3.35,
      fontFace: "Aptos",
      color: theme.body,
      fontSize: 20,
      paraSpaceAfterPt: 10,
      valign: "top"
    });

    slide.addText("Signal", {
      x: 8.25,
      y: 2.3,
      w: 1.4,
      h: 0.25,
      fontFace: "Aptos Display",
      color: theme.title,
      fontSize: 15,
      bold: true
    });

    slide.addText((bullets[0] || "Focus on measurable outcomes.").replace(/^[-*]\s*/, ""), {
      x: 8.25,
      y: 2.7,
      w: 4.0,
      h: 1.25,
      fontFace: "Aptos",
      color: theme.body,
      fontSize: 13,
      valign: "top"
    });

    slide.addText("This slide is rendered with a metrics-first layout.", {
      x: 8.25,
      y: 4.25,
      w: 4.0,
      h: 0.65,
      fontFace: "Aptos",
      color: theme.body,
      fontSize: 12,
      italic: true,
      valign: "top"
    });

    return;
  }

  if (decisionKinds.has(kind)) {
    slide.addShape(pptx.ShapeType.roundRect, {
      x: 0.92,
      y: 2.05,
      w: 12.2,
      h: 3.85,
      fill: { color: theme.accentSoft },
      line: { color: theme.accentSoft, transparency: 100 },
      radius: 0.1
    });

    slide.addText(primaryBullets.length ? primaryBullets : [{ text: "Content generated dynamically." }], {
      x: 1.12,
      y: 2.3,
      w: 11.7,
      h: 3.0,
      fontFace: "Aptos",
      color: theme.body,
      fontSize: 21,
      paraSpaceAfterPt: 10,
      valign: "top"
    });

    slide.addText("Decision focus", {
      x: 10.55,
      y: 5.18,
      w: 2.1,
      h: 0.22,
      fontFace: "Aptos Display",
      color: theme.title,
      fontSize: 13,
      bold: true,
      align: "right"
    });
    return;
  }

  slide.addText(primaryBullets.length ? primaryBullets : [{ text: "Content generated dynamically." }], {
    x: 0.9,
    y: 2.0,
    w: 7.9,
    h: 3.95,
    fontFace: "Aptos",
    color: theme.body,
    fontSize: 22,
    paraSpaceAfterPt: 12,
    valign: "top"
  });

  slide.addShape(pptx.ShapeType.roundRect, {
    x: 9.05,
    y: 1.98,
    w: 3.55,
    h: 3.95,
    fill: { color: theme.accentSoft },
    line: { color: theme.accentSoft, transparency: 100 },
    radius: 0.1
  });

  slide.addText("Key Message", {
    x: 9.35,
    y: 2.25,
    w: 2.9,
    h: 0.34,
    fontFace: "Aptos Display",
    color: theme.title,
    fontSize: 15,
    bold: true
  });

  slide.addText((bullets[0] || "Focus execution on measurable outcomes.").replace(/^[-*]\s*/, ""), {
    x: 9.35,
    y: 2.72,
    w: 2.9,
    h: 1.48,
    fontFace: "Aptos",
    color: theme.body,
    fontSize: 13,
    valign: "top"
  });

  slide.addText("Generated by MCP Agent", {
    x: 9.35,
    y: 5.48,
    w: 2.9,
    h: 0.25,
    fontFace: "Aptos",
    color: "475569",
    fontSize: 9,
    align: "right"
  });
}

export async function generatePresentation(input, projectRoot) {
  const theme = THEMES[input.theme] || THEMES.corporate;
  const slides = await buildSlideContent(input);

  const pptx = new pptxgen();
  pptx.layout = "LAYOUT_WIDE";
  pptx.author = "Automatic PPT Generator Agent";
  pptx.company = "MCP Builder";
  pptx.subject = input.topic;
  pptx.title = `${input.topic} Presentation`;

  slides.forEach((slideData, idx) => {
    const slide = pptx.addSlide();
    if (idx === 0) {
      addTitleSlide(pptx, slide, slideData, theme, input.topic, slides.length);
    } else {
      addContentSlide(pptx, slide, slideData, theme, idx, slides.length);
    }
  });

  const generatedDir = path.join(projectRoot, "generated");
  if (!fs.existsSync(generatedDir)) {
    fs.mkdirSync(generatedDir, { recursive: true });
  }

  const fileName = `${slugify(input.topic)}-${nowFileStamp()}.pptx`;
  const outputPath = path.join(generatedDir, fileName);

  await pptx.writeFile({ fileName: outputPath });

  return {
    fileName,
    outputPath,
    downloadUrl: `/generated/${fileName}`
  };
}