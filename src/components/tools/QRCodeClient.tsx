'use client';

import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Download } from 'lucide-react';
import { Field, OptionGrid, SegmentedControl, Select, Slider, TextInput, Toggle } from '@/components/tool/Controls';
import { TextArea } from '@/components/tool/TextWorkbench';
import { buildQrPayload, contrastRatio, type QrFields, type QrKind } from '@/lib/qr';

type Level = 'L' | 'M' | 'Q' | 'H';

const KINDS: { value: QrKind; label: string }[] = [
  { value: 'url', label: 'Link' },
  { value: 'text', label: 'Text' },
  { value: 'wifi', label: 'Wi-Fi' },
  { value: 'email', label: 'Email' },
  { value: 'phone', label: 'Phone' },
];

const LEVELS: { value: Level; label: string }[] = [
  { value: 'L', label: 'Low · 7%' },
  { value: 'M', label: 'Medium · 15%' },
  { value: 'Q', label: 'Quartile · 25%' },
  { value: 'H', label: 'High · 30%' },
];

function save(href: string, name: string, revoke = false) {
  const anchor = document.createElement('a');
  anchor.href = href;
  anchor.download = name;
  anchor.click();
  if (revoke) setTimeout(() => URL.revokeObjectURL(href), 10_000);
}

/**
 * Static QR codes only: the content is encoded directly in the image, so the
 * code works forever and never passes through a redirect service.
 */
