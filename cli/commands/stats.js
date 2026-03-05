/**
 * stats.js - Terminal analytics dashboard for saved jobs
 */

import fs from 'fs/promises';
import path from 'path';
import chalk from 'chalk';
import { IndexManager } from '../../core/index-manager.js';
import {
  analyzeSkillFrequency,
  analyzeCompanyFrequency,
  analyzeTimeline,
  analyzeDeadlines,
  analyzeTagFrequency
} from '../../core/stats.js';

const MAX_BAR_WIDTH = 30;

/**
 * Render an ASCII bar chart.
 *
 * @param {Array<[string, number]>} data - [label, count] pairs
 * @param {Object} options
 * @param {number} options.maxItems - Max items to show
 * @param {string} options.barColor - Chalk color name
 */
function renderChart(data, { maxItems = 10, barColor = 'green' } = {}) {
  const items = data.slice(0, maxItems);
  if (items.length === 0) {
    console.log(chalk.gray('  No data'));
    return;
  }

  const maxCount = Math.max(...items.map(([, c]) => c));
  const maxLabelLen = Math.max(...items.map(([l]) => l.length));

  for (const [label, count] of items) {
    const barLen = Math.max(1, Math.round((count / maxCount) * MAX_BAR_WIDTH));
    const bar = chalk[barColor]('\u2588'.repeat(barLen));
    const paddedLabel = label.padEnd(maxLabelLen);
    console.log(`  ${paddedLabel}  ${bar} ${count}`);
  }
}

/**
 * Display stats dashboard or export HTML report
 *
 * @param {Object} options
 * @param {string} options.outputDir - Jobs directory
 * @param {boolean} options.export - Export HTML report
 */
export async function statsCommand(options = {}) {
  const outputDir = options.outputDir || 'jobs';
  const indexPath = path.join(outputDir, 'index.jsonl');

  const manager = new IndexManager(indexPath);
  const entries = await manager.readIndex();

  if (entries.length === 0) {
    console.log(chalk.yellow('\nNo saved jobs found.'));
    console.log(chalk.gray('Run \'jobsnap save <url>\' to save your first job.\n'));
    return;
  }

  // Load full job.json files for skill analysis
  const jobs = [];
  for (const entry of entries) {
    const jsonPath = entry.paths?.job_json
      ? path.join(outputDir, entry.paths.job_json)
      : path.join(outputDir, entry.job_id, 'job.json');

    try {
      const raw = await fs.readFile(jsonPath, 'utf-8');
      jobs.push(JSON.parse(raw));
    } catch {
      // Skip jobs with missing/corrupt job.json
    }
  }

  // Header
  console.log(chalk.bold(`\nJobSnap Stats - ${entries.length} job${entries.length === 1 ? '' : 's'} saved\n`));

  // Deadline analysis
  const deadlines = analyzeDeadlines(entries);
  console.log(chalk.bold.underline('Deadlines'));
  if (deadlines.upcoming.length > 0) {
    renderChart(deadlines.upcoming, { barColor: 'yellow' });
  }
  if (deadlines.expired > 0) {
    console.log(chalk.gray(`  Expired: ${deadlines.expired}`));
  }
  if (deadlines.noDeadline > 0) {
    console.log(chalk.gray(`  No deadline: ${deadlines.noDeadline}`));
  }
  console.log();

  // Top skills
  const skillFreq = analyzeSkillFrequency(jobs);
  if (skillFreq.length > 0) {
    console.log(chalk.bold.underline('Top Skills'));
    renderChart(skillFreq, { maxItems: 15, barColor: 'cyan' });
    console.log();
  }

  // Companies
  const companyFreq = analyzeCompanyFrequency(entries);
  if (companyFreq.length > 0) {
    console.log(chalk.bold.underline('Companies'));
    renderChart(companyFreq, { maxItems: 10, barColor: 'blue' });
    console.log();
  }

  // Tags
  const tagFreq = analyzeTagFrequency(entries);
  if (tagFreq.length > 0) {
    console.log(chalk.bold.underline('Tags'));
    renderChart(tagFreq, { maxItems: 10, barColor: 'magenta' });
    console.log();
  }

  // Timeline
  const timeline = analyzeTimeline(entries);
  if (timeline.length > 0) {
    console.log(chalk.bold.underline('Save Timeline'));
    renderChart(timeline, { maxItems: 12, barColor: 'green' });
    console.log();
  }

  // Export HTML if requested
  if (options.export) {
    const htmlPath = path.join(outputDir, 'stats-report.html');
    const html = generateHtmlReport({
      totalJobs: entries.length,
      deadlines,
      skillFreq,
      companyFreq,
      tagFreq,
      timeline
    });
    await fs.writeFile(htmlPath, html, 'utf-8');
    console.log(chalk.green(`HTML report saved: ${path.relative(process.cwd(), htmlPath)}`));
  }
}

