import { GoogleGenerativeAI } from "@google/generative-ai";

function makeGenAI() {
  const apiKey =
    process.env.GOOGLE_API_KEY ||
    process.env.GEMINI_API_KEY ||
    process.env.GOOGLE_API_KEY_V1 ||
    "";

  if (!apiKey) {
    throw new Error("Missing Gemini API key. Set GOOGLE_API_KEY (or GEMINI_API_KEY).");
  }

  return new GoogleGenerativeAI(apiKey, {
    apiEndpoint: "https://generativelanguage.googleapis.com/v1beta",
  });
}

function candidateModels() {
  const preferred = (process.env.GEMINI_MODEL || "gemini-2.5-flash").trim();
  const addVariants = (name) =>
    name.startsWith("models/") ? [name, name.replace(/^models\//, "")] : [name, `models/${name}`];

  const out = new Set([
    ...addVariants(preferred),
    ...addVariants("gemini-2.5-flash"),
  ]);

  return [...out];
}

function extractQuizArray(raw) {
  if (!raw || typeof raw !== "string") return [];

  let text = raw.replace(/```json\s*([\s\S]*?)\s*```/gi, "$1").trim();
  const match = text.match(/\[[\s\S]*\]/);
  if (match) text = match[0];

  text = text
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/,\s*([}\]])/g, "$1");

  try {
    const parsed = JSON.parse(text);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function normalizeQuizItems(items) {
  return items.map((item) => {
    const options = Array.isArray(item?.options) && item.options.length >= 5
      ? item.options.slice(0, 5)
      : ["Option A", "Option B", "Option C", "Option D", "Option E"];

    let answer = item?.answer;
    if (!options.includes(answer)) answer = options[0];

    return {
      question: item?.question || "Untitled question",
      options,
      answer,
      explanation: item?.explanation || "No explanation provided.",
    };
  });
}

export function buildQuizPrompt({ context, n = 10 }) {
  return `
You are a quiz generator. Use ONLY the following context to generate questions.
Do not use outside knowledge.

Return ONLY a valid JSON array like this:
[
  {
    "question": "string",
    "options": ["A", "B", "C", "D", "E"],
    "answer": "exact text of correct option",
    "explanation": "short reason"
  }
]

Rules:
- Exactly 5 distinct options per question.
- "answer" MUST be one of the options verbatim.
- Keep explanations concise.

CONTEXT:
"""${context}"""

TASK:
Generate ${n} multiple-choice questions based on the context above.
`.trim();
}

export async function generateQuizFromContext({ context, n = 10 }) {
  const cleanContext = typeof context === "string" ? context.trim() : "";
  if (!cleanContext) {
    throw new Error("generateQuizFromContext requires non-empty context");
  }

  const prompt = buildQuizPrompt({ context: cleanContext, n });
  const genAI = makeGenAI();
  const candidates = candidateModels();

  let rawText = "";
  let usedModel = "";
  let lastErr;

  for (const modelName of candidates) {
    try {
      const model = genAI.getGenerativeModel({ model: modelName });
      const result = await model.generateContent(prompt);
      rawText = result?.response?.text?.() || "";
      if (rawText) {
        usedModel = modelName;
        break;
      }
    } catch (err) {
      lastErr = err;
    }
  }

  if (!rawText) {
    const message = lastErr?.message || "Gemini generation failed";
    throw new Error(message);
  }

  const quiz = normalizeQuizItems(extractQuizArray(rawText));
  if (quiz.length === 0) {
    throw new Error("Empty quiz output");
  }

  return {
    quiz,
    rawText,
    usedModel,
  };
}
