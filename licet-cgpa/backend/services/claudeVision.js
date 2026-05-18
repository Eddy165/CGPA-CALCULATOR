// LICET Academic Intelligence — Ollama Vision Service
// Model priority: qwen2.5vl:7b → llava:13b → llava:7b → mock fallback
// Switches from Anthropic/OpenRouter to local Ollama for zero-cost extraction

const OLLAMA_URL = process.env.OLLAMA_URL || "http://localhost:11434";

const VISION_MODELS = ["qwen2.5vl:7b", "llava:13b", "llava:7b"];

const SYSTEM_PROMPT = `You are a precision table extractor for LICET (Loyola-ICAM College of Engineering and Technology) academic result portal screenshots.

Your ONLY task is to extract course result rows from the visible HTML table.

OUTPUT: Return ONLY a valid JSON array. No markdown, no code fences, no explanation.
Start the output with [ and end with ]. Nothing else.

SCHEMA (one object per table row):
{
  "semester": "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8",
  "courseCode": "MA24101",
  "courseName": "Calculus for Engineers",
  "grade": "O" | "A+" | "A" | "B+" | "B" | "C" | "U" | "F",
  "result": "P" | "F" | null,
  "examType": "REGULAR" | "REVALUATION" | "ARREAR",
  "examPeriod": "NOV/DEC2024"
}

EXTRACTION RULES (follow every one exactly):
1. Read the SEM column: "1SEM" means semester "1", "3SEM" means "3"
2. If page TITLE or header says "REVALUATION RESULT" then ALL rows have examType "REVALUATION"
3. If page TITLE says "ARREAR" then examType is "ARREAR"
4. Otherwise examType is "REGULAR"
5. Grade normalization: strip spaces, uppercase. "a+" becomes "A+", "O " becomes "O"
6. If grade cell shows "U" (often red) — grade is "U", result is "F"
7. Course code: remove ALL spaces. "MA 24101" becomes "MA24101"
8. Exam period: extract from dropdown or header. Format "NOV/DEC2025" (no spaces)
9. Extract EVERY visible data row — do not stop early
10. If a field is genuinely unreadable set it to null — do NOT guess
11. Do NOT include header rows — only data rows
12. Do NOT skip rows because one field looks uncertain`;

async function getAvailableVisionModel() {
  try {
    const res = await fetch(`${OLLAMA_URL}/api/tags`, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) return null;
    const { models } = await res.json();
    if (!Array.isArray(models)) return null;
    const available = models.map(m => m.name);
    for (const preferred of VISION_MODELS) {
      const baseName = preferred.split(":")[0];
      if (available.some(a => a.startsWith(baseName))) return preferred;
    }
    return null;
  } catch {
    return null;
  }
}

function stripFences(text) {
  return text
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/, "")
    .trim();
}

async function parseWithOllama(imageBuffer, mimeType) {
  const model = await getAvailableVisionModel();
  if (!model) return { results: [], error: "NO_VISION_MODEL", usedMock: true, model: null };

  const base64 = imageBuffer.toString("base64");
  const prompt = SYSTEM_PROMPT + "\n\nExtract all course result rows from this image.";

  const body = {
    model,
    messages: [{ role: "user", content: prompt, images: [base64] }],
    stream: false,
    options: { temperature: 0, num_predict: 2048 },
  };

  try {
    const response = await fetch(`${OLLAMA_URL}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(120000), // 2 min timeout
    });

    if (!response.ok) throw new Error(`Ollama responded ${response.status}`);
    const data = await response.json();
    const rawText = data.message?.content?.trim() || "[]";
    const cleaned = stripFences(rawText);

    try {
      const parsed = JSON.parse(cleaned);
      if (!Array.isArray(parsed)) throw new Error("Not an array");
      return { results: parsed, error: null, model };
    } catch {
      // One retry with explicit format reminder
      const retryBody = {
        ...body,
        messages: [{
          role: "user",
          content: `Your previous response was not a valid JSON array. Return ONLY this format starting with [ and ending with ]:\n[{"semester":"X","courseCode":"...","courseName":"...","grade":"...","result":"P","examType":"REGULAR","examPeriod":"..."}]\nNo other text. No markdown. Just the JSON array.`,
          images: [base64],
        }],
      };
      const retryRes = await fetch(`${OLLAMA_URL}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(retryBody),
        signal: AbortSignal.timeout(120000),
      });
      const retryData = await retryRes.json();
      const retryText = stripFences(retryData.message?.content?.trim() || "[]");
      const retryParsed = JSON.parse(retryText);
      return { results: Array.isArray(retryParsed) ? retryParsed : [], error: null, model };
    }
  } catch (err) {
    return { results: [], error: err.message, usedMock: false, model };
  }
}

// Legacy export name kept for backward compatibility with parseResults.js
async function parseImageWithClaude(imageBuffer, mimeType) {
  const { results, error, usedMock, model } = await parseWithOllama(imageBuffer, mimeType);

  // If Ollama unavailable or failed — check if there's an OpenRouter API key as fallback
  if ((usedMock || results.length === 0) && process.env.ANTHROPIC_API_KEY) {
    try {
      const parsed = await parseImageWithOpenRouter(imageBuffer, mimeType);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    } catch (e) {
      console.warn("OpenRouter fallback also failed:", e.message);
    }
  }

  if (usedMock || results.length === 0) {
    throw new Error(error || "NO_RESULTS_PARSED");
  }
  return results;
}

// OpenRouter fallback (kept from original — used only if ANTHROPIC_API_KEY is set)
async function parseImageWithOpenRouter(imageBuffer, mimeType, model = "anthropic/claude-3.5-sonnet") {
  const base64Image = imageBuffer.toString("base64");
  const normalizedMimeType = mimeType === "image/jpg" ? "image/jpeg" : mimeType;

  const payload = {
    model,
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: [
        { type: "text", text: "Extract the results from this image. Output only the raw JSON array." },
        { type: "image_url", image_url: { url: `data:${normalizedMimeType};base64,${base64Image}` } }
      ]}
    ],
  };

  const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${process.env.ANTHROPIC_API_KEY}`,
      "Content-Type": "application/json",
      "HTTP-Referer": "http://localhost:3000",
      "X-Title": "LICET Dashboard",
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    if (model === "anthropic/claude-3.5-sonnet") {
      return parseImageWithOpenRouter(imageBuffer, mimeType, "meta-llama/llama-3.2-11b-vision-instruct:free");
    }
    throw new Error(`OpenRouter API failed: ${response.statusText}`);
  }

  const json = await response.json();
  if (!json.choices?.length) throw new Error("No choices from OpenRouter");
  let text = json.choices[0].message.content.trim();
  if (text.startsWith("```")) text = text.replace(/^```(json)?/i, "").replace(/```$/i, "").trim();
  return JSON.parse(text);
}

// Export Ollama status checker for UI indicator
async function getOllamaStatus() {
  const model = await getAvailableVisionModel();
  return { ready: !!model, model, ollamaUrl: OLLAMA_URL };
}

module.exports = { parseImageWithClaude, getOllamaStatus };
