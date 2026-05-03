## RAG Pipeline now fully Pinecone-backed
Date: May 2026
Status: Complete
Upload path: PDF → chunk → embed → Pinecone upsert
Quiz path: query → embed → Pinecone top 5 → Gemini generate
Elasticsearch: fully removed from active code
Remaining: api/scripts/es-test.mjs (unused, safe to delete)