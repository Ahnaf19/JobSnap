/**
 * index.js - LLM provider factory
 */

import { OllamaProvider } from './ollama.js';
import { OpenAICompatibleProvider } from './openai-compatible.js';

/**
 * Creates an LLM provider from config.
 *
 * @param {Object} config
 * @param {string} config.provider - 'ollama' or 'openai'
 * @param {string} [config.model] - Model name
 * @param {string} [config.baseUrl] - API base URL
 * @param {string} [config.apiKey] - API key (for openai-compatible)
 * @returns {import('./provider.js').LLMProvider}
 */
export function createProvider(config = {}) {
  const provider = config.provider || 'ollama';

  switch (provider) {
  case 'ollama':
    return new OllamaProvider(config);

  case 'openai':
  case 'groq':
  case 'openai-compatible':
    return new OpenAICompatibleProvider(config);

  default:
    throw new Error(`Unknown LLM provider: ${provider}. Use 'ollama' or 'openai'.`);
  }
}
