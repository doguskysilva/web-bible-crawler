import { describe, expect, it, vi } from "bun:test";
import { crawlChapter } from "../../src/core/use-cases/crawl-chapter";
import type {
  ChapterData,
  ChapterMetadata,
} from "../../src/core/models/chapter";
import type { ChapterRepository } from "../../src/core/ports/chapter-repository";
import type { ChapterSource } from "../../src/core/ports/chapter-source";

const metadata: ChapterMetadata = {
  translation: { id: "acf", name: "Almeida Corrigida Fiel" },
  book: { id: "leviticus", name: "Levítico", order: 3 },
  chapter: 1,
};
const chapter: ChapterData = {
  schemaVersion: 1,
  ...metadata,
  verses: [{ number: 1, text: "Verse" }],
};

describe("crawlChapter use case", () => {
  it("coordinates the source and repository through their core ports", async () => {
    const source: ChapterSource = {
      fetchChapter: vi.fn().mockResolvedValue(chapter),
    };
    const repository: ChapterRepository = {
      save: vi.fn().mockResolvedValue(undefined),
    };

    const result = await crawlChapter({
      url: "https://example.test/1",
      metadata,
      source,
      repository,
    });

    expect(source.fetchChapter).toHaveBeenCalledWith(
      "https://example.test/1",
      metadata,
    );
    expect(repository.save).toHaveBeenCalledWith(chapter);
    expect(result).toEqual(chapter);
  });

  it("does not persist when the source fails", async () => {
    const source: ChapterSource = {
      fetchChapter: vi.fn().mockRejectedValue(new Error("source failed")),
    };
    const repository: ChapterRepository = { save: vi.fn() };

    await expect(
      crawlChapter({
        url: "https://example.test/1",
        metadata,
        source,
        repository,
      }),
    ).rejects.toThrow("source failed");
    expect(repository.save).not.toHaveBeenCalled();
  });

  it("does not persist an invalid domain model", async () => {
    const source: ChapterSource = {
      fetchChapter: vi
        .fn()
        .mockResolvedValue({ ...chapter, verses: [{ number: 0, text: "" }] }),
    };
    const repository: ChapterRepository = { save: vi.fn() };

    await expect(
      crawlChapter({
        url: "https://example.test/1",
        metadata,
        source,
        repository,
      }),
    ).rejects.toThrow("unique positive numbers and non-empty text");
    expect(repository.save).not.toHaveBeenCalled();
  });
});
