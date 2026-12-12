const glow = document.querySelector('.cursor-glow');
if (glow && window.matchMedia('(pointer: fine)').matches) {
  window.addEventListener('pointermove', (event) => {
    glow.style.left = `${event.clientX}px`;
    glow.style.top = `${event.clientY}px`;
  }, { passive: true });
}

const deckConfigs = [
  { gridSel: '.project-grid', cardSel: ':scope > .project-card', gapDesktop: 88, gapMobile: 56, withThreads: true },
  { gridSel: '.timeline', cardSel: ':scope > .timeline-item', gapDesktop: 32, gapMobile: 24, withThreads: false }
];
let scheduleDeckUpdate = () => {};

const observer = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add('is-visible');
      if (entry.target.classList.contains('project-card') || entry.target.classList.contains('timeline-item')) {
        scheduleDeckUpdate();
        setTimeout(scheduleDeckUpdate, 780);
      }
    }
  });
}, { threshold: 0.12 });

document.querySelectorAll('.reveal').forEach((element) => observer.observe(element));

const svgNS = 'http://www.w3.org/2000/svg';
const activeDecks = deckConfigs
  .map(({ gridSel, cardSel, gapDesktop, gapMobile, withThreads }) => {
    const grid = document.querySelector(gridSel);
    const cards = grid ? [...grid.querySelectorAll(cardSel)] : [];
    if (cards.length < 2) return null;
    cards.forEach((card, idx) => card.style.setProperty('--card-i', String(idx)));
    if (!withThreads) return { grid, cards, threadSvg: null, threads: [], gapDesktop, gapMobile };
    const threadSvg = document.createElementNS(svgNS, 'svg');
    threadSvg.classList.add('deck-threads');
    threadSvg.setAttribute('aria-hidden', 'true');
    const threads = cards.slice(0, -1).map(() => {
      const path = document.createElementNS(svgNS, 'path');
      path.classList.add('deck-thread-line');
      threadSvg.appendChild(path);
      return path;
    });
    grid.appendChild(threadSvg);
    return { grid, cards, threadSvg, threads, gapDesktop, gapMobile };
  })
  .filter(Boolean);

if (activeDecks.length) {
  let ticking = false;
  let lastY = window.scrollY;
  let velocity = 0;

  const updateDecks = () => {
    ticking = false;
    const isMobile = window.innerWidth <= 800;

    activeDecks.forEach(({ grid, cards, threadSvg, threads, gapDesktop, gapMobile }) => {
      cards.forEach((card, i) => {
        let depth = 0;
        const top = card.getBoundingClientRect().top;
        const span = card.offsetHeight || 1;
        for (let j = i + 1; j < cards.length; j++) {
          const gap = cards[j].getBoundingClientRect().top - top;
          if (gap < span) depth += Math.max(0, Math.min(1, 1 - gap / span));
        }
        const buried = depth > 0.01;
        card.classList.toggle('is-buried', buried);
        card.style.transform = buried ? `scale(${(1 - Math.min(depth, 5) * 0.024).toFixed(4)})` : '';
        card.style.filter = buried ? `brightness(${(1 - Math.min(depth, 5) * 0.08).toFixed(3)})` : '';
      });

      if (!threadSvg) return;
      const gridRect = grid.getBoundingClientRect();
      const restGap = isMobile ? gapMobile : gapDesktop;
      threadSvg.setAttribute('viewBox', `0 0 ${Math.max(1, gridRect.width)} ${Math.max(1, gridRect.height)}`);
      threads.forEach((path, i) => {
        const rA = cards[i].getBoundingClientRect();
        const rB = cards[i + 1].getBoundingClientRect();
        const dist = rB.top - rA.bottom;
        if (dist <= 2) {
          path.style.opacity = '0';
          return;
        }
        const xA = rA.left + rA.width / 2 - gridRect.left;
        const yA = rA.bottom - gridRect.top;
        const xB = rB.left + rB.width / 2 - gridRect.left;
        const yB = rB.top - gridRect.top;
        const dir = i % 2 === 0 ? 1 : -1;
        const compressSlack = Math.max(0, 1 - dist / restGap) * 34 * dir;
        const pullSlack = velocity * 0.9 * dir;
        const mx = (xA + xB) / 2 + compressSlack + pullSlack;
        const my = (yA + yB) / 2;
        path.setAttribute(
          'd',
          `M ${xA.toFixed(1)} ${yA.toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${xB.toFixed(1)} ${yB.toFixed(1)}`
        );
        path.style.opacity = Math.min(1, dist / 14).toFixed(3);
      });
    });

    if (Math.abs(velocity) > 0.15) {
      velocity *= 0.84;
      scheduleDeckUpdate();
    } else {
      velocity = 0;
    }
  };
  scheduleDeckUpdate = () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(updateDecks);
    }
  };
  const onDeckScroll = () => {
    const dy = window.scrollY - lastY;
    lastY = window.scrollY;
    velocity = Math.max(-45, Math.min(45, velocity * 0.55 + dy * 0.65));
    scheduleDeckUpdate();
  };
  window.addEventListener('scroll', onDeckScroll, { passive: true });
  window.addEventListener('resize', scheduleDeckUpdate, { passive: true });
  window.addEventListener('load', scheduleDeckUpdate, { passive: true });
  updateDecks();
}

