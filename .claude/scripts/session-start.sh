#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"

echo "== QuizGen AI session start =="
echo
echo "Project:"
echo "- React frontend lives in app/"
echo "- Node/Express backend lives in api/"
echo "- Current focus: Pinecone migration replacing Elasticsearch vector search"
echo
echo "Rules from CLAUDE.md:"
echo "- Think before coding"
echo "- Keep changes surgical"
echo "- Do not expose Gemini or Pinecone keys to the client"
echo "- Do not call Gemini or Pinecone directly from React"
echo "- Update decisions.md if the RAG pipeline flow changes"
echo
echo "Required reads:"
echo "- CLAUDE.md"
echo "- .claude/memory/patterns.md"
echo "- .claude/memory/bugs.md"
echo
echo "Current backend state:"
echo "- Existing API routes are in api/routes/"
echo "- New migration services live in api/src/services/"
echo "- Pinecone service created: api/src/services/pinecone.service.js"
echo "- Embedding service created: api/src/services/embedding.service.js"
echo "- Gemini quiz service created: api/src/services/gemini.service.js"
echo
echo "Suggested first commands:"
echo "  cd \"$ROOT_DIR\""
echo "  sed -n '1,200p' CLAUDE.md"
echo "  sed -n '1,200p' .claude/memory/patterns.md"
echo "  sed -n '1,200p' .claude/memory/bugs.md"
echo "  find api/src -maxdepth 3 -type f | sort"
echo
echo "Migration reminder:"
echo "- Upload flow should chunk, embed with text-embedding-004, and upsert to Pinecone"
echo "- Quiz flow should embed the query, retrieve top chunks from Pinecone, and generate from retrieved context"
echo "- Keep endpoint contracts stable while migrating"
