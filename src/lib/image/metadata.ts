/**
 * Lossless metadata removal. Re-drawing an image on a canvas also drops its
 * metadata, but re-encodes the pixels; for JPEG and PNG the metadata lives in
 * separate segments/chunks, so it can be cut out with the image data untouched.
 */

/**
 * JPEG: drops APP1 (EXIF, XMP — where GPS lives), APP13 (IPTC/Photoshop) and
 * COM (comments). Keeps APP0 (JFIF), APP2 (ICC colour profile) and APP14
 * (Adobe colour transform), which affect how the image looks.
 */
export function stripJpegMetadata(input: Uint8Array): Uint8Array {
  if (input[0] !== 0xff || input[1] !== 0xd8) throw new Error('Not a JPEG file.');
  const out: Uint8Array[] = [input.subarray(0, 2)];
  let offset = 2;
  while (offset < input.length) {
    if (input[offset] !== 0xff) throw new Error('This JPEG is damaged and cannot be cleaned losslessly.');
    const marker = input[offset + 1];
    // Fill bytes between markers.
    if (marker === 0xff) {
      offset++;
      continue;
    }
    // Start of scan: everything from here is image data; keep it all.
    if (marker === 0xda || marker === 0xd9) {
      out.push(input.subarray(offset));
      break;
    }
    const length = (input[offset + 2] << 8) | input[offset + 3];
    const end = offset + 2 + length;
    if (length < 2 || end > input.length) throw new Error('This JPEG is damaged and cannot be cleaned losslessly.');
    const drop = marker === 0xe1 || marker === 0xed || marker === 0xfe;
    if (!drop) out.push(input.subarray(offset, end));
    offset = end;
  }
  const total = out.reduce((sum, part) => sum + part.length, 0);
  const result = new Uint8Array(total);
  let position = 0;
  for (const part of out) {
    result.set(part, position);
    position += part.length;
  }
  return result;
}

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
/** Text, EXIF and timestamp chunks. Colour chunks (iCCP, sRGB, gAMA) are kept. */
const PNG_METADATA_CHUNKS = new Set(['tEXt', 'zTXt', 'iTXt', 'eXIf', 'tIME']);

export function stripPngMetadata(input: Uint8Array): Uint8Array {
  if (!PNG_SIGNATURE.every((byte, i) => input[i] === byte)) throw new Error('Not a PNG file.');
  const view = new DataView(input.buffer, input.byteOffset, input.byteLength);
  const keep: Uint8Array[] = [input.subarray(0, 8)];
  let offset = 8;
  while (offset + 8 <= input.length) {
    const length = view.getUint32(offset);
    const type = String.fromCharCode(...input.subarray(offset + 4, offset + 8));
    const end = offset + 12 + length; // length + type + data + CRC
    if (end > input.length) throw new Error('This PNG is damaged and cannot be cleaned losslessly.');
    if (!PNG_METADATA_CHUNKS.has(type)) keep.push(input.subarray(offset, end));
    offset = end;
    if (type === 'IEND') break;
  }
  const total = keep.reduce((sum, part) => sum + part.length, 0);
  const result = new Uint8Array(total);
  let position = 0;
  for (const part of keep) {
    result.set(part, position);
    position += part.length;
  }
  return result;
}

export type ImageKind = 'jpeg' | 'png' | 'other';

export function sniffImage(bytes: Uint8Array): ImageKind {
  if (bytes[0] === 0xff && bytes[1] === 0xd8) return 'jpeg';
  if (PNG_SIGNATURE.every((byte, i) => bytes[i] === byte)) return 'png';
  return 'other';
}
