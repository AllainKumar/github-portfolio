// ===== Gateway: Portfolio / Projects switch =====
const toggle = document.getElementById('gwToggle');
const tabs = [...toggle.querySelectorAll('[role="tab"]')];
const desc = document.getElementById('gwDesc');
const enter = document.getElementById('gwEnter');
const enterLabel = document.getElementById('gwEnterLabel');
const modes = document.querySelector('.gw-modes');

// size the card area to the set that's showing (the two sets have different card counts)
function fitModes() {
  modes.style.height = document.getElementById('mode-' + toggle.dataset.mode).offsetHeight + 'px';
}

function setMode(mode, focus) {
  const panel = document.getElementById('mode-' + mode);
  if (!panel || toggle.dataset.mode === mode) return;
  toggle.dataset.mode = mode;
  tabs.forEach(tab => {
    const on = tab.dataset.mode === mode;
    tab.setAttribute('aria-selected', on);
    tab.tabIndex = on ? 0 : -1;
    if (on && focus) tab.focus();
  });
  // bring the new set back into the layout first so its cards can transition in,
  // and drop the old one out of the layout once it has faded
  const panels = document.querySelectorAll('.gw-cards');
  panel.classList.remove('is-gone');
  void panel.offsetWidth;
  panels.forEach(p => p.classList.toggle('is-active', p === panel));
  fitModes();
  setTimeout(() => panels.forEach(p => {
    if (!p.classList.contains('is-active')) p.classList.add('is-gone');
  }), 450);

  // fade the description and button text out, swap them, fade back in
  desc.classList.add('is-swapping');
  enter.classList.add('is-swapping');
  setTimeout(() => {
    desc.textContent = panel.dataset.desc;
    enterLabel.textContent = panel.dataset.label;
    enter.href = panel.dataset.enter;
    desc.classList.remove('is-swapping');
    enter.classList.remove('is-swapping');
  }, 250);

  history.replaceState(null, '', mode === 'projects' ? '#projects' : location.pathname);
}

tabs.forEach(tab => tab.addEventListener('click', () => setMode(tab.dataset.mode)));
// arrow keys move between the two tabs
toggle.addEventListener('keydown', e => {
  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
  e.preventDefault();
  setMode(toggle.dataset.mode === 'portfolio' ? 'projects' : 'portfolio', true);
});

// index.html#projects opens straight into Projects mode
if (location.hash === '#projects') setMode('projects');
fitModes();
addEventListener('resize', fitModes);
document.fonts.ready.then(fitModes);

// background stars drift sideways with the mouse
const bgFx = document.getElementById('bgFx');
addEventListener('pointermove', e => {
  bgFx.style.setProperty('--p', (e.clientX / innerWidth).toFixed(4));
}, { passive: true });
