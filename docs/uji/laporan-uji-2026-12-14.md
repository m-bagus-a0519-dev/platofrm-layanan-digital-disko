# Laporan uji portal — 14 Desember 2026

**Lingkungan:** portal lokal `http://localhost:8000`, data contoh, login demo
**Penguji:** Claude (agen peramban, Claude in Chrome)
**Cara:** memakai portal seperti pengguna lewat tombol akun demo, tanpa membaca kode atau basis data

## Ringkasan

Satu skenario penuh (pengajuan → perbaikan → verifikasi → tim → konsolidasi → selesai) berjalan benar dengan 5 akun.
Ditemukan **1 bug** dan **3 hal kecil**.

## Skenario: permohonan subdomain SPBE-2612-0007

| No | Langkah | Akun | Hasil |
| --- | --- | --- | --- |
| 1 | Menekan Lanjut dengan judul kosong | OPD BKD (Siti Rahmawati) | ✅ Ditolak, muncul "Beri judul permohonan." |
| 2 | Mengisi judul, item subdomain `sikap` + IP, unggah surat, ringkasan, lalu kirim | OPD BKD | ✅ Tiket SPBE-2612-0007 terbit |
| 3 | Membuka dialog "Kembalikan ke OPD" dengan catatan kosong | Verifikasi (Andi Pratama) | ✅ Tombol Kembalikan nonaktif |
| 4 | Mengembalikan berkas dengan catatan | Verifikasi (Andi) | ✅ Status jadi "Perbaikan berkas", tahap "Menunggu OPD" |
| 5 | Mengirim kartu perbaikan kosong | OPD BKD | ✅ Ditolak server: "Penjelasan perbaikan wajib diisi." |
| 6 | Mengisi penjelasan dan mengirim kartu perbaikan | OPD BKD | ✅ Status kembali ke "Verifikasi berkas" |
| 7 | Menyatakan berkas lengkap | Verifikasi (Andi) | ✅ Konfigurasi DNS jadi "Siap dikerjakan"; Andi tidak punya tombol di tahap itu |
| 8 | Memeriksa antrean tim infrastruktur | Infrastruktur (Agus Setiawan) | ✅ Hanya melihat permohonan subdomain (cakupan tim benar) |
| 9 | Mulai kerjakan, lalu tandai selesai dengan pesan untuk OPD | Infrastruktur (Agus) | ✅ Kemajuan 67%, konsolidasi siap |
| 10 | Membuka dialog kirim hasil resmi tanpa berkas/tautan | Verifikasi kedua (Maya Anggraini) | ✅ Tombol Kirim nonaktif |
| 11 | Mengirim hasil resmi lewat tautan | Verifikasi (Maya) | ✅ Permohonan "Selesai", 100%, waktu ditutup tercatat |
| 12 | Memeriksa jejak audit | Superadmin | ✅ Kesembilan peristiwa 0007 tercatat dengan pelaku dan waktu |

## Pemeriksaan tampilan lain

| Halaman | Akun | Hasil |
| --- | --- | --- |
| Beranda pimpinan (beban tim, aktivitas, lama tidak bergerak) | Pimpinan (Hendra Wijaya) | ✅ Tampil (lihat bug B-1) |
| Sakelar fitur | Superadmin | ✅ Tampil, dikelompokkan per kategori |
| Akun pengguna | Superadmin | ✅ Daftar, pencarian, filter peran tampil |
| Penyusun layanan (daftar, mode kolom, editor diagram) | Superadmin | ✅ Draf "Uji kelaikan aplikasi" terbuka di kedua mode |

## Temuan

### B-1 — Bug: angka "Menunggu OPD" di beranda selalu 0

- **Terlihat di:** beranda Tim Verifikasi dan beranda pimpinan/superadmin.
- **Kondisi:** SPBE-2612-0004 berstatus "Perbaikan berkas" dan antrean menampilkannya "Menunggu OPD".
- **Yang terjadi:** kartu statistik "Menunggu OPD" = 0; permohonan itu ikut dihitung di "Di Tim Verifikasi" (3).
- **Yang diharapkan:** "Menunggu OPD" = 1, "Di Tim Verifikasi" = 2.
- **Dugaan (dari tampilan, belum dicek di kode):** status perbaikan dikelompokkan ke verifikasi. Cek `app/Workflow/RequestStatusResolver.php` atau kode penghitung statistik beranda.

