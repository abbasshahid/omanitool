/**
 * Styled QR codes: dot shapes, eye shapes, a centre logo or text badge, and a
 * caption or "scan me" banner.
 *
 * The code is described once as a scene of SVG path strings in module units.
 * The same scene is written out as SVG and drawn on a canvas (Path2D accepts
 * SVG path data), so the PNG and SVG downloads always match the preview.
 * Everything here except `drawScene` is pure and unit-tested.
 */
import { create, type QRCodeErrorCorrectionLevel } from 'qrcode';

export type ModuleStyle = 'square' | 'rounded' | 'dots';
export type EyeStyle = 'square' | 'rounded' | 'circle';
export type CaptionStyle = 'plain' | 'banner';

export type CenterContent =
  | { kind: 'logo'; href: string; aspect: number }
  | { kind: 'text'; text: string };

export interface QrDesign {
  foreground: string;
  background: string;
  eyeColor: string;
  transparent: boolean;
  moduleStyle: ModuleStyle;
  eyeStyle: EyeStyle;
  /** Quiet zone, in modules. Scanners need at least 2; 4 is the standard. */
  margin: number;
  center: CenterContent | null;
  /** Centre badge width as a share of the code's width (0.1–0.3). */
  centerScale: number;
  caption: { text: string; style: CaptionStyle } | null;
}

export interface QrScene {
  width: number;
  height: number;
  /** Rounded outer corners (banner frame) or a plain rectangle. */
  backgroundRadius: number;
  modules: string;
  eyeOuter: string;
  eyeInner: string;
  plate?: { x: number; y: number; size: number; radius: number };
  logo?: { x: number; y: number; width: number; height: number; href: string };
  centerText?: { x: number; y: number; size: number; text: string };
  border?: { inset: number; width: number; radius: number };
  band?: { path: string };
  caption?: { x: number; y: number; size: number; maxWidth: number; text: string; onBand: boolean };
}

export const FONT_STACK = "'Helvetica Neue', Arial, Helvetica, sans-serif";

const f = (n: number) => +n.toFixed(3);

export function qrMatrix(payload: string, level: QRCodeErrorCorrectionLevel) {
  const { modules } = create(payload, { errorCorrectionLevel: level });
  return { size: modules.size, dark: (row: number, col: number) => Boolean(modules.get(row, col)) };
}

export function roundRectPath(x: number, y: number, w: number, h: number, r: number) {
  r = Math.min(r, w / 2, h / 2);
  if (r <= 0) return `M${f(x)} ${f(y)}h${f(w)}v${f(h)}h${f(-w)}Z`;
  return (
    `M${f(x + r)} ${f(y)}H${f(x + w - r)}A${f(r)} ${f(r)} 0 0 1 ${f(x + w)} ${f(y + r)}` +
    `V${f(y + h - r)}A${f(r)} ${f(r)} 0 0 1 ${f(x + w - r)} ${f(y + h)}` +
    `H${f(x + r)}A${f(r)} ${f(r)} 0 0 1 ${f(x)} ${f(y + h - r)}` +
    `V${f(y + r)}A${f(r)} ${f(r)} 0 0 1 ${f(x + r)} ${f(y)}Z`
  );
}

export function circlePath(cx: number, cy: number, r: number) {
  return `M${f(cx - r)} ${f(cy)}A${f(r)} ${f(r)} 0 1 0 ${f(cx + r)} ${f(cy)}A${f(r)} ${f(r)} 0 1 0 ${f(cx - r)} ${f(cy)}Z`;
}

/** A module whose corners are rounded only where it has no dark neighbour, so runs join up. */
function fluidModule(x: number, y: number, up: boolean, right: boolean, down: boolean, left: boolean) {
  const r = 0.5;
  const tl = !up && !left ? r : 0;
  const tr = !up && !right ? r : 0;
  const br = !down && !right ? r : 0;
  const bl = !down && !left ? r : 0;
  let d = `M${x + tl} ${y}H${x + 1 - tr}`;
  if (tr) d += `A${r} ${r} 0 0 1 ${x + 1} ${y + tr}`;
  d += `V${y + 1 - br}`;
  if (br) d += `A${r} ${r} 0 0 1 ${x + 1 - br} ${y + 1}`;
  d += `H${x + bl}`;
  if (bl) d += `A${r} ${r} 0 0 1 ${x} ${y + 1 - bl}`;
  d += `V${y + tl}`;
  if (tl) d += `A${r} ${r} 0 0 1 ${x + tl} ${y}`;
  return d + 'Z';
}

