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
    const path = document.createElementNS(svgNS, 'path');
    path.classList.add('deck-thread-line');
    threadSvg.appendChild(path);
    return path;
  });
  deckGrid.appendChild(threadSvg);

  let ticking = false;
  let lastY = window.scrollY;
  let velocity = 0;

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
    threads.forEach((path, i) => {
      const rA = deckCards[i].getBoundingClientRect();
      const rB = deckCards[i + 1].getBoundingClientRect();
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
      requestAnimationFrame(updateDeck);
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
  updateDeck();
}
