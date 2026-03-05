/**
 * linkedin.js - LinkedIn job page parser
 *
 * Parses LinkedIn job posting pages. Handles both authenticated
 * and public /jobs/view/ URLs.
 */

import { JobParser } from './base.js';
import { normalizeWhitespace } from '../strings.js';

export class LinkedInParser extends JobParser {
  get source() {
    return 'linkedin';
  }

  get urlPattern() {
    return /\/jobs\/view\/(\d+)/;
  }

  extractId(url) {
    try {
      const urlObj = new URL(url);
      const match = urlObj.pathname.match(/\/jobs\/view\/(\d+)/);
      if (match) return match[1];
      // Also check query param ?currentJobId=
      return urlObj.searchParams.get('currentJobId') || null;
    } catch {
      return null;
    }
  }

  canParse(url) {
    try {
      const host = new URL(url).hostname;
      return host.includes('linkedin.com') && /\/jobs\//.test(url);
    } catch {
      return false;
    }
  }

  parse({ html, url, savedAt = new Date().toISOString(), jobId = null }) {
    const id = jobId || this.extractId(url);
    if (!id) return null;

    const title = extractMeta(html, 'og:title') || extractBetween(html, '<h1', '</h1>') || null;
    const company = extractMeta(html, 'og:description')?.split(' hiring ')?.[0]
      || extractClass(html, 'company-name')
      || extractClass(html, 'topcard__org-name')
      || null;

    const description = extractClass(html, 'description__text')
      || extractClass(html, 'show-more-less-html__markup')
      || '';

    const location = extractClass(html, 'topcard__flavor--bullet')
      || extractMeta(html, 'og:locale')
      || null;

    // Extract skills from description heuristics
    const skills = extractSkillsFromText(description);

    return {
      job_id: id,
      url: url,
      saved_at: savedAt,
      source: 'linkedin',
      parser_version: '1.0.0',
      title: title ? normalizeWhitespace(title) : 'Unknown Title',
      company: company ? normalizeWhitespace(company) : 'Unknown Company',
      summary: normalizeWhitespace(description.slice(0, 500)) || 'No summary available',
      application_deadline: null,
      published: null,
      location: location ? normalizeWhitespace(location) : null,
      requirements: {
        skills: skills.length > 0 ? skills : ['See description'],
        description: normalizeWhitespace(description) || 'See original posting'
      },
      responsibilities_context: {
        description: normalizeWhitespace(description) || 'See original posting'
      },
      company_information: company ? `${normalizeWhitespace(company)} (via LinkedIn)` : 'See LinkedIn profile',
      skills_expertise: skills,
      compensation_benefits: null,
      read_before_apply: null,
      raw_text: normalizeWhitespace(description)
    };
  }
}

function extractMeta(html, property) {
  const regex = new RegExp(`<meta[^>]*property=["']${property}["'][^>]*content=["']([^"']+)["']`, 'i');
  const altRegex = new RegExp(`<meta[^>]*content=["']([^"']+)["'][^>]*property=["']${property}["']`, 'i');
  const match = html.match(regex) || html.match(altRegex);
  return match?.[1] || null;
}

function extractBetween(html, startTag, endTag) {
  const startIdx = html.indexOf(startTag);
  if (startIdx === -1) return null;
  const contentStart = html.indexOf('>', startIdx) + 1;
  const endIdx = html.indexOf(endTag, contentStart);
  if (endIdx === -1) return null;
  return html.slice(contentStart, endIdx).replace(/<[^>]+>/g, '').trim();
}

function extractClass(html, className) {
  const regex = new RegExp(`class=["'][^"']*${className}[^"']*["'][^>]*>([\\s\\S]*?)</`, 'i');
  const match = html.match(regex);
  return match?.[1]?.replace(/<[^>]+>/g, '').trim() || null;
}

function extractSkillsFromText(text) {
  const commonSkills = [
    'javascript', 'typescript', 'python', 'java', 'c\\+\\+', 'c#', 'go', 'rust', 'ruby',
    'react', 'angular', 'vue', 'node\\.js', 'express', 'django', 'flask', 'spring',
    'sql', 'nosql', 'mongodb', 'postgresql', 'mysql', 'redis',
    'aws', 'azure', 'gcp', 'docker', 'kubernetes', 'terraform',
    'git', 'ci/cd', 'agile', 'scrum', 'rest', 'graphql', 'microservices'
  ];

  const found = [];
  const lower = text.toLowerCase();
  for (const skill of commonSkills) {
    if (new RegExp(`\\b${skill}\\b`, 'i').test(lower)) {
      found.push(skill.replace(/\\/g, ''));
    }
  }
  return [...new Set(found)];
}
