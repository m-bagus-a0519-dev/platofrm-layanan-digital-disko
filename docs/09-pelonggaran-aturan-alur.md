# Pelonggaran aturan alur (16 Des 2026)

Status: **keputusan disetujui, belum diterapkan.** Ditulis berdasarkan evaluasi 8 ketentuan kaku di engine
(`WorkflowEngine`, `DefinitionValidator`, `App\Workflow\Flow\*`) setelah U3–U4. Simpan sebagai
`docs/09-pelonggaran-aturan-alur.md` dan rujuk dari AGENTS.md.

Prinsip: **alur formal tetap tertib, tetapi tim boleh berimprovisasi di dalam jalur formal.** Mesin membedakan
*jeda formal* dari *komunikasi praktis*, dan aturan yang hanya memudahkan mesin dilonggarkan menjadi peringatan bila
tidak mencegah kemacetan.

Sebelum menerapkan: cocokkan nama kelas/berkas di bawah dengan kode hasil U4; bila berbeda, sesuaikan dan catat.

## Ringkasan keputusan

| # | Ketentuan sekarang | Keputusan | Ukuran |
|---|---|---|---|
| 3 | Langkah opsional wajib ada Tim Verifikasi di awal segmen | Hapus syarat; yang memutuskan = koordinator tim pemilik langkah | Kecil |
| 4 | Kebutuhan tim tak cocok/tak ditanya → blokir terbit | Jadi peringatan; otomatis "ditanya saat tim mulai"; kebutuhan dipilih dari daftar | Kecil–sedang |
| 5 | Wajib tugas & anggota aktif → blokir simpan/uji | Blokir hanya saat terbit; draf & uji jalan cukup peringatan. Tanpa-siklus & wajib-tersambung tetap | Kecil |
| 6 | Kotak tim wajib merujuk Tugas tim milik tim | Tetap; admin website boleh membuat/mengubah Tugas tim atas nama tim (diaudit) | Kecil |
| 7 | Rahasia hanya teks/url, wajib pilih pembaca | Tetap. Kelak: berkas boleh rahasia | — |
| 2 | Tim Verifikasi hanya sah di awal/akhir segmen | Di tengah = tim biasa dengan Tugas timnya sendiri | Sedang |
| 1 | Kotak OPD tengah = pemecah fase, semua jalur wajib menyatu | Kotak OPD di satu cabang = langkah tipe `opd` yang hanya menahan cabang itu; jeda formal hanya bila semua jalur melewatinya | Sedang–besar |
| 8 | Dua model: Item & Kartu paket di samping Kebutuhan & Formulir OPD | Disatukan bertahap ke model Kebutuhan + Hasil kerja | Besar |

**Urutan pengerjaan:** 3 → 4 → 5 → 6 → 2 → 1 → 8 (satu sesi bisa 3–6; sesi berikutnya 2–1; 8 terpisah).

## Rincian

### 3. Langkah opsional tanpa Tim Verifikasi
- `FlowRules::check`: hapus syarat "segmen punya Tim Verifikasi di awal". Keterangan "Kapan dipilih" tetap wajib
  (membantu yang memutuskan).
- Keputusan dikerjakan/dilewati: **koordinator tim pemilik langkah** (dan Tim Verifikasi bila ada di awal segmen, agar
  perilaku lama tetap jalan). Aksi: "Lewati langkah ini" + alasan wajib, di menu Koordinasi internal. Bila tidak
  dilewati, langkah dikerjakan seperti biasa (bawaan = dikerjakan).
- Uji: layanan tanpa Tim Verifikasi dengan langkah opsional bisa terbit; koordinator melewati → `skipped`, langkah
  berikutnya terjadwal; anggota biasa tidak bisa melewati.

### 4. Kebutuhan tim tidak memblokir
- `FlowNeeds`: kebutuhan tanpa sumber (tidak cocok hasil tim sebelumnya, tidak ada kolom di kotak OPD) → level
  `warning`, dan saat permohonan berjalan otomatis menjadi formulir susulan saat langkah tim itu mulai.
- Editor Tugas tim: kebutuhan dipilih dari daftar hasil kerja yang ada (+ "ketik baru" = selalu dari OPD).
  Pencocokan berbasis id hasil kerja bila dipilih dari daftar; nama hanya untuk yang diketik baru.
- Panel kotak OPD: bagian "Dibutuhkan tim, belum ditanyakan" tetap, dengan pilihan bawaan **Tanya saat tim mulai**.
- Uji: terbit berhasil dengan kebutuhan tak cocok; saat langkah mulai, OPD menerima formulir susulan berisi kebutuhan itu.

### 5. Validasi bertingkat
- Tiga tingkat: **simpan draf** (hanya kesalahan struktur yang merusak data), **uji jalan** (+ tanpa siklus, tersambung),
  **terbit** (semua, termasuk tugas terpilih & anggota aktif).
- Tetap memblokir di semua tingkat: siklus. Tetap memblokir saat terbit: tidak tersambung, kotak tanpa tugas, tim tanpa
  anggota aktif.
