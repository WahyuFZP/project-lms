# Laporan uji fase 4: Sinau CPNS

Tanggal: 14 Desember 2026. Lingkungan: Docker Desktop di Windows 11 (lingkungan dev), bukan VPS produksi.
Status: **belum bisa di-sign-off.** UAT belum dijalankan, dan latensi halaman Laravel harus diukur ulang di staging.

| Jenis | Hasil | Status |
| --- | --- | --- |
| Tes otomatis | PHPUnit 93 lulus (689 assertion), `go test` 8 lulus, 0 dilewati | Lulus |
| Load test | 1.000 peserta, 110.000 jawaban: p95 simpan 9 ms, error 0% | Lulus |
| Uji ketahanan | Engine di-`kill` dan Laravel dihentikan 16 detik di tengah ujian: 0 dari 22.000 jawaban ter-ACK hilang | Lulus |
| Keamanan | Tidak ada temuan kritis; 1 catatan deployment | Lulus |
| Aksesibilitas | axe 4.14.1 (WCAG 2.2 A/AA) di 14 halaman termasuk halaman ujian, terang dan gelap: 0 pelanggaran setelah 6 perbaikan. Ujian bisa dikerjakan penuh dengan keyboard | Lulus |
| Uji perangkat | 15 halaman × 360/375/1280 px × terang/gelap: 0 overflow, 0 teks terpotong | Lulus |
| UAT | Belum dijalankan (pemilik produk + 10 peserta) | Belum |

## 1. Tes otomatis

- `docker compose exec web php artisan test`: 93 lulus, 689 assertion, 0 dilewati.
- `go test ./...` di image build engine (Go 1.27.5) dengan `TEST_DATABASE_URL` ke database terpisah `engine_test`: 8 lulus, 0 dilewati. Tes Go menghapus skema database tujuannya, jadi jangan arahkan ke `lms`.

## 2. Load test

Alat: `engine/cmd/load` (Go, dependensi yang sudah dipakai engine; k6 tidak terpasang). Generator memainkan peran Laravel saat mulai ujian (membuat sesi dan menandatangani token), lalu tiap peserta mengambil sesi dan soal, menjawab 110 soal dengan jeda acak 2 sampai 6 detik, dan submit. Jalan di salinan database (`lms_load`) dan engine kedua yang dibatasi 2 CPU dan 1 GB memori, lalu keduanya dihapus.

Skenario: 1.000 peserta, mulai tersebar dalam 2 menit, paket 110 soal. Durasi 9 menit 42 detik, rata-rata 189 simpan/detik (desain lonjakan PRD: 200 req/detik).

| Operasi | n | p50 | p95 | p99 | maks | error |
| --- | --- | --- | --- | --- | --- | --- |
| Mulai sesi (DB) | 1.000 | 2 ms | 16 ms | 77 ms | 234 ms | 0 |
| Ambil sesi | 1.000 | 1 ms | 2 ms | 3 ms | 67 ms | 0 |
| Ambil soal | 1.000 | 1 ms | 1 ms | 2 ms | 3 ms | 0 |
| Simpan jawaban | 110.000 | 2 ms | 9 ms | 72 ms | 304 ms | 0 |
| Submit | 1.000 | 3 ms | 6 ms | 10 ms | 89 ms | 0 |

Semua 110.000 jawaban yang di-ACK ada di `exam_answers`, dan 1.000 sesi punya hasil.

Menjalankan ulang (sebelum setiap try-out akbar, fase 6): lihat komentar di atas `engine/cmd/load/main.go`.

**Batasan:** lonjakan mulai menulis sesi langsung ke database, tidak lewat `POST /tryouts/{id}/start` di Laravel, jadi kebutuhan 20 start/detik ke Laravel belum terukur. Latensi halaman Laravel dibahas di bagian 7.

## 3. Uji ketahanan

200 peserta menjawab tiap kurang lebih 1 detik. Pada detik ke-40, container engine di-`docker kill` dan container `web` (Laravel) dihentikan bersamaan; 16 detik kemudian keduanya dinyalakan lagi. Generator mengulang permintaan yang gagal seperti halaman ujian (galat jaringan, 5xx, 429).

