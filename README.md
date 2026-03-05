<div align="center">
  <img src="extension/img/icon-128.png" width="96" alt="JobSnap" />
  <h1>JobSnap</h1>
  <p><strong>Save BDJobs circulars before they disappear.</strong></p>
  <p>
    <a href="https://github.com/Ahnaf19/jobsnap/releases"><img src="https://img.shields.io/badge/version-v2.1.0-ff6a3d" alt="Version" /></a>
    <a href="#requirements"><img src="https://img.shields.io/badge/node-18%2B-3c873a?logo=node.js&logoColor=white" alt="Node.js" /></a>
    <img src="https://img.shields.io/badge/javascript-ES2022-f7df1e?logo=javascript&logoColor=000" alt="JavaScript" />
    <img src="https://img.shields.io/badge/Chrome-MV3-4285f4?logo=googlechrome&logoColor=white" alt="Chrome" />
    <a href="#license"><img src="https://img.shields.io/badge/license-MIT-blue.svg" alt="License" /></a>
  </p>
  <p>
    <a href="#installation">Installation</a> &bull;
    <a href="#quick-start">Quick Start</a> &bull;
    <a href="#cli-commands">Commands</a> &bull;
    <a href="#documentation">Documentation</a> &bull;
    <a href="#architecture">Architecture</a>
  </p>
</div>

---

