import type { ChapterMetadata } from "./core/models/chapter";

export interface RawChapterCliOptions {
  url?: string;
  translation?: string;
  translationName?: string;
  book?: string;
  bookName?: string;
  bookOrder?: string | number;
  output?: string;
  storage?: string;
  database?: string;
}

export interface ChapterCliOptions {
  url: string;
  metadata: ChapterMetadata;
  outputDirectory: string;
  databasePath: string;
  storage: "file" | "sqlite";
}

export interface BookCliOptions {
  bookQuery: string;
  translationId: string;
  outputDirectory: string;
  databasePath: string;
  storage: "file" | "sqlite";
}

export function positiveInteger(value: string): number {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 1) {
    throw new TypeError("Book order must be a positive integer.");
  }
  return parsed;
}

function required(value: string | undefined, name: string): string {
  if (!value?.trim()) throw new TypeError(`Missing required value: ${name}.`);
  return value.trim();
}

export function normalizeChapterOptions(
  raw: RawChapterCliOptions,
): ChapterCliOptions {
  const url = required(raw.url, "chapter URL");
  const translationId = required(raw.translation, "translation ID");
  const translationName = required(raw.translationName, "translation name");
  const bookId = required(raw.book, "book ID");
  const bookName = required(raw.bookName, "book name");
  const bookOrder =
    typeof raw.bookOrder === "number"
      ? positiveInteger(String(raw.bookOrder))
      : positiveInteger(required(raw.bookOrder, "book order"));
  const storage = raw.storage ?? "file";
  if (storage !== "file" && storage !== "sqlite") {
    throw new TypeError('Storage must be either "file" or "sqlite".');
  }

  let chapterUrl: URL;
  try {
    chapterUrl = new URL(url);
  } catch {
    throw new TypeError("The chapter URL must be a valid HTTP or HTTPS URL.");
  }
  if (!["http:", "https:"].includes(chapterUrl.protocol)) {
    throw new TypeError("The chapter URL must use HTTP or HTTPS.");
  }

  const chapter = Number(chapterUrl.pathname.split("/").filter(Boolean).at(-1));
  if (!Number.isInteger(chapter) || chapter < 1) {
    throw new TypeError(
      "The chapter URL must end with a positive chapter number.",
    );
  }

  return {
    url,
    metadata: {
      translation: { id: translationId, name: translationName },
      book: { id: bookId, name: bookName, order: bookOrder },
      chapter,
    },
    outputDirectory: raw.output?.trim() || "data",
    databasePath: raw.database?.trim() || "data/bible.sqlite",
    storage,
  };
}

export function normalizeBookOptions(
  raw: RawChapterCliOptions,
): BookCliOptions {
  const bookQuery = required(raw.book, "book name");
  const translationId =
    raw.translation?.trim().toLocaleLowerCase("en-US") || "acf";
  if (!/^[a-z0-9.-]+$/u.test(translationId)) {
    throw new TypeError("Translation ID must identify a single translation.");
  }

  const storage = raw.storage ?? "file";
  if (storage !== "file" && storage !== "sqlite") {
    throw new TypeError('Storage must be either "file" or "sqlite".');
  }

  return {
    bookQuery,
    translationId,
    outputDirectory: raw.output?.trim() || "data",
    databasePath: raw.database?.trim() || "data/bible.sqlite",
    storage,
  };
}
