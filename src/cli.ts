#!/usr/bin/env node
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { Command } from 'commander';
import * as prompts from '@clack/prompts';
import { crawlChapter, type CrawlChapterResult } from './bible/crawl-chapter.js';
import { normalizeChapterOptions, positiveInteger, type RawChapterCliOptions } from './cli-options.js';

type PromptApi = Pick<typeof prompts, 'text' | 'isCancel' | 'cancel' | 'intro' | 'outro' | 'spinner'>;

export interface CliDependencies {
  crawl?: typeof crawlChapter;
  prompts?: PromptApi;
  isInteractiveTerminal?: () => boolean;
  log?: (message: string) => void;
}

async function ask(
  api: PromptApi,
  message: string,
  initialValue?: string,
): Promise<string | undefined> {
  const answer = await api.text({ message, ...(initialValue ? { initialValue } : {}) });
  if (api.isCancel(answer)) {
    api.cancel('Coleta cancelada.');
    return;
  }
  return typeof answer === 'string' ? answer : undefined;
}

export function createProgram(dependencies: CliDependencies = {}): Command {
  const runCrawl = dependencies.crawl ?? crawlChapter;
  const api = dependencies.prompts ?? prompts;
  const isInteractiveTerminal = dependencies.isInteractiveTerminal
    ?? (() => Boolean(process.stdin.isTTY && process.stdout.isTTY));
  const log = dependencies.log ?? console.log;

  const program = new Command()
    .name('bible-crawler')
    .description('Busca um capítulo da Bíblia Online e salva os versículos em JSON.')
    .version('1.0.0');

  program.command('crawl')
    .description('Coleta um capítulo')
    .argument('[target]', 'tipo de conteúdo', 'chapter')
    .option('--url <url>', 'URL do capítulo')
    .option('--translation <id>', 'ID da tradução')
    .option('--translation-name <name>', 'Nome da tradução')
    .option('--book <id>', 'ID do livro')
    .option('--book-name <name>', 'Nome do livro')
    .option('--book-order <number>', 'Ordem canônica do livro', positiveInteger)
    .option('--output <directory>', 'Pasta de saída', 'data')
    .option('--no-interactive', 'Falha se faltarem opções, sem abrir prompts')
    .action(async (target: string, options: RawChapterCliOptions & { interactive?: boolean }) => {
      if (target !== 'chapter') throw new TypeError(`Unsupported crawl target: ${target}.`);

      const raw: RawChapterCliOptions = { ...options };
      const interactive = options.interactive !== false && isInteractiveTerminal();

      if (interactive) {
        api.intro('Bible Crawler · coleta de capítulo');
        raw.url ??= await ask(api, 'URL do capítulo da Bíblia Online');
        if (raw.url === undefined) return;
        raw.translation ??= await ask(api, 'ID da tradução (ex.: acf)');
        if (raw.translation === undefined) return;
        raw.translationName ??= await ask(api, 'Nome da tradução');
        if (raw.translationName === undefined) return;
        raw.book ??= await ask(api, 'ID do livro (ex.: leviticus)');
        if (raw.book === undefined) return;
        raw.bookName ??= await ask(api, 'Nome do livro');
        if (raw.bookName === undefined) return;
        if (raw.bookOrder === undefined) {
          const answer = await ask(api, 'Ordem canônica do livro (número)');
          if (answer === undefined) return;
          raw.bookOrder = answer;
        }
      }

      const normalized = normalizeChapterOptions(raw);
      const progress = interactive ? api.spinner() : undefined;
      progress?.start('Buscando, extraindo e salvando o capítulo…');
      try {
        const result = await runCrawl(normalized);
        progress?.stop('Capítulo salvo.');
        if (interactive) api.outro(`Arquivo criado: ${result.outputPath}`);
        else log(`Saved chapter JSON to ${result.outputPath}`);
      } catch (error) {
        progress?.stop('A coleta falhou.');
        throw error;
      }
    });

  return program;
}

export async function main(args = process.argv.slice(2)): Promise<CrawlChapterResult | undefined> {
  const program = createProgram();
  await program.parseAsync(['node', 'bible-crawler', ...args]);
  return undefined;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch((error: unknown) => {
    console.error(`Error: ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 1;
  });
}
