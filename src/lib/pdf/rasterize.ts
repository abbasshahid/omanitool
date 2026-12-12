/**
 * Turning PDF pages into images and back. Used by two tools:
 *
 * - Compress PDF "strong" mode: every page becomes a JPEG, which shrinks
 *   scans dramatically but makes text unselectable.
 * - Redact PDF: only pages with redactions become images, with black boxes
 *   burned into the pixels, so the covered text no longer exists in the file.
 *
 * `assemblePdf` is pure pdf-lib and unit-tested; `renderPage` needs a browser.
 */
import { PDFDocument } from 'pdf-lib';
import { loadPdfJs } from './pdfjs';

export interface PageImage {
  /** JPEG bytes. */
  jpeg: Uint8Array;
  /** Page size in PDF points, as displayed (rotation already applied). */
  width: number;
  height: number;
}

/** Normalised 0–1 rectangle, origin top-left, relative to the displayed page. */
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Builds a new PDF: pages listed in `replacements` become their image, all
 * others are copied unchanged. The new document starts empty, so the source's
 * metadata, bookmarks and attachments are not carried over.
 */
export async function assemblePdf(
  source: ArrayBuffer | Uint8Array,
  replacements: Map<number, PageImage>,
): Promise<Uint8Array> {
  const src = await PDFDocument.load(source);
  const out = await PDFDocument.create();
  for (let index = 0; index < src.getPageCount(); index++) {
    const image = replacements.get(index);
    if (image) {
      const embedded = await out.embedJpg(image.jpeg);
      const page = out.addPage([image.width, image.height]);
      page.drawImage(embedded, { x: 0, y: 0, width: image.width, height: image.height });
    } else {
      const [copied] = await out.copyPages(src, [index]);
      out.addPage(copied);
    }
  }
  return out.save({ useObjectStreams: true });
}

type PdfJsDocument = Awaited<ReturnType<Awaited<ReturnType<typeof loadPdfJs>>['getDocument']>['promise']>;

export async function openPdf(data: ArrayBuffer): Promise<PdfJsDocument> {
  const pdfjs = await loadPdfJs();
  // pdf.js takes ownership of the buffer it is given, so hand it a copy.
  return pdfjs.getDocument({ data: new Uint8Array(data.slice(0)) }).promise;
}

/** Renders one page (1-based) to an image blob, optionally burning in black boxes. */
export async function renderPageBlob(
  doc: PdfJsDocument,
  pageNumber: number,
  {
    dpi,
    quality = 0.92,
    type = 'image/jpeg',
    rects = [],
  }: { dpi: number; quality?: number; type?: 'image/jpeg' | 'image/png'; rects?: Rect[] },
): Promise<{ blob: Blob; width: number; height: number; pixelWidth: number; pixelHeight: number }> {
  const page = await doc.getPage(pageNumber);
  const base = page.getViewport({ scale: 1 });
  const viewport = page.getViewport({ scale: dpi / 72 });
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(viewport.width);
  canvas.height = Math.ceil(viewport.height);
  const context = canvas.getContext('2d')!;
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  await page.render({ canvasContext: context, viewport }).promise;

  context.fillStyle = '#000000';
  for (const rect of rects) {
    context.fillRect(rect.x * canvas.width, rect.y * canvas.height, rect.w * canvas.width, rect.h * canvas.height);
  }

  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not render the page.'))), type, quality),
  );
  const pixelWidth = canvas.width;
  const pixelHeight = canvas.height;
  page.cleanup();
  canvas.width = canvas.height = 0; // release the bitmap promptly on mobile
  return { blob, width: base.width, height: base.height, pixelWidth, pixelHeight };
}

/** Renders one page to JPEG bytes sized for `assemblePdf`. */
export async function renderPage(
  doc: PdfJsDocument,
  pageNumber: number,
  options: { dpi: number; quality: number; rects?: Rect[] },
): Promise<PageImage> {
  const { blob, width, height } = await renderPageBlob(doc, pageNumber, { ...options, type: 'image/jpeg' });
  return { jpeg: new Uint8Array(await blob.arrayBuffer()), width, height };
}
