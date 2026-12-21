import type { ChapterData } from '../models/chapter.ts';

export interface ChapterRepository {
  save(chapter: ChapterData): Promise<void>;
}
