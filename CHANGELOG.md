# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [4.0.0] - 2026-03-06

### Added
- Multi-platform parser architecture with plugin registry
- LinkedIn job posting parser
- Bangla/Unicode text normalization support
- Base parser class for building new platform parsers
- Parser registry with `findParser()` and `getSources()` API

### Changed
- `save` command now uses parser registry instead of hardcoded BDJobs parser
- `extractJobId` updated with LinkedIn URL pattern support

## [3.0.0] - 2026-03-06

### Added
- LLM integration with Ollama and OpenAI-compatible providers
- `summarize` command - generate AI summary of a saved job
- `gap` command - CV gap analysis comparing job requirements vs resume
- `prep` command - generate interview preparation materials
- LLM provider abstraction (`core/llm/`) with factory pattern
- Prompt templates for all LLM commands
- `resolveLlmConfig` for config file + environment variable resolution

## [2.3.0] - 2026-03-06

### Added
- `stats` command with terminal ASCII chart dashboard
- HTML report export with interactive Chart.js charts
- Skill frequency, company frequency, tag frequency, and timeline analysis
- Deadline tracking (upcoming vs expired)

## [2.2.0] - 2026-03-06

### Added
- `search` command with zero-dependency full-text search
- Weighted scoring across title, company, skills, summary, requirements, and responsibilities
- Case-insensitive, multi-word query support
- Tech term preservation (C#, .NET, Node.js, C++)

## [2.1.0] - 2026-03-06

### Added
- `IndexManager` class for consolidated index.jsonl management
- `tag` command for adding, removing, and clearing tags on saved jobs
- `createIndexEntry` helper for consistent index entry creation
- Automatic v1.0 to v2.0 index entry migration on read
- Tag filtering in `list` command (`--tag`)

### Changed
- `snapshot.js` now uses `IndexManager` + `createIndexEntry` instead of `updateIndex`
- Removed deprecated `updateIndex` from `cli/fs.js`

## [2.0.0] - 2026-01-11

### Added
- `list` command with sorting by date, deadline, company, and title
- `export` command for PDF and HTML generation
- Chrome extension PDF download support (native + html2pdf.js fallback)
- Pre-commit hooks with husky and lint-staged
- Extension core sync validation in CI
- Filename template system (`{title}_{company}_{job_id}.md`)
- Options page for extension default settings

### Changed
- Puppeteer added as required dependency for PDF export
- Improved date formatting in metadata layout

### Fixed
- List command deadline sorting with proper date parsing
- Extension duplicate script injection
- Lint and extension sync issues in CI

## [1.0.0] - 2026-01-01

### Added
- BDJobs job posting parser with dual-path extraction (ng-state + fallback)
- CLI with `save` and `reparse` commands
- Markdown output with YAML frontmatter
- Chrome Extension (MV3) with popup UI and URL download
- `raw.html` preservation for future re-parsing
- `job.json` structured data output
- `index.jsonl` catalog of saved jobs
- Schema validation and markdown contract tests
- Fixture regression test suite
- Skip mode (`--skip`) for existing jobs
- Dry-run mode (`--dry-run`)
- Single-file build script
- Extension core sync script (`sync-extension-core.js`)

[4.0.0]: https://github.com/Ahnaf19/jobsnap/compare/v3.0.0...v4.0.0
[3.0.0]: https://github.com/Ahnaf19/jobsnap/compare/v2.3.0...v3.0.0
[2.3.0]: https://github.com/Ahnaf19/jobsnap/compare/v2.2.0...v2.3.0
[2.2.0]: https://github.com/Ahnaf19/jobsnap/compare/v2.1.0...v2.2.0
[2.1.0]: https://github.com/Ahnaf19/jobsnap/compare/v2.0.0...v2.1.0
[2.0.0]: https://github.com/Ahnaf19/jobsnap/compare/v1.0.0...v2.0.0
[1.0.0]: https://github.com/Ahnaf19/jobsnap/releases/tag/v1.0.0
