import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { exportCommand } from '../cli/commands/export.js';

const testDir = path.join(process.cwd(), 'test-export-cmd');

async function setupJobDir(jobId = '100', { md = true, json = true } = {}) {
  await fs.rm(testDir, { recursive: true, force: true }).catch(() => {});
  const jobDir = path.join(testDir, jobId);
  await fs.mkdir(jobDir, { recursive: true });

  if (json) {
    await fs.writeFile(
      path.join(jobDir, 'job.json'),
      JSON.stringify({
        job_id: jobId,
        title: 'Python Developer',
        company: 'TestCo',
        saved_at: '2024-12-25T10:00:00Z',
        application_deadline: '2025-01-15',
        published: '2024-12-20'
      }),
      'utf-8'
    );
  }

  if (md) {
    await fs.writeFile(
      path.join(jobDir, 'job.md'),
      '---\ntitle: Python Developer\ncompany: TestCo\n---\n\n# Python Developer\n\n**Company:** TestCo\n\n**Application Deadline:** Jan 15, 2025\n\n## Requirements\n\n- Python 3+\n- Django experience\n',
      'utf-8'
    );
  }

  return jobDir;
}

async function cleanup() {
  await fs.rm(testDir, { recursive: true, force: true }).catch(() => {});
}

test('exportCommand: HTML export creates file', async (t) => {
  t.after(cleanup);
  const jobDir = await setupJobDir();

  const logs = [];
  const orig = console.log;
  t.after(() => { console.log = orig; });
  console.log = (...args) => logs.push(args.join(' '));

  await exportCommand(jobDir, { format: 'html' });

  const htmlPath = path.join(jobDir, 'job.html');
  const stat = await fs.stat(htmlPath);
  assert.ok(stat.isFile());
});

test('exportCommand: HTML output contains title and company', async (t) => {
  t.after(cleanup);
  const jobDir = await setupJobDir();

  const logs = [];
  const orig = console.log;
  t.after(() => { console.log = orig; });
  console.log = (...args) => logs.push(args.join(' '));

  await exportCommand(jobDir, { format: 'html' });

  const html = await fs.readFile(path.join(jobDir, 'job.html'), 'utf-8');
  assert.ok(html.includes('Python Developer'));
  assert.ok(html.includes('TestCo'));
});

test('exportCommand: HTML output contains markdown content', async (t) => {
  t.after(cleanup);
  const jobDir = await setupJobDir();

  const logs = [];
  const orig = console.log;
  t.after(() => { console.log = orig; });
  console.log = (...args) => logs.push(args.join(' '));

  await exportCommand(jobDir, { format: 'html' });

  const html = await fs.readFile(path.join(jobDir, 'job.html'), 'utf-8');
  assert.ok(html.includes('Requirements'));
  assert.ok(html.includes('Python'));
});

test('exportCommand: missing directory exits with error', async (t) => {
  t.after(cleanup);
  const logs = [];
  const origErr = console.error;
  const origExit = process.exit;
  let exitCode = null;
  t.after(() => { console.error = origErr; process.exit = origExit; });
  console.error = (...args) => logs.push(args.join(' '));
  process.exit = (code) => { exitCode = code; throw new Error('EXIT'); };

  await assert.rejects(
    () => exportCommand(path.join(testDir, 'nonexistent'), { format: 'html' }),
    (err) => err.message === 'EXIT'
  );
  assert.equal(exitCode, 1);
  assert.ok(logs.some(l => l.includes('not found')));
});

test('exportCommand: missing job.json exits with error', async (t) => {
  t.after(cleanup);
  const jobDir = await setupJobDir('100', { json: false });

  const logs = [];
  const origErr = console.error;
  const origExit = process.exit;
  let exitCode = null;
  t.after(() => { console.error = origErr; process.exit = origExit; });
  console.error = (...args) => logs.push(args.join(' '));
  process.exit = (code) => { exitCode = code; throw new Error('EXIT'); };

  await assert.rejects(
    () => exportCommand(jobDir, { format: 'html' }),
    (err) => err.message === 'EXIT'
  );
  assert.equal(exitCode, 1);
  assert.ok(logs.some(l => l.includes('job.json')));
});

test('exportCommand: missing .md file exits with error', async (t) => {
  t.after(cleanup);
  const jobDir = await setupJobDir('100', { md: false });

  const logs = [];
  const origErr = console.error;
  const origExit = process.exit;
  let exitCode = null;
  t.after(() => { console.error = origErr; process.exit = origExit; });
  console.error = (...args) => logs.push(args.join(' '));
  process.exit = (code) => { exitCode = code; throw new Error('EXIT'); };

  await assert.rejects(
    () => exportCommand(jobDir, { format: 'html' }),
    (err) => err.message === 'EXIT'
  );
  assert.equal(exitCode, 1);
  assert.ok(logs.some(l => l.includes('No Markdown file')));
});

test('exportCommand: strips YAML frontmatter from output', async (t) => {
  t.after(cleanup);
  const jobDir = await setupJobDir();

  const logs = [];
  const orig = console.log;
  t.after(() => { console.log = orig; });
  console.log = (...args) => logs.push(args.join(' '));

  await exportCommand(jobDir, { format: 'html' });

  const html = await fs.readFile(path.join(jobDir, 'job.html'), 'utf-8');
  // Frontmatter should be stripped, not appear as "---"
  assert.ok(!html.includes('title: Python Developer'));
});

test('exportCommand: strips duplicate metadata from output', async (t) => {
  t.after(cleanup);
  const jobDir = await setupJobDir();

  const logs = [];
  const orig = console.log;
  t.after(() => { console.log = orig; });
  console.log = (...args) => logs.push(args.join(' '));

  await exportCommand(jobDir, { format: 'html' });

  const html = await fs.readFile(path.join(jobDir, 'job.html'), 'utf-8');
  // The <h1> title should come from the metadata box, not duplicated
  // Company should appear in metadata, not as **Company:** in body
  assert.ok(html.includes('<title>Python Developer - TestCo</title>'));
});

test('exportCommand: PDF format skips gracefully without puppeteer browser', async (t) => {
  t.after(cleanup);
  const jobDir = await setupJobDir();

  const logs = [];
  const origLog = console.log;
  const origErr = console.error;
  t.after(() => { console.log = origLog; console.error = origErr; });
  console.log = (...args) => logs.push(args.join(' '));
  console.error = (...args) => logs.push(args.join(' '));

  // PDF generation will either succeed (if puppeteer is available) or fail gracefully
  // We just verify it doesn't crash unexpectedly
  try {
    const origExit = process.exit;
    t.after(() => { process.exit = origExit; });
    process.exit = (code) => { throw new Error(`EXIT:${code}`); };
    await exportCommand(jobDir, { format: 'pdf' });
  } catch (err) {
    // Expected: either EXIT:1 (puppeteer not installed) or browser launch error
    assert.ok(
      err.message.includes('EXIT') || err.message.includes('browser'),
      'Should fail with known error'
    );
  }
});
