import { describe, expect, it } from "bun:test";
import {
  normalizeChapterOptions,
  positiveInteger,
} from "../../src/cli-options";

const complete = {
  url: "https://www.bibliaonline.com.br/acf/lv/1",
  translation: "acf",
  translationName: "Almeida Corrigida Fiel",
  book: "leviticus",
  bookName: "Levítico",
  bookOrder: "3",
};

describe("normalizeChapterOptions", () => {
  it("builds metadata and defaults to file storage", () => {
    expect(normalizeChapterOptions(complete)).toEqual({
      url: complete.url,
      metadata: {
        translation: { id: "acf", name: "Almeida Corrigida Fiel" },
        book: { id: "leviticus", name: "Levítico", order: 3 },
        chapter: 1,
      },
      outputDirectory: "data",
      databasePath: "data/bible.sqlite",
      storage: "file",
    });
  });

  it("rejects unsupported URL protocols and malformed chapter paths", () => {
    expect(() =>
      normalizeChapterOptions({ ...complete, url: "file:///tmp/1" }),
    ).toThrow("must use HTTP or HTTPS");
    expect(() =>
      normalizeChapterOptions({ ...complete, url: "https://example.org/book" }),
    ).toThrow("must end with a positive chapter number");
  });

  it("requires all metadata and validates the book order", () => {
    expect(() =>
      normalizeChapterOptions({ ...complete, bookOrder: undefined }),
    ).toThrow("Missing required value: book order");
    expect(() => positiveInteger("1.5")).toThrow("positive integer");
  });

  it("accepts SQLite storage and rejects unknown backends", () => {
    expect(
      normalizeChapterOptions({
        ...complete,
        storage: "sqlite",
        database: "./scriptures.sqlite",
      }),
    ).toMatchObject({ storage: "sqlite", databasePath: "./scriptures.sqlite" });
    expect(() =>
      normalizeChapterOptions({ ...complete, storage: "remote" }),
    ).toThrow('Storage must be either "file" or "sqlite"');
  });
});
