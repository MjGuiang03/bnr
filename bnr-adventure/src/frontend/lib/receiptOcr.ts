// Reads the transaction reference number from a receipt screenshot, in the browser.
// The image never leaves the device for this step. Tesseract's worker, WASM core and English
// data are served from /tesseract (copied there by scripts/copy-tesseract.mjs), because the
// CSP blocks scripts and fetches from other hosts.
import type { Worker } from 'tesseract.js';
import { REFERENCE_MIN_DIGITS, REFERENCE_MAX_DIGITS } from '@/shared/validation';

// Words that sit next to the reference on GCash, Maya and bank receipts.
const LABEL = /\b(ref(erence)?|trans(action)?|txn|trace|confirmation|invoice)\b/i;

/** Runs of digits (spaces and dashes allowed between them) of a valid reference length. */
function digitRuns(line: string): string[] {
  return (line.match(/\d[\d -]*\d/g) || [])
    .map((run) => run.replace(/[\s-]/g, ''))
    .filter((d) => d.length >= REFERENCE_MIN_DIGITS && d.length <= REFERENCE_MAX_DIGITS);
}

/** PH mobile numbers (09171234567, 639171234567) look like references but never are. */
const isPhoneNumber = (d: string) => /^(09\d{9}|639\d{9})$/.test(d);

/** Picks the reference number out of OCR text, or null when none is clear. */
export function findReferenceNumber(text: string): string | null {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

  // 1. The first number on a labelled line ("Ref No. 1234 567 890123"), or on the line under the label.
  for (let i = 0; i < lines.length; i++) {
    if (!LABEL.test(lines[i])) continue;
    const found = [...digitRuns(lines[i]), ...digitRuns(lines[i + 1] ?? '')].find((d) => !isPhoneNumber(d));
    if (found) return found;
  }

  // 2. No label read cleanly: take the longest number of 10+ digits that is not a phone number.
  const candidates = lines
    .flatMap(digitRuns)
    .filter((d) => d.length >= 10 && !isPhoneNumber(d))
    .sort((a, b) => b.length - a.length);
  return candidates[0] ?? null;
}

let workerPromise: Promise<Worker> | null = null;

function getWorker(): Promise<Worker> {
  if (!workerPromise) {
    workerPromise = import('tesseract.js').then(({ createWorker }) =>
      createWorker('eng', 1, {
        workerPath: '/tesseract/worker.min.js',
        corePath: '/tesseract/core',
        langPath: '/tesseract/lang',
        // A blob: worker would be blocked by the CSP; load it from our own origin instead.
        workerBlobURL: false,
      })
    );
    // Let a later upload try again if loading failed (e.g. offline).
    workerPromise.catch(() => {
      workerPromise = null;
    });
  }
  return workerPromise;
}

// Words found on e-wallet and bank transfer receipts.
const RECEIPT_WORDS =
  /\b(gcash|maya|paymaya|bdo|bpi|instapay|pesonet|sent|received|transfer(red)?|payment|paid|amount|total|ref(erence)?|transaction|txn|successful(ly)?|confirmation|account|php)\b/gi;
// Money: ₱2,500.00, PHP 2500, P 1,250.00, or a bare 2,500.00.
const MONEY = /(₱|php|\bp)\s?\d[\d,]*(\.\d{2})?|\b\d{1,3}(,\d{3})+(\.\d{2})?\b|\b\d+\.\d{2}\b/i;

/**
 * True when OCR text reads like a payment receipt: an amount plus a payment word, or a
 * reference number plus two payment words. Photos of scenery or people have neither.
 */
export function looksLikeReceipt(text: string, reference: string | null): boolean {
  const words = new Set((text.match(RECEIPT_WORDS) || []).map((w) => w.toLowerCase()));
  return (MONEY.test(text) && words.size >= 1) || (!!reference && words.size >= 2);
}

/** Reads a receipt image: whether it looks like a receipt, and its reference number if found. */
export async function scanReceipt(image: Blob): Promise<{ isReceipt: boolean; reference: string | null }> {
  const worker = await getWorker();
  const { data } = await worker.recognize(image);
  const reference = findReferenceNumber(data.text);
  return { isReceipt: looksLikeReceipt(data.text, reference), reference };
}

/** Frees the OCR worker (about 20 MB) when the payment page closes. */
export async function stopReceiptOcr(): Promise<void> {
  const pending = workerPromise;
  workerPromise = null;
  if (pending) await pending.then((w) => w.terminate()).catch(() => {});
}
