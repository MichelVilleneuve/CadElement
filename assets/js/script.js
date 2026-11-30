/* Carousel used by generated detail pages: new Carousel('projectCarousel') */
class Carousel {
  constructor(id) {
    this.root = document.getElementById(id);
    if (!this.root) return;
    this.slides = [...this.root.querySelectorAll('.carousel-slide')];
    this.counter = this.root.querySelector('.carousel-counter');
    this.i = 0;
    this.root.querySelector('.carousel-prev').addEventListener('click', () => this.go(this.i - 1));
    this.root.querySelector('.carousel-next').addEventListener('click', () => this.go(this.i + 1));
    this.slides.forEach(sl => {
      const im = sl.querySelector('img');
      if (im) im.addEventListener('click', () => this.openLightbox());
    });
    this.go(0);
  }
  go(n) {
    const c = this.slides.length;
    if (!c) return;
    this.i = (n + c) % c;
    this.slides.forEach((s, k) => s.classList.toggle('active', k === this.i));
    if (this.counter) this.counter.textContent = `${this.i + 1} of ${c}`;
  }

  /* Click an image: show it full screen. Esc or a click closes; arrow keys or swipe change image. */
  openLightbox() {
    const prevOverflow = document.body.style.overflow;
    const overlay = document.createElement('div');
    overlay.style.cssText = 'position:fixed;inset:0;z-index:1000;background:rgba(0,0,0,.93);display:flex;align-items:center;justify-content:center;';
    const img = document.createElement('img');
    img.style.cssText = 'max-width:96vw;max-height:90vh;object-fit:contain;cursor:zoom-out;';
    const count = document.createElement('div');
    count.style.cssText = 'position:absolute;bottom:14px;left:0;right:0;text-align:center;color:#fff;font-size:13px;pointer-events:none;';

    const show = () => {
      const cur = this.slides[this.i].querySelector('img');
      img.src = cur.src;
      img.alt = cur.alt;
      count.textContent = `${this.i + 1} of ${this.slides.length}`;
    };
    const step = d => { this.go(this.i + d); show(); };
    const onKey = e => {
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowLeft') step(-1);
      else if (e.key === 'ArrowRight') step(1);
    };
    const close = () => {
      document.removeEventListener('keydown', onKey);
      overlay.remove();
      document.body.style.overflow = prevOverflow;
    };
    const button = (text, label, css, fn) => {
      const b = document.createElement('button');
      b.textContent = text;
      b.setAttribute('aria-label', label);
      b.style.cssText = 'position:absolute;border:0;background:rgba(255,255,255,.15);color:#fff;font-size:22px;width:44px;height:44px;border-radius:50%;cursor:pointer;' + css;
      b.onclick = e => { e.stopPropagation(); fn(); };
      return b;
    };

    overlay.append(img, count, button('✕', 'Close', 'top:14px;right:14px;', close));
    if (this.slides.length > 1) {
      overlay.append(button('❮', 'Previous image', 'left:14px;top:50%;transform:translateY(-50%);', () => step(-1)),
                     button('❯', 'Next image', 'right:14px;top:50%;transform:translateY(-50%);', () => step(1)));
    }
    overlay.onclick = close;

    let x0 = null;
    overlay.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
    overlay.addEventListener('touchend', e => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0;
      x0 = null;
      if (Math.abs(dx) > 50 && this.slides.length > 1) step(dx < 0 ? 1 : -1);
    });

    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    document.body.append(overlay);
    show();
  }
}

/* Home page: read projects.json, then each project's own json */
async function loadProjects() {
  const grid = document.getElementById('grid');
  const filters = document.getElementById('filters');
  const empty = document.getElementById('empty');
  let list = [];
  try {
    const manifest = await (await fetch('projects.json')).json();
    const all = await Promise.all(manifest.projects.map(f =>
      fetch(`projects/${f}/${f}.json`).then(r => r.json()).catch(() => null)));
    list = all.filter(Boolean).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  } catch (e) { /* no manifest yet */ }

  empty.hidden = list.length > 0;
  const types = [...new Set(list.map(p => p.type))];
  let active = 'All';

  function draw() {
    grid.replaceChildren();
    filters.replaceChildren();
    ['All', ...types].forEach(t => {
      if (types.length < 2) return;
      const b = document.createElement('button');
      b.className = 'chip' + (t === active ? ' on' : '');
      b.textContent = t;
      b.onclick = () => { active = t; draw(); };
      filters.append(b);
    });
    list.filter(p => active === 'All' || p.type === active).forEach(p => {
      const a = document.createElement('a');
      a.className = 'card';
      a.href = `projects/${p.folder}/`;
      const shot = document.createElement('div');
      shot.className = 'shot';
      const img = document.createElement('img');
      const dir = `projects/${p.folder}/screenshots/`;
      img.src = dir + (p.thumbnail || p.screenshots[0]);
      img.alt = p.name;
      img.onerror = () => { if (p.screenshots[0] && !img.src.endsWith(p.screenshots[0])) img.src = dir + p.screenshots[0]; };
      shot.append(img);
      const meta = document.createElement('div');
      meta.className = 'meta';
      const label = document.createElement('span');
      label.textContent = [p.type, ...(p.tech || []).slice(0, 2)].join(' · ');
      const arrow = document.createElement('span');
      arrow.textContent = '↗';
      meta.append(label, arrow);
      const h = document.createElement('h3'); h.textContent = p.name;
      const d = document.createElement('p'); d.textContent = p.description;
      a.append(shot, meta, h, d);
      grid.append(a);
    });
  }
  draw();
}
