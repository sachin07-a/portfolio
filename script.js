const glow = document.querySelector('.cursor-glow');
if (glow && window.matchMedia('(pointer: fine)').matches) {
  window.addEventListener('pointermove', (event) => {
    glow.style.left = `${event.clientX}px`;
    glow.style.top = `${event.clientY}px`;
  }, { passive: true });
}

const deckGrid = document.querySelector('.project-grid');
const deckCards = deckGrid ? [...deckGrid.querySelectorAll(':scope > .project-card')] : [];
let scheduleDeckUpdate = () => {};

const observer = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add('is-visible');
      if (entry.target.classList.contains('project-card')) {
        scheduleDeckUpdate();
        setTimeout(scheduleDeckUpdate, 780);
      }
    }
  });
}, { threshold: 0.12 });

document.querySelectorAll('.reveal').forEach((element) => observer.observe(element));

if (deckCards.length > 1) {
  const svgNS = 'http://www.w3.org/2000/svg';
  const threadSvg = document.createElementNS(svgNS, 'svg');
  threadSvg.classList.add('deck-threads');
  threadSvg.setAttribute('aria-hidden', 'true');
  const threads = deckCards.slice(0, -1).map(() => {
    const line = document.createElementNS(svgNS, 'line');
    line.classList.add('deck-thread-line');
    threadSvg.appendChild(line);
    return line;
  });
  deckGrid.appendChild(threadSvg);

  let ticking = false;
  const updateDeck = () => {
    ticking = false;
    deckCards.forEach((card, i) => {
      let depth = 0;
      const top = card.getBoundingClientRect().top;
      const span = card.offsetHeight || 1;
      for (let j = i + 1; j < deckCards.length; j++) {
        const gap = deckCards[j].getBoundingClientRect().top - top;
        if (gap < span) depth += Math.max(0, Math.min(1, 1 - gap / span));
      }
      const buried = depth > 0.01;
      card.classList.toggle('is-buried', buried);
      card.style.transform = buried ? `scale(${(1 - Math.min(depth, 5) * 0.024).toFixed(4)})` : '';
      card.style.filter = buried ? `brightness(${(1 - Math.min(depth, 5) * 0.11).toFixed(3)})` : '';
    });

    const gridRect = deckGrid.getBoundingClientRect();
    threadSvg.setAttribute('viewBox', `0 0 ${Math.max(1, gridRect.width)} ${Math.max(1, gridRect.height)}`);
    threads.forEach((line, i) => {
      const rA = deckCards[i].getBoundingClientRect();
      const rB = deckCards[i + 1].getBoundingClientRect();
      const dist = rB.top - rA.bottom;
      if (dist <= 2) {
        line.style.opacity = '0';
        return;
      }
      const x = (rA.left + rA.width / 2 - gridRect.left).toFixed(1);
      line.setAttribute('x1', x);
      line.setAttribute('y1', (rA.bottom - gridRect.top).toFixed(1));
      line.setAttribute('x2', (rB.left + rB.width / 2 - gridRect.left).toFixed(1));
      line.setAttribute('y2', (rB.top - gridRect.top).toFixed(1));
      line.style.opacity = Math.min(1, dist / 14).toFixed(3);
    });
  };
  scheduleDeckUpdate = () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(updateDeck);
    }
  };
  window.addEventListener('scroll', scheduleDeckUpdate, { passive: true });
  window.addEventListener('resize', scheduleDeckUpdate, { passive: true });
  window.addEventListener('load', scheduleDeckUpdate, { passive: true });
  updateDeck();
}
