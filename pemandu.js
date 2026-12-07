/* =========================================================
   Ruang Cerita - pemandu.js
   Pemandu pixel di beranda. Bukan AI: setiap pesan sudah
   ditulis manual di atribut data-guide pada tiap section.

   Konsep yang dipakai:
   - IntersectionObserver: tahu section mana yang sedang dibaca.
   - localStorage dengan try/catch: ingat kalau pengguna
     memilih "diam" (tidak ada pesan otomatis).
   - Pesan disisipkan dengan textContent, bukan innerHTML.
   ========================================================= */
(() => {
  'use strict';

  const guide = document.getElementById('guide');
  const bubble = document.getElementById('guideBubble');
  const text = document.getElementById('guideText');
  const bot = document.getElementById('guideBot');
  const closeBtn = document.getElementById('guideClose');
  if (!guide || !bubble || !text || !bot || !closeBtn) return;

  const KEY = 'rc-guide';
  const DEFAULT_MSG = 'Halo! Aku pemandu Ruang Cerita. Pilih topik di bawah atau cek suasana hatimu dulu.';
  let quiet = false;
  try { quiet = window.localStorage.getItem(KEY) === 'quiet'; } catch { /* abaikan */ }

  let current = DEFAULT_MSG;
  let hideTimer = null;

  function open(message, autoHideMs) {
    current = message;
    text.textContent = message;
    bubble.classList.add('is-open');
    bot.setAttribute('aria-expanded', 'true');
    clearTimeout(hideTimer);
    if (autoHideMs) hideTimer = setTimeout(close, autoHideMs);
  }

  function close() {
    bubble.classList.remove('is-open');
    bot.setAttribute('aria-expanded', 'false');
    clearTimeout(hideTimer);
  }

  bot.addEventListener('click', () => {
    if (bubble.classList.contains('is-open')) close();
    else open(current, 0);
  });

  closeBtn.addEventListener('click', () => {
    quiet = true;
    try { window.localStorage.setItem(KEY, 'quiet'); } catch { /* abaikan */ }
    close();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') close();
  });

  // Pesan otomatis saat section baru terlihat.
  if ('IntersectionObserver' in window) {
    const sections = Array.from(document.querySelectorAll('[data-guide]'));
    let lastShown = null;

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        if (el === lastShown) return;
        lastShown = el;
        current = el.dataset.guide || DEFAULT_MSG;
        if (!quiet) open(current, 7000);
      });
    }, { threshold: 0.4 });

    sections.forEach((el) => observer.observe(el));
  }

  // Sapaan singkat saat halaman baru dibuka dari paling atas.
  setTimeout(() => {
    if (!quiet && window.scrollY < 120) open(DEFAULT_MSG, 7000);
  }, 900);
})();
