import assert from 'node:assert/strict';
import test from 'node:test';
import { LLMProvider } from '../core/llm/provider.js';
import { OllamaProvider } from '../core/llm/ollama.js';
import { OpenAICompatibleProvider } from '../core/llm/openai-compatible.js';
import { createProvider } from '../core/llm/index.js';

test('LLMProvider base class throws on complete()', async () => {
  const base = new LLMProvider();
  assert.equal(base.name, 'base');
  assert.equal(await base.isAvailable(), false);
  await assert.rejects(() => base.complete('test'), /not implemented/);
});

test('OllamaProvider uses correct defaults', () => {
  const provider = new OllamaProvider();
  assert.equal(provider.name, 'ollama');
  assert.equal(provider.baseUrl, 'http://localhost:11434');
  assert.equal(provider.model, 'llama3.2');
});

test('OllamaProvider accepts custom config', () => {
  const provider = new OllamaProvider({
    baseUrl: 'http://myserver:11434',
    model: 'mistral'
  });
  assert.equal(provider.baseUrl, 'http://myserver:11434');
  assert.equal(provider.model, 'mistral');
});

test('OpenAICompatibleProvider uses correct defaults', () => {
  const provider = new OpenAICompatibleProvider();
  assert.equal(provider.name, 'openai-compatible');
  assert.equal(provider.baseUrl, 'https://api.openai.com/v1');
  assert.equal(provider.model, 'gpt-4o-mini');
});

test('OpenAICompatibleProvider strips trailing slash from baseUrl', () => {
  const provider = new OpenAICompatibleProvider({ baseUrl: 'http://localhost:8000/v1/' });
  assert.equal(provider.baseUrl, 'http://localhost:8000/v1');
});

test('OpenAICompatibleProvider isAvailable returns false without API key for OpenAI', async () => {
  const provider = new OpenAICompatibleProvider({ apiKey: '' });
  assert.equal(await provider.isAvailable(), false);
});

test('createProvider returns OllamaProvider for "ollama"', () => {
  const provider = createProvider({ provider: 'ollama' });
  assert.ok(provider instanceof OllamaProvider);
});

test('createProvider returns OpenAICompatibleProvider for "openai"', () => {
  const provider = createProvider({ provider: 'openai' });
  assert.ok(provider instanceof OpenAICompatibleProvider);
});

test('createProvider returns OpenAICompatibleProvider for "groq"', () => {
  const provider = createProvider({ provider: 'groq' });
  assert.ok(provider instanceof OpenAICompatibleProvider);
});

test('createProvider defaults to ollama', () => {
  const provider = createProvider({});
  assert.ok(provider instanceof OllamaProvider);
});

test('createProvider throws for unknown provider', () => {
  assert.throws(() => createProvider({ provider: 'unknown' }), /Unknown LLM provider/);
});