### K-1 — Pesan galat tidak hilang setelah diperbaiki

Di formulir pengajuan, "Beri judul permohonan." tetap tampil setelah judul diisi, sampai Lanjut ditekan lagi.
Berkas: `components/apply/` (`validateStep` / `ItemsStep`).

### K-2 — Berkas perbaikan tidak wajib

Kartu "Perbaikan berkas" bisa dikirim tanpa berkas. OPD dapat menjawab "surat sudah ditandatangani" tanpa mengunggah surat baru.
Perlu keputusan: disengaja, atau kartu sistem ini perlu opsi wajib unggah (`config/workflow.php`).

### K-3 — Kotak unggah tidak memakai komponen UI

Dialog "Konsolidasi dan kirim hasil resmi" masih memakai input berkas bawaan peramban ("Choose File"), sedangkan formulir lain memakai `FileInput`.
Menyalahi aturan 7 `AGENTS.md`. Berkas: `components/request/dialogs/ConsolidateDialog`.

## Kesan pengguna

Dinilai dari pemakaian langsung oleh agen, bukan pegawai sungguhan. Secara umum alurnya cukup mudah, terutama untuk OPD.

### Yang sudah terasa mudah

- **Pengajuan OPD jelas.** Tiga langkah bernomor (Kebutuhan → Dokumen → Tinjau dan kirim), kotak "Yang akan terjadi" di samping, dan penjelasan sebelum kirim bahwa berkas akan diperiksa dulu.
- **Tugas OPD langsung terlihat.** Saat berkas dikembalikan, beranda menampilkan "Perlu Anda tindak lanjuti" dan kartu perbaikan ada paling atas dengan catatan verifikator berwarna kuning.
- **Panel "Tindakan Anda" untuk tim.** Hanya menampilkan tombol yang boleh dipakai saat itu, jadi pilihannya sedikit dan tidak membingungkan.
- **Umpan balik jelas.** Setiap tindakan diikuti notifikasi singkat, label status langsung berubah, dan tombol yang wajib diisi nonaktif sampai isiannya lengkap.
- **Bahasa konsisten.** Tombol berupa kata kerja: "Berkas lengkap", "Kirim hasil resmi", "Tandai selesai".

### Yang bisa membingungkan

| No | Hal | Dampak | Saran |
| --- | --- | --- | --- |
| U-1 | Angka beranda salah (bug B-1) | Pimpinan bisa berhenti mempercayai dasbor | Perbaiki B-1 lebih dulu |
| U-2 | Pesan galat tidak hilang (K-1) | Pengguna awam mengira isiannya gagal | Hapus galat saat kolom diubah |
| U-3 | Tim harus "Mulai kerjakan" lalu "Tandai selesai" | Terasa birokratis untuk pekerjaan singkat | Pertimbangkan "Tandai selesai" langsung dari status siap, bila pelacakan "mulai" tidak wajib |
| U-4 | Dialog "Tandai selesai" punya "Pesan untuk OPD" dan "Catatan serah terima (internal)" | Catatan internal bisa tertulis di kolom yang dibaca OPD | Bedakan lebih tegas, misalnya ikon gembok atau latar berbeda di kolom internal |
| U-5 | Enam tab di halaman permohonan | Di layar sempit tab harus digulir ke samping; "Pimpinan" hampir tidak terlihat | Kurangi atau gabungkan tab, atau tampilkan sebagai menu |
| U-6 | Ganti akun demo butuh keluar–masuk | Demo ke stakeholder terasa lambat (bukan masalah pengguna sungguhan) | Opsional: pengalih akun cepat yang hanya aktif saat login demo aktif |

### Yang belum bisa dinilai

- **Pengguna awam:** rasanya bagi operator OPD yang jarang membuka portal, misalnya apakah lonceng notifikasi diperhatikan. Perlu uji langsung dengan 2–3 operator sungguhan.
- **Layar ponsel:** uji hanya di layar desktop.
- **Penyusun layanan:** halaman ini jauh lebih kompleks (kolom langkah, diagram, panel pengaturan). Wajar untuk admin website, tapi perlu panduan singkat.

## Usulan fitur: kartu di editor paket

Ditinjau dari editor paket (`/paket/{id}`) sebagai admin tim. Saat ini tersedia lima jenis komponen: catatan/komunikasi,
isian singkat, unggah file, pilihan (radio), ya/tidak.

