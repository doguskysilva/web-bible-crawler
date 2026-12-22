import { describe, expect, it, vi } from "bun:test";
import { createProgram, type CliDependencies } from "../../src/cli";
import type { BookCliOptions, ChapterCliOptions } from "../../src/cli-options";

const flags = [
  "--url",
  "https://www.bibliaonline.com.br/acf/lv/1",
  "--translation",
  "acf",
  "--translation-name",
  "Almeida Corrigida Fiel",
  "--book",
  "leviticus",
  "--book-name",
  "Levítico",
  "--book-order",
  "3",
];

function fakePrompts(answers: Array<string | symbol> = []) {
  let index = 0;
  const stop = vi.fn();
  const api = {
    text: vi.fn(async () => answers[index++] ?? "value"),
    select: vi.fn(async () => "sqlite"),
    isCancel: (value: unknown) => typeof value === "symbol",
    cancel: vi.fn(),
    intro: vi.fn(),
    outro: vi.fn(),
    spinner: () => ({ start: vi.fn(), stop }),
  } as unknown as NonNullable<CliDependencies["prompts"]>;
  return { api, stop };
}

describe("Commander CLI", () => {
  it("crawls a whole book from one positional name and defaults to ACF", async () => {
    const crawlBook = vi.fn(async (options: BookCliOptions) => ({
      translation: {
        id: options.translationId,
        name: "Almeida Corrigida Fiel",
      },
      book: { id: "jl", name: "Joel", order: 29 },
      chapterCount: 3,
      chaptersSaved: 3,
    }));
    const log = vi.fn();
    const program = createProgram({
      crawlBook,
      isInteractiveTerminal: () => false,
      log,
    });

    await program.parseAsync([
      "bun",
      "test",
      "crawl",
      "book",
      "Joel",
      "--no-interactive",
    ]);

    expect(crawlBook).toHaveBeenCalledWith(
      expect.objectContaining({
        bookQuery: "Joel",
        translationId: "acf",
        storage: "file",
      }),
      expect.any(Function),
    );
    expect(log).toHaveBeenCalledWith("Saved 3 chapters of Joel (acf) to file.");
  });

  it("prompts only for the book name in interactive book mode", async () => {
    const crawlBook = vi.fn(async () => ({
      translation: { id: "acf", name: "Almeida Corrigida Fiel" },
      book: { id: "jl", name: "Joel", order: 29 },
      chapterCount: 3,
      chaptersSaved: 3,
    }));
    const { api, stop } = fakePrompts(["Joel"]);
    const program = createProgram({
      crawlBook,
      prompts: api,
      isInteractiveTerminal: () => true,
    });

    await program.parseAsync(["bun", "test", "crawl", "book"]);

    expect(api.text).toHaveBeenCalledOnce();
    expect(api.select).not.toHaveBeenCalled();
    expect(stop).toHaveBeenCalledWith("Book saved.");
    expect(api.outro).toHaveBeenCalledWith(
      "Saved 3 chapters of Joel (acf) to file.",
    );
  });

  it("runs with explicit options without prompting", async () => {
    const crawl = vi.fn(async (options: ChapterCliOptions) => ({
      schemaVersion: 1 as const,
      ...options.metadata,
      verses: [{ number: 1, text: "Verse" }],
    }));
    const { api } = fakePrompts();
    const program = createProgram({
      crawl,
      prompts: api,
      isInteractiveTerminal: () => false,
      log: vi.fn(),
    });
    await program.parseAsync([
      "bun",
      "test",
      "crawl",
      "chapter",
      ...flags,
      "--no-interactive",
    ]);

    expect(crawl).toHaveBeenCalledWith(
      expect.objectContaining({
        url: flags[1],
        outputDirectory: "data",
        databasePath: "data/bible.sqlite",
        storage: "file",
        metadata: expect.objectContaining({ chapter: 1 }),
      }),
    );
    expect(api.text).not.toHaveBeenCalled();
  });

  it("prompts for missing fields and shows progress in an interactive terminal", async () => {
    const crawl = vi.fn(async (options: ChapterCliOptions) => ({
      schemaVersion: 1 as const,
      ...options.metadata,
      verses: [{ number: 1, text: "Verse" }],
    }));
    const answers = [
      flags[1],
      "acf",
      "Almeida Corrigida Fiel",
      "leviticus",
      "Levítico",
      "3",
    ];
    const { api, stop } = fakePrompts(answers);
    const program = createProgram({
      crawl,
      prompts: api,
      isInteractiveTerminal: () => true,
    });
    await program.parseAsync(["bun", "test", "crawl", "chapter"]);

    expect(api.text).toHaveBeenCalledTimes(6);
    expect(api.select).toHaveBeenCalledOnce();
    expect(api.intro).toHaveBeenCalledOnce();
    expect(stop).toHaveBeenCalledWith("Chapter saved.");
    expect(api.outro).toHaveBeenCalledWith(
      "Saved acf/leviticus/001 to sqlite.",
    );
    expect(crawl).toHaveBeenCalledWith(
      expect.objectContaining({ storage: "sqlite" }),
    );
    expect(crawl).toHaveBeenCalledOnce();
  });

  it("stops when a prompt is cancelled without invoking the crawler", async () => {
    const crawl = vi.fn();
    const sentinel = Symbol("cancel");
    const { api } = fakePrompts([sentinel]);
    const program = createProgram({
      crawl,
      prompts: api,
      isInteractiveTerminal: () => true,
    });
    await program.parseAsync(["bun", "test", "crawl", "chapter"]);

    expect(api.cancel).toHaveBeenCalledOnce();
    expect(crawl).not.toHaveBeenCalled();
  });

  it("fails with missing values when prompts are disabled", async () => {
    const program = createProgram({ isInteractiveTerminal: () => false });
    await expect(
      program.parseAsync([
        "bun",
        "test",
        "crawl",
        "chapter",
        "--no-interactive",
      ]),
    ).rejects.toThrow("Missing required value: chapter URL");
  });
});
