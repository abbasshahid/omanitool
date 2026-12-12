/**
 * Image format conversion in the browser: decode with the browser (or a HEIC
 * decoder when the browser has none), draw to a canvas, encode to the target.
 * Browser-only; the pure helpers at the top are unit-tested.
 */

export type OutputType = 'image/jpeg' | 'image/png' | 'image/webp' | 'image/avif';

export const OUTPUT_FORMATS: { value: OutputType; label: string; ext: string; lossy: boolean }[] = [
  { value: 'image/jpeg', label: 'JPG', ext: 'jpg', lossy: true },
  { value: 'image/png', label: 'PNG', ext: 'png', lossy: false },
  { value: 'image/webp', label: 'WebP', ext: 'webp', lossy: true },
  { value: 'image/avif', label: 'AVIF', ext: 'avif', lossy: true },
];

export function isHeic(file: { name: string; type: string }) {
  return /image\/hei[cf]/i.test(file.type) || /\.(heic|heif)$/i.test(file.name);
}

export function outputName(inputName: string, type: OutputType) {
  const ext = OUTPUT_FORMATS.find((format) => format.value === type)!.ext;
  return inputName.replace(/\.[^.]+$/, '') + '.' + ext;
}

const supportCache = new Map<OutputType, Promise<boolean>>();

/**
 * Whether this browser can *encode* a format. Canvas silently falls back to PNG
 * for unsupported types (Chrome and Firefox cannot encode AVIF, for example),
 * so the only honest check is to try and look at what comes back.
 */
export function canEncode(type: OutputType): Promise<boolean> {
  if (type === 'image/png') return Promise.resolve(true);
  let cached = supportCache.get(type);
  if (!cached) {
    cached = new Promise((resolve) => {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 2;
      canvas.toBlob((blob) => resolve(blob?.type === type), type, 0.8);
    });
    supportCache.set(type, cached);
  }
  return cached;
}

/** Decodes any image the browser can read, plus HEIC/HEIF everywhere. */
export async function decodeImage(file: File): Promise<ImageBitmap> {
  try {
    // Safari decodes HEIC natively; others throw here and fall through.
    return await createImageBitmap(file);
  } catch (cause) {
    if (!isHeic(file)) throw new Error(`${file.name} could not be read as an image.`, { cause });
  }
  // ~1 MB decoder, loaded only when a HEIC file actually needs it.
  const { default: heic2any } = await import('heic2any');
  const converted = await heic2any({ blob: file, toType: 'image/png' });
  const blob = Array.isArray(converted) ? converted[0] : converted;
  return createImageBitmap(blob);
}

export async function encodeImage(
  bitmap: ImageBitmap,
  type: OutputType,
  quality: number,
): Promise<Blob> {
  if (!(await canEncode(type))) {
    throw new Error(`This browser cannot create ${type.split('/')[1].toUpperCase()} files. Try Safari, or choose another format.`);
  }
  const canvas = document.createElement('canvas');
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const context = canvas.getContext('2d')!;
  if (type === 'image/jpeg') {
    // JPEG has no transparency; without this, transparent areas turn black.
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, canvas.width, canvas.height);
  }
  context.drawImage(bitmap, 0, 0);
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Encoding failed.'))), type, quality),
  );
}
