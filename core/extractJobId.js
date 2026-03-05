const URL_PATTERNS = [
  // BDJobs: /jobs/details/1436685
  { pattern: /\/jobs\/details\/(\d+)/, source: 'bdjobs' },
  // LinkedIn: /jobs/view/1234567890
  { pattern: /\/jobs\/view\/(\d+)/, source: 'linkedin' }
];

export function extractJobId(urlString) {
  try {
    const url = new URL(urlString);
    for (const { pattern } of URL_PATTERNS) {
      const match = url.pathname.match(pattern);
      if (match?.[1]) return match[1];
    }
    // Fallback: check query params
    const currentJobId = url.searchParams.get('currentJobId');
    if (currentJobId) return currentJobId;
    return null;
  } catch {
    return null;
  }
}
