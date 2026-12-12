/**
 * Guards for the one server route that fetches a URL on a visitor's behalf.
 *
 * Without them the route is an open proxy into whatever network the function
 * runs in (SSRF): cloud metadata endpoints, localhost services, private ranges.
 * Every hop of a redirect chain is checked, not just the first URL.
 */
import { isIP } from 'node:net';

function ipv4Private(ip: string) {
  const [a, b] = ip.split('.').map(Number);
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 100 && b >= 64 && b <= 127) || // carrier-grade NAT
    (a === 169 && b === 254) || // link-local, incl. cloud metadata
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 192 && b === 0) ||
    (a === 198 && (b === 18 || b === 19)) ||
    a >= 224 // multicast and reserved
  );
}

export function isPrivateAddress(ip: string): boolean {
  const version = isIP(ip);
  if (version === 4) return ipv4Private(ip);
  if (version === 6) {
    const v6 = ip.toLowerCase();
    const mapped = v6.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    if (mapped) return ipv4Private(mapped[1]);
    return (
      v6 === '::' ||
      v6 === '::1' ||
      v6.startsWith('fc') ||
      v6.startsWith('fd') || // unique local
      v6.startsWith('fe8') ||
      v6.startsWith('fe9') ||
      v6.startsWith('fea') ||
      v6.startsWith('feb') || // link-local
      v6.startsWith('ff') // multicast
    );
  }
  return true; // not an IP at all: treat as unsafe
}

/** Syntax-level checks that need no network. Returns a reason, or null if fine. */
export function rejectUrl(url: URL): string | null {
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return 'Only http and https links work.';
  if (url.username || url.password) return 'Links with embedded credentials are not supported.';
  if (url.port && url.port !== '80' && url.port !== '443') return 'Only standard web ports are supported.';
  const host = url.hostname.replace(/^\[|\]$/g, '').toLowerCase();
  if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local') || host.endsWith('.internal')) {
    return 'That address is not a public website.';
  }
  if (isIP(host) && isPrivateAddress(host)) return 'That address is not a public website.';
  if (!isIP(host) && !host.includes('.')) return 'That address is not a public website.';
  return null;
}
