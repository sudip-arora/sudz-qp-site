/*
  Highlights listing (D185, docs/functional/qp-highlights.md section 7).
  A 3D carousel of destination covers over a gradient that follows the centred cover.
  Adapted from "Infinite Gradient 3D Carousel" by Clément Grellier (MIT licence, copyright Clément Grellier, see listing-LICENSE.txt):
  the cards come from the page's #listing-data block, in a new random order on every load; GSAP is replaced by small tweens; a tap on the centred card
  opens its destination and a tap on a side card first moves it to the centre; the plain list in the page is the fallback.
*/

const FRICTION = 0.9;        // velocity decay per frame at 60 fps
const WHEEL_SENS = 0.6;
const GAP = 28;              // px between cards
const MIN_SCALE = 0.92;
const SCALE_RANGE = 0.1;
const TAP_MOVE = 8;          // px: a tap moves less than this ...
const TAP_TIME = 300;        // ms: ... and lifts within this
const MIN_CARDS = 6;         // fewer destinations are repeated so the loop never shows a card popping in

const root = document.documentElement;
const lift = () => root.classList.remove('ls-wait');

const NARROW = window.innerWidth < 700;
const MAX_ROTATION = NARROW ? 14 : 28;
const MAX_DEPTH = NARROW ? 70 : 140;

const mod = (n, m) => ((n % m) + m) % m;
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const easeOut = (t) => 1 - Math.pow(1 - t, 3);

/** Runs onUpdate(eased 0..1) over duration ms; returns a function that stops it. */
function tween(duration, onUpdate, onDone) {
  const start = performance.now();
  let id = requestAnimationFrame(function frame(now) {
    const t = clamp((now - start) / duration, 0, 1);
    onUpdate(easeOut(t));
    if (t < 1) id = requestAnimationFrame(frame);
    else if (onDone) onDone();
  });
  return () => cancelAnimationFrame(id);
}

function readDestinations() {
  const block = document.getElementById('listing-data');
  if (!block) return [];
  try {
    const list = JSON.parse(block.textContent || '[]');
    return list.filter((d) => d && d.name && d.cover && d.href);
  } catch {
    return [];
  }
}

function shuffled(list) {
  const copy = list.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// ---- colours of a cover, for the background -------------------------------------------------------------------------------------------------

function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h;
  if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return [(h / 6) * 360, s, l];
}

function hslToRgb(h, s, l) {
  h = (((h % 360) + 360) % 360) / 360;
  if (s === 0) return [Math.round(l * 255), Math.round(l * 255), Math.round(l * 255)];
  const hue = (p, q, t) => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return [hue(p, q, h + 1 / 3), hue(p, q, h), hue(p, q, h - 1 / 3)].map((v) => Math.round(v * 255));
}

function fallbackColors(index) {
  const h = (index * 37) % 360;
  return { c1: hslToRgb(h, 0.65, 0.52), c2: hslToRgb(h, 0.65, 0.72) };
}

/** Two dominant colours of a loaded image: a hue x saturation histogram of a 48 px copy. Needs a CORS-readable image; otherwise the fallback is used. */
function extractColors(img, index) {
  try {
    const MAX = 48;
    const ratio = img.naturalWidth / img.naturalHeight || 1;
    const tw = ratio >= 1 ? MAX : Math.max(16, Math.round(MAX * ratio));
    const th = ratio >= 1 ? Math.max(16, Math.round(MAX / ratio)) : MAX;
    const canvas = document.createElement('canvas');
    canvas.width = tw;
    canvas.height = th;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0, tw, th);
    const data = ctx.getImageData(0, 0, tw, th).data;

    const H = 36, S = 5, SIZE = H * S;
    const w = new Float32Array(SIZE), rs = new Float32Array(SIZE), gs = new Float32Array(SIZE), bs = new Float32Array(SIZE);
    for (let i = 0; i < data.length; i += 4) {
      const a = data[i + 3] / 255;
      if (a < 0.05) continue;
      const [h, s, l] = rgbToHsl(data[i], data[i + 1], data[i + 2]);
      if (l < 0.1 || l > 0.92 || s < 0.08) continue;
      const weight = a * s * s * (1 - Math.abs(l - 0.5) * 0.6);
      const bin = clamp(Math.floor((h / 360) * H), 0, H - 1) * S + clamp(Math.floor(s * S), 0, S - 1);
      w[bin] += weight; rs[bin] += data[i] * weight; gs[bin] += data[i + 1] * weight; bs[bin] += data[i + 2] * weight;
    }

    let p = -1, pw = 0;
    for (let i = 0; i < SIZE; i++) if (w[i] > pw) { pw = w[i]; p = i; }
    if (p < 0) return fallbackColors(index);
    const pHue = Math.floor(p / S) * (360 / H);
    let q = -1, qw = 0;
    for (let i = 0; i < SIZE; i++) {
      if (w[i] <= 0) continue;
      const hue = Math.floor(i / S) * (360 / H);
      const dh = Math.min(Math.abs(hue - pHue), 360 - Math.abs(hue - pHue));
      if (dh >= 25 && w[i] > qw) { qw = w[i]; q = i; }
    }
    const avg = (i) => [rs[i] / (w[i] || 1e-6), gs[i] / (w[i] || 1e-6), bs[i] / (w[i] || 1e-6)].map(Math.round);
    const [h1, s1raw] = rgbToHsl(...avg(p));
    const s1 = clamp(s1raw * 1.15, 0.45, 1);
    const c1 = hslToRgb(h1, s1, 0.5);
    let c2;
    if (q >= 0 && qw >= pw * 0.6) {
      const [h2, s2raw] = rgbToHsl(...avg(q));
      c2 = hslToRgb(h2, clamp(s2raw * 1.05, 0.45, 1), 0.72);
    } else {
      c2 = hslToRgb(h1, s1, 0.72);
    }
    return { c1, c2 };
  } catch {
    return fallbackColors(index);
  }
}

