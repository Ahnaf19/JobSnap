import assert from 'node:assert/strict';
import test from 'node:test';
import { extractTitleTag, htmlToText } from '../core/html.js';

// --- extractTitleTag ---

test('extractTitleTag: extracts standard title', () => {
  assert.equal(extractTitleTag('<title>My Page</title>'), 'My Page');
});

test('extractTitleTag: returns null when no title tag', () => {
  assert.equal(extractTitleTag('<html><body>No title</body></html>'), null);
});

test('extractTitleTag: handles null/undefined input', () => {
  assert.equal(extractTitleTag(null), null);
  assert.equal(extractTitleTag(undefined), null);
});

test('extractTitleTag: decodes HTML entities', () => {
  assert.equal(extractTitleTag('<title>A &amp; B &lt;C&gt;</title>'), 'A & B <C>');
});

test('extractTitleTag: handles attributes on title tag', () => {
  assert.equal(extractTitleTag('<title lang="en">Hello</title>'), 'Hello');
});

test('extractTitleTag: normalizes whitespace', () => {
  assert.equal(extractTitleTag('<title>  Hello   World  </title>'), 'Hello World');
});

test('extractTitleTag: case-insensitive matching', () => {
  assert.equal(extractTitleTag('<TITLE>Upper</TITLE>'), 'Upper');
});

// --- htmlToText ---

test('htmlToText: strips script tags and content', () => {
  const html = '<p>Hello</p><script>var x = 1;</script><p>World</p>';
  const text = htmlToText(html);
  assert.ok(!text.includes('var x'));
  assert.ok(text.includes('Hello'));
  assert.ok(text.includes('World'));
});

test('htmlToText: strips style tags and content', () => {
  const html = '<style>.foo{color:red;}</style><p>Visible</p>';
  const text = htmlToText(html);
  assert.ok(!text.includes('color'));
  assert.ok(text.includes('Visible'));
});

test('htmlToText: converts br to newline', () => {
  const text = htmlToText('Line1<br>Line2<br/>Line3');
  assert.ok(text.includes('Line1'));
  assert.ok(text.includes('Line2'));
  assert.ok(text.includes('Line3'));
});

test('htmlToText: converts block tags to newlines', () => {
  const text = htmlToText('<p>Para1</p><div>Div1</div>');
  assert.ok(text.includes('Para1'));
  assert.ok(text.includes('Div1'));
});

test('htmlToText: converts li tags to list markers', () => {
  const text = htmlToText('<ul><li>Item 1</li><li>Item 2</li></ul>');
  assert.ok(text.includes('- Item 1'));
  assert.ok(text.includes('- Item 2'));
});

test('htmlToText: decodes entities', () => {
  const text = htmlToText('<p>A &amp; B &lt; C &gt; D &quot;E&quot; &#39;F&#39;</p>');
  assert.ok(text.includes('A & B'));
  assert.ok(text.includes('< C >'));
  assert.ok(text.includes('"E"'));
  assert.ok(text.includes("'F'"));
});

test('htmlToText: handles null input', () => {
  assert.equal(htmlToText(null), '');
  assert.equal(htmlToText(undefined), '');
});

test('htmlToText: normalizes whitespace', () => {
  const text = htmlToText('<p>  lots   of    spaces  </p>');
  assert.ok(!text.includes('  '));
});
