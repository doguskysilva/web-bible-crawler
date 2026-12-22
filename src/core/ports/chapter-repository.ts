import type { ChapterData } from "../models/chapter";

export interface ChapterRepository {
  save(chapter: ChapterData): Promise<void>;
}
