'use client';

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AlertTriangle, CheckCircle2, Download, ImagePlus, Loader2, Trash2, XCircle } from 'lucide-react';
import { Field, OptionGrid, SegmentedControl, Select, Slider, TextInput, Toggle } from '@/components/tool/Controls';
import { TextArea } from '@/components/tool/TextWorkbench';
import { buildQrPayload, contrastRatio, type QrFields, type QrKind } from '@/lib/qr';
import {
  buildScene,
  drawScene,
  qrMatrix,
  sceneToSvg,
  type CaptionStyle,
  type EyeStyle,
  type ModuleStyle,
  type QrDesign,
} from '@/lib/qrDesign';

type Level = 'L' | 'M' | 'Q' | 'H';
type CenterMode = 'none' | 'logo' | 'text';
type ScanState = 'idle' | 'checking' | 'ok' | 'fail';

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

const PRESETS = [
  { name: 'Classic', fg: '#000000', bg: '#ffffff', eye: '#000000' },
  { name: 'Navy', fg: '#1b2a4a', bg: '#ffffff', eye: '#d0452f' },
  { name: 'Forest', fg: '#1f4d3a', bg: '#f3f0e6', eye: '#1f4d3a' },
  { name: 'Plum', fg: '#4a1f4d', bg: '#fbf7fb', eye: '#b4317b' },
  { name: 'Ocean', fg: '#0b4f6c', bg: '#eef8fb', eye: '#01baef' },
];

interface Logo {
  href: string;
  aspect: number;
  image: HTMLImageElement;
}

/** Loads a logo and downsizes it to at most 512 px so the SVG stays small. */
async function loadLogo(file: File): Promise<Logo> {
  const url = URL.createObjectURL(file);
  try {
    const source = new Image();
    source.src = url;
    await source.decode();
    const w = source.naturalWidth || 512;
    const h = source.naturalHeight || 512;
    const scale = Math.min(1, 512 / Math.max(w, h));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(w * scale));
    canvas.height = Math.max(1, Math.round(h * scale));
    canvas.getContext('2d')!.drawImage(source, 0, 0, canvas.width, canvas.height);
    const href = canvas.toDataURL('image/png');
    const image = new Image();
    image.src = href;
    await image.decode();
    return { href, aspect: canvas.width / canvas.height, image };
  } finally {
    URL.revokeObjectURL(url);
  }
}

function save(href: string, name: string, revoke = false) {
  const anchor = document.createElement('a');
  anchor.href = href;
  anchor.download = name;
  anchor.click();
  if (revoke) setTimeout(() => URL.revokeObjectURL(href), 10_000);
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 border-t border-[var(--border)] pt-4">
      <h2 className="eyebrow">{title}</h2>
      {children}
    </section>
  );
}

function ColorField({ id, label, value, onChange }: { id: string; label: string; value: string; onChange: (v: string) => void }) {
  return (
    <Field label={label} htmlFor={id}>
      <input id={id} type="color" value={value} onChange={(event) => onChange(event.target.value)} className="field h-10 cursor-pointer p-1" />
    </Field>
  );
}

