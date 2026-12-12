import { describe, expect, it } from 'vitest';
import { isPrivateAddress, rejectUrl } from './publicUrl';

describe('isPrivateAddress', () => {
  it.each([
    '127.0.0.1',
    '10.1.2.3',
    '172.16.0.1',
    '192.168.1.1',
    '169.254.169.254', // cloud metadata
    '100.64.0.1',
    '0.0.0.0',
    '::1',
    'fd00::1',
    'fe80::1',
    '::ffff:127.0.0.1',
  ])('blocks %s', (ip) => expect(isPrivateAddress(ip)).toBe(true));

  it.each(['8.8.8.8', '1.1.1.1', '2606:4700:4700::1111'])('allows %s', (ip) =>
    expect(isPrivateAddress(ip)).toBe(false),
  );
});

describe('rejectUrl', () => {
  const check = (href: string) => rejectUrl(new URL(href));

  it('allows ordinary public pages', () => {
    expect(check('https://example.com/page?x=1')).toBeNull();
  });

  it.each([
    'file:///etc/passwd',
    'ftp://example.com/',
    'http://localhost:3000/',
    'http://127.0.0.1/',
    'http://169.254.169.254/latest/meta-data/',
    'http://[::1]/',
    'http://intranet/',
    'http://printer.local/',
    'https://user:pass@example.com/',
    'https://example.com:8080/',
  ])('rejects %s', (href) => expect(check(href)).not.toBeNull());
});
