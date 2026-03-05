/**
 * summarize.js - Generate AI summary of a saved job
 */

import fs from 'fs/promises';
import path from 'path';
import chalk from 'chalk';
import { createProvider } from '../../core/llm/index.js';
import { buildSummarizePrompt } from '../../core/llm/prompts.js';
import { IndexManager } from '../../core/index-manager.js';

/**
 * Generate an AI summary for a saved job
 *
 * @param {string} jobDir - Path to job directory
 * @param {Object} options
 * @param {Object} options.llmConfig - LLM provider config
 */
export async function summarizeCommand(jobDir, options = {}) {
  const jsonPath = path.join(jobDir, 'job.json');
  let jobData;
  try {
    jobData = JSON.parse(await fs.readFile(jsonPath, 'utf-8'));
  } catch (err) {
    if (err.code === 'ENOENT') {
      console.error(chalk.red(`job.json not found in ${jobDir}`));
      return 1;
    }
    throw err;
  }

  const llmConfig = options.llmConfig || {};
  const provider = createProvider(llmConfig);

  console.log(chalk.gray(`Using ${provider.name} (${llmConfig.model || 'default model'})...`));

  if (!(await provider.isAvailable())) {
    console.error(chalk.red(`LLM provider "${provider.name}" is not available.`));
    console.error(chalk.gray('For Ollama: make sure ollama is running (ollama serve)'));
    console.error(chalk.gray('For OpenAI: set OPENAI_API_KEY in your .env file'));
    return 1;
  }

  const prompt = buildSummarizePrompt(jobData);
  console.log(chalk.gray('Generating summary...'));

  const summary = await provider.complete(prompt, { model: llmConfig.model });
  const summaryData = {
    job_id: jobData.job_id,
    generated_at: new Date().toISOString(),
    provider: provider.name,
    model: llmConfig.model || 'default',
    summary
  };

  const summaryPath = path.join(jobDir, 'summary.json');
  await fs.writeFile(summaryPath, JSON.stringify(summaryData, null, 2) + '\n', 'utf-8');
  console.log(chalk.green(`Summary saved: ${path.relative(process.cwd(), summaryPath)}`));

  // Update index metadata
  const indexPath = path.join(path.dirname(jobDir), 'index.jsonl');
  try {
    const manager = new IndexManager(indexPath);
    await manager.updateEntry(jobData.job_id, { 'metadata.has_ai_summary': true });
  } catch {
    // Non-fatal
  }

  console.log('\n' + summary);
  return 0;
}
