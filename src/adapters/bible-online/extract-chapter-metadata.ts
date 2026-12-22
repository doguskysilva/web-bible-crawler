import { load } from "cheerio";
import type { ChapterMetadata } from "../../core/models/chapter";

export function extractChapterMetadata(
  html: string,
  url: string | URL,
  bookOrder: number,
): ChapterMetadata {
  if (!Number.isInteger(bookOrder) || bookOrder < 1) {
    throw new TypeError("Book order must be a positive integer.");
  }

  const pageUrl = url instanceof URL ? url : new URL(url);
  const path = pageUrl.pathname
    .split("/")
    .filter(Boolean)
    .map(decodeURIComponent);
  const [urlTranslationId, bookId, urlChapter] = path;
  const chapter = Number(urlChapter);
  const $ = load(html);
  const chapterRoot = $("[data-fragment-root][data-fragment-id]").first();
  const fragmentId = chapterRoot.attr("data-fragment-id") ?? "";
  const fragment = /^([^:]+):(.+)\.(\d+)$/u.exec(fragmentId);
  const translationName = chapterRoot.closest("article").attr("aria-label");

  if (
    path.length !== 3 ||
    !urlTranslationId ||
    !bookId ||
    !Number.isInteger(chapter) ||
    chapter < 1 ||
    !fragment ||
    !translationName ||
    fragment[1] !== urlTranslationId ||
    Number(fragment[3]) !== chapter
  ) {
    throw new TypeError("Chapter page metadata does not match its URL.");
  }

  return {
    translation: { id: urlTranslationId, name: translationName.trim() },
    book: { id: bookId, name: fragment[2]!, order: bookOrder },
    chapter,
  };
}
