import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import * as simpleIcons from 'simple-icons';
import subsetFont from 'subset-font';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = resolve(__dirname, '..');
const CONFIG_PATH = resolve(__dirname, 'config.json');
const DATA_PATH = resolve(__dirname, 'data', 'github.json');
const CARDS_DIR = resolve(__dirname, 'cards');
const README_PATH = resolve(ROOT_DIR, 'README.md');
const FONT_REG_PATH = resolve(__dirname, 'assets', 'JetBrainsMono-Regular.ttf');
const FONT_BOLD_PATH = resolve(__dirname, 'assets', 'JetBrainsMono-Bold.ttf');

// 5x7 pixel font for header name grid
const PIXEL_FONT = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01111', '10000', '10000', '10000', '10000', '10000', '01111'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01111', '10000', '10000', '10011', '10001', '10001', '01111'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
  J: ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '11001', '10101', '10011', '10011', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  0: ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  1: ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  2: ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  3: ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  4: ['10010', '10010', '10010', '11111', '00010', '00010', '00010'],
  5: ['11111', '10000', '10000', '11110', '00001', '00001', '11110'],
  6: ['01111', '10000', '10000', '11110', '10001', '10001', '01110'],
  7: ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  8: ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  9: ['01110', '10001', '10001', '01111', '00001', '00001', '11110'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000']
};

const ICON_ALIASES = {
  python: 'siPython',
  'c++': 'siCplusplus',
  cpp: 'siCplusplus',
  cplusplus: 'siCplusplus',
  c: 'siC',
  javascript: 'siJavascript',
  js: 'siJavascript',
  typescript: 'siTypescript',
  ts: 'siTypescript',
  sql: 'siPostgresql',
  postgresql: 'siPostgresql',
  mysql: 'siMysql',
  html: 'siHtml5',
  html5: 'siHtml5',
  css: 'siCss',
  css3: 'siCss',
  react: 'siReact',
  'react.js': 'siReact',
  reactjs: 'siReact',
  'tailwind css': 'siTailwindcss',
  tailwind: 'siTailwindcss',
  tailwindcss: 'siTailwindcss',
  'node.js': 'siNodedotjs',
  nodejs: 'siNodedotjs',
  nodedotjs: 'siNodedotjs',
  express: 'siExpress',
  'express.js': 'siExpress',
  expressjs: 'siExpress',
  fastapi: 'siFastapi',
  mongodb: 'siMongodb',
  git: 'siGit',
  github: 'siGithub',
  vite: 'siVite',
  'davinci resolve': 'siDavinciresolve',
  davinciresolve: 'siDavinciresolve',
  devdotto: 'siDevdotto',
  'dev.to': 'siDevdotto',
  dev: 'siDevdotto',
  gmail: 'siGmail',
  instagram: 'siInstagram',
  numpy: 'siNumpy',
  pandas: 'siPandas',
  pytorch: 'siPytorch',
  n8n: 'siN8n'
};

function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function unesc(value) {
  return value
    .replace(/&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&gt;/g, '>')
    .replace(/&lt;/g, '<')
    .replace(/&amp;/g, '&');
}

function resolveSimpleIcon(label) {
  const key = String(label ?? '').trim().toLowerCase();
  const alias = ICON_ALIASES[key];
  if (alias && simpleIcons[alias]) return simpleIcons[alias];

  const normalized = key
    .replace(/\+/g, 'plus')
    .replace(/\./g, 'dot')
    .replace(/[^a-z0-9]/g, '');
  const candidate = `si${normalized.charAt(0).toUpperCase()}${normalized.slice(1)}`;
  if (simpleIcons[candidate]) return simpleIcons[candidate];
  return null;
}

function renderIcon(nameOrSlug, x, y, size, color) {
  const si = resolveSimpleIcon(nameOrSlug);
  const scale = (size / 24).toFixed(4);
  if (si) {
    return `<g transform="translate(${x}, ${y}) scale(${scale})"><path d="${si.path}" fill="${color}"/></g>`;
  }

  const key = String(nameOrSlug ?? '').trim().toLowerCase();
  const strokeAttrs = `fill="none" stroke="${color}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"`;
  let inner = '';

  if (key.includes('vs code') || key.includes('vscode') || key.includes('visual studio')) {
    inner = `<rect x="2.5" y="3.5" width="19" height="17" rx="3" ${strokeAttrs}/><path d="M9.2 9.2L6.2 12L9.2 14.8M14.8 9.2L17.8 12L14.8 14.8M13.2 8.6L10.8 15.4" ${strokeAttrs}/>`;
  } else if (key.includes('linkedin')) {
    inner = `<rect x="3" y="3" width="18" height="18" rx="4" ${strokeAttrs}/><path d="M8 11.2V16.5M8 7.6V7.7M11.8 16.5V11.2M11.8 13.2C11.8 11.8 12.8 11 14.1 11C15.4 11 16.3 11.8 16.3 13.2V16.5" ${strokeAttrs}/>`;
  } else if (key.includes('portfolio') || key.includes('web') || key.includes('site')) {
    inner = `<circle cx="12" cy="12" r="9" ${strokeAttrs}/><path d="M3.4 12H20.6M12 3C14.6 5.5 16 8.6 16 12C16 15.4 14.6 18.5 12 21C9.4 18.5 8 15.4 8 12C8 8.6 9.4 5.5 12 3Z" ${strokeAttrs}/>`;
  } else if (key.includes('mail') || key.includes('email')) {
    inner = `<rect x="3" y="5" width="18" height="14" rx="2.5" ${strokeAttrs}/><path d="M4 6.5L12 12.5L20 6.5" ${strokeAttrs}/>`;
  } else {
    inner = `<rect x="3.5" y="3.5" width="7" height="7" rx="1.6" ${strokeAttrs}/><rect x="13.5" y="3.5" width="7" height="7" rx="1.6" ${strokeAttrs}/><rect x="3.5" y="13.5" width="7" height="7" rx="1.6" ${strokeAttrs}/><rect x="13.5" y="13.5" width="7" height="7" rx="1.6" ${strokeAttrs}/>`;
  }

  return `<g transform="translate(${x}, ${y}) scale(${scale})">${inner}</g>`;
}

function seededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function wrapText(text, maxChars, maxLines = 2) {
  const words = String(text ?? '').trim().split(/\s+/);
  const lines = [];
  let cur = '';
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (next.length <= maxChars || !cur) {
      cur = next;
    } else {
      lines.push(cur);
      cur = w;
      if (lines.length === maxLines - 1) break;
    }
  }
  const consumedWords = lines.join(' ').split(/\s+/).filter(Boolean).length;
  const remaining = words.slice(consumedWords).join(' ');
  if (remaining) {
    lines.push(remaining.length > maxChars ? `${remaining.slice(0, maxChars - 1)}…` : remaining);
  } else if (cur && lines.length < maxLines) {
    lines.push(cur);
  }
  return lines.slice(0, maxLines);
}

function truncate(str, max) {
  const s = String(str ?? '');
  return s.length <= max ? s : `${s.slice(0, max - 1)}…`;
}

function buildSampleGithubData(username) {
  const rand = seededRand(20261215);
  const weeks = [];
  // End on Dec 15, 2026 (53 weeks)
  const endDate = new Date(Date.UTC(2026, 11, 15));
  const startDay = new Date(endDate);
  startDay.setUTCDate(endDate.getUTCDate() - (52 * 7 + endDate.getUTCDay()));

  let totalContributions = 0;
  let dayCursor = new Date(startDay);
  let dayIdx = 0;

  while (dayCursor <= endDate) {
    const weekDays = [];
    for (let wd = 0; wd < 7 && dayCursor <= endDate; wd++) {
      // Deterministic realistic streak window + regular activity
      let count = 0;
      if (dayIdx >= 285 && dayIdx <= 308) {
        count = 2 + Math.floor(rand() * 7); // 24-day longest streak
      } else if (dayIdx >= 358) {
        count = 1 + Math.floor(rand() * 6); // active current streak
      } else if (rand() > 0.44) {
        count = 1 + Math.floor(rand() * 5);
      }
      totalContributions += count;
      weekDays.push({
        date: dayCursor.toISOString().slice(0, 10),
        contributionCount: count,
        weekday: dayCursor.getUTCDay()
      });
      dayCursor.setUTCDate(dayCursor.getUTCDate() + 1);
      dayIdx++;
    }
    weeks.push({ contributionDays: weekDays });
  }

  return {
    isSample: true,
    username,
    stats: {
      commits: 348,
      prs: 19,
      issues: 14,
      stars: 27,
      repos: 12,
      followers: 13
    },
    languages: [
      { name: 'Python', size: 38 },
      { name: 'TypeScript', size: 24 },
      { name: 'HTML', size: 18 },
      { name: 'CSS', size: 12 },
      { name: 'C++', size: 8 }
    ],
    calendar: {
      totalContributions,
      weeks
    }
  };
}

