import "dotenv/config";
import path from "path";
import { fileURLToPath } from "url";
import { z } from "zod";
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { CallToolRequestSchema, ListToolsRequestSchema } from "@modelcontextprotocol/sdk/types.js";
import { generatePresentation } from "../src/server/services/pptGenerator.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, "..");

const ToolInputSchema = z.object({
  topic: z.string().min(3),
  audience: z.string().default("general audience"),
  tone: z.string().default("professional"),
  slides: z.number().int().min(5).max(20).default(8),
  theme: z.enum(["corporate", "creative", "minimal", "academic"]).default("corporate")
});

const server = new Server(
  { name: "ppt-generator-mcp", version: "1.0.0" },
  { capabilities: { tools: {} } }
);

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [
    {
      name: "generate_ppt",
      description: "Generate a PowerPoint presentation for any topic",
      inputSchema: {
        type: "object",
        properties: {
          topic: { type: "string", description: "Main topic for the presentation" },
          audience: { type: "string", description: "Target audience" },
          tone: { type: "string", description: "Tone style, e.g., professional, friendly" },
          slides: { type: "number", description: "Number of slides, between 5 and 20" },
          theme: {
            type: "string",
            enum: ["corporate", "creative", "minimal", "academic"],
            description: "Visual theme"
          }
        },
        required: ["topic"]
      }
    }
  ]
}));

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  if (request.params.name !== "generate_ppt") {
    throw new Error(`Unknown tool: ${request.params.name}`);
  }

  const parsed = ToolInputSchema.parse(request.params.arguments || {});
  const result = await generatePresentation(parsed, projectRoot);

  return {
    content: [
      {
        type: "text",
        text: JSON.stringify({ ok: true, ...result }, null, 2)
      }
    ]
  };
});

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((err) => {
  console.error("MCP server failed:", err);
  process.exit(1);
});