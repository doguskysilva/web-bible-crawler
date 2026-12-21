import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { extractChapter } from '../../src/bible/extract-chapter.mjs';

const html = readFileSync(new URL('../fixtures/leviticus-1.html', import.meta.url), 'utf8');
const metadata = {
  translation: { id: 'acf', name: 'Almeida Corrigida Fiel' },
  book: { id: 'leviticus', name: 'Levítico', order: 3 },
  chapter: 1,
};

describe('extractChapter', () => {
  it('extracts numbered verses and returns the chapter data contract', () => {
    const chapter = extractChapter(html, metadata);

    expect(chapter).toEqual({
      schemaVersion: 1,
      translation: { id: 'acf', name: 'Almeida Corrigida Fiel' },
      book: { id: 'leviticus', name: 'Levítico', order: 3 },
      chapter: 1,
      verses: [
        { number: 1, text: 'E chamou o Senhor a Moisés,' },
        { number: 2, text: 'Fala aos filhos de Israel' },
      ],
    });
  });

  it('rejects HTML that contains no numbered verses', () => {
    expect(() => extractChapter('<html><body><p>Nothing to extract</p></body></html>', metadata))
      .toThrow('No numbered verses found');
  });

  it('rejects invalid chapter numbers', () => {
    expect(() => extractChapter(html, { ...metadata, chapter: 0 }))
      .toThrow('positive integer');
  });
});
