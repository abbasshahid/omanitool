/**
 * The one place pdf.js is loaded.
 *
 * pdf.js refuses to run when its API and worker versions differ, and it fails
 * with an opaque "Setting up fake worker failed". Several tools used to point at
 * different workers — a 4.x build in /public, a cdnjs URL that does not exist
 * for 3.x, and unpkg — so PDF to Word, PDF to Excel and PDF to JPG were broken.
 *
 * The worker is now copied from the installed `pdfjs-dist` into
 * /public/lib/pdfjs-dist, served from our own origin (no third-party request,
 * works offline once cached), and `pdfjs.test.ts` fails the build if the copy
 * and the package ever drift apart. After upgrading pdfjs-dist, run:
 *
 *   cp node_modules/pdfjs-dist/build/pdf.worker.min.js public/lib/pdfjs-dist/
 */
export const PDFJS_WORKER_SRC = '/lib/pdfjs-dist/pdf.worker.min.js';

type PdfJs = typeof import('pdfjs-dist');

let loading: Promise<PdfJs> | null = null;

export function loadPdfJs(): Promise<PdfJs> {
  loading ??= import('pdfjs-dist').then((pdfjs) => {
    pdfjs.GlobalWorkerOptions.workerSrc = PDFJS_WORKER_SRC;
    return pdfjs;
  });
  return loading;
}
