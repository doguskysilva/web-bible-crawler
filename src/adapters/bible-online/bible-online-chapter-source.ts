import type { ChapterData, ChapterMetadata } from "../../core/models/chapter";
import type { ChapterSource } from "../../core/ports/chapter-source";
import { extractChapter } from "./extract-chapter";
import { fetchChapter } from "./fetch-chapter";
import type { FetchImplementation } from "./fetch-chapter";

export class BibleOnlineChapterSource implements ChapterSource {
  constructor(
    private readonly fetchImpl: FetchImplementation = globalThis.fetch,
  ) {}

  async fetchChapter(
    url: string | URL,
    metadata: ChapterMetadata,
  ): Promise<ChapterData> {
    const html = await fetchChapter(url, { fetchImpl: this.fetchImpl });
    return extractChapter(html, metadata);
  }
}
