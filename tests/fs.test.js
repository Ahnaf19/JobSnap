import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { ensureDir, writeText, writeJson } from '../cli/fs.js';

const testDir = path.join(process.cwd(), 'test-fs-tmp');

async function cleanup() {
  await fs.rm(testDir, { recursive: true, force: true }).catch(() => {});
}

test('ensureDir creates nested directories', async (t) => {
  t.after(cleanup);
  const nested = path.join(testDir, 'a', 'b', 'c');
  await ensureDir(nested);
  const stat = await fs.stat(nested);
  assert.ok(stat.isDirectory());
});

test('ensureDir is idempotent', async (t) => {
  t.after(cleanup);
  const dir = path.join(testDir, 'idem');
  await ensureDir(dir);
  await ensureDir(dir); // second call should not throw
  const stat = await fs.stat(dir);
  assert.ok(stat.isDirectory());
});

test('writeText writes UTF-8 content', async (t) => {
  t.after(cleanup);
  await ensureDir(testDir);
  const filePath = path.join(testDir, 'hello.txt');
  await writeText(filePath, 'Hello World');
  const content = await fs.readFile(filePath, 'utf8');
  assert.equal(content, 'Hello World');
});

test('writeJson writes pretty-printed JSON', async (t) => {
  t.after(cleanup);
  await ensureDir(testDir);
  const filePath = path.join(testDir, 'data.json');
  await writeJson(filePath, { name: 'test', count: 42 });
  const content = await fs.readFile(filePath, 'utf8');
  const parsed = JSON.parse(content);
  assert.equal(parsed.name, 'test');
  assert.equal(parsed.count, 42);
  assert.ok(content.includes('\n'), 'Should be pretty-printed');
  assert.ok(content.endsWith('\n'), 'Should end with newline');
});
