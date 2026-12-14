# PRD: Sinau CPNS, LMS Try-out CPNS (Laravel + Go)

Versi 2.0 · 14 Des 2026 · menggantikan PRD v1 (4 Des 2026)

Dokumen ini disusun dengan **metode waterfall**. Isinya urut dari fase 1 (kebutuhan) sampai fase 6 (pemeliharaan). Satu fase baru boleh dimulai setelah fase sebelumnya selesai dan disetujui (sign-off). Perubahan kebutuhan setelah sign-off masuk lewat *change request* (bagian 8), tidak langsung diubah di tengah fase.

**Perubahan dari v1**

| Topik | v1 | v2 | Alasan |
| --- | --- | --- | --- |
| Target kapasitas | 1.000–10.000 ujian serentak | **1.000 ujian serentak** | Keputusan pemilik produk, 14 Des 2026 |
| Stack | Laravel 13, PHP 8.4, Go 1.23+, Postgres 16, Redis | Versi rilis terbaru per Des 2026 (bagian 2.1), Redis tidak wajib | Skala 1.000 cukup dengan database queue dan cache |
| Metode kerja | Roadmap 4 fase dengan gate | Waterfall 6 fase dengan sign-off | Permintaan pemilik produk |
| Kebutuhan LMS | Materi, ranking, analitik | Ditambah latihan per topik, soal tersimpan, target harian dan streak, posisi formasi, pengumuman | Fitur wajib LMS belajar mandiri |
| Visual kartu | Tidak diatur | Setiap kartu wajib punya ilustrasi dan latar orisinal | Permintaan pemilik produk (bagian 2.6) |

---

## Fase 1: Kebutuhan (Requirements)

### 1.1 Ringkasan eksekutif

- **Masalah:** Pelamar CPNS butuh latihan yang meniru CAT BKN dan tahu persis kelemahannya. Latihan gratis yang tersebar tidak memakai aturan penilaian resmi dan tidak menyimpan progres.
- **Solusi:** Platform B2C berbayar dengan simulasi CAT SKD sesuai KepmenPANRB 674/2026, SKB untuk 5–10 formasi teratas, materi belajar per topik, dan analitik kelemahan.
- **Kriteria sukses (90 hari setelah launch):**

| Metrik | Target |
| --- | --- |
| Jawaban hilang (laporan valid) | 0 |
| p95 simpan jawaban pada 1.000 ujian serentak | < 150 ms |
| Error rate endpoint ujian saat puncak | < 0,1% |
| Penyelesaian try-out (mulai sampai submit) | ≥ 85% |
| Peserta berbayar yang mengulang try-out ≥ 3 kali | ≥ 50% |
| Konversi daftar ke bayar | ≥ 8% (asumsi, divalidasi setelah launch) |

### 1.2 Persona

| Persona | Kebutuhan | Implikasi produk |
| --- | --- | --- |
| Fresh graduate (22–27) | Banyak latihan, ranking sebagai motivasi | Banyak paket, leaderboard, streak |
| Pekerja beralih karier (28–35) | Waktu sempit, ingin tahu kelemahan | Analitik per topik, latihan 10 soal tanpa kuota |
| Pelamar SKB formasi tertentu | Soal teknis sesuai jabatan | Bank soal SKB per formasi |
| Admin konten (internal) | Menulis soal cepat dan aman | Editor soal, impor Excel, review 2 tahap |
| Admin operasional (internal) | Jadwal try-out akbar, cek pembayaran | Penjadwalan event, dasbor transaksi |

Peserta mayoritas belajar dari HP Android (Chrome) dengan koneksi tidak stabil.

### 1.3 Kebutuhan wajib LMS

Daftar ini adalah lingkup yang dikunci saat sign-off fase 1. Kolom **Status** menunjukkan keadaan kode per 14 Des 2026.