async function extractFaceGrid(photoPath, crop) {
  const img = sharp(photoPath);
  const meta = await img.metadata();
  const w = meta.width ?? 400;
  const h = meta.height ?? 400;

  const extractBox = crop
    ? {
        left: Math.max(0, Math.min(w - 1, crop.left ?? 0)),
        top: Math.max(0, Math.min(h - 1, crop.top ?? 0)),
        width: Math.min(w - Math.max(0, crop.left ?? 0), crop.width ?? w),
        height: Math.min(h - Math.max(0, crop.top ?? 0), crop.height ?? h)
      }
    : {
        left: Math.max(0, Math.floor((w - Math.min(w, h)) / 2)),
        top: 0,
        width: Math.min(w, h),
        height: Math.min(w, h)
      };

  const { data } = await sharp(photoPath)
    .extract(extractBox)
    .resize(40, 40, { fit: 'cover', kernel: 'mitchell' })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  // Sample corner pixels in case an opaque photo with plain background is supplied later
  const cornerAlpha = (data[3] + data[(39 * 4)] + data[(39 * 40 * 4) + 3]) / 3;
  const bgR = data[0];
  const bgG = data[1];
  const bgB = data[2];

  const cells = [];
  const lums = [];

  for (let r = 0; r < 40; r++) {
    for (let c = 0; c < 40; c++) {
      const i = (r * 40 + c) * 4;
      const red = data[i];
      const green = data[i + 1];
      const blue = data[i + 2];
      const alpha = data[i + 3];

      let isEmpty = false;
      if (cornerAlpha < 120) {
        isEmpty = alpha < 105;
      } else {
        const dist = Math.hypot(red - bgR, green - bgG, blue - bgB);
        isEmpty = dist < 18;
      }

      const lum = (0.299 * red + 0.587 * green + 0.114 * blue) / 255;
      if (!isEmpty) lums.push(lum);
      cells.push({ r, c, isEmpty, lum });
    }
  }

  const sorted = [...lums].sort((a, b) => a - b);
  const lo = sorted[Math.floor(sorted.length * 0.04)] ?? 0;
  const hi = sorted[Math.floor(sorted.length * 0.96)] ?? 1;
  const span = Math.max(0.05, hi - lo);

  return cells.map((cell) => {
    if (cell.isEmpty) return { ...cell, bucket: -1 };
    const norm = Math.max(0, Math.min(1, (cell.lum - lo) / span));
    // bucket 0 = brightest (skin/eye whites), bucket 6 = darkest (hair/glasses/pupils)
    const darkToBright = Math.min(6, Math.floor(norm * 7));
    return { ...cell, norm, darkToBright };
  });
}

