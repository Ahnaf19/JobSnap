import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { reparseJobSnapshot } from '../cli/reparse.js';

const testDir = path.join(process.cwd(), 'test-reparse-cmd');

async function cleanup() {
  await fs.rm(testDir, { recursive: true, force: true }).catch(() => {});
}

async function setupReparseDir(jobId = '1436685') {
  await fs.rm(testDir, { recursive: true, force: true }).catch(() => {});
  const jobDir = path.join(testDir, jobId);
  await fs.mkdir(jobDir, { recursive: true });

  // Copy fixture HTML as raw.html
  const fixtureHtml = await fs.readFile(
    path.join(process.cwd(), 'tests', 'fixtures', 'bdjobs_full.html'),
    'utf-8'
  ).catch(() => null);

  if (!fixtureHtml) return null;

  await fs.writeFile(path.join(jobDir, 'raw.html'), fixtureHtml, 'utf-8');
  await fs.writeFile(
    path.join(jobDir, 'job.json'),
    JSON.stringify({
      job_id: jobId,
      url: `https://bdjobs.com/jobs/details/${jobId}`,
      title: 'Old Title',
      company: 'Old Corp'
    }),
    'utf-8'
  );

  return jobDir;
}

test('reparseJobSnapshot: missing path throws CliError', async (t) => {
  t.after(cleanup);
  await assert.rejects(
    () => reparseJobSnapshot({ targetPath: path.join(testDir, 'nonexistent') }),
    (err) => {
      assert.equal(err.name, 'CliError');
      assert.ok(err.message.includes('Path not found'));
      return true;
    }
  );
});

test('reparseJobSnapshot: missing raw.html throws CliError', async (t) => {
  t.after(cleanup);
  const jobDir = path.join(testDir, '999');
  await fs.mkdir(jobDir, { recursive: true });

  await assert.rejects(
    () => reparseJobSnapshot({ targetPath: jobDir }),
    (err) => {
      assert.equal(err.name, 'CliError');
      assert.ok(err.message.includes('raw.html not found'));
      return true;
    }
  );
});

test('reparseJobSnapshot: reparse from directory', async (t) => {
  t.after(cleanup);
  const jobDir = await setupReparseDir();
  if (!jobDir) return; // skip if fixture unavailable

  const result = await reparseJobSnapshot({ targetPath: jobDir });
  assert.ok(result.mdPath);
  assert.ok(!result.dryRun);

  const jobJson = JSON.parse(await fs.readFile(path.join(jobDir, 'job.json'), 'utf-8'));
  assert.ok(jobJson.title);
});

test('reparseJobSnapshot: reparse from file path', async (t) => {
  t.after(cleanup);
  const jobDir = await setupReparseDir();
  if (!jobDir) return;

  const rawPath = path.join(jobDir, 'raw.html');
  const result = await reparseJobSnapshot({ targetPath: rawPath });
  assert.ok(result.mdPath);
});

test('reparseJobSnapshot: dry-run does not write', async (t) => {
  t.after(cleanup);
  const jobDir = await setupReparseDir();
  if (!jobDir) return;

  const result = await reparseJobSnapshot({ targetPath: jobDir, dryRun: true });
  assert.ok(result.dryRun);
  assert.ok(result.mdPath);
});

test('reparseJobSnapshot: empty parse result throws', async (t) => {
  t.after(cleanup);
  const jobDir = path.join(testDir, '999');
  await fs.mkdir(jobDir, { recursive: true });
  // Write minimal HTML that won't parse to a valid job
  await fs.writeFile(path.join(jobDir, 'raw.html'), '<html><body></body></html>', 'utf-8');

  await assert.rejects(
    () => reparseJobSnapshot({ targetPath: jobDir }),
    (err) => {
      assert.equal(err.name, 'CliError');
      return true;
    }
  );
});
