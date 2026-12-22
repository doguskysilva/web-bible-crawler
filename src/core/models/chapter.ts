export interface Translation {
  id: string;
  name: string;
}

export interface Book {
  id: string;
  name: string;
  order: number;
}

export interface Verse {
  number: number;
  text: string;
}

export interface ChapterMetadata {
  translation: Translation;
  book: Book;
  chapter: number;
}

export interface ChapterData extends ChapterMetadata {
  schemaVersion: 1;
  verses: Verse[];
}