async function createFontSubsetter() {
  const [regBuf, boldBuf] = await Promise.all([
    readFile(FONT_REG_PATH),
    readFile(FONT_BOLD_PATH)
  ]);
  const cache = new Map();

  async function subsetBase64(weight, chars) {
    const key = `${weight}:${chars}`;
    if (cache.has(key)) return cache.get(key);
    const src = weight === 700 ? boldBuf : regBuf;
    const out = await subsetFont(src, chars || ' ', { targetFormat: 'woff2' });
    const b64 = Buffer.from(out).toString('base64');
    cache.set(key, b64);
    return b64;
  }

  return async function buildSvg({ width, height, title, css, defs = '', body, palette }) {
    const textMatches = [...body.matchAll(/<(?:text|tspan)\b[^>]*>([^<]+)<\/(?:text|tspan)>/g)];
    const charSet = new Set([' ']);
    for (const m of textMatches) {
      for (const ch of unesc(m[1])) {
        charSet.add(ch);
      }
    }
    const chars = [...charSet].sort().join('');
    const [reg64, bold64] = await Promise.all([
      subsetBase64(400, chars),
      subsetBase64(700, chars)
    ]);

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="${esc(title)}">
  <title>${esc(title)}</title>
  <defs>
    <style>
      @font-face {
        font-family: 'JBMono';
        font-weight: 400;
        font-style: normal;
        src: url('data:font/woff2;base64,${reg64}') format('woff2');
      }
      @font-face {
        font-family: 'JBMono';
        font-weight: 700;
        font-style: normal;
        src: url('data:font/woff2;base64,${bold64}') format('woff2');
      }
      text {
        font-family: 'JBMono', 'JetBrains Mono', Consolas, monospace;
      }
      ${css}
      @media (prefers-reduced-motion: reduce) {
        *, *::before, *::after {
          animation: none !important;
          transition: none !important;
        }
      }
    </style>
    ${defs}
  </defs>
  <rect x="1" y="1" width="${width - 2}" height="${height - 2}" rx="14" fill="${palette.card}" stroke="${palette.border}" stroke-width="2"/>
  ${body}
</svg>
`;
  };
}

function renderCardHeader({ x = 36, y = 38, kicker, rightText = '', isSample = false, width = 1280, palette }) {
  const s = palette.squares;
  let out = `
  <g>
    <rect x="${x}" y="${y - 12}" width="6" height="6" rx="1.4" fill="${s[3]}"/>
    <rect x="${x + 8}" y="${y - 12}" width="6" height="6" rx="1.4" fill="${s[2]}"/>
    <rect x="${x}" y="${y - 4}" width="6" height="6" rx="1.4" fill="${s[1]}"/>
    <rect x="${x + 8}" y="${y - 4}" width="6" height="6" rx="1.4" fill="${s[4]}"/>
    <text x="${x + 22}" y="${y}" font-size="13" font-weight="700" letter-spacing="1.2" fill="${palette.secondaryText}">${esc(kicker)}</text>
  </g>`;

  if (isSample) {
    const bx = width - x - 118;
    const by = y - 15;
    out += `
  <g>
    <rect x="${bx}" y="${by}" width="118" height="22" rx="5" fill="${s[0]}" stroke="${palette.border}" stroke-width="1"/>
    <rect x="${bx + 9}" y="${by + 7}" width="8" height="8" rx="1.8" fill="${s[3]}"/>
    <text x="${bx + 23}" y="${by + 15}" font-size="11" font-weight="700" fill="${palette.secondaryText}">Sample data</text>
  </g>`;
  } else if (rightText) {
    out += `<text x="${width - x}" y="${y}" text-anchor="end" font-size="12" font-weight="400" fill="${palette.secondaryText}">${esc(rightText)}</text>`;
  }
  return out;
}

function renderHeaderCard({ config, faceCells, mode, palette }) {
  const width = 1280;
  const height = 420;
  const s = palette.squares;
  const faceShades = palette.faceShades;

  // 1. Left: 40x40 face mosaic (7px square, 1.5px gap -> 338.5px)
  const fx0 = 40;
  const fy0 = 41;
  const cellSize = 7;
  const cellPitch = 8.5;

  // Group cells into 40 diagonal wave bands to keep SVG sleek & fast
  const bands = Array.from({ length: 40 }, () => []);
  for (const cell of faceCells) {
    const bandIdx = Math.min(39, (cell.r + cell.c) >> 1);
    let fill = s[0];
    if (!cell.isEmpty) {
      // Light mode: bright skin -> light tint (index 0), dark hair/glasses -> deep crimson (index 6)
      // Dark mode: flipped along empty->full so dark hair/glasses -> dark wine (index 0), bright skin -> bright coral (index 6)
      const shadeIdx = mode === 'light' ? 6 - cell.darkToBright : cell.darkToBright;
      fill = faceShades[shadeIdx];
    }
    const x = (fx0 + cell.c * cellPitch).toFixed(1);
    const y = (fy0 + cell.r * cellPitch).toFixed(1);
    bands[bandIdx].push(`<rect x="${x}" y="${y}" width="${cellSize}" height="${cellSize}" rx="1.6" fill="${fill}"/>`);
  }

  const faceSvg = bands
    .map((rects, idx) => `<g class="fb" style="--d:${(idx * 0.026).toFixed(3)}s">${rects.join('')}</g>`)
    .join('\n  ');

  // 2. Right: Name in 5x7 pixel font on a 51x11 contribution graph grid
  const rawName = String(config.shortName || 'USER').toUpperCase().slice(0, 8);
  const glyphs = [...rawName].map((ch) => PIXEL_FONT[ch] || PIXEL_FONT[' ']);
  const nameCols = glyphs.length * 6 - 1;
  const gridCols = 51;
  const gridRows = 11;
  const startCol = Math.max(1, Math.floor((gridCols - nameCols) / 2));
  const startRow = 2;

  const nameMask = new Set();
  glyphs.forEach((glyph, gi) => {
    const baseC = startCol + gi * 6;
    for (let gr = 0; gr < 7; gr++) {
      for (let gc = 0; gc < 5; gc++) {
        if (glyph[gr][gc] === '1') {
          nameMask.add(`${baseC + gc},${startRow + gr}`);
        }
      }
    }
  });

  const gx0 = 424;
  const gy0 = 54;
  const gs = 13;
  const gp = 16;
  const rand = seededRand(907108);
  const nameLit = mode === 'light' ? s[3] : s[4];

  const bgRects = [];
  const nameRects = [];
  const clipRects = [];

  for (let c = 0; c < gridCols; c++) {
    const delay = (c * 0.022).toFixed(3);
    const x = gx0 + c * gp;
    for (let r = 0; r < gridRows; r++) {
      const y = gy0 + r * gp;
      const roll = rand();
      const randLvl = roll < 0.45 ? 0 : roll < 0.72 ? 1 : roll < 0.9 ? 2 : 3;

      if (nameMask.has(`${c},${r}`)) {
        nameRects.push(
          `<rect class="nm n${randLvl}" style="--d:${delay}s" x="${x}" y="${y}" width="${gs}" height="${gs}" rx="2.8" fill="${nameLit}"/>`
        );
        clipRects.push(`<rect x="${x}" y="${y}" width="${gs}" height="${gs}" rx="2.8"/>`);
      } else {
        bgRects.push(
          `<rect class="bg b${randLvl}" style="--d:${delay}s" x="${x}" y="${y}" width="${gs}" height="${gs}" rx="2.8" fill="${s[0]}"/>`
        );
      }
    }
  }

  const sweepColor = mode === 'light' ? '#FFFFFF' : '#FFD4D6';
  const defs = `
    <clipPath id="name-clip">
      ${clipRects.join('')}
    </clipPath>
    <linearGradient id="sweep-grad" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="${sweepColor}" stop-opacity="0"/>
      <stop offset="50%" stop-color="${sweepColor}" stop-opacity="${mode === 'light' ? '0.65' : '0.78'}"/>
      <stop offset="100%" stop-color="${sweepColor}" stop-opacity="0"/>
    </linearGradient>`;

  const css = `
      .fb {
        animation: facePop 13s cubic-bezier(0.22, 1, 0.36, 1) var(--d, 0s) infinite both;
        transform-box: fill-box;
        transform-origin: center;
      }
      @keyframes facePop {
        0% { opacity: 0; transform: scale(0.55); }
        7%, 83% { opacity: 1; transform: scale(1); }
        90%, 100% { opacity: 0; transform: scale(0.7); }
      }
      .bg { animation-duration: 13s; animation-timing-function: ease; animation-delay: var(--d, 0s); animation-iteration-count: infinite; animation-fill-mode: both; }
      .b0 { animation-name: bg0; }
      .b1 { animation-name: bg1; }
      .b2 { animation-name: bg2; }
      .b3 { animation-name: bg3; }
      @keyframes bg0 {
        0% { opacity: 0; fill: ${s[0]}; }
        5%, 83% { opacity: 1; fill: ${s[0]}; }
        90%, 100% { opacity: 0; fill: ${s[0]}; }
      }
      @keyframes bg1 {
        0% { opacity: 0; fill: ${s[1]}; }
        5%, 14% { opacity: 1; fill: ${s[1]}; }
        24%, 83% { opacity: 1; fill: ${s[0]}; }
        90%, 100% { opacity: 0; fill: ${s[0]}; }
      }
      @keyframes bg2 {
        0% { opacity: 0; fill: ${s[2]}; }
        5%, 14% { opacity: 1; fill: ${s[2]}; }
        24%, 83% { opacity: 1; fill: ${s[0]}; }
        90%, 100% { opacity: 0; fill: ${s[0]}; }
      }
      @keyframes bg3 {
        0% { opacity: 0; fill: ${s[3]}; }
        5%, 14% { opacity: 1; fill: ${s[3]}; }
        24%, 83% { opacity: 1; fill: ${s[0]}; }
        90%, 100% { opacity: 0; fill: ${s[0]}; }
      }
      .nm { animation-duration: 13s; animation-timing-function: ease; animation-delay: var(--d, 0s); animation-iteration-count: infinite; animation-fill-mode: both; }
      .n0 { animation-name: nm0; }
      .n1 { animation-name: nm1; }
      .n2, .n3 { animation-name: nm2; }
      @keyframes nm0 {
        0% { opacity: 0; fill: ${s[0]}; }
        5%, 14% { opacity: 1; fill: ${s[0]}; }
        23%, 83% { opacity: 1; fill: ${nameLit}; }
        90%, 100% { opacity: 0; fill: ${nameLit}; }
      }
      @keyframes nm1 {
        0% { opacity: 0; fill: ${s[1]}; }
        5%, 14% { opacity: 1; fill: ${s[1]}; }
        23%, 83% { opacity: 1; fill: ${nameLit}; }
        90%, 100% { opacity: 0; fill: ${nameLit}; }
      }
      @keyframes nm2 {
        0% { opacity: 0; fill: ${s[2]}; }
        5%, 14% { opacity: 1; fill: ${s[2]}; }
        23%, 83% { opacity: 1; fill: ${nameLit}; }
        90%, 100% { opacity: 0; fill: ${nameLit}; }
      }
      .sweep {
        opacity: 0;
        animation: lightSweep 13s ease-in-out infinite;
      }
      @keyframes lightSweep {
        0%, 25% { opacity: 0; transform: translateX(-220px); }
        29% { opacity: 1; }
        42% { opacity: 1; transform: translateX(880px); }
        45%, 100% { opacity: 0; transform: translateX(880px); }
      }
      .meta {
        animation: metaFade 13s ease var(--d, 0.5s) infinite both;
      }
      @keyframes metaFade {
        0%, 16% { opacity: 0; transform: translateY(6px); }
        25%, 83% { opacity: 1; transform: translateY(0); }
        90%, 100% { opacity: 0; transform: translateY(4px); }
      }`;

  const legendSquares = s
    .map((col, idx) => `<rect x="${1126 + idx * 16}" y="352" width="12" height="12" rx="2.5" fill="${col}"/>`)
    .join('');

  const body = `
  <rect x="${fx0 - 10}" y="${fy0 - 10}" width="358.5" height="358.5" rx="10" fill="none" stroke="${palette.border}" stroke-width="1.2"/>
  ${faceSvg}

  <g>
    <rect x="424" y="29" width="8" height="8" rx="1.8" fill="${s[3]}"/>
    <text x="440" y="37" font-size="12" font-weight="700" letter-spacing="1.1" fill="${palette.secondaryText}">@${esc(config.username)} // PROFILE MATRIX</text>
    <text x="1236" y="37" text-anchor="end" font-size="12" fill="${palette.secondaryText}">51x11 GRID</text>
  </g>

  <g>${bgRects.join('')}</g>
  <g>${nameRects.join('')}</g>
  <g clip-path="url(#name-clip)">
    <rect class="sweep" x="${gx0}" y="${gy0}" width="170" height="${gridRows * gp}" fill="url(#sweep-grad)"/>
  </g>

  <line x1="424" y1="256" x2="1236" y2="256" stroke="${palette.border}" stroke-width="1.5"/>

  <g class="meta" style="--d:0.35s">
    <text x="424" y="298" font-size="19" font-weight="700" fill="${palette.text}">${esc(truncate(config.role, 64))}</text>
  </g>

  <g class="meta" style="--d:0.55s">
    <rect x="424" y="324" width="10" height="10" rx="2" fill="${s[3]}"/>
    <rect x="426.5" y="336" width="5" height="5" rx="1" fill="${s[2]}"/>
    <text x="444" y="335" font-size="15" font-weight="400" fill="${palette.secondaryText}">${esc(config.location)}</text>
  </g>

  <g class="meta" style="--d:0.70s">
    <rect x="424" y="352" width="12" height="12" rx="2.5" fill="${s[3]}"/>
    <text x="444" y="362" font-size="12" font-weight="700" fill="${palette.secondaryText}">OPEN TO INTERNSHIPS &amp; COLLABORATIONS</text>
    <text x="1118" y="362" text-anchor="end" font-size="11" fill="${palette.secondaryText}">Less</text>
    ${legendSquares}
    <text x="1212" y="362" font-size="11" fill="${palette.secondaryText}">More</text>
  </g>`;

  return {
    width,
    height,
    title: `${config.shortName} — ${config.role} (${config.location})`,
    defs,
    css,
    body,
    palette
  };
}

function renderAboutCard({ config, palette }) {
  const width = 1280;
  const commits = config.about ?? [];
  const rowGap = 48;
  const startY = 88;
  const height = startY + commits.length * rowGap + 24;
  const s = palette.squares;

  // Vertical branch line made of small 5x5 rounded squares drawing downward
  const branchX = 50;
  const topNodeY = startY - 4;
  const bottomNodeY = startY + (commits.length - 1) * rowGap - 4;
  const branchSquares = [];
  let bIdx = 0;
  for (let y = topNodeY; y <= bottomNodeY; y += 8) {
    const delay = (0.12 + bIdx * 0.042).toFixed(3);
    branchSquares.push(
      `<rect class="br" style="--d:${delay}s" x="${branchX - 2.5}" y="${y}" width="5" height="5" rx="1.2" fill="${s[2]}"/>`
    );
    bIdx++;
  }

  const commitRows = commits
    .map((item, idx) => {
      const y = startY + idx * rowGap;
      const hash = createHash('sha256')
        .update(`${item.message}|${item.date}`)
        .digest('hex')
        .slice(0, 7);
      const delay = (0.18 + idx * 0.26).toFixed(3);
      const isHead = idx === 0;
      const nodeFill = isHead ? s[4] : s[3];

      const headBadge = isHead
        ? `<rect x="166" y="${y - 16}" width="128" height="22" rx="5" fill="${s[0]}" stroke="${s[3]}" stroke-width="1.2"/>
           <text x="230" y="${y - 1}" text-anchor="middle" font-size="12" font-weight="700" fill="${s[3]}">(HEAD -&gt; main)</text>`
        : '';
      const msgX = isHead ? 308 : 170;
      const maxMsgChars = isHead ? 78 : 94;

      return `
  <g class="cm" style="--d:${delay}s">
    <rect x="${branchX - 7}" y="${y - 11}" width="14" height="14" rx="3" fill="${nodeFill}" stroke="${palette.card}" stroke-width="2"/>
    <text x="78" y="${y}" font-size="14" font-weight="700" fill="${s[3]}">${hash}</text>
    ${headBadge}
    <text x="${msgX}" y="${y}" font-size="14" font-weight="400" fill="${palette.text}">${esc(truncate(item.message, maxMsgChars))}</text>
    <rect x="${width - 156}" y="${y - 9}" width="7" height="7" rx="1.5" fill="${s[1]}"/>
    <text x="${width - 36}" y="${y}" text-anchor="end" font-size="13" font-weight="400" fill="${palette.secondaryText}">${esc(item.date)}</text>
  </g>`;
    })
    .join('');

  const css = `
      .br {
        animation: brPop 12s ease var(--d, 0s) infinite both;
        transform-box: fill-box;
        transform-origin: center;
      }
      @keyframes brPop {
        0% { opacity: 0; transform: scale(0.3); }
        6%, 84% { opacity: 1; transform: scale(1); }
        91%, 100% { opacity: 0; transform: scale(0.3); }
      }
      .cm {
        animation: cmIn 12s cubic-bezier(0.22, 1, 0.36, 1) var(--d, 0s) infinite both;
      }
      @keyframes cmIn {
        0% { opacity: 0; transform: translateX(-10px); }
        8%, 84% { opacity: 1; transform: translateX(0); }
        91%, 100% { opacity: 0; transform: translateX(6px); }
      }`;

  const body = `
  ${renderCardHeader({ kicker: 'ABOUT // git log --graph --oneline', rightText: 'branch: main', width, palette })}
  ${branchSquares.join('\n  ')}
  ${commitRows}`;

  return {
    width,
    height,
    title: `About ${config.shortName} — git log history`,
    css,
    body,
    palette
  };
}

function renderStackCard({ config, mode, palette }) {
  const width = 1280;
  const tools = config.stack ?? [];
  const cols = 8;
  const rows = Math.max(1, Math.ceil(tools.length / cols));
  const padX = 36;
  const gap = 16;
  const tileSize = 137; // (1280 - 72 - 7*16) / 8 = 137 exact square
  const topY = 64;
  const height = topY + rows * tileSize + (rows - 1) * gap + 32;
  const s = palette.squares;
  const iconColor = mode === 'light' ? s[3] : s[4];

  const tiles = tools
    .map((toolName, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const x = padX + col * (tileSize + gap);
      const y = topY + row * (tileSize + gap);
      const delay = (idx * 0.075).toFixed(3);

      return `
  <g class="tl" style="--d:${delay}s">
    <rect x="${x}" y="${y}" width="${tileSize}" height="${tileSize}" rx="10" fill="${s[0]}" stroke="${palette.border}" stroke-width="1.5"/>
    <rect x="${x + 10}" y="${y + 10}" width="7" height="7" rx="1.6" fill="${s[(idx % 3) + 1]}"/>
    <rect x="${x + tileSize - 17}" y="${y + 10}" width="7" height="7" rx="1.6" fill="${s[0]}" stroke="${palette.border}" stroke-width="1"/>
    ${renderIcon(toolName, x + (tileSize - 40) / 2, y + 28, 40, iconColor)}
    <text x="${x + tileSize / 2}" y="${y + 108}" text-anchor="middle" font-size="13" font-weight="700" fill="${palette.text}">${esc(truncate(toolName, 14))}</text>
  </g>`;
    })
    .join('');

  const css = `
      .tl {
        animation: tileFlip 13s cubic-bezier(0.22, 1, 0.36, 1) var(--d, 0s) infinite both;
        transform-box: fill-box;
        transform-origin: center;
      }
      @keyframes tileFlip {
        0% { opacity: 0; transform: scaleX(0.05) scaleY(0.92); }
        7% { opacity: 1; transform: scaleX(1.03) scaleY(1); }
        10%, 83% { opacity: 1; transform: scaleX(1) scaleY(1); }
        90%, 100% { opacity: 0; transform: scaleX(0.05) scaleY(0.92); }
      }`;

  const body = `
  ${renderCardHeader({ kicker: `TECH STACK // ${tools.length} TOOLS`, rightText: '8x2 SQUARE GRID', width, palette })}
  ${tiles}`;

  return {
    width,
    height,
    title: `${config.shortName}'s tech stack: ${tools.join(', ')}`,
    css,
    body,
    palette
  };
}

