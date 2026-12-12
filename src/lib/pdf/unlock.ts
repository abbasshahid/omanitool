import { PDFDocument } from '@cantoo/pdf-lib';

/**
 * Removes the password from a PDF the user can already open.
 *
 * The previous version passed `password` to stock pdf-lib, which has no
 * decryption and ignores the option, so every encrypted file failed as
 * "incorrect password". The @cantoo fork decrypts on load.
 */
export async function unlockPdf(data: ArrayBuffer | Uint8Array, password: string) {
  let doc: PDFDocument;
  try {
    doc = await PDFDocument.load(data, { password, ignoreEncryption: false });
  } catch (cause) {
    const message = cause instanceof Error ? cause.message : '';
    if (/password/i.test(message)) throw new Error('That password is not correct for this PDF.');
    throw new Error('This file could not be read as a PDF.');
  }
  return doc.save();
}