| # | Modul | Kebutuhan wajib (P0) | Status |
| --- | --- | --- | --- |
| M1 | Akun dan peran | Daftar email + password, verifikasi email, reset password, 2FA opsional, peran `user` dan `admin`, pilih formasi target, hapus akun | Selesai (tanpa Google OAuth) |
| M2 | Katalog dan pembayaran | Paket (kuota attempt + masa aktif), checkout QRIS/VA/e-wallet, webhook, invoice, voucher | Belum (kuota attempt sudah ada) |
| M3 | Exam engine CAT | Mulai sesi, ambil soal, simpan jawaban, ragu-ragu, timer server, submit/auto-submit, scoring | Selesai (Go) |
| M4 | Hasil dan pembahasan | Skor per subtes, status ambang batas, pembahasan per soal, filter salah/ragu-ragu | Selesai |
| M5 | Try-out akbar dan ranking | Jadwal event, ranking nasional dan per formasi, pembahasan dibuka setelah event | Selesai |
| M6 | Latihan per topik | 10 soal acak per topik, tanpa kuota dan timer, kunci langsung tampil | Selesai |
| M7 | Soal tersimpan | Simpan soal dari pembahasan, daftar soal tersimpan | Selesai |
| M8 | Progres belajar | Statistik, grafik skor per subtes, topik terlemah, target harian 20 soal, streak harian (WIB), posisi di formasi | Selesai |
| M9 | Materi (LMS) | Modul teks + video embed per topik, tandai selesai, progres per modul, rekomendasi dari topik terlemah, kuis akhir bab | Belum |
| M10 | SKB | Blueprint SKB per formasi, bank soal 5–10 formasi teratas | Belum (engine siap) |
| M11 | Pengumuman dan notifikasi | Pengumuman admin di dasbor; email: verifikasi, invoice, pengingat try-out akbar H-1 | Selesai |
| M12 | Admin | CRUD soal, impor Excel, review 2 tahap, blueprint paket, jadwal event, dasbor transaksi, kelola materi, kelola pengguna | Selesai kecuali editor blueprint (paket dibuat lewat seeder atau `skb:package`) |

### 1.4 User stories dan kriteria selesai

**US-1.** Sebagai peserta, saya ingin mengerjakan try-out yang terasa seperti CAT BKN, supaya saya terbiasa dengan ujian aslinya.
- 110 soal, 100 menit, urutan subtes TWK lalu TIU lalu TKP, opsi diacak per peserta.
- Timer dihitung dari `deadline_at` server, bukan jam HP.
- Jawaban yang sudah disimpan tetap ada setelah refresh, sinyal putus, atau ganti perangkat.

**US-2.** Sebagai peserta, saya ingin tahu skor dan kelemahan saya setelah submit, supaya saya tahu apa yang harus dipelajari.
- Skor per subtes dan total tampil kurang dari 2 detik setelah submit.
- Status lolos hanya jika ketiga ambang batas terpenuhi.
- Tiga topik dengan persentase poin terendah tampil di dasbor.

**US-3.** Sebagai peserta, saya ingin berlatih topik lemah tanpa menghabiskan kuota, supaya saya bisa memperbaikinya.
- Satu klik dari "Topik terlemah" membuka latihan 10 soal topik itu.
- Soal dari try-out akbar yang pembahasannya belum dibuka tidak pernah muncul di latihan.

**US-4.** Sebagai peserta, saya ingin membeli paket dengan QRIS atau VA, supaya saya bisa ikut try-out berbayar.
- Kuota hanya bertambah dari webhook yang tanda tangannya valid, bukan dari halaman redirect.
- Webhook yang dikirim dua kali tidak menambah kuota dua kali.

**US-5.** Sebagai peserta, saya ingin membaca materi per topik, supaya saya bisa belajar sebelum latihan.
- Setiap topik punya minimal satu modul. Progres modul tersimpan per pengguna.
- Kuis akhir bab memakai mesin latihan topik (M6).

**US-6.** Sebagai admin konten, saya ingin mengimpor soal dari Excel dan meminta review, supaya soal yang terbit sudah diperiksa orang lain.
- Penulis soal tidak bisa menyetujui soalnya sendiri.
- Soal yang sudah terbit tidak diubah; perubahan membuat versi baru.

**US-7.** Sebagai peserta, saya ingin melihat posisi saya di antara pelamar formasi yang sama, supaya saya tahu seberapa jauh dari target.
- Peringkat dihitung dari attempt pertama di setiap try-out akbar.
- Nama peserta lain disamarkan (nama depan + inisial), sesuai UU PDP.

