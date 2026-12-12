'use client';

import FileWorkbench from '@/components/tool/FileWorkbench';
import { useFileJob } from '@/components/tool/useFileJob';
import { Field, OptionGrid, SegmentedControl } from '@/components/tool/Controls';
import { openPdf, renderPageBlob } from '@/lib/pdf/rasterize';
import { formatBytes } from '@/lib/uplink';

type Format = 'image/jpeg' | 'image/png';
type Dpi = '96' | '150' | '300';

interface Options {
  format: Format;
  dpi: Dpi;
}

/** PDF to JPG and PDF to PNG: one renderer, two output formats. */
export default function PDFToJPGClient() {
  const job = useFileJob<Options>({
    accept: 'application/pdf,.pdf',
    multiple: false,
    initialOptions: { format: 'image/jpeg', dpi: '150' },
    run: async (files, options, context) => {
      const file = files[0];
      context.progress(0, 'Opening PDF');
      const doc = await openPdf(await file.arrayBuffer());
      const base = file.name.replace(/\.pdf$/i, '');
      const ext = options.format === 'image/png' ? 'png' : 'jpg';
      const digits = String(doc.numPages).length;
      const outputs = [];
      try {
        for (let page = 1; page <= doc.numPages; page++) {
          if (context.signal.aborted) break;
          context.progress((page - 1) / doc.numPages, `Rendering page ${page} of ${doc.numPages}`);
          const image = await renderPageBlob(doc, page, { dpi: Number(options.dpi), type: options.format, quality: 0.92 });
          outputs.push({
            name: `${base}-page-${String(page).padStart(digits, '0')}.${ext}`,
            blob: image.blob,
            previewUrl: URL.createObjectURL(image.blob),
            note: `${image.pixelWidth}×${image.pixelHeight} px · ${formatBytes(image.blob.size)}`,
          });
        }
      } finally {
        await doc.destroy();
      }
      return outputs;
    },
  });

  const label = job.options.format === 'image/png' ? 'PNG' : 'JPG';

  return (
    <FileWorkbench
      job={job}
      actionLabel={`Convert PDF to ${label}`}
      dropLabel="Drop a PDF here"
      dropHint="PDF · every page rendered in your browser"
      options={
        <OptionGrid cols={2}>
          <Field
            label="Image format"
            hint={
              job.options.format === 'image/png'
                ? 'Lossless and sharp for text and diagrams; larger files.'
                : 'Smaller files; best for scans and photos.'
            }
          >
            <SegmentedControl
              ariaLabel="Image format"
              value={job.options.format}
              onChange={(format) => job.setOptions({ format })}
              options={[
                { value: 'image/jpeg', label: 'JPG' },
                { value: 'image/png', label: 'PNG' },
              ]}
            />
          </Field>
          <Field label="Resolution" hint="300 DPI is print quality; large documents take longer.">
            <SegmentedControl
              ariaLabel="Resolution"
              value={job.options.dpi}
              onChange={(dpi) => job.setOptions({ dpi })}
              options={[
                { value: '96', label: '96 DPI' },
                { value: '150', label: '150 DPI' },
                { value: '300', label: '300 DPI' },
              ]}
            />
          </Field>
        </OptionGrid>
      }
    />
  );
}
