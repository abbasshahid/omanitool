import { describe, expect, it } from 'vitest';
import { crc32 } from 'node:zlib';
import { PDFDocument, StandardFonts } from 'pdf-lib';
import { decodeJwt } from './jwt';
import { buildQrPayload, contrastRatio, escapeWifi, type QrFields } from './qr';
import { sniffImage, stripJpegMetadata, stripPngMetadata } from './image/metadata';
import { isHeic, outputName } from './image/convert';
import { assemblePdf } from './pdf/rasterize';
import { alignmentCenters, buildScene, centerBox, qrMatrix, sceneToSvg, type QrDesign } from './qrDesign';

// ------------------------------------------------------------------ JWT
const b64url = (value: object | string) =>
  Buffer.from(typeof value === 'string' ? value : JSON.stringify(value)).toString('base64url');
const token = (payload: object) => `${b64url({ alg: 'HS256', typ: 'JWT' })}.${b64url(payload)}.c2lnbmF0dXJl`;

describe('decodeJwt', () => {
  it('decodes header, payload and time claims', () => {
    const decoded = decodeJwt(token({ sub: '42', name: 'Zoë', iat: 1700000000, exp: 1700003600 }), new Date(1700001000_000));
    expect(decoded.header.alg).toBe('HS256');
    expect(decoded.payload.name).toBe('Zoë'); // UTF-8 survives
    expect(decoded.times.map((t) => t.claim)).toEqual(['exp', 'iat']);
    expect(decoded.times[0].date.toISOString()).toBe('2023-11-14T23:13:20.000Z');
    expect(decoded.expired).toBe(false);
  });

  it('reports expiry and not-before relative to now', () => {
    const decoded = decodeJwt(token({ exp: 100, nbf: 9999999999 }), new Date(200_000));
    expect(decoded.expired).toBe(true);
    expect(decoded.notYetValid).toBe(true);
  });

  it('accepts a pasted "Bearer " prefix', () => {
    expect(decodeJwt(`Bearer ${token({ a: 1 })}`).payload.a).toBe(1);
  });

  it('explains malformed and encrypted tokens', () => {
    expect(() => decodeJwt('abc.def')).toThrow(/three parts/);
    expect(() => decodeJwt('a.b.c.d.e')).toThrow(/encrypted/);
    expect(() => decodeJwt(`${b64url('not json')}.${b64url({})}.x`)).toThrow(/header/);
    expect(() => decodeJwt('a$b.c.d')).toThrow(/Base64URL/);
  });
});

// ------------------------------------------------------------------- QR
const fields = (patch: Partial<QrFields>): QrFields => ({
  text: '', ssid: '', password: '', security: 'WPA', hidden: false, email: '', subject: '', phone: '', ...patch,
});

describe('QR payloads', () => {
  it('adds https:// to bare domains but keeps explicit schemes', () => {
    expect(buildQrPayload('url', fields({ text: 'example.com' }))).toBe('https://example.com');
    expect(buildQrPayload('url', fields({ text: 'http://x.test' }))).toBe('http://x.test');
  });

  it('formats Wi-Fi with escaping', () => {
    expect(escapeWifi('a;b,c:d"e\\f')).toBe('a\\;b\\,c\\:d\\"e\\\\f');
    expect(buildQrPayload('wifi', fields({ ssid: 'Home;Net', password: 'p:w' }))).toBe('WIFI:T:WPA;S:Home\\;Net;P:p\\:w;;');
    expect(buildQrPayload('wifi', fields({ ssid: 'Open', security: 'nopass', hidden: true }))).toBe('WIFI:T:nopass;S:Open;H:true;;');
  });

  it('formats email and phone', () => {
    expect(buildQrPayload('email', fields({ email: 'a@b.co', subject: 'Hi there' }))).toBe('mailto:a@b.co?subject=Hi%20there');
    expect(buildQrPayload('phone', fields({ phone: '+43 (1) 234-567' }))).toBe('tel:+431234567');
  });

  it('computes WCAG contrast', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 0);
    expect(contrastRatio('#777777', '#888888')).toBeLessThan(1.5);
  });
});

// ------------------------------------------------------------- metadata
function jpegWith(segments: [number, number[]][]) {
  const bytes = [0xff, 0xd8];
  for (const [marker, data] of segments) {
    const length = data.length + 2;
    bytes.push(0xff, marker, length >> 8, length & 0xff, ...data);
  }
  bytes.push(0xff, 0xda, 0x00, 0x02, 0x11, 0x22, 0x33, 0xff, 0xd9); // SOS + "image data" + EOI
  return new Uint8Array(bytes);
}

function pngChunk(type: string, data: number[]) {
  const body = Buffer.from([...Buffer.from(type, 'latin1'), ...data]);
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE(crc32(body) >>> 0, 8 + data.length);
  return [...out];
}