/**
 * Centres of the alignment patterns (row, col) for a code of `size` modules,
 * per ISO/IEC 18004 Annex E. Drawn solid rather than as separate dots: scanners
 * use them to correct perspective, and broken-up alignment patterns are the
 * main reason dotted QR codes fail to decode.
 */
export function alignmentCenters(size: number): [number, number][] {
  const version = (size - 17) / 4;
  if (version < 2) return [];
  const count = Math.floor(version / 7) + 2;
  const interval = size === 145 ? 26 : Math.ceil((size - 13) / (2 * count - 2)) * 2;
  const positions = [size - 7];
  for (let i = 1; i < count - 1; i++) positions[i] = positions[i - 1] - interval;
  positions.push(6);
  positions.reverse();
  const last = positions.length - 1;
  const centers: [number, number][] = [];
  for (let i = 0; i <= last; i++) {
    for (let j = 0; j <= last; j++) {
      if ((i === 0 && j === 0) || (i === 0 && j === last) || (i === last && j === 0)) continue; // finder corners
      centers.push([positions[i], positions[j]]);
    }
  }
  return centers;
}

/** Centre badge size in modules, kept the same parity as the code so it sits on the grid. */
export function centerBox(size: number, scale: number) {
  let side = Math.max(3, Math.round(size * Math.min(0.3, Math.max(0.1, scale))));
  if ((size - side) % 2 !== 0) side += 1;
  return { start: (size - side) / 2, side };
}

/** Rough width of bold sans-serif text, in em. Canvas measures exactly; SVG cannot. */
const textWidthEm = (text: string) => [...text].length * 0.62;

