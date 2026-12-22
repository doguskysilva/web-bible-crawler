import { describe, expect, it } from "bun:test";
import { FileChapterRepository } from "../../src/adapters/storage/file-chapter-repository";
import type { ChapterData } from "../../src/core/models/chapter";

describe("FileChapterRepository", () => {
  it("rejects IDs that could escape the output directory", async () => {
    const chapter: ChapterData = {
      schemaVersion: 1,
      translation: { id: "acf", name: "Almeida Corrigida Fiel" },
      book: { id: "../outside", name: "Levítico", order: 3 },
      chapter: 1,
      verses: [{ number: 1, text: "Verse" }],
    };

    await expect(
      new FileChapterRepository({
        outputDirectory: "/tmp/unused-bible-data",
      }).save(chapter),
    ).rejects.toThrow(
      "Book id must contain lowercase letters, numbers, and hyphens",
    );
  });
});
