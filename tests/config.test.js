import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { loadConfig, resolveLlmConfig } from '../cli/config.js';

const testDir = path.join(process.cwd(), 'test-config-tmp');

async function cleanup() {
  await fs.rm(testDir, { recursive: true, force: true }).catch(() => {});
}

// --- loadConfig ---

test('loadConfig: returns empty object for missing file', async (t) => {
  t.after(cleanup);
  await fs.mkdir(testDir, { recursive: true });
  const config = await loadConfig(testDir);
  assert.deepEqual(config, {});
});

test('loadConfig: parses valid JSON', async (t) => {
  t.after(cleanup);
  await fs.mkdir(testDir, { recursive: true });
  await fs.writeFile(
    path.join(testDir, 'jobsnap.config.json'),
    JSON.stringify({ outputDir: 'custom-jobs' }),
    'utf8'
  );
  const config = await loadConfig(testDir);
  assert.equal(config.outputDir, 'custom-jobs');
});

test('loadConfig: throws CliError for invalid JSON', async (t) => {
  t.after(cleanup);
  await fs.mkdir(testDir, { recursive: true });
  await fs.writeFile(
    path.join(testDir, 'jobsnap.config.json'),
    'not valid json{{{',
    'utf8'
  );
  await assert.rejects(
    () => loadConfig(testDir),
    (err) => {
      assert.equal(err.name, 'CliError');
      assert.equal(err.code, 3); // CONFIG_INVALID
      return true;
    }
  );
});

test('loadConfig: rejects array config', async (t) => {
  t.after(cleanup);
  await fs.mkdir(testDir, { recursive: true });
  await fs.writeFile(
    path.join(testDir, 'jobsnap.config.json'),
    JSON.stringify([1, 2, 3]),
    'utf8'
  );
  await assert.rejects(
    () => loadConfig(testDir),
    (err) => {
      assert.equal(err.name, 'CliError');
      return true;
    }
  );
});

// --- resolveLlmConfig ---

test('resolveLlmConfig: defaults to ollama', () => {
  const result = resolveLlmConfig({}, {});
  assert.equal(result.provider, 'ollama');
  assert.equal(result.model, undefined);
  assert.equal(result.baseUrl, undefined);
  assert.equal(result.apiKey, undefined);
});

test('resolveLlmConfig: reads from config file', () => {
  const config = {
    llm: {
      provider: 'openai',
      model: 'gpt-4',
      baseUrl: 'https://api.openai.com',
      apiKey: 'sk-123'
    }
  };
  const result = resolveLlmConfig(config, {});
  assert.equal(result.provider, 'openai');
  assert.equal(result.model, 'gpt-4');
  assert.equal(result.baseUrl, 'https://api.openai.com');
  assert.equal(result.apiKey, 'sk-123');
});

test('resolveLlmConfig: env overrides config', () => {
  const config = { llm: { provider: 'ollama', model: 'llama2' } };
  const env = {
    JOBSNAP_LLM_PROVIDER: 'openai',
    JOBSNAP_LLM_MODEL: 'gpt-4'
  };
  const result = resolveLlmConfig(config, env);
  assert.equal(result.provider, 'openai');
  assert.equal(result.model, 'gpt-4');
});

test('resolveLlmConfig: OPENAI_API_KEY takes precedence', () => {
  const config = { llm: { apiKey: 'config-key' } };
  const env = { OPENAI_API_KEY: 'env-key' };
  const result = resolveLlmConfig(config, env);
  assert.equal(result.apiKey, 'env-key');
});

test('resolveLlmConfig: JOBSNAP_API_KEY as fallback', () => {
  const config = {};
  const env = { JOBSNAP_API_KEY: 'jobsnap-key' };
  const result = resolveLlmConfig(config, env);
  assert.equal(result.apiKey, 'jobsnap-key');
});

test('resolveLlmConfig: partial override', () => {
  const config = { llm: { provider: 'ollama', model: 'llama2' } };
  const env = { JOBSNAP_LLM_BASE_URL: 'http://custom:11434' };
  const result = resolveLlmConfig(config, env);
  assert.equal(result.provider, 'ollama');
  assert.equal(result.model, 'llama2');
  assert.equal(result.baseUrl, 'http://custom:11434');
});
