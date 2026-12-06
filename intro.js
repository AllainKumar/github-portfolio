// ===== Cinematic entrance: only runs when the head script added html.intro-on =====
(() => {
  const root = document.documentElement;
  const intro = document.getElementById('intro');
  if (!intro) return;
  if (!root.classList.contains('intro-on')) { intro.remove(); return; }
  try { sessionStorage.setItem('ak-intro', '1'); } catch (e) {}

  const EXIT_AT = 5600; // ms into the timeline (matches the delays in intro.css)
  // ms after the exit starts (matches the .is-out delays in intro.css)
  const SHATTER = 800, REVEAL = 1450, DONE = 3200;
  let start = 0, raf = 0, timer = 0, leaving = false, outAt = 0;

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

  // the name breaking into small digital fragments that drift off, left to right
  let shards = null, crisp = null, shatterAt = 0;
  function shatter() {
    const letters = [...name.querySelectorAll('.intro-char i')].map(el => [el, el.getBoundingClientRect()]);
    const pad = 40;
    const x0 = Math.floor(Math.min(...letters.map(([, r]) => r.left))) - pad;
    const y0 = Math.floor(Math.min(...letters.map(([, r]) => r.top))) - pad;
    const rw = Math.ceil(Math.max(...letters.map(([, r]) => r.right))) + pad - x0;
    const rh = Math.ceil(Math.max(...letters.map(([, r]) => r.bottom))) + pad - y0;
    // redraw the name on its own canvas, letter by letter, exactly where it sits on screen
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const off = document.createElement('canvas');
    off.width = rw * dpr; off.height = rh * dpr;
    const o = off.getContext('2d', { willReadFrequently: true });
    o.scale(dpr, dpr);
    o.fillStyle = '#ece8e4';
    for (const [el, r] of letters) {
      const cs = getComputedStyle(el);
      const fs = parseFloat(cs.fontSize);
      o.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      const m = o.measureText(el.textContent);
      const asc = m.fontBoundingBoxAscent || fs * .8, desc = m.fontBoundingBoxDescent || fs * .2;
      o.fillText(el.textContent, r.left - x0, r.top - y0 + (r.height - asc - desc) / 2 + asc);
    }
    // sample it into small squares; each one waits its turn based on how far right it is
    const step = Math.max(2, Math.round(parseFloat(getComputedStyle(name).fontSize) / 26));
    const data = o.getImageData(0, 0, off.width, off.height).data;
    shards = { step, white: [], red: [] };
    for (let y = 0; y < rh - step / 2; y += step) {
      for (let x = 0; x < rw - step / 2; x += step) {
        const i = ((Math.floor((y + step / 2) * dpr) * off.width) + Math.floor((x + step / 2) * dpr)) * 4 + 3;
        if (data[i] < 110) continue;
        (Math.random() < .15 ? shards.red : shards.white).push({
          x: x0 + x, y: y0 + y,
          delay: (x - pad) / (rw - pad * 2) * 650 + Math.random() * 260,
          dx: 30 + Math.random() * 120, dy: -(8 + Math.random() * 46)
        });
      }
    }
    crisp = { img: off, x0, y0, rw, rh, pad };
    shatterAt = performance.now();
    intro.classList.add('is-shattered');
  }
  function drawShards(now) {
    const t = now - shatterAt, s = shards.step;
    // the part of the name that hasn't started breaking up yet stays crisp
    const edge = Math.min(Math.max(t / 650, 0), 1) * (crisp.rw - crisp.pad * 2) + crisp.pad;
    if (edge < crisp.rw - crisp.pad) {
      const sx = edge * crisp.img.width / crisp.rw;
      ctx.globalAlpha = 1;
      // same soft crimson glow as the real name
      ctx.shadowColor = 'rgba(239, 35, 60, .22)';
      ctx.shadowBlur = 34;
      ctx.drawImage(crisp.img, sx, 0, crisp.img.width - sx, crisp.img.height,
        crisp.x0 + edge, crisp.y0, crisp.rw - edge, crisp.rh);
      ctx.shadowBlur = 0;
    }
    for (const [list, color] of [[shards.white, '#ece8e4'], [shards.red, '#ef233c']]) {
      ctx.fillStyle = color;
      for (const b of list) {
        if (b.x >= crisp.x0 + edge) continue; // still covered by the crisp part
        const k = (t - b.delay) / 1100;
        if (k >= 1) continue;
        if (k <= 0) { ctx.globalAlpha = 1; ctx.fillRect(b.x, b.y, s, s); continue; }
        const e = 1 - Math.pow(1 - k, 3);
        ctx.globalAlpha = (1 - k) * (1 - k);
        // positions snap to the grid so the drift reads as digital
        ctx.fillRect(Math.round((b.x + b.dx * e) / s) * s, Math.round((b.y + b.dy * e) / s) * s, s * (1 - k * .4), s * (1 - k * .4));
      }
    }
  }

  let last = performance.now();
  function frame(now) {
    const dt = Math.min((now - last) / 16.7, 3);
    last = now;
    ctx.clearRect(0, 0, w, h);
    // during the exit the particles get pulled sideways, stretch and fade
    const pull = outAt ? Math.min(Math.max((now - outAt - 450) / 1600, 0), 1) : 0;
    for (const p of dots) {
      p.y -= p.speed * dt;
      p.phase += .006 * dt;
      p.x += Math.sin(p.phase) * .15 * dt + pull * pull * (2 + p.speed * 8) * dt;
      if (p.y < -12) Object.assign(p, spawn(false));
      ctx.globalAlpha = p.alpha * (.6 + .4 * Math.sin(now / 1400 + p.phase * 3)) * (1 - pull);
      const sw = p.size * (1 + pull * 5), sh = p.size * (1 - pull * .5);
      ctx.drawImage(sprite, p.x - sw / 2, p.y - sh / 2, sw, sh);
    }
    if (shards) drawShards(now);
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

  // dim, sweep, glitch, break the name apart, then open the mask onto the page
  function leave() {
    if (leaving) return;
    leaving = true;
    clearTimeout(timer);
    outAt = performance.now();
    intro.classList.add('is-out');
    removeEventListener('keydown', onKey);
    // the name only breaks into fragments once all its letters are up; earlier it just blurs away
    if (start && outAt - start > 3300) setTimeout(shatter, SHATTER);
    else intro.classList.add('is-soft');
    // the page starts its own entrance, emerging from the dark as the mask opens
    setTimeout(() => {
      intro.classList.add('is-open');
      root.classList.remove('intro-hold');
      root.classList.add('intro-reveal');
    }, REVEAL);
    setTimeout(() => {
      cancelAnimationFrame(raf);
      removeEventListener('resize', size);
      intro.remove();
      root.classList.remove('intro-on');
    }, DONE);
    // (kept until the page has finished emerging)
    setTimeout(() => root.classList.remove('intro-reveal'), REVEAL + 2600);
  }

  // skip: the button, a click or tap anywhere, or Esc / Enter / Space
  intro.addEventListener('click', leave);
  function onKey(e) {
    if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); leave(); }
  }
  addEventListener('keydown', onKey);
})();
