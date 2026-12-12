/**
 * Builds the text a QR code encodes for each content type. Rendering is done
 * by the `qrcode` package; this module is pure so the formats are unit-tested.
 */

export type QrKind = 'url' | 'text' | 'wifi' | 'email' | 'phone';

export interface QrFields {
  text: string;
  ssid: string;
  password: string;
  security: 'WPA' | 'WEP' | 'nopass';
  hidden: boolean;
  email: string;
  subject: string;
  phone: string;
}

/** Wi-Fi QR fields escape \ ; , : and " with a backslash (ZXing convention). */
export function escapeWifi(value: string) {
  return value.replace(/([\\;,:"])/g, '\\$1');
}

export function buildQrPayload(kind: QrKind, fields: QrFields): string {
  switch (kind) {
    case 'url': {
      const value = fields.text.trim();
      if (!value) return '';
      return /^[a-z][a-z0-9+.-]*:/i.test(value) ? value : `https://${value}`;
    }
    case 'text':
      return fields.text;
    case 'wifi': {
      if (!fields.ssid) return '';
      const parts = [`T:${fields.security}`, `S:${escapeWifi(fields.ssid)}`];
      if (fields.security !== 'nopass') parts.push(`P:${escapeWifi(fields.password)}`);
      if (fields.hidden) parts.push('H:true');
      return `WIFI:${parts.join(';')};;`;
    }
    case 'email': {
      if (!fields.email.trim()) return '';
      const subject = fields.subject.trim();
      return `mailto:${fields.email.trim()}${subject ? `?subject=${encodeURIComponent(subject)}` : ''}`;
    }
    case 'phone': {
      const digits = fields.phone.replace(/[^\d+]/g, '');
      return digits ? `tel:${digits}` : '';
    }
  }
}

/** WCAG relative-luminance contrast ratio between two #rrggbb colours. */
export function contrastRatio(a: string, b: string) {
  const luminance = (hex: string) => {
    const [r, g, bl] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
    const lin = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
    return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(bl);
  };
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
