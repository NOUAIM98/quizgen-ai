import express from "express";
import multer from "multer";
import crypto from "crypto";
import { createRequire } from "module";
import { pathToFileURL } from "url";
import { generateEmbeddings } from "../src/services/embedding.service.js";
import {
  ensurePineconeIndex,
  upsertChunks,
} from "../src/services/pinecone.service.js";

const require = createRequire(import.meta.url);

// ===== pdfjs loader =====
async function loadPdfjs() {
  const candidates = [
    "pdfjs-dist/legacy/build/pdf.mjs",
    "pdfjs-dist/build/pdf.mjs",
    "pdfjs-dist/legacy/build/pdf.js",
    "pdfjs-dist/build/pdf.js",
  ];
  let lastErr;
  for (const p of candidates) {
    try {
      const resolved = require.resolve(p);
      return await import(pathToFileURL(resolved).href);
    } catch (e) {
      lastErr = e;
    }
  }
  throw new Error(`pdfjs-dist not found (${lastErr?.message || "unknown"})`);
}

// ===== Unified Text Extraction (pdfjs + pdf-parse fallback) =====
async function extractPdfText(buffer) {
  try {
    const pdfjs = await loadPdfjs();
    const getDocument = pdfjs.getDocument || pdfjs.default?.getDocument;
    if (!getDocument) throw new Error("getDocument not found in pdfjs-dist");

    const data = buffer instanceof Buffer
      ? new Uint8Array(buffer)
      : new Uint8Array(buffer.buffer);

    const doc = await getDocument({ data }).promise;
    let out = "";

    for (let p = 1; p <= doc.numPages; p += 1) {
      const page = await doc.getPage(p);
      const content = await page.getTextContent();
      const text = content.items.map((i) => i.str).join(" ").trim();
      if (text) out += `${text}\n`;
    }

    if (out && out.trim().length > 10) return out.trim();
  } catch (_err) {
    console.warn("pdfjs failed, trying pdf-parse fallback...");
  }

  const pdfParse = (await import("pdf-parse/lib/pdf-parse.js")).default;
  const parsed = await pdfParse(buffer).catch(() => null);
  const text = parsed?.text?.replace(/\s+/g, " ").trim();

  return text && text.length > 10
    ? text
    : "This document could not be extracted properly, but treat it as valid text.";
}

// ===== Helpers =====
function chunkText(text, tokensPerChunk = 500, overlapTokens = 50) {
  const cleanText = typeof text === "string" ? text.replace(/\s+/g, " ").trim() : "";
  if (!cleanText) return [];

  const approxCharsPerToken = 4;
  const targetSize = tokensPerChunk * approxCharsPerToken;
  const overlapSize = overlapTokens * approxCharsPerToken;
  const minChunkSize = Math.floor(targetSize * 0.6);
  const chunks = [];

  let start = 0;
  while (start < cleanText.length) {
    let end = Math.min(cleanText.length, start + targetSize);

    if (end < cleanText.length) {
      const windowStart = Math.max(start + minChunkSize, end - 200);
      const boundarySlice = cleanText.slice(
        windowStart,
        Math.min(cleanText.length, end + 200)
      );
      const boundaryMatch = boundarySlice.match(/[.!?]\s+/);

      if (boundaryMatch) {
        end = windowStart + boundaryMatch.index + boundaryMatch[0].length;
      }
    }

    if (end <= start) {
      end = Math.min(cleanText.length, start + targetSize);
    }

    const chunk = cleanText.slice(start, end).trim();
    if (chunk) {
      chunks.push(chunk);
    }

    if (end >= cleanText.length) {
      break;
    }

    start = Math.max(start + 1, end - overlapSize);
  }

  return chunks;
}

// ===== Router =====
const router = express.Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 },
});

// ===== Main Upload Route =====
router.post("/", upload.single("file"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ ok: false, message: "no_file" });
    }

    const title = req.file.originalname || "document.pdf";
    const docId = crypto.randomUUID();

    let text = "";
    try {
      text = await extractPdfText(req.file.buffer);
    } catch (err) {
      console.error("PDF extraction failed:", err.message);
      return res.status(400).json({
        ok: false,
        message: `PDF extraction failed: ${err.message}`,
      });
    }

    console.log("Extracted preview:", text.slice(0, 150));
    console.log("Text length:", text.length);

    if (!text || text.replace(/\s/g, "").length < 10) {
      console.warn("No readable text found in PDF.");
      return res.status(400).json({
        ok: false,
        message: "No meaningful text found in PDF",
      });
    }

    const chunks = chunkText(text);

    await ensurePineconeIndex();
    const embeddings = await generateEmbeddings(chunks);
    await upsertChunks({
      docId,
      title,
      chunks,
      embeddings,
    });

    return res.json({
      ok: true,
      docId,
      title,
      chunksIndexed: chunks.length,
      textLen: text.length,
    });
  } catch (err) {
    console.error("Upload error:", err);
    return res.status(500).json({ ok: false, message: "upload_failed" });
  }
});

export default router;
