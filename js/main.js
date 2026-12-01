/* ============================================================
   HORIZON v2 — main.js
   ============================================================ */

/* ---- Test host: keep search engines out (the live host is not github.io) ---- */
if (/\.github\.io$/.test(location.hostname)) {
  const robots = document.createElement('meta');
  robots.name = 'robots';
  robots.content = 'noindex';
  document.head.appendChild(robots);
}

/* ---- Shuffle (O22, D169/D170): images only, on every page load; tabs, text and the Recent Chapters grid stay put ---- */
function shuffleChildren(parent, selector) {
  const items = Array.from(parent.querySelectorAll(':scope > ' + selector));
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  items.forEach(el => parent.appendChild(el));
}
document.querySelectorAll('.gallery-masonry').forEach(m => shuffleChildren(m, '.gallery-item'));
const heroSlidesEl = document.getElementById('heroSlides');
if (heroSlidesEl) {
  shuffleChildren(heroSlidesEl, '.hero__slide');
  heroSlidesEl.querySelectorAll('.hero__slide').forEach((s, i) => s.classList.toggle('active', i === 0));
}

/* ---- Custom cursor ---- */
const cursor = document.createElement('div');
const cursorRing = document.createElement('div');
cursor.className = 'cursor';
cursorRing.className = 'cursor-ring';
document.body.appendChild(cursor);
document.body.appendChild(cursorRing);

let mX = 0, mY = 0, rX = 0, rY = 0;
document.addEventListener('mousemove', e => {
  mX = e.clientX; mY = e.clientY;
  cursor.style.transform = `translate(${mX}px,${mY}px) translate(-50%,-50%)`;
});
(function loop() {
  rX += (mX - rX) * 0.12;
  rY += (mY - rY) * 0.12;
  cursorRing.style.transform = `translate(${rX}px,${rY}px) translate(-50%,-50%)`;
  requestAnimationFrame(loop);
})();
document.querySelectorAll('a,button,.gallery-item,.featured__card').forEach(el => {
  el.addEventListener('mouseenter', () => cursorRing.classList.add('hovered'));
  el.addEventListener('mouseleave', () => cursorRing.classList.remove('hovered'));
});

/* ---- Nav scroll ---- */
const nav = document.getElementById('nav');
if (nav) {
  const onScroll = () => nav.classList.toggle('scrolled', window.scrollY > 60);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}

/* ---- Mobile burger ---- */
const burger = document.getElementById('burger');
const navLinks = document.getElementById('navLinks');
if (burger && navLinks) {
  burger.addEventListener('click', () => {
    burger.classList.toggle('open');
    navLinks.classList.toggle('open');
  });
}

/* ---- Dropdown nav (desktop click / mobile expand) ---- */
document.querySelectorAll('.nav__has-dropdown').forEach(li => {
  const trigger = li.querySelector('.nav__dropdown-trigger');
  if (!trigger) return;
  trigger.addEventListener('click', e => {
    e.preventDefault();
    const isOpen = li.classList.contains('open');
    document.querySelectorAll('.nav__has-dropdown').forEach(x => x.classList.remove('open'));
    if (!isOpen) li.classList.add('open');
  });
});
document.addEventListener('click', e => {
  if (!e.target.closest('.nav__has-dropdown')) {
    document.querySelectorAll('.nav__has-dropdown').forEach(x => x.classList.remove('open'));
  }
});

/* ---- Hero slideshow ---- */
const slides = document.querySelectorAll('.hero__slide');
const slideNumEl = document.getElementById('slideNum');
let current = 0;
function goToSlide(n) {
  slides[current].classList.remove('active');
  current = (n + slides.length) % slides.length;
  slides[current].classList.add('active');
  if (slideNumEl) slideNumEl.textContent = String(current + 1).padStart(2, '0');
}
if (slides.length > 1) setInterval(() => goToSlide(current + 1), 5500);

/* ---- Gallery filters ---- */
// A photo's data-tag holds one or more space-separated tags (a photo can sit in several categories).
function applyFilter(btn) {
  document.querySelectorAll('.filter-btn').forEach(b => b.classList.toggle('active', b === btn));
  const tag = btn.dataset.filter;
  document.querySelectorAll('.gallery-item').forEach(item => {
    const tags = (item.dataset.tag || '').split(' ');
    item.style.display = (tag === 'all' || tags.includes(tag)) ? '' : 'none';
  });
  updateTabDescription(tag);
}
document.querySelectorAll('.filter-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    applyFilter(btn);
    history.replaceState(null, '', btn.dataset.filter === 'all' ? location.pathname : '#' + btn.dataset.filter);
  });
});
// Open the tab named in the link (japan.html#tokyo); otherwise the tab marked active (All, or the first category).
(function initFilters() {
  const buttons = Array.from(document.querySelectorAll('.filter-btn'));
  if (!buttons.length) return;
  const fromHash = () => buttons.find(b => '#' + b.dataset.filter === location.hash);
  applyFilter(fromHash() || buttons.find(b => b.classList.contains('active')) || buttons[0]);
  window.addEventListener('hashchange', () => { const b = fromHash(); if (b) applyFilter(b); });
})();

