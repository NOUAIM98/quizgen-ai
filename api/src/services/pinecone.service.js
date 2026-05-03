import { Pinecone } from "@pinecone-database/pinecone";

const REQUIRED_VARS = ["PINECONE_API_KEY", "PINECONE_INDEX_NAME"];
for (const key of REQUIRED_VARS) {
  if (!process.env[key]) {
    throw new Error(`Missing env var: ${key}`);
  }
}

const pinecone = new Pinecone({
  apiKey: process.env.PINECONE_API_KEY,
});

const indexName = process.env.PINECONE_INDEX_NAME;
const index = pinecone.index(indexName);

export async function ensurePineconeIndex() {
  const indexes = await pinecone.listIndexes();
  const exists = indexes.indexes?.some((item) => item.name === indexName);

  if (!exists) {
    throw new Error(`Pinecone index "${indexName}" does not exist`);
  }

  return index;
}

export async function upsertChunks({
  docId,
  title,
  chunks,
  embeddings,
  namespace,
}) {
  if (!docId) {
    throw new Error("upsertChunks requires docId");
  }

  if (!Array.isArray(chunks) || chunks.length === 0) {
    throw new Error("upsertChunks requires a non-empty chunks array");
  }

  if (!Array.isArray(embeddings) || embeddings.length !== chunks.length) {
    throw new Error("upsertChunks requires embeddings aligned to chunks");
  }

  const records = chunks.map((chunk, i) => ({
    id: `${docId}_chunk_${i}`,
    values: embeddings[i],
    metadata: {
      docId,
      title: title || "untitled",
      text: chunk,
      chunkIndex: i,
    },
  }));

  const target = namespace ? index.namespace(namespace) : index;
  await target.upsert(records);

  return {
    docId,
    upsertedCount: records.length,
  };
}

export async function queryChunks({
  vector,
  topK = 5,
  docId,
  namespace,
}) {
  if (!Array.isArray(vector) || vector.length === 0) {
    throw new Error("queryChunks requires a non-empty vector");
  }

  const target = namespace ? index.namespace(namespace) : index;

  const response = await target.query({
    vector,
    topK,
    includeMetadata: true,
    filter: docId ? { docId: { $eq: docId } } : undefined,
  });

  return (response.matches || []).map((match) => ({
    id: match.id,
    score: match.score,
    text: match.metadata?.text || "",
    title: match.metadata?.title || "",
    docId: match.metadata?.docId || "",
    chunkIndex: match.metadata?.chunkIndex,
  }));
}
