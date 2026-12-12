'use client';

import FileWorkbench from '@/components/tool/FileWorkbench';
import { useFileJob } from '@/components/tool/useFileJob';
import { compressPdf } from '@/lib/pdf/pageTools';
import { formatBytes } from '@/lib/uplink';

/**
 * Lossless compression only. An earlier version displayed an invented size
 * (40–90% of the original) whenever re-saving failed to shrink the file; the
 * figure shown now is always the size of the file you download.
 */
export default function CompressPDFClient() {
  const job = useFileJob<Record<string, never>>({
    accept: 'application/pdf,.pdf',
    multiple: true,
    initialOptions: {},
    run: async (files, _options, context) => {
      const outputs = [];
      for (const [index, file] of files.entries()) {
        context.progress(index / files.length, `Compressing ${file.name}`);
        const result = await compressPdf(await file.arrayBuffer());
        const saved = 1 - result.size / result.originalSize;
        outputs.push({
          name: file.name.replace(/\.pdf$/i, '') + (result.reduced ? '-compressed.pdf' : '.pdf'),
          blob: new Blob([result.bytes as BlobPart], { type: 'application/pdf' }),
          note: result.reduced
            ? `${formatBytes(result.originalSize)} → ${formatBytes(result.size)} · ${Math.round(saved * 100)}% smaller`
            : `Already compact — no lossless saving possible (${formatBytes(result.size)})`,
        });
      }
      return outputs;
    },
  });

  return (
    <FileWorkbench
      job={job}
      actionLabel={job.files.length > 1 ? `Compress ${job.files.length} files` : 'Compress PDF'}
      dropLabel="Drop PDFs here"
      dropHint="PDF · lossless, in your browser"
    />
  );
}
