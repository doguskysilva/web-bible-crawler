#!/usr/bin/env node
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { crawlChapter } from './bible/crawl-chapter.js';
import { CLI_USAGE, parseChapterOptions } from './cli-options.js';
import type { CrawlChapterResult } from './bible/crawl-chapter.js';

export async function main(args = process.argv.slice(2)): Promise<CrawlChapterResult | undefined> {
  const options = parseChapterOptions(args);
  if ('help' in options) {
    console.log(CLI_USAGE);
    return;
  }

  const result = await crawlChapter(options);
  console.log(`Saved chapter JSON to ${result.outputPath}`);
  return result;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch((error) => {
    console.error(`Error: ${error.message}`);
    process.exitCode = 1;
  });
}
