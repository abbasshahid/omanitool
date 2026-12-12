import { PDFDocument } from 'pdf-lib';

/**
 * Parses "1-3, 7, 10-12" into 1-based page ranges, validated against the page
 * count. Each comma-separated part becomes one output file when splitting.
 */
export function parseRanges(input: string, pageCount: number): [number, number][] {
  const parts = input.split(',').map((part) => part.trim()).filter(Boolean);
  if (!parts.length) throw new Error('Enter at least one page or range, such as 1-3, 5.');
  return parts.map((part) => {
    const match = part.match(/^(\d+)\s*(?:-\s*(\d+))?$/);
    if (!match) throw new Error(`"${part}" is not a page or a range like 2-5.`);
    const start = Number(match[1]);
    const end = match[2] ? Number(match[2]) : start;
    if (start < 1 || end > pageCount || start > end) {
      throw new Error(`"${part}" is outside pages 1–${pageCount}.`);
    }
    return [start, end];
  });
}

/** Ranges of `size` pages covering the whole document. */
export function chunkRanges(pageCount: number, size: number): [number, number][] {
  if (!Number.isInteger(size) || size < 1) throw new Error('Pages per file must be 1 or more.');
  const ranges: [number, number][] = [];
  for (let start = 1; start <= pageCount; start += size) {
    ranges.push([start, Math.min(start + size - 1, pageCount)]);
  }
  return ranges;
}

export type SplitMode = { mode: 'every'; size: number } | { mode: 'ranges'; ranges: string };

export async function splitPdf(data: ArrayBuffer | Uint8Array, how: SplitMode) {
  const source = await PDFDocument.load(data);
  const count = source.getPageCount();
  const ranges = how.mode === 'every' ? chunkRanges(count, how.size) : parseRanges(how.ranges, count);

  const outputs: { range: [number, number]; bytes: Uint8Array }[] = [];
  for (const [start, end] of ranges) {
    const doc = await PDFDocument.create();
    const indices = Array.from({ length: end - start + 1 }, (_, i) => start - 1 + i);
    (await doc.copyPages(source, indices)).forEach((page) => doc.addPage(page));
    outputs.push({ range: [start, end], bytes: await doc.save() });
  }
  return { pageCount: count, outputs };
}
