# Beginner Step-by-Step Guide: Build an Automatic PPT Generator Agent with MCP

This guide is written for beginners and maps exactly to the project created in this folder.

## Goal

Build an MCP-powered agent that:
- Generates PowerPoint files for any topic
- Produces fresh wording/structure every generation
- Offers a professional, interactive UI in browser

---

## Step 1: Install Required Software

1. Install Node.js LTS from official website.
2. Install VS Code (if not already installed).
3. Open PowerShell and confirm:

```powershell
node -v
npm -v
```

If these commands fail, restart your PC or fix PATH.

---

## Step 2: Open Project in VS Code

1. Open VS Code.
2. Use **File > Open Folder**.
3. Choose this folder: `PPT generator`.
4. Open terminal in VS Code: **Terminal > New Terminal**.

---

## Step 3: Install Project Dependencies

Run:

```powershell
npm install
```

This installs:
- MCP SDK
- Express backend
- PPT generator library
- Vite frontend tooling
- Optional OpenAI SDK support

---

## Step 4: Configure Environment

Create `.env` from template:

```powershell
Copy-Item .env.example .env
```

Edit `.env` values:

- `PORT=8787`
- `VITE_API_BASE_URL=http://localhost:8787`
- `OPENAI_API_KEY=` optional but recommended
- `OPENAI_MODEL=gpt-4.1-mini`

If `OPENAI_API_KEY` is empty, local dynamic generator still works.

---

## Step 5: Run Full App (UI + Backend)

```powershell
npm run dev
```

Open in browser:
- `http://localhost:5173`

Now you can generate PPT from UI.

---

## Step 6: Generate First PPT

1. Enter topic (example: `AI in Agriculture`).
2. Choose audience and tone.
3. Select theme and slides count.
4. Click **Generate PPT**.
5. Download file from generated result panel.

Generated files are stored in `generated/`.

---

## Step 7: Why Content Changes Every Time

This project intentionally varies output by:

1. Runtime seed generated from topic + current timestamp
2. Randomized narrative strategy selection
3. Rotating content angles and bullet patterns
4. Optional LLM generation with high creativity temperature

So repeated generations of the same topic produce different content.

---

## Step 8: Run MCP Server Separately

If you want MCP-only mode:

```powershell
npm run start:mcp
```

MCP server file is `mcp/server.js`.
Tool name exposed: `generate_ppt`.

---

## Step 9: Connect MCP Server in VS Code/MCP Client

Use config example in `mcp/mcp-config.example.json`.

Typical MCP config block:

```json
{
  "servers": {
    "ppt-generator": {
      "type": "stdio",
      "command": "node",
      "args": ["mcp/server.js"],
      "cwd": "YOUR_PROJECT_PATH"
    }
  }
}
```

Update `cwd` to your local folder.

---

## Step 10: Call MCP Tool

Use tool `generate_ppt` with payload like:

```json
{
  "topic": "Cybersecurity for Small Businesses",
  "audience": "non-technical founders",
  "tone": "professional",
  "slides": 10,
  "theme": "corporate"
}
```

Output includes file name and download path.

---

## Step 11: Build for Production

```powershell
npm run build
npm run start
```

Backend serves built frontend in production mode.

---

## Step 12: Project Structure Explained

- `src/server/index.js`: Express API routes
- `src/server/services/contentEngine.js`: dynamic content creation (local + optional LLM)
- `src/server/services/pptGenerator.js`: PPTX creation logic and themes
- `src/client/index.html`: UI structure
- `src/client/styles.css`: professional visual design + animations
- `src/client/main.js`: UI interactivity and API calls
- `mcp/server.js`: MCP tool server
- `generated/`: final PPT files

---

## Step 13: Beginner Practice Tasks

1. Add a new theme in `pptGenerator.js`.
2. Add image placeholder slides.
3. Add a custom field for language.
4. Add speaker notes generation.
5. Add company branding upload.

---

## Common Errors

### `npm` is not recognized
Node.js is not installed correctly or PATH is missing. Reinstall Node.js and restart terminal.

### API 500 error
Check backend logs in terminal and confirm request body has valid `topic`.

### No LLM response
Set valid `OPENAI_API_KEY` and restart dev server.

---

You now have a complete beginner-friendly MCP PPT generator foundation that is extendable for advanced workflows.