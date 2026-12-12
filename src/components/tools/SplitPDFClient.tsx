'use client';

import FileWorkbench from '@/components/tool/FileWorkbench';
import { useFileJob } from '@/components/tool/useFileJob';
import { Field, NumberInput, OptionGrid, SegmentedControl, TextInput } from '@/components/tool/Controls';
import { splitPdf } from '@/lib/pdf/split';

interface Options {
  mode: 'every' | 'ranges';
  size: number;
  ranges: string;
}

/**
 * Splits one PDF into several. This used to copy the selected pages into a
 * single file — the same thing Extract Pages does — so the two pages competed
 * for the same searches while neither one actually split anything.
 */
export default function SplitPDFClient() {
  const job = useFileJob<Options>({
    accept: 'application/pdf,.pdf',
    multiple: false,
    initialOptions: { mode: 'every', size: 1, ranges: '1-3, 4-6' },
    run: async (files, options, context) => {
      const file = files[0];
      context.progress(0.1, 'Reading PDF');
      const { outputs } = await splitPdf(
        await file.arrayBuffer(),
        options.mode === 'every'
          ? { mode: 'every', size: options.size }
          : { mode: 'ranges', ranges: options.ranges },
      );
      const base = file.name.replace(/\.pdf$/i, '');
      return outputs.map(({ range: [start, end], bytes }) => ({
        name: `${base}-pages-${start === end ? start : `${start}-${end}`}.pdf`,
        blob: new Blob([bytes as BlobPart], { type: 'application/pdf' }),
      }));
    },
  });

  return (
    <FileWorkbench
      job={job}
      actionLabel="Split PDF"
      dropLabel="Drop a PDF here"
      dropHint="PDF · split in your browser"
      options={
        <div className="flex flex-col gap-4">
          <SegmentedControl
            ariaLabel="How to split"
            value={job.options.mode}
            onChange={(mode) => job.setOptions({ mode })}
            options={[
              { value: 'every', label: 'Every N pages' },
              { value: 'ranges', label: 'Custom ranges' },
            ]}
          />
          <OptionGrid cols={2}>
            {job.options.mode === 'every' ? (
              <Field label="Pages per file" htmlFor="split-size" hint="1 gives one file per page.">
                <NumberInput
                  id="split-size"
                  value={job.options.size}
                  min={1}
                  step={1}
                  onChange={(size) => job.setOptions({ size: Math.max(1, Math.round(size)) })}
                />
              </Field>
            ) : (
              <Field
                label="Ranges"
                htmlFor="split-ranges"
                hint="Each comma-separated part becomes its own file."
              >
                <TextInput
                  id="split-ranges"
                  value={job.options.ranges}
                  placeholder="1-3, 4-6, 7"
                  onChange={(ranges) => job.setOptions({ ranges })}
                  mono
                />
              </Field>
            )}
          </OptionGrid>
        </div>
      }
    />
  );
}
