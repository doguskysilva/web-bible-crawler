import { Database } from "bun:sqlite";
import { mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import type { ChapterData } from "../../core/models/chapter";
import type { ChapterRepository } from "../../core/ports/chapter-repository";

export class SqliteChapterRepository implements ChapterRepository {
  private readonly databasePath: string;

  constructor(databasePath = "data/bible.sqlite") {
    if (databasePath === ":memory:") {
      throw new TypeError("SQLite storage requires a database file path.");
    }
    this.databasePath = resolve(databasePath);
  }

  async save(chapter: ChapterData): Promise<void> {
    await mkdir(dirname(this.databasePath), { recursive: true });

    const database = new Database(this.databasePath);
    try {
      database.exec(`
        PRAGMA foreign_keys = ON;
        CREATE TABLE IF NOT EXISTS chapters (
          translation_id TEXT NOT NULL,
          translation_name TEXT NOT NULL,
          book_id TEXT NOT NULL,
          book_name TEXT NOT NULL,
          book_order INTEGER NOT NULL CHECK (book_order > 0),
          chapter_number INTEGER NOT NULL CHECK (chapter_number > 0),
          PRIMARY KEY (translation_id, book_id, chapter_number)
        );
        CREATE TABLE IF NOT EXISTS verses (
          translation_id TEXT NOT NULL,
          book_id TEXT NOT NULL,
          chapter_number INTEGER NOT NULL,
          verse_number INTEGER NOT NULL CHECK (verse_number > 0),
          text TEXT NOT NULL,
          PRIMARY KEY (translation_id, book_id, chapter_number, verse_number),
          FOREIGN KEY (translation_id, book_id, chapter_number)
            REFERENCES chapters (translation_id, book_id, chapter_number) ON DELETE CASCADE
        );
      `);

      database.exec("BEGIN IMMEDIATE");
      try {
        database
          .prepare(
            `
          INSERT INTO chapters (translation_id, translation_name, book_id, book_name, book_order, chapter_number)
          VALUES (?, ?, ?, ?, ?, ?)
          ON CONFLICT (translation_id, book_id, chapter_number) DO UPDATE SET
            translation_name = excluded.translation_name,
            book_name = excluded.book_name,
            book_order = excluded.book_order
        `,
          )
          .run(
            chapter.translation.id,
            chapter.translation.name,
            chapter.book.id,
            chapter.book.name,
            chapter.book.order,
            chapter.chapter,
          );
        database
          .prepare(
            `
          DELETE FROM verses
          WHERE translation_id = ? AND book_id = ? AND chapter_number = ?
        `,
          )
          .run(chapter.translation.id, chapter.book.id, chapter.chapter);
        const insertVerse = database.prepare(`
          INSERT INTO verses (translation_id, book_id, chapter_number, verse_number, text)
          VALUES (?, ?, ?, ?, ?)
        `);
        for (const verse of chapter.verses) {
          insertVerse.run(
            chapter.translation.id,
            chapter.book.id,
            chapter.chapter,
            verse.number,
            verse.text,
          );
        }
        database.exec("COMMIT");
      } catch (error) {
        database.exec("ROLLBACK");
        throw error;
      }
    } finally {
      database.close();
    }
  }
}
