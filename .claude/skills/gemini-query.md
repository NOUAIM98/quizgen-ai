# Skill: Gemini Query (with RAG context)

## When to use
Any time you need to send a prompt to Gemini 2.5 for quiz generation.
Always use this skill — never call Gemini without RAG context.

## Steps

1. **Query Pinecone first** to get relevant chunks
```js
const index = pinecone.index(process.env.PINECONE_INDEX_NAME);
const queryEmbedding = await generateEmbedding(userQuery);
const results = await index.query({
  vector: queryEmbedding,
  topK: 5,
  includeMetadata: true
});
const chunks = results.matches.map(m => m.metadata.text);
```

2. **Handle empty results**
```js
if (chunks.length === 0) {
  throw new Error('No relevant content found. Please upload a document first.');
}
```

3. **Build the prompt**
```js
const context = chunks.join('\n\n---\n\n');
const prompt = `You are a quiz generator. Use ONLY the following context to generate questions.
Do not use outside knowledge.

CONTEXT:
${context}

TASK:
Generate ${numberOfQuestions} multiple choice questions based on the context above.
Return ONLY a JSON array. Each item must have:
- question: string
- options: array of exactly 4 strings
- correctAnswer: string (must match one of the options exactly)
- explanation: string (why the answer is correct)`;
```

4. **Call Gemini**
```js
const model = genAI.getGenerativeModel({
  model: 'gemini-2.5-flash',
  generationConfig: {
    maxOutputTokens: 2048,
    responseMimeType: 'application/json'  // forces JSON output
  }
});
const result = await model.generateContent(prompt);
const text = result.response.text();
const questions = JSON.parse(text);
```

5. **Validate the response**
```js
if (!Array.isArray(questions) || questions.length === 0) {
  throw new Error('Gemini returned invalid quiz format');
}
```

## Checklist
- [ ] Pinecone was queried before calling Gemini
- [ ] Empty results are handled before building prompt
- [ ] `maxOutputTokens` is set explicitly
- [ ] Response is validated before returning to client
- [ ] Entire function is wrapped in try/catch

## Never
- Never call Gemini without RAG context from Pinecone
- Never expose the raw Gemini error to the client
- Never call this from React