function renderStatsCard({ githubData, palette }) {
  const width = 630;
  const height = 340;
  const s = palette.squares;
  const st = githubData.stats;

  const items = [
    { label: 'COMMITS', value: st.commits ?? 0 },
    { label: 'PRS', value: st.prs ?? 0 },
    { label: 'ISSUES', value: st.issues ?? 0 },
    { label: 'STARS', value: st.stars ?? 0 },
    { label: 'REPOS', value: st.repos ?? 0 }
  ];

  const maxVal = Math.max(...items.map((i) => i.value), 10);
  const maxTiers = 9;
  const baseBottomY = 278;
  const sq = 15;
  const sqGap = 3;
  const tierPitch = sq + sqGap; // 18px

  const towers = items
    .map((item, colIdx) => {
      const cx = 78 + colIdx * 118;
      const towerLeft = cx - (3 * sq + 2 * sqGap) / 2;
      const tiers =
        item.value <= 0
          ? 0
          : Math.max(1, Math.min(maxTiers, Math.round(1 + (maxTiers - 1) * (Math.log10(item.value) / Math.log10(Math.max(maxVal, 2))))));

      const slots = [];
      for (let t = 0; t < maxTiers; t++) {
        const y = baseBottomY - (t + 1) * tierPitch;
        for (let b = 0; b < 3; b++) {
          const x = towerLeft + b * (sq + sqGap);
          slots.push(`<rect x="${x}" y="${y}" width="${sq}" height="${sq}" rx="2.8" fill="${s[0]}" opacity="0.55"/>`);
        }
      }

      const activeBlocks = [];
      for (let t = 0; t < tiers; t++) {
        const y = baseBottomY - (t + 1) * tierPitch;
        const ratio = tiers <= 1 ? 1 : t / (tiers - 1);
        const shade = ratio < 0.34 ? s[2] : ratio < 0.72 ? s[3] : s[4];
        const delay = (colIdx * 0.14 + t * 0.065).toFixed(3);
        const rowRects = [0, 1, 2]
          .map((b) => `<rect x="${towerLeft + b * (sq + sqGap)}" y="${y}" width="${sq}" height="${sq}" rx="2.8" fill="${shade}"/>`)
          .join('');
        activeBlocks.push(`<g class="bk" style="--d:${delay}s">${rowRects}</g>`);
      }

      const numY = baseBottomY - tiers * tierPitch - 12;
      const numDelay = (colIdx * 0.14 + tiers * 0.065 + 0.08).toFixed(3);

      return `
  <g>
    ${slots.join('')}
    ${activeBlocks.join('')}
    <text class="vl" style="--d:${numDelay}s" x="${cx}" y="${numY}" text-anchor="middle" font-size="15" font-weight="700" fill="${palette.text}">${item.value.toLocaleString('en-US')}</text>
    <text x="${cx}" y="306" text-anchor="middle" font-size="11" font-weight="700" letter-spacing="0.8" fill="${palette.secondaryText}">${item.label}</text>
  </g>`;
    })
    .join('');

  const css = `
      .bk {
        animation: blockDrop 12.5s cubic-bezier(0.22, 1, 0.36, 1) var(--d, 0s) infinite both;
      }
      @keyframes blockDrop {
        0% { opacity: 0; transform: translateY(-26px); }
        7%, 83% { opacity: 1; transform: translateY(0); }
        90%, 100% { opacity: 0; transform: translateY(10px); }
      }
      .vl {
        animation: valPop 12.5s ease var(--d, 0s) infinite both;
      }
      @keyframes valPop {
        0% { opacity: 0; transform: translateY(-8px); }
        7%, 83% { opacity: 1; transform: translateY(0); }
        90%, 100% { opacity: 0; }
      }`;

  const body = `
  ${renderCardHeader({ x: 28, kicker: 'GITHUB STATS // LOG SCALE', isSample: Boolean(githubData.isSample), width, palette })}
  <line x1="28" y1="${baseBottomY + 4}" x2="${width - 28}" y2="${baseBottomY + 4}" stroke="${palette.border}" stroke-width="1.5"/>
  ${towers}`;

  return {
    width,
    height,
    title: `GitHub stats: ${items.map((i) => `${i.value} ${i.label.toLowerCase()}`).join(', ')}`,
    css,
    body,
    palette
  };
}

