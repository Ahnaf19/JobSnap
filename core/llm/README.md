# core/llm/

LLM provider abstraction for AI-powered job analysis. CLI-only feature (excluded from extension sync).

## Architecture

```
createProvider(config) ──> OllamaProvider      (localhost:11434)
                       ──> OpenAICompatibleProvider  (OpenAI / Groq / LM Studio)
```

## Modules

| File | Purpose |
|---|---|
| `provider.js` | Base `LLMProvider` class with `complete()` and `isAvailable()` |
| `ollama.js` | Ollama local inference via `/api/generate` |
| `openai-compatible.js` | OpenAI `/v1/chat/completions` (also works with Groq, LM Studio) |
| `index.js` | `createProvider(config)` factory |
| `prompts.js` | Prompt templates for summarize, gap analysis, interview prep |

## Usage

```javascript
import { createProvider } from './index.js';

const provider = createProvider({ provider: 'ollama', model: 'llama3.2' });
if (await provider.isAvailable()) {
  const response = await provider.complete('Summarize this job...');
}
```

## Configuration

Resolved from `jobsnap.config.json` and environment variables (env takes precedence):

| Source | Key |
|---|---|
| Config | `llm.provider`, `llm.model`, `llm.baseUrl`, `llm.apiKey` |
| Env | `JOBSNAP_LLM_PROVIDER`, `JOBSNAP_LLM_MODEL`, `JOBSNAP_LLM_BASE_URL`, `OPENAI_API_KEY` |

## Adding a New Provider

1. Create `core/llm/your-provider.js` extending `LLMProvider`
2. Implement `complete(prompt, options)` and `isAvailable()`
3. Register in `core/llm/index.js` switch statement

All providers use native `fetch()` - no additional dependencies.
