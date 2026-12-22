import { describe, expect, it, vi } from "bun:test";
import type { ChapterData } from "../../src/core/models/chapter";
import type { BookSource } from "../../src/core/ports/book-source";
import type { ChapterRepository } from "../../src/core/ports/chapter-repository";
import type { ChapterSource } from "../../src/core/ports/chapter-source";
import { crawlBook } from "../../src/core/use-cases/crawl-book";

const firstChapter: ChapterData = {
  schemaVersion: 1,
  translation: { id: "acf", name: "Almeida Corrigida Fiel" },
  book: { id: "jl", name: "Joel", order: 29 },
  chapter: 1,
  verses: [{ number: 1, text: "A word of the Lord." }],
};

describe("crawlBook use case", () => {
  it("discovers the book and saves every chapter in order", async () => {
    const bookSource: BookSource = {
      discoverBook: vi.fn().mockResolvedValue({
        translation: firstChapter.translation,
        book: firstChapter.book,
        chapterCount: 3,
        chapterUrls: ["chapter-1", "chapter-2", "chapter-3"],
        firstChapter,
      }),
    };
    const chapterSource: ChapterSource = {
      fetchChapter: vi.fn(async (_url, metadata) => ({
        ...firstChapter,
        ...metadata,
        verses: [{ number: 1, text: `Chapter ${metadata.chapter}` }],
      })),
    };
    const repository: ChapterRepository = {
      save: vi.fn().mockResolvedValue(undefined),
    };
    const onChapter = vi.fn();

    const result = await crawlBook({
      bookName: "Joel",
      translationId: "acf",
      bookSource,
      chapterSource,
      repository,
      onChapter,
    });

    expect(bookSource.discoverBook).toHaveBeenCalledWith("acf", "Joel");
    expect(chapterSource.fetchChapter).toHaveBeenCalledTimes(2);
    expect(repository.save).toHaveBeenCalledTimes(3);
    expect(repository.save).toHaveBeenNthCalledWith(1, firstChapter);
    expect(repository.save).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ chapter: 2 }),
    );
    expect(repository.save).toHaveBeenNthCalledWith(
      3,
      expect.objectContaining({ chapter: 3 }),
    );
    expect(onChapter).toHaveBeenNthCalledWith(3, 3, 3, expect.any(Object));
    expect(result).toEqual({
      translation: firstChapter.translation,
      book: firstChapter.book,
      chapterCount: 3,
      chaptersSaved: 3,
    });
  });

  it("stops after a chapter fails and does not report it as saved", async () => {
    const bookSource: BookSource = {
      discoverBook: vi.fn().mockResolvedValue({
        translation: firstChapter.translation,
        book: firstChapter.book,
        chapterCount: 3,
        chapterUrls: ["chapter-1", "chapter-2", "chapter-3"],
        firstChapter,
      }),
    };
    const chapterSource: ChapterSource = {
      fetchChapter: vi.fn().mockRejectedValue(new Error("source failed")),
    };
    const repository: ChapterRepository = {
      save: vi.fn().mockResolvedValue(undefined),
    };
    const onChapter = vi.fn();

    await expect(
      crawlBook({
        bookName: "Joel",
        translationId: "acf",
        bookSource,
        chapterSource,
        repository,
        onChapter,
      }),
    ).rejects.toThrow("source failed");

    expect(repository.save).toHaveBeenCalledOnce();
    expect(onChapter).toHaveBeenCalledOnce();
    expect(chapterSource.fetchChapter).toHaveBeenCalledOnce();
  });
});