- Penyusun menampilkan keterangan di kanvas: "Revisi, pengembalian ke OPD, dan tinjau ulang tersedia otomatis di setiap
  langkah, tidak perlu digambar."

### 6. Admin website mengelola Tugas tim atas nama tim
- Izin ubah Tugas tim: anggota pengelola tugas tim **atau admin website**. Audit: "oleh admin website X untuk tim Y"
  (pola sama dengan superadmin).
- Dari panel kotak tim di penyusun: tautan "Ubah tugas ini" / "Buat tugas baru untuk tim ini".

### 2. Tim Verifikasi di tengah = tim biasa
- `FlowGraph::addSegment` / `checkClosing`: kotak Tim Verifikasi
  - tepat setelah kotak OPD → tahap `{fase}.ver` (perilaku lama: periksa berkas, kembalikan berkas);
  - di ujung sebelum "OPD menerima hasil" → `{fase}.kons` (kirim hasil akhir);
  - **di posisi lain → tahap tim biasa** (`type: team`, tim = Tim Verifikasi, wajib pilih Tugas tim).
- Aturan "semua tim di segmen wajib disambung ke Verifikasi akhir" dilonggarkan: hanya berlaku bila kotak Verifikasi
  akhir ada; bila tidak ada, segmen ditutup oleh tim (`closing: team`, sudah ada).
- Uji: Verifikasi di antara Tim A dan Tim B terbit dan berjalan sebagai tahap tim; awal/akhir tetap berperilaku lama.

### 1. Kotak OPD fleksibel
- Penerjemah membedakan:
  - **Kotak OPD gerbang** (semua jalur dari awal ke akhir melewatinya; dideteksi sebagai *cut vertex* graf) →
    pemecah fase seperti sekarang (status Jeda, kartu pembuka fase berikutnya).
  - **Kotak OPD cabang** (hanya sebagian jalur) → tahap baru `type: opd` di fase yang sama:
    menjadi `waiting_opd` saat semua pendahulunya selesai; formulir kotak itu tampil ke OPD; selesai saat OPD
    mengirim → penerusnya terjadwal. Cabang lain tidak tertahan; status permohonan tetap Diproses
    (dengan tanda "menunggu OPD" pada langkah itu).
- Kotak OPD cabang boleh bercabang keluar ke beberapa tim; garis boleh melompatinya pada cabang lain.
- `StageScheduler`, `CardService`, `StageGuard`: tambahkan dukungan `type: opd` (siapa boleh menyelesaikan = OPD
  pemohon lewat kirim formulir; tim tidak bisa "Selesaikan"). Waktu tunggu dihitung sebagai waktu OPD (sudah ada).
- Pengingat titik tunggu (jika sakelarnya aktif) berlaku juga untuk langkah `opd`.
- Uji: cabang A melewati kotak OPD, cabang B tidak → B selesai lebih dulu, A menunggu kiriman OPD, hasil akhir
  menunggu keduanya; kotak OPD gerbang tetap menghasilkan Jeda.

### 8. Satu model: Kebutuhan + Hasil kerja (bertahap)
- **8a. Item → kebutuhan jenis "pilihan dari katalog"** (multi-pilih, keputusan per butir tetap lewat `DecideItem`).
  Item lama dimigrasikan menjadi kebutuhan jenis ini; editor Item disembunyikan.
- **8b. Kartu paket** → dihapus dari editor Tugas tim:
  `submission` → kebutuhan "tanya saat pengajuan"; `stage_start` → "tanya saat tim mulai";
  `manual` → aksi "Minta data ke OPD" (formulir bebas, sudah ada); `complete` → bagian dari Hasil kerja untuk OPD.
  Migrasi data: kartu lama dikonversi; permohonan berjalan memakai snapshot lama (tidak diubah).
- **8c.** Hapus kode jalur lama setelah satu siklus uji tanpa masalah (bekukan dulu di balik sakelar).
- Uji: layanan contoh lama (APP, SUB, PSE, RPT) tetap berjalan dengan definisi hasil migrasi; snapshot versi lama
  tidak berubah.

## Pesan pembuka sesi (salin)

```
Lanjutkan proyek Portal Layanan SPBE (zip terlampir, sudah termasuk U3–U4). Balas dalam bahasa Indonesia.
Lampiran juga: 09-pelonggaran-aturan-alur.md — salin ke docs/ dan rujuk dari AGENTS.md.
Baca AGENTS.md, docs/07, docs/09. Cocokkan nama kelas di docs/09 dengan kode, sebutkan penyesuaian singkat.
Kerjakan poin 3, 4, 5, 6 dari docs/09 (urutan itu). Tiap poin dengan uji PHPUnit yang disebut di docs/09.
Jalankan npm run types, npm run build, PHPUnit; tanpa uji peramban.
Akhiri dengan commit, zip, dan daftar uji manual singkat.
```

Sesi berikutnya: ganti baris tugas menjadi "Kerjakan poin 2 lalu 1", lalu "Kerjakan poin 8 (8a, 8b)".
