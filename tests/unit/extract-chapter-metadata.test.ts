import { describe, expect, it } from "bun:test";
import { extractChapterMetadata } from "../../src/adapters/bible-online/extract-chapter-metadata";

const html = await Bun.file(
  new URL("../fixtures/joel-1.html", import.meta.url),
).text();

describe("extractChapterMetadata", () => {
  it("extracts translation and book metadata from chapter one", () => {
    expect(
      extractChapterMetadata(
        html,
        "https://www.bibliaonline.com.br/acf/jl/1",
        29,
      ),
    ).toEqual({
      translation: { id: "acf", name: "Almeida Corrigida Fiel" },
      book: { id: "jl", name: "Joel", order: 29 },
      chapter: 1,
    });
  });

  it("rejects a mismatch between the requested chapter URL and page metadata", () => {
    expect(() =>
      extractChapterMetadata(
        html,
        "https://www.bibliaonline.com.br/acf/jl/2",
        29,
      ),
    ).toThrow("Chapter page metadata does not match its URL.");
  });
});