function renderLanguagesCard({ githubData, mode, palette }) {
  const width = 630;
  const height = 340;
  const s = palette.squares;

  const rawLangs = (githubData.languages?.length ? githubData.languages : [{ name: 'JavaScript', size: 100 }]).slice(0, 5);
  const totalSize = rawLangs.reduce((acc, l) => acc + (l.size || 0), 0) || 1;

  // Largest-remainder rounding so 100 squares always sum to exact 100%
  const quotas = rawLangs.map((l) => {
    const exact = ((l.size || 0) / totalSize) * 100;
    return { name: l.name, exact, count: Math.floor(exact), rem: exact - Math.floor(exact) };
  });
  let assigned = quotas.reduce((a, q) => a + q.count, 0);
  const byRem = [...quotas].sort((a, b) => b.rem - a.rem);
  for (let i = 0; assigned < 100 && i < byRem.length; i++, assigned++) {
    byRem[i].count++;
  }

  const shades =
    mode === 'light'
      ? [s[4], s[3], '#EA534E', s[2], s[1]]
      : [s[4], s[3], '#B8131A', '#821015', s[1]];

  const cellShades = [];
  quotas.forEach((q, idx) => {
    for (let k = 0; k < q.count; k++) {
      cellShades.push(shades[idx % shades.length]);
    }
  });
  while (cellShades.length < 100) cellShades.push(s[0]);

  const gx0 = 28;
  const gy0 = 76;
  const sq = 19;
  const gap = 4;
  const pitch = sq + gap; // 23 -> 226px

  const gridCells = [];
  for (let idx = 0; idx < 100; idx++) {
    const r = Math.floor(idx / 10);
    const c = idx % 10;
    const x = gx0 + c * pitch;
    const y = gy0 + r * pitch;
    const delay = (idx * 0.012).toFixed(3);
    gridCells.push(
      `<rect class="lq" style="--d:${delay}s" x="${x}" y="${y}" width="${sq}" height="${sq}" rx="3.5" fill="${cellShades[idx]}"/>`
    );
  }

  const legendRows = quotas
    .filter((q) => q.count > 0)
    .map((q, idx) => {
      const ly = 96 + idx * 42;
      const delay = (0.3 + idx * 0.14).toFixed(3);
      return `
  <g class="lg" style="--d:${delay}s">
    <rect x="284" y="${ly - 13}" width="16" height="16" rx="3.2" fill="${shades[idx % shades.length]}"/>
    <text x="310" y="${ly}" font-size="14" font-weight="700" fill="${palette.text}">${esc(truncate(q.name, 16))}</text>
    <text x="598" y="${ly}" text-anchor="end" font-size="14" font-weight="700" fill="${palette.secondaryText}">${q.count}%</text>
    <rect x="310" y="${ly + 8}" width="288" height="5" rx="2" fill="${s[0]}"/>
    <rect x="310" y="${ly + 8}" width="${Math.max(6, Math.round(2.88 * q.count))}" height="5" rx="2" fill="${shades[idx % shades.length]}"/>
  </g>`;
    })
    .join('');

  const css = `
      .lq {
        animation: langSq 12.5s cubic-bezier(0.22, 1, 0.36, 1) var(--d, 0s) infinite both;
        transform-box: fill-box;
        transform-origin: center;
      }
      @keyframes langSq {
        0% { opacity: 0; transform: scale(0.3); }
        6%, 83% { opacity: 1; transform: scale(1); }
        90%, 100% { opacity: 0; transform: scale(0.4); }
      }
      .lg {
        animation: legIn 12.5s ease var(--d, 0s) infinite both;
      }
      @keyframes legIn {
        0% { opacity: 0; transform: translateX(8px); }
        8%, 83% { opacity: 1; transform: translateX(0); }
        90%, 100% { opacity: 0; }
      }`;

  const body = `
  ${renderCardHeader({ x: 28, kicker: 'LANGUAGES // 1 SQUARE = 1%', isSample: Boolean(githubData.isSample), width, palette })}
  ${gridCells.join('\n  ')}
  ${legendRows}`;

  return {
    width,
    height,
    title: `Top languages: ${quotas.map((q) => `${q.name} ${q.count}%`).join(', ')}`,
    css,
    body,
    palette
  };
}

