import './index-NojElVij.js';
import './host-singleton-B-nxd_JO.js';
import { a as apiFetch } from './ShaderPreviewBrowser-BouIdQPG.js';

class LLMHttpError extends Error {
  constructor(message, status, retryAfterMs) {
    super(message);
    this.status = status;
    this.retryAfterMs = retryAfterMs;
    this.name = "LLMHttpError";
  }
}
function parseRetryAfterMs(headerValue) {
  if (!headerValue) return void 0;
  const seconds = Number(headerValue);
  if (Number.isFinite(seconds)) return Math.max(0, seconds * 1e3);
  const at = Date.parse(headerValue);
  return Number.isNaN(at) ? void 0 : Math.max(0, at - Date.now());
}
function llmHttpError(provider, status, body, retryAfterMs) {
  return new LLMHttpError(`${provider} ${status}: ${body.slice(0, 500)}`, status, retryAfterMs);
}
const abortError = (signal) => signal.reason ?? new DOMException("Aborted", "AbortError");
function abortableSleep(ms, sleep, signal) {
  if (!signal) return sleep(ms);
  if (signal.aborted) return Promise.reject(abortError(signal));
  return new Promise((resolve, reject) => {
    let settled = false;
    const onAbort = () => {
      if (settled) return;
      settled = true;
      reject(abortError(signal));
    };
    signal.addEventListener("abort", onAbort, { once: true });
    void Promise.resolve(sleep(ms)).then(() => {
      if (settled) return;
      settled = true;
      signal.removeEventListener("abort", onAbort);
      resolve();
    });
  });
}
const defaultRetryable = (error) => {
  if (error instanceof LLMHttpError) {
    return error.status === 429 || error.status >= 500;
  }
  return false;
};
const realSleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
function withRetry(send, opts = {}) {
  const retries = opts.retries ?? 3;
  const baseDelayMs = opts.baseDelayMs ?? 500;
  const maxDelayMs = opts.maxDelayMs ?? 8e3;
  const sleep = opts.sleep ?? realSleep;
  const isRetryable = opts.isRetryable ?? defaultRetryable;
  return async (body) => {
    let attempt = 0;
    for (; ; ) {
      if (opts.signal?.aborted) throw abortError(opts.signal);
      try {
        return await send(body);
      } catch (error) {
        if (attempt >= retries || !isRetryable(error)) throw error;
        const backoff = Math.min(maxDelayMs, baseDelayMs * 2 ** attempt);
        const retryAfter = error instanceof LLMHttpError ? error.retryAfterMs : void 0;
        const ceiling = retryAfter !== void 0 ? Math.min(maxDelayMs, Math.max(backoff, retryAfter)) : backoff;
        await abortableSleep(Math.random() * ceiling, sleep, opts.signal);
        attempt++;
      }
    }
  };
}
function buildAnthropicBody(input, model, maxTokens) {
  const messages = input.messages.map((m) => {
    if (m.role === "user") {
      return { role: "user", content: [{ type: "text", text: m.content }] };
    }
    if (m.role === "assistant") {
      const content = [];
      if (m.content) content.push({ type: "text", text: m.content });
      for (const tu of m.toolUses) {
        content.push({ type: "tool_use", id: tu.id, name: tu.name, input: tu.input });
      }
      return { role: "assistant", content };
    }
    return {
      role: "user",
      content: m.results.map((r) => ({
        type: "tool_result",
        tool_use_id: r.toolUseId,
        content: r.content,
        is_error: r.isError
      }))
    };
  });
  return {
    model,
    max_tokens: maxTokens,
    ...input.system ? { system: input.system } : {},
    messages,
    tools: input.tools
  };
}
function parseAnthropicResponse(raw) {
  const r = raw;
  let text = "";
  const toolUses = [];
  for (const block of r.content ?? []) {
    if (block.type === "text" && block.text) text += block.text;
    else if (block.type === "tool_use" && block.id && block.name) {
      toolUses.push({
        id: block.id,
        name: block.name,
        input: block.input ?? {}
      });
    }
  }
  const stopReason = r.stop_reason === "tool_use" ? "tool_use" : r.stop_reason === "max_tokens" ? "max_tokens" : "end_turn";
  const usage = r.usage ? {
    inputTokens: r.usage.input_tokens ?? 0,
    outputTokens: r.usage.output_tokens ?? 0
  } : void 0;
  return { text, toolUses, stopReason, usage };
}
class AnthropicClient {
  constructor(options) {
    this.options = options;
  }
  async complete(input) {
    const body = buildAnthropicBody(input, this.options.model, this.options.maxTokens ?? 4096);
    const raw = await this.options.send(body);
    return parseAnthropicResponse(raw);
  }
}
function buildOpenAIBody(input, model, maxTokens) {
  const messages = [];
  if (input.system) messages.push({ role: "system", content: input.system });
  for (const m of input.messages) {
    if (m.role === "user") {
      messages.push({ role: "user", content: m.content });
    } else if (m.role === "assistant") {
      messages.push({
        role: "assistant",
        content: m.content || null,
        ...m.toolUses.length ? {
          tool_calls: m.toolUses.map((tu) => ({
            id: tu.id,
            type: "function",
            function: { name: tu.name, arguments: JSON.stringify(tu.input) }
          }))
        } : {}
      });
    } else {
      for (const r of m.results) {
        const content = typeof r.content === "string" ? r.content : r.content.find(
          (block) => block.type === "text"
        )?.text ?? "";
        messages.push({ role: "tool", tool_call_id: r.toolUseId, content });
      }
    }
  }
  return {
    model,
    messages,
    tools: input.tools,
    ...maxTokens ? { max_tokens: maxTokens } : {}
  };
}
function parseOpenAIResponse(raw) {
  const r = raw;
  const choice = r.choices?.[0];
  const msg = choice?.message;
  const toolUses = (msg?.tool_calls ?? []).map((tc) => {
    let input = {};
    try {
      input = JSON.parse(tc.function.arguments);
    } catch {
      input = {};
    }
    return { id: tc.id, name: tc.function.name, input };
  });
  const stopReason = choice?.finish_reason === "tool_calls" ? "tool_use" : choice?.finish_reason === "length" ? "max_tokens" : "end_turn";
  const usage = r.usage ? {
    inputTokens: r.usage.prompt_tokens ?? 0,
    outputTokens: r.usage.completion_tokens ?? 0
  } : void 0;
  return { text: msg?.content ?? "", toolUses, stopReason, usage };
}
class OpenAIClient {
  constructor(options) {
    this.options = options;
  }
  async complete(input) {
    const body = buildOpenAIBody(input, this.options.model, this.options.maxTokens);
    const raw = await this.options.send(body);
    return parseOpenAIResponse(raw);
  }
}
function makeClientFromSend(opts) {
  const maxTokens = opts.maxTokens ?? 4096;
  return opts.provider === "anthropic" ? new AnthropicClient({ model: opts.model, maxTokens, send: opts.send }) : new OpenAIClient({ model: opts.model, maxTokens, send: opts.send });
}

