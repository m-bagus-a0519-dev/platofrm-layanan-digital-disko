# Keputusan UI/UX (15–16 Des 2026)

Ringkasan diskusi desain ulang antarmuka. Mockup: kanvas desain "Mockup penyusun layanan — alur 5 langkah"
(halaman *Penyusun layanan* dan *Kerja tim*). Prinsip umum: **alur kerja pengguna dirancang dulu, mesin mengikuti**;
yang bisa ditangani manusia tidak dimodelkan di program (lihat pembekuan fitur di AGENTS.md).

## Istilah

| Lama | Baru |
|---|---|
| Paket | Tugas tim |
| Kartu | Formulir |
| Tahap | Langkah |
| Hasil resmi / konsolidasi | Hasil akhir |
| Fase | Tidak tampil; diganti kotak OPD di tengah alur |
| Keluaran | Hasil kerja tim |
| Masukan / isian baku | Data dan informasi yang dibutuhkan |

## Penyusun layanan (admin website)

Lima langkah: nama layanan → tim terlibat → susun alur (diagram) → atur isi tiap kotak → periksa dan terbitkan.

- Tim dipilih dulu (dicentang), lalu muncul di samping kanvas dan bisa diseret **berkali-kali**.
- **Tim Verifikasi** otomatis ada di daftar tim, tetapi **tidak otomatis** di diagram.
- **Kotak OPD**: "OPD mengajukan" (awal) dan "OPD menerima hasil" (akhir). Kotak OPD bisa diseret ke tengah alur;
  di belakang layar kotak OPD di tengah = batas fase. Tidak ada pilihan Sederhana/Bertahap.
- **Yang digambar = yang terjadi.** Tidak ada garis otomatis selain ke kotak akhir. Kotak tanpa garis masuk ditandai merah
  dan memblokir terbit. Garis dihapus dengan klik garis → Hapus.
- Klik kotak tim → pilih tugas (hanya dari tugas tim itu) + bagian **Bahan masuk** (baca-saja).
  Klik kotak OPD → susun formulir OPD.
- Pengaturan jarang dipakai di tombol **Lanjutan** pada kotak.

## Data mengikuti garis

- Setiap kotak membaca semua data dari kotak sebelumnya di jalurnya. Tidak ada pengaturan penerima.
- **Kebutuhan tim** ditulis sebagai *apa* yang dibutuhkan, bukan *dari siapa*. Sumbernya ditentukan per layanan:
  1. ada tim sebelumnya di jalur dengan hasil kerja bernama sama → dari tim itu;
  2. tidak ada → ditanyakan ke OPD lewat kotak OPD terdekat sebelumnya;
  3. tidak keduanya → tanda merah di pemeriksaan.
- Kebutuhan dipilih dari daftar hasil kerja yang ada, atau diketik baru (yang baru dianggap selalu dari OPD).
- **Rahasia** (kata sandi/akun) satu-satunya pengecualian: di Lanjutan isian, pilih tim yang boleh membaca.

## Formulir OPD

- Tim menentukan *apa* yang dibutuhkan; admin website menentukan *kapan* ditanya dan *bagaimana* tampilannya.
- Di kotak OPD: bagian **"Dibutuhkan tim, belum ditanyakan"** (bukan "disarankan"), tiap butir punya pilihan
  **Tanya saat pengajuan** / **Tanya saat tim mulai** (yang kedua = formulir susulan otomatis, seperti munculkan kartu).
- Isian sama yang dibutuhkan beberapa tim digabung jadi satu.
- Perubahan tugas tim memunculkan tanda di kotak OPD layanan yang memakainya; formulir terbit tidak berubah diam-diam.

## Tugas tim (menu tim)

- Satu layar: kiri **Data dan informasi yang dibutuhkan** (satu daftar, sumber per layanan ditampilkan baca-saja),
  tengah kotak tugas, kanan **Hasil kerja tim** (untuk OPD / untuk tim lain; hasil tak terpakai diberi tanda).
- Bawah: **Dibagi ke sub-tim** (opsional; bagian, sub-tim pemegang, formulir hasil per bagian) dan pratinjau
  *Yang dilihat OPD* serta *Di alur layanan*.
- Pembagian dan formulir hasil disiapkan sekali di sini, bukan saat menerima pekerjaan.
- Tab terpisah: Tugas tim | Anggota (koordinator, pengelola tugas).

## Bagian sub-tim dan penunjukan

- Tugas selesai otomatis saat semua bagian selesai. Lanjutan: "Koordinator menutup tugas" (mati bawaan).
- Koordinator boleh **melewati bagian** per permohonan (dengan alasan).
- Satu hasil = satu bagian (boleh banyak orang); hasil terpisah = bagian terpisah.
- **Penunjukan = penanda, bukan kunci** (UA-6 pilihan 1): koordinator boleh menunjuk satu orang atau lebih (opsional);
  anggota tim/sub-tim mana pun tetap bisa menyelesaikan, dengan peringatan ringan; riwayat mencatat
  "diselesaikan oleh X (ditunjuk: Y)"; yang ditunjuk dan koordinator diberi tahu. Formulir hasil bisa **Simpan draf**.
- Opsi Lanjutan: "Perlu persetujuan koordinator sebelum selesai" (mati bawaan).

## Beranda tim

Urutan prioritas: judul "N hal perlu Anda kerjakan" → daftar **Perlu tindakan Anda** (teguran pimpinan, siap dikerjakan,
sedang Anda kerjakan; satu kalimat + satu tombol) → kartu kecil: Menunggu pihak lain, Akan datang, Pantauan tim
(koordinator). Angka statistik diringkas jadi satu baris.

## Beranda OPD

Bagian atas navy: kiri sapaan + "Layanan SPBE apa yang Anda butuhkan?" + kotak cari; kanan kartu **Menunggu Anda**
(atau ringkasan permohonan terakhir bila tidak ada). Bawah dua panel setara: **Permohonan berjalan** (batang kemajuan
per langkah + satu kalimat posisi) dan **Layanan yang sering diajukan**.

## Detail permohonan (tim dan OPD)

- Atas: judul → (tim) peringatan pimpinan sebagai pita, bukan tab → kotak **Tugas Anda sekarang** (tim) / pita
  **Perlu Anda isi** (OPD).
- **Diagram langkah yang bisa diklik**; klik langkah → panel rincian di bawahnya (dan gulir ke sana):
  selesai = apa yang dikirim/dihasilkan, oleh siapa, kapan; berjalan = kemajuan bagian, bahan masuk; akan datang =
  apa yang akan diminta/diterima. Tiap langkah punya riwayatnya sendiri. Bawaan: langkah yang sedang berjalan.
- Tab Tahap / Peta alur / Riwayat / Pimpinan dihapus. Riwayat lengkap, item, semua formulir dilipat di bawah.

## Rencana penerapan

- **U1** beranda tim dan OPD · **U2** detail permohonan · **U3** tugas tim (model kebutuhan, bagian, penunjukan banyak
  orang) · **U4** penyusun layanan baru (penerjemah ke definisi mesin).
- **Status:** U1–U4 ditulis (U4 16 Des 2026: tipe dan build lolos; tes fitur PHP belum dijalankan). U3: opsi Lanjutan "Koordinator menutup tugas" dan "Perlu persetujuan koordinator sebelum selesai" ditunda.
- Pengujian U1–U2: types + build; PHPUnit sekali di akhir; uji manual minggu berikutnya.
