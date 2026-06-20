import OpenAI from "openai";
import { fetchLiveTopicBrief } from "./liveDataService.js";

const openingPatterns = [
  "problem-first",
  "trend-first",
  "future-backward",
  "story-first",
  "case-study-first"
];

const insightAngles = [
  "market dynamics",
  "human impact",
  "technical architecture",
  "adoption barriers",
  "measurement and KPIs",
  "cost-benefit tradeoffs",
  "risk and compliance"
];

const slideArchetypes = [
  "context",
  "problem",
  "opportunity",
  "framework",
  "implementation",
  "case",
  "metrics",
  "risks",
  "roadmap",
  "action"
];

const fallbackAngles = [
  "strategy",
  "operations",
  "technology",
  "customer value",
  "governance",
  "execution model",
  "adoption",
  "risk posture",
  "scalability",
  "change management"
];

const transitions = [
  "Currently",
  "In the next phase",
  "From an execution lens",
  "For practical rollout",
  "At decision level"
];

const verbs = [
  "prioritize",
  "streamline",
  "accelerate",
  "de-risk",
  "validate",
  "operationalize",
  "scale"
];

const metricFamilies = [
  "adoption rate",
  "time-to-value",
  "cost per outcome",
  "quality score",
  "retention uplift",
  "delivery velocity"
];

function seededPick(array, seedNumber) {
  const idx = Math.abs(seedNumber) % array.length;
  return array[idx];
}

function seededShuffle(inputArray, seed) {
  const arr = [...inputArray];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.abs(seed + i * 31) % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function makeSeed(topic) {
  const timePart = Date.now();
  const topicPart = [...topic].reduce((acc, c) => acc + c.charCodeAt(0), 0);
  return timePart + topicPart;
}

function topicKeywords(topic) {
  const words = String(topic || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !["and", "for", "the", "with", "from", "into", "using"].includes(w));

  const unique = [...new Set(words)];
  return unique.slice(0, 6);
}

function createAnglePool(topic, seed) {
  const keywords = topicKeywords(topic);
  const topical = keywords.map((k) => `${k} outcomes`);
  const combined = [...topical, ...insightAngles, ...fallbackAngles];
  return seededShuffle([...new Set(combined)], seed);
}

function titleCase(input) {
  return String(input || "")
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0].toUpperCase() + part.slice(1))
    .join(" ");
}

function shortNumber(seed, min, max) {
  const span = max - min + 1;
  return min + (Math.abs(seed) % span);
}

function classifyTopic(topic) {
  const normalized = String(topic || "").toLowerCase();

  if (/(policy|regulation|law|government|minister|compliance)/.test(normalized)) return "policy";
  if (/(health|healthcare|medical|medicine|hospital|clinical)/.test(normalized)) return "health";
  if (/(education|learning|school|college|university|student)/.test(normalized)) return "education";
  if (/(tech|technology|software|ai|data|cloud|quantum|blockchain|cyber|automation)/.test(normalized)) return "technology";
  if (/(startup|business|market|sales|revenue|growth|brand|customer|company)/.test(normalized)) return "business";
  if (/(finance|bank|investment|insurance|capital|economy|economic)/.test(normalized)) return "finance";

  return "general";
}

