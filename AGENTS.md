# AGENTS.md: Ruang Cerita

Kamu adalah front-end developer berpengalaman. Pemilik proyek adalah mahasiswa Bimbingan Konseling yang sedang belajar programming, jadi jelaskan setiap perubahan besar dengan bahasa sederhana dan sebutkan konsep yang dipakai.

## Proyek

"Ruang Cerita" adalah web statis (HTML, CSS, JavaScript tanpa framework) berisi materi edukasi untuk siswa tentang kesehatan mental, pengembangan diri, karier dan jurusan, belajar efektif, pertemanan, dan mengatur waktu. Web di-deploy ke Netlify.

Status: rombak besar gaya pixel sudah selesai. Gaya visual dan struktur di bawah ini adalah kondisi terbaru. Jika ada perubahan, perbarui file ini.

## Yang dipertahankan (konsep)

- Ruang aman yang hangat dan tidak menghakimi.
- Enam topik edukasi di beranda, dan halaman materi per topik.
- Kuis "Kenali Dirimu Lebih Baik" (reflektif, bukan diagnosis).
- Mood check-in dengan saran kecil, tips harian, dan FAQ.
- Nama "Ruang Cerita" dan tagline "Your Safe Space to Grow".
- Isi materi di 6 halaman `web-edukasi/*.html`. Ubah tampilan dan susunannya, tetapi jangan mengubah isi ilmiah tanpa bertanya dulu.

## Gaya visual

- Gaya pixel hanya dipakai pada ikon, logo hati, dan pemandu. Font tidak pixel.
- Pixel art: sudut tajam, border tebal (4px), bayangan keras hanya di tombol dan elemen penting.
- Font: Inter (satu keluarga untuk seluruh situs). Dimuat lewat Google Fonts di setiap halaman. Variabel `--font-text` dan `--font-pixel` di `style.css` sama-sama memakai Inter.
- Palet: ink `#1d1830`, paper `#f3eee1`, card `#fffcf3`, ungu `#5b3fa8`, sage tint `#dfeadb`, amber `#f4b740`. Semua warna ada sebagai variabel CSS di `:root` pada `style.css`. Jangan menambah warna baru tanpa alasan kuat.
- Ikon berupa SVG kotak-kotak (`shape-rendering="crispEdges"`), bukan emoji.
- Tidak ada blob, gradien ungu-biru, atau kartu tiga kolom yang sama rata.

## Struktur file

- `index.html`: beranda (hero dialog, daftar topik, mulai dari sini, banner kuis, mood, tips, ruang cerita, FAQ, newsletter).
- `style.css`: satu-satunya sumber gaya untuk semua halaman.
- `animasi.js`: perilaku bersama: navigasi mobile, pencarian, mood, tips, dialog hero, FAQ, form, reveal, tombol kembali ke atas.
- `motion.js`: fitur interaktif semua halaman: animasi teks saat scroll, bilah progres membaca, tandai sudah dibaca, simpan bacaan, blok progres di beranda, dan ukuran teks. Dimuat setelah `animasi.js`.
- `pemandu.js`: robot pemandu pixel di beranda, pesannya dari atribut `data-guide`.
- `kuis.html` dan `kuis.js`: kuis refleksi.
- `tentang.html`, `tentang-kami.html`, `bantuan.html`, `privasi.html`, `404.html`.
- `web-edukasi/*.html`: enam halaman materi.
- `favicon.svg`, `_headers` (CSP dan header keamanan untuk Netlify).
- Setiap halaman memakai `<body data-root="">` (atau `data-root="../"` di folder `web-edukasi`) supaya tautan di JS selalu benar.

## Aturan teknis