describe('metadata stripping', () => {
  it('removes EXIF/XMP, IPTC and comments from a JPEG, keeping JFIF, ICC and image data', () => {
    const exif = [...Buffer.from('Exif\0\0GPS 48.2N 16.3E')];
    const input = jpegWith([
      [0xe0, [...Buffer.from('JFIF\0')]],
      [0xe1, exif],
      [0xe2, [...Buffer.from('ICC_PROFILE\0')]],
      [0xed, [...Buffer.from('Photoshop 3.0')]],
      [0xfe, [...Buffer.from('a comment')]],
    ]);
    const out = Buffer.from(stripJpegMetadata(input));
    expect(out.includes('GPS')).toBe(false);
    expect(out.includes('Photoshop')).toBe(false);
    expect(out.includes('comment')).toBe(false);
    expect(out.includes('JFIF')).toBe(true);
    expect(out.includes('ICC_PROFILE')).toBe(true);
    expect([...out.subarray(-9)]).toEqual([0xff, 0xda, 0x00, 0x02, 0x11, 0x22, 0x33, 0xff, 0xd9]);
  });

  it('removes text, EXIF and time chunks from a PNG, keeping valid image chunks', () => {
    const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
    const input = new Uint8Array([
      ...signature,
      ...pngChunk('IHDR', [0, 0, 0, 1, 0, 0, 0, 1, 8, 2, 0, 0, 0]),
      ...pngChunk('tEXt', [...Buffer.from('Author\0Jane')]),
      ...pngChunk('eXIf', [...Buffer.from('MM\0*GPS')]),
      ...pngChunk('sRGB', [0]),
      ...pngChunk('IDAT', [1, 2, 3]),
      ...pngChunk('IEND', []),
    ]);
    const out = Buffer.from(stripPngMetadata(input));
    expect(out.includes('Jane')).toBe(false);
    expect(out.includes('GPS')).toBe(false);
    for (const kept of ['IHDR', 'sRGB', 'IDAT', 'IEND']) expect(out.includes(kept)).toBe(true);
  });

  it('identifies formats and rejects the wrong one', () => {
    expect(sniffImage(new Uint8Array([0xff, 0xd8, 0xff]))).toBe('jpeg');
    expect(sniffImage(new Uint8Array([1, 2, 3]))).toBe('other');
    expect(() => stripPngMetadata(new Uint8Array([0xff, 0xd8]))).toThrow(/PNG/);
  });
});

describe('conversion helpers', () => {
  it('recognises HEIC by type or extension and names outputs', () => {
    expect(isHeic({ name: 'IMG_0001.HEIC', type: '' })).toBe(true);
    expect(isHeic({ name: 'x.jpg', type: 'image/heif' })).toBe(true);
    expect(isHeic({ name: 'x.jpg', type: 'image/jpeg' })).toBe(false);
    expect(outputName('IMG_0001.HEIC', 'image/jpeg')).toBe('IMG_0001.jpg');
  });
});

// --------------------------------------------------------------- redact
// Minimal JPEG header (SOI + SOF0 1×1 greyscale + EOI): enough for pdf-lib to embed.
// A fresh Uint8Array, not a pooled Buffer, because pdf-lib reads `.buffer` from offset 0.
const TINY_JPEG = new Uint8Array([
  0xff, 0xd8, 0xff, 0xc0, 0x00, 0x0b, 0x08, 0x00, 0x01, 0x00, 0x01, 0x01, 0x01, 0x11, 0x00, 0xff, 0xd9,
]);

async function textByPage(bytes: Uint8Array) {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.js');
  const doc = await pdfjs.getDocument({ data: bytes.slice(), isEvalSupported: false }).promise;
  const pages: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const content = await (await doc.getPage(i)).getTextContent();
    pages.push(content.items.map((item) => ('str' in item ? item.str : '')).join(' '));
  }
  return pages;
}

describe('assemblePdf (redaction and strong compression)', () => {
  it('replaces chosen pages with images so their text is gone, and leaves others intact', async () => {
    const doc = await PDFDocument.create();
    const font = await doc.embedFont(StandardFonts.Helvetica);
    doc.setTitle('Secret project');
    for (const word of ['public', 'CONFIDENTIAL-SSN-123', 'appendix']) {
      doc.addPage([595, 842]).drawText(word, { x: 50, y: 700, size: 14, font });
    }
    const source = await doc.save();

    const out = await assemblePdf(source, new Map([[1, { jpeg: TINY_JPEG, width: 595, height: 842 }]]));
    const text = await textByPage(out);
    expect(text).toHaveLength(3);
    expect(text[0]).toContain('public');
    expect(text[1]).not.toContain('CONFIDENTIAL');
    expect(text[2]).toContain('appendix');
    expect(Buffer.from(out).includes('CONFIDENTIAL')).toBe(false);
    // Document metadata from the source is not carried over.
    expect((await PDFDocument.load(out)).getTitle()).toBeUndefined();
  });
});

