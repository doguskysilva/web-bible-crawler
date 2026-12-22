#!/usr/bin/env bun
import { Command } from "commander";
import * as prompts from "@clack/prompts";
import packageJson from "../package.json";
import { BibleOnlineChapterSource } from "./adapters/bible-online/bible-online-chapter-source";
import { FileChapterRepository } from "./adapters/storage/file-chapter-repository";
import { SqliteChapterRepository } from "./adapters/storage/sqlite-chapter-repository";
import type { ChapterData } from "./core/models/chapter";
import { crawlChapter } from "./core/use-cases/crawl-chapter";
import {
  normalizeChapterOptions,
  positiveInteger,
  type ChapterCliOptions,
  type RawChapterCliOptions,
} from "./cli-options";

type PromptApi = Pick<
  typeof prompts,
  "text" | "select" | "isCancel" | "cancel" | "intro" | "outro" | "spinner"
>;
type CrawlRunner = (options: ChapterCliOptions) => Promise<ChapterData>;

export interface CliDependencies {
  crawl?: CrawlRunner;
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

export function createProgram(dependencies: CliDependencies = {}): Command {
  const runCrawl = dependencies.crawl ?? runWithAdapters;
  const api = dependencies.prompts ?? prompts;
  const isInteractiveTerminal =
    dependencies.isInteractiveTerminal ??
    (() => Boolean(process.stdin.isTTY && process.stdout.isTTY));
  const log = dependencies.log ?? console.log;

  const program = new Command()
    .name("bible-crawler")
    .description("Fetch a Bible Online chapter and save its verses.")
    .version(packageJson.version);

  program
    .command("crawl")
    .description("Fetch one chapter")
    .argument("[target]", "content type", "chapter")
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
      async (
        target: string,
        options: RawChapterCliOptions & { interactive?: boolean },
      ) => {
        if (target !== "chapter")
          throw new TypeError(`Unsupported crawl target: ${target}.`);

        const raw: RawChapterCliOptions = { ...options };
        const interactive =
          options.interactive !== false && isInteractiveTerminal();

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
