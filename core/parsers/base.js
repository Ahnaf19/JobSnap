/**
 * base.js - Abstract job parser base class
 *
 * All parsers must produce the same job.json schema.
 */

export class JobParser {
  /**
   * @returns {string} - Source identifier (e.g., 'bdjobs', 'linkedin')
   */
  get source() {
    throw new Error('Subclass must implement source getter');
  }

  /**
   * @returns {RegExp} - URL pattern this parser handles
   */
  get urlPattern() {
    throw new Error('Subclass must implement urlPattern getter');
  }

  /**
   * Check if this parser can handle a given URL.
   *
   * @param {string} url
   * @returns {boolean}
   */
  canParse(url) {
    try {
      return this.urlPattern.test(url);
    } catch {
      return false;
    }
  }

  /**
   * Extract a job ID from a URL.
   *
   * @param {string} url
   * @returns {string|null}
   */
  extractId(url) {
    try {
      const match = new URL(url).pathname.match(this.urlPattern);
      return match?.[1] ?? null;
    } catch {
      return null;
    }
  }

  /**
   * Parse HTML into a job object.
   * Must return an object conforming to the job.json schema.
   *
   * @param {Object} params
   * @param {string} params.html - Raw HTML content
   * @param {string} params.url - Source URL
   * @param {string} [params.savedAt] - ISO timestamp
   * @param {string} [params.jobId] - Pre-extracted job ID
   * @returns {Object|null} - Parsed job object or null
   */
  parse({ html, url, savedAt, jobId }) {
    throw new Error(`${this.source}: parse() not implemented. html=${html?.length}, url=${url}, savedAt=${savedAt}, jobId=${jobId}`);
  }
}