// ------------------------------------------------------------ QR design

const baseDesign: QrDesign = {
  foreground: '#000000',
  background: '#ffffff',
  eyeColor: '#000000',
  transparent: false,
  moduleStyle: 'square',
  eyeStyle: 'square',
  margin: 4,
  center: null,
  centerScale: 0.22,
  caption: null,
};

describe('styled QR scenes', () => {
  const matrix = qrMatrix('https://example.com/menu', 'H');
  const count = (path: string) => (path.match(/M/g) ?? []).length;

  it('places alignment patterns where ISO/IEC 18004 Annex E puts them', () => {
    expect(alignmentCenters(21)).toEqual([]); // version 1
    expect(alignmentCenters(25)).toEqual([[18, 18]]); // version 2
    const v7 = alignmentCenters(45); // version 7: rows/cols 6, 22, 38
    expect(v7).toHaveLength(6);
    expect(v7).toEqual(expect.arrayContaining([[6, 22], [22, 6], [22, 22], [22, 38], [38, 22], [38, 38]]));
    expect(alignmentCenters(177)).toHaveLength(46); // version 40
    // Every alignment centre is dark in a real code.
    for (const [r, c] of alignmentCenters(matrix.size)) expect(matrix.dark(r, c)).toBe(true);
  });

  it('keeps the centre badge on the module grid and within bounds', () => {
    for (const size of [21, 25, 29, 33, 57]) {
      for (const scale of [0.1, 0.22, 0.3, 0.9]) {
        const box = centerBox(size, scale);
        expect(Number.isInteger(box.start)).toBe(true);
        expect(box.start * 2 + box.side).toBe(size);
        expect(box.side).toBeLessThanOrEqual(Math.round(size * 0.3) + 1);
      }
    }
  });

  it('draws one square per dark data module, and clears the ones under a badge', () => {
    const plain = buildScene(matrix, baseDesign);
    const n = matrix.size;
    let dark = 0;
    for (let r = 0; r < n; r++)
      for (let c = 0; c < n; c++) {
        const finder = (r < 7 && c < 7) || (r < 7 && c >= n - 7) || (r >= n - 7 && c < 7);
        const align = alignmentCenters(n).some(([ar, ac]) => Math.abs(r - ar) <= 2 && Math.abs(c - ac) <= 2);
        if (matrix.dark(r, c) && !finder && !align) dark++;
      }
    expect(count(plain.modules)).toBe(dark);
    expect(plain.width).toBe(n + 8);
    expect(plain.height).toBe(n + 8);

    const withText = buildScene(matrix, { ...baseDesign, center: { kind: 'text', text: 'ACME' } });
    expect(count(withText.modules)).toBeLessThan(dark);
    expect(withText.plate).toBeDefined();
    expect(withText.centerText?.text).toBe('ACME');
  });

  it('fits a wide logo inside the badge without distorting it', () => {
    const scene = buildScene(matrix, { ...baseDesign, center: { kind: 'logo', href: 'data:image/png;base64,AA==', aspect: 3 } });
    expect(scene.logo!.width / scene.logo!.height).toBeCloseTo(3, 5);
    expect(scene.logo!.width).toBeLessThanOrEqual(scene.plate!.size);
  });

  it('adds space for a caption, and a frame for the banner style', () => {
    const plain = buildScene(matrix, { ...baseDesign, caption: { text: 'Scan me', style: 'plain' } });
    expect(plain.height).toBeGreaterThan(plain.width);
    expect(plain.border).toBeUndefined();
    const banner = buildScene(matrix, { ...baseDesign, caption: { text: 'Scan me', style: 'banner' } });
    expect(banner.border).toBeDefined();
    expect(banner.caption!.onBand).toBe(true);
  });

  it('writes valid, escaped SVG for every style', () => {
    for (const moduleStyle of ['square', 'rounded', 'dots'] as const) {
      for (const eyeStyle of ['square', 'rounded', 'circle'] as const) {
        const design = { ...baseDesign, moduleStyle, eyeStyle, caption: { text: 'Tom & Jerry <Café>', style: 'banner' as const } };
        const svg = sceneToSvg(buildScene(matrix, design), design, 512);
        expect(svg).toMatch(/^<svg [^>]*viewBox="0 0 \d+/);
        expect(svg).toContain('Tom &amp; Jerry &lt;Café&gt;');
        expect(svg).not.toMatch(/NaN|undefined/);
      }
    }
  });

  it('leaves the background out when transparent', () => {
    const design = { ...baseDesign, transparent: true };
    expect(sceneToSvg(buildScene(matrix, design), design)).not.toContain('fill="#ffffff"');
  });
});
