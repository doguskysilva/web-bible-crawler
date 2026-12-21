import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { crawlChapter } from '../../src/bible/crawl-chapter.mjs';

const html = await readFile(new URL('../fixtures/leviticus-1.html', import.meta.url), 'utf8');
const metadata = {
  translation: { id: 'acf', name: 'Almeida Corrigida Fiel' },
  book: { id: 'leviticus', name: 'Levítico', order: 3 },
  chapter: 1,
};

let outputDirectory;

afterEach(async () => {
  if (outputDirectory) await rm(outputDirectory, { recursive: true, force: true });
  outputDirectory = undefined;
});

describe('crawlChapter integration', () => {
  it('fetches a chapter, extracts its verses, and saves the JSON file', async () => {
    outputDirectory = await mkdtemp(join(tmpdir(), 'web-bible-crawler-'));
    const fetchImpl = vi.fn().mockResolvedValue(new Response(html, { status: 200 }));

    const result = await crawlChapter({
      url: 'https://www.bibliaonline.com.br/acf/lv/1',
      metadata,
      outputDirectory,
      fetchImpl,
    });

    expect(result.outputPath).toBe(join(outputDirectory, 'acf', 'leviticus', '001.json'));
    expect(JSON.parse(await readFile(result.outputPath, 'utf8'))).toEqual(result.chapter);
    expect(result.chapter.verses).toHaveLength(2);
    expect(fetchImpl).toHaveBeenCalledOnce();
  });
});
