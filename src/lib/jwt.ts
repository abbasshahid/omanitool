/**
 * Decodes (does not verify) a JSON Web Token. Verification needs the issuer's
 * secret or public key, which a decoder page should never ask for, so the page
 * states plainly that a decoded token is not a trusted token.
 */

export interface DecodedJwt {
  header: Record<string, unknown>;
  payload: Record<string, unknown>;
  signature: string;
  /** Registered time claims, converted from seconds since the epoch. */
  times: { claim: 'exp' | 'iat' | 'nbf'; label: string; date: Date }[];
  expired: boolean | null;
  notYetValid: boolean | null;
}

export function base64UrlDecode(segment: string): string {
  if (!/^[A-Za-z0-9_-]*$/.test(segment)) throw new Error('The token contains characters that are not Base64URL.');
  const base64 = segment.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
}

function parsePart(segment: string, name: string): Record<string, unknown> {
  let json: unknown;
  try {
    json = JSON.parse(base64UrlDecode(segment));
  } catch {
    throw new Error(`The ${name} is not valid Base64URL-encoded JSON.`);
  }
  if (!json || typeof json !== 'object' || Array.isArray(json)) {
    throw new Error(`The ${name} must be a JSON object.`);
  }
  return json as Record<string, unknown>;
}

const TIME_LABELS = { exp: 'Expires', iat: 'Issued at', nbf: 'Not valid before' } as const;

export function decodeJwt(token: string, now: Date = new Date()): DecodedJwt {
  const trimmed = token.trim().replace(/^Bearer\s+/i, '');
  if (!trimmed) throw new Error('Paste a token to decode it.');
  const parts = trimmed.split('.');
  if (parts.length === 5) {
    throw new Error('This is an encrypted token (JWE). Its payload cannot be read without the key.');
  }
  if (parts.length !== 3) {
    throw new Error(`A JWT has three parts separated by dots; this has ${parts.length}.`);
  }
  const header = parsePart(parts[0], 'header');
  const payload = parsePart(parts[1], 'payload');

  const times = (Object.keys(TIME_LABELS) as (keyof typeof TIME_LABELS)[])
    .filter((claim) => typeof payload[claim] === 'number' && Number.isFinite(payload[claim]))
    .map((claim) => ({ claim, label: TIME_LABELS[claim], date: new Date((payload[claim] as number) * 1000) }));

  const exp = times.find((time) => time.claim === 'exp');
  const nbf = times.find((time) => time.claim === 'nbf');
  return {
    header,
    payload,
    signature: parts[2],
    times,
    expired: exp ? exp.date.getTime() <= now.getTime() : null,
    notYetValid: nbf ? nbf.date.getTime() > now.getTime() : null,
  };
}
