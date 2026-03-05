import assert from 'node:assert/strict';
import test from 'node:test';
import { ParserRegistry, createDefaultRegistry } from '../core/parsers/registry.js';
import { BdjobsParser } from '../core/parsers/bdjobs.js';
import { LinkedInParser } from '../core/parsers/linkedin.js';
import { JobParser } from '../core/parsers/base.js';
import { extractJobId } from '../core/extractJobId.js';
import { normalizeBangla, containsBangla } from '../core/strings.js';

// ============= Registry tests =============

test('createDefaultRegistry includes bdjobs and linkedin', () => {
  const registry = createDefaultRegistry();
  const sources = registry.getSources();
  assert.ok(sources.includes('bdjobs'));
  assert.ok(sources.includes('linkedin'));
});

test('registry finds bdjobs parser for bdjobs URL', () => {
  const registry = createDefaultRegistry();
  const parser = registry.findParser('https://bdjobs.com/jobs/details/1436685');
  assert.ok(parser);
  assert.equal(parser.source, 'bdjobs');
});

test('registry finds linkedin parser for linkedin URL', () => {
  const registry = createDefaultRegistry();
  const parser = registry.findParser('https://www.linkedin.com/jobs/view/1234567890');
  assert.ok(parser);
  assert.equal(parser.source, 'linkedin');
});

test('registry returns null for unsupported URL', () => {
  const registry = createDefaultRegistry();
  const parser = registry.findParser('https://indeed.com/job/123');
  assert.equal(parser, null);
});

test('custom parser can be registered', () => {
  const registry = new ParserRegistry();
  class TestParser extends JobParser {
    get source() { return 'test'; }
    get urlPattern() { return /\/test\/(\d+)/; }
  }
  registry.register(new TestParser());
  assert.deepEqual(registry.getSources(), ['test']);
});

// ============= BDJobs parser tests =============

test('BdjobsParser.canParse matches bdjobs URLs', () => {
  const parser = new BdjobsParser();
  assert.ok(parser.canParse('https://bdjobs.com/jobs/details/1436685'));
  assert.ok(!parser.canParse('https://linkedin.com/jobs/view/123'));
});

test('BdjobsParser.extractId extracts job ID from URL', () => {
  const parser = new BdjobsParser();
  assert.equal(parser.extractId('https://bdjobs.com/jobs/details/1436685'), '1436685');
  assert.equal(parser.extractId('https://other.com/page'), null);
});

// ============= LinkedIn parser tests =============

test('LinkedInParser.canParse matches linkedin URLs', () => {
  const parser = new LinkedInParser();
  assert.ok(parser.canParse('https://www.linkedin.com/jobs/view/1234567890'));
  assert.ok(parser.canParse('https://linkedin.com/jobs/view/1234567890'));
  assert.ok(!parser.canParse('https://bdjobs.com/jobs/details/123'));
});

test('LinkedInParser.extractId extracts job ID', () => {
  const parser = new LinkedInParser();
  assert.equal(parser.extractId('https://www.linkedin.com/jobs/view/1234567890'), '1234567890');
  assert.equal(parser.extractId('https://www.linkedin.com/jobs/search/?currentJobId=9876'), '9876');
});

test('LinkedInParser.parse produces valid job schema', () => {
  const parser = new LinkedInParser();
  const html = `
    <html>
      <head>
        <meta property="og:title" content="Senior Developer at TechCorp">
        <meta property="og:description" content="TechCorp hiring Senior Developer in Dhaka">
      </head>
      <body>
        <div class="description__text">
          We need someone with Python, Django, and PostgreSQL experience.
          Must have strong communication skills and 3+ years experience.
        </div>
      </body>
    </html>
  `;

  const job = parser.parse({
    html,
    url: 'https://www.linkedin.com/jobs/view/123456',
    savedAt: '2024-12-25T10:00:00Z'
  });

  assert.ok(job);
  assert.equal(job.job_id, '123456');
  assert.equal(job.source, 'linkedin');
  assert.ok(job.title);
  assert.ok(job.company);
  assert.ok(job.requirements);
  assert.ok(Array.isArray(job.requirements.skills));
  assert.ok(job.requirements.skills.includes('python'));
});

// ============= extractJobId (multi-platform) =============

test('extractJobId handles bdjobs URLs', () => {
  assert.equal(extractJobId('https://bdjobs.com/jobs/details/1436685'), '1436685');
});

test('extractJobId handles linkedin URLs', () => {
  assert.equal(extractJobId('https://linkedin.com/jobs/view/1234567890'), '1234567890');
});

test('extractJobId handles linkedin currentJobId query param', () => {
  assert.equal(extractJobId('https://linkedin.com/jobs/search/?currentJobId=9876'), '9876');
});

test('extractJobId returns null for unknown URLs', () => {
  assert.equal(extractJobId('https://example.com/page'), null);
});

// ============= Bangla support =============

test('normalizeBangla normalizes Bangla text', () => {
  const input = '\u200B\u09B8\u09CD\u09AC\u09BE\u09A7\u09C0\u09A8\u09A4\u09BE\u0964';
  const result = normalizeBangla(input);
  assert.ok(!result.includes('\u200B'));
  assert.ok(!result.includes('\u0964'));
  assert.ok(result.includes('.'));
});

test('normalizeBangla handles empty/null input', () => {
  assert.equal(normalizeBangla(''), '');
  assert.equal(normalizeBangla(null), '');
});

test('containsBangla detects Bangla text', () => {
  assert.ok(containsBangla('\u09AC\u09BE\u0982\u09B2\u09BE'));
  assert.ok(!containsBangla('Hello World'));
  assert.ok(!containsBangla(''));
});

test('containsBangla handles mixed text', () => {
  assert.ok(containsBangla('Hello \u09AC\u09BE\u0982\u09B2\u09BE World'));
});
