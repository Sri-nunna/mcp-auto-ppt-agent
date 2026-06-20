const form = document.getElementById("generator-form");
const statusEl = document.getElementById("status");
const resultEl = document.getElementById("result");
const fileNameEl = document.getElementById("file-name");
const downloadLinkEl = document.getElementById("download-link");
const slidesInput = document.getElementById("slides");
const slidesValue = document.getElementById("slides-value");
const generateBtn = document.getElementById("generate-btn");

slidesInput.addEventListener("input", () => {
  slidesValue.textContent = slidesInput.value;
});

function setStatus(state, message) {
  statusEl.className = `status ${state}`;
  statusEl.textContent = message;
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const payload = {
    topic: document.getElementById("topic").value.trim(),
    audience: document.getElementById("audience").value.trim() || "general audience",
    tone: document.getElementById("tone").value,
    theme: document.getElementById("theme").value,
    slides: Number(slidesInput.value)
  };

  if (payload.topic.length < 3) {
    setStatus("error", "Please enter a topic with at least 3 characters.");
    return;
  }

  setStatus("loading", "Generating your presentation. Please wait...");
  resultEl.classList.add("hidden");
  generateBtn.disabled = true;
  generateBtn.textContent = "Generating...";

  try {
    const response = await fetch("/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    const data = await response.json();
    if (!response.ok || !data.ok) {
      throw new Error(data.error || "Generation failed");
    }

    fileNameEl.textContent = data.fileName;
    downloadLinkEl.href = data.downloadUrl;
    resultEl.classList.remove("hidden");
    setStatus("success", "Presentation generated successfully.");
  } catch (error) {
    setStatus("error", `Generation failed: ${error.message}`);
  } finally {
    generateBtn.disabled = false;
    generateBtn.textContent = "Generate PPT";
  }
});