[BDJobs.com](https://bdjobs.com/) hides job descriptions after the deadline. Want to review that JD before your interview? **You need a Pro subscription.**

`JobSnap` fixes this:

- **CLI:** `jobsnap save <url>` - Save, search, tag, analyze
- **Extension:** One-click from your browser
- **AI:** Summarize, gap-analyze, interview-prep with local or cloud LLMs
- **Multi-platform:** BDJobs + LinkedIn (extensible parser architecture)

![JobSnap demo](assets/jobsnap-demo.gif)

## What JobSnap Does

```bash
jobsnap save "https://bdjobs.com/jobs/details/1234567"
```

**Instantly creates:**

- `job.md` - Clean Markdown (LLM-friendly)
- `job.json` - Structured data (programmatic access)
- `raw.html` - Original page (future-proof re-parsing)

Then organize, search, and analyze:

```bash
jobsnap list --by deadline --active       # What's urgent?
jobsnap search "python backend"           # Find matching jobs
jobsnap tag 1234567 backend remote        # Organize with tags
jobsnap stats                             # Skill trends, company breakdown
jobsnap summarize jobs/1234567            # AI-powered summary
jobsnap gap jobs/1234567 resume.md        # CV gap analysis
jobsnap prep jobs/1234567                 # Interview prep materials
jobsnap export jobs/1234567               # PDF export
```

<div align="center">
  <sub>Made with love for job seekers fighting paywalls</sub>
</div>

---

## Installation

### Global Install (Recommended)

```bash
git clone https://github.com/Ahnaf19/jobsnap.git
cd jobsnap
npm install
npm install -g .
```

Now use `jobsnap` anywhere:

```bash
jobsnap save "https://bdjobs.com/jobs/details/1436685"
```

### Alternative Methods

<details>
<summary><b>Run from Repo (No Global Install)</b></summary>

```bash
npm install
npm run jobsnap -- save "https://bdjobs.com/jobs/details/1436685"
```

</details>

<details>
<summary><b>Chrome Extension (One-Click Saves)</b></summary>

1. Open `chrome://extensions`
2. Enable **Developer mode**
3. Click **Load unpacked** -> select `extension/` folder
4. Click JobSnap icon on any BDJobs job page or paste the URL
</details>

---

## Quick Start

### Save Your First Job

```bash
jobsnap save "https://bdjobs.com/jobs/details/1436685"
```

**Output structure:**

```
jobs/1436685/
  raw.html       # Original snapshot
  job.json       # Structured data
  job.md         # Clean Markdown
jobs/index.jsonl # Searchable catalog
```

### Organize and Search

```bash
jobsnap tag 1436685 backend python        # Tag it
jobsnap list --tag backend                 # Filter by tag
jobsnap search "django"                    # Full-text search
jobsnap stats                              # See trends
```

### AI Analysis (requires Ollama or OpenAI API key)

```bash
jobsnap summarize jobs/1436685                     # Quick summary
jobsnap gap jobs/1436685 my-resume.md              # What am I missing?
jobsnap prep jobs/1436685                          # Interview questions
```

### Batch Save Multiple Jobs

```bash
jobsnap save "https://bdjobs.com/jobs/details/1436685" --skip
jobsnap save "https://bdjobs.com/jobs/details/1436686" --skip
jobsnap save "https://bdjobs.com/jobs/details/1436687" --skip
```

> **Tip:** The `--skip` flag prevents overwriting jobs you've already saved.

---

## Features

| Feature | Description |
|---|---|
| **Offline-First** | Your data stays on your disk. No cloud dependencies. |
| **AI-Ready** | Clean Markdown works seamlessly with ChatGPT, Claude, etc. |
| **LLM Integration** | Built-in summarize, gap analysis, interview prep (Ollama / OpenAI) |
| **Full-Text Search** | Zero-dependency weighted search across all saved jobs |
| **Tagging** | Organize jobs with custom tags, filter by tag |
| **Stats Dashboard** | Skill frequency, company trends, deadline tracking, ASCII charts |
| **PDF/HTML Export** | Generate polished PDFs or HTML reports |
| **Multi-Platform** | BDJobs + LinkedIn parser (extensible plugin architecture) |
| **Dual-Path Parser** | Extracts embedded JSON + text fallback for resilience |
| **Stable Contract** | v1.0 guarantees consistent output format across updates |
| **Flexible Output** | Customize filenames with templates: `{title}_{company}_{job_id}.md` |
| **Tested** | 92+ tests: unit, schema, integration, fixture regression |
| **Two Interfaces** | CLI for power users, Chrome extension for one-click saves |

---

## CLI Commands

| Command | Description |
|---|---|
| `jobsnap save <url>` | Fetch and save a job circular |
| `jobsnap reparse <dir>` | Re-parse from existing `raw.html` |
| `jobsnap list` | List saved jobs with sorting and filtering |
| `jobsnap search <query>` | Full-text search across all jobs |
| `jobsnap stats` | Analytics dashboard with skill/company trends |
| `jobsnap tag <job_id> [tags...]` | Add, remove, or view tags |
| `jobsnap summarize <job_dir>` | AI-generated job summary |
| `jobsnap gap <job_dir> <resume>` | CV gap analysis |
| `jobsnap prep <job_dir>` | Interview preparation materials |
| `jobsnap export <job_dir>` | Export to PDF or HTML |

### Common Options

| Option | Description |
|---|---|
| `--out <dir>` | Custom output directory |
| `--skip` | Skip if job already exists |
| `--template <pattern>` | Filename template |
| `--dry-run` | Preview paths without writing |
| `--by <field>` | Sort by: saved, deadline, company |
| `--active` / `--expired` | Filter by deadline status |
| `--tag <name>` | Filter by tag |
| `--limit <n>` | Limit search results |
| `--format <pdf\|html>` | Export format |
| `--provider <name>` | LLM provider: ollama, openai |
| `--model <name>` | LLM model name |
| `--export` | Generate HTML stats report |
| `--remove` / `--clear` | Tag removal flags |

**Full documentation:** [docs/cli-reference.md](docs/cli-reference.md)

---

## Documentation

### Guides

- **[CLI Reference](docs/cli-reference.md)** - Complete command documentation
- **[Contributing Guide](CONTRIBUTING.md)** - How to contribute to JobSnap

### Architecture

- **[Core Module](core/README.md)** - Shared parsing, search, stats, LLM logic
- **[LLM Providers](core/llm/README.md)** - AI integration architecture
- **[Parser Plugins](core/parsers/README.md)** - Multi-platform parser system

### Sections

- [Output Contract](#output-contract) - Guaranteed schema stability
- [How It Works](#how-it-works) - Dual-path parsing explained
- [Configuration](#configuration) - Config files, env vars, LLM setup
- [Extension Guide](#extension-guide) - Chrome extension usage

---

## Output Contract

JobSnap v1.0 guarantees a **stable output format**. Changes require a major version bump.

### job.json Schema

**Required fields:**

```json
{
  "job_id": "1436685",
  "url": "https://bdjobs.com/jobs/details/1436685",
  "saved_at": "2024-12-25T10:30:00Z",
  "source": "bdjobs",
  "parser_version": "1.0.0",
  "title": "Senior Software Engineer",
  "company": "ABC Technologies Ltd.",
  "summary": "...",
  "requirements": { "..." },
  "responsibilities_context": { "..." },
  "company_information": "..."
}
```

**Optional fields:** `application_deadline`, `published`, `skills_expertise`, `compensation_other_benefits`, `read_before_apply`

### index.jsonl Schema (v2.0)

Each entry includes v2.0 fields for organization:

```json
{
  "job_id": "1436685",
  "title": "Senior Software Engineer",
  "company": "ABC Technologies Ltd.",
  "saved_at": "2024-12-25T10:30:00Z",
  "tags": ["backend", "remote"],
  "metadata": { "has_pdf": true, "has_ai_summary": false },
  "content_hash": "...",
  "paths": { "raw_html": "...", "job_json": "...", "job_md": "..." }
}
```

Legacy v1.0 entries are automatically migrated to v2.0 format on read.

### job.md Headings

Headings appear in this order when present:

1. **Summary**
2. **Requirements** (Education / Experience / Skills)
3. **Responsibilities & Context**
4. **Skills & Expertise**
5. **Compensation & Other Benefits**
6. **Read Before Apply**
7. **Company Information**
8. **Raw Text** (fallback only)

---

## How It Works

### Dual-Path Parsing

JobSnap uses **two complementary extraction methods** to ensure reliability:

1. **Primary:** Extract embedded JSON from BDJobs' Angular state (`ng-state`)
2. **Fallback:** Text scraping with intelligent section detection
3. **Merge:** Combine both results for maximum data coverage

Even if BDJobs changes their page structure, JobSnap adapts.

### Parser Plugin Architecture (v4.0)

```
URL -> ParserRegistry.findParser(url) -> BdjobsParser | LinkedInParser
                                              |
                                         parse({ html, url })
                                              |
                                     Standardized job.json
```

All parsers produce the same `job.json` schema. The `source` field differentiates providers. Adding a new job board requires only implementing the `JobParser` interface. See [core/parsers/README.md](core/parsers/README.md).

### Index Consolidation (v2.1)

The save flow uses `IndexManager` + `createIndexEntry()` to produce consistent index entries with `tags`, `metadata`, `content_hash`, and `paths` fields. Existing tags are preserved on re-save.

---

## Configuration

### Config File (`jobsnap.config.json`)

```json
{
  "outputDir": "jobs",
  "template": "{title}_{company}_{job_id}.md",
  "skip": false,
  "llm": {
    "provider": "ollama",
    "model": "llama3.2",
    "baseUrl": "http://localhost:11434",
    "apiKey": ""
  }
}
```

### Environment Variables (`.env`)

```bash
OUTPUT_DIR=jobs
JOBSNAP_LLM_PROVIDER=ollama
JOBSNAP_LLM_MODEL=llama3.2
JOBSNAP_LLM_BASE_URL=http://localhost:11434
OPENAI_API_KEY=sk-...
```

### Precedence

```
CLI flags > jobsnap.config.json > .env > built-in defaults
```

### LLM Setup

**Option A: Ollama (local, free)**
```bash
# Install Ollama: https://ollama.ai
ollama pull llama3.2
ollama serve
jobsnap summarize jobs/1436685
```

**Option B: OpenAI API**
```bash
echo "OPENAI_API_KEY=sk-..." >> .env
jobsnap summarize jobs/1436685 --provider openai --model gpt-4o-mini
```

---

## Extension Guide

The Chrome extension uses the **same parser** as the CLI.

### Usage

1. Open a BDJobs job page
2. Click the JobSnap icon
3. Choose:
   - **Download from current tab** (one click)
   - **Download from URL** (paste a link)

### Customization

- **Filename parts:** Check/uncheck Title, Company, Job ID
- **Defaults:** Right-click icon -> Options

### Syncing Core Updates

If you modify `core/` files:

```bash
npm run sync-extension
```

Then reload the extension in Chrome. Note: `core/llm/` is excluded from extension sync (CLI-only feature).

---

## Use Cases

| Scenario | Solution |
|---|---|
| **Preparing for interviews?** | `jobsnap prep jobs/1436685` generates topic lists and questions |
| **Tailoring your CV?** | `jobsnap gap jobs/1436685 resume.md` identifies skill gaps |
| **Tracking deadlines?** | `jobsnap list --by deadline --active` shows urgent jobs first |
| **Analyzing the market?** | `jobsnap stats` shows skill trends across all saved jobs |
| **Lost access to a JD?** | Re-read anytime - no Pro subscription needed |
| **Organizing applications?** | `jobsnap tag` + `jobsnap search` for fast lookups |

---

## Testing

```bash
npm test       # 92+ tests
npm run lint   # ESLint check
```

**Test coverage:**

| Suite | Tests | Coverage |
|---|---|---|
| Parser (dual-path) | 5 | Core BDJobs parsing |
| Schema (v1 + v2) | 8 | Validation, migration, entry creation |
| Index consolidation | 4 | Save flow, tag preservation |
| List/sort/filter | 5 | Deadline, company, tag filtering |
| Tagging | 11 | Add, remove, clear, dedup, case normalization |
| Search | 13 | Tokenize, score, rank, multi-word, skills |
| Stats | 10 | Skills, companies, timeline, deadlines, tags |
| LLM providers | 11 | Factory, config, availability |
| Prompt templates | 5 | Summarize, gap, prep prompt construction |
| Parser registry | 18 | Multi-platform dispatch, LinkedIn, Bangla |
| Filename/Markdown | 4 | Template engine, heading contract |

---

## Architecture

```
jobsnap/
  core/                    # Shared logic (pure functions)
    parsers/               # Multi-platform parser plugins
      base.js              # Abstract JobParser class
      bdjobs.js            # BDJobs parser wrapper
      linkedin.js          # LinkedIn parser
      registry.js          # URL-based parser dispatch
    llm/                   # LLM provider abstraction
      provider.js          # Base provider interface
      ollama.js            # Local Ollama support
      openai-compatible.js # OpenAI/Groq/LM Studio
      prompts.js           # Prompt templates
      index.js             # Provider factory
    schema.js              # Data validation + migration
    index-manager.js       # index.jsonl operations
    search.js              # Full-text search engine
    stats.js               # Analytics functions
    parseBdjobsHtml.js     # Legacy dual-path parser
    renderJobMd.js         # Markdown generation
    strings.js             # Text utilities + Bangla
    ...
  cli/                     # CLI interface
    commands/              # Feature commands
      list.js              # List with sort/filter
      search.js            # Search UI
      stats.js             # Dashboard + HTML export
      tag.js               # Tagging system
      summarize.js         # AI summary
      gap.js               # CV gap analysis
      prep.js              # Interview prep
      export.js            # PDF/HTML export
    run.js                 # Command router
    save.js                # Save workflow
    snapshot.js            # Persist to disk + index
    config.js              # Config + LLM config resolution
    ...
  extension/               # Chrome MV3 extension
    core/                  # Auto-synced from core/ (excludes llm/)
    ...
  tests/                   # 92+ tests
  docs/                    # Documentation
```

See [docs/architecture.excalidraw](docs/architecture.excalidraw) for the full system diagram.

---

## Roadmap

### v1.0 - Foundation

- Stable output contract
- Dual-path parser with fallback
- CLI + Chrome extension
- Regression test suite

### v2.0 - Organization (shipped)

- List with sorting/filtering (deadline, company, saved date)
- PDF/HTML export with Puppeteer
- Index schema v2.0 with automatic migration

### v2.1 - Index + Tagging (shipped)

- Consolidated index write path (IndexManager + createIndexEntry)
- Tagging system with add/remove/clear/show

### v2.2 - Search (shipped)

- Zero-dependency full-text search with weighted scoring
- Title and skills get bonus weight

### v2.3 - Stats (shipped)

- Terminal dashboard with ASCII bar charts
- HTML report export with Chart.js

### v3.0 - AI Intelligence (shipped)

- LLM provider abstraction (Ollama + OpenAI-compatible)
- Job summarization
- CV gap analysis
- Interview preparation

### v4.0 - Multi-Platform (shipped)

- Parser plugin architecture (JobParser + ParserRegistry)
- LinkedIn support
- Bangla text normalization
- Generalized URL handling

---

## FAQ

<details>
<summary><b>Does this violate BDJobs terms of service?</b></summary>

JobSnap saves publicly accessible pages for personal archival use, similar to saving a webpage in your browser. It doesn't automate interactions, bypass authentication, or scrape private data. Use responsibly.

</details>

<details>
<summary><b>What if BDJobs changes their page format?</b></summary>

JobSnap's dual-path parser adapts automatically. You can also re-parse old jobs with `jobsnap reparse` using updated parsers.

</details>

<details>
<summary><b>Can I use this for other job boards?</b></summary>

Yes! v4.0 added a parser plugin architecture. BDJobs and LinkedIn are supported. Adding a new job board requires implementing the `JobParser` interface in `core/parsers/`. See [core/parsers/README.md](core/parsers/README.md).

</details>

<details>
<summary><b>How do I set up AI features?</b></summary>

Install [Ollama](https://ollama.ai) for free local inference, or set `OPENAI_API_KEY` in your `.env` for cloud. See [Configuration](#llm-setup).

</details>

<details>
<summary><b>Where is my data stored?</b></summary>

Locally on your disk in the `jobs/` folder (or custom `--out` directory). JobSnap doesn't send data to external servers. LLM commands send job data to the configured provider only when explicitly invoked.

</details>

<details>
<summary><b>How do I update JobSnap?</b></summary>

```bash
git pull
npm install -g .
```

Then optionally reparse old jobs: `jobsnap reparse jobs/<job_id>`

</details>

---

## Known Limitations

- LinkedIn parser relies on public page HTML (authenticated pages may have different structure)
- LLM features require either Ollama running locally or an API key
- Chrome extension currently supports BDJobs only

---

## Requirements

- **Node.js 18+** (tested with Node 18, 20, 22)
- **Chrome browser** (for extension)
- **Ollama** or **OpenAI API key** (optional, for AI features)

---

## Contributing

Contributions are welcome!

- **Report bugs** - Open an issue with reproduction steps
- **Request features** - Describe your use case
- **Submit PRs** - See [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines
- **Add parsers** - Implement `JobParser` for new job boards
- **Add fixtures** - Help test with real job pages

Please read our [Contributing Guide](CONTRIBUTING.md) before submitting pull requests.

---

## License

[MIT](LICENSE) - See LICENSE file for details

---

## Acknowledgments

Built to solve a real problem faced during my December 2023 job search in Bangladesh.

**Questions or feedback?** [Open an issue](../../issues) or reach out!

---

<div align="center">
  <sub>Made with love for job seekers fighting paywalls</sub>
</div>