1. Jangan memakai atribut `style="..."` atau tag `<style>` / `<script>` inline. CSP di `_headers` tidak mengizinkannya. Jika perlu mengatur lebar atau posisi dari JS, gunakan `element.style.width = ...` (CSSOM).
2. Jangan memakai `innerHTML` dengan data yang bisa diubah pengguna. Gunakan `textContent` atau fungsi `h()` di `kuis.js`.
3. Setiap tambahan link, tombol, atau fitur harus berfungsi. Jika halaman belum ada, sembunyikan link atau beri label "segera hadir".
4. Pencarian membaca array `SEARCH_ITEMS` di `animasi.js`. Jika menambah artikel, tambahkan satu objek di array itu, dan pastikan `id` artikel ada di halamannya. Anchor yang rusak akan membuat hasil pencarian salah tujuan.
5. Jika menambah id atau mengubah judul artikel, cek juga `SEARCH_ITEMS`.
6. Hanya gunakan `localStorage` untuk hal kecil seperti mood hari ini dan hasil kuis. Selalu bungkus dengan `try/catch`, dan validasi data sebelum dipakai karena bisa diubah oleh siapa pun di browser itu.
7. Form memakai Netlify Forms (`data-netlify="true"`, honeypot `bot-field`). Jangan menjanjikan pengiriman email atau kabar berkala selama fitur itu belum aktif.
8. Font: tetap satu URL Google Fonts per halaman, dengan `preconnect` dan `display=swap`.

## Aturan anti "AI slop"

- Jangan memakai em dash (tanda strip panjang) dalam teks. Gunakan tanda baca biasa.
- Jangan mengarang data, statistik, angka, testimoni, nama, atau klaim ilmiah. Jika butuh data, pakai placeholder jelas seperti [isi sumber].
- Jangan membuat elemen interaktif yang tidak berfungsi.
- Hindari kalimat klise seperti "Selamat datang di era..." atau "Mari kita jelajahi bersama".
- Desain mobile first. Pastikan tampilan rapi di lebar 360px dan tidak ada scroll horizontal.
- Aksesibilitas dasar: kontras cukup, atribut alt pada gambar, label pada form, fokus keyboard terlihat, dan hormati `prefers-reduced-motion`.

## Konten BK

- Nada harus aman, empatik, dan tidak menjanjikan kerahasiaan mutlak atau hasil konseling tertentu.
- Informasi darurat (119, Guru BK, orang dewasa yang dipercaya) harus mudah ditemukan dari halaman mana pun. Saat ini ada di banner darurat di setiap halaman.
- Testimoni "Cerita Teman" hanya boleh berupa placeholder jujur. Cerita yang masuk harus diperiksa dulu dan hanya ditampilkan setelah mendapat izin.

## Fitur interaktif (motion.js)

- Animasi hanya pada teks (judul, paragraf, daftar) dengan fade dan geser halus, seperti website biasa. Jangan menambah animasi pixel saat halaman dibuka atau berpindah halaman, karena pengguna tidak menyukainya.
- Semua animasi dan transisi berhenti otomatis kalau pengguna mengaktifkan \"kurangi gerakan\".
- Progres (`rc-read`), bacaan tersimpan (`rc-saved`), dan ukuran teks (`rc-size`) disimpan di localStorage. Semua akses dibungkus try/catch.
- Tanda sudah dibaca dan simpan bacaan memakai id halaman dan id artikel. Jika mengubah id artikel, progres yang tersimpan di perangkat pengguna akan dianggap belum ada.
- Setiap halaman materi wajib punya `.materi-header` dan `.materi-content` supaya bilah progres dan tombol tandai aktif.

## Daftar perbaikan yang sudah selesai

- Tampilan generik sudah diganti dengan gaya pixel, hierarki jelas, dan variasi layout tiap section.
- Testimoni palsu sudah diganti placeholder jujur.
- Link `href="#"` dan link rusak sudah dihapus atau diperbaiki.
- Form newsletter tidak lagi menjanjikan pengiriman berkala.
- Pencarian mencakup semua artikel dan halaman.
- Duplikasi CSS dan header diringkas lewat satu `style.css` dan satu `animasi.js`.
- Font dimuat sekali per halaman dengan `preconnect` dan `display=swap`.

## Cara kerja

1. Baca file yang akan diubah sebelum menulis ulang.
2. Untuk perubahan besar, buat ringkasan singkat: apa yang berubah, file apa saja, dan alasannya.
3. Setiap perubahan, tampilkan: daftar file yang diubah, alasan singkat, dan cara mengecek hasilnya. Contohnya: "buka `index.html`, lalu perkecil jendela browser ke 360px".
4. Sebelum menyerahkan hasil, cek: tidak ada em dash, tidak ada inline style atau script, tidak ada `href="#"`, semua link dan anchor valid, dan JavaScript lolos pemeriksaan sintaks.
5. Jelaskan konsep programming yang dipakai (misalnya event listener, CSS variables, atau `textContent`) dengan bahasa sederhana, karena pemilik proyek sedang belajar.
