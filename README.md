# Web Bible Crawler

A command-line tool that fetches one chapter from Bíblia Online, extracts its verses, and saves them as JSON.

The original legacy code is preserved in the [`archive/codex-vetus`](https://github.com/doguskysilva/web-bible-crawler/tree/archive/codex-vetus) branch. The current `main` branch contains the modernized TypeScript project.

## Requirements

- Node.js 22.13 or newer (the project uses Node's built-in SQLite module).
- Internet access to fetch a chapter.

## Install

```bash
npm ci
```

## Fetch a chapter

In an interactive terminal, run the command without options and follow the prompts:

```bash
npm run crawl -- crawl chapter
```

For scripts and automation, provide the chapter URL and translation and book metadata as options. The chapter number is read from the final numeric segment of the URL. File storage is the default.

```bash
npm run crawl -- \
  crawl chapter \
  --url https://www.bibliaonline.com.br/acf/lv/1 \
  --translation acf \
  --translation-name "Almeida Corrigida Fiel" \
  --book leviticus \
  --book-name "Leviticus" \
  --book-order 3 \
  --storage file
```

By default, the result is saved to `data/acf/leviticus/001.json`. Use `--output <directory>` to choose another file destination. To store it in SQLite, pass `--storage sqlite`; the default database is `data/bible.sqlite`. Use `--database <file>` to choose another SQLite database. In an interactive terminal, the CLI asks which storage backend to use. Use `--no-interactive` to prevent prompts in scripts and automated environments. Run `npm run crawl -- --help` or `npm run crawl -- crawl --help` to see the available options. The npm script compiles TypeScript to `dist/` before starting the CLI.

The SQLite adapter stores chapter metadata in `chapters` and verse text in `verses`. Re-running a collection updates that chapter and replaces its verses in one transaction.

Each run fetches one chapter. The caller supplies the metadata, so the crawler can be used with other books and translations without a built-in catalog.

## JSON format

Each file contains one chapter and follows this schema:

```json
{
  "schemaVersion": 1,
  "translation": {
    "id": "acf",
    "name": "Almeida Corrigida Fiel"
  },
  "book": {
    "id": "leviticus",
    "name": "Leviticus",
    "order": 3
  },
  "chapter": 1,
  "verses": [
    { "number": 1, "text": "Verse text" }
  ]
}
```

IDs are stable identifiers used in the output path. Names are display labels. The chapter number, book order, and verse numbers are positive integers.

## Project structure

```text
src/
  core/
    models/             # storage-independent chapter data and validation
    ports/              # chapter source and repository contracts
    use-cases/          # coordinates fetching and persistence
  adapters/
    bible-online/       # HTTP fetching, HTML extraction, and source adapter
    storage/            # JSON file and SQLite repository adapters
  cli-options.ts        # validates and normalizes CLI options
  cli.ts                # Commander, Clack prompts, and CLI entry point
dist/                   # generated JavaScript output
tests/
  fixtures/              # reduced sample of real page HTML
  integration/           # mocked fetch and temporary output directory
  unit/                  # extraction, requests, validation, and CLI tests
```

## Tests and checks

```bash
npm test
npm run typecheck
npm run build
```

Tests use Vitest. Unit tests do not access the internet. Integration tests mock the HTTP response and verify both file and SQLite persistence in temporary directories.

GitHub Actions runs a clean install, typecheck, tests, and build for pull requests targeting `main` and pushes to `main`.

## Limitations

- Bíblia Online may change its HTML, which can require updates to the extractor and fixture.
- The crawler fetches one chapter per run. To fetch a whole book, invoke it once per chapter.
- Node's built-in SQLite API is still marked experimental in the Node 22 line.
- The generated `data/` directory, including the default SQLite database, is ignored by Git.
