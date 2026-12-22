import { load } from "cheerio";
import type { ChapterData, ChapterMetadata } from "../../core/models/chapter";

/**
 * Convert the Bible Online chapter markup into the project's chapter contract.
 *
 * @param {string} html - HTML returned by the chapter page.
 * @param {{ translation: { id: string, name: string }, book: { id: string, name: string, order: number }, chapter: number }} metadata
 * @returns {{ schemaVersion: number, translation: object, book: object, chapter: number, verses: Array<{ number: number, text: string }> }}
 */
export function extractChapter(
  html: string,
  { translation, book, chapter }: ChapterMetadata,
): ChapterData {
  if (typeof html !== "string" || html.trim() === "") {
    throw new TypeError("Chapter HTML must be a non-empty string.");
  }

  if (!translation?.id || !translation?.name) {
    throw new TypeError("Translation metadata must include id and name.");
  }

  if (
    !book?.id ||
    !book?.name ||
    !Number.isInteger(book?.order) ||
    book.order < 1
  ) {
    throw new TypeError(
      "Book metadata must include id, name, and a positive order.",
    );
  }

  if (!Number.isInteger(chapter) || chapter < 1) {
    throw new TypeError("Chapter number must be a positive integer.");
  }

  const $ = load(html);
  const verseMarkers = $("[data-fragment-id] [data-vn]");

  if (verseMarkers.length === 0) {
    throw new Error("No numbered verses found in chapter HTML.");
  }

  const verses = verseMarkers
    .map((_, marker) => {
      const verseMarker = $(marker);
      const number = Number.parseInt(verseMarker.text(), 10);
      const text = verseMarker
        .nextUntil("[data-vn]")
        .map((__, node) => {
          const content = $(node).clone();
          content.find("[data-vb]").remove();
          return content.text();
        })
        .get()
        .join("")
        .replace(/\s+/gu, " ")
        .trim();

      if (!Number.isInteger(number) || number < 1 || text === "") {
        throw new Error("Chapter HTML contains an invalid numbered verse.");
      }

      return { number, text };
    })
    .get();

  return {
    schemaVersion: 1,
    translation: { id: translation.id, name: translation.name },
    book: { id: book.id, name: book.name, order: book.order },
    chapter,
    verses,
  };
}
