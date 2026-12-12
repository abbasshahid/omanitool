'use client';

import { useState } from 'react';
import { AlertTriangle, FileIcon, Loader2 } from 'lucide-react';
import type { Comparison } from '@/lib/pdf/compare';

type Result = Comparison & { pagesBefore: number; pagesAfter: number };

/** Long documents produce thousands of spans; past this the page gets sluggish. */
const MAX_PARTS = 4000;

function FilePick({
  id,
  label,
  file,
  onPick,
}: {
  id: string;
  label: string;
  file: File | null;
  onPick: (file: File | null) => void;
}) {
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="label">
        {label}
      </label>
      <input
        id={id}
        type="file"
        accept="application/pdf,.pdf"
        onChange={(event) => onPick(event.target.files?.[0] ?? null)}
        className="field cursor-pointer file:mr-3 file:rounded file:border-0 file:bg-[var(--surface-2)] file:px-2 file:py-1 file:text-xs"
      />
      {file && (
        <p className="mt-1 flex items-center gap-1.5 truncate text-xs text-[var(--text-subtle)]">
          <FileIcon className="size-3 shrink-0" aria-hidden />
          {file.name}
        </p>
      )}
    </div>
  );
}

export default function ComparePDFClient() {
  const [before, setBefore] = useState<File | null>(null);
  const [after, setAfter] = useState<File | null>(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);

  const pick = (setter: (file: File | null) => void) => (file: File | null) => {
    setter(file);
    setResult(null);
    setError(null);
  };

  const compare = async () => {
    if (!before || !after) return;
    setRunning(true);
    setError(null);
    setResult(null);
    try {
      const { comparePdfs } = await import('@/lib/pdf/compare');
      setResult(await comparePdfs(await before.arrayBuffer(), await after.arrayBuffer()));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'These files could not be compared.');
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <FilePick id="compare-before" label="Original PDF" file={before} onPick={pick(setBefore)} />
        <FilePick id="compare-after" label="Revised PDF" file={after} onPick={pick(setAfter)} />
      </div>

      <div className="flex justify-end border-t border-[var(--border)] pt-4">
        <button
          type="button"
          onClick={compare}
          disabled={!before || !after || running}
          className="btn-primary"
        >
          {running ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden /> Comparing…
            </>
          ) : (
            'Compare PDFs'
          )}
        </button>
      </div>

      {error && (
        <p role="alert" className="flex items-start gap-2 text-sm text-[var(--danger,#dc2626)]">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
          {error}
        </p>
      )}

      {result && (
        <section aria-live="polite" className="flex flex-col gap-3">
          <p className="text-sm font-semibold">
            {result.identical
              ? 'The text of both PDFs is identical.'
              : `${result.addedWords} word${result.addedWords === 1 ? '' : 's'} added, ${result.removedWords} removed`}
            <span className="ml-2 font-mono text-xs font-normal text-[var(--text-subtle)]">
              {result.pagesBefore} → {result.pagesAfter} pages
            </span>
          </p>
          {!result.identical && (
            <>
              <p className="text-xs text-[var(--text-subtle)]">
                <ins className="bg-emerald-500/15 px-1 no-underline">Added</ins>{' '}
                <del className="bg-red-500/15 px-1">Removed</del>
              </p>
              <div className="max-h-[60vh] overflow-auto whitespace-pre-wrap rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-4 text-sm leading-relaxed">
                {result.parts.slice(0, MAX_PARTS).map((part, index) =>
                  part.added ? (
                    <ins key={index} className="bg-emerald-500/15 no-underline">
                      {part.value}
                    </ins>
                  ) : part.removed ? (
                    <del key={index} className="bg-red-500/15">
                      {part.value}
                    </del>
                  ) : (
                    <span key={index}>{part.value}</span>
                  ),
                )}
                {result.parts.length > MAX_PARTS && (
                  <p className="mt-3 text-xs text-[var(--text-subtle)]">
                    Showing the first {MAX_PARTS} segments of the comparison.
                  </p>
                )}
              </div>
            </>
          )}
        </section>
      )}
    </div>
  );
}
