import assert from 'node:assert/strict';
import test from 'node:test';
import { extractLabelValuePairs, extractDetailsFromLines } from '../core/kv.js';

// --- extractLabelValuePairs ---

test('extractLabelValuePairs: simple key-value pair', () => {
  const result = extractLabelValuePairs('Company: Acme Corp');
  assert.equal(result.company, 'Acme Corp');
});

test('extractLabelValuePairs: multiple pairs on single line', () => {
  const result = extractLabelValuePairs('Vacancy: 3 Experience: 5+');
  assert.equal(result.vacancy, '3');
  assert.equal(result.experience, '5+');
});

test('extractLabelValuePairs: empty string', () => {
  assert.deepEqual(extractLabelValuePairs(''), {});
});

test('extractLabelValuePairs: no colons', () => {
  assert.deepEqual(extractLabelValuePairs('just some text without colons'), {});
});

test('extractLabelValuePairs: slashed labels', () => {
  const result = extractLabelValuePairs('Education/Training: BSc CS');
  assert.equal(result.education_training, 'BSc CS');
});

test('extractLabelValuePairs: skips empty values', () => {
  const result = extractLabelValuePairs('Name: Location:');
  // Location has empty value, should be skipped; Name value is "Location:" trimmed to empty
  assert.ok(Object.keys(result).length <= 1);
});

test('extractLabelValuePairs: key normalization', () => {
  const result = extractLabelValuePairs('Job Type: Full Time');
  assert.equal(result.job_type, 'Full Time');
});

test('extractLabelValuePairs: null input', () => {
  assert.deepEqual(extractLabelValuePairs(null), {});
});

// --- extractDetailsFromLines ---

test('extractDetailsFromLines: colon-separated lines', () => {
  const text = 'Salary: 50000\nLocation: Dhaka';
  const result = extractDetailsFromLines(text);
  assert.equal(result.salary, '50000');
  assert.equal(result.location, 'Dhaka');
});

test('extractDetailsFromLines: consecutive line pairs', () => {
  const text = 'Salary\n50000';
  const result = extractDetailsFromLines(text);
  assert.equal(result.salary, '50000');
});

test('extractDetailsFromLines: empty input', () => {
  assert.deepEqual(extractDetailsFromLines(''), {});
  assert.deepEqual(extractDetailsFromLines(null), {});
});

test('extractDetailsFromLines: skips list items', () => {
  const text = '- Item 1\n- Item 2\nSalary: 50000';
  const result = extractDetailsFromLines(text);
  assert.equal(result.salary, '50000');
  assert.ok(!result['_item_1']);
});

test('extractDetailsFromLines: skipHeadings option', () => {
  const text = 'Summary\nSalary: 50000';
  const result = extractDetailsFromLines(text, { skipHeadings: ['Summary'] });
  assert.ok(!result.summary);
  assert.equal(result.salary, '50000');
});

test('extractDetailsFromLines: ignores long labels', () => {
  const text = 'This is a very long label that should not be treated as a key because it exceeds forty characters\nSome value';
  const result = extractDetailsFromLines(text);
  assert.ok(Object.keys(result).length === 0);
});

test('extractDetailsFromLines: no-overwrite of existing keys', () => {
  const text = 'Salary\n50000\nSalary\n60000';
  const result = extractDetailsFromLines(text);
  assert.equal(result.salary, '50000');
});

test('extractDetailsFromLines: mixed colon and pair lines', () => {
  const text = 'Location: Dhaka\nType\nFull Time';
  const result = extractDetailsFromLines(text);
  assert.equal(result.location, 'Dhaka');
  assert.equal(result.type, 'Full Time');
});
