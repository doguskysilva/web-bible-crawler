import { parseArgs, type ParseArgsOptionsConfig } from 'node:util';
import type { ChapterMetadata } from './bible/types.js';

const options = {
  url: { type: 'string' },
  translation: { type: 'string' },
  'translation-name': { type: 'string' },
  book: { type: 'string' },
  'book-name': { type: 'string' },
  'book-order': { type: 'string' },
  output: { type: 'string' },
  help: { type: 'boolean', short: 'h' },
} as const satisfies ParseArgsOptionsConfig;

export const CLI_USAGE = `Usage:
  npm run crawl -- --url <chapter-url> --translation <id> --translation-name <name> \\
    --book <id> --book-name <name> --book-order <number> [--output <directory>]

The chapter number is read from the final URL path segment. Output defaults to ./data.`;

export interface ChapterCliOptions {
  url: string;
  metadata: ChapterMetadata;
  outputDirectory: string;
}

export type ParsedChapterOptions = ChapterCliOptions | { help: true };

function requiredOption(value: string | undefined, name: string): string {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new TypeError(`Missing required option --${name}.`);
  }

  return value;
}

export function parseChapterOptions(args: string[]): ParsedChapterOptions {
  const { values, positionals } = parseArgs({ args, options, strict: true });

  if (positionals.length > 0) {
    throw new TypeError('Positional arguments are not supported; use the named options.');
  }

  if (values.help) return { help: true };

  const url = requiredOption(values.url, 'url');
  const translationId = requiredOption(values.translation, 'translation');
  const translationName = requiredOption(values['translation-name'], 'translation-name');
  const bookId = requiredOption(values.book, 'book');
  const bookName = requiredOption(values['book-name'], 'book-name');
  const bookOrderInput = requiredOption(values['book-order'], 'book-order');

  const chapterUrl = new URL(url);
  if (!['http:', 'https:'].includes(chapterUrl.protocol)) {
    throw new TypeError('The chapter URL must use HTTP or HTTPS.');
  }

  const chapter = Number(chapterUrl.pathname.split('/').filter(Boolean).at(-1));
  const bookOrder = Number(bookOrderInput);

  if (!Number.isInteger(chapter) || chapter < 1) {
    throw new TypeError('The chapter URL must end with a positive chapter number.');
  }

  if (!Number.isInteger(bookOrder) || bookOrder < 1) {
    throw new TypeError('--book-order must be a positive integer.');
  }

  return {
    url,
    metadata: {
      translation: { id: translationId, name: translationName },
      book: { id: bookId, name: bookName, order: bookOrder },
      chapter,
    },
    outputDirectory: values.output ?? 'data',
  };
}
