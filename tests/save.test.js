import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { saveJobSnapshot } from '../cli/save.js';

const testDir = path.join(process.cwd(), 'test-save-cmd');

async function cleanup() {
  await fs.rm(testDir, { recursive: true, force: true }).catch(() => {});
}

function mockFetch(t, html) {
  const original = globalThis.fetch;
  t.after(() => { globalThis.fetch = original; });
  globalThis.fetch = async () => ({
    ok: true,
    status: 200,
    statusText: 'OK',
    text: async () => html
  });
}

test('saveJobSnapshot: rejects unsupported URL', async (t) => {
  t.after(cleanup);
  await assert.rejects(
    () => saveJobSnapshot({
      url: 'https://example.com/jobs/123',
      outputRoot: testDir
    }),
    (err) => {
      assert.equal(err.name, 'CliError');
      assert.ok(err.message.includes('Unsupported URL'));
      return true;
    }
  );
});

test('saveJobSnapshot: rejects URL with no job ID', async (t) => {
  t.after(cleanup);
  await assert.rejects(
    () => saveJobSnapshot({
      url: 'https://bdjobs.com/jobs/details/',
      outputRoot: testDir
    }),
    (err) => {
      assert.equal(err.name, 'CliError');
      assert.ok(err.message.includes('Unsupported URL'));
      return true;
    }
  );
});

test('saveJobSnapshot: skip existing returns skipped=true', async (t) => {
  t.after(cleanup);
  await fs.mkdir(path.join(testDir, '1436685'), { recursive: true });
  await fs.writeFile(
    path.join(testDir, '1436685', 'job.json'),
    JSON.stringify({ job_id: '1436685', title: 'Existing', company: 'Corp' }),
    'utf-8'
  );

  const result = await saveJobSnapshot({
    url: 'https://bdjobs.com/jobs/details/1436685',
    outputRoot: testDir,
    skipExisting: true
  });

  assert.ok(result.skipped);
  assert.equal(result.jobId, '1436685');
});

test('saveJobSnapshot: dry-run returns without writing', async (t) => {
  t.after(cleanup);
  // Need to mock fetch since dry-run still fetches
  const fixtureHtml = await fs.readFile(
    path.join(process.cwd(), 'tests', 'fixtures', 'bdjobs_full.html'),
    'utf-8'
  ).catch(() => null);

  if (!fixtureHtml) {
    // Skip if fixture not available
    return;
  }

  mockFetch(t, fixtureHtml);
  await fs.mkdir(testDir, { recursive: true });

  const result = await saveJobSnapshot({
    url: 'https://bdjobs.com/jobs/details/1436685',
    outputRoot: testDir,
    dryRun: true
  });

  assert.ok(result.dryRun);
  assert.equal(result.skipped, false);
  // Should NOT write any files in dry-run
  const files = await fs.readdir(testDir).catch(() => []);
  assert.ok(!files.includes('1436685') || (await fs.readdir(path.join(testDir, '1436685')).catch(() => [])).length === 0);
});

test('saveJobSnapshot: successful save creates files', async (t) => {
  t.after(cleanup);
  const fixtureHtml = await fs.readFile(
    path.join(process.cwd(), 'tests', 'fixtures', 'bdjobs_full.html'),
    'utf-8'
  ).catch(() => null);

  if (!fixtureHtml) {
    // Skip if fixture not available
    return;
  }

  mockFetch(t, fixtureHtml);
  await fs.mkdir(testDir, { recursive: true });

  const result = await saveJobSnapshot({
    url: 'https://bdjobs.com/jobs/details/1436685',
    outputRoot: testDir
  });

  assert.ok(!result.skipped);
  assert.ok(!result.dryRun);
  assert.ok(result.jobDir);
  assert.ok(result.mdPath);

  // Verify files were created
  const jobJsonStat = await fs.stat(path.join(result.jobDir, 'job.json'));
  assert.ok(jobJsonStat.isFile());
});
