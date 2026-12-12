'use client';

import FileWorkbench from '@/components/tool/FileWorkbench';
import { useFileJob } from '@/components/tool/useFileJob';
import { repairPdf } from '@/lib/pdf/pageTools';

export default function RepairPDFClient() {
  const job = useFileJob<Record<string, never>>({
    accept: 'application/pdf,.pdf',
    multiple: false,
    initialOptions: {},
    run: async (files, _options, context) => {
      context.progress(0.2, 'Re-reading the file');
      const result = await repairPdf(await files[0].arrayBuffer());
      const lost = result.failedPages.length
        ? ` · could not recover page${result.failedPages.length === 1 ? '' : 's'} ${result.failedPages.join(', ')}`
        : '';
      return [
        {
          name: files[0].name.replace(/\.pdf$/i, '') + '-repaired.pdf',
          blob: new Blob([result.bytes as BlobPart], { type: 'application/pdf' }),
          note: `Recovered ${result.recovered} of ${result.total} pages${lost}`,
        },
      ];
    },
  });

  return (
    <FileWorkbench
      job={job}
      actionLabel="Repair PDF"
      dropLabel="Drop a damaged PDF here"
      dropHint="PDF · rebuilt in your browser"
    />
  );
}
