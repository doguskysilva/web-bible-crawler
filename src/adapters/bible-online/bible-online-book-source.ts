import type {
  BookCatalogEntry,
  DiscoveredBook,
} from "../../core/models/book-discovery";
import type { BookSource } from "../../core/ports/book-source";
import { extractChapter } from "./extract-chapter";
import { extractChapterMetadata } from "./extract-chapter-metadata";
import { extractBookCatalogEntry } from "./extract-book-catalog";
import { fetchChapter, type FetchImplementation } from "./fetch-chapter";

const BIBLE_ONLINE_ORIGIN = "https://www.bibliaonline.com.br";

function chapterUrls(translationId: string, book: BookCatalogEntry): string[] {
  return Array.from(
    { length: book.chapterCount },
    (_, index) =>
      new URL(
        `/${encodeURIComponent(translationId)}/${encodeURIComponent(book.id)}/${index + 1}`,
        BIBLE_ONLINE_ORIGIN,
      ).href,
  );
}

export class BibleOnlineBookSource implements BookSource {
  constructor(
    private readonly fetchImpl: FetchImplementation = globalThis.fetch,
  ) {}

  async discoverBook(
    translationId: string,
    bookName: string,
  ): Promise<DiscoveredBook> {
    const normalizedTranslationId = translationId
      .trim()
      .toLocaleLowerCase("en-US");
    if (!/^[a-z0-9.-]+$/u.test(normalizedTranslationId)) {
      throw new TypeError("Translation ID must identify a single translation.");
    }

    const catalogUrl = new URL(
      `/${encodeURIComponent(normalizedTranslationId)}/livros`,
      BIBLE_ONLINE_ORIGIN,
    );
    const catalogHtml = await fetchChapter(catalogUrl, {
      fetchImpl: this.fetchImpl,
    });
    const book = extractBookCatalogEntry(
      catalogHtml,
      normalizedTranslationId,
      bookName,
    );
    const urls = chapterUrls(normalizedTranslationId, book);
    const firstChapterHtml = await fetchChapter(urls[0]!, {
      fetchImpl: this.fetchImpl,
    });
    const metadata = extractChapterMetadata(
      firstChapterHtml,
      urls[0]!,
      book.order,
    );

    if (metadata.book.id !== book.id || metadata.book.name !== book.name) {
      throw new Error("Book catalog metadata does not match chapter one.");
    }

    return {
      translation: metadata.translation,
      book: metadata.book,
      chapterCount: book.chapterCount,
      chapterUrls: urls,
      firstChapter: extractChapter(firstChapterHtml, metadata),
    };
  }
}
