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
| Cincin putih di sekeliling bulatan | Bingkai opsi jawaban; memisahkan oranye dari hijau agar tetap terbaca di ukuran 16 px. |
| Kotak bersudut membulat | Tombol opsi dan layar ujian CAT. Sudutnya lembut supaya terasa ramah, bukan kaku seperti formulir resmi. |

Logo sengaja tidak memakai Garuda, KORPRI, atau simbol instansi resmi: Sinau CPNS adalah platform latihan
mandiri, bukan bagian dari BKN atau KemenPAN-RB.

## Palet dan maknanya

| Warna | Hex | Peran | Makna |
|---|---|---|---|
| Hijau Sinau | `#0b7f6b` | Warna utama logo dan tombol utama | Tenang dan fokus saat mengerjakan 110 soal dalam 100 menit; hijau juga warna "lulus" pada hasil try-out. |
| Oranye Semangat | `#f26b3d` | Aksen, dipakai sedikit | Energi dan dorongan. Hanya muncul di titik penting (bulatan jawaban, tombol Selesai, sorotan), supaya tetap menarik perhatian. |
| Navy Seleksi | `#1b1d3a` | Teks dan wordmark | Keseriusan seleksi ASN dan kepercayaan; kontras tinggi untuk dibaca lama. |
| Krem Kertas | `#fffaf6` | Latar terang | Hangat seperti kertas latihan, tidak menyilaukan seperti putih murni. |
| Putih | `#ffffff` | Huruf S di dalam logo | Kejelasan; kontrasnya terhadap hijau 4,9 : 1. |

Teks oranye pada latar terang memakai `#b8441c` (token `highlight-ink`) agar memenuhi kontras WCAG AA;
oranye `#f26b3d` hanya untuk bidang dan ikon.

## Aturan pakai

- Ukuran terkecil 16 px. Di bawah 24 px jangan beri efek bayangan atau garis luar.
- Jarak kosong di sekeliling logo minimal seperempat lebar logo.
- Warna logo tetap sama di mode terang dan gelap; jangan diwarnai ulang atau dijadikan satu warna.
- Wordmark: logo di kiri, lalu "Sinau CPNS" dalam huruf tebal warna teks (navy di mode terang).
- Jangan memutar, meregangkan, atau menukar warna bulatan oranye.
