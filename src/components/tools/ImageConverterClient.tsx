'use client';

import { useEffect, useState } from 'react';
import FileWorkbench from '@/components/tool/FileWorkbench';
import { useFileJob } from '@/components/tool/useFileJob';
import { Field, OptionGrid, SegmentedControl, Slider } from '@/components/tool/Controls';
import { OUTPUT_FORMATS, canEncode, decodeImage, encodeImage, outputName, type OutputType } from '@/lib/image/convert';
import { formatBytes } from '@/lib/uplink';

interface Options {
  type: OutputType;
  quality: number;
}

/**
 * One engine, two pages: the general Image Converter, and HEIC to JPG, which
 * is the same tool restricted to iPhone photos with JPG preselected.
 */
export default function ImageConverterClient({ heicOnly = false }: { heicOnly?: boolean }) {
  // Which formats this browser can actually write. AVIF is only offered where
  // encoding it really works, instead of silently producing a PNG.
  const [supported, setSupported] = useState<Record<string, boolean>>({});
  useEffect(() => {
    let live = true;
    Promise.all(OUTPUT_FORMATS.map(async (format) => [format.value, await canEncode(format.value)] as const)).then(
      (pairs) => live && setSupported(Object.fromEntries(pairs)),
    );
    return () => {
      live = false;
    };
  }, []);

  const formats = OUTPUT_FORMATS.filter((format) => (heicOnly ? format.value !== 'image/avif' : true));

  const job = useFileJob<Options>({
    accept: heicOnly
      ? '.heic,.heif,image/heic,image/heif'
      : 'image/*,.heic,.heif',
    multiple: true,
    maxFiles: 100,
    maxFileSizeMb: 60,
    initialOptions: { type: heicOnly ? 'image/jpeg' : 'image/webp', quality: 0.9 },
    run: async (files, options, context) => {
      const outputs = [];
      for (const [index, file] of files.entries()) {
        if (context.signal.aborted) break;
        context.progress(index / files.length, `Converting ${file.name}`);
        const bitmap = await decodeImage(file);
        const blob = await encodeImage(bitmap, options.type, options.quality);
        const { width, height } = bitmap;
        bitmap.close();
        outputs.push({
          name: outputName(file.name, options.type),
          blob,
          previewUrl: URL.createObjectURL(blob),
          note: `${width}×${height} · ${formatBytes(file.size)} → ${formatBytes(blob.size)}`,
        });
      }
      return outputs;
    },
  });

  const current = OUTPUT_FORMATS.find((format) => format.value === job.options.type)!;
  const avifMissing = supported['image/avif'] === false;

  return (
    <FileWorkbench
      job={job}
      actionLabel={
        job.files.length > 1 ? `Convert ${job.files.length} images to ${current.label}` : `Convert to ${current.label}`
      }
      dropLabel={heicOnly ? 'Drop HEIC photos here' : 'Drop images here'}
      dropHint={
        heicOnly
          ? 'HEIC / HEIF from iPhone or iPad · converted in your browser'
          : 'JPG, PNG, WebP, GIF, BMP, AVIF, HEIC · converted in your browser'
      }
      options={
        <OptionGrid cols={2}>
          <Field
            label="Convert to"
            hint={
              !heicOnly && avifMissing
                ? 'This browser cannot write AVIF (Safari 17+ can). Pick another format here.'
                : current.lossy
                  ? undefined
                  : 'Lossless. Keeps transparency.'
            }
          >
            <SegmentedControl
              ariaLabel="Output format"
              value={job.options.type}
              onChange={(type) => {
                if (supported[type] === false) return;
                job.setOptions({ type });
              }}
              options={formats.map((format) => ({
                value: format.value,
                label: supported[format.value] === false ? `${format.label} (unsupported)` : format.label,
              }))}
            />
          </Field>
          {current.lossy && (
            <Field label="Quality" htmlFor="convert-quality" hint="90% is visually identical for most photos.">
              <Slider
                id="convert-quality"
                min={0.4}
                max={1}
                step={0.05}
                value={job.options.quality}
                onChange={(quality) => job.setOptions({ quality })}
                format={(value) => `${Math.round(value * 100)}%`}
              />
            </Field>
          )}
        </OptionGrid>
      }
    />
  );
}
