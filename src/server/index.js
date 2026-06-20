import dotenv from "dotenv";
dotenv.config();
import express from "express";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import { z } from "zod";
import { generatePresentation } from "./services/pptGenerator.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, "../..");

const app = express();
const port = Number(process.env.PORT || 8787);

app.use(cors());
app.use(express.json({ limit: "2mb" }));
app.use("/generated", express.static(path.join(projectRoot, "generated")));

if (process.env.NODE_ENV === "production") {
  app.use(express.static(path.join(projectRoot, "dist/client")));
}

const GenerateRequestSchema = z.object({
  topic: z.string().min(3),
  audience: z.string().default("general audience"),
  tone: z.string().default("professional"),
  slides: z.number().int().min(5).max(20).default(8),
  theme: z.enum(["corporate", "creative", "minimal", "academic"]).default("corporate")
});

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "ppt-generator-api" });
});

app.post("/api/generate", async (req, res) => {
  try {
    const input = GenerateRequestSchema.parse(req.body);
    const result = await generatePresentation(input, projectRoot);
    res.json({ ok: true, ...result });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ ok: false, error: "Invalid input", details: error.flatten() });
    }

    console.error("Generation failed", error);
    res.status(500).json({ ok: false, error: "Failed to generate presentation" });
  }
});

if (process.env.NODE_ENV === "production") {
  app.get("*", (_req, res) => {
    res.sendFile(path.join(projectRoot, "dist/client/index.html"));
  });
}

app.listen(port, () => {
  console.log(`API running on http://localhost:${port}`);
});