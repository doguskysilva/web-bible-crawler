import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import type { ChapterData } from './types.js';

const SAFE_ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u;

/**
 * Save a chapter as formatted JSON under translation/book/chapter.json.
 *
 * @param {object} chapter - A chapter value returned by extractChapter.
 * @param {{ outputDirectory?: string }} options
 * @returns {Promise<string>} Absolute path to the saved JSON file.
 */
export interface SaveChapterOptions {
  outputDirectory?: string;
}

export async function saveChapter(
  chapter: ChapterData,
  { outputDirectory = 'data' }: SaveChapterOptions = {},
): Promise<string> {
  const { translation, book, chapter: chapterNumber } = chapter;

  if (!SAFE_ID_PATTERN.test(translation?.id ?? '')) {
    throw new TypeError('Translation id must contain lowercase letters, numbers, and hyphens.');
  }

  if (!SAFE_ID_PATTERN.test(book?.id ?? '')) {
    throw new TypeError('Book id must contain lowercase letters, numbers, and hyphens.');
  }

  if (!Number.isInteger(chapterNumber) || chapterNumber < 1) {
    throw new TypeError('Chapter number must be a positive integer.');
  }

  const outputPath = resolve(
    outputDirectory,
    translation.id,
    book.id,
    `${String(chapterNumber).padStart(3, '0')}.json`,
  );

  await mkdir(dirname(outputPath), { recursive: true });
  await writeFile(outputPath, `${JSON.stringify(chapter, null, 2)}\n`, 'utf8');

  return outputPath;
}