function computeStreaks(weeks) {
  const days = [];
  weeks.forEach((w, wi) => {
    (w.contributionDays ?? []).forEach((d) => {
      days.push({ ...d, weekIdx: wi });
    });
  });

  let bestLen = 0;
  let bestStart = 0;
  let bestEnd = -1;
  let curLen = 0;
  let curStart = 0;

  for (let i = 0; i < days.length; i++) {
    if ((days[i].contributionCount ?? 0) > 0) {
      if (curLen === 0) curStart = i;
      curLen++;
      if (curLen >= bestLen) {
        bestLen = curLen;
        bestStart = curStart;
        bestEnd = i;
      }
    } else {
      curLen = 0;
    }
  }

  // Current streak ending today (or yesterday if today has 0 so far)
  let endIdx = days.length - 1;
  if (endIdx >= 0 && (days[endIdx].contributionCount ?? 0) === 0) {
    endIdx--;
  }
  let activeLen = 0;
  let activeStart = endIdx;
  while (endIdx >= 0 && (days[endIdx].contributionCount ?? 0) > 0) {
    activeStart = endIdx;
    activeLen++;
    endIdx--;
  }

  const longestIndices = new Set();
  for (let i = bestStart; i <= bestEnd && bestLen > 0; i++) {
    longestIndices.add(i);
  }

  const fmt = (idx) => {
    if (idx < 0 || idx >= days.length) return '—';
    const [yr, mo, da] = days[idx].date.split('-').map(Number);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${months[(mo || 1) - 1]} ${da}, ${yr}`;
  };

  const fmtShort = (idx) => {
    if (idx < 0 || idx >= days.length) return '—';
    const [, mo, da] = days[idx].date.split('-').map(Number);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${months[(mo || 1) - 1]} ${da}`;
  };

  return {
    days,
    longestIndices,
    bestStart,
    bestLen,
    longestRange: bestLen > 0 ? `${fmtShort(bestStart)} – ${fmt(bestEnd)}` : 'No streak yet',
    currentLen: activeLen,
    currentRange: activeLen > 0 ? `${fmtShort(activeStart)} – ${fmt(activeStart + activeLen - 1)}` : 'No active streak',
    yearRange: days.length ? `${fmt(0)} – ${fmt(days.length - 1)}` : ''
  };
}

function renderStreakCard({ githubData, palette }) {
  const width = 1280;
  const height = 264;
  const s = palette.squares;
  const weeks = (githubData.calendar?.weeks ?? []).slice(-53);
  const info = computeStreaks(weeks);
  const total = githubData.calendar?.totalContributions ?? info.days.reduce((a, d) => a + (d.contributionCount || 0), 0);

  const gx0 = 36;
  const gy0 = 92;
  const sq = 12;
  const gap = 3;
  const pitch = sq + gap; // 15 -> 53 * 15 - 3 = 792px

  const maxDay = Math.max(...info.days.map((d) => d.contributionCount || 0), 4);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthLabels = [];
  let lastMonth = -1;

  weeks.forEach((w, wi) => {
    const first = w.contributionDays?.[0];
    if (!first) return;
    const m = Number(first.date.split('-')[1]) - 1;
    if (m !== lastMonth && wi < 51) {
      if (monthLabels.length === 0 || wi - monthLabels[monthLabels.length - 1].wi >= 3) {
        monthLabels.push({ wi, label: months[m] });
      }
      lastMonth = m;
    }
  });

  const monthSvg = monthLabels
    .map((m) => `<text x="${gx0 + m.wi * pitch}" y="${gy0 - 10}" font-size="11" fill="${palette.secondaryText}">${m.label}</text>`)
    .join('');

  const dayRects = [];
  const streakStep = info.bestLen > 0 ? Math.min(0.055, 1.35 / info.bestLen) : 0.04;

  info.days.forEach((d, globalIdx) => {
    const x = gx0 + d.weekIdx * pitch;
    const y = gy0 + (d.weekday ?? 0) * pitch;
    const c = d.contributionCount || 0;
    const lvl = c === 0 ? 0 : c <= maxDay * 0.28 ? 1 : c <= maxDay * 0.6 ? 2 : 3;
    const wDelay = (d.weekIdx * 0.015).toFixed(3);

    if (info.longestIndices.has(globalIdx)) {
      const k = globalIdx - info.bestStart;
      const sDelay = (0.95 + k * streakStep).toFixed(3);
      dayRects.push(
        `<rect class="sd" style="--wd:${wDelay}s;--sd:${sDelay}s" x="${x}" y="${y}" width="${sq}" height="${sq}" rx="2.4" fill="${s[4]}"/>`
      );
    } else {
      dayRects.push(
        `<rect class="yd" style="--d:${wDelay}s" x="${x}" y="${y}" width="${sq}" height="${sq}" rx="2.4" fill="${s[lvl]}" opacity="${lvl === 0 ? '1' : '0.78'}"/>`
      );
    }
  });

  const statBoxes = [
    {
      x: 856,
      y: 72,
      w: 388,
      h: 54,
      label: 'TOTAL CONTRIBUTIONS',
      val: total.toLocaleString('en-US'),
      sub: info.yearRange,
      accent: s[3]
    },
    {
      x: 856,
      y: 136,
      w: 188,
      h: 92,
      label: 'CURRENT STREAK',
      val: `${info.currentLen}d`,
      sub: info.currentRange,
      accent: s[2]
    },
    {
      x: 1056,
      y: 136,
      w: 188,
      h: 92,
      label: 'LONGEST STREAK',
      val: `${info.bestLen}d`,
      sub: info.longestRange,
      accent: s[4]
    }
  ];

  const statsSvg = statBoxes
    .map((b, idx) => {
      if (idx === 0) {
        return `
  <g class="sb" style="--d:0.35s">
    <rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" rx="8" fill="${s[0]}" stroke="${palette.border}" stroke-width="1.2"/>
    <rect x="${b.x + 12}" y="${b.y + 13}" width="8" height="8" rx="1.8" fill="${b.accent}"/>
    <text x="${b.x + 26}" y="${b.y + 21}" font-size="10.5" font-weight="700" fill="${palette.secondaryText}">${b.label}</text>
    <text x="${b.x + 12}" y="${b.y + 42}" font-size="11" fill="${palette.secondaryText}">${esc(b.sub)}</text>
    <text x="${b.x + b.w - 14}" y="${b.y + 35}" text-anchor="end" font-size="22" font-weight="700" fill="${palette.text}">${esc(b.val)}</text>
  </g>`;
      }
      return `
  <g class="sb" style="--d:${(0.55 + idx * 0.18).toFixed(2)}s">
    <rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" rx="8" fill="${s[0]}" stroke="${idx === 2 ? s[3] : palette.border}" stroke-width="1.3"/>
    <rect x="${b.x + 12}" y="${b.y + 13}" width="8" height="8" rx="1.8" fill="${b.accent}"/>
    <text x="${b.x + 25}" y="${b.y + 21}" font-size="10.5" font-weight="700" fill="${palette.secondaryText}">${b.label}</text>
    <text x="${b.x + 12}" y="${b.y + 56}" font-size="24" font-weight="700" fill="${idx === 2 ? s[3] : palette.text}">${esc(b.val)}</text>
    <text x="${b.x + 12}" y="${b.y + 77}" font-size="10.5" fill="${palette.secondaryText}">${esc(truncate(b.sub, 23))}</text>
  </g>`;
    })
    .join('');

  const css = `
      .yd {
        animation: yrPop 13.5s ease var(--d, 0s) infinite both;
      }
      @keyframes yrPop {
        0% { opacity: 0; }
        6%, 84% { opacity: 0.85; }
        91%, 100% { opacity: 0; }
      }
      .sd {
        animation: streakLit 13.5s cubic-bezier(0.22, 1, 0.36, 1) var(--sd, 1s) infinite both;
        transform-box: fill-box;
        transform-origin: center;
      }
      @keyframes streakLit {
        0% { opacity: 0.35; fill: ${s[1]}; transform: scale(0.85); }
        7% { opacity: 1; fill: ${s[4]}; transform: scale(1.22); }
        12%, 78% { opacity: 1; fill: ${s[4]}; transform: scale(1); }
        86%, 100% { opacity: 0; fill: ${s[1]}; transform: scale(0.75); }
      }
      .sb {
        animation: sbIn 13.5s ease var(--d, 0.4s) infinite both;
      }
      @keyframes sbIn {
        0% { opacity: 0; transform: translateY(6px); }
        8%, 83% { opacity: 1; transform: translateY(0); }
        90%, 100% { opacity: 0; }
      }`;

  const body = `
  ${renderCardHeader({ kicker: 'YEAR CONTRIBUTION GRAPH // LONGEST STREAK', isSample: Boolean(githubData.isSample), width, palette })}
  ${monthSvg}
  ${dayRects.join('')}
  <g>
    <rect x="36" y="212" width="10" height="10" rx="2" fill="${s[4]}"/>
    <text x="52" y="221" font-size="11.5" fill="${palette.secondaryText}">Highlighted squares trace longest daily streak (${info.bestLen} days)</text>
  </g>
  ${statsSvg}`;

  return {
    width,
    height,
    title: `Contribution streak: ${total} total contributions, ${info.bestLen} day longest streak`,
    css,
    body,
    palette
  };
}

