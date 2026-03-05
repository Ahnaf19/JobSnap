# CLI Reference

Complete command-line reference for JobSnap.

---

## Command Invocation Methods

| Method | When to Use | Command Format |
|---|---|---|
| **`jobsnap`** | After global install (`npm install -g .`) | `jobsnap <command> [options]` |
| **`npm run jobsnap --`** | From repo without global install | `npm run jobsnap -- <command> [options]` |
| **`node ./cli/jobsnap.js`** | Direct invocation from repo | `node ./cli/jobsnap.js <command> [options]` |

---

## Commands

### `save`

Fetch a job circular and save it locally. Supports BDJobs and LinkedIn URLs.

```bash
jobsnap save <url> [options]
```

**Options:**

| Option | Description |
|---|---|
| `--out <dir>` | Output directory (default: `jobs/`) |
| `--skip` | Skip if job already exists |
| `--template <pattern>` | Filename template (default: `{title}_{company}_{job_id}.md`) |
| `--dry-run` | Preview output paths without writing |

**Examples:**

```bash
jobsnap save "https://bdjobs.com/jobs/details/1436685"
jobsnap save "https://bdjobs.com/jobs/details/1436685" --out ./my-jobs
jobsnap save "https://bdjobs.com/jobs/details/1436685" --skip
jobsnap save "https://bdjobs.com/jobs/details/1436685" --template "{title}_{company}_{job_id}.md"
jobsnap save "https://bdjobs.com/jobs/details/1436685" --dry-run
jobsnap save "https://www.linkedin.com/jobs/view/1234567890"
```

**What it does:**

1. Detects the job board via `ParserRegistry`
2. Fetches the HTML from the URL
3. Parses using the appropriate parser (BDJobs dual-path or LinkedIn)
4. Generates `raw.html`, `job.json`, `job.md`
5. Updates `index.jsonl` with v2.0 entry (tags, metadata, content_hash, paths)

---

### `reparse`

Re-parse an existing `raw.html` snapshot without re-downloading.

```bash
jobsnap reparse <job_dir|raw_html> [options]
```

**Options:**

| Option | Description |
|---|---|
| `--template <pattern>` | Filename template |
| `--dry-run` | Preview without writing |

**Examples:**

```bash
jobsnap reparse jobs/1436685
jobsnap reparse jobs/1436685/raw.html
jobsnap reparse jobs/1436685 --dry-run
```

---

### `list`

List saved jobs with sorting and filtering.

```bash
jobsnap list [options]
```

**Options:**

| Option | Description |
|---|---|
| `--by <field>` | Sort by: `saved` (default), `deadline`, `company` |
| `--active` | Show only active jobs (deadline in future) |
| `--expired` | Show only expired jobs |
| `--tag <name>` | Filter by tag |
| `--out <dir>` | Jobs directory |

**Examples:**

```bash
jobsnap list                          # All jobs, newest first
jobsnap list --by deadline            # Sort by deadline (urgent first)
jobsnap list --by company             # Sort by company name
jobsnap list --active                 # Only active deadlines
jobsnap list --expired                # Only expired deadlines
jobsnap list --tag backend            # Filter by tag
```

---

### `search`

Full-text search across all saved jobs with weighted relevance scoring.

```bash
jobsnap search <query> [options]
```

Title and skills matches score higher than summary or requirements matches.

**Options:**

| Option | Description |
|---|---|
| `--limit <n>` | Max results to show (default: 20) |
| `--out <dir>` | Jobs directory |

**Examples:**

```bash
jobsnap search "python backend"
jobsnap search react --limit 5
jobsnap search "machine learning"
```

---

### `stats`

Display analytics dashboard with ASCII bar charts.

```bash
jobsnap stats [options]
```

Shows: deadline urgency, top skills, company frequency, tag usage, save timeline.

**Options:**

| Option | Description |
|---|---|
| `--export` | Generate `stats-report.html` with Chart.js |
| `--out <dir>` | Jobs directory |

**Examples:**

```bash
jobsnap stats                    # Terminal dashboard
jobsnap stats --export           # Also save HTML report
```

---

### `tag`

Manage tags on saved jobs. Tags are lowercased and deduplicated automatically.

```bash
jobsnap tag <job_id> [tags...] [options]
```

**Options:**

| Option | Description |
|---|---|
| `--remove` | Remove the specified tags |
| `--clear` | Remove all tags from the job |
| `--out <dir>` | Jobs directory |

**Examples:**

```bash
jobsnap tag 1436685                       # Show current tags
jobsnap tag 1436685 backend remote        # Add tags
jobsnap tag 1436685 backend --remove      # Remove a tag
jobsnap tag 1436685 --clear               # Clear all tags
```

Tags are preserved when a job is re-saved or reparsed.

---

### `summarize`

Generate an AI-powered summary of a saved job.

```bash
jobsnap summarize <job_dir> [options]
```

Saves `summary.json` in the job directory and updates `metadata.has_ai_summary` in the index.

**Options:**

| Option | Description |
|---|---|
| `--provider <name>` | LLM provider: `ollama` (default), `openai`, `groq` |
| `--model <name>` | Model name (e.g., `llama3.2`, `gpt-4o-mini`) |

**Examples:**

```bash
jobsnap summarize jobs/1436685
jobsnap summarize jobs/1436685 --provider openai --model gpt-4o-mini
```

---

### `gap`

