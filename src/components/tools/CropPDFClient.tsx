'use client';

import FileWorkbench from '@/components/tool/FileWorkbench';
import { useFileJob } from '@/components/tool/useFileJob';
import { Field, NumberInput, OptionGrid } from '@/components/tool/Controls';
import { cropPdf, type Margins } from '@/lib/pdf/pageTools';

const SIDES: { key: keyof Margins; label: string }[] = [
  { key: 'top', label: 'Top' },
  { key: 'right', label: 'Right' },
  { key: 'bottom', label: 'Bottom' },
  { key: 'left', label: 'Left' },
];

export default function CropPDFClient() {
  const job = useFileJob<Margins>({
    accept: 'application/pdf,.pdf',
    multiple: true,
    initialOptions: { top: 10, right: 10, bottom: 10, left: 10 },
    run: async (files, margins, context) => {
      const outputs = [];
      for (const [index, file] of files.entries()) {
        context.progress(index / files.length, `Cropping ${file.name}`);
        const bytes = await cropPdf(await file.arrayBuffer(), margins);
        outputs.push({
          name: file.name.replace(/\.pdf$/i, '') + '-cropped.pdf',
          blob: new Blob([bytes as BlobPart], { type: 'application/pdf' }),
        });
      }
      return outputs;
    },
  });

  return (
    <FileWorkbench
      job={job}
      actionLabel={job.files.length > 1 ? `Crop ${job.files.length} files` : 'Crop PDF'}
      dropLabel="Drop PDFs here"
      dropHint="PDF · cropped in your browser"
      options={
        <OptionGrid cols={2}>
          {SIDES.map(({ key, label }) => (
            <Field key={key} label={`${label} margin`} htmlFor={`crop-${key}`}>
              <NumberInput
                id={`crop-${key}`}
                value={job.options[key]}
                min={0}
                max={500}
                step={1}
                suffix="mm"
                onChange={(value) => job.setOptions({ [key]: value } as Partial<Margins>)}
              />
            </Field>
          ))}
        </OptionGrid>
      }
    />
  );
}
