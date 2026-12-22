import type { DiscoveredBook } from "../models/book-discovery";

export interface BookSource {
  discoverBook(
    translationId: string,
    bookName: string,
  ): Promise<DiscoveredBook>;
}