const PATHS = {
  anthropic: "/messages",
  openai: "/chat/completions"
};
function makeSend(provider, apiKey, signal) {
  return async (body) => {
    if (signal?.aborted) {
      throw new DOMException("Aborted", "AbortError");
    }
    const res = await apiFetch(provider, PATHS[provider], apiKey, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal
    });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw llmHttpError(
        provider,
        res.status,
        text,
        parseRetryAfterMs(res.headers.get("retry-after"))
      );
    }
    return res.json();
  };
}
function makeBYOKClient(opts) {
  const send = withRetry(makeSend(opts.provider, opts.apiKey, opts.signal), {
    signal: opts.signal
  });
  return makeClientFromSend({
    provider: opts.provider,
    model: opts.model,
    maxTokens: opts.maxTokens,
    send
  });
}

const LLM_MODELS = {
  anthropic: [
    { id: "claude-sonnet-4-20250514", label: "Claude Sonnet 4" },
    { id: "claude-opus-4-20250514", label: "Claude Opus 4" },
    { id: "claude-3-5-sonnet-20241022", label: "Claude 3.5 Sonnet" },
    { id: "claude-3-5-haiku-20241022", label: "Claude 3.5 Haiku" }
  ],
  openai: [
    { id: "gpt-4o", label: "GPT-4o" },
    { id: "gpt-4o-mini", label: "GPT-4o mini" },
    { id: "gpt-4.1", label: "GPT-4.1" },
    { id: "o4-mini", label: "o4-mini" }
  ]
};
function defaultModelFor(provider) {
  return LLM_MODELS[provider][0].id;
}
function modelsFor(provider) {
  return LLM_MODELS[provider];
}

export { makeBYOKClient as a, defaultModelFor as d, modelsFor as m };
