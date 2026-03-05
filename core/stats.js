/**
 * stats.js - Pure analytics functions for job data
 */

/**
 * Extracts all skills from a job object.
 *
 * @param {Object} job - Full job object
 * @returns {string[]} - Flat array of skill strings
 */
export function extractAllSkills(job) {
  const skills = [];
  if (!job?.requirements || typeof job.requirements !== 'object') return skills;

  for (const value of Object.values(job.requirements)) {
    if (Array.isArray(value)) {
      skills.push(...value.map(s => String(s).trim()).filter(Boolean));
    } else if (typeof value === 'string' && value.trim()) {
      skills.push(value.trim());
    }
  }

  return skills;
}

/**
 * Analyzes skill frequency across all jobs.
 *
 * @param {Object[]} jobs - Array of full job objects
 * @returns {Array<[string, number]>} - Sorted [skill, count] pairs (most frequent first)
 */
export function analyzeSkillFrequency(jobs) {
  const counts = new Map();

  for (const job of jobs) {
    const skills = extractAllSkills(job);
    const seen = new Set();
    for (const skill of skills) {
      const normalized = skill.toLowerCase();
      if (!seen.has(normalized)) {
        seen.add(normalized);
        counts.set(normalized, (counts.get(normalized) || 0) + 1);
      }
    }
  }

  return [...counts.entries()].sort((a, b) => b[1] - a[1]);
}

/**
 * Analyzes company frequency from index entries.
 *
 * @param {Object[]} entries - Array of index entries
 * @returns {Array<[string, number]>} - Sorted [company, count] pairs
 */
export function analyzeCompanyFrequency(entries) {
  const counts = new Map();

  for (const entry of entries) {
    const company = entry.company || 'Unknown';
    counts.set(company, (counts.get(company) || 0) + 1);
  }

  return [...counts.entries()].sort((a, b) => b[1] - a[1]);
}

/**
 * Groups entries by saved month for timeline analysis.
 *
 * @param {Object[]} entries - Array of index entries
 * @returns {Array<[string, number]>} - Sorted [YYYY-MM, count] pairs (chronological)
 */
export function analyzeTimeline(entries) {
  const counts = new Map();

  for (const entry of entries) {
    if (!entry.saved_at) continue;
    const month = entry.saved_at.slice(0, 7); // YYYY-MM
    counts.set(month, (counts.get(month) || 0) + 1);
  }

  return [...counts.entries()].sort((a, b) => a[0].localeCompare(b[0]));
}

/**
 * Analyzes upcoming deadlines grouped by week.
 *
 * @param {Object[]} entries - Array of index entries
 * @returns {{ upcoming: Array<[string, number]>, expired: number, noDeadline: number }}
 */
export function analyzeDeadlines(entries) {
  const now = new Date();
  let expired = 0;
  let noDeadline = 0;
  const weekBuckets = new Map();

  for (const entry of entries) {
    if (!entry.application_deadline) {
      noDeadline++;
      continue;
    }

    const deadline = new Date(entry.application_deadline);
    if (deadline < now) {
      expired++;
      continue;
    }

    const daysLeft = Math.ceil((deadline - now) / (1000 * 60 * 60 * 24));
    let bucket;
    if (daysLeft <= 7) bucket = 'This week';
    else if (daysLeft <= 14) bucket = 'Next week';
    else if (daysLeft <= 30) bucket = 'This month';
    else bucket = 'Later';

    weekBuckets.set(bucket, (weekBuckets.get(bucket) || 0) + 1);
  }

  const order = ['This week', 'Next week', 'This month', 'Later'];
  const upcoming = order
    .filter(b => weekBuckets.has(b))
    .map(b => [b, weekBuckets.get(b)]);

  return { upcoming, expired, noDeadline };
}

/**
 * Analyzes tag frequency from index entries.
 *
 * @param {Object[]} entries - Array of index entries
 * @returns {Array<[string, number]>} - Sorted [tag, count] pairs
 */
export function analyzeTagFrequency(entries) {
  const counts = new Map();

  for (const entry of entries) {
    if (!entry.tags || !Array.isArray(entry.tags)) continue;
    for (const tag of entry.tags) {
      const normalized = tag.toLowerCase();
      counts.set(normalized, (counts.get(normalized) || 0) + 1);
    }
  }

  return [...counts.entries()].sort((a, b) => b[1] - a[1]);
}