### 1.5 Aturan bisnis SKD (KepmenPANRB 674/2026)

| Subtes | Soal | Penilaian | Maks | Ambang umum |
| --- | --- | --- | --- | --- |
| TWK | 30 | Benar 5, salah/kosong 0 | 150 | 65 |
| TIU | 35 | Benar 5, salah/kosong 0 | 175 | 80 |
| TKP | 45 | Setiap opsi berbobot 1–5 | 225 | 166 |
| **Total** | **110** | | **550** | |

- Ambang batas disimpan per blueprint, bukan di kode. Formasi khusus dan sekolah kedinasan punya ambang sendiri (TKP kedinasan 2026 = 156).
- Kuota berkurang saat sesi dimulai, bukan saat submit.
- Kunci dan bobot tidak pernah dikirim ke browser sebelum sesi selesai.
- Tie-breaker ranking: total, lalu TKP, TIU, TWK. *Asumsi, perlu konfirmasi BKN.*

Sumber: [CNBC Indonesia](https://cnbcindonesia.com/news/20261128091856-4-789277/passing-grade-cpns-2026-resmi-ditetapkan-ini-rinciannya), [industry.co.id](https://www.industry.co.id/read/160042/passing-grade-cpns-2026-minimal-berapa-soal-harus-dijawab-benar).

### 1.6 Di luar lingkup (non-goals)

- Multi-tenant untuk bimbel atau instansi.
- Live class dan video conference.
- Aplikasi mobile native (web responsif sudah cukup).
- Proctoring kamera dan generator soal berbasis AI.
- SKB di luar 5–10 formasi teratas.
- Logo atau lambang resmi instansi di produk (bagian 2.6).

### 1.7 Kebutuhan non-fungsional

Perhitungan beban untuk **1.000 ujian serentak**:
- Simpan jawaban rata-rata: 1.000 × 110 jawaban / 6.000 detik ≈ **18 tulis/detik**.
- Lonjakan mulai: 1.000 sesi dalam 2 menit ≈ **8 start/detik** ke Laravel.
- Burst ke Go (resume + ambil soal + simpan): rancang untuk **200 request/detik**, 10× rata-rata.

| Area | Kebutuhan | Cara verifikasi |
| --- | --- | --- |
| Kapasitas | 1.000 sesi aktif, 200 req/detik ke Go, 20 start/detik ke Laravel | Load test k6 sebelum setiap try-out akbar |
| Latensi | p95 simpan jawaban < 150 ms, p95 ambil soal < 300 ms, p95 halaman Inertia < 500 ms | Log latensi + k6 |
| Durabilitas | Jawaban yang sudah di-ACK tidak boleh hilang | Matikan container Go di tengah ujian, lalu cek jawaban |
| Ketersediaan | 99,9% selama jendela event; tidak ada deploy saat event berjalan | Freeze window |
| Keamanan | JWT EdDSA berumur pendek, rate limit 5 req/detik per sesi, CSRF, secret hanya di env | Tes otomatis: respons ujian tanpa `weight` |
| Anti-curang ringan | Satu sesi aktif per user, opsi diacak, log blur/visibilitychange | Ditandai di admin, tanpa diskualifikasi otomatis |
| Data pribadi | UU PDP: persetujuan saat daftar, hapus akun, nama disamarkan di ranking | Checklist PDP |
| Aksesibilitas | WCAG 2.2 AA: kontras ≥ 4,5:1, semua kontrol bisa dipakai dengan keyboard, target sentuh ≥ 44 px | Audit axe + uji keyboard |
| Performa halaman | Lighthouse mobile landing ≥ 80, tanpa web font eksternal | Lighthouse (sekarang 82) |
| Responsif | Tidak ada scroll horizontal di lebar 360 px | Uji di 360/375/768/1280 px |

**Sign-off fase 1:** pemilik produk menyetujui tabel 1.3, user stories 1.4, dan kebutuhan non-fungsional 1.7.

---

## Fase 2: Desain sistem (Design)

### 2.1 Stack (rilis terbaru per 14 Des 2026)

| Lapisan | Target | Terpasang sekarang | Catatan |
| --- | --- | --- | --- |
| Backend utama | Laravel 13.46 | 13.46 (`^13.46`) | Rilis 13.46.0 tanggal 8 Des 2026 ([GitHub](https://github.com/laravel/framework/releases)) |
| PHP | 8.6 | 8.6.0 (FrankenPHP, + ekstensi `mbstring`) | PHP 8.6 rilis 19 Nov 2026 ([php.net](https://www.php.net/releases/8.6/en.php)). Naik versi hanya setelah seluruh tes lulus; bila ada paket yang belum mendukung, tetap di 8.5 |
| App server | FrankenPHP (`php-server`), Octane bila perlu | FrankenPHP | Pada 1.000 ujian serentak beban Laravel ≈ 20 req/detik, Octane belum wajib |
| Frontend | Inertia v3 + React 19.2 + TypeScript + Tailwind 4, SSR | Sama | Satu stack UI untuk peserta dan admin |
| Node (build + SSR) | Node 26 LTS | 26.15 (container SSR) | Node 26 masuk LTS 28 Okt 2026, didukung sampai 30 Apr 2029 ([HeroDevs](https://www.herodevs.com/blog-posts/node-js-end-of-life-dates-you-should-be-aware-of)) |
| Exam engine | Go 1.27.x, `net/http`, `pgx/v5`, `golang-jwt/v5` | Go 1.27.5 | Go 1.27 rilis 19 Agu 2026 ([go.dev](https://go.dev/blog/go1.27)) |
| Database | PostgreSQL 19 | PostgreSQL 16 | Rilis 19 Nov 2026 ([postgresql.org](https://www.postgresql.org/about/news/postgresql-19-released-3449/)). Upgrade ke 19 setelah rilis 19.1 dan uji restore |
| Cache, queue, session | Driver `database` | Sama | Redis/Valkey baru ditambahkan jika antrean job > 1 menit |
| Email | SMTP penyedia transaksional (produksi), Mailpit (dev) | Mailpit | |
| Observability | Log JSON terstruktur + Sentry | Belum | |

**Kenapa Go hanya untuk engine ujian?** Laravel paling cepat untuk LMS, admin, dan pembayaran. Go mengisolasi jalur ujian: beban laporan admin tidak mengganggu peserta yang sedang ujian, dan engine bisa di-deploy terpisah. Engine cukup 4 endpoint, jadi tidak perlu framework web di Go.

### 2.2 Arsitektur

```
Browser ──(halaman, mulai sesi, LMS, pembayaran)──> Laravel (FrankenPHP) ──> PostgreSQL
   │                                                    │  menandatangani JWT sesi
   └──(selama ujian: soal, jawaban, submit)──> Go exam engine ──> PostgreSQL
                                     webhook pembayaran ──> Laravel
```

- Laravel dan Go tidak saling memanggil. Keduanya hanya berbagi PostgreSQL dan kunci publik JWT.
- **Laravel memiliki semua migration.** Go hanya membaca tabel konten dan menulis tabel `exam_*`.
- SSR Inertia berjalan di proses Node terpisah. Jika mati, halaman tetap jalan dengan render di browser.

### 2.3 Model data

| Tabel | Kolom kunci | Ditulis oleh |
| --- | --- | --- |
| `users` | email, role, target_formation_id | Laravel |
| `formations` | code, name, skb_enabled | Laravel |
| `topics` | type (TWK/TIU/TKP/SKB), name | Laravel |
| `questions` / `question_options` | body, explanation, status, version / label, weight 0–5 | Laravel |
| `blueprints` | duration_sec, sections, passing_grade | Laravel |
| `exam_packages` / `package_questions` | blueprint_id / position, section | Laravel |
| `events` / `rankings` | opens_at, closes_at, review_opens_at / formation_id, rank, total | Laravel (job) |
| `entitlements` | attempts_left, expires_at | Laravel |
| `products` / `orders` / `payments` | harga, status, order_id unik, payload webhook | Laravel (baru, M2) |
| `exam_sessions` | ULID, deadline_at, status, option_seed | Laravel (buat), Go (ubah) |
| `exam_answers` / `exam_results` | option_id, flagged, seq / skor per subtes, per_topic | Go |
| `practice_answers` / `saved_questions` | batch_id, weight / user_id + question_id | Laravel |
| `lessons` / `lesson_progress` | topic_id, body, video_url / completed_at | Laravel (baru, M9) |
| `announcements` | title, body, published_at | Laravel (baru, M11) |

### 2.4 Kontrak exam engine (Go)

| Method | Path | Isi |
| --- | --- | --- |
| GET | `/v1/sessions/{sid}` | Status, deadline_at, server_now, jawaban, tanda ragu-ragu |
| GET | `/v1/sessions/{sid}/questions` | 110 soal + opsi teracak, **tanpa bobot** |
| PUT | `/v1/sessions/{sid}/answers/{qid}` | `{option_id, flagged, seq}` → 204. Idempoten berdasarkan `seq`, ditolak setelah deadline + 5 detik |
| POST | `/v1/sessions/{sid}/submit` | Skor per subtes, total, lolos/tidak. Idempoten |

Auto-submit berjalan tiap 30 detik dengan `FOR UPDATE SKIP LOCKED`, aman di lebih dari satu replika. Skor dihitung dengan satu query agregat `SUM(weight)` per subtes.

### 2.5 Desain pembayaran (M2)

- Gateway: **Midtrans atau Xendit** (open question). Keduanya mendukung QRIS, VA, dan e-wallet.
- Alur: checkout membuat `orders` → gateway → webhook ke Laravel → verifikasi tanda tangan → transaksi DB menambah `entitlements`.
- `order_id` unik; webhook kedua untuk order yang sama tidak mengubah apa pun.

### 2.6 Desain visual

| Aturan | Isi |
| --- | --- |
| Palet | Primary teal #0B7F6B, highlight oranye #F26B3D (≤ 10% layar), netral hangat #FFFAF6, teks navy #1B1D3A |
| Huruf | Helvetica Neue / Helvetica / Arial (font sistem, tanpa unduhan) |
| Tema | Terang sebagai bawaan, tombol mode gelap tersedia; kedua mode wajib lolos kontras AA |
| Kartu | Setiap kartu wajib punya ilustrasi + latar (aturan di bawah) |

**Aturan logo dan latar kartu**

1. Setiap kartu (paket try-out, try-out akbar, modul materi, formasi, topik latihan) wajib punya **ilustrasi dan latar berwarna**.
2. Ilustrasi adalah **karya orisinal** milik Sinau CPNS: gambar garis gedung pemerintahan berpilar, motif merah-putih, dan simbol per subtes (TWK: buku dan perisai, TIU: angka dan pola, TKP: orang dan percakapan) atau per kelompok formasi.
3. **Dilarang** memakai, menjiplak, atau membuat ulang lambang KORPRI, Garuda Pancasila, logo BKN, logo kementerian, atau logo sekolah kedinasan (STAN, IPDN, STIS, dan lainnya). Lambang itu milik negara atau instansi, dan memakainya di produk berbayar bisa membuat peserta mengira Sinau CPNS resmi atau didukung instansi tersebut.
4. Format SVG inline (≤ 8 KB per ilustrasi), warna mengikuti token tema, `aria-hidden` karena dekoratif.
5. Warna latar menunjukkan jenis kartu: oranye muda untuk try-out akbar, hijau muda untuk paket latihan dan materi.
6. Teks di atas latar wajib lolos kontras ≥ 4,5:1 di mode terang dan gelap.

**Sign-off fase 2:** semua tabel baru punya rancangan migration, kontrak API disetujui, dan set ilustrasi kartu disetujui pemilik produk.

---

## Fase 3: Implementasi (Implementation)

Modul dikerjakan **satu per satu dalam urutan di bawah**. Modul berikutnya baru dimulai setelah modul sebelumnya memenuhi kriteria selesai.

| Urutan | Pekerjaan | Kriteria selesai |
| --- | --- | --- |
| 3.1 | Naikkan stack ke target 2.1 (Laravel 13.46, Go 1.27, Node 26; PHP 8.6 dan Postgres 19 sesuai catatan) | Semua tes lulus, build SSR jalan, Lighthouse tidak turun. **Selesai 14 Des 2026** kecuali Postgres 19 (menunggu 19.1), TypeScript 7 dan lucide-react 1.x (versi mayor, dijadwalkan terpisah) |
| 3.2 | M2 Pembayaran: produk, checkout, webhook, invoice, voucher | Tes webhook valid, palsu, dan dobel lulus di sandbox gateway. **Sebagian, 14 Des 2026:** produk (kuota + masa aktif), checkout, invoice, voucher, dan konfirmasi manual admin sudah jalan; gateway dan webhook ditunda atas keputusan pemilik. Gateway nanti cukup memanggil `Orders::markPaid()` |
| 3.3 | M9 Materi: modul per topik, progres, rekomendasi dari topik terlemah, kuis akhir bab | Setiap topik SKD punya ≥ 1 modul; progres tersimpan. **Selesai 14 Des 2026:** 14 modul untuk 14 topik (isi perlu review tim konten), progres per pengguna, rekomendasi dari topik terlemah, kuis lewat latihan topik. Video belum ada; kelola materi oleh admin di 3.6 |
| 3.4 | M10 SKB: blueprint dan bank soal 5–10 formasi | ≥ 300 soal terbit per formasi. **Mekanisme selesai 14 Des 2026:** topik dan paket SKB per formasi, `php artisan skb:package`, kartu hanya untuk formasi target, hasil tanpa ambang batas. Kriteria belum terpenuhi: bank soal asli ≥ 300 per formasi dan daftar formasi final (lihat bagian 9) |
| 3.5 | M11 Pengumuman dan email pengingat try-out akbar H-1 | Email terkirim lewat queue, tercatat di log. **Selesai 14 Des 2026:** pengumuman admin (bisa dijadwalkan) di dasbor, `events:remind` tiap jam lewat service `queue`, tidak terkirim dua kali |
| 3.6 | M12 Admin: dasbor transaksi, kelola materi, kelola pengguna, jadwal event | Semua aksi admin dibatasi peran `admin` dan punya tes. **Selesai 14 Des 2026:** ringkasan pendapatan di Pesanan, CRUD modul materi, daftar pengguna (cari, kuota bonus, ubah peran), jadwal try-out akbar; `AdminTest` memeriksa penolakan peserta di semua route admin |
| 3.7 | Set ilustrasi kartu lengkap (2.6) untuk semua jenis kartu | Semua kartu punya ilustrasi; kontras lolos di kedua tema. **Selesai 14 Des 2026:** `components/card-art.tsx` (TWK, TIU, TKP, SKB, 5 kelompok formasi, gedung + bendera merah-putih untuk try-out akbar), dipasang di kartu paket, modul, topik latihan, dan formasi; kontras teks di atas latar kartu min. 4,62:1 (terang) dan 5,31:1 (gelap). Perlu sign-off pemilik produk |

Konvensi kode: setiap logika baru (aturan bisnis, query keamanan, pembayaran) disertai tes fitur PHPUnit atau tes Go. Migration hanya ditulis di Laravel.

**Sign-off fase 3:** seluruh modul 3.1–3.7 memenuhi kriteria selesai, dan seluruh tes lulus di CI.

---

## Fase 4: Pengujian (Verification)

| Jenis | Cakupan | Lulus jika |
| --- | --- | --- |
| Tes otomatis | PHPUnit (Laravel), `go test` (engine) | 100% lulus, tidak ada tes yang dilewati |
| Load test | k6: 1.000 peserta virtual, 110 jawaban per orang, lonjakan start 2 menit | p95 simpan < 150 ms, error < 0,1% |
| Uji ketahanan | Matikan container Go dan Laravel di tengah ujian | 0 jawaban ter-ACK yang hilang; peserta bisa lanjut |
| Keamanan | Cek respons tanpa bobot/kunci, rate limit, CSRF, akses lintas pengguna | Tidak ada temuan kritis |
| Aksesibilitas | axe + uji keyboard di halaman ujian, dasbor, pembayaran | WCAG 2.2 AA |
| Uji perangkat | Android Chrome 360 px, iPhone Safari 375 px, desktop 1280 px, mode gelap | Tidak ada overflow atau teks terpotong |
| UAT | Pemilik produk + 10 peserta uji coba menjalankan journey 1.4 | Semua user story diterima |

**Sign-off fase 4:** laporan uji berisi hasil setiap baris tabel di atas, ditandatangani pemilik produk.

**Status 14 Des 2026:** laporan di `docs/laporan-uji-fase4.md`. Lulus: tes otomatis, load test, ketahanan, keamanan, aksesibilitas (axe + keyboard), perangkat. Belum: UAT dan ukur ulang latensi Laravel di staging.

---

## Fase 5: Deployment

- **Infrastruktur untuk 1.000 ujian serentak:** satu VPS 4 vCPU / 8 GB (Laravel, Go, SSR, scheduler dalam container) + PostgreSQL terkelola + object storage dan CDN untuk gambar soal. Lokasi server di Indonesia (open question hosting).
- **Urutan rilis:** migration, deploy Laravel, deploy Go, build ulang SSR, smoke test (login, mulai ujian, simpan jawaban, submit, bayar di sandbox).
- **Rollback:** image container versi sebelumnya disimpan; migration baru harus bisa di-rollback.
- **Freeze window:** tidak ada deploy dari 2 jam sebelum sampai 1 jam setelah try-out akbar.
- **Backup:** backup harian PostgreSQL + point-in-time recovery 7 hari; uji restore sebulan sekali.

**Sign-off fase 5:** produksi berjalan 7 hari tanpa insiden kritis.

---

## Fase 6: Pemeliharaan (Maintenance)

- Patch keamanan Laravel, PHP, Go, Node, dan PostgreSQL diterapkan paling lambat 14 hari setelah rilis.
- Load test diulang sebelum setiap try-out akbar.
- Bank soal ditinjau setiap ada perubahan regulasi SKD; ambang batas diubah lewat data blueprint, bukan kode.
- Pemantauan: alert jika error rate > 0,5% atau p95 simpan jawaban > 300 ms.

---

## 7. Risiko dan asumsi

| Risiko | Dampak | Mitigasi |
| --- | --- | --- |
| Waterfall kaku, kebutuhan berubah di tengah jalan | Fase mundur | Perubahan lewat change request (bagian 8); perubahan kecil dikumpulkan untuk fase pemeliharaan |
| Bank soal kurang (target ≥ 1.500 SKD + 300 per formasi SKB) | Try-out terasa berulang | Penulis soal bekerja paralel sejak fase 3; impor Excel sudah tersedia |
| Upgrade PHP 8.6 / Postgres 19 terlalu dini | Paket belum kompatibel | Naik versi hanya setelah tes lulus; ada versi cadangan di 2.1 |
| Kunci jawaban bocor | Nilai produk hilang | Bobot tidak pernah dikirim; latihan tidak memakai soal event yang masih terkunci |
| Regulasi SKD berubah | Skor salah | Ambang dan blueprint berbasis data |
| Pemakaian lambang instansi oleh pihak lain di tim | Risiko hukum dan klaim afiliasi | Aturan 2.6 nomor 3 masuk checklist review desain |

**Asumsi:** satu database PostgreSQL cukup untuk 1.000 ujian serentak; mayoritas peserta memakai Android Chrome; tim konten terpisah dari tim dev.

## 8. Change request

Perubahan setelah sign-off ditulis sebagai baris baru di tabel ini, dengan dampak ke fase yang sudah selesai.

| No | Tanggal | Perubahan | Fase terdampak | Keputusan |
| --- | --- | --- | --- | --- |
| CR-1 | 14 Des 2026 | Kapasitas diturunkan ke 1.000 ujian serentak; stack ke rilis terbaru; aturan ilustrasi kartu | 1, 2 | Disetujui |

## 9. Pertanyaan terbuka

- [ ] Payment gateway: Midtrans atau Xendit? (fee MDR dan waktu settlement)
- [ ] Daftar final 5–10 formasi SKB dan sumber soalnya.
- [ ] Harga dan struktur paket (per attempt atau masa aktif).
- [ ] Hosting: VPS lokal, Laravel Cloud, atau cloud dengan data di Indonesia?
- [ ] Tie-breaker ranking: konfirmasi urutan resmi BKN.
- [ ] Google OAuth tetap P0 atau dipindah ke P1? (belum dibuat di kode)