export default function QRCodeClient() {
  const [kind, setKind] = useState<QrKind>('url');
  const [fields, setFields] = useState<QrFields>({
    text: '',
    ssid: '',
    password: '',
    security: 'WPA',
    hidden: false,
    email: '',
    subject: '',
    phone: '',
  });
  const [foreground, setForeground] = useState('#000000');
  const [background, setBackground] = useState('#ffffff');
  const [size, setSize] = useState(512);
  const [level, setLevel] = useState<Level>('M');
  const [png, setPng] = useState('');
  const [svg, setSvg] = useState('');
  const [error, setError] = useState('');

  const update = (patch: Partial<QrFields>) => setFields((previous) => ({ ...previous, ...patch }));
  const payload = useMemo(() => buildQrPayload(kind, fields), [kind, fields]);
  const contrast = contrastRatio(foreground, background);
  const inverted = contrastRatio(foreground, '#000000') > contrastRatio(background, '#000000');

  useEffect(() => {
    let live = true;
    if (!payload) {
      setPng('');
      setSvg('');
      setError('');
      return;
    }
    (async () => {
      try {
        const QRCode = await import('qrcode');
        const options = { errorCorrectionLevel: level, margin: 2, color: { dark: foreground, light: background } };
        const [dataUrl, markup] = await Promise.all([
          QRCode.toDataURL(payload, { ...options, width: size }),
          QRCode.toString(payload, { ...options, type: 'svg' }),
        ]);
        if (!live) return;
        setPng(dataUrl);
        setSvg(markup);
        setError('');
      } catch {
        if (!live) return;
        setPng('');
        setSvg('');
        setError('That is too much content for a QR code. Shorten it, or lower the error correction level.');
      }
    })();
    return () => {
      live = false;
    };
  }, [payload, foreground, background, size, level]);

  const filename = `qr-${kind}`;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,20rem)]">
      <div className="flex flex-col gap-4">
        <SegmentedControl ariaLabel="QR code content" value={kind} onChange={setKind} options={KINDS} />

        {kind === 'url' && (
          <Field label="Link" htmlFor="qr-url" hint="https:// is added if you leave it out.">
            <TextInput id="qr-url" type="url" value={fields.text} onChange={(text) => update({ text })} placeholder="example.com/menu" />
          </Field>
        )}
        {kind === 'text' && (
          <Field label="Text" htmlFor="qr-text">
            <TextArea value={fields.text} onChange={(text) => update({ text })} rows={5} mono={false} placeholder="Any text" />
          </Field>
        )}
        {kind === 'wifi' && (
          <OptionGrid cols={2}>
            <Field label="Network name (SSID)" htmlFor="qr-ssid">
              <TextInput id="qr-ssid" value={fields.ssid} onChange={(ssid) => update({ ssid })} />
            </Field>
            <Field label="Security" htmlFor="qr-security">
              <Select
                id="qr-security"
                value={fields.security}
                onChange={(security) => update({ security })}
                options={[
                  { value: 'WPA', label: 'WPA / WPA2 / WPA3' },
                  { value: 'WEP', label: 'WEP' },
                  { value: 'nopass', label: 'None (open network)' },
                ]}
              />
            </Field>
            {fields.security !== 'nopass' && (
              <Field label="Password" htmlFor="qr-password" hint="Anyone who scans the code can read it.">
                <TextInput id="qr-password" type="password" value={fields.password} onChange={(password) => update({ password })} />
              </Field>
            )}
            <Toggle checked={fields.hidden} onChange={(hidden) => update({ hidden })} label="Hidden network" />
          </OptionGrid>
        )}
        {kind === 'email' && (
          <OptionGrid cols={2}>
            <Field label="Email address" htmlFor="qr-email">
              <TextInput id="qr-email" value={fields.email} onChange={(email) => update({ email })} />
            </Field>
            <Field label="Subject (optional)" htmlFor="qr-subject">
              <TextInput id="qr-subject" value={fields.subject} onChange={(subject) => update({ subject })} />
            </Field>
          </OptionGrid>
        )}
        {kind === 'phone' && (
          <Field label="Phone number" htmlFor="qr-phone" hint="Include the country code, e.g. +43.">
            <TextInput id="qr-phone" value={fields.phone} onChange={(phone) => update({ phone })} />
          </Field>
        )}

        <OptionGrid cols={2}>
          <Field label="Foreground" htmlFor="qr-fg">
            <input id="qr-fg" type="color" value={foreground} onChange={(event) => setForeground(event.target.value)} className="field h-10 cursor-pointer p-1" />
          </Field>
          <Field label="Background" htmlFor="qr-bg">
            <input id="qr-bg" type="color" value={background} onChange={(event) => setBackground(event.target.value)} className="field h-10 cursor-pointer p-1" />
          </Field>
          <Field label="PNG size" htmlFor="qr-size">
            <Slider id="qr-size" min={128} max={2048} step={64} value={size} onChange={setSize} format={(value) => `${value}px`} />
          </Field>
          <Field label="Error correction" htmlFor="qr-level" hint="Higher survives damage and logos, but makes a denser code.">
            <Select id="qr-level" value={level} onChange={setLevel} options={LEVELS} />
          </Field>
        </OptionGrid>

        {(contrast < 4 || inverted) && (
          <p className="flex items-start gap-2 rounded-[var(--radius-md)] bg-[var(--alert-soft)] px-3 py-2.5 text-sm text-[var(--alert)]">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" />
            {inverted
              ? 'The foreground is lighter than the background. Many scanners cannot read inverted codes.'
              : `Contrast is ${contrast.toFixed(1)}:1. Some phones may struggle to scan it; aim for at least 4:1.`}
          </p>
        )}
      </div>

      <div className="flex flex-col items-center gap-3 rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface-2)] p-4">
        <div className="grid aspect-square w-full max-w-72 place-items-center rounded-[var(--radius-md)] bg-[var(--surface)]">
          {png ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={png} alt="QR code preview" className="size-full object-contain" />
          ) : (
            <p className="px-6 text-center text-sm text-[var(--text-subtle)]">
              {error || 'Your QR code appears here as you type.'}
            </p>
          )}
        </div>
        {payload && png && (
          <p className="w-full truncate text-center font-mono text-xs text-[var(--text-subtle)]" title={kind === 'wifi' ? undefined : payload}>
            {kind === 'wifi' ? `Wi-Fi: ${fields.ssid}` : payload}
          </p>
        )}
        <div className="flex w-full gap-2">
          <button type="button" className="btn-primary flex-1" disabled={!png} onClick={() => save(png, `${filename}.png`)}>
            <Download className="size-4" /> PNG
          </button>
          <button
            type="button"
            className="btn-secondary flex-1"
            disabled={!svg}
            onClick={() => save(URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' })), `${filename}.svg`, true)}
          >
            <Download className="size-4" /> SVG
          </button>
        </div>
      </div>
    </div>
  );
}