function buildDeckPattern(profile, seed) {
  const patterns = {
    policy: [
      ["title", "definition", "why-now", "live-snapshot", "stakeholders", "constraints", "scenarios", "action"],
      ["title", "definition", "why-now", "signals", "policy-shifts", "impact", "risks", "action"],
      ["title", "definition", "why-now", "baseline", "gaps", "options", "decision", "action"]
    ],
    health: [
      ["title", "definition", "why-now", "clinical-context", "evidence", "workflow", "risks", "action"],
      ["title", "definition", "why-now", "patient-need", "data-signals", "implementation", "outcomes", "action"],
      ["title", "definition", "why-now", "baseline", "care-path", "tradeoffs", "adoption", "action"]
    ],
    education: [
      ["title", "definition", "why-now", "learner-need", "signals", "methods", "adoption", "action"],
      ["title", "definition", "why-now", "learning-gaps", "evidence", "design", "impact", "action"],
      ["title", "definition", "why-now", "audience", "barriers", "options", "execution", "action"]
    ],
    technology: [
      ["title", "definition", "why-now", "landscape", "architecture", "use-cases", "tradeoffs", "action"],
      ["title", "definition", "why-now", "current-state", "signals", "stack", "risks", "action"],
      ["title", "definition", "why-now", "problem", "capabilities", "implementation", "scale", "action"]
    ],
    business: [
      ["title", "definition", "why-now", "market", "opportunity", "economics", "competition", "action"],
      ["title", "definition", "why-now", "customer", "signals", "unit-economics", "execution", "action"],
      ["title", "definition", "why-now", "baseline", "options", "growth", "risks", "action"]
    ],
    finance: [
      ["title", "definition", "why-now", "market", "drivers", "economics", "scenarios", "action"],
      ["title", "definition", "why-now", "signals", "risk", "allocation", "return", "action"],
      ["title", "definition", "why-now", "baseline", "valuation", "constraints", "options", "action"]
    ],
    general: [
      ["title", "definition", "why-now", "context", "signals", "implications", "options", "action"],
      ["title", "definition", "why-now", "landscape", "evidence", "opportunity", "risks", "action"],
      ["title", "definition", "why-now", "baseline", "perspectives", "direction", "decision", "action"]
    ]
  };

  return seededPick(patterns[profile] || patterns.general, seed);
}

function buildDeckBlueprint(input, brief, seed) {
  const profile = classifyTopic(input.topic);
  const pattern = buildDeckPattern(profile, seed + (brief?.sourceCount || 0));
  const desiredSlides = Math.max(5, Math.min(Number(input.slides || 8), 10));
  const expansionPool = {
    policy: ["evidence", "comparison", "risks"],
    health: ["evidence", "impact", "risks"],
    education: ["evidence", "impact", "metrics"],
    technology: ["evidence", "comparison", "risks"],
    business: ["market-signal", "customer", "economics"],
    finance: ["evidence", "risks", "economics"],
    climate: ["evidence", "impact", "policy"],
    strategy: ["evidence", "comparison", "timeline"]
  };
  const extraKinds = seededShuffle(expansionPool[profile] || expansionPool.strategy, seed + 911);
  const shortPattern = [...pattern];

  while (shortPattern.length < desiredSlides) {
    const insertKind = extraKinds[shortPattern.length % extraKinds.length];
    shortPattern.splice(shortPattern.length - 1, 0, insertKind);
  }

  const finalPattern = shortPattern.slice(0, desiredSlides);
  const topicTitle = titleCase(input.topic);
  const articles = brief?.articles || [];

  return finalPattern.map((kind, index) => ({
    kind,
    title:
      index === 0
        ? `${topicTitle} - Live Briefing`
        : kind === "action"
          ? `Decision and Next Moves`
          : kind === "current-state"
            ? `Current State of ${topicTitle}`
            : kind === "stakeholders"
              ? `Stakeholders Shaping ${topicTitle}`
              : kind === "constraints"
                ? `Constraints and Guardrails`
                : kind === "scenarios"
                  ? `Possible Scenarios`
                  : kind === "policy-shifts"
                    ? `Recent Policy Shifts`
                    : kind === "clinical-context"
                      ? `Clinical Context`
                      : kind === "evidence"
                        ? `Evidence Snapshot`
                        : kind === "workflow"
                          ? `Workflow Implications`
                          : kind === "landscape"
                            ? `Landscape Overview`
                            : kind === "architecture"
                              ? `How It Works`
                              : kind === "use-cases"
                                ? `Use Cases and Value`
                                : kind === "customer"
                                  ? `Customer Signals`
                                  : kind === "economics"
                                    ? `Economics and Value`
                                    : kind === "competition"
                                      ? `Competitive Pressure`
                                      : kind === "drivers"
                                        ? `Primary Drivers`
                                        : kind === "return"
                                          ? `Return Profile`
                                          : kind === "baseline"
                                            ? `Baseline Assessment`
                                            : kind === "signals"
                                              ? `Live Signals`
                                              : kind === "impact"
                                                ? `Impact and Implications`
                                                : kind === "risk"
                                                  ? `Risks to Watch`
                                                  : kind === "tradeoffs"
                                                    ? `Tradeoffs`
                                                    : kind === "adoption"
                                                      ? `Adoption Path`
                                                      : kind === "implementation"
                                                        ? `Implementation View`
                                                        : kind === "scale"
                                                          ? `Scale Considerations`
                                                          : kind === "options"
                                                            ? `Options to Consider`
                                                            : kind === "decision"
                                                              ? `Decision Criteria`
                                                              : kind === "gaps"
                                                                ? `Current Gaps`
                                                                : kind === "barriers"
                                                                  ? `Barriers`
                                                                  : kind === "perspectives"
                                                                    ? `Different Perspectives`
                                                                    : kind === "direction"
                                                                      ? `Direction and Momentum`
                                                                      : kind === "problem"
                                                                        ? `Problem Statement`
                                                                        : titleCase(kind.replace(/-/g, " ")),
    subtitle:
      index === 0
        ? `Real-time overview for ${input.audience}`
        : articles[index - 1]?.title
          ? `Anchored to current source: ${articles[index - 1].title}`
          : `Built from live signals and topic profile`,
    kind
  }));
}

