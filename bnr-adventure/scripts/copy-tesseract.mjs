// Copies the OCR engine files the payment page uses into public/tesseract, so they are served
// from our own origin (the CSP blocks CDNs). Runs on npm install; the output is not committed.
import { cpSync, mkdirSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const mods = join(root, 'node_modules');
const out = join(root, 'public', 'tesseract');

mkdirSync(join(out, 'core'), { recursive: true });
mkdirSync(join(out, 'lang'), { recursive: true });

cpSync(join(mods, 'tesseract.js', 'dist', 'worker.min.js'), join(out, 'worker.min.js'));

// The page runs the LSTM engine only (OEM 1); the worker picks the SIMD build the browser supports.
const coreDir = join(mods, 'tesseract.js-core');
for (const f of readdirSync(coreDir)) {
  if (/^tesseract-core.*lstm\.(js|wasm|wasm\.js)$/.test(f)) cpSync(join(coreDir, f), join(out, 'core', f));
}

// Integer "best" model: about 3 MB, accurate on printed receipt text.
cpSync(join(mods, '@tesseract.js-data', 'eng', '4.0.0_best_int', 'eng.traineddata.gz'), join(out, 'lang', 'eng.traineddata.gz'));

console.log('Copied OCR files to public/tesseract');
