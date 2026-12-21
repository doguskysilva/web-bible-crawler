import { extractChapter } from './extract-chapter.js';
import { fetchChapter } from './fetch-chapter.js';
import { saveChapter } from './save-chapter.js';
import type { ChapterData, ChapterMetadata } from './types.js';

/**
 * Fetch, extract, and save one chapter.
 *
 * @param {{ url: string | URL, metadata: object, outputDirectory?: string, fetchImpl?: typeof fetch }} options
 * @returns {Promise<{ chapter: object, outputPath: string }>}
 */
export interface CrawlChapterOptions {
  url: string | URL;
  metadata: ChapterMetadata;
  outputDirectory?: string;
  fetchImpl?: typeof fetch;
}

export interface CrawlChapterResult {
  chapter: ChapterData;
  outputPath: string;
}

export async function crawlChapter({
  url,
  metadata,
  outputDirectory = 'data',
  fetchImpl = globalThis.fetch,
}: CrawlChapterOptions): Promise<CrawlChapterResult> {
  const html = await fetchChapter(url, { fetchImpl });
  const chapter = extractChapter(html, metadata);
  const outputPath = await saveChapter(chapter, { outputDirectory });

  return { chapter, outputPath };
}
