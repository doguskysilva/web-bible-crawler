import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { crawlChapter } from './bible/crawl-chapter.mjs';
import { CLI_USAGE, parseChapterOptions } from './cli-options.mjs';

export async function main(args = process.argv.slice(2)) {
  const options = parseChapterOptions(args);
  if (options.help) {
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
