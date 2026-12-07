/* =========================================================
   Ruang Cerita - animasi.js
   Satu file JS bersama untuk semua halaman.

   Konsep yang dipakai:
   - Event listener: kode jalan saat pengguna klik, mengetik, atau scroll.
   - Array of objects: data materi untuk pencarian disimpan di satu tempat.
   - textContent, bukan innerHTML: teks dimasukkan sebagai teks biasa,
     bukan sebagai kode HTML, supaya aman dari XSS.
   - Setiap fitur dicek dulu: kalau elemennya tidak ada di halaman,
     fitur itu dilewati tanpa error.
   ========================================================= */
(() => {
  'use strict';

  document.documentElement.classList.add('js');

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  // Lokasi akar situs: '' di halaman utama, '../' di folder "web-edukasi".
  const ROOT = document.body.dataset.root || '';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // localStorage bisa diblokir browser (mode privat, kebijakan sekolah).
  // Semua akses dibungkus try/catch agar web tetap jalan.
  const storage = {
    get(key) {
      try { return window.localStorage.getItem(key); } catch { return null; }
    },
    set(key, value) {
      try { window.localStorage.setItem(key, value); } catch { /* abaikan */ }
    }
  };

  const todayKey = () => new Date().toLocaleDateString('en-CA');
  const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const hasOwn = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);

  // ---------- Data pencarian: semua topik, materi, artikel, panduan, dan halaman ----------
  // Sumber tunggal. Kalau menambah artikel baru, tambahkan satu objek di sini
  // dan pastikan id-nya ada di halaman yang dituju.
  const SEARCH_ITEMS = [
    // Topik utama
    { title: 'Kesehatan Mental', category: 'Topik', group: 'topik', desc: 'Mengenal stres, emosi, dan cara menjaga kesehatan mental sehari-hari.', url: 'web-edukasi/kesehatan-mental.html', keywords: 'stres cemas sedih lelah emosi napas istirahat overthinking burnout galau panik mental' },
    { title: 'Pengembangan Diri', category: 'Topik', group: 'topik', desc: 'Membangun kepercayaan diri, mengenal potensi, dan bertumbuh dengan langkah kecil.', url: 'web-edukasi/pengembangan-diri.html', keywords: 'percaya diri potensi kebiasaan tujuan mindset jurnal apresiasi insecure minder motivasi' },
    { title: 'Karier dan Jurusan', category: 'Topik', group: 'topik', desc: 'Mengenal minat, bakat, dan pertimbangan dalam memilih jurusan atau arah karier.', url: 'web-edukasi/karier.html', keywords: 'jurusan kuliah karier minat bakat riasec masa depan orang tua snbt utbk kerja' },
    { title: 'Belajar Efektif', category: 'Topik', group: 'topik', desc: 'Cara belajar yang lebih sesuai, fokus, dan tidak hanya mengandalkan hafalan.', url: 'web-edukasi/belajar-efektif.html', keywords: 'belajar fokus vak visual auditori kinestetik ujian catatan pomodoro hafalan nilai' },
    { title: 'Pertemanan', category: 'Topik', group: 'topik', desc: 'Komunikasi sehat, batasan diri, dan membangun hubungan yang saling menghargai.', url: 'web-edukasi/pertemanan.html', keywords: 'teman komunikasi asertif konflik batasan empati perundungan bullying toxic sosial' },
    { title: 'Atur Waktu', category: 'Topik', group: 'topik', desc: 'Menyusun prioritas, mengurangi penundaan, dan menjaga keseimbangan kegiatan.', url: 'web-edukasi/waktu.html', keywords: 'waktu prioritas jadwal menunda prokrastinasi istirahat produktif mager malas deadline' },

    // Materi utama per topik
    { title: 'Mengelola stres di sekolah dengan langkah kecil', category: 'Materi Kesehatan Mental', group: 'bacaan', desc: 'Mengenali tanda stres, jeda napas, memecah tugas besar, dan kapan perlu bantuan.', url: 'web-edukasi/kesehatan-mental.html#stres-sekolah', keywords: 'stres sekolah tanda stres burnout cemas napas tugas bantuan' },
    { title: 'Membangun kepercayaan diri dari langkah kecil', category: 'Materi Pengembangan Diri', group: 'bacaan', desc: 'Cara mengenal kekuatan diri, berhenti membandingkan diri, dan berani mencoba.', url: 'web-edukasi/pengembangan-diri.html#percaya-diri', keywords: 'percaya diri minder insecure potensi berkembang langkah kecil' },
    { title: 'Memilih jurusan dengan lebih sadar', category: 'Materi Karier dan Jurusan', group: 'bacaan', desc: 'Langkah memilih jurusan tanpa sekadar ikut-ikutan, sambil mengenali minat dan bakat.', url: 'web-edukasi/karier.html#pilih-jurusan', keywords: 'pilih jurusan kuliah bingung jurusan minat bakat masa depan' },
    { title: 'Menemukan cara belajar yang cocok', category: 'Materi Belajar Efektif', group: 'bacaan', desc: 'Mengenal gaya belajar visual, auditori, dan kinestetik (VAK) agar belajar lebih efektif.', url: 'web-edukasi/belajar-efektif.html#cara-belajar', keywords: 'cara belajar gaya belajar vak visual auditori kinestetik fokus' },
    { title: 'Komunikasi yang jujur dan tetap menghargai', category: 'Materi Pertemanan', group: 'bacaan', desc: 'Belajar komunikasi asertif agar pendapatmu tersampaikan tanpa menyakiti teman.', url: 'web-edukasi/pertemanan.html#komunikasi-jujur', keywords: 'komunikasi asertif jujur konflik menghargai teman bicara' },
    { title: 'Menyusun prioritas dengan lebih tenang', category: 'Materi Atur Waktu', group: 'bacaan', desc: 'Membedakan tugas penting dan mendesak supaya jadwal lebih terkendali.', url: 'web-edukasi/waktu.html#prioritas', keywords: 'prioritas penting mendesak eisenhower tugas jadwal waktu' },

    // Bacaan pendukung per topik
    { title: 'Mengenali emosi tanpa menghakimi diri sendiri', category: 'Bacaan Kesehatan Mental', group: 'bacaan', desc: 'Memberi nama pada perasaan agar lebih mudah dipahami.', url: 'web-edukasi/kesehatan-mental.html#artikel-emosi', keywords: 'emosi perasaan sedih marah kecewa galau' },
    { title: 'Istirahat yang cukup bukan tanda malas', category: 'Bacaan Kesehatan Mental', group: 'bacaan', desc: 'Tidur dan jeda membantu tubuh memulihkan energi.', url: 'web-edukasi/kesehatan-mental.html#artikel-istirahat', keywords: 'tidur istirahat lelah energi burnout malas' },
    { title: 'Berani meminta bantuan adalah langkah sehat', category: 'Bacaan Kesehatan Mental', group: 'bacaan', desc: 'Berbicara dengan Guru BK atau orang dewasa yang dipercaya.', url: 'web-edukasi/kesehatan-mental.html#artikel-bantuan', keywords: 'bantuan minta tolong guru bk dukungan curhat' },

    { title: 'Membangun kebiasaan baik tanpa memaksa diri', category: 'Bacaan Pengembangan Diri', group: 'bacaan', desc: 'Perubahan kecil yang konsisten sering lebih bertahan lama.', url: 'web-edukasi/pengembangan-diri.html#artikel-kebiasaan', keywords: 'kebiasaan konsisten rutin disiplin' },
    { title: 'Belajar dari kesalahan, bukan takut salah', category: 'Bacaan Pengembangan Diri', group: 'bacaan', desc: 'Kesalahan bisa menjadi sumber belajar.', url: 'web-edukasi/pengembangan-diri.html#artikel-mindset', keywords: 'salah gagal mindset belajar growth' },
    { title: 'Membuat tujuan yang jelas dan realistis', category: 'Bacaan Pengembangan Diri', group: 'bacaan', desc: 'Pecah tujuan besar menjadi langkah kecil yang bisa dilakukan minggu ini.', url: 'web-edukasi/pengembangan-diri.html#artikel-tujuan', keywords: 'tujuan target langkah kecil rencana' },

    { title: 'Tipe minat RIASEC', category: 'Bacaan Karier dan Jurusan', group: 'bacaan', desc: 'Enam kecenderungan minat menurut John Holland, sebagai bahan refleksi.', url: 'web-edukasi/karier.html#riasec', keywords: 'riasec holland realistic investigative artistic social enterprising conventional minat' },
    { title: 'Refleksi minat: apa yang membuatmu penasaran?', category: 'Bacaan Karier dan Jurusan', group: 'bacaan', desc: 'Pertanyaan untuk merenungkan minat dan hal yang membuatmu antusias belajar.', url: 'web-edukasi/karier.html#pertanyaan', keywords: 'minat refleksi penasaran jurusan' },
    { title: 'Apa yang benar-benar dipelajari di jurusan itu?', category: 'Bacaan Karier dan Jurusan', group: 'bacaan', desc: 'Cara mencari informasi nyata tentang mata kuliah dan keseharian di jurusan.', url: 'web-edukasi/karier.html#pertanyaan-eksplorasi', keywords: 'eksplorasi jurusan mata kuliah kurikulum informasi' },
    { title: 'Siapa yang bisa diajak bicara tentang jurusan?', category: 'Bacaan Karier dan Jurusan', group: 'bacaan', desc: 'Berdiskusi dengan Guru BK, kakak tingkat, atau orang tua dengan lebih tenang.', url: 'web-edukasi/karier.html#pertanyaan-diskusi', keywords: 'diskusi orang tua guru bk kakak tingkat jurusan' },

    { title: 'Target belajar yang kecil dan jelas', category: 'Bacaan Belajar Efektif', group: 'bacaan', desc: 'Targetkan satu subbab dan tiga pertanyaan, bukan semua bab sekaligus.', url: 'web-edukasi/belajar-efektif.html#artikel-target', keywords: 'target belajar subbab pertanyaan ujian' },
    { title: 'Catatan yang baik tidak harus indah', category: 'Bacaan Belajar Efektif', group: 'bacaan', desc: 'Catatan yang penting mudah dipahami saat dibaca kembali.', url: 'web-edukasi/belajar-efektif.html#artikel-catatan', keywords: 'catatan ringkasan kata kunci diagram belajar' },
    { title: 'Istirahat adalah bagian dari belajar', category: 'Bacaan Belajar Efektif', group: 'bacaan', desc: 'Otak perlu jeda untuk memproses informasi.', url: 'web-edukasi/belajar-efektif.html#artikel-istirahat-belajar', keywords: 'istirahat jeda fokus kebut semalam pomodoro' },

    { title: 'Batasan diri tanpa rasa bersalah', category: 'Bacaan Pertemanan', group: 'bacaan', desc: 'Menolak ajakan yang tidak sesuai kondisi kita bukan berarti egois.', url: 'web-edukasi/pertemanan.html#artikel-batasan', keywords: 'batasan menolak tidak sopan boundaries' },
    { title: 'Menjadi pendengar yang baik', category: 'Bacaan Pertemanan', group: 'bacaan', desc: 'Kadang teman hanya butuh didengar tanpa dihakimi.', url: 'web-edukasi/pertemanan.html#artikel-empati', keywords: 'empati mendengar dengar curhat teman' },
    { title: 'Saat pertemanan terasa tidak aman', category: 'Bacaan Pertemanan', group: 'bacaan', desc: 'Ceritakan kepada orang dewasa yang dipercaya jika mengalami perundungan.', url: 'web-edukasi/pertemanan.html#artikel-aman', keywords: 'aman perundungan tekanan bully bullying toxic' },

    { title: 'Prokrastinasi: kenapa kita suka menunda', category: 'Bacaan Atur Waktu', group: 'bacaan', desc: 'Menunda sering terjadi karena tugas terasa terlalu besar.', url: 'web-edukasi/waktu.html#artikel-prokrastinasi', keywords: 'menunda prokrastinasi mulai tugas mager malas' },
    { title: 'Jadwal yang baik itu fleksibel', category: 'Bacaan Atur Waktu', group: 'bacaan', desc: 'Sisakan ruang untuk hal tak terduga.', url: 'web-edukasi/waktu.html#artikel-rutinitas', keywords: 'jadwal rutinitas harian fleksibel' },
    { title: 'Produktif tidak harus selalu sibuk', category: 'Bacaan Atur Waktu', group: 'bacaan', desc: 'Produktif berarti melakukan hal penting dengan cara yang sehat.', url: 'web-edukasi/waktu.html#artikel-keseimbangan', keywords: 'seimbang produktif sibuk keseimbangan burnout' },

    // Fitur interaktif & panduan cepat
    { title: 'Kuis Kenali Dirimu Lebih Baik', category: 'Fitur Interaktif', group: 'fitur', desc: 'Kuis refleksi singkat untuk menemukan topik yang mungkin relevan dengan kondisimu.', url: 'kuis.html', keywords: 'kuis refleksi tes minat diri kenali rekomendasi' },
    { title: 'Cek Suasana Hati (Mood Check-in)', category: 'Fitur Interaktif', group: 'fitur', desc: 'Pilih perasaanmu hari ini dan dapatkan saran kecil yang aman serta relevan.', url: 'index.html#mood', keywords: 'mood suasana hati perasaan senang cemas sedih lelah cek' },
    { title: 'Latihan Napas 4-4-6', category: 'Fitur Interaktif', group: 'fitur', desc: 'Panduan napas sederhana 4 detik tarik, 4 detik tahan, 6 detik hembus saat pikiran penuh.', url: 'index.html#latihan-napas', keywords: 'napas latihan relaksasi panik cemas tenang 4-4-6 jeda' },
    { title: 'Mulai dari sini (Bacaan pilihan)', category: 'Panduan Beranda', group: 'fitur', desc: 'Pilihan bacaan awal jika kamu baru pertama kali membuka Ruang Cerita.', url: 'index.html#materi', keywords: 'mulai bacaan pilihan rekomendasi pemula' },
    { title: 'Ruang untuk cerita yang nyata', category: 'Fitur Interaktif', group: 'fitur', desc: 'Kirim cerita untuk diperiksa dan, jika sesuai serta sudah mendapat izin, ditampilkan tanpa data pribadi.', url: 'index.html#cerita', keywords: 'cerita kirim tulis pengalaman form curhat' },
    { title: 'Pertanyaan yang sering muncul (FAQ)', category: 'Panduan Beranda', group: 'fitur', desc: 'Jawaban tentang kerahasiaan, batasan materi, dan bantuan segera.', url: 'index.html#faq', keywords: 'faq pertanyaan kerahasiaan rahasia konseling' },
    { title: 'Jika ada bahaya saat ini (Darurat 119)', category: 'Panduan Bantuan', group: 'fitur', desc: 'Langkah cepat menghubungi orang dewasa terpercaya, Guru BK, atau layanan darurat 119.', url: 'bantuan.html#bahaya', keywords: 'darurat 119 bahaya aman segera tolong krisis' },
    { title: 'Langkah pertama saat butuh bantuan', category: 'Panduan Bantuan', group: 'fitur', desc: 'Cara sederhana memulai percakapan ketika perasaan terasa berat.', url: 'bantuan.html#langkah', keywords: 'langkah bantuan mulai bicara cerita dukungan' },
    { title: 'Kepada siapa kamu bisa bicara', category: 'Panduan Bantuan', group: 'fitur', desc: 'Daftar pihak terpercaya seperti Guru BK, wali kelas, orang tua, atau tenaga profesional.', url: 'bantuan.html#kepada', keywords: 'guru bk wali kelas orang tua konselor profesional bicara' },

    // Halaman situs
    { title: 'Bantuan dan Dukungan', category: 'Halaman', group: 'halaman', desc: 'Langkah aman saat kamu atau temanmu membutuhkan bantuan, termasuk informasi darurat.', url: 'bantuan.html', keywords: 'bantuan darurat 119 guru bk dukungan aman' },
    { title: 'Tentang Ruang Cerita', category: 'Halaman', group: 'halaman', desc: 'Apa itu Ruang Cerita, untuk siapa, dan batasannya.', url: 'tentang.html', keywords: 'tentang ruang cerita batasan profesional' },
    { title: 'Batasan Ruang Cerita', category: 'Halaman', group: 'halaman', desc: 'Penjelasan bahwa Ruang Cerita bersifat edukatif dan bukan pengganti konseling profesional.', url: 'tentang.html#batasan', keywords: 'batasan diagnosis terapi konseling profesional privasi' },
    { title: 'Tentang Kami (Tim Ruang Cerita)', category: 'Halaman', group: 'halaman', desc: 'Kenali tiga orang di balik pembuatan Ruang Cerita.', url: 'tentang-kami.html', keywords: 'tentang kami tim pembuat penyusun anggota profil penulis' },
    { title: 'Kebijakan Privasi', category: 'Halaman', group: 'halaman', desc: 'Data apa yang disimpan di browser dan apa yang dikirim lewat form.', url: 'privasi.html', keywords: 'privasi data kerahasiaan cookie form localstorage' },
    { title: 'Data yang tersimpan di browser', category: 'Halaman', group: 'halaman', desc: 'Penjelasan data lokal seperti mood, progres baca, dan hasil kuis di perangkatmu.', url: 'privasi.html#browser', keywords: 'data browser localstorage perangkat hapus' }
  ];

  const SEARCH_GROUPS = [
    { key: 'all', label: 'Semua' },
    { key: 'topik', label: 'Topik' },
    { key: 'bacaan', label: 'Materi & Bacaan' },
    { key: 'fitur', label: 'Fitur & Panduan' },
    { key: 'halaman', label: 'Halaman' }
  ];

  // ---------- Navigasi mobile ----------
  const navToggle = $('#navToggle');
  const siteNav = $('#siteNav');

  function setNav(open) {
    if (!navToggle || !siteNav) return;
    navToggle.setAttribute('aria-expanded', String(open));
    navToggle.setAttribute('aria-label', open ? 'Tutup menu navigasi' : 'Buka menu navigasi');
    siteNav.classList.toggle('is-open', open);
  }

  if (navToggle && siteNav) {
    navToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      setNav(navToggle.getAttribute('aria-expanded') !== 'true');
    });
    $$('a', siteNav).forEach((a) => a.addEventListener('click', () => setNav(false)));
    document.addEventListener('click', (e) => {
      if (navToggle.getAttribute('aria-expanded') !== 'true') return;
      if (!siteNav.contains(e.target)) setNav(false);
    });
  }

  // ---------- Pencarian ----------
  const searchOpen = $('#searchOpen');
  const searchOverlay = $('#searchOverlay');
  const searchClose = $('#searchClose');
  const searchForm = $('#searchForm');
  const searchInput = $('#searchInput');
  const searchResults = $('#searchResults');
  const searchChips = $$('.search-chip');
  let lastFocused = null;
  let activeResultIndex = -1;
  let activeSearchGroup = 'all';
  let searchClearBtn = null;
  let searchCountEl = null;
  let searchFilterBtns = [];

  // Buat pembungkus input + tombol hapus cepat secara otomatis lewat DOM
  // agar semua halaman HTML langsung mendapat fitur yang sama.
  if (searchInput && searchInput.parentElement) {
    const inputWrap = document.createElement('div');
    inputWrap.className = 'search-input-wrap';
    searchInput.parentElement.insertBefore(inputWrap, searchInput);
    inputWrap.appendChild(searchInput);

    searchClearBtn = document.createElement('button');
    searchClearBtn.type = 'button';
    searchClearBtn.className = 'search-clear';
    searchClearBtn.setAttribute('aria-label', 'Hapus kata kunci');
    searchClearBtn.textContent = '\u00d7';
    inputWrap.appendChild(searchClearBtn);
  }

  // Buat filter kategori + baris status jumlah hasil di atas daftar hasil.
  if (searchResults && searchResults.parentElement) {
    const filterBar = document.createElement('div');
    filterBar.className = 'search-filters';
    filterBar.setAttribute('role', 'group');
    filterBar.setAttribute('aria-label', 'Filter kategori pencarian');

    searchFilterBtns = SEARCH_GROUPS.map((group) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'search-filter-btn' + (group.key === 'all' ? ' is-active' : '');
      btn.dataset.group = group.key;
      btn.setAttribute('aria-pressed', String(group.key === 'all'));
      btn.textContent = group.label;
      btn.addEventListener('click', () => {
        activeSearchGroup = group.key;
        renderSearchResults(searchInput ? searchInput.value : '');
        if (searchInput) searchInput.focus();
      });
      filterBar.appendChild(btn);
      return btn;
    });

    const statusBar = document.createElement('div');
    statusBar.className = 'search-status-bar';

    searchCountEl = document.createElement('p');
    searchCountEl.className = 'search-count';
    searchCountEl.setAttribute('aria-live', 'polite');

    const kbdHint = document.createElement('span');
    kbdHint.className = 'search-kbd-hint';
    kbdHint.textContent = 'Panah pilih \u00b7 Enter buka \u00b7 Esc tutup';

    statusBar.append(searchCountEl, kbdHint);
    searchResults.parentElement.insertBefore(filterBar, searchResults);
    searchResults.parentElement.insertBefore(statusBar, searchResults);
  }

  function escapeRegex(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  // Sorot kata yang cocok secara aman dengan node DOM (bukan innerHTML).
  // Jumlah kata dibatasi dan diurutkan dari terpanjang agar regex tetap ringan (cegah ReDoS).
  function appendHighlightedText(parent, text, words) {
    if (!words.length) {
      parent.textContent = text;
      return;
    }
    const safeWords = words.slice(0, 8).sort((a, b) => b.length - a.length);
    const pattern = new RegExp(`(${safeWords.map(escapeRegex).join('|')})`, 'gi');
    const parts = text.split(pattern);
    parts.forEach((part) => {
      if (!part) return;
      const isMatch = safeWords.some((w) => part.toLowerCase() === w);
      if (isMatch) {
        const mark = document.createElement('mark');
        mark.className = 'search-mark';
        mark.textContent = part;
        parent.appendChild(mark);
      } else {
        parent.appendChild(document.createTextNode(part));
      }
    });
  }

  function updateSearchControls(query) {
    const trimmed = query.trim();
    const q = trimmed.toLowerCase();
    if (searchClearBtn) {
      searchClearBtn.classList.toggle('is-visible', trimmed.length > 0);
      searchClearBtn.tabIndex = trimmed.length > 0 ? 0 : -1;
    }
    searchChips.forEach((chip) => {
      const chipQuery = (chip.dataset.query || chip.textContent.trim()).toLowerCase();
      const active = q !== '' && q === chipQuery;
      chip.classList.toggle('is-active', active);
      chip.setAttribute('aria-pressed', String(active));
    });
  }

  function setActiveResult(nextIndex) {
    if (!searchResults) return;
    const links = $$('.search-result-item', searchResults);
    if (!links.length) {
      activeResultIndex = -1;
      return;
    }
    if (nextIndex < 0) nextIndex = links.length - 1;
    if (nextIndex >= links.length) nextIndex = 0;
    activeResultIndex = nextIndex;
    links.forEach((link, idx) => {
      const isCurrent = idx === activeResultIndex;
      link.classList.toggle('is-active', isCurrent);
      if (isCurrent) {
        link.scrollIntoView({ block: 'nearest', behavior: reduceMotion ? 'auto' : 'smooth' });
      }
    });
  }

  function clearSearchQuery() {
    activeSearchGroup = 'all';
    if (!searchInput) return;
    searchInput.value = '';
    renderSearchResults('');
    searchInput.focus();
  }

  // Nilai relevansi: judul yang cocok langsung tampil lebih atas daripada kecocokan di deskripsi/kata kunci.
  function scoreSearchItem(item, words, fullQuery) {
    const title = item.title.toLowerCase();
    const category = item.category.toLowerCase();
    const desc = item.desc.toLowerCase();
    const keywords = item.keywords.toLowerCase();
    let score = 0;
    if (title === fullQuery) score += 100;
    else if (title.startsWith(fullQuery)) score += 60;
    else if (title.includes(fullQuery)) score += 40;
    words.forEach((word) => {
      if (title.includes(word)) score += 20;
      if (category.includes(word)) score += 12;
      if (desc.includes(word)) score += 8;
      if (keywords.includes(word)) score += 6;
    });
    return score;
  }

  function renderSearchResults(query) {
    if (!searchResults) return;
    const trimmed = query.trim().slice(0, 100);
    const q = trimmed.toLowerCase();
    const words = q ? Array.from(new Set(q.split(/\s+/).filter(Boolean))).slice(0, 8) : [];

    const matchedAll = !words.length
      ? SEARCH_ITEMS
      : SEARCH_ITEMS
          .filter((item) => {
            const haystack = `${item.title} ${item.category} ${item.desc} ${item.keywords}`.toLowerCase();
            return words.every((word) => haystack.includes(word));
          })
          .sort((a, b) => scoreSearchItem(b, words, q) - scoreSearchItem(a, words, q));

    // Perbarui tombol filter kategori beserta jumlah hasil per kategori.
    searchFilterBtns.forEach((btn) => {
      const groupKey = btn.dataset.group;
      const meta = SEARCH_GROUPS.find((g) => g.key === groupKey);
      const count = groupKey === 'all'
        ? matchedAll.length
        : matchedAll.filter((item) => item.group === groupKey).length;
      const isActive = groupKey === activeSearchGroup;
      btn.classList.toggle('is-active', isActive);
      btn.setAttribute('aria-pressed', String(isActive));
      if (meta) btn.textContent = `${meta.label} (${count})`;
    });

    const items = activeSearchGroup === 'all'
      ? matchedAll
      : matchedAll.filter((item) => item.group === activeSearchGroup);

    activeResultIndex = -1;
    updateSearchControls(query);

    if (searchCountEl) {
      const activeGroupMeta = SEARCH_GROUPS.find((g) => g.key === activeSearchGroup);
      const groupSuffix = activeSearchGroup === 'all' || !activeGroupMeta ? '' : ` di ${activeGroupMeta.label}`;
      searchCountEl.textContent = !words.length
        ? `Menampilkan ${items.length} materi${groupSuffix}`
        : items.length
          ? `Ditemukan ${items.length} hasil${groupSuffix} untuk "${trimmed}"`
          : `Tidak ada hasil${groupSuffix} untuk "${trimmed}"`;
    }

    searchResults.replaceChildren();

    if (!items.length) {
      const box = document.createElement('div');
      box.className = 'search-empty-box';

      const empty = document.createElement('p');
      empty.className = 'search-empty';
      empty.textContent = 'Tidak ada materi yang cocok. Coba kata kunci lain, misalnya "stres" atau "jurusan".';

      const resetBtn = document.createElement('button');
      resetBtn.type = 'button';
      resetBtn.className = 'btn btn--ghost btn--sm';
      resetBtn.textContent = 'Reset pencarian';
      resetBtn.addEventListener('click', clearSearchQuery);

      box.append(empty, resetBtn);
      searchResults.appendChild(box);
      return;
    }

    items.forEach((item, idx) => {
      const link = document.createElement('a');
      link.className = 'search-result-item';
      link.href = ROOT + item.url;
      if (!reduceMotion && idx < 6) {
        link.style.animationDelay = `${idx * 25}ms`;
      }

      const meta = document.createElement('p');
      meta.className = 'result-meta';
      meta.textContent = item.category;

      const title = document.createElement('p');
      title.className = 'result-title';
      appendHighlightedText(title, item.title, words);

      const desc = document.createElement('p');
      desc.className = 'result-desc';
      appendHighlightedText(desc, item.desc, words);

      link.addEventListener('mouseenter', () => {
        if (activeResultIndex !== -1) {
          $$('.search-result-item.is-active', searchResults).forEach((el) => el.classList.remove('is-active'));
          activeResultIndex = -1;
        }
      });
      link.addEventListener('click', () => closeSearch());

      link.append(meta, title, desc);
      searchResults.appendChild(link);
    });
  }

  function getSearchFocusable() {
    if (!searchOverlay) return [];
    return $$('button, input, a[href]', searchOverlay).filter((el) => {
      if (el.disabled || el.offsetParent === null) return false;
      if (el === searchClearBtn && !el.classList.contains('is-visible')) return false;
      return true;
    });
  }

  function openSearch() {
    if (!searchOverlay) return;
    lastFocused = document.activeElement;
    setNav(false);
    searchOverlay.classList.add('is-open');
    searchOverlay.setAttribute('aria-hidden', 'false');
    document.documentElement.classList.add('no-scroll');
    renderSearchResults(searchInput ? searchInput.value : '');
    setTimeout(() => searchInput && searchInput.focus(), 60);
  }

  function closeSearch() {
    if (!searchOverlay || !searchOverlay.classList.contains('is-open')) return;
    searchOverlay.classList.remove('is-open');
    searchOverlay.setAttribute('aria-hidden', 'true');
    document.documentElement.classList.remove('no-scroll');
    const back = lastFocused && document.body.contains(lastFocused) ? lastFocused : searchOpen;
    if (back) back.focus();
  }

  if (searchOpen && searchOverlay) {
    searchOpen.addEventListener('click', openSearch);
    if (searchClose) searchClose.addEventListener('click', closeSearch);
    if (searchClearBtn) searchClearBtn.addEventListener('click', clearSearchQuery);

    searchOverlay.addEventListener('click', (e) => {
      if (e.target === searchOverlay) closeSearch();
    });

    // Fokus tetap di dalam kotak pencarian (focus trap) + navigasi panah.
    document.addEventListener('keydown', (e) => {
      if (!searchOverlay.classList.contains('is-open')) return;
      if (e.key === 'Escape') { closeSearch(); return; }
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveResult(activeResultIndex + 1);
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveResult(activeResultIndex - 1);
        return;
      }
      if (e.key === 'Enter' && activeResultIndex >= 0 && document.activeElement === searchInput) {
        const links = $$('.search-result-item', searchResults);
        if (links[activeResultIndex]) {
          e.preventDefault();
          links[activeResultIndex].click();
        }
        return;
      }
      if (e.key !== 'Tab') return;
      const items = getSearchFocusable();
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    });
  }

  if (searchForm && searchInput) {
    searchForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (activeResultIndex >= 0 && searchResults) {
        const links = $$('.search-result-item', searchResults);
        if (links[activeResultIndex]) {
          links[activeResultIndex].click();
          return;
        }
      }
      renderSearchResults(searchInput.value);
    });
    searchInput.addEventListener('input', () => renderSearchResults(searchInput.value));
  }

  searchChips.forEach((chip) => {
    chip.setAttribute('aria-pressed', 'false');
    chip.addEventListener('click', () => {
      if (!searchInput) return;
      const nextQuery = chip.dataset.query || chip.textContent.trim();
      const isSame = searchInput.value.trim().toLowerCase() === nextQuery.toLowerCase();
      searchInput.value = isSame ? '' : nextQuery;
      renderSearchResults(searchInput.value);
      searchInput.focus();
    });
  });

  // Tombol Escape menutup menu mobile; tombol "/" membuka pencarian.
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') setNav(false);
    if (e.key === '/' && searchOverlay && !searchOverlay.classList.contains('is-open')) {
      const tag = document.activeElement ? document.activeElement.tagName : '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      e.preventDefault();
      openSearch();
    }
  });

  // ---------- Mood check-in ----------
  const moodButtons = $$('.mood-btn');
  const moodResult = $('#moodResult');
  const moodTitle = $('#moodTitle');
  const moodText = $('#moodText');
  const moodLink = $('#moodLink');

  const MOODS = {
    senang: {
      title: 'Senang mendengarnya',
      text: 'Pertahankan hal-hal kecil yang membuat harimu terasa baik. Kalau kamu sedang punya energi lebih, ini juga waktu yang pas untuk mencoba hal baru atau mengenali kekuatan dirimu.',
      linkText: 'Baca materi Pengembangan Diri',
      href: 'web-edukasi/pengembangan-diri.html'
    },
    biasa: {
      title: 'Hari yang biasa juga tetap berarti',
      text: 'Tidak harus selalu semangat atau sedih. Kamu bisa memakai hari ini untuk mengenali apa yang kamu butuhkan, termasuk arah belajar atau rencana ke depan.',
      linkText: 'Lihat materi Karier dan Jurusan',
      href: 'web-edukasi/karier.html'
    },
    cemas: {
      title: 'Kalau kamu merasa cemas, itu wajar',
      text: 'Coba beri dirimu jeda sebentar. Tarik napas perlahan, lalu fokus pada satu hal kecil yang bisa kamu lakukan sekarang. Jika rasa cemas terasa berat atau terus berlangsung, bicarakan dengan orang dewasa yang kamu percaya atau Guru BK.',
      linkText: 'Baca materi Kesehatan Mental',
      href: 'web-edukasi/kesehatan-mental.html'
    },
    sedih: {
      title: 'Perasaan sedihmu layak diperhatikan',
      text: 'Kamu tidak harus memaksakan diri untuk langsung baik-baik saja. Bila memungkinkan, ceritakan apa yang kamu rasakan kepada orang yang kamu percaya. Jika perasaan ini terasa berat, Guru BK atau tenaga profesional dapat membantu.',
      linkText: 'Baca materi Kesehatan Mental',
      href: 'web-edukasi/kesehatan-mental.html'
    },
    lelah: {
      title: 'Lelah juga tanda kamu perlu jeda',
      text: 'Coba periksa ulang bebanmu hari ini. Istirahat cukup, minum air, dan menyusun prioritas bisa membantu. Kamu tidak harus menyelesaikan semuanya sekaligus.',
      linkText: 'Baca materi Atur Waktu',
      href: 'web-edukasi/waktu.html'
    }
  };

  function showMood(key, save) {
    if (!hasOwn(MOODS, key)) return;
    const mood = MOODS[key];
    if (!mood || !moodResult || !moodTitle || !moodText || !moodLink) return;

    moodButtons.forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.mood === key));
    });

    moodTitle.textContent = mood.title;
    moodText.textContent = mood.text;
    moodLink.textContent = mood.linkText;
    moodLink.href = ROOT + mood.href;
    moodResult.hidden = false;
    moodResult.classList.remove('is-pop');
    void moodResult.offsetWidth;
    moodResult.classList.add('is-pop');

    const moodBreathLink = $('#moodBreathLink');
    if (moodBreathLink) {
      moodBreathLink.hidden = !(key === 'cemas' || key === 'lelah' || key === 'sedih');
    }

    if (save) storage.set('rc-mood', JSON.stringify({ key, day: todayKey() }));
  }

  moodButtons.forEach((btn) => {
    btn.addEventListener('click', () => showMood(btn.dataset.mood, true));
  });

  if (moodButtons.length) {
    try {
      const saved = JSON.parse(storage.get('rc-mood') || 'null');
      if (saved && typeof saved.key === 'string' && saved.day === todayKey() && hasOwn(MOODS, saved.key)) {
        showMood(saved.key, false);
      }
    } catch { /* data lama dilewati */ }
  }

  // ---------- Tips harian ----------
  const tipText = $('#tipText');
  const tipNext = $('#tipNext');

  const TIPS = [
    'Tarik napas perlahan selama 4 detik, tahan 4 detik, lalu hembuskan 6 detik. Ulangi beberapa kali saat pikiran terasa penuh.',
    'Pecah tugas besar menjadi langkah kecil. Selesaikan satu langkah dulu, lalu lanjutkan berikutnya.',
    'Kalau kamu sedang lelah, istirahat sebentar itu wajar. Tubuh dan pikiran juga butuh jeda.',
    'Bandingkan dirimu dengan dirimu sendiri kemarin, bukan dengan orang lain.',
    'Tuliskan tiga hal kecil yang berjalan cukup baik hari ini, sesederhana apa pun itu.',
    'Belajar 25 menit lalu istirahat 5 menit bisa membantu menjaga fokus.',
    'Kalau ada yang mengganggu pikiranmu, coba ceritakan kepada orang yang kamu percaya.',
    'Tidak apa-apa kalau belum punya semua jawaban sekarang. Mengenal diri adalah proses.'
  ];

  if (tipText) {
    const now = new Date();
    const dayOfYear = Math.floor((now - new Date(now.getFullYear(), 0, 0)) / 86400000);
    let tipIndex = dayOfYear % TIPS.length;
    tipText.textContent = TIPS[tipIndex];

    if (tipNext) {
      tipNext.addEventListener('click', () => {
        let next = tipIndex;
        while (next === tipIndex) next = Math.floor(Math.random() * TIPS.length);
        tipIndex = next;
        tipText.textContent = TIPS[tipIndex];
      });
    }
  }

  // ---------- Dialog hero: teks diketik pelan + pilihan cepat ----------
  const dialogText = $('#dialogText');
  const dialogReplyLink = $('#dialogReplyLink');
  const dialogChoices = $$('.dialog-choice');
  let dialogTimer = null;

  function typeDialogText(full) {
    if (!dialogText) return;
    if (dialogTimer) {
      clearInterval(dialogTimer);
      dialogTimer = null;
    }

    if (reduceMotion) {
      dialogText.textContent = full;
      return;
    }

    const textNode = document.createTextNode('');
    const caret = document.createElement('span');
    caret.className = 'dialog-caret';
    caret.setAttribute('aria-hidden', 'true');
    dialogText.replaceChildren(textNode, caret);

    let i = 0;
    dialogTimer = setInterval(() => {
      i += 1;
      textNode.textContent = full.slice(0, i);
      if (i >= full.length) {
        clearInterval(dialogTimer);
        dialogTimer = null;
      }
    }, 24);
  }

  if (dialogText) {
    typeDialogText(dialogText.dataset.text || '');
  }

  dialogChoices.forEach((btn) => {
    btn.addEventListener('click', () => {
      dialogChoices.forEach((other) => other.setAttribute('aria-pressed', String(other === btn)));
      if (btn.dataset.reply) typeDialogText(btn.dataset.reply);
      if (dialogReplyLink && btn.dataset.href && btn.dataset.label) {
        dialogReplyLink.href = ROOT + btn.dataset.href;
        dialogReplyLink.textContent = btn.dataset.label;
        dialogReplyLink.hidden = false;
      }
    });
  });

  // ---------- Latihan napas 4-4-6 ----------
  const breathStart = $('#breathStart');
  const breathSquare = $('#breathSquare');
  const breathPhase = $('#breathPhase');

  if (breathStart && breathSquare && breathPhase) {
    const PHASES = [
      { key: 'inhale', label: 'Tarik napas pelan...', seconds: 4 },
      { key: 'hold', label: 'Tahan sebentar...', seconds: 4 },
      { key: 'exhale', label: 'Hembuskan perlahan...', seconds: 6 }
    ];
    let breathTimer = null;
    let phaseIndex = 0;
    let remaining = 0;

    function renderBreathState() {
      const p = PHASES[phaseIndex];
      breathSquare.dataset.phase = p.key;
      breathSquare.textContent = String(remaining);
      breathPhase.textContent = p.label;
    }

    function stopBreath() {
      if (breathTimer) {
        clearInterval(breathTimer);
        breathTimer = null;
      }
      breathSquare.dataset.phase = 'idle';
      breathSquare.textContent = '4-4-6';
      breathPhase.textContent = 'Tekan mulai kapan pun kamu butuh jeda.';
      breathStart.textContent = 'Mulai latihan';
      breathStart.setAttribute('aria-pressed', 'false');
    }

    function startBreath() {
      phaseIndex = 0;
      remaining = PHASES[0].seconds;
      breathStart.textContent = 'Hentikan';
      breathStart.setAttribute('aria-pressed', 'true');
      renderBreathState();

      breathTimer = setInterval(() => {
        remaining -= 1;
        if (remaining <= 0) {
          phaseIndex = (phaseIndex + 1) % PHASES.length;
          remaining = PHASES[phaseIndex].seconds;
        }
        renderBreathState();
      }, 1000);
    }

    breathStart.addEventListener('click', () => {
      if (breathTimer) stopBreath();
      else startBreath();
    });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden && breathTimer) stopBreath();
    });
  }

  // ---------- FAQ: hanya satu yang terbuka ----------
  const faqItems = $$('.faq-item');
  faqItems.forEach((item) => {
    item.addEventListener('toggle', () => {
      if (!item.open) return;
      faqItems.forEach((other) => { if (other !== item) other.open = false; });
    });
  });

  // ---------- Form (Google Sheets via Google Apps Script) ----------
  // Tempel URL Web App Google Apps Script kamu di sini (lihat google-apps-script/PANDUAN-SETUP.md).
  const STORY_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbyH6pf91HZxep_lxF-vx60fdmsTpFzrGoUE1eqXKUXGsnWpVTHeQtjzkXMXsGxN7OhU/exec';

  function isValidScriptUrl(url) {
    return typeof url === 'string' && /^https:\/\/script\.google\.com\/macros\/s\/[^/]+\/exec$/.test(url.trim());
  }

  function setFormFeedback(el, message, type) {
    if (!el) return;
    el.className = 'form-feedback';
    if (type) el.classList.add(`is-${type}`);
    el.textContent = message;
  }

  async function sendSheetForm(form, feedback, successMessage) {
    if (form.getAttribute('aria-busy') === 'true') return false;

    const honeypot = form.querySelector('input[name="bot-field"]');
    if (honeypot && honeypot.value.trim() !== '') {
      form.reset();
      return false;
    }

    if (!isValidScriptUrl(STORY_SCRIPT_URL)) {
      setFormFeedback(
        feedback,
        'Form sedang dalam tahap penyambungan. Coba lagi nanti, atau sampaikan langsung lewat Guru BK.',
        'error'
      );
      return false;
    }

    const lastSent = Number(form.dataset.lastSent || '0');
    if (lastSent && Date.now() - lastSent < 5000) {
      setFormFeedback(feedback, 'Tunggu sebentar sebelum mengirim lagi.', 'error');
      return false;
    }

    const button = form.querySelector('button[type="submit"]');
    const originalLabel = button ? button.textContent : '';

    if (button) {
      button.disabled = true;
      button.textContent = 'Mengirim...';
    }
    form.setAttribute('aria-busy', 'true');

    try {
      const body = new URLSearchParams(new FormData(form));
      const response = await fetch(STORY_SCRIPT_URL.trim(), {
        method: 'POST',
        redirect: 'follow',
        credentials: 'omit',
        body
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      let payload = null;
      const rawText = await response.text();
      try {
        payload = JSON.parse(rawText);
      } catch {
        payload = null;
      }
      if (!payload || payload.ok !== true) {
        console.error('[Ruang Cerita] Respons tidak valid dari Apps Script:', response.status, rawText.slice(0, 300));
        const serverMessage = payload && typeof payload.error === 'string' && payload.error.trim()
          ? payload.error.trim()
          : 'Pengiriman belum tercatat oleh server Google Sheets. Cek pengaturan Deploy Web App (Who has access: Anyone) lalu coba lagi.';
        setFormFeedback(feedback, serverMessage, 'error');
        return false;
      }

      form.dataset.lastSent = String(Date.now());
      form.reset();
      setFormFeedback(feedback, successMessage, 'success');
      return true;
    } catch (err) {
      console.error('[Ruang Cerita] Gagal mengirim form:', err);
      const isLocalFile = window.location.protocol === 'file:';
      const fallbackMessage = isLocalFile
        ? 'Browser memblokir pengiriman saat file dibuka langsung lewat file://. Jalankan lewat server lokal (http://localhost) atau coba langsung di domain Vercel.'
        : 'Form belum bisa terhubung. Coba lagi nanti, atau sampaikan lewat Guru BK.';
      setFormFeedback(feedback, fallbackMessage, 'error');
      return false;
    } finally {
      form.removeAttribute('aria-busy');
      if (button) {
        button.disabled = false;
        button.textContent = originalLabel;
      }
    }
  }

  const newsletterForm = $('#newsletterForm');
  const newsletterEmail = $('#newsletterEmail');
  const newsletterFeedback = $('#newsletterFeedback');

  if (newsletterForm && newsletterEmail && newsletterFeedback) {
    newsletterForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const email = newsletterEmail.value.trim();
      setFormFeedback(newsletterFeedback, '', '');

      if (email.length > 120 || !EMAIL_PATTERN.test(email)) {
        setFormFeedback(newsletterFeedback, 'Masukkan alamat email yang valid (maksimal 120 karakter), misalnya nama@email.com.', 'error');
        newsletterEmail.focus();
        return;
      }

      sendSheetForm(
        newsletterForm,
        newsletterFeedback,
        'Terima kasih, email kamu sudah kami catat. Kabar berkala belum aktif, jadi belum ada email yang dikirim.'
      );
    });
  }

  const storyForm = $('#storyForm');
  const storyText = $('#storyText');
  const storyCount = $('#storyCount');
  const storyFeedback = $('#storyFeedback');

  if (storyText && storyCount) {
    const updateStoryCount = () => {
      storyCount.textContent = `${storyText.value.length} / 2000`;
    };
    storyText.addEventListener('input', updateStoryCount);
    updateStoryCount();
  }

  if (storyForm && storyFeedback) {
    storyForm.addEventListener('submit', (e) => {
      e.preventDefault();

      const nameField = $('#storyName');
      const emailField = $('#storyEmail');
      const consentField = $('#storyConsent');
      const name = nameField ? nameField.value.trim() : '';
      const email = emailField ? emailField.value.trim() : '';
      const story = storyText ? storyText.value.trim() : '';

      setFormFeedback(storyFeedback, '', '');

      if (name.length < 2 || name.length > 60) {
        setFormFeedback(storyFeedback, 'Isi nama atau inisial antara 2 sampai 60 karakter, ya.', 'error');
        if (nameField) nameField.focus();
        return;
      }

      if (email && (email.length > 120 || !EMAIL_PATTERN.test(email))) {
        setFormFeedback(storyFeedback, 'Email yang kamu isi belum valid. Kosongkan jika tidak ingin mencantumkan email.', 'error');
        if (emailField) emailField.focus();
        return;
      }

      if (story.length < 40 || story.length > 2000) {
        setFormFeedback(storyFeedback, 'Panjang cerita harus antara 40 sampai 2000 karakter agar cukup jelas.', 'error');
        if (storyText) storyText.focus();
        return;
      }

      if (!consentField || !consentField.checked) {
        setFormFeedback(storyFeedback, 'Centang izin dulu sebelum mengirim cerita.', 'error');
        if (consentField) consentField.focus();
        return;
      }

      sendSheetForm(
        storyForm,
        storyFeedback,
        'Terima kasih. Ceritamu sudah terkirim dan akan diperiksa dulu sebelum ditampilkan.'
      ).then((ok) => {
        if (ok && storyCount) storyCount.textContent = '0 / 2000';
      });
    });
  }

  // ---------- Daftar cerita yang sudah disetujui (dari Google Sheets) ----------
  const storyList = $('#storyList');
  const storyPlaceholder = $('#storyPlaceholder');

  function createStoryCard(item) {
    const card = document.createElement('article');
    card.className = 'story-card';

    const meta = document.createElement('div');
    meta.className = 'story-card-meta';

    const author = document.createElement('p');
    author.className = 'story-card-author';
    author.textContent = item.nama;
    meta.appendChild(author);

    if (item.tanggal) {
      const date = document.createElement('p');
      date.className = 'story-card-date';
      date.textContent = item.tanggal;
      meta.appendChild(date);
    }

    const body = document.createElement('p');
    body.className = 'story-card-body';
    body.textContent = item.cerita;

    card.append(meta, body);
    return card;
  }

  async function loadApprovedStories() {
    if (!storyList || !isValidScriptUrl(STORY_SCRIPT_URL)) return;

    try {
      const response = await fetch(STORY_SCRIPT_URL.trim(), {
        method: 'GET',
        redirect: 'follow',
        credentials: 'omit'
      });
      if (!response.ok) return;
      const data = await response.json();
      if (!data || !data.ok || !Array.isArray(data.stories)) return;

      const validStories = data.stories
        .filter((item) => item && typeof item.nama === 'string' && typeof item.cerita === 'string')
        .map((item) => ({
          nama: item.nama.trim().slice(0, 60),
          cerita: item.cerita.trim().slice(0, 2000),
          tanggal: typeof item.tanggal === 'string' ? item.tanggal.trim().slice(0, 40) : ''
        }))
        .filter((item) => item.nama && item.cerita);

      if (!validStories.length) return;

      const INITIAL_VISIBLE = 3;
      let expanded = false;

      const renderFeed = () => {
        storyList.replaceChildren();

        const note = document.createElement('p');
        note.className = 'story-feed-note';
        note.textContent = 'Cerita berikut sudah diperiksa dan ditampilkan atas izin pengirim tanpa data pribadi.';
        storyList.appendChild(note);

        const visible = expanded ? validStories : validStories.slice(0, INITIAL_VISIBLE);
        visible.forEach((item) => storyList.appendChild(createStoryCard(item)));

        if (validStories.length > INITIAL_VISIBLE) {
          const actions = document.createElement('div');
          actions.className = 'story-feed-actions';

          const toggleBtn = document.createElement('button');
          toggleBtn.type = 'button';
          toggleBtn.className = 'btn btn--ghost btn--sm';
          toggleBtn.textContent = expanded
            ? 'Tampilkan lebih sedikit'
            : `Lihat ${validStories.length - INITIAL_VISIBLE} cerita lainnya`;
          toggleBtn.addEventListener('click', () => {
            expanded = !expanded;
            renderFeed();
          });

          actions.appendChild(toggleBtn);
          storyList.appendChild(actions);
        }
      };

      renderFeed();
      if (storyPlaceholder) storyPlaceholder.hidden = true;
      storyList.hidden = false;
    } catch {
      // Jika gagal memuat, biarkan kotak placeholder tetap tampil dengan tenang.
    }
  }

  loadApprovedStories();

  // ---------- Muncul saat di-scroll ----------
  const reveals = $$('.reveal');
  if (reveals.length) {
    if (reduceMotion || !('IntersectionObserver' in window)) {
      reveals.forEach((el) => el.classList.add('is-visible'));
    } else {
      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
      reveals.forEach((el) => observer.observe(el));
    }
  }

  // ---------- Tombol kembali ke atas ----------
  const backToTop = $('#backToTop');
  if (backToTop) {
    const toggleBackToTop = () => {
      backToTop.classList.toggle('is-visible', window.scrollY > 500);
    };
    window.addEventListener('scroll', toggleBackToTop, { passive: true });
    toggleBackToTop();
    backToTop.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    });
  }

  // ---------- Progres baca & penanda selesai di halaman materi ----------
  const readProgressBar = $('#readProgressBar');
  if (readProgressBar) {
    const updateReadProgress = () => {
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      const pct = maxScroll > 0 ? Math.min(100, Math.max(0, Math.round((window.scrollY / maxScroll) * 100))) : 0;
      readProgressBar.style.width = `${pct}%`;
    };
    window.addEventListener('scroll', updateReadProgress, { passive: true });
    updateReadProgress();
  }

  const readDoneBtn = $('#readDoneBtn');
  const readDoneStatus = $('#readDoneStatus');
  if (readDoneBtn && readDoneBtn.dataset.topic) {
    // Petakan slug pendek pada atribut data-topic ke slug halaman yang dipakai motion.js & beranda.
    const TOPIC_SLUG_MAP = {
      mental: 'kesehatan-mental',
      diri: 'pengembangan-diri',
      karier: 'karier',
      belajar: 'belajar-efektif',
      pertemanan: 'pertemanan',
      waktu: 'waktu'
    };
    const rawTopic = readDoneBtn.dataset.topic;
    const topicSlug = hasOwn(TOPIC_SLUG_MAP, rawTopic) ? TOPIC_SLUG_MAP[rawTopic] : null;
    const VALID_SLUGS = Object.values(TOPIC_SLUG_MAP);
    const READ_KEY = 'rc-read';

    const loadReadTopics = () => {
      try {
        const parsed = JSON.parse(storage.get(READ_KEY) || '[]');
        if (!Array.isArray(parsed)) return [];
        return Array.from(new Set(
          parsed
            .filter((item) => typeof item === 'string')
            .map((item) => item.trim().replace(/\s+/g, '-'))
            .filter((item) => VALID_SLUGS.includes(item))
        ));
      } catch {
        return [];
      }
    };

    const renderReadState = () => {
      if (!topicSlug) return;
      const done = loadReadTopics().includes(topicSlug);
      readDoneBtn.classList.toggle('is-done', done);
      readDoneBtn.setAttribute('aria-pressed', String(done));
      readDoneBtn.textContent = done ? 'Sudah dibaca' : 'Tandai sudah dibaca';
      if (readDoneStatus) {
        readDoneStatus.textContent = done
          ? 'Topik ini sudah kamu tandai selesai dibaca. Progresmu tampil di beranda.'
          : 'Sudah selesai membaca topik ini?';
      }
    };

    renderReadState();
    window.addEventListener('rc-read-changed', renderReadState);

    readDoneBtn.addEventListener('click', () => {
      const readTopics = loadReadTopics();
      const exists = readTopics.includes(topicSlug);
      const next = exists ? readTopics.filter((item) => item !== topicSlug) : [...readTopics, topicSlug];
      storage.set(READ_KEY, JSON.stringify(next));
      renderReadState();
      window.dispatchEvent(new CustomEvent('rc-read-changed'));
    });
  }

  // ---------- Tahun di footer ----------
  const yearEl = $('#year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());
})();
