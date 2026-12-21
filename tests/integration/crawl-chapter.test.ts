import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { crawlChapter } from '../../src/bible/crawl-chapter.js';

const html = await readFile(new URL('../fixtures/leviticus-1.html', import.meta.url), 'utf8');
const metadata = {
  translation: { id: 'acf', name: 'Almeida Corrigida Fiel' },
  book: { id: 'leviticus', name: 'Levítico', order: 3 },
  chapter: 1,
};

let outputDirectory: string | undefined;

afterEach(async () => {
  if (outputDirectory) await rm(outputDirectory, { recursive: true, force: true });
  outputDirectory = undefined;
});

describe('crawlChapter integration', () => {
  it('fetches a chapter, extracts its verses, and saves the JSON file', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'web-bible-crawler-'));
    outputDirectory = directory;
    const fetchImpl = vi.fn().mockResolvedValue(new Response(html, { status: 200 }));

    const result = await crawlChapter({
      url: 'https://www.bibliaonline.com.br/acf/lv/1',
      metadata,
      outputDirectory: directory,
      fetchImpl,
    });

    expect(result.outputPath).toBe(join(directory, 'acf', 'leviticus', '001.json'));
    expect(JSON.parse(await readFile(result.outputPath, 'utf8'))).toEqual(result.chapter);
    expect(result.chapter.verses).toHaveLength(2);
    expect(fetchImpl).toHaveBeenCalledOnce();
  });

  it('propagates a failed HTTP response without writing a chapter file', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'web-bible-crawler-'));
    outputDirectory = directory;
    const fetchImpl = vi.fn().mockResolvedValue(new Response('Not found', { status: 404 }));

    await expect(crawlChapter({
      url: 'https://www.bibliaonline.com.br/acf/lv/99',
      metadata,
      outputDirectory: directory,
      fetchImpl,
    })).rejects.toThrow('HTTP 404');

    await expect(readFile(join(directory, 'acf', 'leviticus', '099.json'), 'utf8'))
      .rejects.toThrow();
  });
});
