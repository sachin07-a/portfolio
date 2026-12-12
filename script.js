const glow = document.querySelector('.cursor-glow');
if (glow && window.matchMedia('(pointer: fine)').matches) {
  window.addEventListener('pointermove', (event) => {
    glow.style.left = `${event.clientX}px`;
    glow.style.top = `${event.clientY}px`;
  }, { passive: true });
}

const observer = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) entry.target.classList.add('is-visible');
  });
}, { threshold: 0.12 });

document.querySelectorAll('.reveal').forEach((element) => observer.observe(element));

const deckCards = [...document.querySelectorAll('.project-grid > .project-card')];
if (deckCards.length > 1) {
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
  };
  const onScroll = () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(updateDeck);
    }
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  updateDeck();
}
