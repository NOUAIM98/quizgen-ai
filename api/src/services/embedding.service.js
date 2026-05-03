import { embedText } from "../utils/vertex.js";

export async function generateEmbedding(text) {
  const input = typeof text === "string" ? text.trim() : "";

  if (!input) {
    throw new Error("generateEmbedding requires non-empty text");
  }

  const values = await embedText(input);

  if (!Array.isArray(values) || values.length === 0) {
    throw new Error("Embedding model returned no vector values");
  }

  return values;
}

export async function generateEmbeddings(texts = []) {
  if (!Array.isArray(texts) || texts.length === 0) {
    throw new Error("generateEmbeddings requires a non-empty array of texts");
  }

  return Promise.all(texts.map((text) => generateEmbedding(text)));
}
