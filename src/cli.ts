#!/usr/bin/env bun
import { Command } from "commander";
import * as prompts from "@clack/prompts";
import packageJson from "../package.json";
import { BibleOnlineBookSource } from "./adapters/bible-online/bible-online-book-source";
import { BibleOnlineChapterSource } from "./adapters/bible-online/bible-online-chapter-source";
import { FileChapterRepository } from "./adapters/storage/file-chapter-repository";
import { SqliteChapterRepository } from "./adapters/storage/sqlite-chapter-repository";
import type { ChapterData } from "./core/models/chapter";
import type { CrawlBookResult } from "./core/models/book-discovery";
import { crawlBook } from "./core/use-cases/crawl-book";
import { crawlChapter } from "./core/use-cases/crawl-chapter";
import {
  normalizeBookOptions,
  normalizeChapterOptions,
  positiveInteger,
  type BookCliOptions,
  type ChapterCliOptions,
  type RawChapterCliOptions,
} from "./cli-options";

type PromptApi = Pick<
  typeof prompts,
  "text" | "select" | "isCancel" | "cancel" | "intro" | "outro" | "spinner"
>;
type CrawlRunner = (options: ChapterCliOptions) => Promise<ChapterData>;
type BookCrawlRunner = (
  options: BookCliOptions,
  onChapter?: (chapter: number, total: number) => void,
) => Promise<CrawlBookResult>;

export interface CliDependencies {
  crawl?: CrawlRunner;
  crawlBook?: BookCrawlRunner;
  prompts?: PromptApi;
  isInteractiveTerminal?: () => boolean;
  log?: (message: string) => void;
}

async function ask(
  api: PromptApi,
  message: string,
): Promise<string | undefined> {
  const answer = await api.text({ message });
  if (api.isCancel(answer)) {
    api.cancel("Collection cancelled.");
    return;
  }
  return typeof answer === "string" ? answer : undefined;
}

async function selectStorage(api: PromptApi): Promise<string | undefined> {
  const answer = await api.select({
    message: "Where should the chapter be saved?",
    options: [
      { value: "file", label: "JSON file" },
      { value: "sqlite", label: "SQLite database" },
    ],
  });
  if (api.isCancel(answer)) {
    api.cancel("Collection cancelled.");
    return;
  }
  return typeof answer === "string" ? answer : undefined;
}

async function runWithAdapters(
  options: ChapterCliOptions,
): Promise<ChapterData> {
  const repository =
    options.storage === "sqlite"
      ? new SqliteChapterRepository(options.databasePath)
      : new FileChapterRepository({ outputDirectory: options.outputDirectory });

  return crawlChapter({
    url: options.url,
    metadata: options.metadata,
    source: new BibleOnlineChapterSource(),
    repository,
  });
}

async function runBookWithAdapters(
  options: BookCliOptions,
  onChapter?: (chapter: number, total: number) => void,
): Promise<CrawlBookResult> {
  const repository =
    options.storage === "sqlite"
      ? new SqliteChapterRepository(options.databasePath)
      : new FileChapterRepository({ outputDirectory: options.outputDirectory });
  const source = new BibleOnlineChapterSource();

  return crawlBook({
    bookName: options.bookQuery,
    translationId: options.translationId,
    bookSource: new BibleOnlineBookSource(),
    chapterSource: source,
    repository,
    onChapter: (chapter, total) => onChapter?.(chapter, total),
  });
}

