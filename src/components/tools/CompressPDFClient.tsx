'use client';

import FileWorkbench from '@/components/tool/FileWorkbench';
import { useFileJob } from '@/components/tool/useFileJob';
import { Field, OptionGrid, SegmentedControl } from '@/components/tool/Controls';
import { compressPdf } from '@/lib/pdf/pageTools';
import { formatBytes } from '@/lib/uplink';

type Mode = 'lossless' | 'strong';
type Level = 'balanced' | 'small' | 'smallest';

interface Options {
  mode: Mode;
  level: Level;
}

/** Resolution and JPEG quality for strong compression. */
const LEVELS: Record<Level, { dpi: number; quality: number; label: string }> = {
  balanced: { dpi: 150, quality: 0.75, label: 'Balanced · 150 DPI' },
  small: { dpi: 110, quality: 0.6, label: 'Small · 110 DPI' },
  smallest: { dpi: 72, quality: 0.5, label: 'Smallest · 72 DPI' },
};

/**
 * Two honest modes. Lossless re-packs the file and changes nothing visible.
 * Strong turns every page into a JPEG, which shrinks scans and image-heavy
 * files a lot but makes text unselectable. Either way the size shown is the
 * size of the file you download, and if a result is not smaller you get the
 * original back rather than a bigger file.
 */
export default function CompressPDFClient() {
  const job = useFileJob<Options>({
    accept: 'application/pdf,.pdf',
    multiple: true,
    initialOptions: { mode: 'lossless', level: 'balanced' },
    run: async (files, options, context) => {
      const outputs = [];
      for (const [index, file] of files.entries()) {
        if (context.signal.aborted) break;
        const share = 1 / files.length;
        context.progress(index * share, `Compressing ${file.name}`);
        const original = await file.arrayBuffer();
        const lossless = await compressPdf(original);
        let bytes = lossless.bytes;
        let method = 'lossless';

        if (options.mode === 'strong') {
          const { assemblePdf, openPdf, renderPage } = await import('@/lib/pdf/rasterize');
          const { dpi, quality } = LEVELS[options.level];
          const doc = await openPdf(original);
          const pages = new Map();
          try {
            for (let page = 1; page <= doc.numPages; page++) {
              if (context.signal.aborted) break;
              context.progress(index * share + (share * (page - 1)) / doc.numPages, `${file.name}: page ${page} of ${doc.numPages}`);
              pages.set(page - 1, await renderPage(doc, page, { dpi, quality }));
            }
          } finally {
            await doc.destroy();
          }
          const strong = await assemblePdf(original, pages);
          if (strong.byteLength < bytes.byteLength) {
            bytes = strong;
            method = 'pages as images';
          }
        }

        const reduced = bytes.byteLength < original.byteLength;
        const saved = 1 - bytes.byteLength / original.byteLength;
        outputs.push({
          name: file.name.replace(/\.pdf$/i, '') + (reduced ? '-compressed.pdf' : '.pdf'),
          blob: new Blob([(reduced ? bytes : new Uint8Array(original)) as BlobPart], { type: 'application/pdf' }),
          note: reduced
            ? `${formatBytes(original.byteLength)} → ${formatBytes(bytes.byteLength)} · ${Math.round(saved * 100)}% smaller (${method})`
            : `Already compact: no smaller version possible (${formatBytes(original.byteLength)}). Original returned.`,
        });
      }
      return outputs;
    },
  });

  const strong = job.options.mode === 'strong';

  return (
    <FileWorkbench
      job={job}
      actionLabel={job.files.length > 1 ? `Compress ${job.files.length} files` : 'Compress PDF'}
      dropLabel="Drop PDFs here"
      dropHint="PDF · compressed in your browser"
      options={
        <div className="flex flex-col gap-3">
          <OptionGrid cols={2}>
            <Field
              label="Compression"
              hint={
                strong
                  ? 'Every page becomes an image. Text can no longer be selected, searched or copied.'
                  : 'Repacks the file. Nothing visible changes and text stays selectable.'
              }
            >
              <SegmentedControl
                ariaLabel="Compression mode"
                value={job.options.mode}
                onChange={(mode) => job.setOptions({ mode })}
                options={[
                  { value: 'lossless', label: 'Lossless' },
                  { value: 'strong', label: 'Strong' },
                ]}
              />
            </Field>
            {strong && (
              <Field label="Size vs. quality" hint="Lower resolution means smaller files and softer text.">
                <SegmentedControl
                  ariaLabel="Strong compression level"
                  value={job.options.level}
                  onChange={(level) => job.setOptions({ level })}
                  options={(Object.keys(LEVELS) as Level[]).map((value) => ({ value, label: LEVELS[value].label }))}
                />
              </Field>
            )}
          </OptionGrid>
          {strong && (
            <p className="text-xs text-[var(--text-muted)]">
              Strong mode also drops links, form fields, bookmarks and document properties. Use it for scans and
              image-heavy files you only need to read or print; keep the original if you need to edit it.
            </p>
          )}
        </div>
      }
    />
  );
}
