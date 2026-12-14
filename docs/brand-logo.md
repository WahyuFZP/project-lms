# Logo Sinau CPNS

File sumber: `laravel/public/favicon.svg` (komponen React: `resources/js/components/app-logo-icon.tsx`).
Turunan: `favicon.ico` (16, 32, 48 px) dan `apple-touch-icon.png` (180 px, tanpa sudut membulat karena iOS
membulatkannya sendiri).

## Bentuk dan filosofi

| Unsur | Makna |
|---|---|
| Huruf **S** | *Sinau*, bahasa Jawa untuk "belajar". Nama produk sekaligus kegiatan utamanya. |
| Arah goresan S | Dibaca dari kiri bawah, berkelok, lalu naik ke kanan atas. Belajar jarang lurus, tetapi arahnya terus naik menuju lulus ambang batas. |
| Bulatan oranye di ujung S | Bulatan jawaban yang sudah diisi, seperti pada lembar jawaban dan tombol opsi CAT. Ujung perjalanan belajar adalah satu jawaban yang yakin. |
| Cincin putih di sekeliling bulatan | Bingkai opsi jawaban; memisahkan oranye dari petrol agar tetap terbaca di ukuran 16 px. |
| Kotak bersudut membulat | Tombol opsi dan layar ujian CAT. Sudutnya lembut supaya terasa ramah, bukan kaku seperti formulir resmi. |

Logo sengaja tidak memakai Garuda, KORPRI, atau simbol instansi resmi: Sinau CPNS adalah platform latihan
mandiri, bukan bagian dari BKN atau KemenPAN-RB.

## Palet dan maknanya

| Warna | Hex | Peran | Makna |
|---|---|---|---|
| Petrol Sinau | `#12606b` | Warna utama logo dan satu-satunya aksen UI | Teal gelap kebiruan yang tenang dan fokus saat mengerjakan 110 soal dalam 100 menit. |
| Oranye Semangat | `#f26b3d` | Hanya bulatan jawaban di logo | Satu jawaban yang yakin. Tidak dipakai sebagai warna UI, karena UI hanya punya satu aksen. |
| Tinta Stone | `#1c1917` | Teks dan wordmark | Netral hangat dengan kontras tinggi untuk dibaca lama. |
| Stone Kertas | `#fafaf9` | Latar terang | Netral hangat, tidak menyilaukan seperti putih murni dan tidak kekuningan. |
| Putih | `#ffffff` | Huruf S di dalam logo | Kejelasan; kontrasnya terhadap petrol 7,2 : 1. |

Semua warna UI didefinisikan sebagai token di `resources/css/app.css`, sesuai `CLAUDE.md`.

## Aturan pakai

- Ukuran terkecil 16 px. Di bawah 24 px jangan beri efek bayangan atau garis luar.
- Jarak kosong di sekeliling logo minimal seperempat lebar logo.
- Warna logo tetap sama di mode terang dan gelap; jangan diwarnai ulang atau dijadikan satu warna.
- Wordmark: logo di kiri, lalu "Sinau CPNS" dalam huruf tebal warna teks (stone gelap di mode terang).
- Jangan memutar, meregangkan, atau menukar warna bulatan oranye.
