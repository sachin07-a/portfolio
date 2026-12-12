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
    const group = document.createElementNS(svgNS, 'g');
    group.classList.add('deck-thread-group');
    const line = document.createElementNS(svgNS, 'path');
    line.classList.add('deck-thread-line');
    const pinTop = document.createElementNS(svgNS, 'circle');
    pinTop.classList.add('deck-thread-pin');
    pinTop.setAttribute('r', '3.5');
    const pinBot = document.createElementNS(svgNS, 'circle');
    pinBot.classList.add('deck-thread-pin');
    pinBot.setAttribute('r', '3.5');
    group.append(line, pinTop, pinBot);
    threadSvg.appendChild(group);
    return { group, line, pinTop, pinBot };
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
    const restGap = window.innerWidth <= 800 ? 56 : 88;
    threadSvg.setAttribute('viewBox', `0 0 ${Math.max(1, gridRect.width)} ${Math.max(1, gridRect.height)}`);
    threads.forEach(({ group, line, pinTop, pinBot }, i) => {
      const rA = deckCards[i].getBoundingClientRect();
      const rB = deckCards[i + 1].getBoundingClientRect();
      const dist = rB.top - rA.bottom;
      if (dist <= 2) {
        group.style.opacity = '0';
        return;
      }
      const xA = rA.left + rA.width / 2 - gridRect.left;
      const yA = rA.bottom - gridRect.top;
      const xB = rB.left + rB.width / 2 - gridRect.left;
      const yB = rB.top - gridRect.top;
      const tension = Math.max(0, Math.min(1, dist / restGap));
      const bow = ((1 - tension) * 28 + 3) * (i % 2 === 0 ? 1 : -1);
      line.setAttribute(
        'd',
        `M ${xA.toFixed(1)} ${yA.toFixed(1)} C ${(xA + bow).toFixed(1)} ${(yA + dist * 0.35).toFixed(1)}, ${(xB - bow * 0.55).toFixed(1)} ${(yB - dist * 0.35).toFixed(1)}, ${xB.toFixed(1)} ${yB.toFixed(1)}`
      );
      pinTop.setAttribute('cx', xA.toFixed(1));
      pinTop.setAttribute('cy', yA.toFixed(1));
      pinBot.setAttribute('cx', xB.toFixed(1));
      pinBot.setAttribute('cy', yB.toFixed(1));
      group.style.opacity = Math.min(1, dist / 14).toFixed(3);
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
