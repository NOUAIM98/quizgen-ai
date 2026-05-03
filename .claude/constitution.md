# constitution.md
# Non-negotiable decisions for this project

These are locked. They do not change without a team decision and a new entry in `decisions.md`.

---

## Stack (locked)
- **Frontend**: React (Vite or CRA) — not Next.js
- **Backend**: Node.js + Express — not Python, not serverless
- **AI model**: Google Gemini 2.5 — not GPT, not Claude API
- **Vector DB**: Pinecone — migrated from Elasticsearch (15-day trial expired)
- **RAG pattern**: server-side only — client never touches AI APIs directly

## Architecture principles (locked)
- All AI logic lives in `server/src/services/` — never in routes or controllers
- Routes are thin: validate input → call controller → return response
- Controllers orchestrate: call service → format response
- Services do the work: Gemini calls, Pinecone queries, data transformation

## What this project is (locked)
A RAG-based quiz generator. User provides a topic or document. The system:
1. Embeds the content into Pinecone
2. Retrieves relevant chunks based on a query
3. Sends retrieved chunks + user prompt to Gemini 2.5
4. Returns generated quiz questions

## What this project is NOT
- Not a real-time app (no websockets needed)
- Not a multi-user platform (single user for now)
- Not a mobile app
