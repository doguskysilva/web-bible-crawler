import type { Book, ChapterData, Translation } from "./chapter";

export interface BookCatalogEntry {
  id: string;
  name: string;
  order: number;
  chapterCount: number;
}

export interface DiscoveredBook {
  translation: Translation;
  book: Book;
  chapterCount: number;
  chapterUrls: string[];
  firstChapter: ChapterData;
}

export interface CrawlBookResult {
  translation: Translation;
  book: Book;
  chapterCount: number;
  chaptersSaved: number;
}
