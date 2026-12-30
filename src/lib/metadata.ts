import { z } from 'zod';
import { normalizeName, numericIssue, type ParsedComicName } from '@/lib/comic-parser';

export type MetadataMatch = {
  provider: 'comicvine' | 'metron';
  externalId: string;
  title: string;
  seriesTitle: string;
  issueNumber: string | null;
  publisher: string | null;
  releaseDate: Date | null;
  coverImage: string | null;
  description: string | null;
  score: number;
  needsReview: boolean;
  sourceUrl: string | null;
};

type JsonRecord = Record<string, unknown>;
type Provider = MetadataMatch['provider'];
type ProviderError = Error & { status?: number; retryAfter?: number };

const envelopeSchema = z.object({
  results: z.union([z.array(z.record(z.unknown())), z.record(z.unknown())]),
}).passthrough();

function record(value: unknown): JsonRecord {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as JsonRecord : {};
}
function text(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : typeof value === 'number' ? String(value) : null;
}
function nestedText(value: unknown, key: string): string | null {
  return text(record(value)[key]);
}
function httpsUrl(value: unknown): string | null {
  const candidate = text(value);
  if (!candidate) return null;
  try {
    const url = new URL(candidate);
    return url.protocol === 'https:' ? url.toString() : null;
  } catch { return null; }
}
function imageUrl(value: unknown): string | null {
  if (typeof value === 'string') return httpsUrl(value);
  const image = record(value);
  return httpsUrl(image.original_url) ?? httpsUrl(image.super_url) ?? httpsUrl(image.medium_url) ??
    httpsUrl(image.small_url) ?? httpsUrl(image.thumb_url) ?? httpsUrl(image.url);
}
function dateValue(value: unknown): Date | null {
  const candidate = text(value);
  if (!candidate) return null;
  const date = new Date(candidate);
  return Number.isNaN(date.getTime()) ? null : date;
}
function sleep(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

// Requests are serialized per provider. Metron's published burst limit is 20/minute;
// Comic Vine's published hourly ceiling is 200 requests/resource, with velocity detection.
const providerChains = new Map<Provider, Promise<unknown>>();
const lastRequestAt = new Map<Provider, number>();
const comicVineRequestTimes: number[] = [];

async function pacedProviderRequest<T>(provider: Provider, operation: () => Promise<T>): Promise<T> {
  const run = async () => {
    const minimumInterval = provider === 'metron' ? 3_100 : 18_000;
    const elapsed = Date.now() - (lastRequestAt.get(provider) ?? 0);
    if (elapsed < minimumInterval) await sleep(minimumInterval - elapsed);
    if (provider === 'comicvine') {
      const hourAgo = Date.now() - 3_600_000;
      while (comicVineRequestTimes.length && comicVineRequestTimes[0] < hourAgo) comicVineRequestTimes.shift();
      if (comicVineRequestTimes.length >= 200) {
        await sleep(Math.max(0, comicVineRequestTimes[0] + 3_600_000 - Date.now()));
      }
    }
    lastRequestAt.set(provider, Date.now());
    if (provider === 'comicvine') comicVineRequestTimes.push(Date.now());
    return operation();
  };
  const previous = providerChains.get(provider) ?? Promise.resolve();
  const result = previous.then(run, run);
  providerChains.set(provider, result.catch(() => undefined));
  return result as Promise<T>;
}

async function fetchJson(url: URL, init: RequestInit = {}): Promise<JsonRecord> {
  const response = await fetch(url, {
    ...init,
    headers: { Accept: 'application/json', ...init.headers },
    cache: 'no-store',
    signal: AbortSignal.timeout(12_000),
  });
  if (!response.ok) {
    const error = new Error(`Metadata provider returned ${response.status}.`) as ProviderError;
    error.status = response.status;
    error.retryAfter = Number(response.headers.get('Retry-After') ?? 0) || undefined;
    throw error;
  }
  return await response.json() as JsonRecord;
}

async function fetchProviderJson(provider: Provider, url: URL, init: RequestInit = {}): Promise<JsonRecord> {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      return await pacedProviderRequest(provider, () => fetchJson(url, init));
    } catch (error) {
      const providerError = error as ProviderError;
      if (providerError.status === 429 && attempt === 0) {
        await sleep(Math.max(1, providerError.retryAfter ?? 60) * 1000);
        continue;
      }
      throw error;
    }
  }
  throw new Error('Metadata provider request failed.');
}

function scoreCandidate(parsed: ParsedComicName, candidate: {
  series: string | null;
  issue: string | null;
  publisher: string | null;
}, expectedPublisher: string | null): number {
  const expectedSeries = normalizeName(parsed.seriesName);
  const actualSeries = normalizeName(candidate.series);
  let score = 0;
  if (expectedSeries && actualSeries === expectedSeries) score += 50;
  else if (expectedSeries && actualSeries && (actualSeries.includes(expectedSeries) || expectedSeries.includes(actualSeries))) score += 28;
  const expectedIssue = numericIssue(parsed.issueNumber);
  const actualIssue = numericIssue(candidate.issue);
  if (expectedIssue !== null && actualIssue === expectedIssue) score += 35;
  else if (parsed.issueNumber && candidate.issue?.toLowerCase() === parsed.issueNumber.toLowerCase()) score += 35;
  if (expectedPublisher && candidate.publisher) {
    if (normalizeName(expectedPublisher) === normalizeName(candidate.publisher)) score += 15;
  }
  return score;
}

