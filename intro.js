// ===== Cinematic entrance: only runs when the head script added html.intro-on =====
(() => {
  const root = document.documentElement;
  const intro = document.getElementById('intro');
  if (!intro) return;
  if (!root.classList.contains('intro-on')) { intro.remove(); return; }
  try { sessionStorage.setItem('ak-intro', '1'); } catch (e) {}

  const EXIT_AT = 5900; // ms into the timeline (matches the delays in intro.css)
  let start = 0, raf = 0, timer = 0, leaving = false;

  // name: every letter sits in its own mask so it can rise into view
  const name = intro.querySelector('.intro-name');
  let n = 0;
  name.innerHTML = [['ALLAIN', 'thin'], ['KUMAR', 'bold']].map(([word, weight]) =>
    `<span class="intro-word ${weight}">` +
    [...word].map(c => `<span class="intro-char"><i style="--i:${n++}">${c}</i></span>`).join('') +
    '</span>').join('');
  // red and cyan copies on top for the short RGB split
  ['r', 'c'].forEach(tint => {
    const copy = name.cloneNode(true);
    copy.classList.add('intro-glitch', tint);
    name.after(copy);
  });

  // floating red particles: one soft glow sprite stamped at different sizes
  const canvas = intro.querySelector('.intro-particles');
  const ctx = canvas.getContext('2d');
  const sprite = document.createElement('canvas');
  sprite.width = sprite.height = 32;
  const sctx = sprite.getContext('2d');
  const glow = sctx.createRadialGradient(16, 16, 0, 16, 16, 16);
  glow.addColorStop(0, 'rgba(255, 170, 178, 1)');
  glow.addColorStop(.22, 'rgba(239, 35, 60, .75)');
  glow.addColorStop(1, 'rgba(239, 35, 60, 0)');
  sctx.fillStyle = glow;
  sctx.fillRect(0, 0, 32, 32);

  let w = 0, h = 0;
  const dots = [];
  const spawn = anywhere => ({
    x: Math.random() * w, y: anywhere ? Math.random() * h : h + 10,
    size: 3 + Math.random() * 8, speed: .08 + Math.random() * .3,
    phase: Math.random() * 6.28, alpha: .15 + Math.random() * .45
  });
  function size() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    w = innerWidth; h = innerHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // fewer particles on small screens
    const count = Math.round(Math.min(44, Math.max(16, w * h / 28000)));
    while (dots.length < count) dots.push(spawn(true));
    dots.length = count;
  }
  size();
  addEventListener('resize', size);

  // load counter in the corner
  const bar = intro.querySelector('.intro-bar');
  const pct = intro.querySelector('.intro-pct');
  const status = intro.querySelector('.intro-status');
  let shown = -1;

  let last = performance.now();
  function frame(now) {
    const dt = Math.min((now - last) / 16.7, 3);
    last = now;
    ctx.clearRect(0, 0, w, h);
    for (const p of dots) {
      p.y -= p.speed * dt;
      p.phase += .006 * dt;
      p.x += Math.sin(p.phase) * .15 * dt;
      if (p.y < -12) Object.assign(p, spawn(false));
      ctx.globalAlpha = p.alpha * (.6 + .4 * Math.sin(now / 1400 + p.phase * 3));
      ctx.drawImage(sprite, p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    if (start) {
      const k = Math.min(Math.max((now - start - 900) / 3500, 0), 1);
      const value = Math.round((1 - Math.pow(1 - k, 3)) * 100);
      if (value !== shown) {
        shown = value;
        bar.style.setProperty('--load', value / 100);
        pct.textContent = String(value).padStart(3, '0') + '%';
        if (value === 100) status.textContent = 'Ready';
      }
    }
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);

  // the screen stays black until the fonts are in (or 1.5s at most), then the timeline starts
  Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1500))]).then(() => {
    if (leaving) return;
    start = performance.now();
    intro.classList.add('is-playing');
    timer = setTimeout(leave, EXIT_AT);
  });

  // dissolve the scene, then slide the black strips apart to reveal the page
  function leave() {
    if (leaving) return;
    leaving = true;
    clearTimeout(timer);
    intro.classList.add('is-out');
    removeEventListener('keydown', onKey);
    // the page starts its own entrance as the strips part
    setTimeout(() => root.classList.remove('intro-hold'), 500);
    setTimeout(() => {
      cancelAnimationFrame(raf);
      removeEventListener('resize', size);
      intro.remove();
      root.classList.remove('intro-on');
    }, 2050);
  }

  // skip: the button, a click or tap anywhere, or Esc / Enter / Space
  intro.addEventListener('click', leave);
  function onKey(e) {
    if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); leave(); }
  }
  addEventListener('keydown', onKey);
})();