- 411 percobaan simpan gagal saat padam; semuanya berhasil setelah diulang.
- Error akhir 0, jawaban ter-ACK yang hilang 0 dari 22.000, 200 sesi ter-skor.
- Laravel tidak ada di jalur simpan jawaban, jadi peserta tetap bisa menjawab saat Laravel mati; `/up` kembali 200 setelah dinyalakan.

## 4. Keamanan

| Cek | Bukti | Hasil |
| --- | --- | --- |
| Respons ujian tanpa bobot/kunci | Props halaman ujian hanya sessionId, token, engineUrl; soal dari engine tanpa `weight` (`TestQuestionsHideWeightsAndShuffleIsStable`); kunci hanya setelah submit (`test_review_shows_keys_only_after_submit`) | Lulus |
| Rate limit | Login: 5 percobaan lalu 429 (diuji langsung). Engine: 5 req/detik per sesi (`TestLimiter`). Checkout: 10/menit | Lulus |
| CSRF | `POST /login` tanpa token: 419 | Lulus |
| Akses lintas pengguna | Sesi, hasil, pembahasan, invoice, latihan milik orang lain: 404 (tes); 13 route admin baru: 403 untuk peserta (`AdminTest`) | Lulus |
| Token engine | Tanpa token atau token palsu: 401; token sesi lain: 403 (`TestAuth`); CORS hanya origin aplikasi (`TestPreflight`) | Lulus |
| SQL injection | Semua SQL Laravel memakai binding; satu-satunya penyambungan string di SQL engine adalah konstanta `grace` | Lulus |

Catatan untuk fase 5: `.env` dev berisi `APP_DEBUG=true`. Produksi wajib `APP_ENV=production` dan `APP_DEBUG=false`.

## 5. Aksesibilitas

- Kontras teks di atas latar kartu (dashboard, Materi, Latihan topik): terendah 4,62:1 (terang) dan 5,31:1 (gelap). Batas AA 4,5:1.
- Fokus keyboard: lima elemen hanya mengganti warna latar atau teks saat fokus, sekarang diberi ring 3 px seperti kontrol lain: baris riwayat try-out, baris riwayat pesanan, baris topik terlemah, ringkasan FAQ di beranda, dan kolom kunci 2FA.
- Elemen tanpa teks yang terlihat punya nama untuk pembaca layar (`sr-only`, `aria-label`).

### Audit axe

axe-core 4.14.1 (diunduh dari npm atas izin pemilik produk, tidak ditambahkan ke proyek) dengan aturan WCAG 2.0/2.1/2.2 A dan AA plus best practice. Diperiksa di tema terang dan gelap: beranda, dashboard, beli paket, invoice, materi (daftar dan isi), latihan (daftar dan soal), halaman ujian, hasil ujian, pembahasan, ranking, dan profil. Hasil akhir: 0 pelanggaran di semua halaman.

Temuan yang diperbaiki:

