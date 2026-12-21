import { describe, expect, it } from 'vitest';
import { normalizeChapterOptions, positiveInteger } from '../../src/cli-options.js';

const complete = {
  url: 'https://www.bibliaonline.com.br/acf/lv/1',
  translation: 'acf',
  translationName: 'Almeida Corrigida Fiel',
  book: 'leviticus',
  bookName: 'Levítico',
  bookOrder: '3',
};

describe('normalizeChapterOptions', () => {
  it('builds metadata and defaults output', () => {
    expect(normalizeChapterOptions(complete)).toEqual({
      url: complete.url,
      metadata: {
        translation: { id: 'acf', name: 'Almeida Corrigida Fiel' },
        book: { id: 'leviticus', name: 'Levítico', order: 3 },
        chapter: 1,
      },
      outputDirectory: 'data',
    });
  });

  it('rejects unsupported URL protocols and malformed chapter paths', () => {
    expect(() => normalizeChapterOptions({ ...complete, url: 'file:///tmp/1' }))
      .toThrow('must use HTTP or HTTPS');
    expect(() => normalizeChapterOptions({ ...complete, url: 'https://example.org/book' }))
      .toThrow('must end with a positive chapter number');
  });

  it('requires all metadata and validates the book order', () => {
    expect(() => normalizeChapterOptions({ ...complete, bookOrder: undefined }))
      .toThrow('Missing required value: book order');
    expect(() => positiveInteger('1.5')).toThrow('positive integer');
  });
});
