/**
 * prep.js - Generate interview preparation materials
 */

import fs from 'fs/promises';
import path from 'path';
import chalk from 'chalk';
import { createProvider } from '../../core/llm/index.js';
import { buildInterviewPrepPrompt } from '../../core/llm/prompts.js';

/**
 * Generate interview prep materials for a saved job
 *
 * @param {string} jobDir - Path to job directory
 * @param {Object} options
 * @param {Object} options.llmConfig - LLM provider config
 */
export async function prepCommand(jobDir, options = {}) {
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
    return 1;
  }

  const prompt = buildInterviewPrepPrompt(jobData);
  console.log(chalk.gray('Generating interview prep...'));

  const prepContent = await provider.complete(prompt, { model: llmConfig.model });

  const prepPath = path.join(jobDir, 'interview-prep.md');
  await fs.writeFile(prepPath, prepContent, 'utf-8');
  console.log(chalk.green(`Interview prep saved: ${path.relative(process.cwd(), prepPath)}`));

  console.log('\n' + prepContent);
  return 0;
}
