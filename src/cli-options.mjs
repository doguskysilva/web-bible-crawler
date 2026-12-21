import { parseArgs } from 'node:util';

const options = {
  url: { type: 'string' },
  translation: { type: 'string' },
  'translation-name': { type: 'string' },
  book: { type: 'string' },
  'book-name': { type: 'string' },
  'book-order': { type: 'string' },
  output: { type: 'string' },
  help: { type: 'boolean', short: 'h' },
};

export const CLI_USAGE = `Usage:
  npm run crawl -- --url <chapter-url> --translation <id> --translation-name <name> \\
    --book <id> --book-name <name> --book-order <number> [--output <directory>]

The chapter number is read from the final URL path segment. Output defaults to ./data.`;

export function parseChapterOptions(args) {
  const { values, positionals } = parseArgs({ args, options, strict: true });

  if (positionals.length > 0) {
    throw new TypeError('Positional arguments are not supported; use the named options.');
  }

  if (values.help) return { help: true };

  const requiredOptions = [
    ['url', values.url],
    ['translation', values.translation],
    ['translation-name', values['translation-name']],
    ['book', values.book],
    ['book-name', values['book-name']],
    ['book-order', values['book-order']],
  ];

  for (const [name, value] of requiredOptions) {
    if (typeof value !== 'string' || value.trim() === '') {
      throw new TypeError(`Missing required option --${name}.`);
    }
  }

  const chapterUrl = new URL(values.url);
  if (!['http:', 'https:'].includes(chapterUrl.protocol)) {
    throw new TypeError('The chapter URL must use HTTP or HTTPS.');
  }

  const chapter = Number(chapterUrl.pathname.split('/').filter(Boolean).at(-1));
  const bookOrder = Number(values['book-order']);

  if (!Number.isInteger(chapter) || chapter < 1) {
    throw new TypeError('The chapter URL must end with a positive chapter number.');
  }

  if (!Number.isInteger(bookOrder) || bookOrder < 1) {
    throw new TypeError('--book-order must be a positive integer.');
  }

  return {
    url: values.url,
    metadata: {
      translation: { id: values.translation, name: values['translation-name'] },
      book: { id: values.book, name: values['book-name'], order: bookOrder },
      chapter,
    },
    outputDirectory: values.output ?? 'data',
  };
}
