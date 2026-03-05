/**
 * tag.js - Add, remove, clear, or show tags on saved jobs
 */

import path from 'path';
import chalk from 'chalk';
import { IndexManager } from '../../core/index-manager.js';

/**
 * Manage tags on a saved job
 *
 * @param {string} jobId - Job ID to tag
 * @param {string[]} tags - Tags to add/remove
 * @param {Object} options - Command options
 * @param {string} options.outputDir - Jobs directory
 * @param {boolean} options.remove - Remove specified tags instead of adding
 * @param {boolean} options.clear - Remove all tags
 */
export async function tagCommand(jobId, tags, options = {}) {
  const outputDir = options.outputDir || 'jobs';
  const indexPath = path.join(outputDir, 'index.jsonl');
  const manager = new IndexManager(indexPath);

  const entry = await manager.getEntry(jobId);
  if (!entry) {
    console.error(chalk.red(`Job ${jobId} not found in index.`));
    console.error(chalk.gray('Run \'jobsnap list\' to see available jobs.'));
    return 1;
  }

  const currentTags = entry.tags || [];

  // Show current tags if no tags specified and no flags
  if (tags.length === 0 && !options.clear) {
    if (currentTags.length === 0) {
      console.log(chalk.gray(`${jobId}: no tags`));
    } else {
      console.log(`${chalk.green(jobId)}: ${currentTags.map(t => chalk.cyan(`#${t}`)).join(' ')}`);
    }
    return 0;
  }

  // Clear all tags
  if (options.clear) {
    await manager.updateEntry(jobId, { tags: [] });
    console.log(chalk.green(`Cleared all tags from ${jobId}`));
    return 0;
  }

  // Normalize: lowercase, trim, deduplicate
  const normalized = [...new Set(tags.map(t => t.toLowerCase().trim()).filter(Boolean))];

  let updatedTags;
  if (options.remove) {
    updatedTags = currentTags.filter(t => !normalized.includes(t.toLowerCase()));
    await manager.updateEntry(jobId, { tags: updatedTags });
    console.log(chalk.green(`Removed tags from ${jobId}: ${normalized.map(t => `#${t}`).join(' ')}`));
  } else {
    // Add tags, deduplicating against existing
    const existingLower = new Set(currentTags.map(t => t.toLowerCase()));
    const toAdd = normalized.filter(t => !existingLower.has(t));
    updatedTags = [...currentTags, ...toAdd];
    await manager.updateEntry(jobId, { tags: updatedTags });
    if (toAdd.length > 0) {
      console.log(chalk.green(`Added tags to ${jobId}: ${toAdd.map(t => `#${t}`).join(' ')}`));
    } else {
      console.log(chalk.yellow(`Tags already present on ${jobId}`));
    }
  }

  if (updatedTags.length > 0) {
    console.log(chalk.gray(`Current tags: ${updatedTags.map(t => `#${t}`).join(' ')}`));
  }

  return 0;
}
