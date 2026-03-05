import path from 'node:path';

import { loadConfig } from './config.js';
import { loadDotEnv } from './env.js';
import { CliError, ExitCode } from './errors.js';
import { reparseJobSnapshot } from './reparse.js';
import { saveJobSnapshot } from './save.js';
import { listCommand } from './commands/list.js';
import { exportCommand } from './commands/export.js';
import { tagCommand } from './commands/tag.js';
import { searchCommand } from './commands/search.js';
import { statsCommand } from './commands/stats.js';
import { summarizeCommand } from './commands/summarize.js';
import { gapCommand } from './commands/gap.js';
import { prepCommand } from './commands/prep.js';
import { resolveLlmConfig } from './config.js';

const DEFAULT_OUTPUT_DIR = 'jobs';

function printHelp() {
  // eslint-disable-next-line no-console
  console.log(`
JobSnap CLI

Usage:
  jobsnap save <bdjobs_url> [--out <dir>] [--skip] [--template <pattern>] [--dry-run]
  jobsnap reparse <job_dir|raw_html> [--template <pattern>] [--dry-run]
  jobsnap list [--by <saved|deadline|company>] [--active] [--expired] [--tag <name>] [--out <dir>]
  jobsnap search <query> [--limit <n>] [--out <dir>]
  jobsnap stats [--export] [--out <dir>]
  jobsnap tag <job_id> [tags...] [--remove] [--clear]
  jobsnap summarize <job_dir> [--provider <name>] [--model <name>]
  jobsnap gap <job_dir> <resume.md> [--provider <name>] [--model <name>]
  jobsnap prep <job_dir> [--provider <name>] [--model <name>]
  jobsnap export <job_dir> [--format <pdf|html>]

Examples:
  jobsnap save "https://bdjobs.com/jobs/details/1436685"
  jobsnap save "https://bdjobs.com/jobs/details/1436685" --out ./jobs
  jobsnap save "https://bdjobs.com/jobs/details/1436685" --skip
  jobsnap save "https://bdjobs.com/jobs/details/1436685" --template "{title}_{company}_{job_id}.md"
  jobsnap save "https://bdjobs.com/jobs/details/1436685" --dry-run
  jobsnap reparse jobs/1436685 --template "{title}_{company}_{job_id}.md"
  jobsnap reparse jobs/1436685/raw.html
  jobsnap reparse jobs/1436685 --dry-run
  jobsnap list                              # All jobs, newest first
  jobsnap list --by deadline                # Sort by deadline (urgent first)
  jobsnap list --by company                 # Sort by company name
  jobsnap list --active                     # Only jobs with future deadlines
  jobsnap list --expired                    # Only jobs past deadline
  jobsnap list --tag backend                # Filter by tag
  jobsnap search "python backend"            # Search across all jobs
  jobsnap search react --limit 5             # Limit results
  jobsnap stats                              # Show stats dashboard
  jobsnap stats --export                     # Generate HTML report
  jobsnap tag 1436685                       # Show tags for a job
  jobsnap tag 1436685 backend remote        # Add tags
  jobsnap tag 1436685 backend --remove      # Remove a tag
  jobsnap tag 1436685 --clear               # Clear all tags
  jobsnap summarize jobs/1436685             # AI summary (default: ollama)
  jobsnap summarize jobs/1436685 --provider openai --model gpt-4o-mini
  jobsnap gap jobs/1436685 resume.md        # CV gap analysis
  jobsnap prep jobs/1436685                 # Interview prep materials
  jobsnap export jobs/1436685               # Generate PDF (default)
  jobsnap export jobs/1436685 --format html # Generate HTML instead

Config:
  - Optional .env at repo root with OUTPUT_DIR=...
  - Optional jobsnap.config.json with outputDir, skip, template, dryRun
`);
}

function parseArgs(argv) {
  const args = [...argv];
  const result = { _: [] };

  while (args.length) {
    const token = args.shift();
    if (!token) break;
    if (token === '--help' || token === '-h') {
      result.help = true;
      continue;
    }
    if (token === '--out') {
      const value = args.shift();
      if (!value || value.startsWith('-')) {
        result.error = 'Missing value for --out.';
        break;
      }
      result.out = value;
      continue;
    }
    if (token === '--template' || token === '--name') {
      const value = args.shift();
      if (!value || value.startsWith('-')) {
        result.error = 'Missing value for --template.';
        break;
      }
      result.template = value;
      continue;
    }
    if (token === '--skip' || token === '--skip-existing') {
      result.skip = true;
      continue;
    }
    if (token === '--dry-run') {
      result.dryRun = true;
      continue;
    }
    if (token === '--by') {
      const value = args.shift();
      if (!value || value.startsWith('-')) {
        result.error = 'Missing value for --by.';
        break;
      }
      result.by = value;
      continue;
    }
    if (token === '--active') {
      result.active = true;
      continue;
    }
    if (token === '--expired') {
      result.expired = true;
      continue;
    }
    if (token === '--tag') {
      const value = args.shift();
      if (!value || value.startsWith('-')) {
        result.error = 'Missing value for --tag.';
        break;
      }
      result.tag = value;
      continue;
    }
    if (token === '--provider') {
      const value = args.shift();
      if (!value || value.startsWith('-')) {
        result.error = 'Missing value for --provider.';
        break;
      }
      result.provider = value;
      continue;
    }
    if (token === '--model') {
      const value = args.shift();
      if (!value || value.startsWith('-')) {
        result.error = 'Missing value for --model.';
        break;
      }
      result.model = value;
      continue;
    }
    if (token === '--export') {
      result.export = true;
      continue;
    }
    if (token === '--limit') {
      const value = args.shift();
      if (!value || value.startsWith('-')) {
        result.error = 'Missing value for --limit.';
        break;
      }
      result.limit = parseInt(value, 10);
      continue;
    }
    if (token === '--remove') {
      result.remove = true;
      continue;
    }
    if (token === '--clear') {
      result.clear = true;
      continue;
    }
    if (token === '--format') {
      const value = args.shift();
      if (!value || value.startsWith('-')) {
        result.error = 'Missing value for --format.';
        break;
      }
      result.format = value;
      continue;
    }
    result._.push(token);
  }

  return result;
}

