/**
 * bdjobs.js - BDJobs parser wrapper
 *
 * Wraps the existing parseBdjobsHtml() function in the parser plugin interface.
 */

import { JobParser } from './base.js';
import { parseBdjobsHtml } from '../parseBdjobsHtml.js';

export class BdjobsParser extends JobParser {
  get source() {
    return 'bdjobs';
  }

  get urlPattern() {
    return /\/jobs\/details\/(\d+)/;
  }

  extractId(url) {
    try {
      const match = new URL(url).pathname.match(/\/jobs\/details\/(\d+)/);
      return match?.[1] ?? null;
    } catch {
      return null;
    }
  }

  parse({ html, url, savedAt, jobId }) {
    return parseBdjobsHtml({ html, url, savedAt, jobId });
  }
}
