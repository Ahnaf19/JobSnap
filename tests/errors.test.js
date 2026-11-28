import assert from 'node:assert/strict';
import test from 'node:test';
import { ExitCode, CliError } from '../cli/errors.js';

test('ExitCode has expected values', () => {
  assert.equal(ExitCode.OK, 0);
  assert.equal(ExitCode.UNKNOWN, 1);
  assert.equal(ExitCode.INVALID_ARGS, 2);
  assert.equal(ExitCode.CONFIG_INVALID, 3);
  assert.equal(ExitCode.FETCH_FAILED, 4);
  assert.equal(ExitCode.PARSE_FAILED, 5);
  assert.equal(ExitCode.WRITE_FAILED, 6);
});

test('CliError extends Error', () => {
  const err = new CliError('test message', ExitCode.INVALID_ARGS);
  assert.ok(err instanceof Error);
  assert.ok(err instanceof CliError);
});

test('CliError has message and code', () => {
  const err = new CliError('bad input', ExitCode.CONFIG_INVALID);
  assert.equal(err.message, 'bad input');
  assert.equal(err.code, ExitCode.CONFIG_INVALID);
  assert.equal(err.name, 'CliError');
});