// ---- the carousel ---------------------------------------------------------------------------------------------------------------------------

function start(destinations) {
  const main = document.getElementById('listing');

  // Few destinations are repeated so the loop has enough cards; the repeats are links for the mouse and touch only.
  const repeats = Math.max(1, Math.ceil(MIN_CARDS / destinations.length));
  const order = shuffled(destinations);
  const entries = [];
  for (let r = 0; r < repeats; r++) order.forEach((d, i) => entries.push({ d, index: i, clone: r > 0 }));

  const stage = document.createElement('div');
  stage.className = 'ls-stage';
  stage.innerHTML = '<canvas class="ls-bg" aria-hidden="true"></canvas><div class="ls-cards" aria-label="Destinations"></div>';
  main.appendChild(stage);
  const bg = stage.querySelector('.ls-bg');
  const cardsRoot = stage.querySelector('.ls-cards');
  const bgCtx = bg.getContext('2d', { alpha: false });
  if (!bgCtx) throw new Error('no canvas');

  const items = entries.map((entry, i) => {
    const card = document.createElement('article');
    card.className = 'ls-card';
    const link = document.createElement('a');
    link.className = 'ls-card__link';
    link.href = entry.d.href;
    link.draggable = false;
    if (entry.clone) { link.tabIndex = -1; card.setAttribute('aria-hidden', 'true'); }
    link.setAttribute('aria-label', entry.d.visited ? `${entry.d.name}, ${entry.d.visited}` : entry.d.name);
    const img = new Image();
    img.className = 'ls-card__img';
    img.alt = '';
    img.decoding = 'async';
    img.draggable = false;
    img.src = entry.d.cover;
    link.appendChild(img);
    const cap = document.createElement('div');
    cap.className = 'ls-card__cap';
    const name = document.createElement('strong');
    name.textContent = entry.d.name;
    cap.appendChild(name);
    if (entry.d.visited) {
      const when = document.createElement('span');
      when.textContent = entry.d.visited;
      cap.appendChild(when);
    }
    card.append(link, cap);
    cardsRoot.appendChild(card);
    return { el: card, cap, img, x: 0, href: entry.d.href, index: entry.index, i };
  });

  let CARD_W = 300, STEP = CARD_W + GAP, TRACK = 0, SCROLL_X = 0, VW_HALF = window.innerWidth / 2;
  let vX = 0, activeIndex = -1, dragging = false, glide = null, entering = true;
  let lastX = 0, lastT = 0, lastDelta = 0, tapX = 0, tapY = 0, tapT = 0;
  let rafId = null, bgRafId = null, lastBg = 0, bgFastUntil = 0;
  const gradCurrent = { r1: 240, g1: 240, b1: 240, r2: 235, g2: 235, b2: 235 };
  const palette = new Map(); // destination href -> { c1, c2 }

  function measure() {
    const r = items[0].el.getBoundingClientRect();
    CARD_W = r.width || CARD_W;
    STEP = CARD_W + GAP;
    TRACK = items.length * STEP;
    items.forEach((it, i) => { it.x = i * STEP; });
    VW_HALF = window.innerWidth / 2;
  }

  function transformFor(pos) {
    const norm = clamp(pos / VW_HALF, -1, 1);
    const inv = 1 - Math.abs(norm);
    return {
      norm,
      transform: `translate3d(${pos - CARD_W / 2}px,-50%,${inv * MAX_DEPTH}px) rotateY(${-norm * MAX_ROTATION}deg) scale(${MIN_SCALE + inv * SCALE_RANGE})`,
      z: inv * MAX_DEPTH,
    };
  }

  function wrapped(it) {
    let pos = it.x - SCROLL_X;
    if (pos < -TRACK / 2) pos += TRACK;
    if (pos > TRACK / 2) pos -= TRACK;
    return pos;
  }

  function render() {
    let closest = -1, closestDist = Infinity;
    const positions = items.map((it, i) => {
      const pos = wrapped(it);
      if (Math.abs(pos) < closestDist) { closestDist = Math.abs(pos); closest = i; }
      return pos;
    });
    const prev = (closest - 1 + items.length) % items.length;
    const next = (closest + 1) % items.length;
    items.forEach((it, i) => {
      const { norm, transform, z } = transformFor(positions[i]);
      it.el.style.transform = transform;
      it.el.style.zIndex = String(1000 + Math.round(z));
      it.cap.style.opacity = Math.max(0, 1 - (Math.abs(positions[i]) / STEP) * 1.6).toFixed(2);
      const core = i === closest || i === prev || i === next;
      it.el.style.filter = `blur(${(core ? 0 : 2 * Math.pow(Math.abs(norm), 1.1)).toFixed(2)}px)`;
    });
    if (closest !== activeIndex) setActive(closest);
  }

  function setActive(i) {
    activeIndex = i;
    const pal = palette.get(items[i].href) || fallbackColors(items[i].index);
    bgFastUntil = performance.now() + 800;
    const from = { ...gradCurrent };
    if (glideBg) glideBg();
    glideBg = tween(450, (t) => {
      gradCurrent.r1 = from.r1 + (pal.c1[0] - from.r1) * t; gradCurrent.g1 = from.g1 + (pal.c1[1] - from.g1) * t; gradCurrent.b1 = from.b1 + (pal.c1[2] - from.b1) * t;
      gradCurrent.r2 = from.r2 + (pal.c2[0] - from.r2) * t; gradCurrent.g2 = from.g2 + (pal.c2[1] - from.g2) * t; gradCurrent.b2 = from.b2 + (pal.c2[2] - from.b2) * t;
    });
  }
  let glideBg = null;

  function tick(now) {
    const dt = lastT2 ? (now - lastT2) / 1000 : 0;
    lastT2 = now;
    SCROLL_X = mod(SCROLL_X + vX * dt, TRACK);
    vX *= Math.pow(FRICTION, dt * 60);
    if (Math.abs(vX) < 0.02) vX = 0;
    render();
    rafId = requestAnimationFrame(tick);
  }
  let lastT2 = 0;

  function resizeBg() {
    const dpr = clamp(window.devicePixelRatio || 1, 1, 2);
    const w = bg.clientWidth, h = bg.clientHeight;
    if (bg.width !== Math.floor(w * dpr) || bg.height !== Math.floor(h * dpr)) {
      bg.width = Math.floor(w * dpr);
      bg.height = Math.floor(h * dpr);
      bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }

  function drawBg(now) {
    bgRafId = requestAnimationFrame(drawBg);
    if (now - lastBg < (now < bgFastUntil ? 16 : 33)) return;
    lastBg = now;
    resizeBg();
    const w = bg.clientWidth, h = bg.clientHeight;
    bgCtx.fillStyle = '#f6f7f9';
    bgCtx.fillRect(0, 0, w, h);
    const time = now * 0.0002, cx = w / 2, cy = h / 2;
    const a1 = Math.min(w, h) * 0.35, a2 = Math.min(w, h) * 0.28;
    const spots = [
      [cx + Math.cos(time) * a1, cy + Math.sin(time * 0.8) * a1 * 0.4, Math.max(w, h) * 0.75, `${gradCurrent.r1},${gradCurrent.g1},${gradCurrent.b1}`, 0.85],
      [cx + Math.cos(-time * 0.9 + 1.2) * a2, cy + Math.sin(-time * 0.7 + 0.7) * a2 * 0.5, Math.max(w, h) * 0.65, `${gradCurrent.r2},${gradCurrent.g2},${gradCurrent.b2}`, 0.7],
    ];
    for (const [x, y, r, rgb, alpha] of spots) {
      const g = bgCtx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(${rgb.split(',').map((v) => Math.round(Number(v))).join(',')},${alpha})`);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      bgCtx.fillStyle = g;
      bgCtx.fillRect(0, 0, w, h);
    }
  }

  function startLoops() {
    stopLoops();
    lastT2 = 0;
    rafId = requestAnimationFrame(tick);
    bgRafId = requestAnimationFrame(drawBg);
  }
  function stopLoops() {
    if (rafId) cancelAnimationFrame(rafId);
    if (bgRafId) cancelAnimationFrame(bgRafId);
    rafId = bgRafId = null;
  }

  // ---- input: wheel, drag, tap -------------------------------------------------------------------------------------------------------------

  function goTo(pos) {
    if (glide) glide();
    const base = SCROLL_X;
    vX = 0;
    glide = tween(600, (t) => { SCROLL_X = mod(base + pos * t, TRACK); });
  }

  // A tap on the centred card opens its destination; a tap on a side card moves it to the centre first (D185 (7)). Tilted cards are not found by the
  // browser's own hit test, so the card is the one whose box holds the point, the one nearest the centre when boxes overlap.
  function handleTap(x, y) {
    let hit = -1, best = Infinity;
    items.forEach((it, k) => {
      const b = it.el.getBoundingClientRect();
      if (x < b.left || x > b.right || y < b.top || y > b.bottom) return;
      const d = Math.abs(b.left + b.width / 2 - window.innerWidth / 2);
      if (d < best) { best = d; hit = k; }
    });
    if (hit < 0) return;
    const pos = wrapped(items[hit]);
    if (Math.abs(pos) < STEP * 0.35) window.location.href = items[hit].href;
    else goTo(pos);
  }

  stage.addEventListener('wheel', (e) => {
    if (entering) return;
    e.preventDefault();
    vX += (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * WHEEL_SENS * 20;
  }, { passive: false });

  stage.addEventListener('dragstart', (e) => e.preventDefault());

  stage.addEventListener('pointerdown', (e) => {
    if (entering) return;
    dragging = true;
    lastX = e.clientX; lastT = performance.now(); lastDelta = 0;
    tapX = e.clientX; tapY = e.clientY; tapT = lastT;
    if (glide) glide();
    stage.setPointerCapture(e.pointerId);
    stage.classList.add('ls-dragging');
  });

  stage.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const now = performance.now();
    const dx = e.clientX - lastX;
    SCROLL_X = mod(SCROLL_X - dx, TRACK);
    lastDelta = dx / (Math.max(1, now - lastT) / 1000);
    lastX = e.clientX; lastT = now;
  });

  const release = (e, cancelled) => {
    if (!dragging) return;
    dragging = false;
    try { stage.releasePointerCapture(e.pointerId); } catch { /* already released */ }
    stage.classList.remove('ls-dragging');
    if (!cancelled && Math.hypot(e.clientX - tapX, e.clientY - tapY) < TAP_MOVE && performance.now() - tapT < TAP_TIME) {
      vX = 0;
      handleTap(e.clientX, e.clientY);
      return;
    }
    vX = -lastDelta;
  };
  stage.addEventListener('pointerup', (e) => release(e, false));
  stage.addEventListener('pointercancel', (e) => release(e, true));

  // The mouse and touch go through the tap logic above; a keyboard activation (click with detail 0) follows the link itself.
  stage.addEventListener('click', (e) => {
    if (e.target.closest('a.ls-card__link') && e.detail !== 0) e.preventDefault();
  }, true);

  window.addEventListener('keydown', (e) => {
    if (entering || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
    goTo(e.key === 'ArrowRight' ? STEP : -STEP);
  });

  let resizeTimer = 0;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      const ratio = SCROLL_X / (TRACK || 1);
      measure();
      SCROLL_X = mod(ratio * TRACK, TRACK);
      render();
      resizeBg();
    }, 80);
  });

  document.addEventListener('visibilitychange', () => (document.hidden ? stopLoops() : startLoops()));

  // ---- go ----------------------------------------------------------------------------------------------------------------------------------

  const loaded = items.map((it) => (it.img.decode ? it.img.decode().catch(() => {}) : Promise.resolve()));
  return Promise.race([Promise.all(loaded), new Promise((r) => setTimeout(r, 8000))]).then(() => {
    main.classList.add('listing--carousel');
    document.body.classList.add('listing-carousel');
    measure();
    resizeBg();
    render();
    startLoops();
    lift();
    requestAnimationFrame(() => stage.classList.add('ls-ready'));
    setTimeout(() => { entering = false; }, 700);

    // The colours need a CORS-readable copy of each cover; a destination whose cover cannot be read keeps a colour taken from its position.
    destinations.forEach((d, index) => {
      const probe = new Image();
      probe.crossOrigin = 'anonymous';
      probe.onload = () => {
        palette.set(d.href, extractColors(probe, index));
        if (items[activeIndex] && items[activeIndex].href === d.href) { activeIndex = -1; render(); }
      };
      probe.src = d.cover;
    });
  });
}

(function boot() {
  const destinations = readDestinations();
  let reduced = false;
  try { reduced = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { /* keep the list */ }
  if (reduced || destinations.length === 0) { lift(); return; }
  Promise.resolve()
    .then(() => start(destinations))
    .catch(() => {
      // Anything that goes wrong leaves the plain list of links, which is a complete page.
      document.querySelector('.ls-stage')?.remove();
      document.getElementById('listing')?.classList.remove('listing--carousel');
      document.body.classList.remove('listing-carousel');
      lift();
    });
})();
