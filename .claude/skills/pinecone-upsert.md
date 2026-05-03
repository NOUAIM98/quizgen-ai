# Skill: Pinecone Upsert

## When to use
Any time you need to store new content (document, text chunk) into Pinecone.

## Steps

1. **Generate embedding** using Gemini embedding model
```js
// server/src/services/gemini.service.js
const result = await embeddingModel.embedContent(textChunk);
const embedding = result.embedding.values;
```

2. **Prepare the vector object** with metadata
```js
const vector = {
  id: `doc_${sourceId}_chunk_${chunkIndex}`,
  values: embedding,
  metadata: {
    text: textChunk,          // original text — needed for retrieval
    source: documentTitle,
    chunkIndex: chunkIndex,
    createdAt: new Date().toISOString()
  }
};
```

3. **Upsert to Pinecone**
```js
// server/src/services/pinecone.service.js
const index = pinecone.index(process.env.PINECONE_INDEX_NAME);
await index.upsert([vector]);
```

4. **Wait before querying** (Pinecone indexing delay)
```js
await new Promise(resolve => setTimeout(resolve, 1500));
```

## Checklist before finishing
- [ ] `id` is unique and deterministic (not random UUID — use source + chunk index)
- [ ] `metadata.text` contains the original chunk text
- [ ] Error handling wraps the upsert call
- [ ] Environment variable `PINECONE_INDEX_NAME` is used — not a hardcoded string

## Never
- Never upsert without metadata — you won't be able to retrieve the original text
- Never use `Math.random()` for vector IDs — use deterministic IDs so re-upsert is idempotent
- Never call this from a React component
