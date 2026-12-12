import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { PDFDocument, StandardFonts } from 'pdf-lib';
import { compareText } from './compare';
import { compressPdf, cropPdf, MM_TO_PT, repairPdf } from './pageTools';
import { protectPdf } from './protect';
import { PDFJS_WORKER_SRC } from './pdfjs';

async function samplePdf(pages = 3) {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  for (let i = 0; i < pages; i++) {
    doc.addPage([595, 842]).drawText(`Page ${i + 1}`, { x: 50, y: 760, size: 18, font });
  }
  return doc.save({ useObjectStreams: false });
}

/** pdf.js is the reader most browsers use, so it is the right judge here. */
async function openWithPdfJs(bytes: Uint8Array, password?: string) {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.js');
  const task = pdfjs.getDocument({ data: bytes.slice(), password, isEvalSupported: false });
  const doc = await task.promise;
  return doc.numPages;
}

describe('protectPdf', () => {
  it('produces a file that will not open without the password', async () => {
    const bytes = await protectPdf(await samplePdf(2), {
      userPassword: 'correct horse',
      allowPrinting: true,
      allowCopying: false,
      allowEditing: false,
    });
    const raw = new TextDecoder('latin1').decode(bytes);
    expect(raw).toContain('/Encrypt');
    await expect(openWithPdfJs(bytes)).rejects.toMatchObject({ name: 'PasswordException' });
    await expect(openWithPdfJs(bytes, 'wrong')).rejects.toMatchObject({ name: 'PasswordException' });
    expect(await openWithPdfJs(bytes, 'correct horse')).toBe(2);
  });

  it('refuses an empty password instead of returning an open file', async () => {
    await expect(
      protectPdf(await samplePdf(), {
        userPassword: '',
        allowPrinting: true,
        allowCopying: true,
        allowEditing: true,
      }),
    ).rejects.toThrow(/password/i);
  });
});

describe('cropPdf', () => {
  it('shrinks every crop box by the requested millimetres', async () => {
    const bytes = await cropPdf(await samplePdf(2), { top: 10, right: 20, bottom: 10, left: 20 });
    const doc = await PDFDocument.load(bytes);
    for (const page of doc.getPages()) {
      const box = page.getCropBox();
      expect(box.width).toBeCloseTo(595 - 40 * MM_TO_PT, 3);
      expect(box.height).toBeCloseTo(842 - 20 * MM_TO_PT, 3);
      expect(box.x).toBeCloseTo(20 * MM_TO_PT, 3);
    }
  });

  it('rejects margins larger than the page', async () => {
    await expect(cropPdf(await samplePdf(1), { top: 200, right: 0, bottom: 200, left: 0 })).rejects.toThrow(
      /larger than page 1/,
    );
  });
});

describe('repairPdf', () => {
  it('rebuilds a file whose cross-reference table is corrupt', async () => {
    const good = await samplePdf(3);
    // Scramble the xref offsets: viewers that trust them fail, a lenient
    // re-parse that scans for objects still succeeds.
    const text = new TextDecoder('latin1').decode(good);
    const broken = text.replace(/(\d{10}) 00000 n/g, () => '9999999999 00000 n');
    const result = await repairPdf(new TextEncoder().encode(broken));
    expect(result.recovered).toBe(3);
    expect(result.failedPages).toEqual([]);
    expect((await PDFDocument.load(result.bytes)).getPageCount()).toBe(3);
  });

  it('says so plainly when nothing can be recovered', async () => {
    await expect(repairPdf(new TextEncoder().encode('not a pdf at all'))).rejects.toThrow(/damaged|read/i);
  });
});

describe('compressPdf', () => {
  it('reports the real size and never claims a saving it did not make', async () => {
    const input = await samplePdf(5);
    const result = await compressPdf(input);
    expect(result.originalSize).toBe(input.byteLength);
    expect(result.size).toBe(result.bytes.byteLength);
    if (result.reduced) expect(result.size).toBeLessThan(input.byteLength);
    else expect(result.bytes).toBe(input);
    expect((await PDFDocument.load(result.bytes)).getPageCount()).toBe(5);
  });
});

describe('compareText', () => {
  it('counts added and removed words', () => {
    const result = compareText('the quick brown fox', 'the slow brown fox jumps');
    expect(result.removedWords).toBe(1);
    expect(result.addedWords).toBe(2);
    expect(result.identical).toBe(false);
  });

  it('recognises identical text', () => {
    expect(compareText('same words', 'same words').identical).toBe(true);
  });
});

describe('pdf.js worker', () => {
  // A mismatch makes pdf.js throw "Setting up fake worker failed" on every file,
  // which is exactly how PDF to Word and PDF to Excel broke in production.
  it('serves the worker that matches the installed pdfjs-dist', () => {
    const pkg = JSON.parse(
      readFileSync(join(process.cwd(), 'node_modules', 'pdfjs-dist', 'package.json'), 'utf8'),
    );
    const worker = readFileSync(join(process.cwd(), 'public', PDFJS_WORKER_SRC), 'utf8');
    expect(worker).toContain(`"${pkg.version}"`);
  });
});

describe('unlockPdf', () => {
  it('removes a password the user knows, and the result opens without one', async () => {
    const { unlockPdf } = await import('./unlock');
    const locked = await protectPdf(await samplePdf(2), {
      userPassword: 'open sesame',
      allowPrinting: true,
      allowCopying: true,
      allowEditing: true,
    });
    const unlocked = await unlockPdf(locked, 'open sesame');
    expect(await openWithPdfJs(unlocked)).toBe(2);
  });

  it('says so when the password is wrong', async () => {
    const { unlockPdf } = await import('./unlock');
    const locked = await protectPdf(await samplePdf(1), {
      userPassword: 'right',
      allowPrinting: true,
      allowCopying: true,
      allowEditing: true,
    });
    await expect(unlockPdf(locked, 'wrong')).rejects.toThrow(/not correct/);
  });
});

describe('splitPdf', () => {
  it('splits every N pages into separate documents', async () => {
    const { splitPdf } = await import('./split');
    const { outputs } = await splitPdf(await samplePdf(5), { mode: 'every', size: 2 });
    expect(outputs.map((o) => o.range)).toEqual([[1, 2], [3, 4], [5, 5]]);
    const counts = await Promise.all(outputs.map(async (o) => (await PDFDocument.load(o.bytes)).getPageCount()));
    expect(counts).toEqual([2, 2, 1]);
  });

  it('splits by custom ranges and validates them', async () => {
    const { splitPdf, parseRanges } = await import('./split');
    const { outputs } = await splitPdf(await samplePdf(6), { mode: 'ranges', ranges: '1-3, 6' });
    expect(outputs.map((o) => o.range)).toEqual([[1, 3], [6, 6]]);
    expect(() => parseRanges('0-2', 6)).toThrow(/outside/);
    expect(() => parseRanges('4-2', 6)).toThrow(/outside/);
    expect(() => parseRanges('abc', 6)).toThrow(/not a page/);
    expect(() => parseRanges('7', 6)).toThrow(/outside/);
  });
});
