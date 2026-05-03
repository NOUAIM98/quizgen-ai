# Memory: Patterns

Recurring solutions that work in this project. Read this before starting any task.

---

## RAG Pipeline pattern
The correct flow for generating a quiz:
1. Take user input (topic or document text)
2. Generate embedding via Gemini embedding model
3. Query Pinecone with the embedding → get top K chunks
4. Build prompt: system instructions + retrieved chunks + user question
5. Send to Gemini 2.5 → get quiz questions
6. Parse and return structured questions to client

Never skip step 3. Calling Gemini without retrieved context produces generic, low-quality questions.

---

## Pinecone upsert pattern
Always upsert with metadata so you can filter later:
```js
await index.upsert([{
  id: `doc_${Date.now()}`,
  values: embeddingArray,
  metadata: {
    text: originalChunk,
    source: documentTitle,
    chunkIndex: i
  }
}]);
```

---

## Gemini prompt structure that works
```
You are a quiz generator. Use ONLY the following context to generate questions.
Do not use outside knowledge.

CONTEXT:
[retrieved chunks here]

TASK:
Generate [N] multiple choice questions based on the context above.
Format: JSON array with fields: question, options (array of 4), correctAnswer, explanation.
```

---

## Chunking strategy
- Chunk documents at ~500 tokens with 50-token overlap
- Overlap prevents losing context at chunk boundaries
- Do not chunk at arbitrary character counts — use sentence boundaries when possible

---

## Elasticsearch → Pinecone migration notes
- Elasticsearch used keyword + vector hybrid search
- Pinecone is pure vector search — compensate by making embeddings more descriptive
- Pinecone free tier: 1 index, 100MB storage, 1 namespace (use it wisely)
