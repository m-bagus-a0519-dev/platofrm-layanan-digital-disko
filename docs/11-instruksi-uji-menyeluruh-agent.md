# Instruksi Pengujian & Pengecekan Menyeluruh untuk Coding Agent

Dokumen ini adalah panduan kerja baku bagi coding agent (Claude Code, OpenCode, Gemini CLI, dsb.) untuk melakukan **pengujian otomatis, audit arsitektur, pengecekan regresi, dan verifikasi antarmuka menyeluruh** pada repositori **Portal Layanan SPBE (Prototipe 8)**.

Jalankan semua langkah secara berurutan. Bila ditemukan error, **perbaiki akar masalahnya**, catat di berkas laporan hasil uji, lalu ulangi verifikasi hingga seluruh gerbang lulus hijau.

---

## 0. Persiapan Lingkungan & Pra-Syarat

Jalankan perintah berikut dari root repositori:

```bash
composer dump-autoload
php artisan optimize:clear
php artisan migrate:fresh --seed
php artisan portal:migrasi-tugas-tim
php artisan portal:migrasi-tugas-tim   # wajib idempoten: eksekusi ke-2 harus 0 perubahan
```

**Kriteria lulus:**
- `composer dump-autoload` selesai tanpa peringatan PSR-4 (namespace `Modules\` dan `Modules\Ai\Tests\` terpetakan).
- Migrasi termasuk `2026_12_17_000001_add_performance_indexes.php` berjalan tanpa galat.
- Eksekusi kedua `php artisan portal:migrasi-tugas-tim` melaporkan `0 tugas tim diperbarui`.

---

## 1. Gerbang Statis & Build (PHP + TypeScript + Vite)

Jalankan pemeriksaan sintaks, tipe, dan bundling produksi:

```bash
# 1a. Lint seluruh berkas PHP di app/, routes/, config/, database/, modules/, tests/
find app routes config database modules tests -name '*.php' -print0 | xargs -0 -n1 php -l

# 1b. Pemeriksaan tipe TypeScript (termasuk @modules/*)
npm run types

# 1c. Build aset produksi Vite
npm run build
```

**Kriteria lulus:**
- Nol `ParseError` / syntax error pada seluruh berkas PHP.
- `tsc --noEmit` lulus dengan 0 galat.
- `vite build` menghasilkan bundle di `public/build/` dan memecah `elkjs` ke chunk terpisah (*lazy-loaded*, bukan di entry utama `app`).

---

## 2. Audit Kepatuhan Arsitektur (`AGENTS.md`, `docs/07`, `docs/08`, `docs/09`)

Lakukan pemeriksaan otomatis berikut dan pastikan semua lulus:

1. **Isolasi Modul Satu Arah (`docs/08` Prinsip #1):**
   ```bash
   grep -rnE "(^|[^A-Za-z0-9_\\])Modules\\" app/
   ```
   **Wajib kosong** (exit code 1 / 0 baris). Inti di `app/` tidak boleh mengenal atau mengimpor kelas milik modul mana pun.

2. **Batas Perubahan Status (`AGENTS.md`):**
   - Pastikan seluruh transisi status permohonan, fase, tahap, dan kartu di controller maupun modul hanya melewati `App\Workflow\WorkflowEngine`.
   - Periksa tidak ada controller baru yang memanggil `->update(['status' => ...])` langsung pada `ServiceRequest`, `RequestStage`, atau `CardInstance`.

3. **Kebersihan Istilah UI (`docs/07-keputusan-uiux.md`):**
   - Periksa layar utama pengguna (Beranda, Detail Permohonan, Tugas Tim, Tim, Penyusun, Ekspor ZIP) memakai istilah seragam:
     - *Tugas tim* (bukan *Paket*), *Formulir* (bukan *Kartu*), *Langkah* (bukan *Tahap*), *Hasil akhir* (bukan *Hasil resmi / Konsolidasi*), *Hasil kerja tim* (bukan *Keluaran*), *Bahan masuk / Data yang dibutuhkan* (bukan *Masukan*).
   - Pastikan URL rute (`/paket`, `/kartu`, `/tahap`), nama tabel DB, dan kunci JSON definisi **tidak diubah**.

4. **Keamanan & Privasi Data:**
   - Pastikan rute modul `modules/Ai` tidak pernah menyertakan nomor tiket, judul permohonan, nama OPD, atau email pengguna ke dalam output Markdown.
   - Pastikan `public/sw.js` **tidak pernah** meng-cache permintaan ber-header `X-Inertia`, `/lampiran/*`, `/hasil/*`, `/keluaran/*`, `/template/*`, atau `/admin/*`.

---

## 3. Pengujian Otomatis Lengkap (PHPUnit — Inti + Modul)

Jalankan seluruh rangkaian tes dengan batas memori 512 MB (diperlukan oleh pengujian GD `BrandingTest`):

```bash
php -d memory_limit=512M vendor/bin/phpunit
```

Verifikasi bahwa seluruh suite berikut terdeteksi dan **100% lulus**:
- **Unit:** `PenyusunAlurTest` (graf, verifikasi tengah, kotak OPD cabang, formulir susulan otomatis).
- **Feature (Inti):**
  - `WorkflowFlowTest`, `WorkflowGuardTest`, `WorkflowSideEffectTest`, `KartuLayananTest`, `TahapB2Test`, `TahapB3Test`, `TugasTimU3Test`, `MembershipTest`, `PerbaikanSegeraTest`.
  - `PenyusunAlurU4Test` (poin 1–6 `docs/09`: opsional tanpa verifikasi dilewati koordinator, kebutuhan tak cocok jadi peringatan + susulan otomatis, validasi bertingkat `can_test`, admin web kelola tugas tim, verifikasi di tengah = tim biasa, kotak OPD cabang paralel).
  - `SatuModelPoin8Test` (sinkronisasi kebutuhan `catalog` → `PackageItem`, idempotensi `LegacyTaskMigrator`, keutuhan `package_snapshot`, sakelar `editor_paket_lama` nonaktif bawaan).
  - `PwaAndOptimizationTest` (`/manifest.webmanifest` dinamis + invalidasi cache, berkas statis PWA, cache `FeatureSwitch` & `Branding`, beranda OPD & internal).
  - `ModuleFoundationTest` (M0: registry, sakelar nonaktif bawaan, isolasi `Menu` & `Slots`, larangan impor `Modules\` di `app/`).
  - `HttpAccessTest`, `HttpRejectionTest`, `BrandingTest`, `AnnouncementTest`, `RequestExportTest`, `PackageComponentTest`, `CardValueRulesTest`, `CardResponseTypesTest`, `SubmitCardValueTest`.
- **Modules (`modules/*/tests`):**
  - `Modules\Ai\Tests\AiModuleTest` (M1: saat `modul_ai` nonaktif → `404` & slot kosong; saat aktif → unduhan panduan dinamis bebas data sensitif, slot `builder.toolbar` & `services.index.actions` aktif, hak akses hanya `admin_web`/`superadmin`).

---

## 4. Pengujian Fungsional & Integrasi Lintas Peran (Browser / HTTP)

Jika tersedia server lokal (`php artisan serve --port=8123`) dan peramban / Playwright, uji matriks skenario berikut:

### A. Penyusun Layanan & Kanvas Diagram (`adminweb@spbe.test`)
1. Buat layanan baru → cek Langkah 1–5 memiliki tombol **Kembali** dan **Lanjut**, Langkah 2 mencentang otomatis Tim Verifikasi.
2. Di Langkah 3: klik kotak (palet kiri tidak boleh hilang), tarik garis, klik garis → tombol **Hapus garis** muncul di tengah garis + tombol `Delete` berfungsi, geser ujung panah ke kotak lain (`onReconnect`), uji **Urungkan (`Ctrl+Z`)** dan **Rapikan**.
3. Pantau tab **Network**: menggeser posisi kotak (`x, y`) **tidak** menembak `POST /periksa`; chunk `elkjs` baru diunduh saat tombol **Rapikan** diklik.
4. Uji **Verifikasi di tengah** (`OPD → PSE → Tim Verifikasi → INFRA-DEP → Hasil`) dan **Kotak OPD cabang paralel** (`OPD → PSE → [SANDI || Kotak OPD] → INFRA-DEP → Hasil`): pastikan sub-label kotak OPD menampilkan `"Tunggu OPD di cabang"` dan jawaban OPD cabang muncul di **Bahan masuk dari OPD** milik langkah berikutnya.
5. Uji **Langkah opsional tanpa Tim Verifikasi**: terbitkan, ajukan sebagai OPD, masuk sebagai koordinator tim pemilik langkah → pilih **Koordinasi internal → Lewati langkah ini** dengan alasan → langkah berikutnya langsung `Siap dikerjakan`.

### B. Tugas Tim Model Tunggal (`adminweb@spbe.test` & anggota tim)
1. Buka `/paket/{id}`: pastikan bawaan hanya menampilkan *Data yang dibutuhkan*, kotak tugas, *Hasil kerja tim*, sakelar *Dibagi ke sub-tim* (tertutup bila kosong), dan *Template dokumen tim* (tab lama Kartu/Item tersembunyi).
2. Tambahkan kebutuhan jenis **Pilihan dari katalog Inventaris**, simpan, muat ulang, pastikan tersimpan dan tercatat di Jejak Audit dengan keterangan *"oleh admin website ... untuk ..."* saat diubah oleh admin web.
3. Nyalakan sementara sakelar `editor_paket_lama` sebagai `superadmin@spbe.test` → cek tab lama muncul kembali, lalu matikan lagi.

### C. Sistem Modul M0 & M1 (`superadmin@spbe.test` & `adminweb@spbe.test`)
1. Kondisi bawaan (`modul_ai` nonaktif): buka `/penyusun` dan `/penyusun/{id}/versi/{v}` → tombol **Panduan AI** tidak muncul; akses langsung `/penyusun/panduan-ai` mengembalikan **404**.
2. Buka **Sakelar fitur** sebagai `superadmin@spbe.test` → aktifkan **Modul: Asisten AI (Panduan AI)**.
3. Muat ulang `/penyusun` dan editor penyusun → tombol **Unduh panduan AI / Panduan AI** muncul dari slot modul dan unduhan `.md` berhasil tanpa memuat data permohonan/OPD.
4. Matikan kembali sakelar `modul_ai` → tombol dan rute langsung hilang bersih (`404`).

### D. PWA, Cache, & Performa
1. Buka DevTools → **Application → Manifest & Service Workers**: pastikan `/manifest.webmanifest` terbaca valid (3 ikon PNG), `/sw.js` berstatus `activated`.
2. Ubah nama portal di **Identitas portal** → muat ulang `/manifest.webmanifest` → nama di manifest langsung berubah.
3. Aktifkan mode **Offline** di DevTools → muat ulang halaman → `/offline.html` tampil ramah; periksa **Cache Storage** hanya berisi aset statis (`/build/assets/*`, `/icons/*`, `/favicon.svg`, `/offline.html`).
4. Uji **Unduh paket dokumen (ZIP)** pada permohonan yang memiliki lampiran & hasil akhir: pastikan ZIP terbuka bersih dan judul bagian di `ringkasan.html` sudah memakai istilah baru (*Bagian alur*, *Langkah*, *Formulir dan isian*, *Hasil akhir*).

---

## 5. Format Laporan Hasil Uji Agent

Setelah menyelesaikan seluruh langkah, tulis ringkasan laporan dengan struktur berikut:

1. **Ringkasan Eksekutif:** Total tes lulus/gagal, status `npm run types`, `npm run build`, dan audit arsitektur.
2. **Temuan & Perbaikan:** Daftar setiap galat yang ditemukan beserta berkas, penyebab akar, dan perbaikan yang diterapkan.
3. **Verifikasi Kepatuhan:** Konfirmasi eksplisit untuk 4 cek kritis:
   - `grep -rn "Modules\\" app/` kosong.
   - `portal:migrasi-tugas-tim` idempoten.
   - Modul `modul_ai` terisolasi penuh (404 & 0 slot saat nonaktif).
   - Tidak ada regresi pada layanan contoh lama (`APP`, `SUB`, `PSE`).
4. **Sisa Catatan / Risiko:** Hal yang memerlukan uji manual pengguna atau konfigurasi server produksi (HTTPS untuk PWA, `memory_limit` PHP, dsb.).
