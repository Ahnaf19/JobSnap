/**
 * search.js - Search saved jobs by keyword
 */

import fs from 'fs/promises';
import path from 'path';
import chalk from 'chalk';
import { IndexManager } from '../../core/index-manager.js';
import { searchJobs } from '../../core/search.js';

/**
 * Search across all saved jobs
 *
 * @param {string} query - Search query string
 * @param {Object} options - Command options
 * @param {string} options.outputDir - Jobs directory
 * @param {number} options.limit - Max results to show
 */
export async function searchCommand(query, options = {}) {
  const outputDir = options.outputDir || 'jobs';
  const limit = options.limit || 20;
  const indexPath = path.join(outputDir, 'index.jsonl');

  const manager = new IndexManager(indexPath);
  const entries = await manager.readIndex();

  if (entries.length === 0) {
    console.log(chalk.yellow('\nNo saved jobs found.'));
    console.log(chalk.gray('Run \'jobsnap save <url>\' to save your first job.\n'));
    return;
  }

  // Load full job.json for each entry
  const jobs = [];
  for (const entry of entries) {
    const jsonPath = entry.paths?.job_json
      ? path.join(outputDir, entry.paths.job_json)
      : path.join(outputDir, entry.job_id, 'job.json');

    try {
      const raw = await fs.readFile(jsonPath, 'utf-8');
      jobs.push(JSON.parse(raw));
    } catch {
      // Skip jobs with missing/corrupt job.json
    }
  }

  const results = searchJobs(jobs, query);
  const limited = results.slice(0, limit);

  if (limited.length === 0) {
    console.log(chalk.yellow(`\nNo jobs matching "${query}".`));
    return;
  }

  console.log(chalk.bold(`\n${results.length} result${results.length === 1 ? '' : 's'} for "${query}"${results.length > limit ? ` (showing top ${limit})` : ''}\n`));

  for (const { job, score } of limited) {
    // Find index entry for tags
    const entry = entries.find(e => e.job_id === job.job_id);
    const tags = entry?.tags?.length > 0
      ? chalk.cyan(entry.tags.map(t => `#${t}`).join(' '))
      : '';

    console.log(
      `${chalk.green(String(job.job_id).padEnd(10))}${chalk.bold(job.title)} ${chalk.gray(`[score: ${score}]`)}\n` +
      `${' '.repeat(10)}${chalk.gray(job.company)}  ${tags}\n`
    );
  }
}
