import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { IndexManager } from '../core/index-manager.js';
import { statsCommand } from '../cli/commands/stats.js';

const testDir = path.join(process.cwd(), 'test-stats-cmd');
const indexPath = path.join(testDir, 'index.jsonl');

function makeEntry(overrides = {}) {
  return {
    job_id: '100',
    title: 'Python Developer',
    company: 'TestCo',
    saved_at: '2024-12-25T10:00:00Z',
    tags: [],
    metadata: { has_pdf: false, has_ai_summary: false, last_parsed: '2024-12-25T10:00:00Z', parser_version: '2.0.0' },
    paths: { job_json: '100/job.json', markdown: '100/job.md', raw_html: '100/raw.html' },
    ...overrides
  };
}

function makeJobJson(overrides = {}) {
  return {
    job_id: '100',
    title: 'Python Developer',
    company: 'TestCo',
    summary: 'Build apps',
    requirements: { skills: ['Python', 'Django'] },
    responsibilities_context: {},
    ...overrides
  };
}

async function setup(entries = [], jobJsons = []) {
  await fs.rm(testDir, { recursive: true, force: true }).catch(() => {});
  await fs.mkdir(testDir, { recursive: true });
  const manager = new IndexManager(indexPath);
  for (const entry of entries) {
    await manager.appendEntry(entry);
  }
  for (const { jobId, data } of jobJsons) {
    const dir = path.join(testDir, jobId);
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(path.join(dir, 'job.json'), JSON.stringify(data), 'utf-8');
  }
}

async function cleanup() {
  await fs.rm(testDir, { recursive: true, force: true }).catch(() => {});
}

test('statsCommand: empty index shows no-jobs message', async (t) => {
  t.after(cleanup);
  await setup();
  const logs = [];
  const orig = console.log;
  t.after(() => { console.log = orig; });
  console.log = (...args) => logs.push(args.join(' '));

  await statsCommand({ outputDir: testDir });
  assert.ok(logs.some(l => l.includes('No saved jobs')));
});

test('statsCommand: populated index shows dashboard', async (t) => {
  t.after(cleanup);
  const entry = makeEntry();
  const jobJson = makeJobJson();
  await setup([entry], [{ jobId: '100', data: jobJson }]);

  const logs = [];
  const orig = console.log;
  t.after(() => { console.log = orig; });
  console.log = (...args) => logs.push(args.join(' '));

  await statsCommand({ outputDir: testDir });
  assert.ok(logs.some(l => l.includes('JobSnap Stats')));
  assert.ok(logs.some(l => l.includes('1 job saved')));
});

test('statsCommand: HTML export creates file', async (t) => {
  t.after(cleanup);
  const entry = makeEntry();
  const jobJson = makeJobJson();
  await setup([entry], [{ jobId: '100', data: jobJson }]);

  const logs = [];
  const orig = console.log;
  t.after(() => { console.log = orig; });
  console.log = (...args) => logs.push(args.join(' '));

  await statsCommand({ outputDir: testDir, export: true });
  const htmlPath = path.join(testDir, 'stats-report.html');
  const stat = await fs.stat(htmlPath);
  assert.ok(stat.isFile());
  const content = await fs.readFile(htmlPath, 'utf-8');
  assert.ok(content.includes('JobSnap Stats Report'));
});

test('statsCommand: skips missing job.json', async (t) => {
  t.after(cleanup);
  const entry = makeEntry();
  await setup([entry]); // No job.json created

  const logs = [];
  const orig = console.log;
  t.after(() => { console.log = orig; });
  console.log = (...args) => logs.push(args.join(' '));

  // Should not throw
  await statsCommand({ outputDir: testDir });
  assert.ok(logs.some(l => l.includes('JobSnap Stats')));
});

test('statsCommand: HTML report contains chart.js', async (t) => {
  t.after(cleanup);
  const entry = makeEntry();
  const jobJson = makeJobJson();
  await setup([entry], [{ jobId: '100', data: jobJson }]);

  const logs = [];
  const orig = console.log;
  t.after(() => { console.log = orig; });
  console.log = (...args) => logs.push(args.join(' '));

  await statsCommand({ outputDir: testDir, export: true });
  const htmlPath = path.join(testDir, 'stats-report.html');
  const content = await fs.readFile(htmlPath, 'utf-8');
  assert.ok(content.includes('chart.js'));
  assert.ok(content.includes('<!DOCTYPE html>'));
});
