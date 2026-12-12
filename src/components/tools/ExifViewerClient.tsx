'use client';

import { useEffect, useState } from 'react';
import { MapPin, ShieldCheck } from 'lucide-react';
import FileWorkbench from '@/components/tool/FileWorkbench';
import { useFileJob } from '@/components/tool/useFileJob';
import { decodeImage, encodeImage, isHeic, outputName, type OutputType } from '@/lib/image/convert';
import { sniffImage, stripJpegMetadata, stripPngMetadata } from '@/lib/image/metadata';
import { formatBytes } from '@/lib/uplink';

type Tags = Record<string, unknown>;

interface Report {
  tags: Tags | null;
  error?: string;
}

const HIGHLIGHTS: [string, string][] = [
  ['Make', 'Camera make'],
  ['Model', 'Camera model'],
  ['LensModel', 'Lens'],
  ['DateTimeOriginal', 'Taken'],
  ['Software', 'Software'],
  ['Artist', 'Artist'],
  ['Copyright', 'Copyright'],
  ['ImageDescription', 'Description'],
  ['ExposureTime', 'Exposure'],
  ['FNumber', 'Aperture'],
  ['ISO', 'ISO'],
  ['FocalLength', 'Focal length'],
];

async function readTags(file: File): Promise<Tags | null> {
  const { default: exifr } = await import('exifr');
  const tags = await exifr.parse(file, {
    tiff: true,
    exif: true,
    gps: true,
    xmp: true,
    iptc: true,
    icc: false,
    ifd1: false,
    mergeOutput: true,
  });
  return tags ?? null;
}

function display(key: string, value: unknown): string {
  if (value instanceof Date) return value.toLocaleString();
  if (key === 'ExposureTime' && typeof value === 'number' && value < 1) return `1/${Math.round(1 / value)} s`;
  if (key === 'FNumber' && typeof value === 'number') return `f/${value}`;
  if (key === 'FocalLength' && typeof value === 'number') return `${value} mm`;
  if (Array.isArray(value)) return value.map((item) => display('', item)).join(', ');
  if (value instanceof Uint8Array || value instanceof ArrayBuffer) return `(${(value as Uint8Array).byteLength} bytes of binary data)`;
  if (typeof value === 'object' && value !== null) return JSON.stringify(value);
  return String(value);
}

/**
 * Removes metadata. JPEG and PNG are cut losslessly (pixels untouched). Two
 * cases have to be re-encoded instead:
 * - a JPEG whose EXIF orientation is not "upright", because removing the tag
 *   would make the photo appear rotated;
 * - every other format, where the browser's own encoder is the only option.
 */
async function strip(file: File) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const kind = sniffImage(bytes);
  let orientation: number | undefined;
  if (kind === 'jpeg') {
    const { default: exifr } = await import('exifr');
    orientation = await exifr.orientation(file).catch(() => undefined);
  }
  if (kind === 'png') return { blob: new Blob([stripPngMetadata(bytes) as BlobPart], { type: 'image/png' }), lossless: true, name: file.name };
  if (kind === 'jpeg' && (!orientation || orientation === 1)) {
    return { blob: new Blob([stripJpegMetadata(bytes) as BlobPart], { type: 'image/jpeg' }), lossless: true, name: file.name };
  }
  const type: OutputType = kind === 'jpeg' || isHeic(file) ? 'image/jpeg' : 'image/png';
  const bitmap = await decodeImage(file); // applies the orientation, so the copy stays upright
  const blob = await encodeImage(bitmap, type, 0.95);
  bitmap.close();
  return { blob, lossless: false, name: outputName(file.name, type) };
}

