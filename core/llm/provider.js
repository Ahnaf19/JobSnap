/**
 * provider.js - Base LLM provider abstraction
 */

export class LLMProvider {
  constructor(config = {}) {
    this.config = config;
  }

  get name() {
    return 'base';
  }

  /**
   * Check if this provider is available (e.g., server running, API key set).
   * @returns {Promise<boolean>}
   */
  async isAvailable() {
    return false;
  }

  /**
   * Send a prompt and get a completion.
   * @param {string} prompt - The prompt text
   * @param {Object} options - Provider-specific options
   * @returns {Promise<string>} - The completion text
   */
  async complete(prompt, _options = {}) {
    throw new Error(`${this.name}: complete() not implemented. Prompt length: ${prompt.length}`);
  }
}
