import { load } from "cheerio";
import type { BookCatalogEntry } from "../../core/models/book-discovery";

const BIBLE_ONLINE_ORIGIN = "https://www.bibliaonline.com.br";

function normalize(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLocaleLowerCase("pt-BR")
    .replace(/[^\p{Letter}\p{Number}]/gu, "");
}

export function extractBookCatalogEntry(
  html: string,
  translationId: string,
  query: string,
): BookCatalogEntry {
  if (!html.trim()) throw new TypeError("Book catalog HTML must not be empty.");
  if (!query.trim()) throw new TypeError("Book name must not be empty.");

  const $ = load(html);
  const entries = $("main a[href]")
    .map((_, anchor) => {
      const link = $(anchor);
      const href = link.attr("href");
      if (!href) return null;

      const segments = new URL(href, BIBLE_ONLINE_ORIGIN).pathname
        .split("/")
        .filter(Boolean)
        .map(decodeURIComponent);
      if (segments.length !== 2 || segments[0] !== translationId) return null;

      const label = link.text().replace(/\s+/gu, " ").trim();
      const match = /^(?<name>.+?)\s+(?<chapterCount>\d+)$/u.exec(label);
      if (!match?.groups) return null;

      const chapterCount = Number(match.groups.chapterCount);
      if (!Number.isInteger(chapterCount) || chapterCount < 1) return null;

      return {
        id: segments[1]!,
        name: match.groups.name!,
        chapterCount,
      };
    })
    .get()
    .filter((entry): entry is Omit<BookCatalogEntry, "order"> => entry !== null)
    .map((entry, index) => ({ ...entry, order: index + 1 }));

  const normalizedQuery = normalize(query);
  const matches = entries.filter(
    (entry) =>
      normalize(entry.id) === normalizedQuery ||
      normalize(entry.name) === normalizedQuery,
  );

  if (matches.length === 0) {
    throw new Error(
      `Book "${query}" was not found in translation "${translationId}".`,
    );
  }
  if (matches.length > 1) {
    const names = matches
      .map((entry) => `${entry.name} (${entry.id})`)
      .join(", ");
    throw new Error(`Book "${query}" is ambiguous: ${names}.`);
  }

  return matches[0]!;
}
