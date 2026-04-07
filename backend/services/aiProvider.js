const logger = require("../utils/logger");
const {
  fallbackTotal,
  providerCallsTotal,
  providerFailuresTotal,
  providerLatencyMs,
} = require("../utils/metrics");

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
const GEMINI_OPENAI_URL =
  "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions";
const OPENAI_URL = "https://api.openai.com/v1/chat/completions";
const GEMINI_MODEL = "gemini-2.5-flash";
const OPENAI_MODEL = "gpt-4o-mini";

const PROVIDER_SYSTEM_PROMPT =
  "You are a senior backend engineer. Analyze backend/API code for latency, blocking operations, inefficient loops, database inefficiencies, and scalability problems. Prefer JSON with keys issues, optimizedCode, suggestions, performanceScore. If you cannot return valid JSON, return useful plain text analysis instead.";

const pickOpenRouterModel = (prompt) => {
  const shouldUseAutoRouting =
    /code/i.test(prompt) || prompt.length > 1800 || prompt.includes("```");

  return shouldUseAutoRouting
    ? "openrouter/auto"
    : "mistralai/mistral-7b-instruct";
};

const getEffectivePrompt = (prompt) => {
  if (process.env.AI_TEST_MODE === "true") {
    return "Say hello";
  }

  return prompt;
};

const buildFinalFallbackResult = () => ({
  issues: ["AI analysis is temporarily unavailable. Please try again later."],
  optimizedCode: "AI analysis is temporarily unavailable. Please try again later.",
  suggestions: [
    "Retry when provider availability is restored.",
    "Review performance-sensitive paths manually in the meantime.",
  ],
  performanceScore: 5,
  provider: "Final fallback",
  rawText: "AI analysis is temporarily unavailable. Please try again later.",
});

const extractTextFromContentArray = (contentArray) =>
  contentArray
    .map((item) => {
      if (typeof item === "string") {
        return item;
      }

      if (typeof item?.text === "string") {
        return item.text;
      }

      if (typeof item?.content === "string") {
        return item.content;
      }

      return "";
    })
    .join("")
    .trim();

const extractTextFromPayload = (payload) => {
  const messageContent = payload?.choices?.[0]?.message?.content;

  if (typeof messageContent === "string" && messageContent.trim()) {
    return messageContent.trim();
  }

  if (Array.isArray(messageContent)) {
    const joinedContent = extractTextFromContentArray(messageContent);

    if (joinedContent) {
      return joinedContent;
    }
  }

  const textContent = payload?.choices?.[0]?.text;
  if (typeof textContent === "string" && textContent.trim()) {
    return textContent.trim();
  }

  const candidateText = payload?.candidates?.[0]?.content?.parts;
  if (Array.isArray(candidateText)) {
    const joinedContent = extractTextFromContentArray(candidateText);

    if (joinedContent) {
      return joinedContent;
    }
  }

  const fallbackText = payload?.output_text || payload?.response || payload?.text;
  if (typeof fallbackText === "string" && fallbackText.trim()) {
    return fallbackText.trim();
  }

  return "";
};

const normalizeStructuredResult = (parsed, rawText, providerName) => ({
  issues: Array.isArray(parsed?.issues)
    ? parsed.issues.filter((item) => typeof item === "string" && item.trim())
    : [],
  optimizedCode:
    typeof parsed?.optimizedCode === "string"
      ? parsed.optimizedCode
      : rawText,
  suggestions: Array.isArray(parsed?.suggestions)
    ? parsed.suggestions.filter((item) => typeof item === "string" && item.trim())
    : [],
  performanceScore:
    typeof parsed?.performanceScore === "number" &&
    Number.isFinite(parsed.performanceScore)
      ? parsed.performanceScore
      : 6,
  provider: providerName,
  rawText,
});

const toLooseStructuredResult = (content, providerName) => {
  const rawText = String(content || "").trim();
  const lines = rawText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const issues = lines
    .filter((line) => /issue|problem|bottleneck|latency|blocking/i.test(line))
    .slice(0, 5);
  const suggestions = lines
    .filter((line) => /suggest|recommend|improve|optimi|consider|use /i.test(line))
    .slice(0, 5);

  return {
    issues: issues.length ? issues : ["AI returned unstructured analysis text."],
    optimizedCode: rawText,
    suggestions: suggestions.length
      ? suggestions
      : ["Review the generated output manually because it was not valid JSON."],
    performanceScore: 6,
    provider: providerName,
    rawText,
  };
};

