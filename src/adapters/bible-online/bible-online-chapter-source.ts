import type { ChapterData, ChapterMetadata } from '../../core/models/chapter.ts';
import type { ChapterSource } from '../../core/ports/chapter-source.ts';
import { extractChapter } from './extract-chapter.ts';
import { fetchChapter } from './fetch-chapter.ts';

export class BibleOnlineChapterSource implements ChapterSource {
  constructor(private readonly fetchImpl: typeof fetch = globalThis.fetch) {}

  async fetchChapter(url: string | URL, metadata: ChapterMetadata): Promise<ChapterData> {
    const html = await fetchChapter(url, { fetchImpl: this.fetchImpl });
    return extractChapter(html, metadata);
  }
}
