import { PDFDocument } from '@cantoo/pdf-lib';

export interface ProtectOptions {
  /** Needed to open the file at all. */
  userPassword: string;
  /**
   * Grants full rights, including removing the password. When omitted a random
   * one is generated, so a reader with only the open password cannot lift the
   * restrictions below.
   */
  ownerPassword?: string;
  allowPrinting: boolean;
  allowCopying: boolean;
  allowEditing: boolean;
}

function randomPassword() {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

/**
 * Encrypts a PDF with AES-256 (the @cantoo/pdf-lib default), so it cannot be
 * opened without `userPassword`. This replaced a version that re-saved the file
 * unencrypted while telling the user it was protected.
 */
export async function protectPdf(data: ArrayBuffer | Uint8Array, options: ProtectOptions) {
  if (!options.userPassword) throw new Error('Enter a password to protect the PDF with.');

  let doc: PDFDocument;
  try {
    doc = await PDFDocument.load(data);
  } catch (cause) {
    const message = cause instanceof Error ? cause.message : '';
    if (/encrypt/i.test(message)) {
      throw new Error('This PDF already has a password. Remove it with Unlock PDF first.');
    }
    throw new Error('This file could not be read as a PDF.');
  }

  doc.encrypt({
    userPassword: options.userPassword,
    ownerPassword: options.ownerPassword || randomPassword(),
    permissions: {
      printing: options.allowPrinting ? 'highResolution' : false,
      copying: options.allowCopying,
      modifying: options.allowEditing,
      annotating: options.allowEditing,
      fillingForms: true,
      contentAccessibility: true,
      documentAssembly: options.allowEditing,
    },
  });

  return doc.save();
}
