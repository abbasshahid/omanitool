/**
 * Crop, repair and compress — the three PDF tools that used to be simulated
 * with a timer. Each is a pure function over bytes, so it is unit-tested in
 * pageTools.test.ts rather than trusted.
 */
import { PDFDocument } from 'pdf-lib';

export const MM_TO_PT = 72 / 25.4;

export interface Margins {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

/**
 * Trims the given margins (in millimetres) off every page by setting its crop
 * box. The content outside the box is hidden by every PDF viewer, but it is not
 * deleted from the file — cropping is not redaction.
 */
export async function cropPdf(data: ArrayBuffer | Uint8Array, marginsMm: Margins) {
  const doc = await PDFDocument.load(data);
  const m = {
    top: marginsMm.top * MM_TO_PT,
    right: marginsMm.right * MM_TO_PT,
    bottom: marginsMm.bottom * MM_TO_PT,
    left: marginsMm.left * MM_TO_PT,
  };
  if (Object.values(m).some((value) => !Number.isFinite(value) || value < 0)) {
    throw new Error('Margins must be zero or more.');
  }

  doc.getPages().forEach((page, index) => {
    const box = page.getCropBox();
    const width = box.width - m.left - m.right;
    const height = box.height - m.top - m.bottom;
    if (width < 10 || height < 10) {
      throw new Error(`The margins are larger than page ${index + 1}. Use smaller values.`);
    }
    page.setCropBox(box.x + m.left, box.y + m.bottom, width, height);
  });

  return doc.save();
}

export interface RepairResult {
  bytes: Uint8Array;
  recovered: number;
  total: number;
  failedPages: number[];
}

/**
 * Re-reads a damaged PDF leniently and copies every page that still parses into
 * a fresh document, which rebuilds the cross-reference table and drops broken
 * objects. It cannot recover a file whose page tree is unreadable.
 */
export async function repairPdf(data: ArrayBuffer | Uint8Array): Promise<RepairResult> {
  let source: PDFDocument;
  try {
    source = await PDFDocument.load(data, {
      ignoreEncryption: true,
      throwOnInvalidObject: false,
      updateMetadata: false,
    });
  } catch {
    throw new Error(
      'This file is too damaged to read: its page structure could not be found. No pages could be recovered.',
    );
  }
  if (source.isEncrypted) {
    throw new Error('This PDF is password protected. Unlock it first, then repair it.');
  }

  const total = source.getPageCount();
  const output = await PDFDocument.create();
  const failedPages: number[] = [];

  for (let index = 0; index < total; index++) {
    try {
      const [page] = await output.copyPages(source, [index]);
      output.addPage(page);
    } catch {
      failedPages.push(index + 1);
    }
  }

  if (output.getPageCount() === 0) {
    throw new Error('None of the pages in this file could be read.');
  }

  return {
    bytes: await output.save(),
    recovered: output.getPageCount(),
    total,
    failedPages,
  };
}

export interface CompressResult {
  bytes: Uint8Array;
  originalSize: number;
  size: number;
  /** False when re-saving did not help; `bytes` is then the original file. */
  reduced: boolean;
}

/**
 * Lossless structural compression: packs objects into compressed object
 * streams and drops objects no page refers to. It does not re-encode images, so
 * scanned or photo-heavy PDFs shrink little. If the result is not smaller, the
 * original is returned unchanged and `reduced` is false — the caller must say
 * so rather than invent a saving.
 */
export async function compressPdf(data: ArrayBuffer | Uint8Array): Promise<CompressResult> {
  const input = data instanceof Uint8Array ? data : new Uint8Array(data);
  const source = await PDFDocument.load(input, { updateMetadata: false });
  if (source.isEncrypted) {
    throw new Error('This PDF is password protected. Unlock it first, then compress it.');
  }

  // Copying pages into a new document leaves unreferenced objects behind.
  const output = await PDFDocument.create({ updateMetadata: false });
  const pages = await output.copyPages(source, source.getPageIndices());
  pages.forEach((page) => output.addPage(page));
  const title = source.getTitle();
  if (title) output.setTitle(title);

  const bytes = await output.save({ useObjectStreams: true });
  const reduced = bytes.byteLength < input.byteLength;
  return {
    bytes: reduced ? bytes : input,
    originalSize: input.byteLength,
    size: reduced ? bytes.byteLength : input.byteLength,
    reduced,
  };
}
