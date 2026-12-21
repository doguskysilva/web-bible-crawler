import { describe, expect, it } from 'vitest';
import { parseChapterOptions } from '../../src/cli-options.js';

describe('parseChapterOptions', () => {
  it('builds chapter metadata from the URL and named options', () => {
    expect(parseChapterOptions([
      '--url', 'https://www.bibliaonline.com.br/acf/lv/1',
      '--translation', 'acf',
      '--translation-name', 'Almeida Corrigida Fiel',
      '--book', 'leviticus',
      '--book-name', 'Levítico',
      '--book-order', '3',
    ])).toEqual({
      url: 'https://www.bibliaonline.com.br/acf/lv/1',
      metadata: {
        translation: { id: 'acf', name: 'Almeida Corrigida Fiel' },
        book: { id: 'leviticus', name: 'Levítico', order: 3 },
        chapter: 1,
      },
      outputDirectory: 'data',
    });
  });

  it('rejects URLs without a numeric chapter at the end', () => {
    expect(() => parseChapterOptions([
      '--url', 'https://www.bibliaonline.com.br/acf/lv',
      '--translation', 'acf',
      '--translation-name', 'Almeida Corrigida Fiel',
      '--book', 'leviticus',
      '--book-name', 'Levítico',
      '--book-order', '3',
    ])).toThrow('must end with a positive chapter number');
  });

  it('rejects missing required metadata and invalid book order', () => {
    const args = [
      '--url', 'https://www.bibliaonline.com.br/acf/lv/1',
      '--translation', 'acf',
      '--translation-name', 'Almeida Corrigida Fiel',
      '--book', 'leviticus',
      '--book-name', 'Levítico',
      '--book-order', '0',
    ];

    expect(() => parseChapterOptions(args)).toThrow('--book-order must be a positive integer');
    expect(() => parseChapterOptions(args.slice(0, -2))).toThrow('Missing required option --book-order');
  });
});
