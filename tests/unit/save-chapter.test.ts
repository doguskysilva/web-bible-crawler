import { describe, expect, it } from 'vitest';
import { saveChapter } from '../../src/bible/save-chapter.js';

describe('saveChapter', () => {
  it('rejects IDs that could escape the output directory', async () => {
    const chapter = {
      schemaVersion: 1 as const,
      translation: { id: 'acf', name: 'Almeida Corrigida Fiel' },
      book: { id: '../outside', name: 'Levítico', order: 3 },
      chapter: 1,
      verses: [{ number: 1, text: 'Verse' }],
    };

    await expect(saveChapter(chapter, { outputDirectory: '/tmp/unused-bible-data' }))
      .rejects.toThrow('Book id must contain lowercase letters, numbers, and hyphens');
  });
});
