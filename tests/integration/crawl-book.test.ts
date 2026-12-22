import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "bun:test";
import { BibleOnlineBookSource } from "../../src/adapters/bible-online/bible-online-book-source";
import { BibleOnlineChapterSource } from "../../src/adapters/bible-online/bible-online-chapter-source";
import { FileChapterRepository } from "../../src/adapters/storage/file-chapter-repository";
import { crawlBook } from "../../src/core/use-cases/crawl-book";

const bookIndexHtml = await Bun.file(
  new URL("../fixtures/joel-books.html", import.meta.url),
).text();
const chapterHtml = await Bun.file(
  new URL("../fixtures/joel-1.html", import.meta.url),
).text();

let directory: string | undefined;

afterEach(async () => {
  if (directory) await rm(directory, { recursive: true, force: true });
  directory = undefined;
});

describe("crawlBook integration", () => {
  it("discovers Joel's three chapters and fetches and saves all of them", async () => {
    directory = await mkdtemp(join(tmpdir(), "web-bible-crawler-"));
    const pages = new Map([
      ["/acf/livros", bookIndexHtml],
      ["/acf/jl/1", chapterHtml],
      ["/acf/jl/2", chapterHtml],
      ["/acf/jl/3", chapterHtml],
    ]);
    const fetchImpl = vi.fn(async (input: RequestInfo | URL) => {
      const url = input instanceof Request ? input.url : String(input);
      const page = pages.get(new URL(url).pathname);
      return page
        ? new Response(page, { status: 200 })
        : new Response("Not found", { status: 404 });
    });
    const bookSource = new BibleOnlineBookSource(fetchImpl);
    const chapterSource = new BibleOnlineChapterSource(fetchImpl);
    const savedChapters: number[] = [];

    const result = await crawlBook({
      bookName: "Joel",
      translationId: "acf",
      bookSource,
      chapterSource,
      repository: new FileChapterRepository({ outputDirectory: directory }),
      onChapter: (chapter) => savedChapters.push(chapter),
    });

    expect(result).toMatchObject({
      translation: { id: "acf", name: "Almeida Corrigida Fiel" },
      book: { id: "jl", name: "Joel", order: 29 },
      chapterCount: 3,
      chaptersSaved: 3,
    });
    expect(savedChapters).toEqual([1, 2, 3]);
    expect(
      fetchImpl.mock.calls.map(([input]) => new URL(String(input)).pathname),
    ).toEqual(["/acf/livros", "/acf/jl/1", "/acf/jl/2", "/acf/jl/3"]);

    for (const chapter of [1, 2, 3]) {
      const data = await Bun.file(
        join(
          directory,
          "acf",
          "jl",
          `${String(chapter).padStart(3, "0")}.json`,
        ),
      ).json();
      expect(data).toMatchObject({ book: { id: "jl" }, chapter });
    }
  });
});
