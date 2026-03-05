import assert from 'node:assert/strict';
import test from 'node:test';
import { buildSearchableText, tokenize, scoreMatch, searchJobs } from '../core/search.js';

test('tokenize splits and lowercases text', () => {
  const tokens = tokenize('Python Backend Developer');
  assert.deepEqual(tokens, ['python', 'backend', 'developer']);
});

test('tokenize handles empty/null input', () => {
  assert.deepEqual(tokenize(''), []);
  assert.deepEqual(tokenize(null), []);
  assert.deepEqual(tokenize(undefined), []);
});

test('tokenize preserves special characters in tech terms', () => {
  const tokens = tokenize('C# .NET Node.js C++');
  assert.ok(tokens.includes('c#'));
  assert.ok(tokens.includes('.net'));
  assert.ok(tokens.includes('node.js'));
});

test('buildSearchableText extracts fields from job', () => {
  const job = {
    title: 'Senior Python Developer',
    company: 'TechCorp',
    summary: 'Build amazing things',
    requirements: {
      skills: ['Python', 'Django', 'PostgreSQL'],
      experience: '3+ years'
    },
    responsibilities_context: {
      duties: ['Write clean code', 'Review PRs']
    }
  };

  const { fieldTexts } = buildSearchableText(job);
  assert.equal(fieldTexts.title, 'Senior Python Developer');
  assert.equal(fieldTexts.company, 'TechCorp');
  assert.ok(fieldTexts.skills.includes('Python'));
  assert.ok(fieldTexts.skills.includes('Django'));
  assert.ok(fieldTexts.responsibilities.includes('Write clean code'));
});

test('scoreMatch gives higher score to title matches', () => {
  const fieldTexts = {
    title: 'Python Developer',
    company: 'Some Corp',
    summary: 'A job posting',
    skills: '',
    requirements: '',
    responsibilities: ''
  };

  const titleScore = scoreMatch(fieldTexts, ['python']);

  const otherFieldTexts = {
    title: 'Some Role',
    company: 'Some Corp',
    summary: 'Uses python sometimes',
    skills: '',
    requirements: '',
    responsibilities: ''
  };

  const summaryScore = scoreMatch(otherFieldTexts, ['python']);

  assert.ok(titleScore > summaryScore, 'Title match should score higher than summary match');
});

test('scoreMatch returns 0 for no match', () => {
  const fieldTexts = {
    title: 'Python Developer',
    company: 'TechCorp',
    summary: 'Build things',
    skills: 'Python Django',
    requirements: '',
    responsibilities: ''
  };

  assert.equal(scoreMatch(fieldTexts, ['golang']), 0);
});

test('searchJobs finds matching jobs', () => {
  const jobs = [
    {
      job_id: '1',
      title: 'Python Developer',
      company: 'PyCorp',
      summary: 'Build Python apps',
      requirements: { skills: ['Python', 'Flask'] },
      responsibilities_context: {}
    },
    {
      job_id: '2',
      title: 'Java Developer',
      company: 'JavaCorp',
      summary: 'Build Java apps',
      requirements: { skills: ['Java', 'Spring'] },
      responsibilities_context: {}
    },
    {
      job_id: '3',
      title: 'Full Stack Developer',
      company: 'FullCorp',
      summary: 'Build web apps with Python and React',
      requirements: { skills: ['Python', 'React'] },
      responsibilities_context: {}
    }
  ];

  const results = searchJobs(jobs, 'python');
  assert.ok(results.length >= 2, 'Should find at least 2 Python-related jobs');

  // Python Developer should rank first (title match + skills match)
  assert.equal(results[0].job.job_id, '1');
});

test('searchJobs is case insensitive', () => {
  const jobs = [
    {
      job_id: '1',
      title: 'PYTHON DEVELOPER',
      company: 'Corp',
      summary: '',
      requirements: {},
      responsibilities_context: {}
    }
  ];

  const results = searchJobs(jobs, 'python');
  assert.equal(results.length, 1);
});

test('searchJobs handles multi-word queries', () => {
  const jobs = [
    {
      job_id: '1',
      title: 'Python Backend Developer',
      company: 'Corp',
      summary: '',
      requirements: { skills: ['Python', 'Django'] },
      responsibilities_context: {}
    },
    {
      job_id: '2',
      title: 'Python Frontend Developer',
      company: 'Corp',
      summary: '',
      requirements: { skills: ['Python', 'React'] },
      responsibilities_context: {}
    }
  ];

  const results = searchJobs(jobs, 'python backend');
  assert.equal(results[0].job.job_id, '1', 'Backend job should rank first for "python backend"');
});

test('searchJobs returns empty for empty query', () => {
  const jobs = [
    { job_id: '1', title: 'Test', company: 'Corp', summary: '', requirements: {}, responsibilities_context: {} }
  ];

  assert.deepEqual(searchJobs(jobs, ''), []);
  assert.deepEqual(searchJobs(jobs, '   '), []);
});

test('searchJobs returns empty when no jobs match', () => {
  const jobs = [
    { job_id: '1', title: 'Python Dev', company: 'Corp', summary: '', requirements: {}, responsibilities_context: {} }
  ];

  const results = searchJobs(jobs, 'golang');
  assert.equal(results.length, 0);
});

test('searchJobs matches skills field', () => {
  const jobs = [
    {
      job_id: '1',
      title: 'Software Engineer',
      company: 'Corp',
      summary: 'General role',
      requirements: { skills: ['Docker', 'Kubernetes', 'AWS'] },
      responsibilities_context: {}
    }
  ];

  const results = searchJobs(jobs, 'kubernetes');
  assert.equal(results.length, 1);
  assert.equal(results[0].job.job_id, '1');
});

test('searchJobs relevance ordering', () => {
  const jobs = [
    {
      job_id: 'title-match',
      title: 'React Developer',
      company: 'Corp A',
      summary: 'Build UIs',
      requirements: {},
      responsibilities_context: {}
    },
    {
      job_id: 'skill-match',
      title: 'Frontend Developer',
      company: 'Corp B',
      summary: 'Build things',
      requirements: { skills: ['React', 'TypeScript'] },
      responsibilities_context: {}
    },
    {
      job_id: 'summary-match',
      title: 'Web Developer',
      company: 'Corp C',
      summary: 'Uses React for projects',
      requirements: {},
      responsibilities_context: {}
    }
  ];

  const results = searchJobs(jobs, 'react');

  // Title match (weight 3) should be first
  assert.equal(results[0].job.job_id, 'title-match');
});