export function createProgram(dependencies: CliDependencies = {}): Command {
  const runCrawl = dependencies.crawl ?? runWithAdapters;
  const runBook = dependencies.crawlBook ?? runBookWithAdapters;
  const api = dependencies.prompts ?? prompts;
  const isInteractiveTerminal =
    dependencies.isInteractiveTerminal ??
    (() => Boolean(process.stdin.isTTY && process.stdout.isTTY));
  const log = dependencies.log ?? console.log;

  const program = new Command()
    .name("bible-crawler")
    .description("Fetch a chapter or collect a whole book from Bíblia Online.")
    .version(packageJson.version);

  const crawlCommand = program
    .command("crawl")
    .description("Collect a chapter or a whole book");

  crawlCommand
    .command("chapter")
    .description("Fetch one chapter by URL")
    .option("--url <url>", "chapter URL")
    .option("--translation <id>", "translation ID")
    .option("--translation-name <name>", "translation name")
    .option("--book <id>", "book ID")
    .option("--book-name <name>", "book name")
    .option("--book-order <number>", "canonical book order", positiveInteger)
    .option("--storage <backend>", "save to file or sqlite")
    .option("--output <directory>", "file storage directory", "data")
    .option("--database <file>", "SQLite database file", "data/bible.sqlite")
    .option(
      "--no-interactive",
      "fail when required options are missing instead of prompting",
    )
    .action(
      async (options: RawChapterCliOptions & { interactive?: boolean }) => {
        const interactive =
          options.interactive !== false && isInteractiveTerminal();
        const raw: RawChapterCliOptions = { ...options };

        if (interactive) {
          api.intro("Bible Crawler · chapter collection");
          raw.url ??= await ask(api, "Bíblia Online chapter URL");
          if (raw.url === undefined) return;
          raw.translation ??= await ask(
            api,
            "Translation ID (for example, acf)",
          );
          if (raw.translation === undefined) return;
          raw.translationName ??= await ask(api, "Translation name");
          if (raw.translationName === undefined) return;
          raw.book ??= await ask(api, "Book ID (for example, leviticus)");
          if (raw.book === undefined) return;
          raw.bookName ??= await ask(api, "Book name");
          if (raw.bookName === undefined) return;
          if (raw.bookOrder === undefined) {
            raw.bookOrder = await ask(api, "Canonical book order (number)");
            if (raw.bookOrder === undefined) return;
          }
          if (raw.storage === undefined) {
            raw.storage = await selectStorage(api);
            if (raw.storage === undefined) return;
          }
        }

        const normalized = normalizeChapterOptions(raw);
        const progress = interactive ? api.spinner() : undefined;
        progress?.start("Fetching, extracting, and saving the chapter…");
        try {
          const chapter = await runCrawl(normalized);
          progress?.stop("Chapter saved.");
          const message = `Saved ${chapter.translation.id}/${chapter.book.id}/${String(chapter.chapter).padStart(3, "0")} to ${normalized.storage}.`;
          if (interactive) api.outro(message);
          else log(message);
        } catch (error) {
          progress?.stop("Collection failed.");
          throw error;
        }
      },
    );

  crawlCommand
    .command("book [book]")
    .description("Discover and fetch every chapter of a book")
    .option("--translation <id>", "translation ID", "acf")
    .option("--storage <backend>", "save to file or sqlite")
    .option("--output <directory>", "file storage directory", "data")
    .option("--database <file>", "SQLite database file", "data/bible.sqlite")
    .option(
      "--no-interactive",
      "fail when book name is missing instead of prompting",
    )
    .action(
      async (
        bookName: string | undefined,
        options: RawChapterCliOptions & { interactive?: boolean },
      ) => {
        const interactive =
          options.interactive !== false && isInteractiveTerminal();
        const raw: RawChapterCliOptions = {
          ...options,
          book: bookName,
        };
        if (interactive) {
          api.intro("Bible Crawler · book collection");
          raw.book ??= await ask(api, "Book name (for example, Joel)");
          if (raw.book === undefined) return;
        }

        const normalized = normalizeBookOptions(raw);
        const progress = interactive ? api.spinner() : undefined;
        progress?.start(`Discovering and fetching ${normalized.bookQuery}…`);
        try {
          const result = await runBook(
            normalized,
            interactive
              ? undefined
              : (chapter, total) => log(`Saved chapter ${chapter}/${total}.`),
          );
          progress?.stop("Book saved.");
          const message = `Saved ${result.chaptersSaved} chapters of ${result.book.name} (${result.translation.id}) to ${normalized.storage}.`;
          if (interactive) api.outro(message);
          else log(message);
        } catch (error) {
          progress?.stop("Collection failed.");
          throw error;
        }
      },
    );

  return program;
}

export async function main(args = process.argv.slice(2)): Promise<void> {
  await createProgram().parseAsync(["bun", "bible-crawler", ...args]);
}

if (import.meta.main) {
  main().catch((error: unknown) => {
    console.error(
      `Error: ${error instanceof Error ? error.message : String(error)}`,
    );
    process.exitCode = 1;
  });
}
