import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = resolve(__dirname, '..');
const CARDS_DIR = resolve(__dirname, 'cards');

const files = (await readdir(CARDS_DIR)).filter((f) => f.endsWith('.svg')).sort();
assert.equal(files.length, 32, `Expected 32 SVG cards, found ${files.length}`);

for (const file of files) {
  const svg = await readFile(resolve(CARDS_DIR, file), 'utf8');
  assert.ok(svg.startsWith('<svg ') && svg.trimEnd().endsWith('</svg>'), `${file}: invalid root <svg>`);
  assert.ok(!/<script\b/i.test(svg), `${file}: <script> is forbidden by GitHub`);
  assert.ok(!/:hover\b/i.test(svg), `${file}: :hover is forbidden in <img> SVGs`);
  assert.ok(!/https?:\/\/(?!www\.w3\.org\/2000\/svg)/i.test(svg), `${file}: external URLs are forbidden`);
  assert.ok(svg.includes('data:font/woff2;base64,'), `${file}: missing embedded base64 JetBrains Mono`);
  assert.ok(svg.includes('prefers-reduced-motion: reduce'), `${file}: missing reduced-motion rule`);
}

const readme = await readFile(resolve(ROOT_DIR, 'README.md'), 'utf8');
const imgTags = [...readme.matchAll(/<img\s+([^>]+)>/g)];
assert.equal(imgTags.length, 16, `Expected 16 <picture><img> cards in README.md, found ${imgTags.length}`);
for (const [, attrs] of imgTags) {
  const alt = attrs.match(/alt="([^"]+)"/)?.[1];
  const src = attrs.match(/src="([^"]+)"/)?.[1];
  const width = attrs.match(/width="([^"]+)"/)?.[1];
  assert.ok(alt && alt.trim().length > 0, `Missing alt text on ${src}`);
  assert.ok(files.includes(src.replace('profile/cards/', '')), `Missing referenced SVG ${src}`);
  assert.ok(['100%', '49%', '23%'].includes(width), `Unexpected width=${width} on ${src}`);
}

console.log(`PASS: verified ${files.length} SVG cards and README.md (${imgTags.length} <picture> cards).`);
