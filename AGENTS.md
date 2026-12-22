# Agent guidance

## Project conventions

- This is an ESM TypeScript project using NodeNext. Use `.ts` extensions for relative imports; `rewriteRelativeImportExtensions` rewrites them for the emitted JavaScript.
- Keep storage-independent chapter models and ports in `src/core/`. Core use cases must depend on ports, not adapters.
- Keep external integrations in `src/adapters/`: source adapters implement `ChapterSource`, and persistence adapters implement `ChapterRepository`.
- Keep command-line parsing and prompts in `src/cli.ts` and input normalization in `src/cli-options.ts`.
- Preserve the versioned chapter data contract in `src/core/models/chapter.ts` unless a change explicitly requires a data format migration.
- Keep generated output (`dist/`, `data/`) and installed dependencies (`node_modules/`) out of source changes.

## Tests and validation

- Follow TDD for behavior changes: add or update focused Vitest coverage before implementing the behavior.
- Unit tests must not require network access. Mock `fetch` for HTTP behavior and use temporary directories for filesystem behavior.
- Add integration coverage when a change affects the flow across fetch, extraction, and persistence; avoid duplicating unit assertions.
- Before completing a code change, run `npm run typecheck`, `npm test`, and `npm run build` when the environment permits.
- Do not update snapshots or fixtures to hide a regression; explain and test the behavior change instead.

## CLI behavior

- Preserve explicit options for automation and the interactive Clack flow for terminal use.
- Keep persistence selection in the CLI composition root; the core use case must not know whether data is stored in files, SQLite, or another backend.
- Keep validation shared between interactive and scripted input through `normalizeChapterOptions`.
- Use `--no-interactive` in automated command examples where prompting could otherwise be relevant.

## Pull requests

- Target `main` and keep each pull request focused on one modernization step.
- Describe user-visible changes and list the checks that were run.