function getGroqConfig() {
  const apiKey = process.env.GROQ_API_KEY;

  if (!apiKey) {
    throw new Error("GROQ_API_KEY is required to generate presentations.");
  }

  return {
    apiKey,
    model: process.env.GROQ_MODEL || "llama-3.1-70b-versatile",
    baseURL: "https://api.groq.com/openai/v1"
  };
}

function buildSlideFromBlueprint(plan, input, seed, index, brief) {
  const topicTitle = titleCase(input.topic);
  const keywords = topicKeywords(input.topic);
  const primaryKeyword = keywords[0] || "core";
  const wikiSummary = brief?.wiki?.extract ? brief.wiki.extract.split(".")[0] : "";
  const article = brief?.articles?.[index % Math.max(brief?.articles?.length || 1, 1)];
  const signal = brief?.signals?.[index % Math.max(brief?.signals?.length || 1, 1)];
  const metric = seededPick(metricFamilies, seed + index * 17);
  const percentile = shortNumber(seed + index * 19, 18, 62);
  const phaseWeeks = shortNumber(seed + index * 23, 3, 12);
  const title = plan.kind === "title" ? `${topicTitle} - Live Briefing` : plan.title;
  const subtitle = plan.subtitle;
  const bullets = [];

  switch (plan.kind) {
    case "title":
      bullets.push(
        wikiSummary ? `Live summary: ${wikiSummary}` : `Topic focus: ${topicTitle}`,
        article?.title ? `Current headline: ${article.title}` : `Live signal: ${signal || primaryKeyword}`,
        `Prepared for ${input.audience}`
      );
      break;
    case "current-state":
      bullets.push(
        wikiSummary ? `Current baseline: ${wikiSummary}` : `Current baseline around ${primaryKeyword}`,
        article?.title ? `Recent article: ${article.title}` : `Observed shifts in ${input.topic}`,
        `What is changing now for ${input.audience}`
      );
      break;
    case "stakeholders":
      bullets.push(
        `Primary decision-makers around ${primaryKeyword}`,
        `Operators, customers, and regulators each see the topic differently`,
        article?.source ? `Current coverage source: ${article.source}` : `Key groups that influence rollout`
      );
      break;
    case "constraints":
    case "barriers":
      bullets.push(
        `Constraint: limited data or execution capacity around ${primaryKeyword}`,
        `Constraint: adoption friction across teams`,
        `Constraint: timing, policy, or budget pressure based on live signals`
      );
      break;
    case "scenarios":
      bullets.push(
        `Base case: steady adoption and incremental progress`,
        `Upside case: faster execution and stronger signal quality`,
        `Downside case: delayed adoption or weaker alignment`
      );
      break;
    case "policy-shifts":
      bullets.push(
        article?.title ? `Latest policy-related signal: ${article.title}` : `Policy shifts affecting ${input.topic}`,
        wikiSummary ? `Reference context: ${wikiSummary}` : `Policy context is evolving quickly`,
        `Implications for compliance and planning`
      );
      break;
    case "clinical-context":
    case "patient-need":
      bullets.push(
        wikiSummary ? `Clinical baseline: ${wikiSummary}` : `Current care context for ${input.topic}`,
        article?.title ? `Recent article: ${article.title}` : `What patients or practitioners need now`,
        `Operational implications for the audience`
      );
      break;
    case "evidence":
      bullets.push(
        article?.title ? `Evidence point: ${article.title}` : `Evidence snapshot for ${input.topic}`,
        article?.source ? `Source: ${article.source}` : `Current evidence stream`,
        `What the evidence suggests for next steps`
      );
      break;
    case "workflow":
    case "implementation":
      bullets.push(
        `Current workflow to optimize: ${primaryKeyword}`,
        `Phase ${phaseWeeks}: execution and feedback cycles`,
        `Remove bottlenecks before scaling`
      );
      break;
    case "landscape":
      bullets.push(
        wikiSummary ? `Landscape anchor: ${wikiSummary}` : `Landscape around ${input.topic}`,
        article?.title ? `Live market signal: ${article.title}` : `Competitive or external signals`,
        `Where the topic stands today`
      );
      break;
    case "architecture":
    case "methods":
      bullets.push(
        `Core building blocks around ${primaryKeyword}`,
        `How the pieces fit together`,
        `Why the approach is different from alternatives`
      );
      break;
    case "use-cases":
    case "customer":
      bullets.push(
        `High-value use case for ${input.topic}`,
        `Customer or user signal: ${signal || primaryKeyword}`,
        `Adoption path for ${input.audience}`
      );
      break;
    case "economics":
    case "return":
      bullets.push(
        `Value driver: ${metric}`,
        `Potential improvement: ~${percentile}% depending on execution`,
        `Cost, benefit, and timing tradeoffs`
      );
      break;
    case "competition":
    case "risk":
      bullets.push(
        `Competitive or downside pressure around ${input.topic}`,
        `Risk signal: ${signal || "execution mismatch"}`,
        `What to monitor before scaling`
      );
      break;
    case "drivers":
      bullets.push(
        `Primary market or operating drivers`,
        article?.title ? `Current article: ${article.title}` : `Drivers behind change`,
        `Which signals matter most now`
      );
      break;
    case "baseline":
      bullets.push(
        wikiSummary ? `Baseline: ${wikiSummary}` : `Baseline for ${input.topic}`,
        article?.title ? `Current article: ${article.title}` : `Where you are today`,
        `What a good baseline should measure`
      );
      break;
    case "signals":
      bullets.push(
        signal ? `Live signal: ${signal}` : `Live signals around ${primaryKeyword}`,
        article?.title ? `Headline: ${article.title}` : `Recent change indicators`,
        `Signals should shape the recommendation`
      );
      break;
    case "impact":
      bullets.push(
        `Impact on ${input.audience}`,
        `Potential upside if the trend continues`,
        `Impact on cost, speed, or reach`
      );
      break;
    case "adoption":
      bullets.push(
        `Adoption path for the audience`,
        `What makes adoption easy or hard`,
        `How to reduce friction quickly`
      );
      break;
    case "tradeoffs":
      bullets.push(
        `Tradeoff 1: speed vs. control`,
        `Tradeoff 2: scope vs. depth`,
        `Tradeoff 3: short-term wins vs. long-term scale`
      );
      break;
    case "decision":
      bullets.push(
        `Decision criteria for ${input.topic}`,
        `What evidence is strong enough to move forward`,
        `What needs more validation`
      );
      break;
    case "gaps":
      bullets.push(
        `Gap 1: current state vs desired state`,
        `Gap 2: capability or data shortages`,
        `Gap 3: alignment or governance gaps`
      );
      break;
    case "perspectives":
      bullets.push(
        `Perspective 1: leadership`,
        `Perspective 2: operations`,
        `Perspective 3: customer or user`
      );
      break;
    case "direction":
      bullets.push(
        `Current direction for ${input.topic}`,
        `Momentum and next decisions`,
        `Which direction the live data supports`
      );
      break;
    case "problem":
      bullets.push(
        `Problem statement for ${input.topic}`,
        `Why the issue matters now`,
        `What breaks if nothing changes`
      );
      break;
    case "action":
    default:
      bullets.push(
        `Next move for ${input.topic}`,
        brief?.wiki?.url ? `Use source baseline: ${brief.wiki.url}` : `Action for ${input.audience}`,
        `Define one measurable follow-up step`
      );
      break;
  }

  return {
    title,
    subtitle,
    bullets,
    kind: plan.kind
  };
}

