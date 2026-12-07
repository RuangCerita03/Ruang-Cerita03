/* =========================================================
   Ruang Cerita - motion.js
   Fitur interaktif yang dipakai di semua halaman (tanpa tirai pixel).
   Dimuat setelah animasi.js.

   Konsep yang dipakai:
   - Animasi teks: judul dan paragraf muncul halus saat di-scroll.
   - IntersectionObserver: animasi jalan saat teks masuk layar.
   - localStorage dengan try/catch: progres dan bacaan tersimpan
     hanya di perangkat pengguna.
   - Semua elemen dibuat lewat DOM (createElement, textContent).
   - Setiap fitur memeriksa dulu apakah elemennya ada di halaman.
   ========================================================= */
(() => {
  'use strict';

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const hasOwn = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);
  const SAVED_KEY_PATTERN = /^[a-z0-9-]{1,40}#[a-z0-9-]{1,60}$/;

  const ROOT = document.body.dataset.root || '';
  const TOPICS = {
    'kesehatan-mental': 'Kesehatan Mental',
    'pengembangan-diri': 'Pengembangan Diri',
    'karier': 'Karier dan Jurusan',
    'belajar-efektif': 'Belajar Efektif',
    'pertemanan': 'Pertemanan',
    'waktu': 'Atur Waktu'
  };
  const pageSlug = decodeURIComponent(location.pathname.split('/').pop() || '').replace(/\.html$/, '');

  const normalizeSlug = (s) => (typeof s === 'string' ? s.trim().replace(/\s+/g, '-') : '');
  const normalizeSavedKey = (k) => {
    if (typeof k !== 'string') return '';
    const idx = k.indexOf('#');
    if (idx === -1) return '';
    return `${normalizeSlug(k.slice(0, idx))}#${k.slice(idx + 1)}`;
  };

  const store = {
    get(key, fallback) {
      try {
        const raw = window.localStorage.getItem(key);
        return raw === null ? fallback : JSON.parse(raw);
      } catch { return fallback; }
    },
    set(key, value) {
      try { window.localStorage.setItem(key, JSON.stringify(value)); } catch { /* abaikan */ }
    }
  };

  function getReadList() {
    const list = store.get('rc-read', []);
    if (!Array.isArray(list)) return [];
    return Array.from(new Set(list.map(normalizeSlug).filter((s) => hasOwn(TOPICS, s))));
  }

  function getSavedList() {
    const list = store.get('rc-saved', []);
    if (!Array.isArray(list)) return [];
    return Array.from(new Set(list.map(normalizeSavedKey).filter((k) => SAVED_KEY_PATTERN.test(k)))).slice(0, 50);
  }

  // Fungsi pembantu kecil untuk membuat elemen dengan aman.
  function h(tag, attrs, ...children) {
    const el = document.createElement(tag);
    Object.entries(attrs || {}).forEach(([key, value]) => {
      if (value === undefined || value === null || value === false) return;
      if (key === 'class') el.className = value;
      else if (key === 'text') el.textContent = value;
      else el.setAttribute(key, value === true ? '' : String(value));
    });
    children.flat().forEach((child) => {
      if (child === undefined || child === null || child === false) return;
      el.append(child instanceof Node ? child : document.createTextNode(String(child)));
    });
    return el;
  }

  // ---------- 1. Animasi teks saat scroll ----------
  // Hanya teks (judul, paragraf, daftar) yang dimunculkan dengan fade dan geser halus.
  // Kotak dan kartu tetap diam. Teks di dalam .reveal (section beranda) dan
  // di dalam dialog hero tidak disentuh supaya tidak bentrok.
  if (!reduceMotion && 'IntersectionObserver' in window) {
    const TEXT_SELECTOR = 'main h1, main h2, main h3, main h4, main p, main li, main .lead, main .eyebrow, main summary';
    const items = $$(TEXT_SELECTOR).filter((el) => !el.closest('.reveal, .dialog, .quiz-app, .faq-answer'));

    const perParent = new Map();
    items.forEach((el) => {
      const parent = el.parentElement;
      const n = perParent.get(parent) || 0;
      perParent.set(parent, n + 1);
      el.classList.add('reveal-text');
      el.style.transitionDelay = (Math.min(n, 5) * 90) + 'ms';
    });

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -30px 0px' });

    items.forEach((el) => observer.observe(el));
  }

  // ---------- 2. Bilah progres membaca (halaman materi) ----------
  // Hanya buat bilah baru jika halaman belum punya #readProgressBar bawaan.
  if ($('.materi-content') && !$('#readProgressBar')) {
    const bar = h('div', { class: 'px-progress', 'aria-hidden': 'true' });
    document.body.appendChild(bar);

    let ticking = false;
    const update = () => {
      ticking = false;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      bar.style.transform = `scaleX(${ratio.toFixed(3)})`;
    };
    window.addEventListener('scroll', () => {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    update();
  }

  // ---------- 3. Tandai "sudah dibaca" (halaman materi) ----------
  const readHeader = $('.materi-header');
  if (readHeader && hasOwn(TOPICS, pageSlug)) {
    // Selalu baca ulang dari penyimpanan, supaya tampilan tidak memakai data lama.
    const isRead = () => getReadList().includes(pageSlug);

    const status = h('p', { class: 'read-status', 'aria-live': 'polite' });
    const button = h('button', { type: 'button', class: 'btn btn--ghost btn--sm' });

    const refresh = () => {
      const done = isRead();
      button.textContent = done ? 'Sudah dibaca' : 'Tandai sudah dibaca';
      button.setAttribute('aria-pressed', String(done));
      status.textContent = done
        ? 'Tersimpan di perangkat ini. Progresmu tampil di beranda.'
        : 'Tandai kalau sudah selesai membaca topik ini.';
    };

    button.addEventListener('click', () => {
      const current = getReadList();
      const next = current.includes(pageSlug)
        ? current.filter((s) => s !== pageSlug)
        : [...current, pageSlug];
      store.set('rc-read', next);
      refresh();
      window.dispatchEvent(new CustomEvent('rc-read-changed'));
    });

    window.addEventListener('rc-read-changed', refresh);
    readHeader.after(h('div', { class: 'read-bar' }, status, button));
    refresh();
  }

  // ---------- 4. Simpan bacaan (artikel pendukung) ----------
  const savedKey = (id) => `${pageSlug}#${id}`;
  $$('.article-item[id]').forEach((article) => {
    const key = savedKey(article.id);
    if (!SAVED_KEY_PATTERN.test(key)) return;
    const button = h('button', { type: 'button', class: 'btn btn--ghost btn--sm save-btn' });

    const refresh = () => {
      const saved = getSavedList().includes(key);
      button.textContent = saved ? 'Tersimpan' : 'Simpan bacaan';
      button.setAttribute('aria-pressed', String(saved));
    };

    button.addEventListener('click', () => {
      const current = getSavedList();
      const next = current.includes(key) ? current.filter((k) => k !== key) : [...current, key];
      store.set('rc-saved', next);
      refresh();
    });

    article.appendChild(button);
    refresh();
  });

  // ---------- 5. Blok progres di beranda ----------
  const strip = $('#progressStrip');
  if (strip) {
    const doneSlugs = getReadList();
    const savedCount = getSavedList().length;

    const blocks = Object.keys(TOPICS).map((slug) => h('span', {
      class: doneSlugs.includes(slug) ? 'px-block is-on' : 'px-block',
      title: TOPICS[slug] + (doneSlugs.includes(slug) ? ' (sudah dibaca)' : ''),
      'aria-hidden': 'true'
    }));

    const text = doneSlugs.length === 0
      ? 'Belum ada topik yang ditandai. Buka satu topik lalu tekan "Tandai sudah dibaca".'
      : `Sudah dibaca ${doneSlugs.length} dari ${Object.keys(TOPICS).length} topik` +
        (savedCount ? ` · ${savedCount} bacaan disimpan` : '');

    strip.replaceChildren(
      h('div', { class: 'progress-blocks', role: 'img', 'aria-label': `Progres: ${doneSlugs.length} dari ${Object.keys(TOPICS).length} topik sudah dibaca` }, blocks),
      h('p', { class: 'progress-text' }, text)
    );
  }

  // ---------- 6. Ukuran teks (footer) ----------
  const SIZES = [100, 115, 130];
  const LABELS = ['normal', 'besar', 'lebih besar'];
  const footerBottom = $('.footer-bottom');
  if (footerBottom) {
    const saved = store.get('rc-size', 0);
    let index = Number.isInteger(saved) && saved >= 0 && saved < SIZES.length ? saved : 0;

    const apply = () => {
      document.documentElement.style.fontSize = SIZES[index] + '%';
      button.textContent = `Ukuran teks: ${LABELS[index]}`;
      button.setAttribute('aria-label', `Ukuran teks sekarang ${SIZES[index]} persen. Tekan untuk mengganti.`);
    };

    const button = h('button', { type: 'button', class: 'btn btn--ghost btn--sm' });
    button.addEventListener('click', () => {
      index = (index + 1) % SIZES.length;
      store.set('rc-size', index);
      apply();
    });

    footerBottom.prepend(h('div', { class: 'footer-tools' }, button));
    apply();
  }

  // ---------- 7. Nomor 119 bisa langsung dipanggil di HP ----------
  // (Tautan tel: sudah dipasang di HTML. Di sini hanya pastikan tidak diblokir.)
})();
