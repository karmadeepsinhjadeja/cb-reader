export type ParsedComicName = {
  seriesName: string;
  issueNumber: string | null;
  issueSort: number;
  title: string;
};

/** Parse common digital-comic filename conventions without relying on alphabetical order. */
export function parseComicFilename(fileName: string): ParsedComicName {
  const withoutExtension = fileName.replace(/\.pdf$/i, '').replace(/_/g, ' ').trim();
  const issuePattern = /(?:#|\bissue\b|\bvol\.?\s*)\s*(\d+(?:\.\d+)?)(?:\s*([A-Za-z]))?/i;
  const match = withoutExtension.match(issuePattern);
  if (!match || match.index === undefined) {
    return { seriesName: withoutExtension, issueNumber: null, issueSort: 0, title: withoutExtension };
  }
  const rawSeries = withoutExtension.slice(0, match.index).replace(/[\s\-–—:|]+$/g, '').trim();
  const seriesName = rawSeries || withoutExtension;
  const issueNumber = `${match[1]}${match[2] ? match[2].toUpperCase() : ''}`;
  const issueSort = Number.parseFloat(match[1]);
  return {
    seriesName,
    issueNumber,
    issueSort: Number.isFinite(issueSort) ? issueSort : 0,
    title: `${seriesName} #${issueNumber}`,
  };
}

export function normalizeName(value: string | null | undefined): string {
  return (value ?? '')
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function numericIssue(value: string | null | undefined): number | null {
  if (!value) return null;
  const match = value.match(/\d+(?:\.\d+)?/);
  if (!match) return null;
  const number = Number.parseFloat(match[0]);
  return Number.isFinite(number) ? number : null;
}