| Temuan | Halaman | Perbaikan |
| --- | --- | --- |
| Teks oranye (#f26b3d) di latar terang hanya 2,75:1 | Beranda (9 elemen) | Token baru `highlight-ink` (#b8441c di tema terang, 4,8:1) untuk teks oranye |
| Teks peringatan merah 4,36:1 | Profil (hapus akun) | Merah lebih gelap (red-700) |
| `dl` berisi `div > div > dt`, struktur tidak sah | Dashboard (kartu statistik) | `dt`/`dd` jadi anak langsung, tata letak pakai grid |
| Isi sidebar tidak berada dalam landmark | Semua halaman aplikasi | Sidebar desktop jadi `<aside aria-label="Menu utama">` |
| Fokus hilang ke `body` setelah dialog "Selesaikan ujian" ditutup | Ujian | Tombol Selesai jadi `DialogTrigger`, fokus kembali ke tombol |
| Lima elemen tanpa indikator fokus | Dashboard, beli paket, beranda, 2FA | Ring fokus 3 px |

Dibiarkan, dengan alasan:

- Watermark email di halaman ujian sengaja samar (kontras 1,1:1). Teks dekoratif, `aria-hidden`, dan termasuk pengecualian "incidental text" WCAG 1.4.3.
- Paragraf "Tentang" di beranda muncul kata demi kata saat di-scroll (mulai dari opasitas 20%). Teks penuh begitu paragraf mencapai tengah layar, dan pengguna dengan `prefers-reduced-motion` langsung melihat teks penuh. Pemilik produk bisa memilih menghapus efek ini bila ingin kontras penuh di setiap posisi scroll.

### Uji keyboard halaman ujian

Dijalankan dengan keyboard saja, tanpa mouse:

- Mulai try-out dari dashboard: fokus ke tombol "Ulangi", Enter, halaman ujian terbuka.
- Urutan Tab: Selesai, pilihan A sampai E, Ragu-ragu, Berikutnya, lalu nomor soal 1 sampai 110. Setiap elemen menampilkan ring fokus.
- Spasi pada pilihan B: `aria-checked` berubah, status "Semua jawaban tersimpan", penghitung jadi 1 dari 110. Jawaban tetap ada setelah halaman dimuat ulang.
- Enter pada Berikutnya: pindah ke soal 2.
- Enter pada Selesai: dialog terbuka dengan fokus di "Kembali ke soal" (pilihan aman). Escape menutup dialog dan fokus kembali ke Selesai.
- Tab ke "Kirim jawaban", Enter: ujian terkirim, halaman hasil terbuka.

Uji ini memakai 1 kuota akun `test@example.com` (14 menjadi 13) dan menambah satu hasil try-out di riwayatnya.

Catatan kecil: dialog setup 2FA (bawaan starter kit) juga dibuka tanpa `DialogTrigger`, jadi fokusnya bisa jatuh ke `body` saat ditutup. Tidak diuji di fase ini.

## 6. Uji perangkat

Diuji di browser bawaan dengan iframe selebar 360, 375, dan 1280 px, tema terang dan gelap, untuk 15 halaman peserta: dashboard, materi (daftar dan isi), latihan (daftar dan soal), soal tersimpan, beli paket, invoice, ranking (daftar dan detail), hasil ujian, pembahasan, dan tiga halaman pengaturan. Hasil: 0 scroll horizontal, 0 teks terpotong. Lima halaman admin diuji di 375 px pada fase 3.6.

**Batasan:** ini emulasi lebar layar di Chromium, bukan Android Chrome dan iPhone Safari sungguhan. Cek di perangkat asli masuk UAT.

## 7. Latensi halaman Laravel (NFR p95 < 500 ms)

Dashboard (respons Inertia JSON), 200 permintaan dengan 10 bersamaan:

| Konfigurasi | p50 | p95 |
| --- | --- | --- |
| Dev apa adanya | 605 ms | 744 ms |
| Dengan `php artisan optimize` | 468 ms | 605 ms |

Controller dashboard sendiri hanya 70 ms dengan 11 query (15 ms di database). Route kosong `/up` sudah 79 sampai 118 ms. Sisanya biaya lingkungan dev: berkas aplikasi dibaca lewat bind mount Windows, FrankenPHP tanpa worker mode, dan opcache memeriksa timestamp. **Angka ini tidak mewakili produksi dan harus diukur ulang di staging** dengan image produksi (kode di dalam image, `optimize`, opcache tanpa validasi timestamp, worker mode).

## 8. Perbaikan selama fase 4

- Enam temuan aksesibilitas, termasuk lima indikator fokus keyboard (bagian 5).
- Healthcheck container: `web` sekarang memeriksa `/up`. Image dasar memeriksa port admin Caddy 2019 yang tidak dibuka, sehingga `web`, `queue`, dan `scheduler` selalu "unhealthy". `queue` dan `scheduler` tidak punya server HTTP, jadi healthcheck-nya dimatikan.

## 9. Sisa sebelum sign-off

1. Ukur ulang latensi Laravel dan lonjakan start 20/detik di staging (fase 5).
2. UAT oleh pemilik produk dan 10 peserta uji coba, termasuk perangkat Android dan iPhone sungguhan.
3. Tanda tangan pemilik produk pada laporan ini.
