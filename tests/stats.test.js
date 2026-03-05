import assert from 'node:assert/strict';
import test from 'node:test';
import {
  extractAllSkills,
  analyzeSkillFrequency,
  analyzeCompanyFrequency,
  analyzeTimeline,
  analyzeDeadlines,
  analyzeTagFrequency
} from '../core/stats.js';

test('extractAllSkills extracts from requirements object', () => {
  const job = {
    requirements: {
      skills: ['Python', 'Django', 'PostgreSQL'],
      experience: '3+ years',
      education: ['BSc in CS']
    }
  };

  const skills = extractAllSkills(job);
  assert.ok(skills.includes('Python'));
  assert.ok(skills.includes('Django'));
  assert.ok(skills.includes('3+ years'));
  assert.ok(skills.includes('BSc in CS'));
});

test('extractAllSkills handles missing/empty requirements', () => {
  assert.deepEqual(extractAllSkills({}), []);
  assert.deepEqual(extractAllSkills({ requirements: null }), []);
  assert.deepEqual(extractAllSkills(null), []);
});

test('analyzeSkillFrequency counts unique skills per job', () => {
  const jobs = [
    { requirements: { skills: ['Python', 'Django'] } },
    { requirements: { skills: ['Python', 'React'] } },
    { requirements: { skills: ['Java', 'Spring'] } }
  ];

  const freq = analyzeSkillFrequency(jobs);
  const pythonEntry = freq.find(([s]) => s === 'python');
  assert.equal(pythonEntry[1], 2);

  // Most frequent should be first
  assert.equal(freq[0][0], 'python');
});

test('analyzeSkillFrequency deduplicates within same job', () => {
  const jobs = [
    { requirements: { a: ['Python', 'PYTHON'], b: ['python'] } }
  ];

  const freq = analyzeSkillFrequency(jobs);
  const pythonEntry = freq.find(([s]) => s === 'python');
  assert.equal(pythonEntry[1], 1);
});

test('analyzeCompanyFrequency counts companies', () => {
  const entries = [
    { company: 'TechCorp' },
    { company: 'TechCorp' },
    { company: 'DesignCo' }
  ];

  const freq = analyzeCompanyFrequency(entries);
  assert.equal(freq[0][0], 'TechCorp');
  assert.equal(freq[0][1], 2);
  assert.equal(freq[1][0], 'DesignCo');
  assert.equal(freq[1][1], 1);
});

test('analyzeTimeline groups by month chronologically', () => {
  const entries = [
    { saved_at: '2024-12-25T10:00:00Z' },
    { saved_at: '2024-12-20T10:00:00Z' },
    { saved_at: '2025-01-05T10:00:00Z' },
    { saved_at: '2025-01-10T10:00:00Z' }
  ];

  const timeline = analyzeTimeline(entries);
  assert.equal(timeline.length, 2);
  assert.equal(timeline[0][0], '2024-12');
  assert.equal(timeline[0][1], 2);
  assert.equal(timeline[1][0], '2025-01');
  assert.equal(timeline[1][1], 2);
});

test('analyzeDeadlines categorizes correctly', () => {
  const now = new Date();
  const daysFromNow = (d) => new Date(now.getTime() + d * 86400000).toISOString().split('T')[0];

  const entries = [
    { application_deadline: daysFromNow(3) },   // This week
    { application_deadline: daysFromNow(10) },  // Next week
    { application_deadline: daysFromNow(20) },  // This month
    { application_deadline: daysFromNow(60) },  // Later
    { application_deadline: daysFromNow(-5) },  // Expired
    { application_deadline: null }               // No deadline
  ];

  const result = analyzeDeadlines(entries);
  assert.equal(result.expired, 1);
  assert.equal(result.noDeadline, 1);
  assert.equal(result.upcoming.length, 4);

  const totalUpcoming = result.upcoming.reduce((s, [, c]) => s + c, 0);
  assert.equal(totalUpcoming, 4);
});

test('analyzeTagFrequency counts tags', () => {
  const entries = [
    { tags: ['backend', 'remote'] },
    { tags: ['backend', 'urgent'] },
    { tags: ['frontend'] },
    { tags: [] }
  ];

  const freq = analyzeTagFrequency(entries);
  assert.equal(freq[0][0], 'backend');
  assert.equal(freq[0][1], 2);
});

test('analyzeTagFrequency handles missing tags gracefully', () => {
  const entries = [
    { tags: undefined },
    { tags: null },
    {}
  ];

  const freq = analyzeTagFrequency(entries);
  assert.equal(freq.length, 0);
});

test('empty collections return empty results', () => {
  assert.deepEqual(analyzeSkillFrequency([]), []);
  assert.deepEqual(analyzeCompanyFrequency([]), []);
  assert.deepEqual(analyzeTimeline([]), []);
  assert.deepEqual(analyzeTagFrequency([]), []);

  const deadlines = analyzeDeadlines([]);
  assert.equal(deadlines.expired, 0);
  assert.equal(deadlines.noDeadline, 0);
  assert.deepEqual(deadlines.upcoming, []);
});
