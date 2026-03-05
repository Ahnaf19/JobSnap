/**
 * gap.js - CV gap analysis comparing job requirements vs resume
 */

import fs from 'fs/promises';
import path from 'path';
import chalk from 'chalk';
import { createProvider } from '../../core/llm/index.js';
import { buildGapAnalysisPrompt } from '../../core/llm/prompts.js';

/**
 * Run gap analysis between a job and a resume
 *
 * @param {string} jobDir - Path to job directory
 * @param {string} resumePath - Path to resume file (Markdown)
 * @param {Object} options
 * @param {Object} options.llmConfig - LLM provider config
 */
export async function gapCommand(jobDir, resumePath, options = {}) {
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

  let resume;
  try {
    resume = await fs.readFile(resumePath, 'utf-8');
  } catch (err) {
    if (err.code === 'ENOENT') {
      console.error(chalk.red(`Resume file not found: ${resumePath}`));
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

  const prompt = buildGapAnalysisPrompt(jobData, resume);
  console.log(chalk.gray('Analyzing gaps...'));

  const analysis = await provider.complete(prompt, { model: llmConfig.model });
  const gapData = {
    job_id: jobData.job_id,
    resume_file: path.basename(resumePath),
    generated_at: new Date().toISOString(),
    provider: provider.name,
    model: llmConfig.model || 'default',
    analysis
  };

  const gapPath = path.join(jobDir, 'gap-analysis.json');
  await fs.writeFile(gapPath, JSON.stringify(gapData, null, 2) + '\n', 'utf-8');
  console.log(chalk.green(`Gap analysis saved: ${path.relative(process.cwd(), gapPath)}`));

  console.log('\n' + analysis);
  return 0;
}
