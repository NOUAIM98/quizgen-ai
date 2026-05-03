import express from "express";
import { GoogleGenerativeAI } from "@google/generative-ai";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import { generateEmbedding } from "../src/services/embedding.service.js";
import {
  ensurePineconeIndex,
  queryChunks,
} from "../src/services/pinecone.service.js";
import { generateQuizFromContext } from "../src/services/gemini.service.js";

const router = express.Router();
const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "../.env") });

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

function stringifyErr(err) {
  return {
    name: err?.name,
    message: err?.message,
    status: err?.status,
    data: err?.response?.data ?? err?.error ?? null,
  };
}

function buildQueryText({ topic, docId }) {
  if (topic?.trim()) {
    return topic.trim();
  }

  if (docId?.trim()) {
    return `Generate quiz questions for document ${docId.trim()}`;
  }

  return "";
}

function buildContextFromMatches(matches) {
  return matches
    .map((match) => match.text?.trim())
    .filter(Boolean)
    .join("\n\n");
}

router.get("/ping", async (_req, res) => {
  try {
    const genAI = makeGenAI();
    const candidates = candidateModels();
    let lastErr;

    for (const name of candidates) {
      try {
        const model = genAI.getGenerativeModel({ model: name });
        const result = await model.generateContent("ping");
        return res.json({ ok: true, model: name, text: result.response.text() });
      } catch (err) {
        lastErr = err;
      }
    }

    return res.status(500).json({
      ok: false,
      message: "All models failed",
      error: stringifyErr(lastErr),
    });
  } catch (err) {
    return res.status(500).json({ ok: false, message: stringifyErr(err) });
  }
});

router.post("/generate", async (req, res) => {
  try {
    let { topic = "", docId = "", n = 10 } = req.body || {};
    n = Math.max(5, Math.min(30, Number(n) || 10));

    if (!topic?.trim() && !docId?.trim()) {
      return res.status(400).json({
        ok: false,
        message: "Provide either topic or document",
      });
    }

    await ensurePineconeIndex();

    const queryText = buildQueryText({ topic, docId });
    const queryVector = await generateEmbedding(queryText);
    const matches = await queryChunks({
      vector: queryVector,
      topK: 5,
      docId: docId?.trim() || undefined,
    });

    if (!matches.length) {
      return res.status(400).json({
        ok: false,
        message: docId?.trim()
          ? "No document context found for this upload. Re-upload the document and try again."
          : "No uploaded document context found. Upload a document before generating a quiz.",
      });
    }

    const context = buildContextFromMatches(matches);
    if (!context || context.replace(/\s/g, "").length < 20) {
      return res.status(400).json({
        ok: false,
        message: "Retrieved document context was empty. Re-upload the document and try again.",
      });
    }

    const { quiz, usedModel } = await generateQuizFromContext({ context, n });
    console.log("used model:", usedModel);
    console.log("retrieved chunks:", matches.length);

    return res.json({ ok: true, quiz, count: quiz.length });
  } catch (err) {
    console.error(" /api/quiz/generate:", stringifyErr(err) || err);
    return res.status(500).json({
      ok: false,
      message: err?.message || "Quiz generation failed",
    });
  }
});

export default router;
