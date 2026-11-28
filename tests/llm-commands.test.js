import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { summarizeCommand } from '../cli/commands/summarize.js';
import { gapCommand } from '../cli/commands/gap.js';
import { prepCommand } from '../cli/commands/prep.js';

const testDir = path.join(process.cwd(), 'test-llm-cmds');

async function setupJobDir(jobId = '100') {
  await fs.rm(testDir, { recursive: true, force: true }).catch(() => {});
  const jobDir = path.join(testDir, jobId);
  await fs.mkdir(jobDir, { recursive: true });
  await fs.writeFile(
    path.join(jobDir, 'job.json'),
    JSON.stringify({
      job_id: jobId,
      title: 'Python Developer',
      company: 'TestCo',
      summary: 'Build Python apps',
      requirements: { skills: ['Python', 'Django'] },
      responsibilities_context: { duties: ['Write code'] }
    }),
    'utf-8'
  );
  return jobDir;
}

async function cleanup() {
  await fs.rm(testDir, { recursive: true, force: true }).catch(() => {});
}

function mockFetch(t, { available = true, response = 'Mock LLM response' } = {}) {
  const original = globalThis.fetch;
  t.after(() => { globalThis.fetch = original; });
  globalThis.fetch = async (url) => {
    if (typeof url === 'string' && url.includes('/api/tags')) {
      return { ok: available };
    }
    if (typeof url === 'string' && url.includes('/api/generate')) {
      return {
        ok: true,
        json: async () => ({ response })
      };
    }
    return { ok: false, status: 404 };
  };
}

function captureConsole(t) {
  const logs = [];
  const errors = [];
  const origLog = console.log;
  const origErr = console.error;
  t.after(() => { console.log = origLog; console.error = origErr; });
  console.log = (...args) => logs.push(args.join(' '));
  console.error = (...args) => errors.push(args.join(' '));
  return { logs, errors };
}

// --- summarize ---

test('summarizeCommand: missing job.json returns 1', async (t) => {
  t.after(cleanup);
  await fs.rm(testDir, { recursive: true, force: true }).catch(() => {});
  await fs.mkdir(testDir, { recursive: true });
  const { errors } = captureConsole(t);
  mockFetch(t);

  const code = await summarizeCommand(path.join(testDir, 'nonexistent'));
  assert.equal(code, 1);
  assert.ok(errors.some(l => l.includes('job.json not found')));
});

test('summarizeCommand: unavailable provider returns 1', async (t) => {
  t.after(cleanup);
  const jobDir = await setupJobDir();
  const { errors } = captureConsole(t);
  mockFetch(t, { available: false });

  const code = await summarizeCommand(jobDir, { llmConfig: { provider: 'ollama' } });
  assert.equal(code, 1);
  assert.ok(errors.some(l => l.includes('not available')));
});

test('summarizeCommand: success writes summary.json', async (t) => {
  t.after(cleanup);
  const jobDir = await setupJobDir();
  captureConsole(t);
  mockFetch(t, { available: true, response: 'This is a great Python role.' });

  const code = await summarizeCommand(jobDir, { llmConfig: { provider: 'ollama' } });
  assert.equal(code, 0);

  const summaryPath = path.join(jobDir, 'summary.json');
  const stat = await fs.stat(summaryPath);
  assert.ok(stat.isFile());
  const data = JSON.parse(await fs.readFile(summaryPath, 'utf-8'));
  assert.equal(data.summary, 'This is a great Python role.');
  assert.equal(data.job_id, '100');
});

// --- gap ---

test('gapCommand: missing job.json returns 1', async (t) => {
  t.after(cleanup);
  await fs.rm(testDir, { recursive: true, force: true }).catch(() => {});
  await fs.mkdir(testDir, { recursive: true });
  const { errors } = captureConsole(t);
  mockFetch(t);

  const code = await gapCommand(path.join(testDir, 'nonexistent'), 'resume.md');
  assert.equal(code, 1);
  assert.ok(errors.some(l => l.includes('job.json not found')));
});

test('gapCommand: missing resume returns 1', async (t) => {
  t.after(cleanup);
  const jobDir = await setupJobDir();
  const { errors } = captureConsole(t);
  mockFetch(t);

  const code = await gapCommand(jobDir, path.join(testDir, 'no-resume.md'));
  assert.equal(code, 1);
  assert.ok(errors.some(l => l.includes('Resume file not found')));
});

test('gapCommand: unavailable provider returns 1', async (t) => {
  t.after(cleanup);
  const jobDir = await setupJobDir();
  const resumePath = path.join(testDir, 'resume.md');
  await fs.writeFile(resumePath, '# My Resume\n\nPython developer with 5 years experience.', 'utf-8');
  const { errors } = captureConsole(t);
  mockFetch(t, { available: false });

  const code = await gapCommand(jobDir, resumePath, { llmConfig: { provider: 'ollama' } });
  assert.equal(code, 1);
  assert.ok(errors.some(l => l.includes('not available')));
});

test('gapCommand: success writes gap-analysis.json', async (t) => {
  t.after(cleanup);
  const jobDir = await setupJobDir();
  const resumePath = path.join(testDir, 'resume.md');
  await fs.writeFile(resumePath, '# My Resume\n\nPython developer.', 'utf-8');
  captureConsole(t);
  mockFetch(t, { available: true, response: 'Gap analysis results here.' });

  const code = await gapCommand(jobDir, resumePath, { llmConfig: { provider: 'ollama' } });
  assert.equal(code, 0);

  const gapPath = path.join(jobDir, 'gap-analysis.json');
  const data = JSON.parse(await fs.readFile(gapPath, 'utf-8'));
  assert.equal(data.analysis, 'Gap analysis results here.');
});

// --- prep ---

test('prepCommand: missing job.json returns 1', async (t) => {
  t.after(cleanup);
  await fs.rm(testDir, { recursive: true, force: true }).catch(() => {});
  await fs.mkdir(testDir, { recursive: true });
  const { errors } = captureConsole(t);
  mockFetch(t);

  const code = await prepCommand(path.join(testDir, 'nonexistent'));
  assert.equal(code, 1);
  assert.ok(errors.some(l => l.includes('job.json not found')));
});

test('prepCommand: unavailable provider returns 1', async (t) => {
  t.after(cleanup);
  const jobDir = await setupJobDir();
  const { errors } = captureConsole(t);
  mockFetch(t, { available: false });

  const code = await prepCommand(jobDir, { llmConfig: { provider: 'ollama' } });
  assert.equal(code, 1);
  assert.ok(errors.some(l => l.includes('not available')));
});

test('prepCommand: success writes interview-prep.md', async (t) => {
  t.after(cleanup);
  const jobDir = await setupJobDir();
  captureConsole(t);
  mockFetch(t, { available: true, response: '# Interview Prep\n\n1. Tell me about yourself...' });

  const code = await prepCommand(jobDir, { llmConfig: { provider: 'ollama' } });
  assert.equal(code, 0);

  const prepPath = path.join(jobDir, 'interview-prep.md');
  const content = await fs.readFile(prepPath, 'utf-8');
  assert.ok(content.includes('Interview Prep'));
});