export function buildScene(matrix: { size: number; dark: (r: number, c: number) => boolean }, design: QrDesign): QrScene {
  const n = matrix.size;
  const m = design.margin;
  const codeSize = n + 2 * m;

  const inFinder = (r: number, c: number) => (r < 7 && c < 7) || (r < 7 && c >= n - 7) || (r >= n - 7 && c < 7);
  const box = design.center ? centerBox(n, design.centerScale) : null;
  const underBadge = (r: number, c: number) =>
    box !== null && r >= box.start && r < box.start + box.side && c >= box.start && c < box.start + box.side;
  const aligns = alignmentCenters(n).filter(([ar, ac]) => {
    // An alignment pattern hidden by the badge is simply left out, like the modules under it.
    if (!box) return true;
    const lo = box.start - 2;
    const hi = box.start + box.side + 1;
    return !(ar >= lo && ar <= hi && ac >= lo && ac <= hi);
  });
  const alignAt = new Set<number>();
  for (const [ar, ac] of alignmentCenters(n)) {
    for (let r = ar - 2; r <= ar + 2; r++) for (let c = ac - 2; c <= ac + 2; c++) alignAt.add(r * n + c);
  }
  const on = (r: number, c: number) =>
    r >= 0 && c >= 0 && r < n && c < n && matrix.dark(r, c) && !inFinder(r, c) && !alignAt.has(r * n + c) && !underBadge(r, c);

  // Data modules
  let modules = '';
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (!on(r, c)) continue;
      const x = c + m;
      const y = r + m;
      if (design.moduleStyle === 'dots') modules += circlePath(x + 0.5, y + 0.5, 0.42);
      else if (design.moduleStyle === 'rounded') modules += fluidModule(x, y, on(r - 1, c), on(r, c + 1), on(r + 1, c), on(r, c - 1));
      else modules += `M${x} ${y}h1v1h-1Z`;
    }
  }

  // Finder patterns ("eyes")
  let eyeOuter = '';
  let eyeInner = '';
  for (const [ex, ey] of [[m, m], [m + n - 7, m], [m, m + n - 7]]) {
    if (design.eyeStyle === 'circle') {
      eyeOuter += circlePath(ex + 3.5, ey + 3.5, 3.5) + circlePath(ex + 3.5, ey + 3.5, 2.5);
      eyeInner += circlePath(ex + 3.5, ey + 3.5, 1.5);
    } else {
      const rounded = design.eyeStyle === 'rounded';
      eyeOuter += roundRectPath(ex, ey, 7, 7, rounded ? 2.2 : 0) + roundRectPath(ex + 1, ey + 1, 5, 5, rounded ? 1.4 : 0);
      eyeInner += roundRectPath(ex + 2, ey + 2, 3, 3, rounded ? 0.9 : 0);
    }
  }

  // Alignment patterns: a 5×5 ring and a centre module, in the eye style.
  for (const [ar, ac] of aligns) {
    const ax = ac - 2 + m;
    const ay = ar - 2 + m;
    if (design.eyeStyle === 'circle') {
      eyeOuter += circlePath(ax + 2.5, ay + 2.5, 2.5) + circlePath(ax + 2.5, ay + 2.5, 1.5);
      eyeInner += circlePath(ax + 2.5, ay + 2.5, 0.6);
    } else {
      const rounded = design.eyeStyle === 'rounded';
      eyeOuter += roundRectPath(ax, ay, 5, 5, rounded ? 1.5 : 0) + roundRectPath(ax + 1, ay + 1, 3, 3, rounded ? 0.8 : 0);
      eyeInner += roundRectPath(ax + 2, ay + 2, 1, 1, rounded ? 0.3 : 0);
    }
  }

  const scene: QrScene = { width: codeSize, height: codeSize, backgroundRadius: 0, modules, eyeOuter, eyeInner };

  // Centre badge
  if (box && design.center) {
    const x = m + box.start;
    const size = box.side;
    scene.plate = { x, y: x, size, radius: size * 0.2 };
    const inner = size * 0.82;
    if (design.center.kind === 'logo') {
      const aspect = design.center.aspect > 0 ? design.center.aspect : 1;
      const width = aspect >= 1 ? inner : inner * aspect;
      const height = aspect >= 1 ? inner / aspect : inner;
      scene.logo = { x: x + (size - width) / 2, y: x + (size - height) / 2, width, height, href: design.center.href };
    } else if (design.center.text.trim()) {
      const text = design.center.text.trim();
      const fontSize = Math.min(size * 0.42, inner / textWidthEm(text));
      scene.centerText = { x: x + size / 2, y: x + size / 2, size: fontSize, text };
    }
  }

  // Caption
  const caption = design.caption?.text.trim();
  if (caption && design.caption) {
    const maxWidth = codeSize - 2 * Math.max(m, 1.5);
    const fontSize = Math.min(codeSize * 0.075, maxWidth / textWidthEm(caption));
    if (design.caption.style === 'banner') {
      const band = Math.max(codeSize * 0.16, fontSize * 2);
      const radius = codeSize * 0.06;
      scene.height = codeSize + band;
      scene.backgroundRadius = radius;
      scene.border = { inset: 0.4, width: 0.8, radius };
      // Band across the bottom, rounded to match the frame's bottom corners.
      const y = codeSize;
      const w = codeSize;
      scene.band = {
        path:
          `M0 ${f(y)}H${f(w)}V${f(y + band - radius)}A${f(radius)} ${f(radius)} 0 0 1 ${f(w - radius)} ${f(y + band)}` +
          `H${f(radius)}A${f(radius)} ${f(radius)} 0 0 1 0 ${f(y + band - radius)}Z`,
      };
      scene.caption = { x: w / 2, y: y + band / 2, size: fontSize, maxWidth, text: caption, onBand: true };
    } else {
      const band = fontSize * 2.2;
      const pull = Math.min(m * 0.6, fontSize * 0.6); // tuck the label into the quiet zone a little
      scene.height = codeSize + band - pull;
      scene.caption = { x: codeSize / 2, y: codeSize - pull + band / 2, size: fontSize, maxWidth, text: caption, onBand: false };
    }
  }

  return scene;
}

const escapeXml = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function backgroundPath(scene: QrScene) {
  return roundRectPath(0, 0, scene.width, scene.height, scene.backgroundRadius);
}

