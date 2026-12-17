# Catatan Perbaikan Masalah Build TypeScript & Pengujian (2026-12-17)

Dokumen ini mencatat masalah yang ditemukan saat menjalankan `npm run build` (`tsc --noEmit && vite build`) dan rangkaian tes PHP (`phpunit`), beserta perbaikan yang diterapkan.

---

## 1. Galat TypeScript & Vite Build (`elkjs`)

### Masalah
Saat menjalankan `npm run build`, `tsc --noEmit` gagal dengan 3 galat pada 2 berkas:

1. `resources/js/lib/elk.ts:10` — `TS2322`:
   - `elkPromise` dideklarasikan dengan tipe manual `Promise<{ layout: (g: unknown) => ... }> | null`.
   - Tipe `ELK.layout` dari `elkjs` menerima parameter `ElkNode` (bukan `unknown`), sehingga tipe `ELK` tidak dapat di-assign ke tipe manual tersebut.
2. `resources/js/lib/elk.ts:36` — `TS18047`: `'elk' is possibly 'null'`.
3. `resources/js/components/builder/alur/FlowCanvas.tsx:141` — `TS18047`: `'elk' is possibly 'null'`.
   - Karena `getElk()` tidak memiliki tipe kembalian eksplisit dan assignment `elkPromise` gagal diketik dengan benar, TypeScript menyimpulkan hasil `await getElk()` masih berpotensi `null`.

### Perbaikan
- Berkas: `resources/js/lib/elk.ts`
- Menambahkan `import type { ELK } from 'elkjs/lib/elk.bundled.js';` (hanya tipe, sehingga `elkjs` tetap di-load secara malas saat runtime melalui `import()`).
- Mengubah tipe variabel `elkPromise` menjadi `Promise<ELK> | null` dan menambahkan tipe kembalian eksplisit `Promise<ELK>` pada `export async function getElk(): Promise<ELK>`.

---

## 2. `ParseError` pada Aksi Lewati Langkah Opsional

### Masalah
Saat menjalankan pengujian PHPUnit, tes `PenyusunAlurU4Test::test_opsional_tanpa_verifikasi_dilewati_koordinator` mengalami HTTP 500 dengan pengecualian:
```
ParseError: syntax error, unexpected token "{", expecting ")" in app/Workflow/Actions/SkipStage.php:43
```
Penyebabnya adalah tanda kutip ganda di sekitar `{$s->name}` tidak di-escape di dalam string berkutip ganda.

### Perbaikan
- Berkas: `app/Workflow/Actions/SkipStage.php` (baris 43)
- Meng-escape tanda kutip ganda pada nama tahap:
  ```php
  Activity::log($r, 'stage_skipped', "Langkah opsional \"{$s->name}\" dilewati oleh {$who}: {$reason}", true);
  ```

---

## 3. Tes Pemberitahuan Gagal Karena Tanggal Kedaluwarsa Statis

### Masalah
`AnnouncementTest::test_admin_website_mengirim_ke_semua_opd_atas_nama_instansi` gagal dengan pesan:
```
Property [announcements.0.sender] does not exist.
```
Penyebabnya adalah helper `AnnouncementTest::send()` mengisi tanggal statis `'starts_on' => '2026-12-15'` dan `'ends_on' => '2026-12-16'`. Ketika tes dijalankan pada tanggal `2026-12-17`, pemberitahuan tersebut tersaring sebagai kedaluwarsa oleh query `ends_on >= today()` di `DashboardController::opdAnnouncements()`.

### Perbaikan
- Berkas: `tests/Feature/AnnouncementTest.php` (baris 47)
- Mengubah tanggal statis pada `send()` menjadi relatif terhadap hari ini:
  ```php
  'starts_on' => today()->toDateString(), 'ends_on' => today()->addDay()->toDateString(), 'needs_ack' => true,
  ```

---

## 4. Tes Alur U4 Belum Merespons Kartu `stage_start` Sebelum Menyelesaikan Tahap

### Masalah
Dua tes di `PenyusunAlurU4Test` gagal dengan `ValidationException: Masih ada kartu yang belum direspons OPD.` dari `StageGuard::noOpenRequestCards()` saat memanggil `CompleteStage`:
- `test_verifikasi_di_tengah_berjalan_sebagai_tahap_tim` (tahap `t1` memakai paket `pse-registrasi`).
- `test_kotak_opd_cabang_hanya_menahan_cabangnya` (tahap `t1` memakai paket `pse-registrasi`, tahap `t3` memakai paket `sandi-tte`).

Kedua paket tersebut memiliki kartu permintaan dengan `show_when = 'stage_start'` (di `PackageSeeder`), sehingga saat tahap diterima (`accept()`), kartu otomatis terbuka dan tahap masuk status `waiting_opd` sampai OPD merespons.

### Perbaikan
- Berkas: `tests/Feature/Workflow/PenyusunAlurU4Test.php`
- Memanggil `$this->respondAll($r, 't1')` / `$this->respondAll($r, 't3')` setelah `accept()` (lalu mengembalikan konteks pengguna tim dengan `$this->as(...)`) sebelum memanggil `$this->e->complete(...)`.

---

## 5. Catatan Batas Memori PHP saat Menjalankan Tes

- Menjalankan `php artisan test` dengan batas memori bawaan PHP (`128M`) memicu `Allowed memory size of 134217728 bytes exhausted` di `Illuminate\Http\Testing\FileFactory` saat menjalankan `BrandingTest::test_logo_svg_pdf_dan_terlalu_besar_ditolak` (pembuatan gambar PNG uji berukuran besar dengan GD).
- Untuk menjalankan seluruh rangkaian tes PHP, gunakan batas memori lebih besar secara eksplisit pada `phpunit`:
  ```powershell
  php -d memory_limit=512M vendor/bin/phpunit
  ```

---

## Hasil Verifikasi Akhir

- `npm run types` (`tsc --noEmit`): lolos tanpa galat.
- `npm run build` (`tsc --noEmit && vite build`): berhasil membangun aset ke `public/build/`.
- `php -d memory_limit=512M vendor/bin/phpunit`: **193/193 tes lulus** (1118 asersi).
