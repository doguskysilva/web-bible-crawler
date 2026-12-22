import type { ChapterData } from "./chapter";

export function validateChapter(chapter: ChapterData): void {
  if (!chapter.translation.id.trim() || !chapter.translation.name.trim()) {
    throw new TypeError("Translation metadata must include id and name.");
  }
  if (
    !chapter.book.id.trim() ||
    !chapter.book.name.trim() ||
    !Number.isInteger(chapter.book.order) ||
    chapter.book.order < 1
  ) {
    throw new TypeError(
      "Book metadata must include id, name, and a positive order.",
    );
  }
  if (!Number.isInteger(chapter.chapter) || chapter.chapter < 1) {
    throw new TypeError("Chapter number must be a positive integer.");
  }
  if (!Array.isArray(chapter.verses) || chapter.verses.length === 0) {
    throw new TypeError("A chapter must include at least one verse.");
  }

  const verseNumbers = new Set<number>();
  for (const verse of chapter.verses) {
    if (
      !Number.isInteger(verse.number) ||
      verse.number < 1 ||
      !verse.text.trim() ||
      verseNumbers.has(verse.number)
    ) {
      throw new TypeError(
        "Chapter verses must have unique positive numbers and non-empty text.",
      );
    }
    verseNumbers.add(verse.number);
  }
}