function generateHtmlReport({ totalJobs, deadlines, skillFreq, companyFreq, tagFreq, timeline }) {
  const chartData = (data, max = 15) =>
    JSON.stringify(data.slice(0, max).map(([label, count]) => ({ label, count })));

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>JobSnap Stats Report</title>
  <script src="https://cdn.jsdelivr.net/npm/chart.js@4"></script>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, sans-serif; max-width: 900px; margin: 0 auto; padding: 20px; background: #f9fafb; }
    h1 { color: #1f2937; border-bottom: 3px solid #3b82f6; padding-bottom: 8px; }
    h2 { color: #374151; margin-top: 30px; }
    .chart-container { background: #fff; border-radius: 8px; padding: 20px; margin: 15px 0; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }
    canvas { max-height: 300px; }
    .summary { display: flex; gap: 20px; flex-wrap: wrap; margin: 20px 0; }
    .stat-card { background: #fff; border-radius: 8px; padding: 15px 20px; box-shadow: 0 1px 3px rgba(0,0,0,0.1); min-width: 120px; }
    .stat-card .number { font-size: 2em; font-weight: bold; color: #3b82f6; }
    .stat-card .label { color: #6b7280; font-size: 0.9em; }
    .footer { margin-top: 40px; text-align: center; color: #9ca3af; font-size: 0.85em; }
  </style>
</head>
<body>
  <h1>JobSnap Stats Report</h1>
  <div class="summary">
    <div class="stat-card"><div class="number">${totalJobs}</div><div class="label">Total Jobs</div></div>
    <div class="stat-card"><div class="number">${deadlines.expired}</div><div class="label">Expired</div></div>
    <div class="stat-card"><div class="number">${deadlines.upcoming.reduce((s, [, c]) => s + c, 0)}</div><div class="label">Active</div></div>
  </div>

  <h2>Top Skills</h2>
  <div class="chart-container"><canvas id="skillsChart"></canvas></div>

  <h2>Companies</h2>
  <div class="chart-container"><canvas id="companiesChart"></canvas></div>

  ${tagFreq.length > 0 ? '<h2>Tags</h2><div class="chart-container"><canvas id="tagsChart"></canvas></div>' : ''}

  <h2>Save Timeline</h2>
  <div class="chart-container"><canvas id="timelineChart"></canvas></div>

  <div class="footer">Generated by JobSnap &bull; ${new Date().toLocaleDateString()}</div>

  <script>
    function barChart(id, data, color) {
      new Chart(document.getElementById(id), {
        type: 'bar',
        data: { labels: data.map(d => d.label), datasets: [{ data: data.map(d => d.count), backgroundColor: color }] },
        options: { indexAxis: 'y', plugins: { legend: { display: false } }, scales: { x: { beginAtZero: true, ticks: { precision: 0 } } } }
      });
    }
    function lineChart(id, data) {
      new Chart(document.getElementById(id), {
        type: 'line',
        data: { labels: data.map(d => d.label), datasets: [{ data: data.map(d => d.count), borderColor: '#3b82f6', fill: true, backgroundColor: 'rgba(59,130,246,0.1)' }] },
        options: { plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } }
      });
    }
    barChart('skillsChart', ${chartData(skillFreq)}, '#06b6d4');
    barChart('companiesChart', ${chartData(companyFreq, 10)}, '#3b82f6');
    ${tagFreq.length > 0 ? `barChart('tagsChart', ${chartData(tagFreq, 10)}, '#a855f7');` : ''}
    lineChart('timelineChart', ${chartData(timeline, 12)});
  </script>
</body>
</html>`;
}
