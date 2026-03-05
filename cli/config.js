import fs from 'node:fs/promises';
import path from 'node:path';

import { CliError, ExitCode } from './errors.js';

export async function loadConfig(projectRoot) {
  const configPath = path.join(projectRoot, 'jobsnap.config.json');
  try {
    const raw = await fs.readFile(configPath, 'utf8');
    const data = JSON.parse(raw);
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      throw new Error('Config must be a JSON object.');
    }
    return data;
  } catch (err) {
    if (err?.code === 'ENOENT') return {};
    throw new CliError(`Invalid jobsnap.config.json: ${err?.message ?? err}`, ExitCode.CONFIG_INVALID);
  }
}

/**
 * Resolves LLM configuration from config file and environment variables.
 * Environment variables take precedence over config file values.
 *
 * @param {Object} config - Loaded config object
 * @param {Object} env - Loaded env object
 * @returns {Object} - LLM config { provider, model, baseUrl, apiKey }
 */
export function resolveLlmConfig(config, env) {
  const llmConfig = config.llm || {};
  return {
    provider: env.JOBSNAP_LLM_PROVIDER || llmConfig.provider || 'ollama',
    model: env.JOBSNAP_LLM_MODEL || llmConfig.model || undefined,
    baseUrl: env.JOBSNAP_LLM_BASE_URL || llmConfig.baseUrl || undefined,
    apiKey: env.OPENAI_API_KEY || env.JOBSNAP_API_KEY || llmConfig.apiKey || undefined
  };
}
