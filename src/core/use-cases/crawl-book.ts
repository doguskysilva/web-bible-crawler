import type { CrawlBookResult, DiscoveredBook } from "../models/book-discovery";
import type { ChapterData } from "../models/chapter";
import type { BookSource } from "../ports/book-source";
import type { ChapterRepository } from "../ports/chapter-repository";
import type { ChapterSource } from "../ports/chapter-source";
import { validateChapter } from "../models/validate-chapter";

export interface CrawlBookInput {
  bookName: string;
  translationId: string;
  bookSource: BookSource;
  chapterSource: ChapterSource;
  repository: ChapterRepository;
  onChapter?: (chapter: number, total: number, data: ChapterData) => void;
}

function validateDiscovery(discovery: DiscoveredBook): void {
  if (
    !Number.isInteger(discovery.chapterCount) ||
    discovery.chapterCount < 1 ||
    discovery.chapterUrls.length !== discovery.chapterCount ||
    discovery.firstChapter.chapter !== 1
  ) {
    throw new TypeError("Book discovery returned invalid chapter metadata.");
  }
}

export async function crawlBook({
  bookName,
  translationId,
  bookSource,
  chapterSource,
  repository,
  onChapter,
}: CrawlBookInput): Promise<CrawlBookResult> {
  const discovery = await bookSource.discoverBook(translationId, bookName);
  validateDiscovery(discovery);

  for (
    let chapterNumber = 1;
    chapterNumber <= discovery.chapterCount;
    chapterNumber += 1
  ) {
    const chapter =
      chapterNumber === 1
        ? discovery.firstChapter
        : await chapterSource.fetchChapter(
            discovery.chapterUrls[chapterNumber - 1]!,
            {
              translation: discovery.translation,
              book: discovery.book,
              chapter: chapterNumber,
            },
          );

    if (
      chapter.translation.id !== discovery.translation.id ||
      chapter.book.id !== discovery.book.id ||
      chapter.chapter !== chapterNumber
    ) {
      throw new TypeError(
        "Fetched chapter does not match discovered book metadata.",
      );
    }

    validateChapter(chapter);
    await repository.save(chapter);
    onChapter?.(chapterNumber, discovery.chapterCount, chapter);
  }

  return {
    translation: discovery.translation,
    book: discovery.book,
    chapterCount: discovery.chapterCount,
    chaptersSaved: discovery.chapterCount,
  };
}