export function sceneToSvg(scene: QrScene, design: QrDesign, pixelWidth?: number): string {
  const { width: w, height: h } = scene;
  const size = pixelWidth ? ` width="${pixelWidth}" height="${Math.round((pixelWidth * h) / w)}"` : '';
  const out = [
    `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${f(w)} ${f(h)}"${size} shape-rendering="geometricPrecision">`,
  ];
  if (!design.transparent) out.push(`<path d="${backgroundPath(scene)}" fill="${design.background}"/>`);
  if (scene.border) {
    const { inset, width, radius } = scene.border;
    out.push(
      `<path d="${roundRectPath(inset, inset, w - 2 * inset, h - 2 * inset, radius - inset)}" fill="none" stroke="${design.foreground}" stroke-width="${width}"/>`,
    );
  }
  if (scene.band) out.push(`<path d="${scene.band.path}" fill="${design.foreground}"/>`);
  out.push(`<path d="${scene.modules}" fill="${design.foreground}"/>`);
  out.push(`<path d="${scene.eyeOuter}" fill="${design.eyeColor}" fill-rule="evenodd"/>`);
  out.push(`<path d="${scene.eyeInner}" fill="${design.eyeColor}"/>`);
  if (scene.plate) {
    const { x, y, size, radius } = scene.plate;
    out.push(`<path d="${roundRectPath(x, y, size, size, radius)}" fill="${design.background}"/>`);
  }
  if (scene.logo) {
    const { x, y, width, height, href } = scene.logo;
    out.push(
      `<image x="${f(x)}" y="${f(y)}" width="${f(width)}" height="${f(height)}" href="${href}" xlink:href="${href}" preserveAspectRatio="xMidYMid meet"/>`,
    );
  }
  const text = (t: { x: number; y: number; size: number; text: string }, fill: string) =>
    `<text x="${f(t.x)}" y="${f(t.y)}" font-family="${FONT_STACK.replace(/"/g, "'")}" font-weight="700" font-size="${f(
      t.size,
    )}" text-anchor="middle" dominant-baseline="central" fill="${fill}">${escapeXml(t.text)}</text>`;
  if (scene.centerText) out.push(text(scene.centerText, design.foreground));
  if (scene.caption) out.push(text(scene.caption, scene.caption.onBand ? design.background : design.foreground));
  out.push('</svg>');
  return out.join('');
}

/** Draws the scene on a canvas sized `pixelWidth` wide. Browser only. */
export function drawScene(
  canvas: HTMLCanvasElement | OffscreenCanvas,
  scene: QrScene,
  design: QrDesign,
  pixelWidth: number,
  logo?: CanvasImageSource | null,
  { forceBackground = false } = {},
) {
  const unit = pixelWidth / scene.width;
  canvas.width = Math.round(pixelWidth);
  canvas.height = Math.round(scene.height * unit);
  const ctx = canvas.getContext('2d') as CanvasRenderingContext2D;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.save();
  ctx.scale(unit, unit);
  if (!design.transparent || forceBackground) {
    ctx.fillStyle = design.background;
    ctx.fill(new Path2D(backgroundPath(scene)));
  }
  if (scene.border) {
    const { inset, width, radius } = scene.border;
    ctx.strokeStyle = design.foreground;
    ctx.lineWidth = width;
    ctx.stroke(new Path2D(roundRectPath(inset, inset, scene.width - 2 * inset, scene.height - 2 * inset, radius - inset)));
  }
  ctx.fillStyle = design.foreground;
  if (scene.band) ctx.fill(new Path2D(scene.band.path));
  ctx.fill(new Path2D(scene.modules));
  ctx.fillStyle = design.eyeColor;
  ctx.fill(new Path2D(scene.eyeOuter), 'evenodd');
  ctx.fill(new Path2D(scene.eyeInner));
  if (scene.plate) {
    const { x, y, size, radius } = scene.plate;
    ctx.fillStyle = design.background;
    ctx.fill(new Path2D(roundRectPath(x, y, size, size, radius)));
  }
  if (scene.logo && logo) {
    const { x, y, width, height } = scene.logo;
    ctx.drawImage(logo, x, y, width, height);
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const [t, fill, maxWidth] of [
    [scene.centerText, design.foreground, scene.plate ? scene.plate.size * 0.86 : undefined],
    [scene.caption, scene.caption?.onBand ? design.background : design.foreground, scene.caption?.maxWidth],
  ] as const) {
    if (!t) continue;
    ctx.fillStyle = fill;
    ctx.font = `700 ${t.size}px ${FONT_STACK}`;
    ctx.fillText(t.text, t.x, t.y, maxWidth);
  }
  ctx.restore();
}
