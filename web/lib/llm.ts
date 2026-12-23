/**
 * Minimal provider-agnostic chat completion for the optional "AI polish"
 * feature. Configure ONE key in web/.env:
 *   OPENROUTER_API_KEY | GROQ_API_KEY | OPENAI_API_KEY | ANTHROPIC_API_KEY
 * Anthropic is tried first (default model claude-opus-5-5; set ANTHROPIC_MODEL
 * to e.g. claude-sonnet-5-5 to trade quality for cost).
 * Force a provider with LLM_PROVIDER=openrouter|groq|openai|anthropic.
 * Without a key, CareerNorth keeps using its deterministic tailoring.
 */

type Provider = "openrouter" | "groq" | "openai" | "anthropic";

interface ProviderConfig {
  provider: Provider;
  apiKey: string;
  model: string;
}

const DEFAULT_MODELS: Record<Provider, string> = {
  openrouter: "openai/gpt-4o-mini",
  groq: "llama-3.3-70b-versatile",
  openai: "gpt-4o-mini",
  anthropic: "claude-opus-5-5",
};

const KEY_ENV: Record<Provider, string> = {
  openrouter: "OPENROUTER_API_KEY",
  groq: "GROQ_API_KEY",
  openai: "OPENAI_API_KEY",
  anthropic: "ANTHROPIC_API_KEY",
};

const MODEL_ENV: Record<Provider, string> = {
  openrouter: "OPENROUTER_MODEL",
  groq: "GROQ_MODEL",
  openai: "OPENAI_MODEL",
  anthropic: "ANTHROPIC_MODEL",
};

export function llmConfig(): ProviderConfig | null {
  const forced = process.env.LLM_PROVIDER?.toLowerCase() as Provider | undefined;
  const order: Provider[] = forced && forced in KEY_ENV ? [forced] : ["anthropic", "openrouter", "groq", "openai"];
  for (const provider of order) {
    const apiKey = process.env[KEY_ENV[provider]]?.trim();
    if (apiKey) {
      return { provider, apiKey, model: process.env[MODEL_ENV[provider]]?.trim() || DEFAULT_MODELS[provider] };
    }
  }
  return null;
}

export function isLlmConfigured(): boolean {
  return llmConfig() !== null;
}

const OPENAI_COMPATIBLE_URL: Record<Exclude<Provider, "anthropic">, string> = {
  openrouter: "https://openrouter.ai/api/v1/chat/completions",
  groq: "https://api.groq.com/openai/v1/chat/completions",
  openai: "https://api.openai.com/v1/chat/completions",
};

/** One system + user turn, returns the model's text. Throws on failure. */
export async function complete(system: string, user: string, maxTokens = 2500, timeoutMs = 90_000): Promise<string> {
  const cfg = llmConfig();
  if (!cfg) throw new Error("No LLM API key configured.");
  const signal = AbortSignal.timeout(timeoutMs);

  if (cfg.provider === "anthropic") {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      signal,
      headers: {
        "content-type": "application/json",
        "x-api-key": cfg.apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: cfg.model,
        max_tokens: maxTokens,
        system,
        messages: [{ role: "user", content: user }],
      }),
    });
    if (!res.ok) throw new Error(`Anthropic API ${res.status}: ${(await res.text()).slice(0, 200)}`);
    const data = (await res.json()) as { content?: Array<{ type: string; text?: string }> };
    return (data.content ?? [])
      .filter((b) => b.type === "text")
      .map((b) => b.text ?? "")
      .join("")
      .trim();
  }

  const res = await fetch(OPENAI_COMPATIBLE_URL[cfg.provider], {
    method: "POST",
    signal,
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${cfg.apiKey}`,
      ...(cfg.provider === "openrouter" ? { "X-Title": "CareerNorth" } : {}),
    },
    body: JSON.stringify({
      model: cfg.model,
      max_tokens: maxTokens,
      temperature: 0.4,
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    }),
  });
  if (!res.ok) throw new Error(`${cfg.provider} API ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const data = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
  return data.choices?.[0]?.message?.content?.trim() ?? "";
}

/** Pull the first JSON object out of a model reply (tolerates ```json fences). */
export function extractJson<T>(text: string): T | null {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/)?.[1] ?? text;
  const start = fenced.indexOf("{");
  const end = fenced.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try {
    return JSON.parse(fenced.slice(start, end + 1)) as T;
  } catch {
    return null;
  }
}
