#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"

echo "== QuizGen AI session summary =="
echo
echo "Record these before ending the session:"
echo "- What changed"
echo "- What still blocks the Pinecone migration"
echo "- What was tested"
echo "- Whether .claude/memory/bugs.md needs an entry"
echo "- Whether .claude/memory/decisions.md needs an update"
echo
echo "Current migration target:"
echo "- Replace Elasticsearch retrieval/storage paths with Pinecone"
echo "- Preserve frontend-facing API contracts"
echo
echo "Useful status commands:"
echo "  cd \"$ROOT_DIR\""
echo "  git status --short"
echo "  git diff -- . ':!api/package-lock.json'"
echo "  git diff -- api/package.json api/package-lock.json"
echo
echo "Files likely relevant to summarize:"
echo "- api/routes/upload.js"
echo "- api/routes/quiz.js"
echo "- api/src/services/pinecone.service.js"
echo "- api/src/services/embedding.service.js"
echo "- api/src/services/gemini.service.js"
echo "- .claude/memory/bugs.md"
echo "- .claude/memory/decisions.md"
echo
echo "Session note template:"
cat <<'EOF'
Summary:
- Completed:
- In progress:
- Risks / open questions:
- Tests run:
- Next recommended step:
EOF
