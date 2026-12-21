import type { ChapterData, ChapterMetadata } from '../models/chapter.ts';
import type { ChapterRepository } from '../ports/chapter-repository.ts';
import type { ChapterSource } from '../ports/chapter-source.ts';
import { validateChapter } from '../models/validate-chapter.ts';

export interface CrawlChapterInput {
  url: string | URL;
  metadata: ChapterMetadata;
  source: ChapterSource;
  repository: ChapterRepository;
}

export async function crawlChapter({ url, metadata, source, repository }: CrawlChapterInput): Promise<ChapterData> {
  const chapter = await source.fetchChapter(url, metadata);
  validateChapter(chapter);
  await repository.save(chapter);
  return chapter;
}
