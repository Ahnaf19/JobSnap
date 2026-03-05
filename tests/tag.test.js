import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { IndexManager } from '../core/index-manager.js';
import { tagCommand } from '../cli/commands/tag.js';

const testDir = path.join(process.cwd(), 'test-tag-cmd');
const indexPath = path.join(testDir, 'index.jsonl');

function makeEntry(overrides = {}) {
  return {
    job_id: '100',
    title: 'Test Job',
    company: 'TestCo',
    saved_at: '2024-12-25T10:00:00Z',
    tags: [],
    metadata: { has_pdf: false, has_ai_summary: false, last_parsed: '2024-12-25T10:00:00Z', parser_version: '2.0.0' },
    ...overrides
  };
}

async function setup(entries = [makeEntry()]) {
  await fs.rm(testDir, { recursive: true, force: true }).catch(() => {});
  await fs.mkdir(testDir, { recursive: true });
  const manager = new IndexManager(indexPath);
  for (const entry of entries) {
    await manager.appendEntry(entry);
  }
}

async function cleanup() {
  await fs.rm(testDir, { recursive: true, force: true }).catch(() => {});
}

async function getTags(jobId = '100') {
  const manager = new IndexManager(indexPath);
  const entry = await manager.getEntry(jobId);
  return entry?.tags || [];
}

test('tag add: adds tags to a job', async () => {
  await setup();
  await tagCommand('100', ['backend', 'remote'], { outputDir: testDir });
  const tags = await getTags();
  assert.deepEqual(tags, ['backend', 'remote']);
  await cleanup();
});

test('tag add: normalizes to lowercase', async () => {
  await setup();
  await tagCommand('100', ['Backend', 'REMOTE'], { outputDir: testDir });
  const tags = await getTags();
  assert.deepEqual(tags, ['backend', 'remote']);
  await cleanup();
});

test('tag add: deduplicates against existing', async () => {
  await setup([makeEntry({ tags: ['backend'] })]);
  await tagCommand('100', ['backend', 'frontend'], { outputDir: testDir });
  const tags = await getTags();
  assert.deepEqual(tags, ['backend', 'frontend']);
  await cleanup();
});

test('tag add: deduplicates within input', async () => {
  await setup();
  await tagCommand('100', ['backend', 'Backend', 'BACKEND'], { outputDir: testDir });
  const tags = await getTags();
  assert.deepEqual(tags, ['backend']);
  await cleanup();
});

test('tag remove: removes specified tags', async () => {
  await setup([makeEntry({ tags: ['backend', 'remote', 'urgent'] })]);
  await tagCommand('100', ['remote'], { outputDir: testDir, remove: true });
  const tags = await getTags();
  assert.deepEqual(tags, ['backend', 'urgent']);
  await cleanup();
});

test('tag remove: case-insensitive matching', async () => {
  await setup([makeEntry({ tags: ['backend', 'remote'] })]);
  await tagCommand('100', ['BACKEND'], { outputDir: testDir, remove: true });
  const tags = await getTags();
  assert.deepEqual(tags, ['remote']);
  await cleanup();
});

test('tag clear: removes all tags', async () => {
  await setup([makeEntry({ tags: ['a', 'b', 'c'] })]);
  await tagCommand('100', [], { outputDir: testDir, clear: true });
  const tags = await getTags();
  assert.deepEqual(tags, []);
  await cleanup();
});

test('tag show: returns 0 for existing job with no tags', async () => {
  await setup();
  const code = await tagCommand('100', [], { outputDir: testDir });
  assert.equal(code, 0);
  await cleanup();
});

test('tag show: returns 0 for job with tags', async () => {
  await setup([makeEntry({ tags: ['backend'] })]);
  const code = await tagCommand('100', [], { outputDir: testDir });
  assert.equal(code, 0);
  await cleanup();
});

test('tag: returns 1 for non-existent job', async () => {
  await setup();
  const code = await tagCommand('999', ['test'], { outputDir: testDir });
  assert.equal(code, 1);
  await cleanup();
});

test('tag with list --tag integration', async () => {
  await setup([
    makeEntry({ job_id: '1', tags: [] }),
    makeEntry({ job_id: '2', tags: [] })
  ]);

  await tagCommand('1', ['backend'], { outputDir: testDir });
  await tagCommand('2', ['frontend'], { outputDir: testDir });

  const manager = new IndexManager(indexPath);
  const entries = await manager.readIndex();
  const backendJobs = entries.filter(e =>
    e.tags && e.tags.some(t => t.toLowerCase() === 'backend')
  );

  assert.equal(backendJobs.length, 1);
  assert.equal(backendJobs[0].job_id, '1');

  await cleanup();
});
