import type { ChapterData, ChapterMetadata } from '../models/chapter.ts';

export interface ChapterSource {
  fetchChapter(url: string | URL, metadata: ChapterMetadata): Promise<ChapterData>;
}