/**
 * Static QR codes only: the content is encoded directly in the pattern, so the
 * code never expires and never passes through a redirect service. Styled codes
 * are checked by actually decoding the rendered image, so a logo or colour
 * choice that breaks scanning is reported instead of silently exported.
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
  const [eyeColor, setEyeColor] = useState('#000000');
  const [transparent, setTransparent] = useState(false);
  const [moduleStyle, setModuleStyle] = useState<ModuleStyle>('square');
  const [eyeStyle, setEyeStyle] = useState<EyeStyle>('square');
  const [centerMode, setCenterMode] = useState<CenterMode>('none');
  const [logo, setLogo] = useState<Logo | null>(null);
  const [logoError, setLogoError] = useState('');
  const [centerText, setCenterText] = useState('');
  const [centerScale, setCenterScale] = useState(0.22);
  const [captionText, setCaptionText] = useState('');
  const [captionStyle, setCaptionStyle] = useState<CaptionStyle>('plain');
  const [size, setSize] = useState(1024);
  const [level, setLevel] = useState<Level>('M');
  const [scan, setScan] = useState<ScanState>('idle');
  const logoInput = useRef<HTMLInputElement>(null);

  const update = (patch: Partial<QrFields>) => setFields((previous) => ({ ...previous, ...patch }));
  const payload = useMemo(() => buildQrPayload(kind, fields), [kind, fields]);

  const design: QrDesign = useMemo(
    () => ({
      foreground,
      background,
      eyeColor,
      transparent,
      moduleStyle,
      eyeStyle,
      margin: 4,
      center:
        centerMode === 'logo' && logo
          ? { kind: 'logo', href: logo.href, aspect: logo.aspect }
          : centerMode === 'text' && centerText.trim()
            ? { kind: 'text', text: centerText }
            : null,
      centerScale,
      caption: captionText.trim() ? { text: captionText, style: captionStyle } : null,
    }),
    [foreground, background, eyeColor, transparent, moduleStyle, eyeStyle, centerMode, logo, centerText, centerScale, captionText, captionStyle],
  );

  const built = useMemo(() => {
    if (!payload) return { scene: null, error: '' };
    try {
      return { scene: buildScene(qrMatrix(payload, level), design), error: '' };
    } catch {
      return { scene: null, error: 'That is too much content for a QR code. Shorten it, or lower the error correction level.' };
    }
  }, [payload, level, design]);
  const scene = built.scene;

  const svg = useMemo(() => (scene ? sceneToSvg(scene, design) : ''), [scene, design]);
  const previewSrc = svg ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}` : '';

  // Scan test: render the PNG exactly as it would be exported and decode it.
  useEffect(() => {
    if (!scene) {
      setScan('idle');
      return;
    }
    let live = true;
    setScan('checking');
    const timer = setTimeout(async () => {
      try {
        const { default: jsQR } = await import('jsqr');
        const canvas = document.createElement('canvas');
        drawScene(canvas, scene, design, 720, logo?.image, { forceBackground: true });
        const ctx = canvas.getContext('2d')!;
        const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const result = jsQR(image.data, image.width, image.height, { inversionAttempts: 'dontInvert' });
        if (live) setScan(result?.data === payload ? 'ok' : 'fail');
      } catch {
        if (live) setScan('fail');
      }
    }, 300);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [scene, design, logo, payload]);

  function chooseCenter(mode: CenterMode) {
    setCenterMode(mode);
    // A badge covers part of the code; the highest error correction recovers it.
    if (mode !== 'none') setLevel('H');
  }

  function changeForeground(value: string) {
    if (eyeColor === foreground) setEyeColor(value);
    setForeground(value);
  }

  async function onLogo(file: File | undefined) {
    if (!file) return;
    setLogoError('');
    try {
      setLogo(await loadLogo(file));
      chooseCenter('logo');
    } catch {
      setLogoError('That file could not be read as an image. Try a PNG, JPG or SVG.');
    }
  }

  function downloadPng() {
    if (!scene) return;
    const canvas = document.createElement('canvas');
    drawScene(canvas, scene, design, size, logo?.image);
    canvas.toBlob((blob) => blob && save(URL.createObjectURL(blob), `${filename}.png`, true), 'image/png');
  }

  function downloadSvg() {
    if (!scene) return;
    const markup = sceneToSvg(scene, design, size);
    save(URL.createObjectURL(new Blob([markup], { type: 'image/svg+xml' })), `${filename}.svg`, true);
  }

  const contrast = contrastRatio(foreground, background);
  const inverted = contrastRatio(foreground, '#000000') > contrastRatio(background, '#000000');
  const filename = `qr-${kind}`;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
      <div className="flex flex-col gap-4">
        {/* ------------------------------------------------------ content */}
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

        {/* -------------------------------------------------------- style */}
        <Section title="Style">
          <OptionGrid cols={2}>
            <Field label="Dots">
              <SegmentedControl
                ariaLabel="Dot style"
                value={moduleStyle}
                onChange={setModuleStyle}
                options={[
                  { value: 'square', label: 'Square' },
                  { value: 'rounded', label: 'Rounded' },
                  { value: 'dots', label: 'Dots' },
                ]}
              />
            </Field>
            <Field label="Corner eyes">
              <SegmentedControl
                ariaLabel="Corner eye style"
                value={eyeStyle}
                onChange={setEyeStyle}
                options={[
                  { value: 'square', label: 'Square' },
                  { value: 'rounded', label: 'Rounded' },
                  { value: 'circle', label: 'Circle' },
                ]}
              />
            </Field>
          </OptionGrid>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Colour presets">
            {PRESETS.map((preset) => (
              <button
                key={preset.name}
                type="button"
                className="btn-ghost gap-1.5 px-2.5 py-1.5 text-xs"
                onClick={() => {
                  setForeground(preset.fg);
                  setBackground(preset.bg);
                  setEyeColor(preset.eye);
                }}
              >
                <span className="flex">
                  <span className="size-3 rounded-full border border-[var(--border)]" style={{ background: preset.fg }} />
                  <span className="-ml-1 size-3 rounded-full border border-[var(--border)]" style={{ background: preset.eye }} />
                </span>
                {preset.name}
              </button>
            ))}
          </div>
          <OptionGrid cols={3}>
            <ColorField id="qr-fg" label="Dots colour" value={foreground} onChange={changeForeground} />
            <ColorField id="qr-eye" label="Eyes colour" value={eyeColor} onChange={setEyeColor} />
            <ColorField id="qr-bg" label="Background" value={background} onChange={setBackground} />
          </OptionGrid>
          <Toggle
            checked={transparent}
            onChange={setTransparent}
            label="Transparent background"
            hint="For placing on your own design. Only use it on a light, plain surface."
          />
        </Section>

        {/* ------------------------------------------------------- centre */}
        <Section title="Logo or name in the middle">
          <SegmentedControl
            ariaLabel="Centre content"
            value={centerMode}
            onChange={chooseCenter}
            options={[
              { value: 'none', label: 'None' },
              { value: 'logo', label: 'Logo' },
              { value: 'text', label: 'Text' },
            ]}
          />
          <input
            ref={logoInput}
            type="file"
            accept="image/png,image/jpeg,image/svg+xml,image/webp"
            className="sr-only"
            aria-label="Upload logo"
            onChange={(event) => {
              onLogo(event.target.files?.[0]);
              event.target.value = '';
            }}
          />
          {centerMode === 'logo' && (
            <div className="flex flex-wrap items-center gap-3">
              {logo ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={logo.href} alt="Your logo" className="size-12 rounded-[var(--radius-sm)] border border-[var(--border)] bg-white object-contain p-1" />
                  <button type="button" className="btn-secondary px-3 py-1.5 text-xs" onClick={() => logoInput.current?.click()}>
                    <ImagePlus className="size-3.5" /> Replace
                  </button>
                  <button type="button" className="btn-ghost px-2.5 py-1.5 text-xs" onClick={() => setLogo(null)}>
                    <Trash2 className="size-3.5" /> Remove
                  </button>
                </>
              ) : (
                <button type="button" className="btn-secondary" onClick={() => logoInput.current?.click()}>
                  <ImagePlus className="size-4" /> Upload logo
                </button>
              )}
              <span className="text-xs text-[var(--text-subtle)]">PNG, JPG, SVG or WebP. Stays on your device.</span>
            </div>
          )}
          {logoError && <p className="text-sm text-[var(--alert)]">{logoError}</p>}
          {centerMode === 'text' && (
            <Field label="Text" htmlFor="qr-center-text" hint="A short name or initials works best, e.g. ACME.">
              <TextInput id="qr-center-text" value={centerText} onChange={(value) => setCenterText(value.slice(0, 14))} placeholder="ACME" />
            </Field>
          )}
          {centerMode !== 'none' && (
            <Field label="Size" htmlFor="qr-center-size" hint="Bigger badges are easier to see but harder to scan.">
              <Slider
                id="qr-center-size"
                min={0.12}
                max={0.3}
                step={0.02}
                value={centerScale}
                onChange={setCenterScale}
                format={(value) => `${Math.round(value * 100)}%`}
              />
            </Field>
          )}
        </Section>

        {/* -------------------------------------------------------- label */}
        <Section title="Label">
          <OptionGrid cols={2}>
            <Field label="Text under the code" htmlFor="qr-caption" hint="Your company name or a call to action.">
              <TextInput id="qr-caption" value={captionText} onChange={(value) => setCaptionText(value.slice(0, 40))} placeholder="Scan for our menu" />
            </Field>
            <Field label="Look">
              <SegmentedControl
                ariaLabel="Label style"
                value={captionStyle}
                onChange={setCaptionStyle}
                options={[
                  { value: 'plain', label: 'Plain text' },
                  { value: 'banner', label: 'Framed banner' },
                ]}
              />
            </Field>
          </OptionGrid>
        </Section>

        {/* ------------------------------------------------------- output */}
        <Section title="Output">
          <OptionGrid cols={2}>
            <Field label="PNG width" htmlFor="qr-size">
              <Slider id="qr-size" min={256} max={4096} step={128} value={size} onChange={setSize} format={(value) => `${value}px`} />
            </Field>
            <Field label="Error correction" htmlFor="qr-level" hint="High is set automatically when you add a logo or text.">
              <Select id="qr-level" value={level} onChange={setLevel} options={LEVELS} />
            </Field>
          </OptionGrid>
        </Section>

        {(contrast < 4 || inverted) && (
          <p className="flex items-start gap-2 rounded-[var(--radius-md)] bg-[var(--alert-soft)] px-3 py-2.5 text-sm text-[var(--alert)]">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" />
            {inverted
              ? 'The dots are lighter than the background. Many scanners cannot read inverted codes.'
              : `Contrast is ${contrast.toFixed(1)}:1. Some phones may struggle to scan it; aim for at least 4:1.`}
          </p>
        )}
      </div>

      {/* --------------------------------------------------------- preview */}
      <div className="flex h-fit flex-col items-center gap-3 rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface-2)] p-4 lg:sticky lg:top-20">
        <div
          className={`grid w-full max-w-80 place-items-center rounded-[var(--radius-md)] bg-[var(--surface)] p-2 ${previewSrc ? '' : 'aspect-square'}`}
          style={
            transparent
              ? { backgroundImage: 'repeating-conic-gradient(#e5e5e5 0% 25%, #ffffff 0% 50%)', backgroundSize: '16px 16px' }
              : undefined
          }
        >
          {previewSrc ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={previewSrc} alt="QR code preview" className="h-auto w-full" />
          ) : (
            <p className="px-6 text-center text-sm text-[var(--text-subtle)]">
              {built.error || 'Your QR code appears here as you type.'}
            </p>
          )}
        </div>

        {scene && (
          <p
            aria-live="polite"
            className={`flex w-full items-start gap-2 rounded-[var(--radius-md)] px-3 py-2 text-xs ${
              scan === 'ok'
                ? 'bg-[var(--live)]/12 text-[var(--live)]'
                : scan === 'fail'
                  ? 'bg-[var(--alert-soft)] text-[var(--alert)]'
                  : 'bg-[var(--surface)] text-[var(--text-muted)]'
            }`}
          >
            {scan === 'ok' && <CheckCircle2 className="size-4 shrink-0" />}
            {scan === 'fail' && <XCircle className="size-4 shrink-0" />}
            {scan === 'checking' && <Loader2 className="size-4 shrink-0 animate-spin" />}
            <span>
              {scan === 'ok' && 'Scan test passed: this image decodes to your content.'}
              {scan === 'fail' &&
                'Scan test failed. Make the logo or text smaller, raise error correction, or increase contrast.'}
              {scan === 'checking' && 'Running scan test…'}
            </span>
          </p>
        )}

        {payload && scene && (
          <p className="w-full truncate text-center font-mono text-xs text-[var(--text-subtle)]" title={kind === 'wifi' ? undefined : payload}>
            {kind === 'wifi' ? `Wi-Fi: ${fields.ssid}` : payload}
          </p>
        )}
        <div className="flex w-full gap-2">
          <button type="button" className="btn-primary flex-1" disabled={!scene} onClick={downloadPng}>
            <Download className="size-4" /> PNG
          </button>
          <button type="button" className="btn-secondary flex-1" disabled={!scene} onClick={downloadSvg}>
            <Download className="size-4" /> SVG
          </button>
        </div>
        <p className="text-center text-xs text-[var(--text-subtle)]">
          Always test the printed code with a couple of phones before ordering a print run.
        </p>
      </div>
    </div>
  );
}
