'use client';

import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { Loader2, Square, X } from 'lucide-react';
import FileWorkbench from '@/components/tool/FileWorkbench';
import { useFileJob } from '@/components/tool/useFileJob';
import { Field, SegmentedControl } from '@/components/tool/Controls';
import type { Rect } from '@/lib/pdf/rasterize';

type Dpi = '150' | '300';
const MAX_PAGES = 300;
const MIN_SIZE = 0.004; // ignore accidental clicks

interface Preview {
  url: string;
  width: number;
  height: number;
}

/**
 * Real redaction: every page that has a box is re-rendered as an image with
 * the boxes painted into its pixels, and the PDF is rebuilt from scratch. The
 * text, fonts and objects under the boxes are not in the output at all, unlike
 * tools that just draw a black rectangle on top of text that can still be
 * copied. Pages without boxes are copied unchanged.
 */
export default function RedactPDFClient() {
  const [boxes, setBoxes] = useState<Record<number, Rect[]>>({});
  const [previews, setPreviews] = useState<Preview[]>([]);
  const [loading, setLoading] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);

  const job = useFileJob<{ dpi: Dpi }>({
    accept: 'application/pdf,.pdf',
    multiple: false,
    initialOptions: { dpi: '150' },
    run: async (files, options, context) => {
      const marked = Object.entries(boxes).filter(([, rects]) => rects.length > 0);
      if (!marked.length) throw new Error('Draw at least one box over what you want to remove.');
      const { assemblePdf, openPdf, renderPage } = await import('@/lib/pdf/rasterize');
      const source = await files[0].arrayBuffer();
      const doc = await openPdf(source);
      const pages = new Map();
      try {
        for (const [step, [index, rects]] of marked.entries()) {
          context.progress(step / marked.length, `Redacting page ${Number(index) + 1}`);
          pages.set(Number(index), await renderPage(doc, Number(index) + 1, { dpi: Number(options.dpi), quality: 0.9, rects }));
        }
      } finally {
        await doc.destroy();
      }
      context.progress(0.95, 'Rebuilding PDF');
      const bytes = await assemblePdf(source, pages);
      const count = marked.length;
      return [
        {
          name: files[0].name.replace(/\.pdf$/i, '') + '-redacted.pdf',
          blob: new Blob([bytes as BlobPart], { type: 'application/pdf' }),
          note: `${count} page${count === 1 ? '' : 's'} redacted and flattened · other pages unchanged`,
        },
      ];
    },
  });

  const file = job.files[0];

  // Render page previews whenever a new file is chosen.
  useEffect(() => {
    setBoxes({});
    setPreviews([]);
    setPreviewError(null);
    if (!file) return;
    let live = true;
    const urls: string[] = [];
    (async () => {
      const { openPdf, renderPageBlob } = await import('@/lib/pdf/rasterize');
      setLoading('Opening PDF');
      try {
        const doc = await openPdf(await file.arrayBuffer());
        try {
          if (doc.numPages > MAX_PAGES) throw new Error(`This PDF has ${doc.numPages} pages; redaction works on up to ${MAX_PAGES}.`);
          for (let page = 1; page <= doc.numPages && live; page++) {
            setLoading(`Loading page ${page} of ${doc.numPages}`);
            const image = await renderPageBlob(doc, page, { dpi: 96, quality: 0.8 });
            const url = URL.createObjectURL(image.blob);
            urls.push(url);
            if (live) setPreviews((previous) => [...previous, { url, width: image.width, height: image.height }]);
          }
        } finally {
          await doc.destroy();
        }
        if (live) setLoading(null);
      } catch (error) {
        if (live) {
          setLoading(null);
          setPreviewError((error as Error).message || 'This PDF could not be opened.');
        }
      }
    })();
    return () => {
      live = false;
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [file]);

  const total = Object.values(boxes).reduce((sum, rects) => sum + rects.length, 0);
  const pagesMarked = Object.values(boxes).filter((rects) => rects.length).length;

  return (
    <FileWorkbench
      job={job}
      actionLabel={total ? `Redact ${pagesMarked} page${pagesMarked === 1 ? '' : 's'}` : 'Redact PDF'}
      dropLabel="Drop a PDF here"
      dropHint="PDF · redacted in your browser"
      options={
        <Field label="Quality of redacted pages" hint="Pages you redact become images. 300 DPI is sharper but larger.">
          <SegmentedControl
            ariaLabel="Resolution of redacted pages"
            value={job.options.dpi}
            onChange={(dpi) => job.setOptions({ dpi })}
            options={[
              { value: '150', label: '150 DPI' },
              { value: '300', label: '300 DPI' },
            ]}
          />
        </Field>
      }
      filePreview={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-[var(--text-muted)]">
            Drag over anything you want removed: names, numbers, signatures. {total > 0 && (
              <strong className="text-[var(--text)]">
                {total} box{total === 1 ? '' : 'es'} on {pagesMarked} page{pagesMarked === 1 ? '' : 's'}.
              </strong>
            )}
          </p>
          {loading && (
            <p className="flex items-center gap-2 text-xs text-[var(--text-subtle)]">
              <Loader2 className="size-3.5 animate-spin" />
              {loading}
            </p>
          )}
          {previewError && <p role="alert" className="text-sm text-[var(--alert)]">{previewError}</p>}
          <div className="scrollbar-thin flex max-h-[75vh] flex-col items-center gap-4 overflow-y-auto rounded-[var(--radius-lg)] bg-[var(--surface-3)] p-3 sm:p-4">
            {previews.map((preview, index) => (
              <PageEditor
                key={preview.url}
                index={index}
                preview={preview}
                rects={boxes[index] ?? []}
                disabled={job.status === 'running'}
                onChange={(rects) => setBoxes((previous) => ({ ...previous, [index]: rects }))}
              />
            ))}
          </div>
          <button type="button" className="btn-ghost self-start px-2.5 py-1.5 text-xs" onClick={job.clearFiles}>
            Choose a different PDF
          </button>
        </div>
      }
    />
  );
}

function PageEditor({
  index,
  preview,
  rects,
  disabled,
  onChange,
}: {
  index: number;
  preview: Preview;
  rects: Rect[];
  disabled: boolean;
  onChange: (rects: Rect[]) => void;
}) {
  const surface = useRef<HTMLDivElement>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  const [draft, setDraft] = useState<Rect | null>(null);

  function point(event: PointerEvent) {
    const box = surface.current!.getBoundingClientRect();
    return {
      x: Math.min(1, Math.max(0, (event.clientX - box.left) / box.width)),
      y: Math.min(1, Math.max(0, (event.clientY - box.top) / box.height)),
    };
  }

  function toRect(a: { x: number; y: number }, b: { x: number; y: number }): Rect {
    return { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(a.x - b.x), h: Math.abs(a.y - b.y) };
  }

  const whole = rects.some((rect) => rect.w >= 0.999 && rect.h >= 0.999);

  return (
    <figure className="w-full max-w-3xl">
      <figcaption className="mb-1.5 flex items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
        <span className="font-semibold">Page {index + 1}</span>
        <span className="flex gap-1">
          <button
            type="button"
            className="btn-ghost px-2 py-1 text-xs"
            disabled={disabled || whole}
            onClick={() => onChange([{ x: 0, y: 0, w: 1, h: 1 }])}
          >
            <Square className="size-3.5" /> Redact whole page
          </button>
          {rects.length > 0 && (
            <button type="button" className="btn-ghost px-2 py-1 text-xs" disabled={disabled} onClick={() => onChange([])}>
              Clear page
            </button>
          )}
        </span>
      </figcaption>
      <div
        ref={surface}
        className="relative w-full cursor-crosshair touch-none select-none overflow-hidden rounded-[var(--radius-sm)] bg-white shadow-[var(--shadow-card)]"
        style={{ aspectRatio: `${preview.width} / ${preview.height}` }}
        onPointerDown={(event) => {
          if (disabled || event.button !== 0) return;
          if ((event.target as HTMLElement).closest('button')) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          start.current = point(event);
          setDraft({ ...start.current, w: 0, h: 0 });
        }}
        onPointerMove={(event) => {
          if (start.current) setDraft(toRect(start.current, point(event)));
        }}
        onPointerUp={(event) => {
          if (!start.current) return;
          const rect = toRect(start.current, point(event));
          start.current = null;
          setDraft(null);
          if (rect.w > MIN_SIZE && rect.h > MIN_SIZE) onChange([...rects, rect]);
        }}
        onPointerCancel={() => {
          start.current = null;
          setDraft(null);
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={preview.url} alt={`Page ${index + 1}`} className="pointer-events-none size-full" draggable={false} />
        {rects.map((rect, rectIndex) => (
          <div
            key={rectIndex}
            className="group absolute bg-black"
            style={{ left: `${rect.x * 100}%`, top: `${rect.y * 100}%`, width: `${rect.w * 100}%`, height: `${rect.h * 100}%` }}
          >
            <button
              type="button"
              aria-label={`Remove box ${rectIndex + 1} on page ${index + 1}`}
              disabled={disabled}
              onClick={() => onChange(rects.filter((_, i) => i !== rectIndex))}
              className="absolute -right-2 -top-2 grid size-5 place-items-center rounded-full bg-[var(--alert)] text-white shadow focus-visible:opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
            >
              <X className="size-3" />
            </button>
          </div>
        ))}
        {draft && (
          <div
            className="absolute border border-[var(--signal)] bg-black/60"
            style={{ left: `${draft.x * 100}%`, top: `${draft.y * 100}%`, width: `${draft.w * 100}%`, height: `${draft.h * 100}%` }}
          />
        )}
      </div>
    </figure>
  );
}
