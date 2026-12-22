import { describe, expect, it } from "bun:test";
import { extractBookCatalogEntry } from "../../src/adapters/bible-online/extract-book-catalog";

const html = await Bun.file(
  new URL("../fixtures/joel-books.html", import.meta.url),
).text();

describe("extractBookCatalogEntry", () => {
  it("resolves a book name to its source id, canonical order, and chapter count", () => {
    expect(extractBookCatalogEntry(html, "acf", "Joel")).toEqual({
      id: "jl",
      name: "Joel",
      order: 29,
      chapterCount: 3,
    });
  });

  it("accepts the source book id without requiring the display name", () => {
    expect(extractBookCatalogEntry(html, "acf", "jl")).toMatchObject({
      id: "jl",
      name: "Joel",
      chapterCount: 3,
    });
  });

  it("reports missing and ambiguous book names clearly", () => {
    expect(() => extractBookCatalogEntry(html, "acf", "Jonah")).toThrow(
      'Book "Jonah" was not found in translation "acf".',
    );
    expect(() =>
      extractBookCatalogEntry(
        '<main><a href="/acf/jo">João 21</a><a href="/acf/jo1">João 5</a></main>',
        "acf",
        "João",
      ),
    ).toThrow('Book "João" is ambiguous: João (jo), João (jo1).');
  });
});
