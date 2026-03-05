/**
 * search.js - Zero-dependency full-text search across saved jobs
 */

const FIELD_WEIGHTS = {
  title: 3,
  company: 2,
  skills: 2,
  summary: 1,
  requirements: 1,
  responsibilities: 1
};

/**
 * Builds a single searchable text string from a job object,
 * preserving field boundaries for weighted scoring.
 *
 * @param {Object} job - Full job object (from job.json)
 * @returns {Object} - { fieldTexts: { [field]: string } }
 */
export function buildSearchableText(job) {
  const fieldTexts = {};

  fieldTexts.title = job.title || '';
  fieldTexts.company = job.company || '';
  fieldTexts.summary = job.summary || '';

  // Skills from requirements object
  const skills = [];
  if (job.requirements) {
    if (typeof job.requirements === 'object') {
      for (const [key, value] of Object.entries(job.requirements)) {
        if (Array.isArray(value)) {
          skills.push(...value.map(String));
        } else if (typeof value === 'string') {
          skills.push(value);
        }
        // Also index the key names
        skills.push(key.replace(/_/g, ' '));
      }
    }
  }
  fieldTexts.skills = skills.join(' ');

  // Requirements as flat text
  fieldTexts.requirements = flattenObject(job.requirements);

  // Responsibilities
  const resp = [];
  if (job.responsibilities_context) {
    if (typeof job.responsibilities_context === 'object') {
      for (const value of Object.values(job.responsibilities_context)) {
        if (Array.isArray(value)) {
          resp.push(...value.map(String));
        } else if (typeof value === 'string') {
          resp.push(value);
        }
      }
    }
  }
  fieldTexts.responsibilities = resp.join(' ');

  return { fieldTexts };
}

/**
 * Tokenizes text into lowercase words.
 *
 * @param {string} text
 * @returns {string[]}
 */
export function tokenize(text) {
  return String(text || '')
    .toLowerCase()
    .split(/[^a-z0-9#+.]+/)
    .filter(t => t.length > 0);
}

/**
 * Scores how well a job matches a query.
 *
 * @param {Object} fieldTexts - { [field]: string }
 * @param {string[]} queryTokens - Lowercased query tokens
 * @returns {number} - Score (0 means no match)
 */
export function scoreMatch(fieldTexts, queryTokens) {
  let totalScore = 0;

  for (const token of queryTokens) {
    let tokenScore = 0;

    for (const [field, text] of Object.entries(fieldTexts)) {
      const lower = text.toLowerCase();
      const weight = FIELD_WEIGHTS[field] || 1;

      // Exact word boundary match
      if (lower.split(/[^a-z0-9#+.]+/).includes(token)) {
        tokenScore += weight * 2;
      }
      // Substring match
      else if (lower.includes(token)) {
        tokenScore += weight;
      }
    }

    totalScore += tokenScore;
  }

  return totalScore;
}

/**
 * Searches jobs by query string, returning ranked results.
 *
 * @param {Object[]} jobs - Array of full job objects (from job.json)
 * @param {string} query - Search query string
 * @returns {Object[]} - Matched jobs sorted by relevance, each with { job, score }
 */
export function searchJobs(jobs, query) {
  const queryTokens = tokenize(query);
  if (queryTokens.length === 0) return [];

  const results = [];

  for (const job of jobs) {
    const { fieldTexts } = buildSearchableText(job);
    const score = scoreMatch(fieldTexts, queryTokens);
    if (score > 0) {
      results.push({ job, score });
    }
  }

  results.sort((a, b) => b.score - a.score);
  return results;
}

function flattenObject(obj) {
  if (!obj || typeof obj !== 'object') return String(obj || '');
  const parts = [];
  for (const value of Object.values(obj)) {
    if (Array.isArray(value)) {
      parts.push(...value.map(String));
    } else if (typeof value === 'object') {
      parts.push(flattenObject(value));
    } else {
      parts.push(String(value));
    }
  }
  return parts.join(' ');
}
