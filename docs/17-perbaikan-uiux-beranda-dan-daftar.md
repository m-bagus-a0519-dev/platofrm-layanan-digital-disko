# Perbaikan UI/UX Beranda, Daftar Permohonan, & Keandalan PWA (18 Des 2026)

Status: **diterapkan.** Merangkum dan mengeksekusi hasil evaluasi faktor manusia, akurasi data, tata letak Desktop vs Mobile Web (PWA), serta pengamanan shortcut PWA.

---

## 1. Beranda Pengawas (`SupervisorDashboard.php`, `SupervisorHome.tsx`, `StageStats.php`)

1. **Empat Kartu KPI Dapat Diklik & Responsif (`md:grid-cols-4`):**
   - Seluruh KPI (`Tertahan`, `Permohonan berjalan`, `Selesai 30 hari`, `Menunggu OPD`) menjadi `<Link>` ke `/permohonan?tab=pengawasan&status=...` lengkap dengan parameter `lingkup` bidang aktif.
   - Menggunakan ikon pembeda (`Activity` untuk *Berjalan*, `CheckCircle2` untuk *Selesai*), panah `›` sebagai tanda klik (*affordance*), format `Rata-rata < 1 hr` bila durasi `< 1` hari, pembanding periode (`+N / -N vs lalu`), dan penanda `N lewat 14 hari` di kartu *Menunggu OPD*.
2. **Pita Khusus Layanan Darurat Aktif:**
   - Permohonan darurat (`verification_mode = auto`) yang masih berjalan langsung tampil di pita merah paling atas tanpa harus menunggu melewati ambang tertahan 3 hari.
3. **Faktor Manusia pada Aksi Teguran (`InquiryDialog`):**
   - Tombol **Tegur tim** membuka `InquiryDialog` dengan bawaan `defaultKind="teguran"` dan `defaultTeamId` otomatis mengarah ke tim yang sedang menahan langkah.
   - Daftar *Perlu perhatian Anda* menampilkan penanda **Belum diambil** (`unassigned`) dan **Sudah ditegur** (`has_open_inquiry` + waktu) dengan tombol berubah menjadi **Tindak lanjuti**, serta tata letak mobile yang tidak memotong nama tim dan jumlah hari.
4. **Akurasi Data & Grafik:**
   - `StageStats::isStalled()` diperbaiki untuk **cabang paralel**: memeriksa seluruh langkah aktif non-`waiting_opd` agar cabang macet tidak tertutup oleh cabang lain yang sedang menunggu OPD.
   - Grafik mingguan ditingkatkan menjadi **Masuk vs Selesai per minggu** (8 minggu di desktop, 6 minggu di mobile), dengan nilai `0` tampil sebagai garis abu-abu 2px.
   - Grafik **Beban per tim** menghitung segmen tertahan memakai `StageStats::stallDaysFor()`, menggambar segmen merah tertahan secara nyata, dan tiap baris tim bisa diklik ke `/permohonan?tab=pengawasan&team={id}`.
   - Kartu *Pertanyaan & teguran Anda* mengikuti filter lingkup bidang aktif dan menaruh status `Menunggu` di urutan atas.
   - Tombol **Cetak ringkasan** (`window.print()`) dengan gaya `@media print` bersih untuk kebutuhan rapat pimpinan.
5. **Akses Menu Mobile & Posisi Banner PWA:**
   - `MobileBottomNav.tsx`: lembar bawah **Akun** kini menampilkan tautan menu tambahan peran (*Tim dan sub-tim*, *Tugas tim*, *Pemberitahuan ke OPD*, dsb.).
   - `PwaStatusBars.tsx`: banner melayang di mobile dipindah ke `bottom-[72px]` agar tidak menimpa judul halaman.

---

## 2. Diagram Perjalanan Permohonan Versi Mobile (`ProgressTrack.tsx`, `MobileTrack.tsx`)

- Di layar mobile (`< md`), panel detail statis di bawah linimasa disembunyikan.
- Ketuk kartu langkah di `MobileTrack` langsung membuka **`BottomSheet`** berisi `TrackDetail` + `extra(key)` tanpa menggeser posisi gulir linimasa di belakangnya.
- Footer `BottomSheet` menyediakan tombol **`‹ Sebelumnya`** dan **`Berikutnya ›`** untuk meninjau langkah berurutan langsung dari dalam sheet.
- Batang kemajuan `0%` pada `MobileTrack` menampilkan lebar `0%` (selaras dengan angka).