function renderProjectsHeadingCard({ count, palette }) {
  const width = 1280;
  const height = 74;
  const s = palette.squares;

  const deco = Array.from({ length: 18 }, (_, i) => {
    const x = width - 36 - (18 - i) * 18;
    const shade = s[(i % 4) + 1];
    return `<rect class="hdq" style="--d:${(i * 0.045).toFixed(3)}s" x="${x}" y="29" width="13" height="13" rx="2.6" fill="${shade}"/>`;
  }).join('');

  const css = `
      .hdq {
        animation: hdPop 12s ease var(--d, 0s) infinite both;
        transform-box: fill-box;
        transform-origin: center;
      }
      @keyframes hdPop {
        0% { opacity: 0; transform: scale(0.3); }
        8%, 84% { opacity: 1; transform: scale(1); }
        91%, 100% { opacity: 0; transform: scale(0.3); }
      }`;

  const body = `
  <rect x="36" y="25" width="9" height="9" rx="2" fill="${s[3]}"/>
  <rect x="48" y="25" width="9" height="9" rx="2" fill="${s[2]}"/>
  <rect x="36" y="37" width="9" height="9" rx="2" fill="${s[1]}"/>
  <rect x="48" y="37" width="9" height="9" rx="2" fill="${s[4]}"/>
  <text x="70" y="42" font-size="15" font-weight="700" letter-spacing="1.4" fill="${palette.text}">FEATURED PROJECTS</text>
  <text x="272" y="42" font-size="13" fill="${palette.secondaryText}">// ${count} REPOSITORIES · CLICK ANY CARD TO OPEN</text>
  ${deco}`;

  return {
    width,
    height,
    title: 'Featured Projects',
    css,
    body,
    palette
  };
}

function renderProjectCard({ project, index, palette }) {
  const width = 630;
  const height = 216;
  const s = palette.squares;
  const lines = wrapText(project.description, 52, 2);

  // Decorative 4x2 square matrix in top-right + pixel arrow
  const miniSquares = [];
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 4; c++) {
      const idx = r * 4 + c;
      miniSquares.push(
        `<rect class="pq" style="--d:${(0.15 + idx * 0.05).toFixed(3)}s" x="${516 + c * 15}" y="${28 + r * 15}" width="11" height="11" rx="2.2" fill="${s[(idx + index) % 5]}"/>`
      );
    }
  }

  let tagX = 156;
  const tagsSvg = (project.tags ?? []).slice(0, 3).map((tag, ti) => {
    const label = String(tag);
    const w = Math.max(54, label.length * 8.6 + 22);
    const x = tagX;
    tagX += w + 10;
    return `
    <g class="pt" style="--d:${(0.38 + ti * 0.1).toFixed(2)}s">
      <rect x="${x.toFixed(1)}" y="164" width="${w.toFixed(1)}" height="26" rx="5" fill="${s[0]}" stroke="${palette.border}" stroke-width="1.2"/>
      <text x="${(x + w / 2).toFixed(1)}" y="181" text-anchor="middle" font-size="12" font-weight="700" fill="${palette.secondaryText}">${esc(label)}</text>
    </g>`;
  }).join('');

  const css = `
      .pq {
        animation: pqPop 12s ease var(--d, 0s) infinite both;
        transform-box: fill-box;
        transform-origin: center;
      }
      @keyframes pqPop {
        0% { opacity: 0; transform: scale(0.3); }
        8%, 84% { opacity: 1; transform: scale(1); }
        91%, 100% { opacity: 0; transform: scale(0.3); }
      }
      .pc {
        animation: pcIn 12s cubic-bezier(0.22, 1, 0.36, 1) var(--d, 0.1s) infinite both;
      }
      .pt {
        animation: pcIn 12s cubic-bezier(0.22, 1, 0.36, 1) var(--d, 0.35s) infinite both;
      }
      @keyframes pcIn {
        0% { opacity: 0; transform: translateY(7px); }
        8%, 84% { opacity: 1; transform: translateY(0); }
        91%, 100% { opacity: 0; transform: translateY(4px); }
      }`;

  const body = `
  <g class="pc" style="--d:0.08s">
    <rect x="28" y="28" width="12" height="12" rx="2.4" fill="${s[3]}"/>
    <rect x="43" y="28" width="12" height="12" rx="2.4" fill="${s[1]}"/>
    <rect x="28" y="43" width="12" height="12" rx="2.4" fill="${s[2]}"/>
    <rect x="43" y="43" width="12" height="12" rx="2.4" fill="${s[4]}"/>
    <text x="68" y="48" font-size="20" font-weight="700" fill="${palette.text}">${esc(truncate(project.name, 26))}</text>
  </g>

  ${miniSquares.join('\n  ')}
  <g class="pq" style="--d:0.45s">
    <rect x="582" y="28" width="22" height="22" rx="5" fill="${s[0]}" stroke="${palette.border}" stroke-width="1.2"/>
    <text x="593" y="44" text-anchor="middle" font-size="13" font-weight="700" fill="${s[3]}">↗</text>
  </g>

  <g class="pc" style="--d:0.22s">
    <text x="28" y="96" font-size="14" fill="${palette.secondaryText}">${esc(lines[0] ?? '')}</text>
    ${lines[1] ? `<text x="28" y="120" font-size="14" fill="${palette.secondaryText}">${esc(lines[1])}</text>` : ''}
  </g>

  <line x1="28" y1="148" x2="602" y2="148" stroke="${palette.border}" stroke-width="1.2"/>

  <g class="pc" style="--d:0.32s">
    <rect x="28" y="171" width="12" height="12" rx="2.8" fill="${s[3]}"/>
    <text x="48" y="181" font-size="13" font-weight="700" fill="${palette.text}">${esc(project.language)}</text>
  </g>
  ${tagsSvg}`;

  return {
    width,
    height,
    title: `${project.name} (${project.language}) — ${project.description}`,
    css,
    body,
    palette
  };
}