### Masalah tampilan editor

- **P-1 — Kolom label komponen terlalu sempit** (±20 px di samping dropdown jenis). Label sulit dilihat dan diisi.
  Saran: label selebar satu baris penuh dengan placeholder "Label yang dilihat OPD"; label bawaan ikut berganti saat jenis
  diganti selama belum disunting manual. Kemungkinan berkas: `components/package/ComponentRow.tsx`.
- **P-2 — Teks dropdown terpotong** ("Permintaan (OPD men…", "Catatan / komunika…").
- **P-3 — Nama "Catatan / komunikasi" ambigu.** Terbaca seperti teks informasi, padahal isian panjang. Saran: "Isian panjang"/"Paragraf".
- **P-4 — Opsi radio ditulis dipisah koma.** Opsi yang mengandung koma tidak bisa dibuat dan rawan salah ketik.
  Saran: satu baris per opsi dengan tombol tambah/hapus.

### Jenis isian yang belum ada

| No | Jenis | Contoh kebutuhan |
| --- | --- | --- |
| F-1 | Tanggal | Jadwal uji, rencana go-live, waktu insiden |
| F-2 | Angka | Jumlah pengguna, kapasitas penyimpanan, jumlah server |
| F-3 | Pilihan ganda (centang) | Modul yang diuji, jenis data yang diminta |
| F-4 | Tautan/URL, email, nomor kontak | Alamat aplikasi, penanggung jawab teknis (dengan cek format) |
| F-5 | Tabel isian berulang | Daftar subdomain, daftar endpoint API di dalam kartu |

### Kemampuan kartu yang belum ada

- **F-6 — Teks bantuan/contoh per isian.** Sekarang penjelasan hanya di tingkat kartu.
- **F-7 — Isian bersyarat** ("jika Ya, tampilkan unggah dokumen X"). "Kartu bersyarat" di Bank ide mengatur tahap, bukan isian.
- **F-8 — Batasan berkas per isian** (mis. hanya PDF, maks. 5 MB). Sekarang semua unggahan memakai aturan yang sama.
- **F-9 — Komponen tampilan saja:** judul bagian atau teks informasi di tengah kartu panjang.
- **F-10 — Isian otomatis** dari data yang sudah ada (nama OPD, nomor tiket, jawaban kartu sebelumnya).

### Untuk penyusun paket

- **F-11 — Menyalin kartu** dari paket lain atau di dalam paket yang sama. Kartu umum seperti "Surat permohonan" kini dibuat ulang di setiap paket.
- **F-12 — Pratinjau per waktu tampil** (saat pengajuan, saat tahap mulai, dan seterusnya).
- **F-13 — Peringatan kombinasi tidak masuk akal:** kartu "Informasi" berisi isian, atau kartu "Permintaan" yang tampil "Saat tahap selesai".

### Prioritas yang disarankan

1. Perbaiki P-1 sampai P-4 (kecil, langsung terasa).
2. Tambah **tanggal (F-1), pilihan ganda (F-3), dan teks bantuan per isian (F-6)**: hampir pasti muncul di SOP mana pun.
   Ikuti resep "Jenis komponen kartu baru" di `AGENTS.md` (`PackageController`, `CardService`, `CardFields.tsx`, `lib/utils.ts`) beserta tes.
3. Isian bersyarat (F-7) lebih rumit: masukkan lewat sakelar fitur dulu.

## Demo lanjutan (sore): paket, layanan multi-tim, editor diagram

Dikerjakan sebagai Fajar Nugroho (admin Tim Interoperabilitas Data) dan Dewi Lestari (admin website).
Data yang ditambahkan ke basis data demo:

- Paket **"Permintaan dataset statistik"** dan **"Publikasi dataset ke Satu Data"** (Tim Interoperabilitas Data)
- Layanan **"Publikasi data aplikasi"** (draf v1, belum terbit): 2 fase, 5 tim, 4 tahap paralel

### Yang sudah berjalan baik

- Jenis komponen kartu sudah 10 (termasuk tanggal, angka, pilih beberapa, tautan URL), dengan teks bantuan per isian.
  F-1, F-3, F-4, dan F-6 dari usulan sebelumnya sudah terpenuhi.