export default function ExifViewerClient() {
  const [reports, setReports] = useState<Map<File, Report>>(new Map());

  const job = useFileJob<Record<string, never>>({
    accept: 'image/jpeg,image/png,image/heic,image/heif,.jpg,.jpeg,.png,.heic,.heif',
    multiple: true,
    maxFiles: 50,
    maxFileSizeMb: 60,
    initialOptions: {},
    run: async (files, _options, context) => {
      const outputs = [];
      for (const [index, file] of files.entries()) {
        context.progress(index / files.length, `Cleaning ${file.name}`);
        const result = await strip(file);
        const clean = result.name.replace(/(\.[^.]+)$/, '-clean$1');
        outputs.push({
          name: clean,
          blob: result.blob,
          previewUrl: URL.createObjectURL(result.blob),
          note: `${formatBytes(file.size)} → ${formatBytes(result.blob.size)} · ${
            result.lossless ? 'metadata removed, pixels untouched' : 're-encoded without metadata'
          }`,
        });
      }
      return outputs;
    },
  });

  // Read metadata as soon as files are added, so it can be reviewed first.
  useEffect(() => {
    let live = true;
    const pending = job.files.filter((file) => !reports.has(file));
    if (!pending.length) return;
    (async () => {
      const found = new Map<File, Report>();
      for (const file of pending) {
        try {
          found.set(file, { tags: await readTags(file) });
        } catch {
          found.set(file, { tags: null, error: 'Could not read metadata from this file.' });
        }
      }
      if (live) setReports((previous) => new Map([...previous, ...found]));
    })();
    return () => {
      live = false;
    };
  }, [job.files, reports]);

  const anyGps = job.files.some((file) => typeof reports.get(file)?.tags?.latitude === 'number');

  return (
    <FileWorkbench
      job={job}
      actionLabel={job.files.length > 1 ? `Remove metadata from ${job.files.length} images` : 'Remove metadata'}
      dropLabel="Drop photos here"
      dropHint="JPG, PNG, HEIC · read in your browser"
    >
      {job.files.length > 0 && (
        <div className="flex flex-col gap-3">
          {anyGps && (
            <p
              role="alert"
              className="flex items-start gap-2 rounded-[var(--radius-md)] bg-[var(--alert-soft)] px-3 py-2.5 text-sm text-[var(--alert)]"
            >
              <MapPin className="mt-0.5 size-4 shrink-0" />
              <span>
                At least one photo contains GPS coordinates. Anyone you send the original to can see where it was taken.
              </span>
            </p>
          )}
          {job.files.slice(0, 20).map((file, index) => (
            <MetadataCard key={`${file.name}-${index}`} file={file} report={reports.get(file)} />
          ))}
        </div>
      )}
    </FileWorkbench>
  );
}

function MetadataCard({ file, report }: { file: File; report?: Report }) {
  const tags = report?.tags;
  const entries = tags
    ? Object.entries(tags).filter(([, value]) => value !== undefined && value !== null && value !== '')
    : [];
  const hasGps = typeof tags?.latitude === 'number' && typeof tags?.longitude === 'number';
  const highlights = HIGHLIGHTS.filter(([key]) => tags?.[key] !== undefined);

  return (
    <section className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-3 sm:p-4">
      <h2 className="truncate text-sm font-semibold text-[var(--text)]">{file.name}</h2>
      {!report && <p className="mt-1 text-xs text-[var(--text-subtle)]">Reading metadata…</p>}
      {report?.error && <p className="mt-1 text-xs text-[var(--alert)]">{report.error}</p>}
      {report && !report.error && entries.length === 0 && (
        <p className="mt-1 flex items-center gap-1.5 text-xs text-[var(--live)]">
          <ShieldCheck className="size-3.5" /> No EXIF, GPS, XMP or IPTC metadata found.
        </p>
      )}

      {entries.length > 0 && (
        <>
          <p className="mt-1 text-xs text-[var(--text-subtle)]">{entries.length} metadata fields found</p>
          <dl className="mt-3 grid gap-x-4 gap-y-1.5 text-sm sm:grid-cols-2">
            {hasGps && (
              <div className="flex min-w-0 gap-2 sm:col-span-2">
                <dt className="w-28 shrink-0 font-semibold text-[var(--alert)]">Location</dt>
                <dd className="min-w-0 font-mono text-xs leading-5 text-[var(--alert)]">
                  {(tags!.latitude as number).toFixed(6)}, {(tags!.longitude as number).toFixed(6)}{' '}
                  <a
                    className="underline underline-offset-2"
                    href={`https://www.openstreetmap.org/?mlat=${tags!.latitude}&mlon=${tags!.longitude}#map=16/${tags!.latitude}/${tags!.longitude}`}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                  >
                    view on map
                  </a>
                </dd>
              </div>
            )}
            {highlights.map(([key, label]) => (
              <div key={key} className="flex min-w-0 gap-2">
                <dt className="w-28 shrink-0 text-[var(--text-muted)]">{label}</dt>
                <dd className="min-w-0 break-words text-[var(--text)]">{display(key, tags![key])}</dd>
              </div>
            ))}
          </dl>
          <details className="mt-3">
            <summary className="cursor-pointer text-xs font-semibold text-[var(--text-muted)]">
              Show all {entries.length} fields
            </summary>
            <dl className="scrollbar-thin mt-2 max-h-72 overflow-auto rounded-[var(--radius-sm)] bg-[var(--surface-2)] p-2 font-mono text-xs">
              {entries.map(([key, value]) => (
                <div key={key} className="flex gap-2 py-0.5">
                  <dt className="w-44 shrink-0 truncate text-[var(--text-muted)]">{key}</dt>
                  <dd className="min-w-0 break-all text-[var(--text)]">{display(key, value)}</dd>
                </div>
              ))}
            </dl>
          </details>
        </>
      )}
    </section>
  );
}
