# Rancangan modul (titik sambung) — siap diterapkan

Status: **M0 (fondasi inti) & M1 (`modules/Ai`) sudah diterapkan pada Prototipe 8.** M2 (`Theme`) & M3 (`MobileApi`) menyusul. Catatan PSR-4: kelas modul diletakkan langsung di `modules/<Nama>/` agar cocok otomatis dengan `"Modules\\": "modules/"` tanpa mengedit `composer.json` per modul. Terapkan **setelah U3–U4** (docs/07) dan uji dengan 3–5 layanan
nyata. Tujuan: fitur tambahan (AI, API seluler, tema) hidup di luar kode inti, bisa dinyalakan/dimatikan tanpa
menyentuh mesin alur.

## 1. Prinsip (wajib)

1. **Inti tidak mengenal modul.** `app/` tidak boleh `use Modules\...`. Arah ketergantungan hanya modul → inti.
2. **Modul hanya memakai titik sambung** di bagian 3. Butuh titik sambung baru → tambahkan di inti dulu, dengan uji,
   dan catat di dokumen ini. Jangan membuat titik sambung tanpa modul nyata yang memakainya.
3. **Modul hanya buatan tim sendiri,** ditinjau sebelum dipasang (berjalan dengan hak penuh di server).
4. **Setiap modul punya sakelar** di tabel `feature_switches` (kunci `modul_<nama>`). Sakelar mati = provider modul
   tidak mendaftarkan apa pun (rute, menu, listener, slot).
5. **Hak akses selalu lewat inti** (`App\Support\Access`, policy, `Role`). Modul tidak menulis aturan akses sendiri.
6. **Aturan data AI tetap berlaku** (AGENTS.md): penyedia luar hanya boleh membaca struktur/peta halaman, tidak pernah
   isi data, nama orang/OPD, judul permohonan, isi berkas.

## 2. Struktur folder

```
modules/
  Ai/
    module.json                 {"key":"ai","name":"Asisten AI","switch":"modul_ai","version":"1.0.0"}
    src/AiServiceProvider.php
    src/...                     (kelas modul, namespace Modules\Ai\)
    routes/web.php              (opsional)
    routes/api.php              (opsional)
    database/migrations/        (opsional; tabel berawalan nama modul, mis. ai_*)
    resources/js/               (halaman & komponen; dirujuk sebagai @modules/ai/...)
    tests/                      (PHPUnit; ikut dijalankan suite utama)
  MobileApi/ ...
  Theme/ ...
```

- `composer.json`: autoload `"Modules\\": "modules/"`.
- `tsconfig.json` + `vite.config.ts`: alias `@modules` → `modules/`. Inertia resolve halaman:
  nama `modul::ai/Panel` → `modules/Ai/resources/js/pages/Panel.tsx` (tambahkan cabang di `resolve` app.tsx dengan
  `import.meta.glob('../../modules/*/resources/js/pages/**/*.tsx')`).
- `phpunit.xml`: tambahkan direktori `modules/*/tests`.

## 3. Titik sambung yang disediakan inti

### 3.1 Pendaftar modul — `App\Modules\ModuleRegistry`
- Dipanggil dari `AppServiceProvider::register()`: baca `modules/*/module.json`, daftarkan provider-nya.
- Provider modul turunan `App\Modules\ModuleServiceProvider` (abstrak) dengan metode:
  `key(): string`, `bootModule(): void` (dipanggil hanya bila sakelar aktif), helper `routes()`, `migrations()`.
- Migrasi modul selalu didaftarkan (agar `migrate` konsisten), rute/menu/listener hanya bila aktif.
- Seeder: `DatabaseSeeder::switches()` menambah sakelar `modul_*` (default nonaktif) dari registry.

