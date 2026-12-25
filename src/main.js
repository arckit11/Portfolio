import '@fontsource-variable/archivo/wdth.css';
import '@fontsource-variable/instrument-sans';
import '@fontsource/caveat-brush';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/700.css';
import './style.css';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);
const $ = (q, el = document) => el.querySelector(q);
const $$ = (q, el = document) => [...el.querySelectorAll(q)];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const small = () => innerWidth <= 900;

/* ---------- page features, which work with or without the build ---------- */
let lenis;
if (!still) {
  lenis = new Lenis({ anchors: true });
  lenis.on('scroll', ScrollTrigger.update);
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
  ScrollTrigger.refresh();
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
let layer, agents = [], queue = [], done = 0, run = 0, finished = false;
const started = new Set();

const rect = (el) => { const r = el.getBoundingClientRect(); return { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height }; };
const rand = (a, b) => a + Math.random() * (b - a);
const wait = (s) => new Promise((r) => gsap.delayedCall(s, r));
const tween = (t, o) => new Promise((r) => gsap.to(t, { ...o, onComplete: r, onInterrupt: r }));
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

const fly = (a, x, y, duration = 0.28) => {
  a.x = clampX(x); a.y = y;
  return tween(a.el, { x: a.x, y: a.y, duration, ease: 'power3.inOut', overwrite: true });
};

function mark(el) {
  if (el.classList.contains('built')) return;
  el.classList.add('built');
  done++;
  $('#done').textContent = done;
  $('#prog').value = done / all.length;
}

async function type(a, el, id) {
  const text = el.textContent;
  const shown = document.createElement('span'), caret = document.createElement('span'), rest = document.createElement('span');
  rest.textContent = text;
  rest.style.visibility = 'hidden';
  el.textContent = '';
  el.append(shown, caret, rest);
  // the rest must stay invisible even though the element itself is now marked as built
  mark(el);
  a.el.classList.add('typing');
  const step = Math.max(1, Math.ceil(text.length / 24));
  for (let i = step; i < text.length + step && id === run; i += step) {
    shown.textContent = text.slice(0, i);
    rest.textContent = text.slice(i);
    const r = caret.getBoundingClientRect();
    gsap.set(a.el, { x: (a.x = r.left + scrollX - 6), y: (a.y = r.top + scrollY) });
    await wait(0.022);
  }
  el.textContent = text;
  a.el.classList.remove('typing');
}

async function count(el, id) {
  const [, n, suffix] = el.textContent.match(/^(\d+)(.*)$/);
  mark(el);
  const o = { v: 0 };
  await tween(o, { v: +n, duration: 0.7, onUpdate: () => { if (id === run) el.textContent = Math.round(o.v) + suffix; } });
  el.textContent = n + suffix;
}

async function build(a, el) {
  const id = run, kind = el.dataset.build;
  if (el.offsetParent === null && !el.closest('nav')) return mark(el); // not on this screen size, or filtered out
  const r = rect(el);
  if (r.w < 2) return mark(el);
  if (r.y + r.h < scrollY - 50) return mark(el); // scrolled past: just show it

  if (kind === 'word') {
    await fly(a, r.x, r.y);
    el.style.clipPath = 'inset(0 0 100% 0)';
    mark(el);
    const o = { v: 0 };
    await tween(o, { v: 100, duration: 0.9, ease: 'none', onUpdate: () => {
      el.style.clipPath = `inset(0 0 ${100 - o.v}% 0)`;
      gsap.set(a.el, { x: clampX(r.x + (r.w * o.v) / 100), y: r.y + (r.h * o.v) / 100 });
    } });
    el.style.clipPath = '';
    el.classList.add('lit');
    return;
  }

  await fly(a, r.x, r.y);
  if (id !== run) return;
  const box = document.createElement('div');
  box.className = `sel${kind === 'red' || kind === 'num' ? ' red' : ''}`;
  box.innerHTML = '<i></i><i></i><i></i><i></i><b></b>';
  layer.append(box);
  gsap.set(box, { x: r.x, y: r.y });
  const badge = box.lastChild, size = { w: 0, h: 0 };
  const helpers = kind === 'big' ? agents.filter((h) => !h.busy).slice(0, 3) : [];
  helpers.forEach((h, i) => { h.busy = true; fly(h, r.x + (i !== 1 ? r.w : 0), r.y + (i ? r.h : 0), 0.45); });
  await Promise.all([
    fly(a, r.x + r.w, r.y + r.h, 0.24),
    tween(size, { w: r.w, h: r.h, duration: 0.24, ease: 'power3.inOut', onUpdate: () => {
      box.style.width = `${size.w}px`;
      box.style.height = `${size.h}px`;
      badge.textContent = `${Math.round(size.w)} × ${Math.round(size.h)}`;
    } }),
  ]);
  if (kind !== 'red') box.classList.add('fill');
  await wait(0.08);
  box.remove();
  helpers.forEach((h) => { h.busy = false; });
  if (id !== run) return;

  if (kind === 'text' && !el.children.length) await type(a, el, id);
  else if (kind === 'num') await count(el, id);
  else {
    mark(el);
    if (kind === 'fade') gsap.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.6, clearProps: 'opacity' });
    if (el === compare) sweep();
  }
}

