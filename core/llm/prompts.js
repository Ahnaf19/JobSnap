/**
 * prompts.js - LLM prompt templates for job analysis
 */

/**
 * Builds a prompt to summarize a job posting.
 *
 * @param {Object} job - Full job object
 * @returns {string}
 */
export function buildSummarizePrompt(job) {
  return `You are a career advisor. Summarize this job posting concisely.

**Title:** ${job.title}
**Company:** ${job.company}
${job.application_deadline ? `**Deadline:** ${job.application_deadline}` : ''}

**Summary:** ${job.summary || 'N/A'}

**Requirements:**
${formatObject(job.requirements)}

**Responsibilities:**
${formatObject(job.responsibilities_context)}

**Company Info:** ${job.company_information || 'N/A'}

Provide:
1. A 2-3 sentence overview of the role
2. Top 5 key skills required
3. Any notable benefits or perks
4. Potential red flags or things to note

Format as Markdown.`;
}

/**
 * Builds a prompt for gap analysis between job requirements and resume.
 *
 * @param {Object} job - Full job object
 * @param {string} resume - Resume content (Markdown)
 * @returns {string}
 */
export function buildGapAnalysisPrompt(job, resume) {
  return `You are a career advisor. Compare this job posting against the candidate's resume and identify gaps.

## Job Posting
**Title:** ${job.title}
**Company:** ${job.company}

**Requirements:**
${formatObject(job.requirements)}

**Responsibilities:**
${formatObject(job.responsibilities_context)}

## Resume
${resume}

## Analysis Required
Provide:
1. **Matching Skills** - Skills the candidate already has that match the job
2. **Skill Gaps** - Required skills the candidate appears to lack
3. **Experience Gaps** - Experience requirements that may not be met
4. **Recommendations** - Specific steps to bridge the gaps
5. **Match Score** - Estimated match percentage (0-100%)

Format as Markdown.`;
}

/**
 * Builds a prompt for interview preparation.
 *
 * @param {Object} job - Full job object
 * @returns {string}
 */
export function buildInterviewPrepPrompt(job) {
  return `You are an interview coach. Based on this job posting, prepare interview materials.

**Title:** ${job.title}
**Company:** ${job.company}

**Requirements:**
${formatObject(job.requirements)}

**Responsibilities:**
${formatObject(job.responsibilities_context)}

**Company Info:** ${job.company_information || 'N/A'}

Provide:
1. **Key Topics to Study** - 5-7 technical/domain areas to review
2. **Technical Questions** - 8-10 likely technical interview questions with brief answer hints
3. **Behavioral Questions** - 5-7 behavioral questions (STAR format tips)
4. **Questions to Ask** - 5 smart questions the candidate should ask the interviewer
5. **Company Research Points** - Key things to know about the company

Format as Markdown.`;
}

function formatObject(obj) {
  if (!obj || typeof obj !== 'object') return String(obj || 'N/A');

  const parts = [];
  for (const [key, value] of Object.entries(obj)) {
    const label = key.replace(/_/g, ' ');
    if (Array.isArray(value)) {
      parts.push(`- **${label}:** ${value.join(', ')}`);
    } else if (typeof value === 'object') {
      parts.push(`- **${label}:** ${JSON.stringify(value)}`);
    } else {
      parts.push(`- **${label}:** ${value}`);
    }
  }
  return parts.join('\n') || 'N/A';
}