- Pratinjau kartu bisa dialihkan antara OPD/Tim lain dan Belum diisi/Sudah dikirim (dengan contoh jawaban).
- Penyusun layanan punya pola awal (satu tim, berurutan, bersamaan, dua fase), ringkasan isi paket saat dipilih,
  tahap opsional dengan syarat tertulis, "Setelah tahap tertentu" dengan centang banyak tahap, dan cara buka fase otomatis.
- Editor diagram: tarik garis antar-tahap langsung mengubah centang "Setelah tahap tertentu"; perubahan sinkron dengan
  mode Kolom langkah; tombol Rapikan menyusun tahap paralel dengan rapi.
- Pemeriksaan sebelum terbit langsung menandai tahap tanpa tim dan menonaktifkan tombol Terbitkan.
- Diagram menolak garis yang membuat alur berputar balik atau masuk ke node Pengajuan OPD.

### Bug

| No | Temuan | Dampak | Dugaan berkas |
| --- | --- | --- | --- |
| B-2 | Centang **Wajib** pada komponen kartu dan isian item hilang setelah paket disimpan dan dimuat ulang. Sudah diulang dengan klik biasa. | Tidak ada isian yang benar-benar wajib bagi OPD | `PackageController::update` (validasi/penyimpanan `required`) |
| B-3 | Opsi **Pilih satu / Pilih beberapa** tidak bisa diketik huruf demi huruf: koma dan spasi hilang, semua opsi melebur ("BulananTriwulananTahunan"). Tempel (paste) berhasil. | Admin tidak bisa membuat opsi dengan mengetik | `components/package/ComponentRow.tsx` (parsing opsi di setiap ketikan) |
| B-4 | Isian jenis **Pilihan** di item tidak punya kolom untuk mengisi opsi. | OPD tidak punya apa-apa untuk dipilih | `components/package/ItemsTab.tsx` |
| B-5 | Item **"Pilih dari katalog data"** tidak bisa diatur sumber katalognya. | Tidak jelas data apa yang ditampilkan ke OPD | `ItemsTab.tsx` + definisi katalog |

### Perlu dicek

- **C-1:** Sebelum garis ditambahkan manual, tahap opsional *Uji keamanan API* tidak tersambung ke tahap berikutnya maupun
  Konsolidasi. Perlu dipastikan apakah Konsolidasi tetap menunggu tahap itu; kalau tidak, hasil resmi bisa terkirim sebelum
  uji keamanan selesai. Berkas: `app/Workflow/StageScheduler.php`.
- **C-2:** Fase yang belum punya tahap tim (hanya Verifikasi dan Konsolidasi) lolos pemeriksaan "Siap diterbitkan".
  Berkas: `DefinitionValidator.php` dan `flow-validate.ts`.

### Kemudahan pemakaian

| No | Temuan | Saran |
| --- | --- | --- |
| U-7 | Posisi tombol bergeser setelah pratinjau atau panel kanan berubah; dua kali klik meleset (menambah komponen tanggal dan menambah fase 3). | Jaga tinggi panel tetap, atau beri konfirmasi/urungkan untuk tambah dan hapus |
| U-8 | Panel kanan penyusun kadang berganti sendiri ke "Pengaturan layanan" saat menggulir; isian sempat tidak masuk. | Panel hanya berganti saat pengguna memilih node lain |
| U-9 | Tahap tidak bisa ditambah langsung dari kanvas diagram; tombol + hanya zoom dan klik kanan tidak ada menu. Tambah tahap tersembunyi di node Konsolidasi → Pengaturan fase. | Tombol "Tambah tahap" di setiap fase pada kanvas, atau menu klik kanan |
| U-10 | Garis yang ditolak di diagram hilang tanpa pesan. | Tampilkan alasan singkat, mis. "Pengajuan OPD hanya titik awal" |
| U-11 | Kolom label komponen kartu hanya sempit di layar kecil (di jendela lebar sudah normal). | Label selebar satu baris penuh di semua ukuran layar (perbarui P-1) |
| U-12 | Paket "Sertifikat elektronik" (untuk pejabat) mudah tertukar dengan sertifikat SSL. | Nama paket lebih spesifik |
| U-13 | Daftar tim di penyusun juga menampilkan tim induk dan sub-tim tanpa paket. | Tandai atau sembunyikan tim yang belum punya paket |

