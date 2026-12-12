'use client';

import FileWorkbench from '@/components/tool/FileWorkbench';
import { useFileJob } from '@/components/tool/useFileJob';
import { Field, OptionGrid, Select, Slider } from '@/components/tool/Controls';
import { renderHtmlToPdf, type PageSetup } from '@/lib/pdf/htmlToPdf';

/**
 * Converts .html files to PDF in the browser. The earlier version posted the
 * file to /api/pdf/create — a route that did not exist — so it failed every
 * time, and it would have uploaded the file on a site that promises not to.
 */
export default function HTMLToPDFClient() {
  const job = useFileJob<PageSetup>({
    accept: '.html,.htm,text/html',
    multiple: true,
    initialOptions: { format: 'a4', orientation: 'portrait', margin: 20 },
    run: async (files, options, context) => {
      const outputs = [];
      for (const [index, file] of files.entries()) {
        context.progress(index / files.length, `Converting ${file.name}`);
        const html = await file.text();
        if (!html.trim()) throw new Error(`${file.name} is empty.`);
        const blob = await renderHtmlToPdf(html, options);
        outputs.push({ name: file.name.replace(/\.html?$/i, '') + '.pdf', blob });
      }
      return outputs;
    },
  });

  return (
    <FileWorkbench
      job={job}
      actionLabel={job.files.length > 1 ? `Convert ${job.files.length} files` : 'Convert to PDF'}
      dropLabel="Drop HTML files here"
      dropHint=".html · converted in your browser"
      options={
        <OptionGrid cols={3}>
          <Field label="Page size">
            <Select
              value={job.options.format}
              onChange={(format) => job.setOptions({ format })}
              options={[
                { value: 'a4', label: 'A4' },
                { value: 'letter', label: 'US Letter' },
              ]}
            />
          </Field>
          <Field label="Orientation">
            <Select
              value={job.options.orientation}
              onChange={(orientation) => job.setOptions({ orientation })}
              options={[
                { value: 'portrait', label: 'Portrait' },
                { value: 'landscape', label: 'Landscape' },
              ]}
            />
          </Field>
          <Field label="Margin">
            <Slider
              value={job.options.margin}
              onChange={(margin) => job.setOptions({ margin })}
              min={5}
              max={40}
              format={(value) => `${value} mm`}
            />
          </Field>
        </OptionGrid>
      }
    />
  );
}