function chooseBest(parsed: ParsedComicName, candidates: MetadataMatch[], expectedPublisher: string | null): MetadataMatch | null {
  if (!candidates.length) return null;
  const ranked = candidates.map((candidate) => ({
    ...candidate,
    score: scoreCandidate(parsed, {
      series: candidate.seriesTitle,
      issue: candidate.issueNumber,
      publisher: candidate.publisher,
    }, expectedPublisher),
  })).sort((a, b) => b.score - a.score);
  const best = ranked[0];
  const tied = ranked[1] && ranked[1].score === best.score;
  return {
    ...best,
    needsReview: best.score < 65 || Boolean(tied) || (!parsed.issueNumber && best.score < 80),
  };
}

async function searchComicVine(parsed: ParsedComicName, publisher: string | null): Promise<MetadataMatch | null> {
  const apiKey = process.env.COMICVINE_API_KEY;
  if (!apiKey) return null;
  const url = new URL('https://comicvine.gamespot.com/api/search/');
  url.searchParams.set('api_key', apiKey);
  url.searchParams.set('format', 'json');
  url.searchParams.set('resources', 'issue');
  url.searchParams.set('query', [parsed.seriesName, parsed.issueNumber ? `#${parsed.issueNumber}` : ''].filter(Boolean).join(' '));
  url.searchParams.set('limit', '10');
  url.searchParams.set('field_list', 'id,name,issue_number,cover_image,image,volume,store_date,publisher');
  const payload = envelopeSchema.parse(await fetchProviderJson('comicvine', url));
  const rows = Array.isArray(payload.results) ? payload.results : [payload.results];
  const candidates = rows.map((row): MetadataMatch => {
    const volume = record(row.volume);
    const publisherRecord = record(row.publisher);
    const image = record(row.image);
    return {
      provider: 'comicvine',
      externalId: text(row.id) ?? '',
      title: text(row.name) ?? parsed.title,
      seriesTitle: nestedText(row.volume, 'name') ?? text(volume.name) ?? parsed.seriesName,
      issueNumber: text(row.issue_number),
      publisher: text(publisherRecord.name),
      releaseDate: dateValue(row.store_date),
      coverImage: httpsUrl(row.cover_image) ?? imageUrl(row.image) ?? imageUrl(image),
      description: null,
      score: 0,
      needsReview: false,
      sourceUrl: text(row.site_detail_url),
    };
  }).filter((candidate) => candidate.externalId);
  return chooseBest(parsed, candidates, publisher);
}

async function searchMetron(parsed: ParsedComicName, publisher: string | null): Promise<MetadataMatch | null> {
  const token = process.env.METRON_API_TOKEN || process.env.METRON_API_KEY;
  if (!token) return null;
  const url = new URL('https://metron.cloud/api/issue/');
  url.searchParams.set('series_name', parsed.seriesName);
  if (parsed.issueNumber) url.searchParams.set('number', parsed.issueNumber);
  url.searchParams.set('page_size', '10');
  const payload = envelopeSchema.parse(await fetchProviderJson('metron', url, {
    headers: { Authorization: `Bearer ${token}` },
  }));
  const rows = Array.isArray(payload.results) ? payload.results : [payload.results];
  const candidates = rows.map((row): MetadataMatch => {
    const series = record(row.series);
    const publisherRecord = record(row.publisher);
    const image = record(row.image);
    return {
      provider: 'metron',
      externalId: text(row.id) ?? '',
      title: text(row.name) ?? parsed.title,
      seriesTitle: text(row.series_name) ?? nestedText(row.series, 'name') ?? text(series.name) ?? parsed.seriesName,
      issueNumber: text(row.number) ?? text(row.issue_number),
      publisher: text(row.publisher_name) ?? nestedText(row.publisher, 'name') ?? text(publisherRecord.name),
      releaseDate: dateValue(row.store_date) ?? dateValue(row.cover_date),
      coverImage: httpsUrl(row.cover_url) ?? httpsUrl(row.image_url) ?? httpsUrl(row.cover_image) ?? imageUrl(row.image) ?? imageUrl(image),
      description: text(row.description) ?? text(row.desc),
      score: 0,
      needsReview: false,
      sourceUrl: text(row.url),
    };
  }).filter((candidate) => candidate.externalId);
  return chooseBest(parsed, candidates, publisher);
}

/** Discover metadata only when a provider is explicitly configured. */
export async function discoverMetadata(parsed: ParsedComicName, publisher: string | null = null): Promise<MetadataMatch | null> {
  if (process.env.METRON_API_TOKEN || process.env.METRON_API_KEY) {
    try {
      const match = await searchMetron(parsed, publisher);
      if (match) return match;
    } catch (error) {
      console.error('Metron metadata lookup failed:', error instanceof Error ? error.message : 'Unknown error');
    }
  }
  if (process.env.COMICVINE_API_KEY) {
    try {
      return await searchComicVine(parsed, publisher);
    } catch (error) {
      console.error('Comic Vine metadata lookup failed:', error instanceof Error ? error.message : 'Unknown error');
    }
  }
  return null;
}

export function metadataAttribution(provider: string | null): string | null {
  if (provider === 'metron') return 'Comic data from Metron · CC BY-SA 4.0';
  if (provider === 'comicvine') return 'Metadata and images from Comic Vine · attribution required';
  return null;
}
