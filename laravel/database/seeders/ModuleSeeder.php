<?php

namespace Database\Seeders;

use Illuminate\Support\Facades\DB;
use Illuminate\Database\Seeder;

/**
 * Starter modules, one per seeded SKD topic, so every topic has material (PRD 3.3).
 * TODO: have the content team review and extend these; admin editing arrives with PRD 3.6.
 */
class ModuleSeeder extends Seeder
{
    public function run(): void
    {
        foreach (self::MODULES as [$type, $topic, $title, $summary, $body]) {
            $topicId = DB::table('topics')->where(['type' => $type, 'name' => $topic])->value('id');
            if (! $topicId) {
                continue;
            }
            DB::table('modules')->updateOrInsert(['topic_id' => $topicId, 'title' => $title], [
                'summary' => $summary, 'body' => $body, 'sort' => 1, 'created_at' => now(), 'updated_at' => now(),
            ]);
        }
    }

    private const MODULES = [
        ['TWK', 'Nasionalisme', 'Dasar nasionalisme Indonesia', 'Arti nasionalisme, tonggak sejarahnya, dan cara soal TWK mengujinya.', <<<'TXT'
Nasionalisme adalah sikap mencintai bangsa dan negara sendiri, disertai kesediaan menjaga persatuan dan kepentingan bersama di atas kepentingan pribadi atau golongan. Dalam konteks Indonesia, nasionalisme berpijak pada Pancasila, bukan pada satu suku, agama, atau ras.

## Tonggak sejarah

Kebangkitan Nasional ditandai berdirinya Budi Utomo pada 20 Mei 1908. Sumpah Pemuda pada 28 Oktober 1928 menegaskan satu tanah air, satu bangsa, dan menjunjung bahasa persatuan, bahasa Indonesia. Proklamasi Kemerdekaan dibacakan pada 17 Agustus 1945, dan UUD 1945 disahkan sehari kemudian, 18 Agustus 1945.

## Nilai yang sering diuji

Cinta tanah air, rela berkorban, persatuan dan kesatuan, menghargai keberagaman (Bhinneka Tunggal Ika), serta mendahulukan kepentingan umum. Nasionalisme Indonesia bersifat terbuka: bangga pada bangsa sendiri tanpa merendahkan bangsa lain. Sikap yang merendahkan bangsa lain disebut chauvinisme, dan biasanya menjadi pilihan jawaban yang salah.

## Cara menjawab soal

Soal TWK nasionalisme sering berbentuk kasus. Pilih jawaban yang menjaga persatuan, taat hukum, dan menyelesaikan masalah lewat musyawarah. Hindari pilihan yang mengutamakan kelompok sendiri, memakai kekerasan, atau mengabaikan aturan.
TXT],
        ['TIU', 'Numerik', 'Strategi soal numerik', 'Deret angka, perbandingan, dan persentase, plus cara menghitung cepat.', <<<'TXT'
Soal numerik TIU menguji kemampuan berhitung dan menalar pola angka dalam waktu terbatas. Kuncinya bukan rumus yang rumit, tetapi mengenali pola dengan cepat.

## Deret angka

Mulai dengan melihat selisih antarsuku. Contoh 2, 5, 10, 17, 26: selisihnya 3, 5, 7, 9, jadi suku berikutnya 26 + 11 = 37. Kalau selisih tidak berpola, coba rasio (dikali atau dibagi), atau pisahkan suku ganjil dan genap menjadi dua deret.

## Perbandingan

Untuk perbandingan senilai, besaran naik bersama: 3 buku seharga Rp15.000, maka 5 buku seharga Rp25.000. Untuk perbandingan berbalik nilai, satu naik yang lain turun: pekerjaan 6 orang selesai 10 hari, maka 12 orang menyelesaikannya dalam 5 hari, karena orang × hari tetap 60.

## Persentase

Ubah persen menjadi pecahan agar cepat: 25% = 1/4, 20% = 1/5, 12,5% = 1/8. Naik 20% lalu turun 20% tidak kembali ke awal: 100 menjadi 120, lalu menjadi 96.

## Mengatur waktu

Lewati soal yang hitungannya panjang dan kembali di akhir. Perkirakan jawaban dulu, lalu buang pilihan yang jelas terlalu besar atau terlalu kecil.
TXT],
        ['TKP', 'Pelayanan Publik', 'Sikap pelayanan publik', 'Asas pelayanan publik dalam UU 25/2009 dan cara memilih jawaban TKP.', <<<'TXT'
Pelayanan publik diatur dalam Undang-Undang Nomor 25 Tahun 2009. Aparatur sipil negara diharapkan melayani masyarakat dengan cepat, adil, ramah, dan sesuai aturan.

## Asas pelayanan publik

Beberapa asas dalam undang-undang tersebut: kepentingan umum, kepastian hukum, kesamaan hak, keseimbangan hak dan kewajiban, keprofesionalan, partisipatif, persamaan perlakuan atau tidak diskriminatif, keterbukaan, akuntabilitas, fasilitas dan perlakuan khusus bagi kelompok rentan, ketepatan waktu, serta kecepatan, kemudahan, dan keterjangkauan.

## Cara kerja soal TKP

Soal TKP tidak punya jawaban salah. Setiap pilihan bernilai 1 sampai 5, dan nilai tertinggi diberikan untuk sikap yang paling sesuai dengan perilaku ASN yang diharapkan.

## Memilih pilihan bernilai tinggi

Pilih sikap yang proaktif dan langsung membantu warga, tetap mengikuti prosedur, dan memperlakukan semua orang sama. Kalau warga marah atau mengeluh, dengarkan dulu, minta maaf atas ketidaknyamanan, lalu tawarkan jalan keluar. Pilihan yang melempar tanggung jawab ke pihak lain, menunda tanpa alasan, atau memberi perlakuan istimewa karena kenalan biasanya bernilai rendah.
TXT],
        ['TWK', 'Integritas', 'Integritas aparatur', 'Konsistensi antara kata dan tindakan, serta sikap terhadap gratifikasi.', <<<'TXT'
Integritas berarti bertindak jujur dan konsisten dengan nilai yang diyakini, termasuk ketika tidak ada yang mengawasi. Bagi ASN, integritas tampak dari cara menolak suap, menjaga kerahasiaan, dan memakai wewenang hanya untuk tugasnya.

## Gratifikasi

Gratifikasi adalah pemberian dalam arti luas, misalnya uang, barang, diskon, atau fasilitas. Gratifikasi kepada pegawai negeri yang berhubungan dengan jabatannya dianggap suap kecuali dilaporkan ke KPK paling lambat 30 hari kerja sejak diterima (UU 20/2001, Pasal 12C).

## Cara menjawab soal

Pilih tindakan yang menolak pemberian dengan sopan, melaporkan sesuai aturan, dan tidak memanfaatkan jabatan untuk keluarga atau teman. Jawaban yang "menerima lalu diam-diam mengembalikan" atau "menerima karena nilainya kecil" biasanya salah.
TXT],
        ['TWK', 'Bela Negara', 'Bela negara dalam keseharian', 'Dasar hukum bela negara dan lima nilai dasarnya.', <<<'TXT'
Bela negara adalah hak sekaligus kewajiban setiap warga negara, sebagaimana tertulis dalam UUD 1945 Pasal 27 ayat (3) dan Pasal 30 ayat (1). Bela negara tidak selalu berarti angkat senjata; bekerja jujur, menjaga lingkungan, dan menaati hukum juga bagian darinya.

## Lima nilai dasar

UU 23/2019 tentang Pengelolaan Sumber Daya Nasional untuk Pertahanan Negara menyebut nilai dasar bela negara: cinta tanah air, sadar berbangsa dan bernegara, setia pada Pancasila sebagai ideologi negara, rela berkorban untuk bangsa dan negara, serta memiliki kemampuan awal bela negara.

## Cara menjawab soal

Soal bela negara biasanya meminta contoh sikap sehari-hari. Pilih tindakan nyata yang menguatkan bangsa, misalnya memakai produk dalam negeri, ikut menjaga keamanan lingkungan, atau menangkal hoaks, daripada sikap yang hanya bersifat simbolis.
TXT],
        ['TWK', 'Pilar Negara', 'Empat konsensus dasar bangsa', 'Pancasila, UUD 1945, NKRI, dan Bhinneka Tunggal Ika.', <<<'TXT'
Empat konsensus dasar berbangsa dan bernegara adalah Pancasila, UUD Negara Republik Indonesia Tahun 1945, Negara Kesatuan Republik Indonesia, dan Bhinneka Tunggal Ika.

## Pancasila dan UUD 1945

Pancasila adalah dasar negara dan sumber dari segala sumber hukum. UUD 1945 adalah konstitusi; naskahnya diubah empat kali dalam kurun 1999 sampai 2002. Pembukaan UUD 1945 tidak diubah karena memuat dasar negara dan tujuan nasional.

## NKRI dan Bhinneka Tunggal Ika

Bentuk negara kesatuan ditegaskan dalam Pasal 1 ayat (1) UUD 1945 dan tidak dapat diubah menurut Pasal 37 ayat (5). Semboyan Bhinneka Tunggal Ika, "berbeda-beda tetapi tetap satu", berasal dari kitab Sutasoma karya Mpu Tantular.

## Cara menjawab soal

Hafalkan pasal-pasal kunci, dan untuk soal kasus pilih sikap yang menjaga keutuhan negara serta menghormati keberagaman.
TXT],
        ['TWK', 'Bahasa Negara', 'Bahasa Indonesia sebagai bahasa negara', 'Kedudukan, dasar hukum, dan kewajiban penggunaan bahasa Indonesia.', <<<'TXT'
Bahasa Indonesia berkedudukan sebagai bahasa persatuan sejak Sumpah Pemuda 1928, dan sebagai bahasa negara menurut UUD 1945 Pasal 36.

## Dasar hukum

Penggunaannya diatur lebih rinci dalam UU 24/2009 tentang Bendera, Bahasa, dan Lambang Negara, serta Lagu Kebangsaan. Bahasa Indonesia wajib digunakan antara lain dalam dokumen resmi negara, pidato resmi pejabat, pengantar pendidikan nasional, dan pelayanan administrasi publik.

## Bahasa daerah dan asing

Bahasa daerah tetap dilestarikan sebagai kekayaan budaya, dan bahasa asing boleh dipelajari dan dipakai untuk keperluan tertentu. Yang diuji adalah sikap mengutamakan bahasa Indonesia di ruang resmi, bukan menolak bahasa lain.
TXT],
        ['TIU', 'Verbal', 'Strategi soal verbal', 'Sinonim, antonim, analogi, dan silogisme.', <<<'TXT'
Soal verbal menguji pemahaman makna kata dan penalaran logis dari kalimat.

## Sinonim dan antonim

Cari padanan makna yang paling tepat, bukan yang sekadar mirip. Kalau ragu, masukkan pilihan ke dalam kalimat contoh dan lihat apakah maknanya tetap.

## Analogi

Rumuskan hubungan pasangan pertama dalam satu kalimat, misalnya "dokter bekerja di rumah sakit", lalu cari pasangan dengan hubungan yang sama persis, misalnya "guru bekerja di sekolah".

## Silogisme

Dari premis "Semua A adalah B" dan "Semua B adalah C", simpulannya "Semua A adalah C". Dari "Semua A adalah B" dan "Sebagian C adalah A", simpulannya "Sebagian C adalah B". Jangan menambahkan informasi yang tidak ada di premis; kalau tidak bisa dipastikan, pilih "tidak dapat ditarik kesimpulan".
TXT],
        ['TIU', 'Figural', 'Strategi soal figural', 'Membaca pola gambar: rotasi, pencerminan, dan perubahan jumlah.', <<<'TXT'
Soal figural meminta kamu menemukan pola perubahan dari serangkaian gambar.

## Pola yang paling sering muncul

Rotasi (berputar 45 atau 90 derajat searah atau berlawanan jarum jam), pencerminan (dibalik kiri-kanan atau atas-bawah), perubahan jumlah unsur (titik, garis, atau sisi bertambah tetap), dan perpindahan posisi (unsur bergeser satu kotak setiap langkah).

## Langkah menjawab

Amati satu unsur saja dulu, misalnya arah panah, lalu unsur berikutnya, misalnya warna. Pola gabungan biasanya terdiri dari dua perubahan sederhana yang berjalan bersamaan.

## Mengatur waktu

Kalau polanya belum terlihat dalam satu menit, tandai ragu-ragu dan lanjut. Soal figural sering lebih mudah setelah mata beristirahat.
TXT],
        ['TKP', 'Jejaring Kerja', 'Membangun jejaring kerja', 'Kerja sama dan koordinasi dengan rekan maupun instansi lain.', <<<'TXT'
Jejaring kerja adalah kemampuan membangun dan memelihara hubungan kerja yang saling menguntungkan untuk mencapai tujuan organisasi.

## Sikap yang dinilai tinggi

Aktif berkenalan dan berbagi informasi dengan unit atau instansi lain, mau berkoordinasi sebelum masalah membesar, menjaga kepercayaan dengan menepati janji, dan memanfaatkan relasi untuk kepentingan tugas, bukan kepentingan pribadi.

## Cara memilih jawaban

Pilihan bernilai tinggi biasanya mengajak pihak lain bekerja sama dan mencari solusi bersama. Pilihan yang bekerja sendirian padahal butuh bantuan, menghindari koordinasi, atau memakai relasi untuk jalan pintas biasanya bernilai rendah.
TXT],
        ['TKP', 'Sosial Budaya', 'Bekerja di tengah keberagaman', 'Adaptasi dan sikap menghargai perbedaan budaya.', <<<'TXT'
Aspek sosial budaya menilai kemampuan beradaptasi dan bekerja sama dengan orang dari latar belakang suku, agama, budaya, dan pandangan yang berbeda.

## Sikap yang dinilai tinggi

Menghormati kebiasaan setempat ketika ditempatkan di daerah baru, mau mempelajari bahasa dan adat lingkungan kerja, tidak membeda-bedakan rekan maupun warga, dan menjadi penengah ketika perbedaan menimbulkan gesekan.

## Cara memilih jawaban

Pilih sikap terbuka, menyesuaikan diri tanpa melanggar aturan, dan memperlakukan semua orang setara. Pilihan yang memaksakan kebiasaan sendiri, menjauhi kelompok yang berbeda, atau bersikap acuh biasanya bernilai rendah.
TXT],
        ['TKP', 'Teknologi Informasi dan Komunikasi', 'Teknologi dalam pelayanan', 'Memanfaatkan TIK untuk kerja yang lebih baik dan aman.', <<<'TXT'
ASN diharapkan memanfaatkan teknologi informasi untuk meningkatkan kualitas kerja dan pelayanan. Pemerintah menerapkan Sistem Pemerintahan Berbasis Elektronik (SPBE) sesuai Perpres 95/2018.

## Sikap yang dinilai tinggi

Mau mempelajari aplikasi atau sistem baru, membantu rekan yang kesulitan, menjaga keamanan data (tidak membagikan kata sandi dan data warga), serta memakai media sosial secara bijak dan tidak menyebarkan informasi yang belum jelas kebenarannya.

## Cara memilih jawaban

Pilihan bernilai tinggi menunjukkan sikap adaptif dan bertanggung jawab terhadap teknologi. Pilihan yang menolak perubahan, menunggu orang lain belajar dulu, atau mengabaikan keamanan data biasanya bernilai rendah.
TXT],
        ['TKP', 'Profesionalisme', 'Bekerja secara profesional', 'Tuntas, sesuai prosedur, dan terus belajar.', <<<'TXT'
Profesionalisme berarti bekerja sesuai kompetensi, standar, dan prosedur, dengan hasil yang dapat dipertanggungjawabkan.

## Sikap yang dinilai tinggi

Menyelesaikan tugas sampai tuntas dan tepat waktu, mengikuti SOP, terus meningkatkan kemampuan, menerima kritik untuk perbaikan, serta memisahkan urusan pribadi dari pekerjaan.

## Cara memilih jawaban

Ketika menghadapi beban kerja berat atau atasan yang memberi tugas mendadak, pilih respons yang tetap menyelesaikan pekerjaan dengan menyusun prioritas dan berkomunikasi, bukan mengeluh, menunda, atau melimpahkan ke orang lain.
TXT],
        ['TKP', 'Anti Radikalisme', 'Menangkal radikalisme', 'Mengenali paham kekerasan dan intoleransi, serta cara menyikapinya.', <<<'TXT'
Radikalisme yang dimaksud dalam seleksi ASN adalah paham yang ingin mengubah sistem sosial dan politik dengan cara kekerasan, serta menolak Pancasila dan keberagaman.

## Sikap yang dinilai tinggi

Menolak ajakan atau konten yang menebar kebencian dan kekerasan, tidak ikut menyebarkannya, melaporkan kepada pihak berwenang bila menemukan indikasi, dan aktif menyebarkan sikap moderat serta toleran di lingkungan kerja.

## Cara memilih jawaban

Kritik terhadap kebijakan tetap sah selama disampaikan lewat jalur yang konstitusional. Pilih sikap yang tegas menolak kekerasan tetapi tetap mengajak dialog, bukan sikap yang membiarkan atau malah menghakimi tanpa dasar.
TXT],
    ];
}
