# core/parsers/

Multi-platform parser plugin architecture. All parsers produce the same `job.json` schema - the `source` field differentiates providers.

## Architecture

```
URL ──> ParserRegistry.findParser(url)
            |
            ├── BdjobsParser   (bdjobs.com/jobs/details/*)
            └── LinkedInParser  (linkedin.com/jobs/view/*)
                    |
               parser.parse({ html, url, savedAt, jobId })
                    |
              Standardized job.json
```

## Modules

| File | Purpose |
|---|---|
| `base.js` | Abstract `JobParser` class with `source`, `urlPattern`, `canParse()`, `extractId()`, `parse()` |
| `bdjobs.js` | BDJobs parser wrapper (delegates to `parseBdjobsHtml()`) |
| `linkedin.js` | LinkedIn parser with OG meta extraction and skill heuristics |
| `registry.js` | `ParserRegistry` for URL-based parser dispatch + `createDefaultRegistry()` factory |

## Adding a New Parser

1. Create `core/parsers/your-site.js`:

```javascript
import { JobParser } from './base.js';

export class YourSiteParser extends JobParser {
  get source() { return 'your-site'; }
  get urlPattern() { return /\/jobs\/(\d+)/; }

  canParse(url) {
    return new URL(url).hostname.includes('your-site.com');
  }

  extractId(url) {
    const match = new URL(url).pathname.match(this.urlPattern);
    return match?.[1] ?? null;
  }

  parse({ html, url, savedAt, jobId }) {
    // Extract job data from HTML
    // Must return object with: job_id, url, saved_at, source, parser_version,
    //   title, company, summary, requirements, responsibilities_context,
    //   company_information
    return { ... };
  }
}
```

2. Register in `registry.js`:

```javascript
import { YourSiteParser } from './your-site.js';
// In createDefaultRegistry():
registry.register(new YourSiteParser());
```

3. Add tests in `tests/parser-registry.test.js`

## Constraints

- All parsers **must** produce the same `job.json` schema
- The `source` field must be unique per parser
- New parsers should handle missing data gracefully (return defaults, not null)
