import { NextResponse } from 'next/server';
import { lookup } from 'node:dns/promises';
import { isPrivateAddress, rejectUrl } from '@/lib/net/publicUrl';

/**
 * Lists the images and video files a public web page references.
 *
 * This route used to pass the visitor's URL into a shell command
 * (`python downloader.py "<url>"`), which allowed command injection, and it
 * fetched any address including private networks. It now only fetches public
 * http(s) pages, re-checks every redirect, caps time and size, and never runs a
 * subprocess. It does not attempt to bypass logins or platform protections.
 */
export const runtime = 'nodejs';

const MAX_BYTES = 3 * 1024 * 1024;
const MAX_REDIRECTS = 3;
const TIMEOUT_MS = 8000;
const MAX_IMAGES = 40;

class UserFacingError extends Error {}

async function assertPublic(url: URL) {
  const reason = rejectUrl(url);
  if (reason) throw new UserFacingError(reason);
  const host = url.hostname.replace(/^\[|\]$/g, '');
  let addresses: { address: string }[];
  try {
    addresses = await lookup(host, { all: true });
  } catch {
    throw new UserFacingError('That website could not be found.');
  }
  if (!addresses.length || addresses.some(({ address }) => isPrivateAddress(address))) {
    throw new UserFacingError('That address is not a public website.');
  }
}

async function fetchPublicPage(start: URL) {
  let url = start;
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    await assertPublic(url);
    const response = await fetch(url, {
      redirect: 'manual',
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: {
        'User-Agent': 'OmniToolMediaExtractor/1.0 (+https://omanitool.vercel.app/tools/media-downloader)',
        Accept: 'text/html,application/xhtml+xml',
      },
    });
    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get('location');
      if (!location) break;
      url = new URL(location, url);
      continue;
    }
    if (!response.ok) throw new UserFacingError(`The page answered with HTTP ${response.status}.`);
    const type = response.headers.get('content-type') ?? '';
    if (!type.includes('html')) throw new UserFacingError('That link is not a web page.');

    // Read at most MAX_BYTES; a page that never ends must not tie up the function.
    const reader = response.body?.getReader();
    if (!reader) return { html: '', finalUrl: url };
    const chunks: Uint8Array[] = [];
    let size = 0;
    while (size < MAX_BYTES) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      size += value.byteLength;
    }
    await reader.cancel().catch(() => {});
    return { html: new TextDecoder().decode(Buffer.concat(chunks)), finalUrl: url };
  }
  throw new UserFacingError('That link redirects too many times.');
}

function absolutize(src: string, base: URL): string | null {
  try {
    const url = new URL(src.replace(/&amp;/g, '&'), base);
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : null;
  } catch {
    return null;
  }
}

function metaContent(html: string, prop: string) {
  const re = new RegExp(
    `<meta[^>]+(?:property|name)=["']${prop}["'][^>]+content=["']([^"'>]+)["']|<meta[^>]+content=["']([^"'>]+)["'][^>]+(?:property|name)=["']${prop}["']`,
    'i',
  );
  const match = html.match(re);
  return match ? match[1] || match[2] : null;
}

const SKIP = ['logo', 'icon', 'favicon', 'avatar', 'sprite', 'pixel', 'tracking', 'spacer', '1x1'];

export async function POST(request: Request) {
  let input: unknown;
  try {
    input = (await request.json())?.url;
  } catch {
    return NextResponse.json({ error: 'Send a JSON body with a url.' }, { status: 400 });
  }
  if (typeof input !== 'string' || !input.trim() || input.length > 2048) {
    return NextResponse.json({ error: 'Enter a link to a public web page.' }, { status: 400 });
  }

  let start: URL;
  try {
    start = new URL(input.trim());
  } catch {
    return NextResponse.json({ error: 'That is not a valid web address.' }, { status: 400 });
  }

  try {
    const { html, finalUrl } = await fetchPublicPage(start);
    const title = html.match(/<title[^>]*>([^<]{1,200})<\/title>/i)?.[1]?.trim() || 'Extracted media';

    const images = new Map<string, { url: string; title: string }>();
    const ogImage = metaContent(html, 'og:image');
    const ogAbs = ogImage && absolutize(ogImage, finalUrl);
    if (ogAbs) images.set(ogAbs, { url: ogAbs, title });

    const imgRe = /<img[^>]+?(?:data-src|src)=["']([^"']+)["']/gi;
    for (const match of html.matchAll(imgRe)) {
      if (images.size >= MAX_IMAGES) break;
      const abs = absolutize(match[1].split(' ')[0], finalUrl);
      if (abs && !abs.startsWith('data:') && !SKIP.some((word) => abs.toLowerCase().includes(word))) {
        images.set(abs, { url: abs, title });
      }
    }

    const videoUrls = new Set<string>();
    for (const prop of ['og:video', 'og:video:url', 'og:video:secure_url', 'twitter:player:stream']) {
      const value = metaContent(html, prop);
      const abs = value && absolutize(value, finalUrl);
      if (abs) videoUrls.add(abs);
    }
    for (const match of html.matchAll(/<(?:video|source)[^>]+src=["']([^"']+)["']/gi)) {
      const abs = absolutize(match[1], finalUrl);
      if (abs && /\.(mp4|webm|mov|m4v)(\?|$)/i.test(abs)) videoUrls.add(abs);
    }

    const videos = [...videoUrls].slice(0, 10).map((url) => ({
      url,
      title,
      resolutions: ['Original'],
      urlMap: { Original: url },
    }));

    if (!images.size && !videos.length) {
      return NextResponse.json(
        { error: 'No images or video files were found on that page. Pages that need a login are not supported.' },
        { status: 404 },
      );
    }
    return NextResponse.json({ images: [...images.values()], videos, type: 'general' });
  } catch (error) {
    if (error instanceof UserFacingError) {
      return NextResponse.json({ error: error.message }, { status: 422 });
    }
    if (error instanceof Error && error.name === 'TimeoutError') {
      return NextResponse.json({ error: 'That page took too long to respond.' }, { status: 504 });
    }
    return NextResponse.json({ error: 'That page could not be fetched.' }, { status: 502 });
  }
}
