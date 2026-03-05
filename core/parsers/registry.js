/**
 * registry.js - Parser registry for multi-platform support
 */

import { BdjobsParser } from './bdjobs.js';
import { LinkedInParser } from './linkedin.js';

export class ParserRegistry {
  constructor() {
    this.parsers = [];
  }

  /**
   * Register a parser instance.
   * @param {import('./base.js').JobParser} parser
   */
  register(parser) {
    this.parsers.push(parser);
  }

  /**
   * Find a parser that can handle the given URL.
   * @param {string} url
   * @returns {import('./base.js').JobParser|null}
   */
  findParser(url) {
    return this.parsers.find(p => p.canParse(url)) || null;
  }

  /**
   * Get all registered parser source names.
   * @returns {string[]}
   */
  getSources() {
    return this.parsers.map(p => p.source);
  }
}

/**
 * Creates a registry with all built-in parsers.
 * @returns {ParserRegistry}
 */
export function createDefaultRegistry() {
  const registry = new ParserRegistry();
  registry.register(new BdjobsParser());
  registry.register(new LinkedInParser());
  return registry;
}
