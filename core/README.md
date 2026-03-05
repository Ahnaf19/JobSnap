# core/

Shared logic used by both the CLI and Chrome extension. All modules are pure ESM with no side effects in parsing logic.

## Modules

| File | Purpose |
|---|---|
| `parseBdjobsHtml.js` | Dual-path BDJobs parser (JSON extraction + text fallback) |
| `renderJobMd.js` | Converts job objects to Markdown with stable heading order |
| `schema.js` | Job schema validation, index entry creation, v1->v2 migration |
| `index-manager.js` | Read/write/update `index.jsonl` with validation |
| `search.js` | Zero-dependency full-text search with weighted scoring |
| `stats.js` | Analytics: skill frequency, company trends, timeline, deadlines |
| `extractJobId.js` | Multi-platform URL-to-ID extraction (BDJobs, LinkedIn) |
| `filename.js` | Template-based filename generation |
| `strings.js` | Text normalization, filename sanitization, Bangla support |
| `html.js` | HTML-to-text conversion, tag extraction |
| `kv.js` | Key-value pair extraction from structured text |
| `version.js` | Parser version constant |

## Sub-modules

| Directory | Purpose |
|---|---|
| [`llm/`](llm/README.md) | LLM provider abstraction (CLI-only, not synced to extension) |
| [`parsers/`](parsers/README.md) | Multi-platform parser plugin architecture |

## Extension Sync

`npm run sync-extension` copies all top-level `.js` files from `core/` to `extension/core/`. The `llm/` subdirectory is excluded since LLM features are CLI-only.

## Design Principles

- **Pure functions** in parsing/search/stats logic
- **No side effects** except in `index-manager.js` (file I/O)
- **Backward compatible** schema with automatic migration
- **Shared between CLI and extension** via sync script
