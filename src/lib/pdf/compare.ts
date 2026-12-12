import { diffWords } from 'diff';
import { extractPages, pagesToText } from './text';

export interface DiffPart {
  value: string;
  added?: boolean;
  removed?: boolean;
}

export interface Comparison {
  parts: DiffPart[];
  addedWords: number;
  removedWords: number;
  identical: boolean;
}

const countWords = (text: string) => text.split(/\s+/).filter(Boolean).length;

/** Word-level comparison of two texts. Pure, so it is unit-tested directly. */
export function compareText(before: string, after: string): Comparison {
  const parts = diffWords(before, after).map(({ value, added, removed }) => ({
    value,
    added,
    removed,
  }));
  const addedWords = parts.filter((p) => p.added).reduce((n, p) => n + countWords(p.value), 0);
  const removedWords = parts.filter((p) => p.removed).reduce((n, p) => n + countWords(p.value), 0);
  return { parts, addedWords, removedWords, identical: addedWords === 0 && removedWords === 0 };
}

/**
 * Compares the text layer of two PDFs. Layout, images and formatting are not
 * compared, and a scanned PDF has no text to compare until it has been OCR'd.
 */
export async function comparePdfs(before: ArrayBuffer, after: ArrayBuffer) {
  const [a, b] = await Promise.all([extractPages(before), extractPages(after)]);
  const textA = pagesToText(a);
  const textB = pagesToText(b);
  if (!textA.trim() && !textB.trim()) {
    throw new Error('Neither PDF has a text layer. Run scanned files through OCR PDF first.');
  }
  return { ...compareText(textA, textB), pagesBefore: a.length, pagesAfter: b.length };
}