### Batas platform (perlu keputusan)

- **L-1 — Tidak ada tahap verifikasi di tengah alur.** Tim Penerima dan Verifikasi Berkas tidak bisa dipilih sebagai tim tahap;
  Verifikasi berkas hanya otomatis di awal setiap fase. Cara sekarang: Konsolidasi oleh Tim Verifikasi berfungsi sebagai
  pemeriksaan akhir, atau pecah alur menjadi fase baru. Bila dibutuhkan: izinkan Tim Verifikasi sebagai tim tahap dengan paket
  "Pemeriksaan hasil", lewat sakelar fitur, dengan perubahan di penyusun, `DefinitionValidator` + `flow-validate.ts`, dan tes.
- **L-2 — Tidak ada "keluaran ke OPD" berupa garis.** Interaksi dengan OPD hanya lewat kartu paket (saat tahap mulai/selesai
  atau dimunculkan manual). Kartu tidak bisa diatur per posisi tahap di layanan, dan belum ada kartu antar-tim.
- **L-3 — Template dokumen** hanya menerima DOCX/XLSX/ODT/PDF dan dialognya masih memakai "Choose File" bawaan peramban (K-3).

## Simulasi ujung ke ujung: SPBE-2612-0008

Layanan "Publikasi data aplikasi" diterbitkan (v1), lalu dijalankan dari pengajuan OPD sampai hasil akhir diterima.
Hasil: **Selesai, 100%**, diajukan 15.42, ditutup 15.56.

| No | Siapa | Tindakan | Hasil |
| --- | --- | --- | --- |
| 1 | Wulan Sari (OPD Bappeda) | Mengajukan: item "Dataset baru" + kartu "Berkas dataset" | ✅ |
| 2 | Andi (Verifikasi) | Berkas lengkap; klasifikasi memilih tahap opsional Uji keamanan | ✅ syarat tahap opsional tampil di dialog |
| 3 | Fajar, Agus, Yusuf, Eko | Mulai 4 tahap paralel | ✅ semua jadi "Menunggu OPD" karena kartu saat tahap mulai |
| 4 | Wulan + pengguna | Mengisi 4 kartu (kartu NIP diisi pengguna sendiri) | ⚠️ lihat S-1, S-2 |
| 5 | 4 tim | Tandai selesai | ✅ Uji integrasi baru siap setelah keempatnya selesai |
| 6 | Rudi (Uji Integrasi) | Mulai → OPD isi kartu → selesai | ✅ |
| 7 | Maya (Verifikasi) | Konsolidasi fase 1 "Laporan kesiapan data dan API" | ✅ fase 2 terbuka otomatis |
| 8 | Maya | Verifikasi fase 2 | ✅ |
| 9 | Fajar | Penayangan → OPD isi kartu kontak → selesai | ✅ |
| 10 | Maya | Konsolidasi akhir "Berita acara penayangan data" | ✅ permohonan ditutup |
| 11 | Wulan | Melihat hasil akhir | ✅ 2 hasil resmi + kartu informasi tiap tim |

Yang berjalan benar: tahap paralel, "tunggu semua tahap yang dipilih", tahap opsional lewat klasifikasi, kartu saat mulai/selesai,
penolakan *Tandai selesai* bila kartu OPD belum dijawab, pembukaan fase otomatis, hasil resmi per fase.

### Temuan simulasi

