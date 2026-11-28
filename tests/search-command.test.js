import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { IndexManager } from '../core/index-manager.js';
import { searchCommand } from '../cli/commands/search.js';

const testDir = path.join(process.cwd(), 'test-search-cmd');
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
    summary: 'Build Python applications',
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

test('searchCommand: empty index prints no-jobs message', async (t) => {
  t.after(cleanup);
  await setup();
  const logs = [];
  const orig = console.log;
  t.after(() => { console.log = orig; });
  console.log = (...args) => logs.push(args.join(' '));

  await searchCommand('python', { outputDir: testDir });
  assert.ok(logs.some(l => l.includes('No saved jobs')));
});

test('searchCommand: no matches prints no-match message', async (t) => {
  t.after(cleanup);
  const entry = makeEntry();
  const jobJson = makeJobJson();
  await setup([entry], [{ jobId: '100', data: jobJson }]);

  const logs = [];
  const orig = console.log;
  t.after(() => { console.log = orig; });
  console.log = (...args) => logs.push(args.join(' '));

  await searchCommand('golang', { outputDir: testDir });
  assert.ok(logs.some(l => l.includes('No jobs matching')));
});

test('searchCommand: finds matching jobs', async (t) => {
  t.after(cleanup);
  const entry = makeEntry();
  const jobJson = makeJobJson();
  await setup([entry], [{ jobId: '100', data: jobJson }]);

  const logs = [];
  const orig = console.log;
  t.after(() => { console.log = orig; });
  console.log = (...args) => logs.push(args.join(' '));

  await searchCommand('python', { outputDir: testDir });
  assert.ok(logs.some(l => l.includes('result')));
  assert.ok(logs.some(l => l.includes('Python Developer')));
});

test('searchCommand: limit option restricts output', async (t) => {
  t.after(cleanup);
  const entries = [];
  const jobJsons = [];
  for (let i = 1; i <= 5; i++) {
    entries.push(makeEntry({ job_id: String(i), title: `Python Dev ${i}` }));
    jobJsons.push({
      jobId: String(i),
      data: makeJobJson({ job_id: String(i), title: `Python Dev ${i}` })
    });
  }
  await setup(entries, jobJsons);

  const logs = [];
  const orig = console.log;
  t.after(() => { console.log = orig; });
  console.log = (...args) => logs.push(args.join(' '));

  await searchCommand('python', { outputDir: testDir, limit: 2 });
  // With 5 results but limit 2, only 2 job entries should appear in output
  const jobLines = logs.filter(l => l.includes('Python Dev'));
  assert.ok(jobLines.length <= 2, `Expected at most 2 job lines, got ${jobLines.length}`);
});

test('searchCommand: skips corrupt job.json', async (t) => {
  t.after(cleanup);
  const entry = makeEntry();
  await setup([entry]);
  // Create a corrupt job.json
  const dir = path.join(testDir, '100');
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, 'job.json'), 'not json', 'utf-8');

  const logs = [];
  const orig = console.log;
  t.after(() => { console.log = orig; });
  console.log = (...args) => logs.push(args.join(' '));

  // Should not throw
  await searchCommand('python', { outputDir: testDir });
  assert.ok(logs.some(l => l.includes('No jobs matching')));
});

test('searchCommand: shows tags in output', async (t) => {
  t.after(cleanup);
  const entry = makeEntry({ tags: ['backend', 'remote'] });
  const jobJson = makeJobJson();
  await setup([entry], [{ jobId: '100', data: jobJson }]);

  const logs = [];
  const orig = console.log;
  t.after(() => { console.log = orig; });
  console.log = (...args) => logs.push(args.join(' '));

  await searchCommand('python', { outputDir: testDir });
  assert.ok(logs.some(l => l.includes('#backend')));
  assert.ok(logs.some(l => l.includes('#remote')));
});
