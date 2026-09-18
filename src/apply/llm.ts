export type LlmProvider = "openrouter" | "groq" | "openai" | "anthropic";

export interface LlmOptions {
  model?: string;
  temperature?: number;
  maxTokens?: number;
  timeoutMs?: number;
}

const OPENAI_URL = "https://api.openai.com/v1/chat/completions";
const ANTHROPIC_URL = "https://api.anthropic.com/v1/messages";
const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";

export function llmProvider(): LlmProvider | null {
  const forced = process.env.LLM_PROVIDER;
  if (forced === "groq" && process.env.GROQ_API_KEY) return "groq";
  if (forced === "openrouter" && process.env.OPENROUTER_API_KEY) return "openrouter";
  if (forced === "openai" && process.env.OPENAI_API_KEY) return "openai";
  if (forced === "anthropic" && process.env.ANTHROPIC_API_KEY) return "anthropic";
  if (process.env.OPENROUTER_API_KEY) return "openrouter";
  if (process.env.GROQ_API_KEY) return "groq";
  if (process.env.OPENAI_API_KEY) return "openai";
  if (process.env.ANTHROPIC_API_KEY) return "anthropic";
  return null;
}

export function llmConfigured(): boolean {
  return llmProvider() !== null;
}

/** Default model per provider, overridable via env. */
function defaultModel(provider: LlmProvider): string {
  if (provider === "openrouter") {
    return process.env.OPENROUTER_MODEL ?? "openai/gpt-4o-mini";
  }
  if (provider === "groq") return process.env.GROQ_MODEL ?? "llama-3.3-70b-versatile";
  if (provider === "openai") return process.env.OPENAI_MODEL ?? "gpt-4o-mini";
  return process.env.ANTHROPIC_MODEL ?? "claude-3-5-haiku-latest";
}

interface ChatCompletionResponse {
  choices?: Array<{ message?: { content?: string } }>;
  content?: Array<{ text?: string }> | string;
}

/** Run a single chat turn and return the assistant's text response. */
export async function complete(
  system: string,
  user: string,
  options: LlmOptions = {},
): Promise<string> {
  const provider = llmProvider();
  if (!provider) {
    throw new Error(
      "No LLM provider configured. Set OPENROUTER_API_KEY, OPENAI_API_KEY or ANTHROPIC_API_KEY in web/.env.local.",
    );
  }

  const model = options.model ?? defaultModel(provider);
  const temperature = options.temperature ?? 0.4;
  const timeoutMs = options.timeoutMs ?? 90_000;

  let url: string;
  const headers: Record<string, string> = {
    "content-type": "application/json",
  };
  let body: string;

  if (provider === "anthropic") {
    url = ANTHROPIC_URL;
    headers["x-api-key"] = process.env.ANTHROPIC_API_KEY!;
    headers["anthropic-version"] = "2023-06-01";
    body = JSON.stringify({
      model,
      temperature,
      max_tokens: options.maxTokens ?? 2000,
      system,
      messages: [{ role: "user", content: user }],
    });
  } else {
    // OpenAI, Groq and OpenRouter share the OpenAI chat-completions protocol.
    const bearer = {
      openrouter: process.env.OPENROUTER_API_KEY,
      groq: process.env.GROQ_API_KEY,
      openai: process.env.OPENAI_API_KEY,
    }[provider];
    url = provider === "openrouter" ? OPENROUTER_URL : provider === "groq" ? GROQ_URL : OPENAI_URL;
    headers.authorization = `Bearer ${bearer}`;
    if (provider === "openrouter") {
      headers["HTTP-Referer"] = "https://careernorth.app";
      headers["X-Title"] = "CareerNorth";
    }
    body = JSON.stringify({
      model,
      temperature,
      max_tokens: options.maxTokens ?? 2000,
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    });
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: "POST",
      headers,
      body,
      signal: controller.signal,
    });
    if (!res.ok) {
      const detail = (await res.text()).slice(0, 500);
      throw new Error(`LLM request failed (${res.status}): ${detail}`);
    }
    const data = (await res.json()) as ChatCompletionResponse;
    if (provider !== "anthropic") {
      const content = data.choices?.[0]?.message?.content;
      if (!content) throw new Error("LLM returned an empty response.");
      return content.trim();
    }
    const content = data.content;
    if (typeof content === "string") return content.trim();
    const text = Array.isArray(content)
      ? content.map((c) => c.text ?? "").join("")
      : "";
    if (!text) throw new Error("LLM returned an empty response.");
    return text.trim();
  } finally {
    clearTimeout(timer);
  }
}