// The hero note: each tab has its own text; a tab without one falls back to the page's note (resolved when the page is generated).
function updateTabDescription(tag) {
  const heroOverview = document.getElementById('destDescBanner');
  const descriptions = window.DEST_DESCRIPTIONS || {};
  const d = descriptions[tag];
  if (!heroOverview || !d) return;
  heroOverview.textContent = d.text || '';
  heroOverview.hidden = !d.text;
}

/* ---- Caption Read More / Read Less ---- */
document.addEventListener('click', e => {
  // Read more / less toggle
  const btn = e.target.closest('.gallery-item__read-more');
  if (btn) {
    const wrap = btn.closest('.gallery-item__caption');
    const story = wrap.querySelector('.gallery-item__story');
    const isExpanded = story.classList.toggle('expanded');
    btn.textContent = isExpanded ? 'Read less ↑' : 'Read more ↓';
    return;
  }
  // Mobile tap on image to reveal/hide story
  const item = e.target.closest('.gallery-item');
  if (item && window.innerWidth <= 768) {
    // Don't toggle if tapping lightbox trigger directly — lightbox opens instead
    if (e.target.closest('.gallery-item__img-wrap') && !item.classList.contains('caption-open')) {
      // First tap: open caption
      item.classList.add('caption-open');
      e.stopPropagation(); // prevent lightbox from firing
    } else if (item.classList.contains('caption-open') && !e.target.closest('.gallery-item__read-more')) {
      // Tap again outside read-more: close caption
      item.classList.remove('caption-open');
      e.stopPropagation();
    }
  }
});

/* ---- Lightbox ---- */
const lightbox = document.getElementById('lightbox');
const lbImg    = document.getElementById('lbImg');
const lbLoc    = document.getElementById('lbLoc');
const lbTitle  = document.getElementById('lbTitle');
const lbClose  = document.getElementById('lbClose');
const lbPrev   = document.getElementById('lbPrev');
const lbNext   = document.getElementById('lbNext');

let lbItems = [], lbIdx = 0;

function openLightbox(items, idx) {
  lbItems = items; lbIdx = idx;
  showLbSlide(lbIdx);
  if (lightbox) lightbox.classList.add('open');
  document.body.style.overflow = 'hidden';
}
function showLbSlide(i) {
  if (!lbItems.length || !lbImg) return;
  const item = lbItems[i];
  lbImg.src = item.dataset.full || item.querySelector('img')?.src || '';
  if (lbLoc)   lbLoc.textContent   = item.querySelector('.gallery-item__loc')?.textContent   || '';
  if (lbTitle) lbTitle.textContent = item.querySelector('.gallery-item__story')?.textContent || '';
}
function closeLightbox() {
  if (lightbox) lightbox.classList.remove('open');
  document.body.style.overflow = '';
}
if (lbClose)  lbClose.addEventListener('click', closeLightbox);
if (lightbox) lightbox.addEventListener('click', e => { if (e.target === lightbox) closeLightbox(); });
if (lbPrev)   lbPrev.addEventListener('click', () => { lbIdx = (lbIdx - 1 + lbItems.length) % lbItems.length; showLbSlide(lbIdx); });
if (lbNext)   lbNext.addEventListener('click', () => { lbIdx = (lbIdx + 1) % lbItems.length; showLbSlide(lbIdx); });
document.addEventListener('keydown', e => {
  if (!lightbox?.classList.contains('open')) return;
  if (e.key === 'Escape')     closeLightbox();
  if (e.key === 'ArrowLeft')  { lbIdx = (lbIdx - 1 + lbItems.length) % lbItems.length; showLbSlide(lbIdx); }
  if (e.key === 'ArrowRight') { lbIdx = (lbIdx + 1) % lbItems.length; showLbSlide(lbIdx); }
});

// The lightbox steps through the photos on show, in the order they appear (after the shuffle and the active tab).
document.querySelectorAll('.gallery-item').forEach(item => item.addEventListener('click', () => {
  if (!item.querySelector('img')) return;
  const shown = Array.from(document.querySelectorAll('.gallery-item')).filter(x => x.querySelector('img') && x.style.display !== 'none');
  openLightbox(shown, shown.indexOf(item));
}));

/* ---- Scroll fade-in ---- */
const io = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (e.isIntersecting) { e.target.style.opacity = '1'; e.target.style.transform = 'translateY(0)'; }
  });
}, { threshold: 0.08 });
document.querySelectorAll('.gallery-item, .gallery-text-card, .featured__card').forEach(el => {
  el.style.opacity = '0';
  el.style.transform = 'translateY(20px)';
  el.style.transition = 'opacity .7s ease, transform .7s ease';
  io.observe(el);
});