function renderLinkCard({ link, index, mode, palette }) {
  const width = 296;
  const height = 86;
  const s = palette.squares;
  const iconColor = mode === 'light' ? s[3] : s[4];
  const cleanSub = String(link.url ?? '')
    .replace(/^mailto:/i, '')
    .replace(/^https?:\/\/(www\.)?/i, '')
    .replace(/^linkedin\.com\//i, '')
    .replace(/\/$/, '');

  const css = `
      .lb {
        animation: lbIn 11.5s cubic-bezier(0.22, 1, 0.36, 1) ${(index * 0.12).toFixed(2)}s infinite both;
      }
      @keyframes lbIn {
        0% { opacity: 0; transform: translateY(5px); }
        8%, 85% { opacity: 1; transform: translateY(0); }
        92%, 100% { opacity: 0; }
      }
      .lq {
        animation: lqPop 11.5s ease ${(0.25 + index * 0.12).toFixed(2)}s infinite both;
        transform-box: fill-box;
        transform-origin: center;
      }
      @keyframes lqPop {
        0% { opacity: 0; transform: scale(0.2); }
        10%, 85% { opacity: 1; transform: scale(1); }
        92%, 100% { opacity: 0; transform: scale(0.2); }
      }`;

  const body = `
  <g class="lb">
    <rect x="16" y="17" width="52" height="52" rx="10" fill="${s[0]}" stroke="${palette.border}" stroke-width="1.3"/>
    ${renderIcon(link.icon || link.label, 29, 30, 26, iconColor)}
    <text x="82" y="40" font-size="15" font-weight="700" fill="${palette.text}">${esc(link.label)}</text>
    <text x="82" y="59" font-size="11" fill="${palette.secondaryText}">${esc(truncate(cleanSub, 25))}</text>
  </g>
  <g class="lq">
    <rect x="262" y="20" width="7" height="7" rx="1.5" fill="${s[3]}"/>
    <rect x="271" y="20" width="7" height="7" rx="1.5" fill="${s[2]}"/>
    <rect x="262" y="29" width="7" height="7" rx="1.5" fill="${s[1]}"/>
    <rect x="271" y="29" width="7" height="7" rx="1.5" fill="${s[4]}"/>
  </g>`;

  return {
    width,
    height,
    title: `${link.label}: ${cleanSub}`,
    css,
    body,
    palette
  };
}

function renderFooterCard({ config, palette }) {
  const width = 1280;
  const height = 142;
  const s = palette.squares;

  const count = 48;
  const bx0 = 36;
  const by0 = 60;
  const sq = 18;
  const gap = 7.25; // 48 * 25.25 - 7.25 = 1204.75px

  const emptyBar = [];
  const fillBar = [];
  for (let i = 0; i < count; i++) {
    const x = (bx0 + i * (sq + gap)).toFixed(2);
    const shade = i < 12 ? s[2] : i < 34 ? s[3] : s[4];
    const delay = (0.35 + i * 0.032).toFixed(3);
    emptyBar.push(`<rect x="${x}" y="${by0}" width="${sq}" height="${sq}" rx="3.2" fill="${s[0]}"/>`);
    fillBar.push(
      `<rect class="fq" style="--d:${delay}s" x="${x}" y="${by0}" width="${sq}" height="${sq}" rx="3.2" fill="${shade}"/>`
    );
  }

  const doneDelay = (0.35 + count * 0.032 + 0.12).toFixed(2); // ~2.01s

  const css = `
      .cmd {
        animation: cmdIn 12s ease 0.05s infinite both;
      }
      @keyframes cmdIn {
        0% { opacity: 0; transform: translateX(-6px); }
        6%, 85% { opacity: 1; transform: translateX(0); }
        92%, 100% { opacity: 0; }
      }
      .fq {
        animation: barFill 12s cubic-bezier(0.22, 1, 0.36, 1) var(--d, 0.35s) infinite both;
        transform-box: fill-box;
        transform-origin: center;
      }
      @keyframes barFill {
        0% { opacity: 0; transform: scale(0.25); }
        5%, 80% { opacity: 1; transform: scale(1); }
        88%, 100% { opacity: 0; transform: scale(0.25); }
      }
      .ok {
        animation: okIn 12s ease ${doneDelay}s infinite both;
      }
      @keyframes okIn {
        0% { opacity: 0; transform: translateY(5px); }
        6%, 72% { opacity: 1; transform: translateY(0); }
        80%, 100% { opacity: 0; }
      }`;

  const body = `
  <g class="cmd">
    <rect x="36" y="27" width="10" height="10" rx="2" fill="${s[3]}"/>
    <text x="54" y="37" font-size="14" font-weight="700" fill="${s[3]}">$</text>
    <text x="70" y="37" font-size="14" font-weight="700" fill="${palette.text}">git push origin main</text>
    <text x="${width - 36}" y="37" text-anchor="end" font-size="12" fill="${palette.secondaryText}">origin/${esc(config.username)}</text>
  </g>

  <g>${emptyBar.join('')}</g>
  <g>${fillBar.join('')}</g>

  <g class="ok">
    <rect x="36" y="102" width="11" height="11" rx="2.2" fill="${s[4]}"/>
    <text x="56" y="112" font-size="14" font-weight="700" fill="${palette.text}">Everything up-to-date</text>
    <text x="${width - 36}" y="112" text-anchor="end" font-size="12" fill="${palette.secondaryText}">48/48 objects · 100%</text>
  </g>`;

  return {
    width,
    height,
    title: 'git push origin main — Everything up-to-date',
    css,
    body,
    palette
  };
}

function pictureTag({ baseName, alt, widthPct, href = null }) {
  const pic = `<picture><source media="(prefers-color-scheme: dark)" srcset="profile/cards/${baseName}-dark.svg"><source media="(prefers-color-scheme: light)" srcset="profile/cards/${baseName}-light.svg"><img alt="${esc(alt)}" src="profile/cards/${baseName}-light.svg" width="${widthPct}"></picture>`;
  return href ? `<a href="${esc(href)}">${pic}</a>` : pic;
}

function generateReadme(config) {
  const lines = [];

  lines.push(`<p align="center">\n  ${pictureTag({ baseName: 'header', alt: `${config.shortName} — ${config.role} (${config.location})`, widthPct: '100%' })}\n</p>`);
  lines.push(`<p align="center">\n  ${pictureTag({ baseName: 'about', alt: `About ${config.shortName} as git log commits`, widthPct: '100%' })}\n</p>`);
  lines.push(`<p align="center">\n  ${pictureTag({ baseName: 'stack', alt: `${config.shortName}'s tech stack: ${config.stack.join(', ')}`, widthPct: '100%' })}\n</p>`);

  lines.push(
    `<p align="center">\n  ${pictureTag({ baseName: 'stats', alt: `${config.shortName}'s GitHub stats`, widthPct: '49%' })}\n  ${pictureTag({ baseName: 'languages', alt: `${config.shortName}'s top programming languages`, widthPct: '49%' })}\n</p>`
  );

  lines.push(`<p align="center">\n  ${pictureTag({ baseName: 'streak', alt: `${config.shortName}'s GitHub contribution graph and streak`, widthPct: '100%' })}\n</p>`);

  lines.push(`<p align="center">\n  ${pictureTag({ baseName: 'projects-heading', alt: 'Featured projects heading', widthPct: '100%' })}\n</p>`);

  const projects = config.projects ?? [];
  for (let i = 0; i < projects.length; i += 2) {
    const pair = projects.slice(i, i + 2).map((p, offset) => {
      const idx = i + offset + 1;
      return `  ${pictureTag({
        baseName: `project-${idx}`,
        alt: `${p.name} (${p.language}) — ${p.description}`,
        widthPct: '49%',
        href: p.url
      })}`;
    });
    lines.push(`<p align="center">\n${pair.join('\n')}\n</p>`);
  }

  const linkButtons = (config.links ?? []).map((l, idx) =>
    `  ${pictureTag({
      baseName: `link-${idx + 1}`,
      alt: `${l.label} — ${l.url.replace(/^mailto:/i, '')}`,
      widthPct: '23%',
      href: l.url
    })}`
  );
  lines.push(`<p align="center">\n${linkButtons.join(' &nbsp;\n')}\n</p>`);

  lines.push(`<p align="center">\n  ${pictureTag({ baseName: 'footer', alt: 'git push origin main — Everything up-to-date', widthPct: '100%' })}\n</p>`);

  return `${lines.join('\n\n')}\n`;
}

async function main() {
  const config = JSON.parse(await readFile(CONFIG_PATH, 'utf8'));
  let githubData = null;

  if (existsSync(DATA_PATH)) {
    const parsed = JSON.parse(await readFile(DATA_PATH, 'utf8'));
    githubData = { ...parsed, isSample: false };
    console.log(`Loaded real GitHub data for @${parsed.username} from profile/data/github.json`);
  } else {
    githubData = buildSampleGithubData(config.username);
    console.log('No profile/data/github.json found — rendering metric cards with labeled sample data.');
  }

  const photoPath = resolve(ROOT_DIR, config.photo);
  const faceCells = await extractFaceGrid(photoPath, config.photoCrop);
  const buildSvg = await createFontSubsetter();

  await rm(CARDS_DIR, { recursive: true, force: true });
  await mkdir(CARDS_DIR, { recursive: true });

  const written = [];
  for (const mode of ['light', 'dark']) {
    const palette = config.colors[mode];
    const specs = [
      ['header', renderHeaderCard({ config, faceCells, mode, palette })],
      ['about', renderAboutCard({ config, palette })],
      ['stack', renderStackCard({ config, mode, palette })],
      ['stats', renderStatsCard({ githubData, palette })],
      ['languages', renderLanguagesCard({ githubData, mode, palette })],
      ['streak', renderStreakCard({ githubData, palette })],
      ['projects-heading', renderProjectsHeadingCard({ count: (config.projects ?? []).length, palette })],
      ...(config.projects ?? []).map((project, idx) => [
        `project-${idx + 1}`,
        renderProjectCard({ project, index: idx, palette })
      ]),
      ...(config.links ?? []).map((link, idx) => [
        `link-${idx + 1}`,
        renderLinkCard({ link, index: idx, mode, palette })
      ]),
      ['footer', renderFooterCard({ config, palette })]
    ];

    for (const [baseName, cardSpec] of specs) {
      const fileName = `${baseName}-${mode}.svg`;
      const svg = await buildSvg(cardSpec);
      await writeFile(resolve(CARDS_DIR, fileName), svg, 'utf8');
      written.push(fileName);
    }
  }

  const readme = generateReadme(config);
  await writeFile(README_PATH, readme, 'utf8');
  console.log(`Rendered ${written.length} SVG cards into profile/cards/ and wrote README.md`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