const toStructuredResult = (content, providerName) => {
  const normalizedContent = String(content || "").trim();
  const fencedMatch = normalizedContent.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidateContent = fencedMatch
    ? fencedMatch[1].trim()
    : normalizedContent;

  const jsonMatch = candidateContent.match(/\{[\s\S]*\}/);
  const jsonContent = jsonMatch ? jsonMatch[0] : candidateContent;

  try {
    const parsed = JSON.parse(jsonContent);
    return normalizeStructuredResult(parsed, normalizedContent, providerName);
  } catch (error) {
    return toLooseStructuredResult(normalizedContent, providerName);
  }
};

const parseResponsePayload = async (response) => {
  const rawText = await response.text();

  try {
    return {
      payload: JSON.parse(rawText),
      rawText,
    };
  } catch (error) {
    return {
      payload: null,
      rawText,
    };
  }
};

const buildProviderRequestBody = (model, prompt) => ({
  model,
  messages: [
    {
      role: "system",
      content: PROVIDER_SYSTEM_PROMPT,
    },
    {
      role: "user",
      content: prompt,
    },
  ],
  temperature: 0.2,
});

const callProvider = async ({ providerName, url, apiKey, model, prompt, headers = {}, context = {} }) => {
  if (!apiKey) {
    throw new Error(`${providerName} API key is not configured`);
  }

  const startedAt = Date.now();
  providerCallsTotal.inc({ provider: providerName });

  logger.info({
    event: "provider_call_start",
    requestId: context.requestId,
    jobId: context.jobId,
    provider: providerName,
  });

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        ...headers,
      },
      body: JSON.stringify(buildProviderRequestBody(model, prompt)),
    });

    const { payload, rawText } = await parseResponsePayload(response);

    if (!response.ok) {
      const message =
        payload?.error?.message ||
        payload?.message ||
        rawText ||
        `${providerName} request failed with status ${response.status}`;

      throw new Error(message);
    }

    const extractedText = extractTextFromPayload(payload) || rawText.trim();

    if (!extractedText) {
      throw new Error(`${providerName} returned an empty response`);
    }

    const durationMs = Date.now() - startedAt;
    providerLatencyMs.observe({ provider: providerName }, durationMs);

    logger.info({
      event: "provider_call_success",
      requestId: context.requestId,
      jobId: context.jobId,
      provider: providerName,
      durationMs,
    });

    return toStructuredResult(extractedText, providerName);
  } catch (error) {
    const durationMs = Date.now() - startedAt;
    providerFailuresTotal.inc({ provider: providerName });
    providerLatencyMs.observe({ provider: providerName }, durationMs);

    logger.error({
      event: "provider_call_failed",
      requestId: context.requestId,
      jobId: context.jobId,
      provider: providerName,
      durationMs,
      errorMessage: error.message,
    });
    throw error;
  }
};

const callOpenRouter = async (prompt, context) =>
  callProvider({
    providerName: "OpenRouter",
    url: OPENROUTER_URL,
    apiKey: process.env.OPENROUTER_API_KEY,
    model: pickOpenRouterModel(prompt),
    prompt,
    context,
    headers: {
      "HTTP-Referer": "http://localhost:5000",
      "X-Title": "AI Code Optimizer",
    },
  });

const callGemini = async (prompt, context) =>
  callProvider({
    providerName: "Gemini",
    url: GEMINI_OPENAI_URL,
    apiKey: process.env.GEMINI_API_KEY,
    model: GEMINI_MODEL,
    prompt,
    context,
  });

const callOpenAI = async (prompt, context) =>
  callProvider({
    providerName: "OpenAI",
    url: OPENAI_URL,
    apiKey: process.env.OPENAI_API_KEY,
    model: OPENAI_MODEL,
    prompt,
    context,
  });

const logFallback = (context, from, to, reason, provider) => {
  fallbackTotal.inc();
  logger.warn({
    event: "fallback_triggered",
    requestId: context.requestId,
    jobId: context.jobId,
    provider,
    errorMessage: reason,
    from,
    to,
    reason,
  });
};

const generateResponse = async (prompt, context = {}) => {
  const effectivePrompt = getEffectivePrompt(prompt);

  try {
    return await callOpenRouter(effectivePrompt, context);
  } catch (openRouterError) {
    logFallback(context, "OpenRouter", "Gemini", openRouterError.message, "OpenRouter");

    try {
      return await callGemini(effectivePrompt, context);
    } catch (geminiError) {
      logFallback(context, "Gemini", "OpenAI", geminiError.message, "Gemini");

      try {
        return await callOpenAI(effectivePrompt, context);
      } catch (openAIError) {
        logFallback(context, "OpenAI", "Final fallback", openAIError.message, "OpenAI");
        return buildFinalFallbackResult();
      }
    }
  }
};

module.exports = {
  generateResponse,
};