const ghCard = document.querySelector('[data-gh-user]');
if (ghCard) {
  const user = ghCard.getAttribute('data-gh-user');
  const board = ghCard.querySelector('[data-gh-board]');
  const scroller = ghCard.querySelector('[data-gh-scroll]');
  const totalEl = ghCard.querySelector('[data-gh-total]');
  const noteEl = ghCard.querySelector('[data-gh-note]');
  const graphWrap = document.querySelector('[data-gh-graph]');
  const graphScroller = document.querySelector('[data-gh-graph-scroll]');
  const rangeEl = document.querySelector('[data-gh-range]');
  const monthsShort = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  const renderGraph = (days) => {
    if (!graphWrap || !days.length) return;
    const recent = days.slice(-31);
    const total31 = recent.reduce((sum, d) => sum + (d.count || 0), 0);
    if (rangeEl) rangeEl.textContent = `${total31.toLocaleString()} commits`;

    const svgNS = 'http://www.w3.org/2000/svg';
    const W = 780, H = 250, padL = 52, padR = 18, padT = 16, padB = 46;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const maxVal = Math.max(...recent.map((d) => d.count || 0), 5);
    const step = maxVal <= 25 ? 5 : maxVal <= 60 ? 5 : maxVal <= 120 ? 10 : Math.ceil(maxVal / 6 / 10) * 10;
    const yMax = Math.ceil(maxVal / step) * step;

    const svg = document.createElementNS(svgNS, 'svg');
    svg.classList.add('gh-graph-svg');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);

    const defs = document.createElementNS(svgNS, 'defs');
    const grad = document.createElementNS(svgNS, 'linearGradient');
    grad.setAttribute('id', 'ghAreaGrad');
    grad.setAttribute('x1', '0');
    grad.setAttribute('y1', '0');
    grad.setAttribute('x2', '0');
    grad.setAttribute('y2', '1');
    const s1 = document.createElementNS(svgNS, 'stop');
    s1.setAttribute('offset', '0%');
    s1.setAttribute('stop-color', '#22c55e');
    s1.setAttribute('stop-opacity', '0.22');
    const s2 = document.createElementNS(svgNS, 'stop');
    s2.setAttribute('offset', '100%');
    s2.setAttribute('stop-color', '#22c55e');
    s2.setAttribute('stop-opacity', '0');
    grad.append(s1, s2);
    defs.appendChild(grad);
    svg.appendChild(defs);

    const gridG = document.createElementNS(svgNS, 'g');
    for (let v = 0; v <= yMax; v += step) {
      const y = padT + plotH - (v / yMax) * plotH;
      const line = document.createElementNS(svgNS, 'line');
      line.classList.add('gh-graph-grid');
      line.setAttribute('x1', String(padL));
      line.setAttribute('x2', String(W - padR));
      line.setAttribute('y1', y.toFixed(1));
      line.setAttribute('y2', y.toFixed(1));
      gridG.appendChild(line);

      const lbl = document.createElementNS(svgNS, 'text');
      lbl.classList.add('gh-graph-axis');
      lbl.setAttribute('x', String(padL - 10));
      lbl.setAttribute('y', (y + 3.5).toFixed(1));
      lbl.setAttribute('text-anchor', 'end');
      lbl.textContent = String(v);
      gridG.appendChild(lbl);
    }

    const pts = recent.map((item, i) => ({
      x: padL + (recent.length > 1 ? (i / (recent.length - 1)) * plotW : plotW / 2),
      y: padT + plotH - ((item.count || 0) / yMax) * plotH,
      ...item,
    }));

    pts.forEach((p) => {
      const vLine = document.createElementNS(svgNS, 'line');
      vLine.classList.add('gh-graph-grid');
      vLine.setAttribute('x1', p.x.toFixed(1));
      vLine.setAttribute('x2', p.x.toFixed(1));
      vLine.setAttribute('y1', String(padT));
      vLine.setAttribute('y2', String(padT + plotH));
      gridG.appendChild(vLine);

      const dayLbl = document.createElementNS(svgNS, 'text');
      dayLbl.classList.add('gh-graph-axis');
      dayLbl.setAttribute('x', p.x.toFixed(1));
      dayLbl.setAttribute('y', String(padT + plotH + 18));
      dayLbl.setAttribute('text-anchor', 'middle');
      dayLbl.textContent = String(Number(p.date.split('-')[2]));
      gridG.appendChild(dayLbl);
    });

    const yTitle = document.createElementNS(svgNS, 'text');
    yTitle.classList.add('gh-graph-axis-title');
    yTitle.setAttribute('transform', `translate(14 ${(padT + plotH / 2).toFixed(1)}) rotate(-90)`);
    yTitle.setAttribute('text-anchor', 'middle');
    yTitle.textContent = 'Contributions';

    const xTitle = document.createElementNS(svgNS, 'text');
    xTitle.classList.add('gh-graph-axis-title');
    xTitle.setAttribute('x', (padL + plotW / 2).toFixed(1));
    xTitle.setAttribute('y', String(H - 6));
    xTitle.setAttribute('text-anchor', 'middle');
    xTitle.textContent = 'Days';
    gridG.append(yTitle, xTitle);
    svg.appendChild(gridG);

    // Monotone cubic Hermite spline so flat 0-commit stretches never dip below the x-axis.
    const secants = [];
    for (let i = 0; i < pts.length - 1; i++) {
      secants.push((pts[i + 1].y - pts[i].y) / (pts[i + 1].x - pts[i].x));
    }
    const tangents = pts.map((_, i) => {
      if (i === 0) return secants[0] || 0;
      if (i === pts.length - 1) return secants[secants.length - 1] || 0;
      const a = secants[i - 1], b = secants[i];
      if (a * b <= 0) return 0;
      const avg = (a + b) / 2;
      const cap = 3 * Math.min(Math.abs(a), Math.abs(b));
      return Math.sign(avg) * Math.min(Math.abs(avg), cap);
    });

    let lineD = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
    const minY = padT, maxY = padT + plotH;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i], p1 = pts[i + 1];
      const dx = p1.x - p0.x;
      const cp1x = p0.x + dx / 3;
      const cp1y = Math.max(minY, Math.min(maxY, p0.y + (tangents[i] * dx) / 3));
      const cp2x = p1.x - dx / 3;
      const cp2y = Math.max(minY, Math.min(maxY, p1.y - (tangents[i + 1] * dx) / 3));
      lineD += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
    }

    const area = document.createElementNS(svgNS, 'path');
    area.setAttribute('d', `${lineD} L ${pts[pts.length - 1].x.toFixed(1)} ${maxY} L ${pts[0].x.toFixed(1)} ${maxY} Z`);
    area.setAttribute('fill', 'url(#ghAreaGrad)');

    const strokePath = document.createElementNS(svgNS, 'path');
    strokePath.classList.add('gh-graph-line');
    strokePath.setAttribute('d', lineD);
    svg.append(area, strokePath);

    const ptsG = document.createElementNS(svgNS, 'g');
    pts.forEach((p) => {
      const c = document.createElementNS(svgNS, 'circle');
      c.classList.add('gh-graph-point');
      c.setAttribute('cx', p.x.toFixed(1));
      c.setAttribute('cy', p.y.toFixed(1));
      c.setAttribute('r', '3.6');
      const [y, m, d] = p.date.split('-').map(Number);
      const t = document.createElementNS(svgNS, 'title');
      const txt = p.count === 0 ? 'No contributions' : `${p.count} contribution${p.count === 1 ? '' : 's'}`;
      t.textContent = `${txt} on ${monthsShort[m - 1]} ${d}, ${y}`;
      c.appendChild(t);
      ptsG.appendChild(c);
    });
    svg.appendChild(ptsG);

    graphWrap.replaceChildren(svg);
    if (graphScroller) graphScroller.scrollLeft = graphScroller.scrollWidth;
  };

  const renderFallback = () => {
    totalEl.textContent = 'Live GitHub contribution history';
    board.style.display = 'block';
    board.innerHTML = `<img class="gh-fallback-chart" src="https://ghchart.rshah.org/2f6f1b/${encodeURIComponent(user)}" alt="GitHub contribution heatmap for ${user}" loading="lazy" />`;
    if (scroller) scroller.scrollLeft = scroller.scrollWidth;
    if (graphWrap) {
      if (rangeEl) rangeEl.textContent = 'Live GitHub';
      graphWrap.innerHTML = `<img class="gh-fallback-chart" src="https://github-readme-activity-graph.vercel.app/graph?username=${encodeURIComponent(user)}&bg_color=ffffff&color=16a34a&line=22c55e&point=16a34a&area=true&hide_border=true" alt="GitHub contribution graph for ${user}" loading="lazy" />`;
      if (graphScroller) graphScroller.scrollLeft = graphScroller.scrollWidth;
    }
  };

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 7000);
  fetch(`https://github-contributions-api.jogruber.de/v4/${encodeURIComponent(user)}?y=last`, { cache: 'no-store', signal: ctrl.signal })
    .then((res) => (res.ok ? res.json() : Promise.reject(new Error(`HTTP ${res.status}`))))
    .then((data) => {
      clearTimeout(timer);
      const days = Array.isArray(data.contributions) ? data.contributions : [];
      if (!days.length) return renderFallback();

      const total = data.total && typeof data.total.lastYear === 'number'
        ? data.total.lastYear
        : days.reduce((sum, d) => sum + (d.count || 0), 0);
      const latest = days[days.length - 1];
      totalEl.textContent = `${total.toLocaleString()} contributions in the last year`;
      if (latest && latest.date) {
        const [, m, d] = latest.date.split('-').map(Number);
        noteEl.textContent = `Latest activity synced · ${monthsShort[m - 1]} ${d} (${latest.count} today)`;
      }

      const firstDow = new Date(`${days[0].date}T00:00:00Z`).getUTCDay();
      const totalSlots = firstDow + days.length;
      const numWeeks = Math.ceil(totalSlots / 7);

      const monthsRow = document.createElement('div');
      monthsRow.className = 'gh-months';
      monthsRow.style.gridTemplateColumns = `repeat(${numWeeks}, 11px)`;
      let lastMonth = -1;
      let lastLabelCol = -4;
      for (let w = 0; w < numWeeks; w++) {
        const idx = Math.max(0, w * 7 - firstDow);
        const sample = days[idx];
        if (!sample) continue;
        const m = Number(sample.date.split('-')[1]) - 1;
        if (m !== lastMonth && w - lastLabelCol >= 3) {
          const span = document.createElement('span');
          span.textContent = monthsShort[m];
          span.style.gridColumn = String(w + 1);
          monthsRow.appendChild(span);
          lastMonth = m;
          lastLabelCol = w;
        }
      }

      const daysCol = document.createElement('div');
      daysCol.className = 'gh-days';
      ['Mon', 'Wed', 'Fri'].forEach((label) => {
        const s = document.createElement('span');
        s.textContent = label;
        daysCol.appendChild(s);
      });

      const grid = document.createElement('div');
      grid.className = 'gh-grid';
      const frag = document.createDocumentFragment();
      for (let p = 0; p < firstDow; p++) {
        const pad = document.createElement('span');
        pad.className = 'gh-cell is-pad';
        frag.appendChild(pad);
      }
      days.forEach(({ date, count, level }) => {
        const cell = document.createElement('span');
        cell.className = 'gh-cell';
        cell.dataset.level = String(Math.max(0, Math.min(4, level || 0)));
        const [y, m, d] = date.split('-').map(Number);
        const label = count === 0 ? 'No contributions' : `${count} contribution${count === 1 ? '' : 's'}`;
        cell.title = `${label} on ${monthsShort[m - 1]} ${d}, ${y}`;
        frag.appendChild(cell);
      });
      grid.appendChild(frag);
      board.replaceChildren(monthsRow, daysCol, grid);
      if (scroller) scroller.scrollLeft = scroller.scrollWidth;
      renderGraph(days);
    })
    .catch(() => {
      clearTimeout(timer);
      renderFallback();
    });
}