### 3.2 Event alur (sudah ada) — `app/Events/Workflow/*`
`StageBecameReady, BerkasVerified, BerkasReturned, CardShown, CardResponded, ClarificationRequested, PhaseAwaitingOpd,
PhaseCompleted, ReviewRequested, ReviewResolved, RequestRejected, RequestCancelled`.
- Modul mendengar lewat `Event::listen` di `bootModule()`. **Hanya membaca**; perubahan status tetap lewat
  `WorkflowEngine` (facade) agar StageGuard dan audit berlaku.
- Tambahan yang dibutuhkan (buat saat modul pertama memerlukannya): `RequestSubmitted`, `StageCompleted`, `ResultIssued`.

### 3.3 Menu — `App\Modules\Menu::add(array $item)`
- Item: `key, label, href, icon, group, roles[]`. `Access::menu()` menggabungkan item modul setelah item inti,
  disaring peran pengguna.

### 3.4 Slot halaman — prop Inertia `slots`
- Inti mendefinisikan nama slot tetap: `request.detail.aside`, `request.detail.step`, `dashboard.internal.bottom`,
  `builder.toolbar`.
- Modul mendaftar: `Slots::add('request.detail.aside', 'modul::ai/RequestHelp', fn ($ctx) => [...props])`.
  Server mengirim `slots: {nama: [{component, props}]}`; frontend `<Slot name="..."/>` memuat komponen modul secara lazy.
- Props dibangun server-side dengan konteks yang sudah disaring akses (modul tidak menerima model mentah).

### 3.5 Tema — `site_settings`
- Kunci `theme.*` (warna utama, aksen, radius, logo terang/gelap, tata letak beranda) → dibagikan sebagai prop `theme`
  → ditulis ke variabel CSS di `<html style>`; komponen Tailwind memakai `var(--color-brand-*)` yang sudah ada.
- Ini perluasan halaman Branding yang ada; modul Theme hanya menambah layar pengaturan dan preset.

### 3.6 API — `routes/api.php` inti + `Sanctum`
- Inti menyediakan grup `/api/v1` dengan middleware `auth:sanctum`, `throttle:api`, dan resource dasar
  (presenter yang sama dengan Inertia: `RequestPresenter::summary/detail`).
- Modul MobileApi menambah endpoint khusus seluler (token perangkat, notifikasi push) di grup itu.

## 4. Modul pertama dan urutannya

| Urutan | Modul | Isi | Catatan |
|---|---|---|---|
| M0 | (inti) | 3.1, 3.3, 3.4 minimal, alias Vite, uji registry | Tanpa fitur baru; uji: modul contoh kosong nyala/mati |
| M1 | **Ai** | Pindahkan `App\Support\AiGuide`, rute `panduan-ai`, tombol di BuilderToolbar (lewat slot `builder.toolbar`), sakelar `panduan_ai` → `modul_ai` | Membuktikan pola dengan fitur yang sudah ada |
| M2 | **Theme** | Pengaturan tema (3.5), preset, pratinjau | Menjawab ide Sheet baris 103–104 |
| M3 | **MobileApi** | Sanctum, `/api/v1` (3.6), token per perangkat, daftar & detail permohonan, notifikasi | Butuh keputusan: aplikasi untuk OPD saja atau juga tim |

## 5. Kriteria selesai per modul

- Sakelar mati: tidak ada rute (404), menu, slot, maupun listener modul; PHPUnit inti tetap lulus.
- Sakelar nyala: fitur berjalan; uji modul di `modules/<Nama>/tests` lulus.
- `grep -r "Modules\\\\" app/` kosong (inti tidak bergantung pada modul).
- Dokumen ini dan AGENTS.md diperbarui (daftar modul + titik sambung yang dipakai).

## 6. Pesan pembuka sesi penerapan (salin)

```
Lanjutkan proyek Portal Layanan SPBE (zip terlampir). Baca AGENTS.md, docs/07-keputusan-uiux.md, dan
docs/08-rancangan-modul.md. Kerjakan M0 lalu M1 sesuai docs/08. Jalankan npm run types, npm run build, PHPUnit;
tanpa uji peramban. Akhiri dengan commit, zip, dan daftar uji manual.
```
