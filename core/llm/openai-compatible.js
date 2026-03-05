/**
 * openai-compatible.js - OpenAI-compatible API provider
 *
 * Works with OpenAI, Groq, local alternatives (LM Studio, etc.)
 * that implement the /v1/chat/completions endpoint.
 */

import { LLMProvider } from './provider.js';

const DEFAULT_BASE_URL = 'https://api.openai.com/v1';
const DEFAULT_MODEL = 'gpt-4o-mini';

export class OpenAICompatibleProvider extends LLMProvider {
  constructor(config = {}) {
    super(config);
    this.baseUrl = (config.baseUrl || DEFAULT_BASE_URL).replace(/\/+$/, '');
    this.model = config.model || DEFAULT_MODEL;
    this.apiKey = config.apiKey || '';
  }

  get name() {
    return 'openai-compatible';
  }

  async isAvailable() {
    if (!this.apiKey && this.baseUrl.includes('api.openai.com')) {
      return false;
    }
    try {
      const res = await fetch(`${this.baseUrl}/models`, {
        headers: this.apiKey ? { 'Authorization': `Bearer ${this.apiKey}` } : {},
        signal: AbortSignal.timeout(5000)
      });
      return res.ok;
    } catch {
      return false;
    }
  }

  async complete(prompt, options = {}) {
    const model = options.model || this.model;
    const headers = { 'Content-Type': 'application/json' };
    if (this.apiKey) {
      headers['Authorization'] = `Bearer ${this.apiKey}`;
    }

    const res = await fetch(`${this.baseUrl}/chat/completions`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model,
        messages: [{ role: 'user', content: prompt }],
        temperature: options.temperature ?? 0.3,
        max_tokens: options.maxTokens ?? 2048
      })
    });

    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new Error(`API error ${res.status}: ${text}`);
    }

    const data = await res.json();
    return data.choices?.[0]?.message?.content || '';
  }
}