const railItems = [...document.querySelectorAll('.section-rail .rail-item')];
if (railItems.length) {
  const railTargets = railItems
    .map((link) => ({ link, el: document.querySelector(link.getAttribute('href')) }))
    .filter((item) => item.el);
  let railTick = false;
  const updateRail = () => {
    railTick = false;
    const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 24;
    let active = railTargets[0];
    if (atBottom) {
      active = railTargets[railTargets.length - 1];
    } else {
      const marker = window.innerHeight * 0.42;
      for (const item of railTargets) {
        if (item.el.getBoundingClientRect().top <= marker) active = item;
      }
    }
    railTargets.forEach(({ link }) => {
      const isCur = link === active.link;
      link.classList.toggle('is-active', isCur);
      if (isCur) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });
  };
  const onRailScroll = () => {
    if (!railTick) {
      railTick = true;
      requestAnimationFrame(updateRail);
    }
  };
  window.addEventListener('scroll', onRailScroll, { passive: true });
  window.addEventListener('resize', onRailScroll, { passive: true });
  window.addEventListener('hashchange', onRailScroll, { passive: true });
  updateRail();
}

const spCard = document.querySelector('[data-lanyard-id]');
if (spCard) {
  const discordId = (spCard.getAttribute('data-lanyard-id') || '').trim();
  const artEl = spCard.querySelector('[data-sp-art]');
  const statusEl = spCard.querySelector('[data-sp-status]');
  const pillTextEl = spCard.querySelector('[data-sp-pill-text]');
  const titleEl = spCard.querySelector('[data-sp-title]');
  const artistEl = spCard.querySelector('[data-sp-artist]');
  const progressWrap = spCard.querySelector('[data-sp-progress]');
  const barEl = spCard.querySelector('[data-sp-bar]');
  const elapsedEl = spCard.querySelector('[data-sp-elapsed]');
  const durationEl = spCard.querySelector('[data-sp-duration]');
  const defaultArt = artEl.innerHTML;
  let activeTimestamps = null;
  let tickTimer = null;

  const fmtTime = (ms) => {
    const sec = Math.max(0, Math.floor(ms / 1000));
    return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
  };

  const updateProgress = () => {
    if (!activeTimestamps) return;
    const total = Math.max(1000, activeTimestamps.end - activeTimestamps.start);
    const elapsed = Math.max(0, Math.min(total, Date.now() - activeTimestamps.start));
    barEl.style.width = `${((elapsed / total) * 100).toFixed(1)}%`;
    elapsedEl.textContent = fmtTime(elapsed);
    durationEl.textContent = fmtTime(total);
  };

  const applyPresence = (data) => {
    const sp = data && data.listening_to_spotify ? data.spotify : null;
    if (!sp) {
      spCard.classList.add('is-idle');
      spCard.href = 'https://open.spotify.com';
      statusEl.textContent = 'Spotify · Offline';
      pillTextEl.textContent = 'Idle';
      titleEl.textContent = 'Not playing right now';
      artistEl.textContent = 'Live status updates when playing';
      artEl.innerHTML = defaultArt;
      progressWrap.hidden = true;
      activeTimestamps = null;
      if (tickTimer) { clearInterval(tickTimer); tickTimer = null; }
      return;
    }
    spCard.classList.remove('is-idle');
    spCard.href = sp.track_id ? `https://open.spotify.com/track/${encodeURIComponent(sp.track_id)}` : 'https://open.spotify.com';
    statusEl.textContent = 'Listening on Spotify';
    pillTextEl.textContent = 'Live';
    titleEl.textContent = sp.song || 'Unknown track';
    artistEl.textContent = sp.artist ? (sp.album ? `${sp.artist} · ${sp.album}` : sp.artist) : '';
    if (sp.album_art_url) {
      const img = document.createElement('img');
      img.src = sp.album_art_url;
      img.alt = `${sp.song || 'Track'} album cover`;
      img.loading = 'lazy';
      artEl.replaceChildren(img);
    } else {
      artEl.innerHTML = defaultArt;
    }
    if (sp.timestamps && sp.timestamps.start && sp.timestamps.end) {
      activeTimestamps = sp.timestamps;
      progressWrap.hidden = false;
      updateProgress();
      if (!tickTimer) tickTimer = setInterval(updateProgress, 1000);
    } else {
      progressWrap.hidden = true;
      activeTimestamps = null;
      if (tickTimer) { clearInterval(tickTimer); tickTimer = null; }
    }
  };

  if (discordId) {
    fetch(`https://api.lanyard.rest/v1/users/${encodeURIComponent(discordId)}`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((res) => { if (res && res.success) applyPresence(res.data); })
      .catch(() => {});

    const connectSocket = () => {
      let hb = null;
      const ws = new WebSocket('wss://api.lanyard.rest/socket');
      ws.addEventListener('message', (ev) => {
        try {
          const msg = JSON.parse(ev.data);
          if (msg.op === 1 && msg.d && msg.d.heartbeat_interval) {
            ws.send(JSON.stringify({ op: 2, d: { subscribe_to_id: discordId } }));
            hb = setInterval(() => { if (ws.readyState === 1) ws.send(JSON.stringify({ op: 3 })); }, msg.d.heartbeat_interval);
          } else if (msg.op === 0 && (msg.t === 'INIT_STATE' || msg.t === 'PRESENCE_UPDATE')) {
            applyPresence(msg.d);
          }
        } catch {}
      });
      ws.addEventListener('close', () => { if (hb) clearInterval(hb); });
    };
    try { connectSocket(); } catch {}
  }
}

const termBox = document.querySelector('[data-terminal]');
if (termBox) {
  const outEl = termBox.querySelector('[data-term-output]');
  const formEl = termBox.querySelector('[data-term-form]');
  const inputEl = termBox.querySelector('[data-term-input]');
  const commands = {
    whoami: 'Sachin · CSE (AI & Data Science) @ DSU, Bengaluru — shipping web & AI builds.',
    stack: 'Languages: Python, C, C++, JS, TS, SQL · Web: React, Vite, Tailwind, Node, Express, FastAPI, MongoDB · Learning: DSA, NumPy, Pandas, n8n, PyTorch.',
    projects: 'ANTI-PROXY1 (Face Biometrics + GPS), REA-PLANT, Swiggy UI, Microsoft UI, Porsche 911 GT3, EDUFLEX.',
    resume: 'Resume ready → click "My resume" in Get in touch or open Sachin-Resume.pdf.',
    contact: 'Email: 108.pixell@gmail.com · GitHub: @sachin07-a · Open to internships, collaborations & hackathons.',
    help: 'Available commands: whoami, stack, projects, resume, contact, clear'
  };
  const runTermCmd = (raw) => {
    const cmd = raw.trim().toLowerCase();
    if (!cmd) return;
    if (cmd === 'clear') {
      outEl.replaceChildren();
      return;
    }
    const pCmd = document.createElement('p');
    pCmd.className = 'term-cmd';
    const sig = document.createElement('span');
    sig.textContent = '$';
    pCmd.append(sig, document.createTextNode(cmd));

    const pRes = document.createElement('p');
    pRes.className = 'term-res';
    pRes.textContent = commands[cmd] || `command not found: ${cmd} (try: whoami, stack, projects, resume, contact)`;
    outEl.replaceChildren(pCmd, pRes);
  };
  termBox.querySelectorAll('[data-term-cmd]').forEach((btn) => {
    btn.addEventListener('click', () => runTermCmd(btn.getAttribute('data-term-cmd')));
  });
  formEl.addEventListener('submit', (e) => {
    e.preventDefault();
    runTermCmd(inputEl.value);
    inputEl.value = '';
  });
}
