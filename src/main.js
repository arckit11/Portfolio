import '@fontsource-variable/archivo/wdth.css';
import '@fontsource-variable/instrument-sans';
import '@fontsource/caveat-brush';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/700.css';
import './style.css';
import gsap from 'gsap';
import Lenis from 'lenis';

const $ = (q, el = document) => el.querySelector(q);
const $$ = (q, el = document) => [...el.querySelectorAll(q)];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const small = () => innerWidth <= 900;

/* ---------- page features, which work with or without the build ---------- */
let lenis;
if (!still) {
  lenis = new Lenis({ anchors: true });
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}

let filter = 'all';
function applyFilter() {
  const q = $('#search').value.trim().toLowerCase();
  let shown = 0;
  $$('.card').forEach((c) => {
    c.hidden = !((filter === 'all' || c.dataset.tags.split(' ').includes(filter)) && c.dataset.search.includes(q));
    if (!c.hidden) shown++;
  });
  $('#none').hidden = shown > 0;
  // once you filter or search, the cards stay built
  items.forEach((it) => { if (it.el.closest('.cards')) it.keep = true; });
}
$$('[data-filter]').forEach((b) => b.addEventListener('click', () => {
  filter = b.dataset.filter;
  $$('[data-filter]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  applyFilter();
}));
$('#search').addEventListener('input', applyFilter);

const shot = $('#shot'), base = shot.getAttribute('src').replace(/[^/]+$/, '');
$$('[data-shot]').forEach((b) => b.addEventListener('click', () => {
  shot.src = $('#shot-link').href = `${base}apiobserve-${b.dataset.shot}.webp`;
  shot.alt = b.dataset.alt;
  $$('[data-shot]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
}));

const compare = $('.compare'), slide = $('#slide');
const setSlide = (v) => { slide.value = v; compare.style.setProperty('--x', `${v}%`); };
let swept = false;
slide.addEventListener('input', () => { swept = true; setSlide(slide.value); });
setSlide(still ? 50 : 100);
function sweep() {
  if (swept || still) return;
  swept = true;
  const o = { v: 100 };
  gsap.timeline({ onUpdate: () => setSlide(o.v) }).to(o, { v: 0, duration: 0.8 }).to(o, { v: 100, duration: 2.2, ease: 'power1.inOut' }).to(o, { v: 55, duration: 0.8 });
}

/* ---------- the agents ---------- */
const COLOURS = ['#FFA94D', '#3BD9EC', '#A98BFF', '#FF7EB3', '#5EE6B0', '#FFD43B', '#FF8A80', '#7AA8FF'];
const ARROW = 'M2 2 20 10 12 12 9 20Z';
const all = $$('[data-build]');
let layer, agents = [], done = 0, frozen = false, direction = 0;
// 1 while you read, higher the faster you scroll, so the writing keeps up with you
let pace = 1, speed = 0, lastY = 0, age = 0;

// p runs from 0 (not there) to 1 (finished) and follows your scroll position both ways
const items = all.map((el) => {
  const kind = el.dataset.build, typed = kind === 'text' && !el.children.length;
  const full = typed || kind === 'num' ? el.textContent : '';
  const seconds = typed ? Math.min(3, Math.max(0.7, full.length / 45)) / 0.75 : { num: 1.6, word: 1.4, fade: 1 }[kind] ?? 0.8;
  const hero = !!el.closest('.hero');
  return { el, kind, typed, full, seconds, hero, delay: 0, p: 0, keep: false, box: null, parts: null, agent: null };
});
items.filter((it) => it.hero).forEach((it, i) => { it.delay = i * 0.07; });

const rand = (a, b) => a + Math.random() * (b - a);
const tween = (t, o) => gsap.to(t, o);
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const clampX = (x) => Math.max(4, Math.min(document.documentElement.clientWidth - 30, x));

const countAgents = (n) => { $('#agents').textContent = n; $('#noun').textContent = n === 1 ? 'agent' : 'agents'; };

function addAgent() {
  const el = document.createElement('div');
  el.className = 'cursor';
  const c = COLOURS[agents.length % COLOURS.length];
  const arrow = (cls) => `<svg class="${cls}" width="22" height="22" viewBox="0 0 22 22"><path d="${ARROW}" fill="${c}" stroke="#fff" stroke-width="1.4" stroke-linejoin="round"/></svg>`;
  el.innerHTML = arrow('trail') + arrow('arrow') + '<svg class="beam" width="12" height="22" viewBox="0 0 12 22"><path d="M2 2h8M6 2v18M2 20h8" stroke="#fff" stroke-width="2" fill="none"/></svg>';
  layer.append(el);
  const a = { el, busy: false, x: rand(0, innerWidth), y: scrollY + (Math.random() < 0.5 ? -40 : innerHeight + 40) };
  gsap.set(el, { x: a.x, y: a.y });
  agents.push(a);
  countAgents(agents.length);
}

const fly = (a, x, y, duration) => {
  a.x = clampX(x); a.y = y;
  tween(a.el, { x: a.x, y: a.y, duration, ease: 'power3.inOut', overwrite: true });
};

function mark(it, on) {
  if (it.el.classList.contains('built') === on) return;
  it.el.classList.toggle('built', on);
  done += on ? 1 : -1;
  $('#done').textContent = done;
  $('#prog').value = done / all.length;
}

function outline(it, r, grown) {
  if (!it.box) {
    it.box = document.createElement('div');
    it.box.className = `sel${it.kind === 'red' || it.kind === 'num' ? ' red' : ''}`;
    it.box.innerHTML = '<i></i><i></i><i></i><i></i><b></b>';
    layer.append(it.box);
  }
  const w = r.width * grown, h = r.height * grown;
  Object.assign(it.box.style, { transform: `translate(${r.left + scrollX}px, ${r.top + scrollY}px)`, width: `${w}px`, height: `${h}px` });
  it.box.classList.toggle('fill', grown > 0.9 && it.kind !== 'red' && it.kind !== 'num');
  it.box.lastChild.textContent = `${Math.round(w)} × ${Math.round(h)}`;
  return [r.left + scrollX + w, r.top + scrollY + h];
}
const unbox = (it) => { it.box?.remove(); it.box = null; };

function restore(it) {
  if (it.full) it.el.textContent = it.full;
  it.parts = null;
  it.el.style.opacity = '';
  it.el.style.clipPath = '';
}

// draws one thing at its current p, and says where its cursor should be
function draw(it, r) {
  const { el, p } = it;
  if (p <= 0 || p >= 1) {
    restore(it);
    unbox(it);
    mark(it, p >= 1);
    el.classList.toggle('lit', p >= 1 && it.kind === 'word');
    if (p >= 1 && el === compare) sweep();
    return null;
  }
  const x = r.left + scrollX, y = r.top + scrollY;
  if (it.kind === 'word') {
    el.classList.remove('lit');
    mark(it, true);
    el.style.clipPath = `inset(0 0 ${100 - p * 100}% 0)`;
    return [x + r.width * p, y + r.height * p];
  }
  const slow = it.typed || it.kind === 'num' || it.kind === 'fade';
  const first = slow ? 0.25 : 0.75; // the part spent drawing the outline
  if (p < first) {
    restore(it);
    mark(it, false);
    return outline(it, r, p / first);
  }
  unbox(it);
  mark(it, true);
  const q = (p - first) / (1 - first);
  if (it.typed) {
    if (!it.parts) {
      const [shown, caret, rest] = it.parts = [0, 1, 2].map(() => document.createElement('span'));
      rest.style.visibility = 'hidden';
      el.textContent = '';
      el.append(shown, caret, rest);
    }
    const [shown, caret, rest] = it.parts, n = Math.round(q * it.full.length);
    shown.textContent = it.full.slice(0, n);
    rest.textContent = it.full.slice(n);
    const c = caret.getBoundingClientRect();
    return [c.left + scrollX - 6, c.top + scrollY];
  }
  if (it.kind === 'num') {
    const [, n, suffix] = it.full.match(/^(\d+)(.*)$/);
    el.textContent = Math.round(q * n) + suffix;
  } else if (it.kind === 'fade') el.style.opacity = q;
  return [x + r.width * q, y + r.height];
}

// how far along a thing should be: 0 as it enters the bottom of the screen, 1 a little higher up
function goal(it, r, bottom) {
  if (frozen || it.hero || it.keep || (!r.width && !r.height)) return 1;
  const top = r.top + scrollY;
  const end = Math.min(top - innerHeight * 0.7, bottom);
  const begin = Math.min(top - innerHeight * 0.97, end - 80);
  return clamp01((scrollY - begin) / (end - begin));
}

function frame(_, delta) {
  if (!layer) return;
  const dt = Math.min(0.1, delta / 1000);
  age += dt;
  speed = Math.max(Math.abs(scrollY - lastY) / dt || 0, speed * 0.85);
  lastY = scrollY;
  pace = Math.min(6, 1 + speed / 500);
  const bottom = document.documentElement.scrollHeight - innerHeight;
  const rects = items.map((it) => it.el.getBoundingClientRect()); // read everything first, then draw
  const working = [];
  direction = 0;
  items.forEach((it, i) => {
    const r = rects[i], g = goal(it, r, bottom);
    const away = (!r.width && !r.height) || r.bottom < 0 || r.top > innerHeight;
    if (g === it.p && (g === 0 || g === 1)) return;
    if (it.hero && age < it.delay) return;
    const step = (dt * pace * (g < it.p ? 1.5 : 1)) / it.seconds;
    const next = away || frozen ? g : it.p + Math.max(-step, Math.min(step, g - it.p));
    if (next !== it.p) direction = Math.sign(next - it.p);
    it.p = next;
    const at = draw(it, r);
    if (at) working.push({ it, at });
    else if (it.agent) { it.agent.busy = false; it.agent = null; }
  });

  const k = 1 - Math.exp(-dt * 14);
  working.forEach(({ it, at: [x, y] }) => {
    if (!it.agent) {
      const free = agents.filter((a) => !a.busy);
      if (!free.length) return;
      const d = (a) => (a.x - x) ** 2 + (a.y - y) ** 2;
      it.agent = free.reduce((best, a) => (d(a) < d(best) ? a : best));
      it.agent.busy = true;
      gsap.killTweensOf(it.agent.el);
    }
    const a = it.agent;
    a.x += (clampX(x) - a.x) * k;
    a.y += (y - a.y) * k;
    a.el.classList.toggle('typing', it.typed && it.p >= 0.25);
    gsap.set(a.el, { x: a.x, y: a.y });
  });
  agents.forEach((a) => { if (!a.busy) a.el.classList.remove('typing'); });

  const complete = done === all.length;
  layer.classList.toggle('done', complete);
  countAgents(complete ? 0 : agents.length);
  $('#state').textContent = direction > 0 ? 'Building' : direction < 0 ? 'Reversing' : complete ? 'Live' : 'Scroll to build';
  $('#skip').hidden = frozen;
}

// idle agents hover near what is still waiting on screen
function hover() {
  if (!layer || done === all.length) return;
  const near = all.filter((el) => !el.classList.contains('built') && el.getClientRects().length)
    .map((el) => el.getBoundingClientRect()).filter((r) => r.top > -40 && r.top < innerHeight);
  agents.filter((a) => !a.busy).forEach((a) => {
    const off = a.y < scrollY || a.y > scrollY + innerHeight;
    if (!off && Math.random() > 0.35) return;
    const r = near.length ? near[Math.floor(Math.random() * near.length)] : { left: rand(0, innerWidth), top: rand(80, innerHeight - 120), width: 0, height: 0 };
    fly(a, r.left + r.width * Math.random() + rand(-60, 60), r.top + scrollY + r.height * Math.random() + rand(-40, 60), rand(0.6, 1.1));
  });
}

function showAll() {
  frozen = true;
}

const sizeLayer = () => { if (layer) layer.style.height = `${document.body.scrollHeight}px`; };
new ResizeObserver(sizeLayer).observe(document.body);

function begin() {
  items.forEach((it) => { it.p = 0; it.agent = null; it.box = null; restore(it); it.el.classList.remove('built', 'lit'); });
  layer?.remove();
  layer = document.createElement('div');
  layer.id = 'layer';
  layer.setAttribute('aria-hidden', 'true');
  document.body.append(layer);
  sizeLayer();
  document.documentElement.classList.add('building');
  agents = []; done = 0; frozen = false; age = 0; speed = 0; lastY = scrollY;
  $('.bar').hidden = false;
  $('#done').textContent = '0';
  $('#total').textContent = all.length;
  $('#prog').value = 0;
  for (let i = 0; i < (small() ? 9 : 22); i++) addAgent();
}

/* ---------- self-scroll: add ?film to the address, or press F ---------- */
let filming = false;
function film() {
  if (filming || still) return;
  filming = true;
  document.body.classList.add('film');
  let y = scrollY, last;
  const step = (now) => {
    if (!filming) return;
    const dt = Math.min(0.05, (now - (last ?? now)) / 1000);
    last = now;
    const hero = y < 10 && direction !== 0;
    const sweeping = +slide.value !== 55 && +slide.value !== 100;
    y += dt * (hero ? 0 : sweeping ? 12 : direction ? 110 : 190);
    lenis.scrollTo(y, { immediate: true });
    if (y < document.body.scrollHeight - innerHeight) requestAnimationFrame(step);
    else { filming = false; document.body.classList.remove('film'); }
  };
  requestAnimationFrame(step);
}
const stopFilm = () => { filming = false; document.body.classList.remove('film'); };
['wheel', 'touchstart', 'mousedown'].forEach((e) => addEventListener(e, stopFilm, { passive: true }));
addEventListener('keydown', (e) => {
  if (e.target.matches('input') || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key.toLowerCase() === 'f') filming ? stopFilm() : film();
  if (e.key === 'Escape') stopFilm();
});

$('#skip').addEventListener('click', showAll);
$$('[data-replay]').forEach((b) => b.addEventListener('click', () => {
  if (still) return;
  lenis.scrollTo(0, { immediate: true });
  requestAnimationFrame(begin);
}));

document.fonts.ready.then(() => {
  if (still) return;
  begin();
  setInterval(hover, 600);
  gsap.ticker.add(frame);
  if (new URLSearchParams(location.search).has('film')) film();
});
