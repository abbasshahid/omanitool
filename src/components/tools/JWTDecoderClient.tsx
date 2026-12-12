'use client';

import { useMemo, useState } from 'react';
import { ShieldAlert } from 'lucide-react';
import { ClearButton, CopyButton, ErrorNote, Pane, SplitPanes, TextArea } from '@/components/tool/TextWorkbench';
import { decodeJwt } from '@/lib/jwt';

function encodePart(value: object) {
  return btoa(JSON.stringify(value)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
}

/** An obviously fake token, built on demand, for trying the tool out. */
function exampleToken() {
  const now = Math.floor(Date.now() / 1000);
  const header = encodePart({ alg: 'HS256', typ: 'JWT' });
  const payload = encodePart({ sub: 'example-user', name: 'Example User', role: 'viewer', iat: now, exp: now + 3600 });
  return `${header}.${payload}.example-signature-not-valid`;
}

function relative(date: Date, now: number) {
  const seconds = Math.round((date.getTime() - now) / 1000);
  const abs = Math.abs(seconds);
  const [value, unit] =
    abs < 60 ? [abs, 'second'] : abs < 3600 ? [Math.round(abs / 60), 'minute'] : abs < 86400 ? [Math.round(abs / 3600), 'hour'] : [Math.round(abs / 86400), 'day'];
  const label = `${value} ${unit}${value === 1 ? '' : 's'}`;
  return seconds >= 0 ? `in ${label}` : `${label} ago`;
}

/**
 * Decoding happens on every keystroke, in this tab. The token is never sent,
 * stored or logged; it disappears when the page is closed.
 */
export default function JWTDecoderClient() {
  const [token, setToken] = useState('');
  const [now] = useState(() => Date.now());

  const result = useMemo(() => {
    if (!token.trim()) return null;
    try {
      return { decoded: decodeJwt(token, new Date(now)) };
    } catch (error) {
      return { error: (error as Error).message };
    }
  }, [token, now]);

  const decoded = result && 'decoded' in result ? result.decoded : null;
  const headerJson = decoded ? JSON.stringify(decoded.header, null, 2) : '';
  const payloadJson = decoded ? JSON.stringify(decoded.payload, null, 2) : '';

  return (
    <div className="flex flex-col gap-4">
      <Pane
        label="Token"
        actions={
          <>
            <button type="button" className="btn-ghost px-2.5 py-1.5 text-xs" onClick={() => setToken(exampleToken())}>
              Load example
            </button>
            <ClearButton onClear={() => setToken('')} disabled={!token} />
          </>
        }
      >
        <TextArea
          value={token}
          onChange={setToken}
          rows={5}
          placeholder="Paste a JWT (eyJhbGciOi…). A leading “Bearer ” is fine."
          invalid={Boolean(result && 'error' in result)}
        />
      </Pane>

      {result && 'error' in result && <ErrorNote>{result.error}</ErrorNote>}

      {decoded && (
        <>
          <div className="flex flex-wrap items-center gap-2 text-sm">
            {decoded.expired !== null && (
              <span
                className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                  decoded.expired ? 'bg-[var(--alert-soft)] text-[var(--alert)]' : 'bg-[var(--live)]/15 text-[var(--live)]'
                }`}
              >
                {decoded.expired ? 'Expired' : 'Not expired'}
              </span>
            )}
            {decoded.notYetValid && (
              <span className="rounded-full bg-[var(--alert-soft)] px-2.5 py-1 text-xs font-semibold text-[var(--alert)]">
                Not valid yet
              </span>
            )}
            {typeof decoded.header.alg === 'string' && (
              <span className="rounded-full bg-[var(--surface-2)] px-2.5 py-1 font-mono text-xs text-[var(--text-muted)]">
                alg: {decoded.header.alg}
              </span>
            )}
            {decoded.header.alg === 'none' && (
              <span className="text-xs text-[var(--alert)]">Unsigned token: anyone could have written it.</span>
            )}
          </div>

          {decoded.times.length > 0 && (
            <dl className="grid gap-2 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-3 text-sm sm:grid-cols-3">
              {decoded.times.map((time) => (
                <div key={time.claim} className="min-w-0">
                  <dt className="eyebrow">
                    {time.label} <span className="font-mono normal-case">({time.claim})</span>
                  </dt>
                  <dd className="mt-1 text-[var(--text)]">{time.date.toLocaleString()}</dd>
                  <dd className="text-xs text-[var(--text-subtle)]">{relative(time.date, now)}</dd>
                </div>
              ))}
            </dl>
          )}

          <SplitPanes>
            <Pane label="Header" actions={<CopyButton value={headerJson} />}>
              <TextArea value={headerJson} readOnly rows={8} />
            </Pane>
            <Pane label="Payload" actions={<CopyButton value={payloadJson} />}>
              <TextArea value={payloadJson} readOnly rows={8} />
            </Pane>
          </SplitPanes>
        </>
      )}

      <p className="flex items-start gap-2 text-xs text-[var(--text-muted)]">
        <ShieldAlert className="mt-0.5 size-3.5 shrink-0" />
        Decoding is not verification. This tool does not check the signature, so a decoded token proves nothing about
        who issued it. Never trust its claims without verifying it on your server.
      </p>
    </div>
  );
}
