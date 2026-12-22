import { Database } from "bun:sqlite";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "bun:test";
import { SqliteChapterRepository } from "../../src/adapters/storage/sqlite-chapter-repository";
import type { ChapterData } from "../../src/core/models/chapter";

const chapter: ChapterData = {
  schemaVersion: 1,
  translation: { id: "acf", name: "Almeida Corrigida Fiel" },
  book: { id: "leviticus", name: "Levítico", order: 3 },
  chapter: 1,
  verses: [
    { number: 1, text: "O Senhor chamou Moisés." },
    { number: 2, text: "Fala aos filhos de Israel." },
  ],
};

let directory: string | undefined;

afterEach(async () => {
  if (directory) await rm(directory, { recursive: true, force: true });
  directory = undefined;
});

describe("SqliteChapterRepository", () => {
  it("persists chapter metadata and verses in SQLite", async () => {
    directory = await mkdtemp(join(tmpdir(), "bible-sqlite-"));
    const databasePath = join(directory, "chapters.sqlite");
    const repository = new SqliteChapterRepository(databasePath);

    await repository.save(chapter);

    const database = new Database(databasePath);
    try {
      expect(
        database
          .prepare(
            "SELECT translation_id, book_id, chapter_number FROM chapters",
          )
          .all(),
      ).toEqual([
        { translation_id: "acf", book_id: "leviticus", chapter_number: 1 },
      ]);
      expect(
        database
          .prepare(
            "SELECT verse_number, text FROM verses ORDER BY verse_number",
          )
          .all(),
      ).toEqual([
        { verse_number: 1, text: "O Senhor chamou Moisés." },
        { verse_number: 2, text: "Fala aos filhos de Israel." },
      ]);
    } finally {
      database.close();
    }
  });

  it("replaces an existing chapter and its verses atomically", async () => {
    directory = await mkdtemp(join(tmpdir(), "bible-sqlite-"));
    const databasePath = join(directory, "chapters.sqlite");
    const repository = new SqliteChapterRepository(databasePath);
    await repository.save(chapter);
    await repository.save({
      ...chapter,
      verses: [{ number: 1, text: "Updated verse." }],
    });

    const database = new Database(databasePath);
    try {
      expect(
        database.prepare("SELECT COUNT(*) AS count FROM chapters").get(),
      ).toEqual({ count: 1 });
      expect(
        database.prepare("SELECT verse_number, text FROM verses").all(),
      ).toEqual([{ verse_number: 1, text: "Updated verse." }]);
    } finally {
      database.close();
    }
  });

  it("rolls back chapter replacement when a verse violates a database constraint", async () => {
    directory = await mkdtemp(join(tmpdir(), "bible-sqlite-"));
    const databasePath = join(directory, "chapters.sqlite");
    const repository = new SqliteChapterRepository(databasePath);
    await repository.save(chapter);

    await expect(
      repository.save({
        ...chapter,
        book: { ...chapter.book, name: "Changed name" },
        verses: [
          { number: 1, text: "First copy." },
          { number: 1, text: "Duplicate." },
        ],
      }),
    ).rejects.toThrow();

    const database = new Database(databasePath);
    try {
      expect(database.prepare("SELECT book_name FROM chapters").get()).toEqual({
        book_name: "Levítico",
      });
      expect(
        database
          .prepare(
            "SELECT verse_number, text FROM verses ORDER BY verse_number",
          )
          .all(),
      ).toEqual([
        { verse_number: 1, text: "O Senhor chamou Moisés." },
        { verse_number: 2, text: "Fala aos filhos de Israel." },
      ]);
    } finally {
      database.close();
    }
  });
});
