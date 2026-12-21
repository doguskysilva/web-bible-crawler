import { extractChapter } from './extract-chapter.mjs';
import { fetchChapter } from './fetch-chapter.mjs';
import { saveChapter } from './save-chapter.mjs';

/**
 * Fetch, extract, and save one chapter.
 *
 * @param {{ url: string | URL, metadata: object, outputDirectory?: string, fetchImpl?: typeof fetch }} options
 * @returns {Promise<{ chapter: object, outputPath: string }>}
 */
export async function crawlChapter({
  url,
  metadata,
  outputDirectory = 'data',
  fetchImpl = globalThis.fetch,
}) {
  const html = await fetchChapter(url, { fetchImpl });
  const chapter = extractChapter(html, metadata);
  const outputPath = await saveChapter(chapter, { outputDirectory });

  return { chapter, outputPath };
}
