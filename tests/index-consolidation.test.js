import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { IndexManager } from '../core/index-manager.js';
import { createIndexEntry, validateIndexEntry } from '../core/schema.js';
import { persistSnapshot } from '../cli/snapshot.js';

const testDir = path.join(process.cwd(), 'test-index-consolidation');
const indexPath = path.join(testDir, 'index.jsonl');

async function cleanup() {
  try {
    await fs.rm(testDir, { recursive: true, force: true });
  } catch {
    // ignore
  }
}

test('createIndexEntry with extras produces valid entry with all fields', () => {
  const job = {
    job_id: '123',
    title: 'Software Engineer',
    company: 'TestCo',
    saved_at: '2024-12-25T10:00:00Z',
    application_deadline: '2025-01-15',
    published: '2024-12-20',
    parser_version: '2.0.0'
  };

  const entry = createIndexEntry(job, {
    url: 'https://bdjobs.com/jobs/details/123',
    content_hash: 'abc123',
    paths: {
      raw_html: '123/raw.html',
      job_json: '123/job.json',
      job_md: '123/job.md'
    },
    parser_version: '2.0.0'
  });

  // Required fields
  assert.equal(entry.job_id, '123');
  assert.equal(entry.title, 'Software Engineer');
  assert.equal(entry.company, 'TestCo');
  assert.equal(entry.saved_at, '2024-12-25T10:00:00Z');

  // v2.0 fields
  assert.deepEqual(entry.tags, []);
  assert.ok(entry.metadata);
  assert.equal(entry.metadata.has_pdf, false);
  assert.equal(entry.metadata.has_ai_summary, false);

  // Extra fields from save flow
  assert.equal(entry.url, 'https://bdjobs.com/jobs/details/123');
  assert.equal(entry.content_hash, 'abc123');
  assert.deepEqual(entry.paths, {
    raw_html: '123/raw.html',
    job_json: '123/job.json',
    job_md: '123/job.md'
  });

  // Passes validation
  const { valid, errors } = validateIndexEntry(entry);
  assert.equal(valid, true, errors.join(', '));
});

test('createIndexEntry without extras still produces valid entry', () => {
  const job = {
    job_id: '456',
    title: 'Designer',
    company: 'DesignCo',
    saved_at: '2024-12-25T10:00:00Z',
    parser_version: '1.0.0'
  };

  const entry = createIndexEntry(job);

  assert.equal(entry.job_id, '456');
  assert.equal(entry.url, undefined);
  assert.equal(entry.content_hash, undefined);
  assert.equal(entry.paths, undefined);
  assert.deepEqual(entry.tags, []);

  const { valid } = validateIndexEntry(entry);
  assert.equal(valid, true);
});

test('persistSnapshot writes index entry with tags and metadata', async () => {
  await cleanup();

  const job = {
    job_id: '789',
    url: 'https://bdjobs.com/jobs/details/789',
    title: 'Backend Developer',
    company: 'BackendCo',
    saved_at: '2024-12-25T10:00:00Z',
    application_deadline: '2025-01-20',
    published: '2024-12-15',
    parser_version: '2.0.0',
    source: 'bdjobs',
    summary: 'Test',
    requirements: {},
    responsibilities_context: {},
    company_information: 'Test'
  };

  const jobDir = path.join(testDir, '789');
  await persistSnapshot({
    job,
    html: '<html>test</html>',
    markdown: '# Test\nHello',
    outputRoot: testDir,
    jobDir,
    savedAt: '2024-12-25T10:00:00Z',
    mdFilename: 'job.md'
  });

  // Read the index and verify the entry
  const manager = new IndexManager(indexPath);
  const entries = await manager.readIndex();
  assert.equal(entries.length, 1);

  const entry = entries[0];
  assert.equal(entry.job_id, '789');
  assert.equal(entry.title, 'Backend Developer');
  assert.equal(entry.company, 'BackendCo');
  assert.ok(Array.isArray(entry.tags));
  assert.ok(entry.metadata);
  assert.equal(entry.metadata.has_pdf, false);
  assert.equal(entry.metadata.has_ai_summary, false);
  assert.ok(entry.content_hash);
  assert.ok(entry.paths);
  assert.equal(entry.url, 'https://bdjobs.com/jobs/details/789');

  const { valid } = validateIndexEntry(entry);
  assert.equal(valid, true);

  await cleanup();
});

test('persistSnapshot preserves existing tags on re-save', async () => {
  await cleanup();
  await fs.mkdir(testDir, { recursive: true });

  // Write an existing entry with tags
  const manager = new IndexManager(indexPath);
  await manager.appendEntry({
    job_id: '100',
    title: 'Old Title',
    company: 'OldCo',
    saved_at: '2024-12-20T10:00:00Z',
    tags: ['backend', 'remote'],
    metadata: { has_pdf: false, has_ai_summary: false, last_parsed: '2024-12-20T10:00:00Z', parser_version: '2.0.0' }
  });

  const job = {
    job_id: '100',
    url: 'https://bdjobs.com/jobs/details/100',
    title: 'Updated Title',
    company: 'NewCo',
    saved_at: '2024-12-25T10:00:00Z',
    parser_version: '2.0.0',
    source: 'bdjobs',
    summary: 'Test',
    requirements: {},
    responsibilities_context: {},
    company_information: 'Test'
  };

  const jobDir = path.join(testDir, '100');
  await persistSnapshot({
    job,
    html: '<html>test</html>',
    markdown: '# Updated',
    outputRoot: testDir,
    jobDir,
    savedAt: '2024-12-25T10:00:00Z',
    mdFilename: 'job.md'
  });

  const entries = await manager.readIndex();
  const entry = entries.find(e => e.job_id === '100');
  assert.deepEqual(entry.tags, ['backend', 'remote']);
  assert.equal(entry.title, 'Updated Title');

  await cleanup();
});
