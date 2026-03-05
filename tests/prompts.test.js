import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildSummarizePrompt,
  buildGapAnalysisPrompt,
  buildInterviewPrepPrompt
} from '../core/llm/prompts.js';

const sampleJob = {
  job_id: '123',
  title: 'Senior Python Developer',
  company: 'TechCorp',
  summary: 'Build scalable backend services',
  application_deadline: '2025-02-01',
  requirements: {
    skills: ['Python', 'Django', 'PostgreSQL'],
    experience: '5+ years'
  },
  responsibilities_context: {
    duties: ['Design APIs', 'Write tests', 'Code reviews']
  },
  company_information: 'TechCorp is a leading tech company'
};

test('buildSummarizePrompt includes all job fields', () => {
  const prompt = buildSummarizePrompt(sampleJob);

  assert.ok(prompt.includes('Senior Python Developer'));
  assert.ok(prompt.includes('TechCorp'));
  assert.ok(prompt.includes('2025-02-01'));
  assert.ok(prompt.includes('Python'));
  assert.ok(prompt.includes('Django'));
  assert.ok(prompt.includes('Design APIs'));
  assert.ok(prompt.includes('TechCorp is a leading'));
});

test('buildSummarizePrompt handles missing optional fields', () => {
  const minJob = {
    title: 'Dev',
    company: 'Corp',
    requirements: {},
    responsibilities_context: {}
  };

  const prompt = buildSummarizePrompt(minJob);
  assert.ok(prompt.includes('Dev'));
  assert.ok(prompt.includes('Corp'));
  assert.ok(typeof prompt === 'string');
  assert.ok(prompt.length > 50);
});

test('buildGapAnalysisPrompt includes job and resume', () => {
  const resume = '# John Doe\n- Python: 3 years\n- Django expert\n- No PostgreSQL experience';
  const prompt = buildGapAnalysisPrompt(sampleJob, resume);

  assert.ok(prompt.includes('Senior Python Developer'));
  assert.ok(prompt.includes('Python'));
  assert.ok(prompt.includes('John Doe'));
  assert.ok(prompt.includes('No PostgreSQL experience'));
  assert.ok(prompt.includes('Skill Gaps'));
  assert.ok(prompt.includes('Match Score'));
});

test('buildInterviewPrepPrompt includes job details', () => {
  const prompt = buildInterviewPrepPrompt(sampleJob);

  assert.ok(prompt.includes('Senior Python Developer'));
  assert.ok(prompt.includes('TechCorp'));
  assert.ok(prompt.includes('Python'));
  assert.ok(prompt.includes('Technical Questions'));
  assert.ok(prompt.includes('Behavioral Questions'));
  assert.ok(prompt.includes('Questions to Ask'));
});

test('buildInterviewPrepPrompt requests proper structure', () => {
  const prompt = buildInterviewPrepPrompt(sampleJob);

  assert.ok(prompt.includes('Key Topics to Study'));
  assert.ok(prompt.includes('Technical Questions'));
  assert.ok(prompt.includes('Behavioral Questions'));
  assert.ok(prompt.includes('Questions to Ask'));
  assert.ok(prompt.includes('Company Research'));
});