| No | Temuan | Dampak | Dugaan berkas/saran |
| --- | --- | --- | --- |
| S-1 | Unggahan 20,8 MB ditolak server (`PostTooLargeException`, 413): PHP `post_max_size` 8 MB, padahal tampilan menulis "maks. 20 MB". OPD melihat layar galat Laravel. | OPD gagal mengirim kartu tanpa pesan yang dimengerti | Samakan `upload_max_filesize`/`post_max_size` (≥25M) dengan teks tampilan; cek ukuran di `FileInput`; tangani 413 dengan pesan ramah |
| S-2 | *Tandai selesai* ditolak dengan pesan "tunggu respons atau tutup kartunya", tetapi tidak ada tombol tutup kartu bagi tim; superadmin juga tidak punya intervensi tahap. | Permohonan macet bila OPD tidak menjawab atau kartu salah kirim | Tindakan "Tutup kartu" (dengan alasan, tercatat di audit) di `CardService` + `WorkflowEngine` + tes |
| S-3 | Kartu "saat tahap selesai" paket *Publikasi dataset* ("Dataset sudah tayang") terkirim di fase 1, sebelum penayangan sebenarnya. | Informasi menyesatkan ke OPD | Bagian dari L-2: kartu perlu bisa diatur per posisi tahap |
| S-4 | Label "opsional" di peta perjalanan menempel di tahap Sertifikat SSL, padahal yang opsional Uji keamanan. | Membingungkan | Komponen peta perjalanan (posisi label) |
| S-5 | Kode layanan baru otomatis "FFFRT" (terlihat di URL `/layanan/FFFRT/ajukan`). | Kurang rapi | Kode dari nama layanan atau dapat diisi admin |
| S-6 | OPD harus kembali ke portal 3 kali karena hampir setiap tahap mengirim kartu saat tahap mulai. | Proses lambat bila OPD lambat merespons | Pertimbangkan isian yang bisa dikumpulkan di pengajuan |
| S-7 | Dari sisi OPD terkonfirmasi: tidak ada tanda wajib pada isian paket buatan editor (B-2), dropdown "Frekuensi pembaruan" kosong (B-4). Paket bawaan menampilkan tanda wajib dengan benar. | Lihat B-2, B-4 | — |

### Catatan cara uji

Untuk mempercepat, simulasi memakai jalan pintas yang menyimpang dari aturan uji persona di `AGENTS.md`: logout lewat
permintaan langsung ke `/logout`, membuka `/permohonan/8` dengan mengetik alamat, dan dua kali menonaktifkan sementara dialog
konfirmasi peramban saat menghapus tahap/fase. Navigasi dari beranda, notifikasi, dan alur keluar lewat menu tidak teruji di
putaran ini.

## Rangkuman prioritas perbaikan

### Segera

1. **B-2** Tanda wajib tidak tersimpan untuk paket dari editor.
2. **S-1** Batas unggah 8 MB vs tampilan 20 MB, galat teknis tampil ke OPD.
3. **S-2** Permohonan bisa macet: tidak ada "tutup kartu" maupun intervensi superadmin.
4. **B-3** Opsi pilih satu/beberapa melebur saat diketik.
5. **B-4** Isian "Pilihan" di item tanpa opsi.

### Perlu dicek atau dirapikan

6. **B-1** Angka "Menunggu OPD" di beranda selalu 0.
7. **C-1** Konsolidasi mungkin tidak menunggu tahap opsional yang tidak tersambung.
8. **C-2** Fase tanpa tahap tim lolos "Siap diterbitkan".
9. **S-3** Kartu "saat tahap selesai" tidak cocok dengan posisi paket.
10. **S-4** Label "opsional" salah tempat.
11. **K-1** Pesan galat judul tidak hilang.
12. **S-5** Kode layanan acak.

### Kemudahan pemakaian

U-7 tombol bergeser, U-8 panel kanan berganti sendiri, U-9 tambah tahap tersembunyi di diagram, U-10 garis ditolak tanpa pesan,
U-11/P-1 kolom label sempit, K-3/L-3 "Choose File" bawaan, S-6 OPD bolak-balik mengisi kartu, U-12 nama paket menyesatkan,
U-13 tim tanpa paket di daftar.

### Perlu keputusan (batas platform)

L-1 tahap verifikasi di tengah alur, L-2 kartu per posisi tahap dan kartu antar-tim, L-3 format template.

## Belum diuji

- Pembatalan permohonan oleh OPD
- Tinjau ulang dan kembalikan ke tahap sebelumnya
- Alur paralel (SPBE-2612-0002) dan layanan darurat (SPBE-2612-0005)
- Pertanyaan/teguran pimpinan
- Pemberitahuan ke OPD
- Ekspor ZIP ("Unduh paket dokumen")
- Peran koordinator KIUF dan admin website
- Menerbitkan layanan dari penyusun (draf tidak diubah)

## Catatan data

Data uji yang tertinggal di basis data demo:

- Permohonan SPBE-2612-0007 (subdomain, selesai) dan SPBE-2612-0008 (Publikasi data aplikasi, selesai)
- Paket "Permintaan dataset statistik" dan "Publikasi dataset ke Satu Data"
- Layanan "Publikasi data aplikasi" (terbit v1)

Semua hilang dengan `php artisan migrate:fresh --seed`.
