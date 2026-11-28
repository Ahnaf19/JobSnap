# JobSnap Chrome Extension

Save BDJobs job circulars as Markdown or PDF directly from your browser.

## Features

- Download job postings from the active BDJobs tab
- Download by pasting a BDJobs URL
- Export as Markdown (`.md`) or PDF
- Customizable filename template (title, company, job ID)
- Persistent settings via Chrome storage

## Installation

1. Clone/download this repository
2. Open `chrome://extensions` in Chrome/Edge
3. Enable **Developer mode** (top-right toggle)
4. Click **Load unpacked** and select the `extension/` directory
5. Pin the JobSnap icon in your toolbar

## Usage

### From Active Tab
1. Navigate to a BDJobs job details page (e.g., `bdjobs.com/jobs/details/1436685`)
2. Click the JobSnap toolbar icon
3. Select filename parts and format (Markdown or PDF)
4. Click **Snap This Tab**

### From URL
1. Click the JobSnap toolbar icon
2. Paste a BDJobs job URL into the input field
3. Click **Snap URL**

## Architecture

```
extension/
├── manifest.json      # MV3 manifest (permissions, content scripts)
├── popup.html         # Extension popup UI
├── popup.js           # Popup logic (download, template, format)
├── background.js      # Service worker (native PDF generation)
├── content.js         # Content script (DOM extraction on BDJobs pages)
├── options.html       # Options page (filename defaults)
├── options.js         # Options page logic
├── core/              # Shared modules (synced from root core/)
│   ├── parseBdjobsHtml.js
│   ├── renderJobMd.js
│   ├── extractJobId.js
│   ├── filename.js
│   ├── exportPdf.js
│   └── ...
├── html2pdf.bundle.min.js  # Fallback PDF library
└── img/               # Extension icons (16/32/48/128px)
```

## Limitations

- **BDJobs only** - the extension currently supports `bdjobs.com` job pages
- **No LLM features** - summarize, gap analysis, and interview prep are CLI-only
- **No search/stats/tags** - these features require the CLI with local storage
- **PDF quality** - native PDF (Chrome/Edge) produces vector output; the html2pdf.js fallback produces rasterized output

## Development

### Syncing Core Files

The `extension/core/` directory is a copy of the root `core/` modules. After modifying any file in `core/`, run:

```bash
npm run sync-extension
```

Then reload the extension in `chrome://extensions`.

### Manifest Permissions

| Permission | Purpose |
|-----------|---------|
| `activeTab` | Access current tab for content extraction |
| `downloads` | Save Markdown/PDF files |
| `scripting` | Inject content script on demand |
| `storage` | Persist filename template settings |
| `tabs` | Native PDF generation via `printToPDF` |

### Host Permissions

- `https://bdjobs.com/*`
- `https://*.bdjobs.com/*`