function buildLocalDeckOutline(input, seed, brief) {
  const blueprint = buildDeckBlueprint(input, brief, seed);
  return blueprint.map((plan, index) => buildSlideFromBlueprint(plan, input, seed, index, brief));
}

async function buildLLMDeckOutline(input, seed, brief) {
  const llmConfig = getGroqConfig();

  const blueprint = buildDeckBlueprint(input, brief, seed);

  const openai = new OpenAI({
    apiKey: llmConfig.apiKey,
    baseURL: llmConfig.baseURL
  });

  const seedHint = String(seed).slice(-6);

  const prompt = `Create a ${input.slides}-slide presentation outline as JSON for topic "${input.topic}".
Audience: ${input.audience}
Tone: ${input.tone}
Theme: ${input.theme}
Variation seed: ${seedHint}
Live data brief:
${JSON.stringify(brief, null, 2)}
Blueprint:
${JSON.stringify(blueprint, null, 2)}

Return strict JSON in this exact shape:
{
  "slides": [
    {
      "title": "...",
      "subtitle": "...",
      "bullets": ["...", "...", "..."]
    }
  ]
}
Rules:
- Exactly ${input.slides} slides.
- Every slide must have 3 to 5 concise bullets.
- Slide 1 must define the topic in plain language.
- Slide 2 must explain why now matters.
- Include the topic basics before moving into analysis or recommendations.
- Follow the supplied blueprint exactly, but write fresh content for each slide kind.
- Make wording fresh and different for this run.
- Use the live data brief as the factual basis for the slides.
- Do not include markdown or code fences.`;

  const completion = await openai.chat.completions.create({
    model: llmConfig.model,
    temperature: 1,
    messages: [
      {
        role: "system",
        content: `You are a presentation strategist using ${llmConfig.provider}. Return only valid JSON and no extra commentary.`
      },
      {
        role: "user",
        content: prompt
      }
    ],
    response_format: { type: "json_object" }
  });

  const text = completion.choices?.[0]?.message?.content || "";
  try {
    const parsed = JSON.parse(text);
    if (!parsed?.slides || !Array.isArray(parsed.slides)) return null;

    const cleaned = parsed.slides
      .map((slide, i) => {
        const plan = blueprint[i] || blueprint[blueprint.length - 1];
        const title = String(slide?.title || plan?.title || `Slide ${i + 1}`).slice(0, 120).trim();
        const subtitle = String(slide?.subtitle || plan?.subtitle || "").slice(0, 160).trim();
        const bullets = Array.isArray(slide?.bullets)
          ? slide.bullets.map((b) => String(b).replace(/\s+/g, " ").trim()).filter(Boolean).slice(0, 5)
          : [];

        if (!title || bullets.length < 3) return null;
        return { title, subtitle, bullets, kind: plan?.kind || "action" };
      })
      .filter(Boolean);

    if (cleaned.length < input.slides) return null;
    return cleaned;
  } catch {
    return null;
  }
}

export async function buildSlideContent(input) {
  const brief = await fetchLiveTopicBrief(input.topic);
  const seed = makeSeed(input.topic + JSON.stringify(brief.signals || []) + JSON.stringify(brief.articles || []));
  const llmSlides = await buildLLMDeckOutline(input, seed, brief);
  return llmSlides.slice(0, input.slides);
}