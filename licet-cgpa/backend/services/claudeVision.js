const Anthropic = require("@anthropic-ai/sdk");

const VISION_SYSTEM_PROMPT = `
You are an academic result parser for LICET (Loyola-ICAM College of 
Engineering and Technology). Extract ALL course results from this image.

Return ONLY a valid JSON array with no extra text, no markdown, no code 
fences. Structure:
[
  {
    "semester": "1SEM" | "2SEM" | "3SEM" | "4SEM",
    "courseCode": "MA24101",
    "courseName": "Calculus for Engineers",
    "grade": "O" | "A+" | "A" | "B+" | "B" | "C" | "U" | "F",
    "result": "P" | "F",
    "examType": "REGULAR" | "REVALUATION" | "ARREAR",
    "examPeriod": "NOV/DEC2024" | "APR/MAY2025" | "NOV/DEC2025" | etc.
  }
]

Rules:
- If the page header says "REVALUATION RESULT", mark examType as REVALUATION
- Parse ALL visible rows in the table, not just a few
- Normalize grade: remove spaces, uppercase always
- If grade column shows a dash or blank, skip that row
- If two rows exist for same courseCode, include both — the system will handle conflict resolution
`;

async function parseImageWithOpenRouter(imageBuffer, mimeType, model = "anthropic/claude-3.5-sonnet") {
  const base64Image = imageBuffer.toString("base64");
  const url = "https://openrouter.ai/api/v1/chat/completions";
  
  // Normalize MIME type
  let normalizedMimeType = mimeType;
  if (mimeType === "image/jpg") {
    normalizedMimeType = "image/jpeg";
  }

  console.log(`Sending image to OpenRouter using model: ${model}...`);

  const payload = {
    model: model,
    messages: [
      {
        role: "system",
        content: VISION_SYSTEM_PROMPT
      },
      {
        role: "user",
        content: [
          {
            type: "text",
            text: "Extract the results from this image according to the system instructions. Output only the raw JSON array."
          },
          {
            type: "image_url",
            image_url: {
              url: `data:${normalizedMimeType};base64,${base64Image}`
            }
          }
        ]
      }
    ]
  };

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${process.env.ANTHROPIC_API_KEY}`,
      "Content-Type": "application/json",
      "HTTP-Referer": "http://localhost:3000",
      "X-Title": "LICET Dashboard"
    },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const errText = await response.text();
    // If it's a 404/Not Found or other failure for Claude, try falling back to Llama 3.2 Vision Free
    if (model === "anthropic/claude-3.5-sonnet") {
      console.warn(`Claude-3.5-Sonnet failed on OpenRouter (${response.status} - ${errText}). Trying fallback to meta-llama/llama-3.2-11b-vision-instruct:free...`);
      return parseImageWithOpenRouter(imageBuffer, mimeType, "meta-llama/llama-3.2-11b-vision-instruct:free");
    }
    throw new Error(`OpenRouter API failed: ${response.statusText} - ${errText}`);
  }

  const json = await response.json();
  
  if (!json.choices || json.choices.length === 0) {
    if (model === "anthropic/claude-3.5-sonnet") {
      console.warn("Claude-3.5-Sonnet returned empty choice. Trying fallback to meta-llama/llama-3.2-11b-vision-instruct:free...");
      return parseImageWithOpenRouter(imageBuffer, mimeType, "meta-llama/llama-3.2-11b-vision-instruct:free");
    }
    throw new Error("No choices returned from OpenRouter");
  }

  let resultText = json.choices[0].message.content.trim();

  // Strip markdown formatting if any
  if (resultText.startsWith("```")) {
    resultText = resultText.replace(/^```(json)?/i, "").replace(/```$/i, "").trim();
  }

  return JSON.parse(resultText);
}

async function parseImageWithClaude(imageBuffer, mimeType, retryCount = 0) {
  const apiKey = process.env.ANTHROPIC_API_KEY || "";
  
  // Dynamically route to OpenRouter if openrouter key is detected
  if (apiKey.startsWith("sk-or-v1-")) {
    console.log("Detecting OpenRouter API key... Routing to OpenRouter Claude-3.5-Sonnet.");
    return parseImageWithOpenRouter(imageBuffer, mimeType);
  }

  // Normalize MIME type
  let normalizedMimeType = mimeType;
  if (mimeType === "image/jpg") {
    normalizedMimeType = "image/jpeg";
  }

  try {
    const anthropic = new Anthropic({ apiKey });
    const base64Image = imageBuffer.toString("base64");
    
    const response = await anthropic.messages.create({
      model: "claude-3-5-sonnet-20241022",
      max_tokens: 4096,
      system: VISION_SYSTEM_PROMPT,
      messages: [
        {
          role: "user",
          content: [
            {
              type: "image",
              source: {
                type: "base64",
                media_type: normalizedMimeType,
                data: base64Image,
              },
            },
            {
              type: "text",
              text: "Extract the results from this image according to the system instructions. Output only the raw JSON array."
            }
          ],
        },
      ],
    });

    let resultText = response.content[0].text.trim();
    
    // Attempt to strip any markdown formatting just in case
    if (resultText.startsWith("```")) {
      resultText = resultText.replace(/^```(json)?/i, "").replace(/```$/i, "").trim();
    }

    return JSON.parse(resultText);
  } catch (error) {
    console.error("Error parsing image with Claude:", error);
    if (retryCount < 1) {
      console.log("Retrying Claude Vision parsing...");
      return parseImageWithClaude(imageBuffer, mimeType, retryCount + 1);
    }
    throw new Error("Failed to parse image after retry: " + error.message);
  }
}

module.exports = { parseImageWithClaude };
