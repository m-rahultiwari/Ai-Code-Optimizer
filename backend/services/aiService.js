const { generateResponse } = require("./aiProvider");

const systemPrompt =
  'You are a senior backend engineer. Analyze backend/API code for performance issues such as latency, inefficient loops, blocking operations, database inefficiencies, and scalability problems. Prefer this JSON format: {"issues": string[], "optimizedCode": string, "suggestions": string[], "performanceScore": number}. If strict JSON is not possible, still return useful plain text analysis.';

const analyzeCode = async (code, context = {}) => {
  const prompt = `${systemPrompt}\n\nBackend code:\n${code}`;

  try {
    // [REFERENCE - OLD OPENAI CALL]
    // This service previously used openai.chat.completions here.
    return await generateResponse(prompt, context);
  } catch (error) {
    throw new Error(`AI analysis failed: ${error.message}`);
  }
};

module.exports = {
  analyzeCode,
};