Run CV gap analysis comparing job requirements against your resume.

```bash
jobsnap gap <job_dir> <resume_path> [options]
```

Saves `gap-analysis.json` in the job directory.

**Options:**

| Option | Description |
|---|---|
| `--provider <name>` | LLM provider |
| `--model <name>` | Model name |

**Examples:**

```bash
jobsnap gap jobs/1436685 resume.md
jobsnap gap jobs/1436685 cv.md --provider openai
```

---

### `prep`

Generate interview preparation materials.

```bash
jobsnap prep <job_dir> [options]
```

Saves `interview-prep.md` in the job directory. Includes: key topics, technical questions, behavioral questions, questions to ask the interviewer.

**Options:**

| Option | Description |
|---|---|
| `--provider <name>` | LLM provider |
| `--model <name>` | Model name |

**Examples:**

```bash
jobsnap prep jobs/1436685
jobsnap prep jobs/1436685 --provider ollama --model mistral
```

---

### `export`

Export a saved job to PDF or HTML.

```bash
jobsnap export <job_dir> [options]
```

PDF generation requires Puppeteer (`npm install puppeteer`).

**Options:**

| Option | Description |
|---|---|
| `--format <type>` | `pdf` (default) or `html` |

**Examples:**

```bash
jobsnap export jobs/1436685               # Generate PDF
jobsnap export jobs/1436685 --format html # Generate HTML
```

---

## Options Reference

| Option | Type | Default | Used By |
|---|---|---|---|
| `--out <dir>` | string | `jobs/` | save, list, search, stats, tag |
| `--skip` | boolean | `false` | save |
| `--template <pattern>` | string | `{title}_{company}_{job_id}.md` | save, reparse |
| `--dry-run` | boolean | `false` | save, reparse |
| `--by <field>` | string | `saved` | list |
| `--active` | boolean | `false` | list |
| `--expired` | boolean | `false` | list |
| `--tag <name>` | string | - | list |
| `--limit <n>` | number | `20` | search |
| `--export` | boolean | `false` | stats |
| `--remove` | boolean | `false` | tag |
| `--clear` | boolean | `false` | tag |
| `--format <type>` | string | `pdf` | export |
| `--provider <name>` | string | `ollama` | summarize, gap, prep |
| `--model <name>` | string | provider default | summarize, gap, prep |
| `--help`, `-h` | boolean | - | all |

### Filename Template Placeholders

| Placeholder | Description | Example |
|---|---|---|
| `{job_id}` | Job ID | `1436685` |
| `{title}` | Job title (sanitized) | `Senior_Software_Engineer` |
| `{company}` | Company name (sanitized) | `ABC_Technologies_Ltd` |

---

## Configuration

### jobsnap.config.json

```json
{
  "outputDir": "jobs",
  "skip": false,
  "template": "{title}_{company}_{job_id}.md",
  "dryRun": false,
  "llm": {
    "provider": "ollama",
    "model": "llama3.2",
    "baseUrl": "http://localhost:11434",
    "apiKey": ""
  }
}
```

### .env File

```bash
OUTPUT_DIR=jobs
JOBSNAP_LLM_PROVIDER=ollama
JOBSNAP_LLM_MODEL=llama3.2
JOBSNAP_LLM_BASE_URL=http://localhost:11434
OPENAI_API_KEY=sk-...
JOBSNAP_API_KEY=...
```

### Precedence

```
CLI flags > jobsnap.config.json > .env > built-in defaults
```

---

## Error Codes

| Code | Meaning | Common Causes |
|---|---|---|
| `0` | Success | Command completed successfully |
| `1` | Unknown error | Unexpected failures |
| `2` | Invalid arguments | Missing required arguments, unknown flags |
| `3` | Invalid config | Malformed `jobsnap.config.json` |
| `4` | Fetch failed | Network error, invalid URL, 404/403 |
| `5` | Parse failed | Invalid HTML, unsupported page format |
| `6` | Write failed | Permission denied, disk full, invalid path |

---

## Advanced Usage

### Batch Processing

```bash
for job_id in 1436685 1436686 1436687; do
  jobsnap save "https://bdjobs.com/jobs/details/$job_id" --skip
done
```

### Reparse All Jobs

```bash
for dir in jobs/*/; do
  jobsnap reparse "$dir"
done
```

### Tag and Filter Workflow

```bash
# Tag jobs as you save them
jobsnap tag 1436685 backend python senior
jobsnap tag 1436686 frontend react junior

# Later, find all backend jobs
jobsnap list --tag backend

# Search within context
jobsnap search "django REST" --limit 10
```

### AI Analysis Pipeline

```bash
# 1. Save the job
jobsnap save "https://bdjobs.com/jobs/details/1436685"

# 2. Get AI summary
jobsnap summarize jobs/1436685

# 3. Run gap analysis
jobsnap gap jobs/1436685 my-resume.md

# 4. Prepare for interview
jobsnap prep jobs/1436685

# 5. Export a clean PDF for reference
jobsnap export jobs/1436685
```

---

## See Also

- [README.md](../README.md) - Project overview and quick start
- [CONTRIBUTING.md](../CONTRIBUTING.md) - How to contribute
- [core/README.md](../core/README.md) - Core module documentation
- [core/parsers/README.md](../core/parsers/README.md) - Parser plugin guide
- [core/llm/README.md](../core/llm/README.md) - LLM provider guide