---

## 3. Beranda Anggota Tim (`MemberDashboard.php`, `MemberHome.tsx`, `Internal.tsx`)

- **Menghilangkan duplikasi tugas:** `MemberDashboard` menyertakan `nextTaskKey`. Bila tugas aktif hanya 1, hanya kartu sorotan **Tugas berikutnya** yang tampil; bila `> 1`, kartu di bawahnya berjudul **Antrean lainnya (N)** tanpa mengulang item #1.
- **Menghapus kartu *Minggu ini*** karena murni mengulang antrean aktif & teguran.
- Menyembunyikan baris 4 angka statistik global di kepala `Internal.tsx` untuk anggota tim murni & pengawas (menghindari duplikasi dan kontradiksi angka), serta menambahkan angka pengingat di toggle peran ganda.
- Kotak cari di antrean hanya tampil bila item antrean lainnya `≥ 5`.
- Tombol aksi baris antrean rata tengah (`min-h-[40px]` di mobile), kartu kosong (*Segera giliran Anda* / *Menunggu pihak lain*) tampil sebagai satu baris ringkas, dan *Kontribusi bulan ini* dipadatkan menjadi 1 strip ringkas.

---

## 4. Halaman Daftar Permohonan (`RequestController.php`, `Requests/Index.tsx`, `RequestRow.tsx`, `RequestPreviewPanel.tsx`)

- **Backend:** mendukung pencarian nama OPD, filter `status=tertahan`, `status=berjalan`, `team`, `lingkup` (bidang), urutan `sort` (`updated` / `oldest` / `newest`), dan `tabCounts`.
- **Desktop peran internal:** **Split-View (Master–Detail)** sebagai bawaan di `lg+` (kiri daftar berkelompok *Darurat & tertahan* / *Lainnya*, kanan pratinjau cepat `RequestPreviewPanel` + aksi cepat *Tegur tim* & *Buka halaman penuh*) dengan *view switcher* ke mode **Daftar** ber-header kolom.
- **Mobile peran internal:** **Compact Inbox** (kartu mandiri dengan garis urgensi `border-l-4`, tanpa gutter ikon kiri) → ketuk membuka **Bottom Sheet Pratinjau**; tab menjadi *pill tabs* gulir horizontal tanpa scrollbar; *Bottom Sheet* Filter ditambah pilihan **Urutkan**.
- **OPD (Desktop & Mobile):** kartu lega 3 baris (`OpdRequestCard`) tanpa tampilan tabel admin.

---

## 5. Keamanan & Keandalan Shortcut PWA (`public/sw.js`, `app.tsx`, `BrandingController.php`)

1. `public/sw.js` (`portal-spbe-static-v3`): pesan `CLEAR_CACHES` saat logout langsung mengisi ulang `PRECACHE` (`/offline.html`, ikon), dan navigasi luring memiliki fallback HTML inline bila cache kosong.
2. `resources/js/app.tsx`: listener `vite:preloadError` dengan guard `sessionStorage` agar PWA yang lama standby otomatis menyegarkan diri ke chunk Vite terbaru sesudah deploy.
3. `BrandingController::manifest()`: `start_url` diubah ke `'/?sumber=pwa'` dan shortcut *long-press* memakai rute aman lintas peran (`/?sumber=pwa` & `/permohonan`) agar tidak memicu `403` pada non-OPD.

---

## 6. Katalog Layanan OPD (`ApplyFormPresenter.php`, `Portal/Catalog.tsx`)

- **Backend (`ApplyFormPresenter::catalog()`):** Menghapus query N+1 `Team::where(...)` dengan preload `Team::pluck('name', 'code')`, mengurutkan layanan unggulan terlebih dulu, serta menyertakan `estimate_label`, `is_fast`, dan `featured`.
- **Mobile (`< lg`):** Kepala ringkas, pita akses cepat layanan darurat, kotak cari berikon + **1 baris chip kategori gulir horizontal** (`scrollbar-none`) dengan jumlah layanan, daftar ringkas siap ketuk → buka **`BottomSheet`** pratinjau alur & tombol penuh **Ajukan layanan / Laporkan sekarang**.
- **Desktop (`≥ lg`):** **Split-View Katalog** (seragam dengan `/permohonan`: kiri daftar ringkas, kanan pratinjau alur & tim terlibat) dilengkapi *view switcher* ke mode **Grid 3 kolom**. Istilah lama *"fase"* pada deskripsi halaman diganti *"bagian"*.
