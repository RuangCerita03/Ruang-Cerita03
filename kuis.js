/* =========================================================
   Ruang Cerita - kuis.js
   Kuis "Kenali Dirimu Lebih Baik".

   Konsep yang dipakai:
   - State sederhana: jawaban disimpan di variabel, lalu dihitung skornya.
   - Fungsi pembantu h() untuk membuat elemen lewat DOM. Teks dimasukkan
     sebagai textContent, sehingga tidak ada kode HTML yang bisa disisipkan.
   - localStorage menyimpan hasil terakhir. Data di sana bisa diubah orang
     lain, jadi selalu divalidasi sebelum dipakai.

   Kuis ini reflektif, bukan tes psikologis atau diagnosis.
   ========================================================= */
(() => {
  'use strict';

  const root = document.getElementById('quizApp');
  if (!root) return;

  const STORAGE_KEY = 'rc-quiz-result';
  const ROOT = document.body.dataset.root || '';
  const hasOwn = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);

  const CATEGORIES = {
    mental: {
      name: 'Kesehatan Mental',
      desc: 'Kamu mungkin sedang perlu ruang untuk mengenali perasaan dan mengelola stres dengan lebih lembut.',
      url: 'web-edukasi/kesehatan-mental.html',
      cta: 'Baca materi Kesehatan Mental'
    },
    diri: {
      name: 'Pengembangan Diri',
      desc: 'Kamu sedang berada di fase ingin mengenal diri lebih dalam dan membangun kepercayaan diri langkah demi langkah.',
      url: 'web-edukasi/pengembangan-diri.html',
      cta: 'Baca materi Pengembangan Diri'
    },
    karier: {
      name: 'Karier dan Jurusan',
      desc: 'Kamu mungkin sedang banyak memikirkan arah masa depan, minat, atau pilihan jurusan.',
      url: 'web-edukasi/karier.html',
      cta: 'Baca materi Karier dan Jurusan'
    },
    belajar: {
      name: 'Belajar Efektif',
      desc: 'Kamu mungkin ingin menemukan cara belajar yang lebih cocok supaya belajar terasa lebih ringan dan fokus.',
      url: 'web-edukasi/belajar-efektif.html',
      cta: 'Baca materi Belajar Efektif'
    },
    sosial: {
      name: 'Pertemanan',
      desc: 'Kamu mungkin sedang memikirkan hubungan dengan teman, cara berkomunikasi, atau batasan yang sehat.',
      url: 'web-edukasi/pertemanan.html',
      cta: 'Baca materi Pertemanan'
    },
    waktu: {
      name: 'Atur Waktu',
      desc: 'Kamu mungkin sedang ingin menyusun prioritas agar waktu, tugas, dan istirahat terasa lebih seimbang.',
      url: 'web-edukasi/waktu.html',
      cta: 'Baca materi Atur Waktu'
    }
  };

  const CATEGORY_KEYS = Object.keys(CATEGORIES);

  const QUESTIONS = [
    {
      text: 'Saat hari terasa berat, apa yang paling sering kamu butuhkan?',
      options: [
        { text: 'Waktu untuk menenangkan pikiran dan perasaan', scores: { mental: 2 } },
        { text: 'Cara agar tugas dan waktuku lebih teratur', scores: { waktu: 2 } },
        { text: 'Seseorang untuk diajak bicara', scores: { sosial: 2 } },
        { text: 'Keyakinan bahwa aku bisa melewati ini', scores: { diri: 2 } }
      ]
    },
    {
      text: 'Kalau sedang belajar, tantangan yang paling sering kamu rasakan adalah...',
      options: [
        { text: 'Sulit fokus atau cepat lelah', scores: { belajar: 2, waktu: 1 } },
        { text: 'Belum tahu cara belajar yang cocok untukku', scores: { belajar: 2 } },
        { text: 'Pikiran sedang penuh jadi sulit mulai', scores: { mental: 2 } },
        { text: 'Aku ragu dengan kemampuan diriku', scores: { diri: 2 } }
      ]
    },
    {
      text: 'Saat memikirkan masa depan, apa yang paling sering muncul di pikiranmu?',
      options: [
        { text: 'Aku belum yakin jurusan atau arah yang cocok', scores: { karier: 2 } },
        { text: 'Aku ingin tahu kekuatan dan minatku', scores: { karier: 1, diri: 2 } },
        { text: 'Aku takut memilih yang salah', scores: { mental: 1, karier: 1 } },
        { text: 'Aku ingin punya rencana yang lebih jelas', scores: { waktu: 1, karier: 1 } }
      ]
    },
    {
      text: 'Dalam pertemanan, hal apa yang paling ingin kamu pelajari?',
      options: [
        { text: 'Cara menyampaikan pendapat dengan nyaman', scores: { sosial: 2 } },
        { text: 'Cara menjaga batasan tanpa merasa bersalah', scores: { sosial: 2, diri: 1 } },
        { text: 'Cara menghadapi konflik dengan tenang', scores: { sosial: 1, mental: 1 } },
        { text: 'Cara menyeimbangkan waktu untuk teman dan diri sendiri', scores: { waktu: 2, sosial: 1 } }
      ]
    },
    {
      text: 'Kalau kamu punya waktu luang sebentar, kamu paling ingin...',
      options: [
        { text: 'Istirahat dan menenangkan diri', scores: { mental: 2 } },
        { text: 'Merapikan rencana atau daftar tugas', scores: { waktu: 2 } },
        { text: 'Mencoba hal baru yang aku minati', scores: { diri: 2, karier: 1 } },
        { text: 'Mengobrol atau berkegiatan dengan teman', scores: { sosial: 2 } }
      ]
    },
    {
      text: 'Kalimat mana yang paling dekat dengan perasaanmu akhir-akhir ini?',
      options: [
        { text: 'Pikiranku sering penuh dan aku butuh cara menenangkan diri.', scores: { mental: 2 } },
        { text: 'Aku ingin lebih percaya diri dengan keputusan dan kemampuanku.', scores: { diri: 2 } },
        { text: 'Aku ingin lebih produktif tanpa merasa kelelahan.', scores: { waktu: 2, belajar: 1 } },
        { text: 'Aku ingin lebih paham arah yang ingin aku tuju.', scores: { karier: 2 } }
      ]
    },
    {
      text: 'Saat mendapat tugas banyak, kamu biasanya...',
      options: [
        { text: 'Bingung harus mulai dari mana', scores: { waktu: 2 } },
        { text: 'Menunda karena terasa berat', scores: { waktu: 1, mental: 1 } },
        { text: 'Bisa mulai, tapi sulit menjaga fokus', scores: { belajar: 2 } },
        { text: 'Ingin berdiskusi dengan teman agar lebih jelas', scores: { sosial: 1, belajar: 1 } }
      ]
    },
    {
      text: 'Hal apa yang ingin kamu tingkatkan dalam waktu dekat?',
      options: [
        { text: 'Cara mengelola emosi dan stres', scores: { mental: 2 } },
        { text: 'Keberanian mencoba dan percaya pada diri sendiri', scores: { diri: 2 } },
        { text: 'Cara berkomunikasi dalam hubungan sosial', scores: { sosial: 2 } },
        { text: 'Cara belajar yang lebih efektif', scores: { belajar: 2 } }
      ]
    },
    {
      text: 'Kalau ada pilihan kegiatan, kamu lebih tertarik pada...',
      options: [
        { text: 'Kegiatan yang membantu aku mengenal minat dan karier', scores: { karier: 2 } },
        { text: 'Kegiatan yang membuat aku berkembang dan berani mencoba', scores: { diri: 2 } },
        { text: 'Kegiatan yang bisa dilakukan bareng teman dengan nyaman', scores: { sosial: 2 } },
        { text: 'Kegiatan yang tenang dan memberi waktu untuk diri sendiri', scores: { mental: 2 } }
      ]
    },
    {
      text: 'Apa yang paling kamu harapkan dari Ruang Cerita?',
      options: [
        { text: 'Tempat belajar memahami perasaan dengan aman', scores: { mental: 2 } },
        { text: 'Panduan untuk mengenal diri dan arah masa depan', scores: { diri: 1, karier: 2 } },
        { text: 'Tips belajar dan mengatur waktu yang realistis', scores: { belajar: 1, waktu: 2 } },
        { text: 'Cara membangun hubungan yang lebih sehat', scores: { sosial: 2 } }
      ]
    }
  ];

  // Fungsi pembantu kecil: membuat elemen dengan atribut dan isi.
  // Isi berupa string dimasukkan sebagai teks biasa, bukan HTML.
  function h(tag, attrs, ...children) {
    const el = document.createElement(tag);
    Object.entries(attrs || {}).forEach(([key, value]) => {
      if (value === undefined || value === null || value === false) return;
      if (key === 'class') el.className = value;
      else if (key === 'text') el.textContent = value;
      else if (key.startsWith('on') && typeof value === 'function') el.addEventListener(key.slice(2), value);
      else if (key === 'width') el.style.width = value;
      else el.setAttribute(key, value === true ? '' : String(value));
    });
    children.flat().forEach((child) => {
      if (child === undefined || child === null || child === false) return;
      el.append(child instanceof Node ? child : document.createTextNode(String(child)));
    });
    return el;
  }

  let current = 0;
  let answers = new Array(QUESTIONS.length).fill(null);

  // Validasi data dari localStorage: data bisa diubah siapa pun yang memakai browser ini.
  function loadSaved() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const data = JSON.parse(raw);
      if (!data || !Array.isArray(data.answers) || !data.totals || !Array.isArray(data.top)) return null;

      const answersValid = data.answers.length === QUESTIONS.length && data.answers.every((answer, index) => (
        answer === null || (Number.isInteger(answer) && answer >= 0 && answer < QUESTIONS[index].options.length)
      ));
      const totalsValid = CATEGORY_KEYS.every((key) => (
        hasOwn(data.totals, key) && Number.isFinite(data.totals[key]) && data.totals[key] >= 0 && data.totals[key] <= 100
      ));
      const topValid = data.top.length > 0 && data.top.length <= 2
        && new Set(data.top).size === data.top.length
        && data.top.every((key) => typeof key === 'string' && CATEGORY_KEYS.includes(key));

      if (!answersValid || !totalsValid || !topValid) return null;

      const totals = {};
      CATEGORY_KEYS.forEach((key) => { totals[key] = data.totals[key]; });
      return { answers: data.answers.slice(), totals, top: data.top.slice() };
    } catch {
      return null;
    }
  }

  function saveResult(result) {
    try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(result)); } catch { /* abaikan */ }
  }

  function clearSaved() {
    try { window.localStorage.removeItem(STORAGE_KEY); } catch { /* abaikan */ }
  }

  function calcScores() {
    const totals = Object.fromEntries(CATEGORY_KEYS.map((key) => [key, 0]));
    answers.forEach((ansIndex, qIndex) => {
      if (ansIndex === null) return;
      const opt = QUESTIONS[qIndex].options[ansIndex];
      Object.entries(opt.scores).forEach(([key, value]) => { totals[key] += value; });
    });
    return totals;
  }

  function getTopCategories(totals) {
    const entries = Object.entries(totals).sort((a, b) => b[1] - a[1]);
    const topScore = entries[0][1];
    const top = entries.filter(([, v]) => v === topScore).slice(0, 2).map(([k]) => k);
    if (top.length < 2) {
      const second = entries.find(([k, v]) => !top.includes(k) && v > 0);
      if (second) top.push(second[0]);
    }
    return top;
  }

  // Ganti isi root dengan elemen baru dan pindahkan fokus ke judul,
  // supaya pengguna pembaca layar tahu tampilannya sudah berganti.
  function mount(node, focusSelector) {
    root.replaceChildren(node);
    if (focusSelector) {
      const target = root.querySelector(focusSelector);
      if (target) target.focus();
    }
  }

  function renderIntro(saved) {
    const start = h('button', {
      type: 'button',
      class: 'btn btn--primary',
      onclick: () => {
        current = 0;
        answers = new Array(QUESTIONS.length).fill(null);
        renderQuestion();
      }
    }, 'Mulai kuis');

    const children = [start];
    if (saved) {
      children.push(h('button', {
        type: 'button',
        class: 'btn btn--ghost',
        onclick: () => renderResult(saved.totals, saved.top)
      }, 'Lihat hasil terakhir'));
    }

    mount(
      h('div', { class: 'quiz-shell' },
        h('div', { class: 'quiz-intro' },
          h('p', { class: 'hero-kicker' }, 'Kuis refleksi'),
          h('h1', { tabindex: '-1' }, 'Kenali Dirimu Lebih Baik'),
          h('p', { class: 'quiz-lead' }, 'Jawab beberapa pertanyaan singkat untuk menemukan topik yang paling relevan dengan kondisimu saat ini.'),
          h('div', { class: 'quiz-note-box' },
            h('p', null, h('strong', null, 'Catatan penting: '), 'Kuis ini bersifat refleksi, bukan tes psikologis atau diagnosis. Hasilnya hanya saran materi yang bisa kamu jelajahi.')
          ),
          h('div', { class: 'quiz-actions' }, children)
        )
      ),
      'h1'
    );
  }

  function renderQuestion() {
    const q = QUESTIONS[current];
    const progress = Math.round(((current + 1) / QUESTIONS.length) * 100);
    const isLast = current === QUESTIONS.length - 1;

    const prev = h('button', {
      type: 'button',
      class: 'btn btn--ghost',
      disabled: current === 0,
      onclick: () => {
        if (current > 0) { current -= 1; renderQuestion(); }
      }
    }, 'Kembali');

    const next = h('button', {
      type: 'button',
      class: 'btn btn--primary',
      disabled: answers[current] === null,
      onclick: () => {
        if (answers[current] === null) return;
        if (!isLast) {
          current += 1;
          renderQuestion();
          return;
        }
        const totals = calcScores();
        const top = getTopCategories(totals);
        saveResult({ answers, totals, top, savedAt: new Date().toISOString() });
        renderResult(totals, top);
      }
    }, isLast ? 'Lihat hasil' : 'Lanjut');

    const options = q.options.map((opt, i) => {
      const input = h('input', {
        type: 'radio',
        name: `q${current}`,
        value: String(i),
        checked: answers[current] === i
      });
      input.addEventListener('change', () => {
        answers[current] = i;
        // Perbarui tampilan tanpa menggambar ulang seluruh pertanyaan,
        // supaya fokus keyboard tidak hilang.
        root.querySelectorAll('.quiz-option').forEach((label) => label.classList.remove('is-selected'));
        label.classList.add('is-selected');
        next.disabled = false;
      });
      const label = h('label', { class: `quiz-option${answers[current] === i ? ' is-selected' : ''}` },
        input,
        h('span', null, opt.text)
      );
      return label;
    });

    const progressBar = h('div', { class: 'quiz-progress-bar' });
    progressBar.style.width = `${progress}%`;

    mount(
      h('div', { class: 'quiz-shell' },
        h('div', { class: 'quiz-topbar' },
          h('p', { class: 'quiz-progress-text' }, `Pertanyaan ${current + 1} dari ${QUESTIONS.length}`),
          h('div', {
            class: 'quiz-progress',
            role: 'progressbar',
            'aria-valuemin': '0',
            'aria-valuemax': '100',
            'aria-valuenow': String(progress),
            'aria-label': 'Progres kuis'
          }, progressBar)
        ),
        h('fieldset', { class: 'quiz-question' },
          h('legend', { tabindex: '-1' }, q.text),
          h('div', { class: 'quiz-options' }, options)
        ),
        h('div', { class: 'quiz-actions quiz-actions--between' }, prev, next)
      ),
      'legend'
    );
  }

  function renderResult(totals, top) {
    const topCats = top.map((k) => CATEGORIES[k]).filter(Boolean);
    const score = (key) => (Number.isFinite(totals[key]) && totals[key] > 0 ? totals[key] : 0);
    const maxScore = Math.max(1, ...CATEGORY_KEYS.map(score));

    const retake = h('button', {
      type: 'button',
      class: 'btn btn--primary',
      onclick: () => {
        clearSaved();
        current = 0;
        answers = new Array(QUESTIONS.length).fill(null);
        renderIntro(null);
      }
    }, 'Ulangi kuis');

    const bars = CATEGORY_KEYS.map((key) => {
      const fill = h('div', { class: 'quiz-bar-fill' });
      fill.dataset.width = `${Math.round((score(key) / maxScore) * 100)}%`;
      return h('div', { class: 'quiz-bar-row' },
        h('div', { class: 'quiz-bar-head' },
          h('span', null, CATEGORIES[key].name),
          h('span', null, String(score(key)))
        ),
        h('div', { class: 'quiz-bar-track' }, fill)
      );
    });

    mount(
      h('div', { class: 'quiz-shell' },
        h('div', { class: 'quiz-result' },
          h('p', { class: 'hero-kicker' }, 'Hasil refleksimu'),
          h('h1', { tabindex: '-1' }, 'Topik yang bisa kamu jelajahi dulu'),
          h('p', { class: 'quiz-lead' }, 'Ini bukan label tentang siapa kamu. Ini hanya saran awal berdasarkan jawabanmu, supaya kamu tahu dari mana bisa mulai.'),
          h('div', { class: 'quiz-reco-grid' },
            topCats.map((cat) => h('article', { class: 'quiz-reco-card' },
              h('h2', null, cat.name),
              h('p', null, cat.desc),
              h('a', { class: 'text-link', href: ROOT + cat.url }, cat.cta)
            ))
          ),
          h('div', { class: 'quiz-bars', 'aria-label': 'Ringkasan refleksi' }, bars),
          h('div', { class: 'quiz-note-box' },
            h('p', null, h('strong', null, 'Ingat: '), 'Kalau kamu merasa kewalahan atau butuh bantuan lebih lanjut, kamu bisa berbicara dengan Guru BK, orang dewasa yang kamu percaya, atau tenaga profesional.')
          ),
          h('div', { class: 'quiz-actions' },
            retake,
            h('a', { class: 'btn btn--ghost', href: ROOT + 'index.html#edukasi' }, 'Lihat semua topik')
          )
        )
      ),
      'h1'
    );
    // Bar tumbuh dari 0 ke nilainya setelah elemen masuk ke halaman
    requestAnimationFrame(() => {
      root.querySelectorAll('.quiz-bar-fill').forEach((fill) => { fill.style.width = fill.dataset.width || '0%'; });
    });
  }

  renderIntro(loadSaved());
})();