function pump() {
  while (queue.length) {
    const free = agents.filter((a) => !a.busy);
    if (!free.length) return;
    const el = queue.shift(), r = rect(el);
    const d = (a) => (a.x - r.x) ** 2 + (a.y - r.y) ** 2;
    const a = free.reduce((best, x) => (d(x) < d(best) ? x : best));
    a.busy = true;
    const id = run;
    build(a, el).finally(() => { a.busy = false; if (id === run) { pump(); check(); } });
  }
}

function start(section) {
  if (started.has(section) || finished) return;
  started.add(section);
  const max = small() ? 9 : 22;
  for (let i = 0; i < 2 && agents.length < max; i++) addAgent();
  queue.push(...$$('[data-build]', section).filter((el) => !el.classList.contains('built')));
  pump();
}

// idle agents hover near whatever is being built, or what is waiting on screen
function hover() {
  if (finished || !layer) return;
  const near = [...$$('.sel'), ...all.filter((el) => !el.classList.contains('built') && el.getClientRects().length)]
    .map(rect).filter((r) => r.y > scrollY - 40 && r.y < scrollY + innerHeight);
  agents.filter((a) => !a.busy).forEach((a) => {
    const off = a.y < scrollY || a.y > scrollY + innerHeight;
    if (!off && Math.random() > 0.35) return;
    const r = near.length ? near[Math.floor(Math.random() * near.length)] : { x: rand(0, innerWidth), y: scrollY + rand(80, innerHeight - 120), w: 0, h: 0 };
    fly(a, r.x + r.w * Math.random() + rand(-60, 60), r.y + r.h * Math.random() + rand(-40, 60), rand(0.6, 1.1));
  });
}

async function check() {
  if (finished || done < all.length) return;
  finished = true;
  const id = run, x = innerWidth / 2, y = scrollY + innerHeight / 2;
  await Promise.all(agents.map((a) => fly(a, x, y, 0.9)));
  if (id !== run) return;
  const last = agents[0];
  agents.slice(1).forEach((a) => a.el.remove());
  agents = [last];
  last.el.querySelectorAll('.arrow path, .trail path').forEach((p) => p.setAttribute('fill', '#fff'));
  last.el.querySelector('.arrow path').setAttribute('stroke', '#0e0e10');
  countAgents(1);
  $('#state').textContent = 'Live';
  $('#skip').hidden = true;
  gsap.to(last.el, { opacity: 0, delay: 2.5, duration: 0.6 });
}

function showAll() {
  run++;
  queue = [];
  finished = true;
  gsap.globalTimeline.getChildren().forEach((t) => t.progress?.(1));
  all.forEach(mark);
  document.documentElement.classList.remove('building');
  layer?.replaceChildren();
  agents = [];
  countAgents(0);
  $('#state').textContent = 'Live';
  $('#skip').hidden = true;
}

const sizeLayer = () => { if (layer) layer.style.height = `${document.body.scrollHeight}px`; };
new ResizeObserver(sizeLayer).observe(document.body);

let triggers = [];
function begin() {
  run++;
  triggers.forEach((t) => t.kill());
  queue = []; agents = []; done = 0; finished = false; started.clear();
  all.forEach((el) => el.classList.remove('built', 'lit'));
  layer?.remove();
  layer = document.createElement('div');
  layer.id = 'layer';
  layer.setAttribute('aria-hidden', 'true');
  document.body.append(layer);
  sizeLayer();
  document.documentElement.classList.add('building');
  $('.bar').hidden = false;
  $('#skip').hidden = false;
  $('#state').textContent = 'Building';
  $('#done').textContent = '0';
  $('#total').textContent = all.length;
  $('#prog').value = 0;
  for (let i = 0; i < (small() ? 8 : 18); i++) addAgent();
  triggers = $$('[data-section]').map((s) => ScrollTrigger.create({ trigger: s, start: 'clamp(top 80%)', onEnter: () => start(s) }));
  ScrollTrigger.refresh();
  // the hero is on screen from the start
  start($('.hero'));
  triggers.forEach((t) => { if (scrollY >= t.start) start(t.trigger); });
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
    const hero = started.size <= 1 && !finished && (queue.length || agents.some((a) => a.busy));
    const sweeping = +slide.value !== 55 && +slide.value !== 100;
    y += dt * (hero ? 0 : sweeping ? 12 : queue.length || agents.some((a) => a.busy) ? 110 : 190);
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
  if (new URLSearchParams(location.search).has('film')) film();
});
