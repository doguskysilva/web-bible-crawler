import { mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import type { ChapterData } from "../../core/models/chapter";
import type { ChapterRepository } from "../../core/ports/chapter-repository";

const SAFE_ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u;

export interface FileChapterRepositoryOptions {
  outputDirectory?: string;
}

export class FileChapterRepository implements ChapterRepository {
  private readonly outputDirectory: string;

  constructor({ outputDirectory = "data" }: FileChapterRepositoryOptions = {}) {
    this.outputDirectory = outputDirectory;
  }

  async save(chapter: ChapterData): Promise<void> {
    const { translation, book, chapter: chapterNumber } = chapter;
    if (!SAFE_ID_PATTERN.test(translation?.id ?? "")) {
      throw new TypeError(
        "Translation id must contain lowercase letters, numbers, and hyphens.",
      );
    }
    if (!SAFE_ID_PATTERN.test(book?.id ?? "")) {
      throw new TypeError(
        "Book id must contain lowercase letters, numbers, and hyphens.",
      );
    }
    if (!Number.isInteger(chapterNumber) || chapterNumber < 1) {
      throw new TypeError("Chapter number must be a positive integer.");
    }

    const outputPath = resolve(
      this.outputDirectory,
      translation.id,
      book.id,
      `${String(chapterNumber).padStart(3, "0")}.json`,
    );
    await mkdir(dirname(outputPath), { recursive: true });
    await Bun.write(outputPath, `${JSON.stringify(chapter, null, 2)}\n`);
  }
}
