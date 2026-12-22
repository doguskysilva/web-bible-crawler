import { mkdtemp, rm } from "node:fs/promises";
import { Database } from "bun:sqlite";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "bun:test";
import { BibleOnlineChapterSource } from "../../src/adapters/bible-online/bible-online-chapter-source";
import { FileChapterRepository } from "../../src/adapters/storage/file-chapter-repository";
import { SqliteChapterRepository } from "../../src/adapters/storage/sqlite-chapter-repository";
import { crawlChapter } from "../../src/core/use-cases/crawl-chapter";

const html = await Bun.file(
  new URL("../fixtures/leviticus-1.html", import.meta.url),
).text();
const metadata = {
  translation: { id: "acf", name: "Almeida Corrigida Fiel" },
  book: { id: "leviticus", name: "Levítico", order: 3 },
  chapter: 1,
};

let directory: string | undefined;

afterEach(async () => {
  if (directory) await rm(directory, { recursive: true, force: true });
  directory = undefined;
});

describe("crawlChapter integration", () => {
  it("fetches, extracts, and persists a chapter to JSON files", async () => {
    directory = await mkdtemp(join(tmpdir(), "web-bible-crawler-"));
    const fetchImpl = vi
      .fn()
      .mockResolvedValue(new Response(html, { status: 200 }));
    const chapter = await crawlChapter({
      url: "https://www.bibliaonline.com.br/acf/lv/1",
      metadata,
      source: new BibleOnlineChapterSource(fetchImpl),
      repository: new FileChapterRepository({ outputDirectory: directory }),
    });

    const outputPath = join(directory, "acf", "leviticus", "001.json");
    expect(await Bun.file(outputPath).json()).toEqual(chapter);
    expect(chapter.verses).toHaveLength(2);
    expect(fetchImpl).toHaveBeenCalledOnce();
  });

  it("fetches, extracts, and persists a chapter to SQLite", async () => {
    directory = await mkdtemp(join(tmpdir(), "web-bible-crawler-"));
    const databasePath = join(directory, "chapters.sqlite");
    const fetchImpl = vi
      .fn()
      .mockResolvedValue(new Response(html, { status: 200 }));
    const chapter = await crawlChapter({
      url: "https://www.bibliaonline.com.br/acf/lv/1",
      metadata,
      source: new BibleOnlineChapterSource(fetchImpl),
      repository: new SqliteChapterRepository(databasePath),
    });

    const database = new Database(databasePath);
    try {
      expect(
        database.prepare("SELECT COUNT(*) AS count FROM chapters").get(),
      ).toEqual({ count: 1 });
      expect(
        database.prepare("SELECT COUNT(*) AS count FROM verses").get(),
      ).toEqual({ count: chapter.verses.length });
      expect(
        database
          .prepare("SELECT text FROM verses ORDER BY verse_number LIMIT 1")
          .get(),
      ).toEqual({ text: chapter.verses[0]?.text });
    } finally {
      database.close();
    }
  });

  it("does not persist a chapter when the source request fails", async () => {
    directory = await mkdtemp(join(tmpdir(), "web-bible-crawler-"));
    const fetchImpl = vi
      .fn()
      .mockResolvedValue(new Response("Not found", { status: 404 }));
    const repository = new FileChapterRepository({
      outputDirectory: directory,
    });

    await expect(
      crawlChapter({
        url: "https://www.bibliaonline.com.br/acf/lv/99",
        metadata: { ...metadata, chapter: 99 },
        source: new BibleOnlineChapterSource(fetchImpl),
        repository,
      }),
    ).rejects.toThrow("HTTP 404");

    expect(
      await Bun.file(join(directory, "acf", "leviticus", "099.json")).exists(),
    ).toBe(false);
  });
});
