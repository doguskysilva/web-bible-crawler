# Web Bible Crawler

A command-line tool that fetches a chapter or an entire book from Bíblia Online and saves the verses as JSON files or to SQLite.

The original legacy code is preserved in the [`archive/codex-vetus`](https://github.com/doguskysilva/web-bible-crawler/tree/archive/codex-vetus) branch. The current `main` branch contains the modernized TypeScript project.

## Requirements

- Bun 1.5 or newer.
- Internet access to fetch a chapter.

## Install

```bash
bun install
```

## Fetch a chapter

In an interactive terminal, run the command without options and follow the prompts:

```bash
bun run crawl -- crawl chapter
```

For scripts and automation, provide the chapter URL and translation and book metadata as options. The chapter number is read from the final numeric segment of the URL. File storage is the default.

```bash
bun run crawl -- \
  crawl chapter \
  --url https://www.bibliaonline.com.br/acf/lv/1 \
  --translation acf \
  --translation-name "Almeida Corrigida Fiel" \
  --book leviticus \
  --book-name "Leviticus" \
  --book-order 3 \
  --storage file
```

By default, the result is saved to `data/acf/leviticus/001.json`. Use `--output <directory>` to choose another file destination. To store it in SQLite, pass `--storage sqlite`; the default database is `data/bible.sqlite`. Use `--database <file>` to choose another SQLite database. In an interactive terminal, the CLI asks which storage backend to use. Use `--no-interactive` to prevent prompts in scripts and automated environments. Run `bun run crawl -- --help` or `bun run crawl -- crawl --help` to see the available options. Bun runs the TypeScript CLI directly without generating JavaScript files.

## Fetch a whole book

Pass a book name or Bíblia Online abbreviation. The crawler reads the translation's book index to resolve the book, its canonical order, and its chapter count. It then fetches chapter 1 to extract translation and book metadata and saves every chapter in order. The default translation is ACF; `--translation` selects another translation.

```bash
bun run crawl -- crawl book Joel --no-interactive
```

Joel has three chapters, so this run discovers and saves chapters 1, 2, and 3 without a chapter count or manually supplied metadata. To use another translation and SQLite:

```bash
bun run crawl -- crawl book Joel --translation nvi --storage sqlite --no-interactive
```

The book name can also be its Bíblia Online abbreviation, such as `jl`. If a name matches more than one catalog entry, the CLI reports the ambiguity.

The SQLite adapter stores chapter metadata in `chapters` and verse text in `verses`. Re-running a collection updates that chapter and replaces its verses in one transaction.

The single-chapter command remains available for a direct URL. Whole-book collection uses the live translation catalog, so it does not need a locally maintained list of books and chapter counts.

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
  "verses": [{ "number": 1, "text": "Verse text" }]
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
    bible-online/       # HTTP fetching, catalog discovery, HTML extraction, and source adapters
    storage/            # JSON file and SQLite repository adapters
  cli-options.ts        # validates and normalizes CLI options
  cli.ts                # Commander, Clack prompts, and CLI entry point
tests/
  fixtures/              # reduced sample of real page HTML
  integration/           # mocked fetch and temporary output directory
  unit/                  # extraction, requests, validation, and CLI tests
```

## Tests and checks

```bash
bun test
bun check
bun lint
bun fmt --check
```

Tests use Bun's native test runner. Unit tests do not access the internet. Integration tests mock the HTTP response and verify both file and SQLite persistence in temporary directories.

GitHub Actions runs Bun's type checker, test runner, and linter for pull requests targeting `main` and pushes to `main`.

## Limitations

- Bíblia Online may change its HTML, which can require updates to the extractor and fixture.
- The live book catalog must remain available for whole-book discovery.
- SQLite persistence uses Bun's native `bun:sqlite` API.
- The generated `data/` directory, including the default SQLite database, is ignored by Git.
