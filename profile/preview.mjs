import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { dirname, extname, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = resolve(__dirname, '..');
const README_PATH = resolve(ROOT_DIR, 'README.md');
const PORT = Number(process.env.PORT || 4173);

function renderThemeHtml(readmeHtml, theme) {
  // Force <picture> inside each theme pane to load the exact light or dark SVG regardless of OS setting
  return readmeHtml.replace(
    /<picture>[\s\S]*?<img\s+alt="([^"]*)"\s+src="profile\/cards\/([a-z0-9-]+)-(?:light|dark)\.svg"\s+width="([^"]+)"\s*>\s*<\/picture>/gi,
    (_, alt, base, width) =>
      `<img alt="${alt}" src="/profile/cards/${base}-${theme}.svg" style="width:${width}; height:auto; vertical-align:middle;" />`
  );
}

async function buildPage() {
  const readmeRaw = await readFile(README_PATH, 'utf8');
  const darkPane = renderThemeHtml(readmeRaw, 'dark');
  const lightPane = renderThemeHtml(readmeRaw, 'light');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>GitHub Profile README Preview — @sachin07-a</title>
  <style>
    :root {
      color-scheme: light dark;
      --gh-width: 894px;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 24px 16px 64px;
      background: #181315;
      color: #f6ede8;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans", Helvetica, Arial, sans-serif;
    }
    .toolbar {
      max-width: 960px;
      margin: 0 auto 24px;
      padding: 12px 18px;
      background: #23181a;
      border: 1px solid #3a2427;
      border-radius: 12px;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      position: sticky;
      top: 12px;
      z-index: 20;
      box-shadow: 0 10px 28px rgba(0, 0, 0, 0.35);
    }
    .toolbar-title {
      display: flex;
      align-items: center;
      gap: 10px;
      font-size: 14px;
      font-weight: 600;
    }
    .sq-dot {
      width: 11px;
      height: 11px;
      border-radius: 2.5px;
      background: #E1141A;
      display: inline-block;
    }
    .toolbar-sub {
      color: #b49c98;
      font-weight: 400;
      font-size: 13px;
    }
    .controls {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
    }
    button {
      appearance: none;
      border: 1px solid #482c30;
      background: #2d1d20;
      color: #fbf3ec;
      padding: 7px 13px;
      border-radius: 8px;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      transition: background 0.15s ease, border-color 0.15s ease;
    }
    button:hover {
      background: #3b2529;
    }
    button.active {
      background: #E1141A;
      border-color: #FF5A5E;
      color: #ffffff;
    }
    .pane-wrap {
      max-width: 960px;
      margin: 0 auto 32px;
    }
    .pane-wrap.hidden {
      display: none;
    }
    .pane-label {
      font-size: 12px;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: #c7afa9;
      margin: 0 0 10px 4px;
      display: flex;
      justify-content: space-between;
    }
    .gh-readme {
      width: 100%;
      max-width: calc(var(--gh-width) + 64px);
      margin: 0 auto;
      padding: 32px;
      border-radius: 6px;
      line-height: 1.5;
    }
    .gh-readme.dark {
      background: #0d1117;
      border: 1px solid #30363d;
      color: #e6edf3;
    }
    .gh-readme.light {
      background: #ffffff;
      border: 1px solid #d0d7de;
      color: #1f2328;
    }
    .gh-readme p {
      margin-top: 0;
      margin-bottom: 14px;
    }
    .gh-readme p:last-child {
      margin-bottom: 0;
    }
    .gh-readme a {
      text-decoration: none;
    }
    .gh-readme img {
      max-width: 100%;
    }
  </style>
</head>
<body>
  <div class="toolbar">
    <div class="toolbar-title">
      <span class="sq-dot"></span>
      <span>sachin07-a / README.md</span>
      <span class="toolbar-sub">· GitHub 894px README width</span>
    </div>
    <div class="controls">
      <button type="button" class="active" data-view="both">Light + Dark</button>
      <button type="button" data-view="dark">Dark Mode</button>
      <button type="button" data-view="light">Light Mode</button>
      <button type="button" id="replay-btn">↻ Replay Loop</button>
    </div>
  </div>

  <section class="pane-wrap" id="pane-dark">
    <div class="pane-label">
      <span>Dark Theme (prefers-color-scheme: dark)</span>
      <span>894px GitHub Canvas</span>
    </div>
    <article class="gh-readme dark">
      ${darkPane}
    </article>
  </section>

  <section class="pane-wrap" id="pane-light">
    <div class="pane-label">
      <span>Light Theme (prefers-color-scheme: light)</span>
      <span>894px GitHub Canvas</span>
    </div>
    <article class="gh-readme light">
      ${lightPane}
    </article>
  </section>

  <script>
    const viewBtns = document.querySelectorAll('[data-view]');
    const darkEl = document.getElementById('pane-dark');
    const lightEl = document.getElementById('pane-light');

    viewBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        viewBtns.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        const v = btn.dataset.view;
        darkEl.classList.toggle('hidden', v === 'light');
        lightEl.classList.toggle('hidden', v === 'dark');
      });
    });

    document.getElementById('replay-btn').addEventListener('click', () => {
      const stamp = Date.now();
      document.querySelectorAll('.gh-readme img').forEach((img) => {
        const clean = img.getAttribute('src').split('?')[0];
        img.setAttribute('src', clean + '?t=' + stamp);
      });
    });
  </script>
</body>
</html>`;
}

const MIME = {
  '.svg': 'image/svg+xml; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png'
};

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url || '/', `http://localhost:${PORT}`);
    if (url.pathname === '/' || url.pathname === '/index.html') {
      const html = await buildPage();
      res.writeHead(200, { 'Content-Type': MIME['.html'], 'Cache-Control': 'no-store' });
      res.end(html);
      return;
    }

    if (url.pathname.startsWith('/profile/cards/')) {
      const safeRel = normalize(url.pathname).replace(/^[/\\]+/, '');
      const fullPath = resolve(ROOT_DIR, safeRel);
      if (!fullPath.startsWith(resolve(ROOT_DIR, 'profile', 'cards'))) {
        res.writeHead(403);
        res.end('Forbidden');
        return;
      }
      const data = await readFile(fullPath);
      const ext = extname(fullPath).toLowerCase();
      res.writeHead(200, {
        'Content-Type': MIME[ext] || 'application/octet-stream',
        'Cache-Control': 'no-store'
      });
      res.end(data);
      return;
    }

    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
  } catch (err) {
    res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end(String(err.message || err));
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Preview server running at http://localhost:${PORT}`);
});
