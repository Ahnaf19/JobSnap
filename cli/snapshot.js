import crypto from 'node:crypto';
import path from 'node:path';

import { IndexManager } from '../core/index-manager.js';
import { createIndexEntry } from '../core/schema.js';
import { ensureDir, writeJson, writeText } from './fs.js';
import { CliError, ExitCode } from './errors.js';

function sha256(text) {
  return crypto.createHash('sha256').update(String(text ?? ''), 'utf8').digest('hex');
}

export async function persistSnapshot({ job, html, markdown, outputRoot, jobDir, savedAt, mdFilename }) {
  if (!job) throw new Error('Missing job data.');

  try {
    await ensureDir(jobDir);

    const rawHtmlPath = path.join(jobDir, 'raw.html');
    const jsonPath = path.join(jobDir, 'job.json');
    const mdPath = path.join(jobDir, mdFilename || 'job.md');

    await writeText(rawHtmlPath, html);
    await writeJson(jsonPath, job);
    await writeText(mdPath, markdown);

    const indexEntry = createIndexEntry(job, {
      url: job.url,
      content_hash: sha256(markdown),
      paths: {
        raw_html: path.relative(outputRoot, rawHtmlPath),
        job_json: path.relative(outputRoot, jsonPath),
        job_md: path.relative(outputRoot, mdPath)
      },
      parser_version: job.parser_version
    });

    // Override saved_at with the explicit timestamp (may differ from job.saved_at during reparse)
    indexEntry.saved_at = savedAt;

    const indexPath = path.join(outputRoot, 'index.jsonl');
    const manager = new IndexManager(indexPath);

    if (await manager.hasEntry(job.job_id)) {
      // Preserve existing tags when re-saving
      const existing = await manager.getEntry(job.job_id);
      if (existing.tags && existing.tags.length > 0) {
        indexEntry.tags = existing.tags;
      }
      await manager.updateEntry(job.job_id, indexEntry);
    } else {
      await manager.appendEntry(indexEntry);
    }

    return { jobDir, mdPath, indexPath };
  } catch (err) {
    if (err instanceof CliError) throw err;
    throw new CliError(`Write failed: ${err?.message ?? err}`, ExitCode.WRITE_FAILED);
  }
}
