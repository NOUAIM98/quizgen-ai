# Spec: Pinecone Migration
# Feature 001

## What we're building
Replace the Elasticsearch vector search with Pinecone as the vector database for the RAG pipeline.

## Why
Elasticsearch free trial expired (15 days). Pinecone has a permanent free tier. The core functionality — storing and retrieving document embeddings — maps directly to Pinecone's use case.

## Success criteria
- [ ] Documents can be uploaded and chunked
- [ ] Chunks are embedded using Gemini embedding model and stored in Pinecone
- [ ] A user query retrieves the top 5 most relevant chunks from Pinecone
- [ ] Retrieved chunks are used as context for Gemini quiz generation
- [ ] Quiz questions are returned to the frontend with correct format
- [ ] Empty results (no document uploaded) return a clear user-facing error
- [ ] Pinecone API key is never exposed to the client

## Out of scope for this migration
- UI changes
- New quiz question formats
- User authentication
- Saving quiz history

## Technical plan

### Environment variables needed
```
PINECONE_API_KEY=
PINECONE_INDEX_NAME=quiz-generator
GEMINI_API_KEY=
```

### Files to create/modify
- `server/src/services/pinecone.service.js` — NEW (replaces elasticsearch service)
- `server/src/services/embedding.service.js` — NEW (generate embeddings via Gemini)
- `server/src/services/gemini.service.js` — MODIFY (use retrieved chunks in prompt)
- `server/src/controllers/quiz.controller.js` — MODIFY (wire up new services)
- `server/src/routes/quiz.routes.js` — no change needed

### Task list
1. Install Pinecone SDK: `npm install @pinecone-database/pinecone`
2. Create `embedding.service.js` — generateEmbedding(text) function
3. Create `pinecone.service.js` — upsertChunks(chunks) and queryChunks(query) functions
4. Modify `gemini.service.js` — accept context parameter, build RAG prompt
5. Modify `quiz.controller.js` — orchestrate: embed → query → generate
6. Test: upload document → query → verify quiz output
7. Update `memory/patterns.md` with any Pinecone-specific findings