export async function runCli(argv, { projectRoot = process.cwd() } = {}) {
  const parsed = parseArgs(argv);
  if (parsed.error) {
    // eslint-disable-next-line no-console
    console.error(parsed.error);
    printHelp();
    return ExitCode.INVALID_ARGS;
  }
  if (parsed.help) {
    printHelp();
    return ExitCode.OK;
  }

  const [command, ...rest] = parsed._;
  if (!command) {
    printHelp();
    return ExitCode.INVALID_ARGS;
  }

  try {
    const config = await loadConfig(projectRoot);
    const configOutput = typeof config.outputDir === 'string' ? config.outputDir : null;
    const configTemplate = typeof config.template === 'string' ? config.template : null;
    const configSkip = config.skip === true || config.skip === 'true';
    const configDryRun = config.dryRun === true || config.dryRun === 'true';
    if (command === 'save') {
      const url = rest[0];
      if (!url) {
        // eslint-disable-next-line no-console
        console.error('Missing URL.');
        printHelp();
        return ExitCode.INVALID_ARGS;
      }

      const env = await loadDotEnv(path.join(projectRoot, '.env'));
      const outputRoot = path.resolve(
        projectRoot,
        parsed.out ?? configOutput ?? env.OUTPUT_DIR ?? DEFAULT_OUTPUT_DIR
      );
      const skipExisting = parsed.skip ?? configSkip ?? false;
      const filenameTemplate = parsed.template ?? configTemplate ?? null;
      const dryRun = parsed.dryRun ?? configDryRun ?? false;

      const result = await saveJobSnapshot({
        url,
        outputRoot,
        skipExisting,
        filenameTemplate,
        dryRun
      });
      const statusLabel = dryRun ? 'Dry run' : result.skipped ? 'Skipped' : 'Saved';
      // eslint-disable-next-line no-console
      console.log(`${statusLabel}: ${path.relative(process.cwd(), result.jobDir)}`);
      // eslint-disable-next-line no-console
      console.log(`${dryRun ? 'Markdown (preview)' : 'Markdown'}: ${path.relative(process.cwd(), result.mdPath)}`);
      // eslint-disable-next-line no-console
      console.log(`${dryRun ? 'Index (preview)' : 'Index'}: ${path.relative(process.cwd(), result.indexPath)}`);
      return 0;
    }

    if (command === 'reparse') {
      const targetPath = rest[0];
      if (!targetPath) {
        // eslint-disable-next-line no-console
        console.error('Missing job directory or raw.html path.');
        printHelp();
        return ExitCode.INVALID_ARGS;
      }

      const filenameTemplate = parsed.template ?? configTemplate ?? null;
      const dryRun = parsed.dryRun ?? configDryRun ?? false;
      const result = await reparseJobSnapshot({ targetPath, filenameTemplate, dryRun });
      const statusLabel = dryRun ? 'Dry run' : 'Reparsed';
      // eslint-disable-next-line no-console
      console.log(`${statusLabel}: ${path.relative(process.cwd(), result.jobDir)}`);
      // eslint-disable-next-line no-console
      console.log(`${dryRun ? 'Markdown (preview)' : 'Markdown'}: ${path.relative(process.cwd(), result.mdPath)}`);
      // eslint-disable-next-line no-console
      console.log(`${dryRun ? 'Index (preview)' : 'Index'}: ${path.relative(process.cwd(), result.indexPath)}`);
      return 0;
    }

    if (command === 'list') {
      const env = await loadDotEnv(path.join(projectRoot, '.env'));
      const outputRoot = path.resolve(
        projectRoot,
        parsed.out ?? configOutput ?? env.OUTPUT_DIR ?? DEFAULT_OUTPUT_DIR
      );

      await listCommand({
        outputDir: outputRoot,
        by: parsed.by,
        active: parsed.active,
        expired: parsed.expired,
        tag: parsed.tag
      });
      return 0;
    }

    if (command === 'stats') {
      const env = await loadDotEnv(path.join(projectRoot, '.env'));
      const outputRoot = path.resolve(
        projectRoot,
        parsed.out ?? configOutput ?? env.OUTPUT_DIR ?? DEFAULT_OUTPUT_DIR
      );

      await statsCommand({
        outputDir: outputRoot,
        export: parsed.export
      });
      return 0;
    }

    if (command === 'search') {
      const query = rest.join(' ');
      if (!query) {
        // eslint-disable-next-line no-console
        console.error('Missing search query.');
        // eslint-disable-next-line no-console
        console.error('Usage: jobsnap search <query> [--limit <n>]');
        return ExitCode.INVALID_ARGS;
      }

      const env = await loadDotEnv(path.join(projectRoot, '.env'));
      const outputRoot = path.resolve(
        projectRoot,
        parsed.out ?? configOutput ?? env.OUTPUT_DIR ?? DEFAULT_OUTPUT_DIR
      );

      await searchCommand(query, {
        outputDir: outputRoot,
        limit: parsed.limit
      });
      return 0;
    }

    if (command === 'tag') {
      const tagJobId = rest[0];
      if (!tagJobId) {
        // eslint-disable-next-line no-console
        console.error('Missing job ID.');
        // eslint-disable-next-line no-console
        console.error('Usage: jobsnap tag <job_id> [tags...] [--remove] [--clear]');
        return ExitCode.INVALID_ARGS;
      }

      const env = await loadDotEnv(path.join(projectRoot, '.env'));
      const outputRoot = path.resolve(
        projectRoot,
        parsed.out ?? configOutput ?? env.OUTPUT_DIR ?? DEFAULT_OUTPUT_DIR
      );
      const tags = rest.slice(1);

      return await tagCommand(tagJobId, tags, {
        outputDir: outputRoot,
        remove: parsed.remove,
        clear: parsed.clear
      });
    }

    if (command === 'summarize') {
      const summJobDir = rest[0];
      if (!summJobDir) {
        // eslint-disable-next-line no-console
        console.error('Missing job directory.');
        // eslint-disable-next-line no-console
        console.error('Usage: jobsnap summarize <job_dir> [--provider <name>] [--model <name>]');
        return ExitCode.INVALID_ARGS;
      }

      const env = await loadDotEnv(path.join(projectRoot, '.env'));
      const llmConfig = resolveLlmConfig(config, env);
      if (parsed.provider) llmConfig.provider = parsed.provider;
      if (parsed.model) llmConfig.model = parsed.model;

      return await summarizeCommand(summJobDir, { llmConfig });
    }

    if (command === 'gap') {
      const gapJobDir = rest[0];
      const resumePath = rest[1];
      if (!gapJobDir || !resumePath) {
        // eslint-disable-next-line no-console
        console.error('Missing arguments.');
        // eslint-disable-next-line no-console
        console.error('Usage: jobsnap gap <job_dir> <resume.md> [--provider <name>] [--model <name>]');
        return ExitCode.INVALID_ARGS;
      }

      const env = await loadDotEnv(path.join(projectRoot, '.env'));
      const llmConfig = resolveLlmConfig(config, env);
      if (parsed.provider) llmConfig.provider = parsed.provider;
      if (parsed.model) llmConfig.model = parsed.model;

      return await gapCommand(gapJobDir, resumePath, { llmConfig });
    }

    if (command === 'prep') {
      const prepJobDir = rest[0];
      if (!prepJobDir) {
        // eslint-disable-next-line no-console
        console.error('Missing job directory.');
        // eslint-disable-next-line no-console
        console.error('Usage: jobsnap prep <job_dir> [--provider <name>] [--model <name>]');
        return ExitCode.INVALID_ARGS;
      }

      const env = await loadDotEnv(path.join(projectRoot, '.env'));
      const llmConfig = resolveLlmConfig(config, env);
      if (parsed.provider) llmConfig.provider = parsed.provider;
      if (parsed.model) llmConfig.model = parsed.model;

      return await prepCommand(prepJobDir, { llmConfig });
    }

    if (command === 'export') {
      const jobDir = rest[0];
      if (!jobDir) {
        // eslint-disable-next-line no-console
        console.error('Missing job directory.');
        // eslint-disable-next-line no-console
        console.error('Usage: jobsnap export <job_dir> [--format pdf|html]');
        return ExitCode.INVALID_ARGS;
      }

      await exportCommand(jobDir, {
        format: parsed.format
      });
      return 0;
    }

    // eslint-disable-next-line no-console
    console.error(`Unknown command: ${command}. Use --help for usage.`);
    printHelp();
    return ExitCode.INVALID_ARGS;
  } catch (err) {
    if (err instanceof CliError) {
      // eslint-disable-next-line no-console
      console.error(err.message);
      return err.code ?? ExitCode.UNKNOWN;
    }
    // eslint-disable-next-line no-console
    console.error(String(err?.message ?? err));
    return ExitCode.UNKNOWN;
  }
}
