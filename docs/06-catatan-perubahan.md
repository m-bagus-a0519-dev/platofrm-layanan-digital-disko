# Catatan perubahan

Catatan singkat setiap perubahan yang terlihat pengguna atau memengaruhi cara kerja aplikasi. Urutan terbaru di atas.

## 2026-12-18 — Revisi tampilan HP, Layanan unggulan opsional, & desain login mobile (`docs/14` & `docs/16` revisi 18 Des)

**Di mana:** `/penyusun/unggulan` (admin), `/` (publik desktop & HP), `/beranda` (OPD desktop & HP), dialog masuk (`LoginDialog`), dan pita status PWA (`PwaStatusBars`).

- **Layanan unggulan opsional (`FeaturedServices`, `FeaturedServiceController`, `Services/Featured.tsx`):** menu baru **Katalog → Layanan unggulan** bagi admin website & superadmin untuk mengatur urutan layanan unggulan (seret atau tombol panah), perkiraan lama (`estimate_label`), tanda cepat ⚡ (`is_fast`), fallback bila kosong (`popular` 90 hari / `category`), melihat kolom *Diajukan 90 hari*, serta **opsi terpisah** menyalakan/mematikan tampilan layanan unggulan di desktop maupun di web mobile (HP).
- **Revisi tampilan HP (≤768px):** menu atas disembunyikan untuk semua peran (karena navigasi bawah sudah ada); hanya **satu pita peringatan** satu baris pada satu waktu dengan prioritas notifikasi diblokir > belum dipasang > notifikasi belum aktif (pakai `pt-safe`).
- **Halaman depan publik & Beranda OPD di HP:** tanpa hero besar, ilustrasi alur, maupun Cara kerja; layar pertama langsung memuat pencarian + ubin bergambar 2 kolom Layanan unggulan (bila diaktifkan admin) + kategori geser horizontal; beranda OPD menambah baris *"Terakhir Anda ajukan"* khusus OPD tersebut dan ikon cari cepat di bilah atas HP.
- **Desain login web mobile:** dialog masuk diperindah dengan kepala navy bermotif Tapis emas, `BrandMark`, input berikon + tombol intip kata sandi, dan akordeon akun demo lokal yang rapi.

## 2026-12-18 — PWA sesi P1 & P2: ajakan pasang intens, izin notifikasi, tata letak HP, perkiraan & batas tertahan (`docs/14`)

**Di mana:** seluruh halaman di HP (≤768px), manifest (`/manifest.webmanifest`), Service Worker (`/sw.js`), beranda semua peran, dan detail permohonan.

- **Manifest, ikon dari logo, iOS, & SW (P1):** manifest tanpa `orientation`, `id: '/'`, `start_url: '/beranda?sumber=pwa'`, `shortcuts` (*Ajukan layanan* & *Antrean saya*), ikon 180/192/512/maskable-512 otomatis dibuat ulang dari logo Identitas portal (`/branding/icon/{variant}`), meta `viewport-fit=cover` + `apple-touch-icon` 180px + `apple-touch-startup-image`, SW `portal-spbe-static-v2` (pembaruan lewat tombol *Muat ulang*, pembersihan cache `CLEAR_CACHES` saat logout), pita luring, dan CSS safe-area + input ≥16px di HP.
- **Ajakan pasang intens (`lib/install.ts`, `InstallFlow.tsx`):** lembar bawah *"Pasang Layanan SPBE"* setiap kunjungan di HP, pita pasang tetap di atas setiap halaman setelah login (khusus HP non-standalone), dan 4 perilaku satu tombol `install()` (kotak instal Chrome/Edge, panduan 3 langkah iPhone/iPad, peringatan browser dalam aplikasi WhatsApp/IG/FB/Telegram/Line + salin tautan, panduan manual menu ⋮).
- **Izin notifikasi dua tahap (`notifications-permission.ts`, `NotificationGate.tsx`):** kartu *"Aktifkan notifikasi"* di beranda dan detail permohonan berjalan; membedakan `default` (termasuk deteksi kotak senyap Chrome < 300ms) vs `denied` (pita peringatan tetap di atas setiap halaman + panduan membuka blokir per peramban + tombol *"Saya sudah mengizinkan"*).
- **Tata letak HP (P2, satu komponen responsif):** navigasi bawah per peran (`MobileBottomNav.tsx`), lembar bawah (`BottomSheet.tsx`), lembar Tegur/Tanya tim dengan kalimat siap pakai & tim tujuan otomatis (`InquiryDialog`), perjalanan permohonan vertikal & ubin kategori 2×2 di halaman depan HP, KPI geser horizontal dengan *Tertahan* pertama untuk pengawas, serta pesan *"lebih nyaman dibuka di komputer"* di halaman penyusun/admin pada layar HP.
- **Perkiraan giliran & batas tertahan (`StageStats.php`):** rata-rata durasi 90 hari per `(service_id, stage_key)` tanpa waktu menunggu OPD (minimal 5 sampel, cache harian `portal:statistik-langkah` pukul 02.00) untuk bagian *"Segera giliran Anda"*, serta batas `stall_days` per langkah/layanan (bawaan 3 hari, tahap menunggu OPD tidak dihitung terlambat).

**Berkas:** `app/Support/StageStats.php`, `resources/js/lib/{install,pwa,notifications-permission}.ts`, `resources/js/components/pwa/{InstallFlow,NotificationGate,PwaStatusBars}.tsx`, `resources/js/components/ui/bottom-sheet.tsx`, `resources/js/layouts/MobileBottomNav.tsx`, `tests/Feature/PwaP1P2Test.php`, `tests/browser/pwa_hp.py`.

## 2026-12-18 — Redesain desktop (`docs/16`, bagian 1–9)

**Di mana:** halaman depan publik (`/`), dialog masuk (`/login`), navigasi semua peran, beranda anggota/koordinator/pengawas (`/beranda`), dan modul AI (`modul_ai`).

- **Arah visual:** palet navy `#13213F`, emas `#F2B33D`, latar `#F4F6FA`, garis `#E3E7EE`, huruf Plus Jakarta Sans, dan pola `Tapis` dengan `useId` agar aman dipakai berulang.
- **Halaman depan publik (`/`):** bilah atas publik, hero dengan ilustrasi perjalanan permohonan beranimasi (`JourneyIllustration`, menghormati `prefers-reduced-motion`), pita emas, daftar layanan aktif per kategori dari katalog (termasuk kolom opsional `services.estimate_label`), Cara kerja 4 langkah bertapis, dan footer dari Identitas portal. Pengguna yang sudah masuk diarahkan ke `/beranda`.
- **Login sebagai dialog (`LoginDialog`):** terbuka dari tombol **Masuk** maupun **Ajukan** pada layanan tertentu (mengarahkan ke formulir layanan lewat `intended` setelah masuk; peran internal tetap diarahkan ke `/beranda`). `/login` membuka halaman depan dengan dialog langsung terbuka.
- **Navigasi per peran:** bilah atas navy bertapis (`TopNav`, tanpa kotak cari) untuk anggota tim, koordinator, dan pengawas/pimpinan; menu samping yang bisa disempitkan (`248px` ↔ `72px`, tersimpan di `localStorage` kunci `menuSempit`) untuk admin website dan superadmin.
- **Beranda per peran:**
  - Anggota tim (`MemberDashboard` + `MemberHome`): kartu sorotan tapis "Tugas berikutnya", antrean berlabel + kotak cari klien, Menunggu pihak lain & Akan datang, Minggu ini, Kontribusi bulan ini, dan slot `dashboard.member.aside`.
  - Koordinator (`CoordinatorDashboard` + `CoordinatorBoard`): Papan Tim 4 kolom (Siap dikerjakan, Sedang dikerjakan, Menunggu OPD, Perlu keputusan Anda), kotak cari klien, Beban anggota (oranye bila ≥4 langkah), Waktu penyelesaian 30 hari tanpa waktu OPD, dan slot `dashboard.coordinator.aside`.
  - Pengawas (`SupervisorDashboard` + `SupervisorHome`): Ringkasan layanan SPBE dengan pemilih lingkup, 4 kartu KPI, Perlu perhatian Anda + tombol Tegur tim, grafik Permohonan masuk 8 minggu & Beban per tim, Pertanyaan/teguran, Layanan terbanyak 30 hari, Hasil akhir terbaru, dan slot `dashboard.supervisor.*` (hanya tampil bila ada modul terdaftar). Semua angka dihitung server dalam lingkup `docs/13`.
- **Asisten AI & Panduan AI (`modules/Ai`):** tombol mengambang "Tanya asisten" (`AssistantWidget`, slot `floating.assistant`, tampil hanya saat sakelar `modul_ai` aktif) dan pembaruan `AiGuide` ke istilah model baru (tugas tim, kebutuhan, hasil kerja, kotak OPD).

**Berkas:** `resources/js/pages/Public/Home.tsx`, `resources/js/components/public/{JourneyIllustration,LoginDialog}.tsx`, `resources/js/layouts/TopNav.tsx`, `app/Support/{MemberDashboard,CoordinatorDashboard,SupervisorDashboard}.php`, `resources/js/components/dashboard/{MemberHome,CoordinatorBoard,SupervisorHome}.tsx`, `modules/Ai/resources/js/slots/AssistantWidget.tsx`, `tests/Feature/DesktopRedesignTest.php`.

## 2026-12-18 — Lingkup pengawasan dan peran ganda (`docs/13`)

**Di mana:** halaman Tim (`/tim`), Akun pengguna (`/admin/pengguna`), Beranda internal (`/beranda`), Daftar permohonan (`/permohonan`), dan Detail permohonan (`/permohonan/{id}`).

- **Bidang pada tim:** kolom `teams.bidang` (diisi di halaman Tim untuk tim utama; sub-tim otomatis mewarisi bidang induknya) serta filter per bidang di `/tim`.
- **Lingkup pengawasan (`supervision_scopes`):** kemampuan tambahan untuk akun Pegawai (Tidak ada / Semua tim / per bidang dan/atau per tim beserta sub-timnya), diatur di formulir Akun pengguna oleh admin website atau superadmin dan tercatat di jejak audit.
- **Aturan hak gabungan:** melihat permohonan memakai gabungan keanggotaan dan lingkup pengawasan; menegur/bertanya (`Access::canInquire`) hanya ke tim dalam lingkup pengawasan atau koordinasi; hak koordinator (tunjuk orang, lewati bagian/langkah opsional) tetap hanya di tim yang ia koordinasikan; pengawasan tidak memberi hak mengerjakan tahap atau mengelola portal.
- **Akun contoh baru:** `kabid.tik@spbe.test` (koordinator KIUF + lingkup bidang TIK) dan `kabid.spbe@spbe.test` (koordinator PSE + lingkup semua tim).
- **Tampilan minimum:** bagian Pengawasan di beranda internal (label lingkup, permohonan lama tidak bergerak + tombol Tegur, pertanyaan/teguran belum dijawab, beban per tim dengan penanda "Tim Anda" di urutan teratas, serta filter Pekerjaan saya / Pengawasan bagi peran ganda), tab daftar permohonan (*Pekerjaan saya* / *Tim saya* / *Lingkup pengawasan*), dan pita "Anda melihat sebagai pengawas" di detail permohonan.

**Berkas:** `app/Models/SupervisionScope.php`, `app/Support/SupervisionDashboard.php`, `app/Support/Access.php`, `components/admin/SupervisionScopeFields.tsx`, `components/dashboard/SupervisionSection.tsx`, `tests/Feature/SupervisionScopeTest.php`.

## 2026-12-16 — U4: penyusun layanan lima langkah (gambar alur)

**Di mana:** `/penyusun` (Layanan baru) dan `/penyusun/{layanan}/versi/{versi}` untuk layanan baru.

- Lima langkah: nama layanan → tim terlibat → susun alur → atur isi kotak → periksa dan terbitkan.
- Kotak "OPD mengajukan" dan "OPD menerima hasil" selalu ada; Kotak OPD di tengah menjadi batas tahap (fase tidak ditampilkan). Yang digambar = yang terjadi: satu-satunya garis otomatis adalah ke "OPD menerima hasil".
- Tim Verifikasi hanya bekerja bila kotaknya dipasang: tepat sesudah kotak OPD = periksa berkas, sesudah kotak tim = susun hasil akhir.
- Data mengikuti garis. Kebutuhan tugas tim diambil dari hasil kerja tim sebelumnya, atau ditanyakan ke OPD ("saat pengajuan" atau "saat tim mulai"). Yang belum ditanyakan menahan terbit.
- Isian rahasia: tim pembaca dipilih di Lanjutan isian, berlaku walau sakelar `penerima_isian` nonaktif.
- Layanan yang sudah ada (tanpa gambar) tetap dibuka di penyusun lama. Templat pola A–D tidak lagi ditawarkan saat membuat layanan.

**Batasan:** penyusun baru tidak membuat tahap masa jeda (`gap_stages`); Tim Verifikasi tidak bisa ditaruh di antara dua tim; Uji jalan belum menampilkan formulir "saat tim mulai".

**Berkas:** `app/Workflow/Flow/`, `app/Workflow/StartCards.php`, `pages/Services/FlowBuilder.tsx`, `components/builder/alur/`.

## 2026-12-16 — U3: editor tugas tim, bagian sub-tim, penunjukan, simpan draf

**Di mana:** `/paket/{id}` (editor tugas tim) dan halaman permohonan (tahap tim).

- Editor dibagi dua tab: **Tugas tim** dan **Anggota**. Kiri *Data dan informasi yang dibutuhkan* (sumber per layanan hanya dibaca), tengah kotak tugas, kanan *Hasil kerja tim* (untuk OPD / untuk tim lain, penanda "belum dipakai tugas lain").
- **Dibagi ke sub-tim** (opsional): bagian, sub-tim pemegang, hasil kerja per bagian. Satu hasil = satu bagian. Tugas selesai otomatis bila semua bagian selesai atau dilewati. Koordinator bisa melewati bagian per permohonan dengan alasan.
- **Penunjukan** satu orang atau lebih adalah penanda, bukan kunci: anggota lain tetap boleh menyelesaikan (dengan peringatan ringan); riwayat mencatat "diselesaikan oleh X (ditunjuk: Y)"; yang ditunjuk diberi tahu.
- **Simpan draf** pada formulir hasil kerja (teks dan tautan; berkas tidak ikut draf).
- Layanan contoh baru **UKT "Uji kesesuaian terpadu"** dan akun contoh koordinator/sub-tim KIUF.
- Ditunda (di luar kesepakatan pembekuan fitur): opsi Lanjutan "Koordinator menutup tugas" dan "Perlu persetujuan koordinator sebelum selesai".

## 2026-12-14 — Kartu "Pilih layanan" di beranda OPD

**Di mana:** beranda OPD (`/beranda`), tepat di bawah header biru.

- Kartu biru besar menyapa dengan nama instansi dan mengajak memilih layanan.
- Layanan dikelompokkan menurut kategorinya dari data layanan (`category`). Kategori baru muncul otomatis, tanpa kode tambahan. Layanan tanpa kategori masuk "Lainnya".
- Setiap nama layanan membuka formulir pengajuannya.
- Daftar "Ajukan layanan" di sidebar kanan tidak diubah.

**Berkas:** `components/dashboard/ServicePicker.tsx` (baru), `pages/Dashboard/Opd.tsx`. Tangkapan layar: `docs/screenshots/beranda-opd-pilih-layanan.jpg`.

## 2026-12-14 — Empat jenis isian kartu baru dan penamaan ulang pilihan

**Di mana:** editor paket (Kartu ke OPD), formulir pengajuan dan respons OPD, halaman permohonan, ekspor ZIP.

### Jenis baru

- **Tanggal** (`date`): input tanggal. Tampil di permohonan sebagai mis. *10 Des 2026*.
- **Angka** (`number`): pengaturan opsional minimum, maksimum, dan satuan. Satuan tampil di samping kolom dan di tampilan jawaban (mis. *5 sistem*).
- **Pilih beberapa** (`multi`): opsi ditulis dipisah koma seperti Pilih satu. Nilai disimpan sebagai daftar. Wajib berarti minimal satu dipilih.
- **Tautan (URL)** (`url`): hanya http:// atau https://, maks. 2.000 karakter. Tampil sebagai tautan.
- Semua jenis boleh punya **bantuan** (teks kecil di bawah kolom untuk OPD).

### Perubahan lain

- Jenis **Pilihan** (`choice`) sekarang bernama **Pilih satu**. Kuncinya tetap `choice`, sehingga data lama berjalan seperti biasa.
- Pilihan "Boleh lebih dari satu" dari perubahan sebelumnya digantikan jenis **Pilih beberapa**. Kartu yang dibuat dengan opsi itu sebelum perubahan ini perlu diubah jenisnya di editor.
- Validasi jawaban satu tempat: `App\Workflow\CardValueRules` dipakai pengajuan OPD (`SubmitServiceRequest`) dan respons kartu di tengah proses (`CardService::storeResponses`). Aturan lama hanya mengecek wajib-isi; sekarang setiap jenis diperiksa.
- Validasi simpan paket menolak jenis tak dikenal, pilihan tanpa opsi, dan maksimum yang lebih kecil dari minimum.
- Ekspor ZIP menampilkan tanggal dengan format Indonesia, angka dengan satuan, dan tautan.
- Data contoh: kartu "Laporan insiden" (pengajuan INS) berisi tanggal, pilih beberapa, angka, dan tautan. Kartu "Data PSE" berisi rencana tanggal go-live dan perkiraan jumlah pengguna.
- Basis data demo yang sudah ada tidak berubah. Untuk melihat contoh baru: `php artisan migrate:fresh --seed` (menghapus data lokal).

### Tes

- `tests/Feature/Workflow/CardValueRulesTest.php`: aturan per jenis.
- `tests/Feature/Workflow/CardResponseTypesTest.php`: jalur respons (nilai sah dinormalisasi, nilai di luar aturan ditolak).
- `tests/Feature/Workflow/SubmitCardValueTest.php`: jalur pengajuan lewat HTTP.
- `tests/Feature/PackageComponentTest.php`: validasi simpan paket.
- `tests/browser/tipe_kartu.py`: skenario peramban (lihat catatan di berkas itu).

## 2026-12-14 — Ceklis ganda pada kartu dan progress bar permohonan baru

### 1. Pilihan "boleh lebih dari satu"

**Di mana:** Editor paket → tab "Kartu ke OPD" → tambah komponen "Pilihan", lalu centang "Boleh lebih dari satu". Tampil di permohonan sebagai kotak centang.

Catatan: sebelumnya ada dua tombol terpisah ("Pilihan (satu)" dan "Pilihan (ceklis ganda)"). Keduanya digabung menjadi satu jenis "Pilihan" dengan opsi tersebut.

- OPD bisa memilih lebih dari satu pilihan sekaligus, misalnya "Domain" dan "Data".
- Pilihan diisi seperti pilihan satu: teks dipisah koma di kolom pilihan.
- Nilai disimpan sebagai daftar dalam urutan definisi. Di tampilan yang sudah dikirim, pilihan tampil sebagai label kecil.
- Pada isian wajib, OPD harus memilih minimal satu.
- Server menolak pilihan yang tidak ada di definisi, dan menolak jenis komponen yang tidak dikenal saat paket disimpan.
- Pilihan tanpa opsi "boleh lebih dari satu" tampil dan bekerja seperti sebelumnya.

**Berkas:** `app/Workflow/CardService.php` (`checklistValue`, dipakai bila `choice` dengan `multiple`), `app/Http/Controllers/PackageController.php` (validasi jenis dan `multiple`), `resources/js/components/ui/check-group.tsx` (baru), `resources/js/components/CardFields.tsx`, `components/package/CardEditor.tsx`, `components/package/ComponentRow.tsx`, `components/package/preview.ts`, `lib/utils.ts`, `types.ts`.

**Tes:** `tests/Feature/Workflow/ChecklistCardTest.php` (4 tes: tersimpan, wajib, pilihan asing ditolak, boleh kosong), `tests/Feature/PackageChecklistTest.php` (2 tes: opsi "boleh lebih dari satu" tersimpan, jenis tidak dikenal ditolak).

### 2. Progress bar permohonan (pengganti rel fase)

**Di mana:** halaman detail permohonan (`/permohonan/{id}`), di bagian atas.

- Setiap tahap adalah satu titik. Posisinya mengikuti urutan alur: kolom per tingkat, dan fase berurutan dari kiri ke kanan.
- Tahap paralel (tingkat yang sama) tampil bertumpuk, dengan penanda "paralel × n".
- Titik berwarna sesuai status, dan titik yang sedang dikerjakan disorot.
- Klik titik untuk melihat detail di bawahnya: deskripsi, tim, paket, waktu mulai dan selesai, catatan, serta tahap yang menunggu dan tahap yang dilanjutkan.
- Saat dibuka, detail yang tampil adalah tahap yang sedang berjalan, atau yang terakhir selesai bila permohonan sudah ditutup.
- Garis hijau berarti sumbernya sudah selesai, garis putus-putus berarti jalur otomatis.

**Berkas:** `lib/track.ts` (model kolom, baris, dan garis dari definisi alur, tanpa penyimpanan), `components/request/track/ProgressTrack.tsx`, `TrackNodeDot.tsx`, `TrackEdges.tsx`, `TrackDetail.tsx`, `geometry.ts`. `components/request/PhaseRail.tsx` dihapus.

**Batasan:** tampilan belum dicek lewat tes otomatis. Diperiksa dengan `npm run types`, `npm run build`, dan pemeriksaan manual di peramban (permohonan selesai, dalam proses, dan tahap paralel).

### 3. Keterangan item pilihan OPD

**Di mana:** Editor paket → tab "Item pilihan OPD".

- Ditambahkan keterangan bahwa item hanya muncul saat OPD mengajukan permohonan, dan tidak tampil lagi di tahap berikutnya.

### 4. Tes

`php -d memory_limit=512M vendor/bin/phpunit`: 81 tes, semua lolos. Batas memori 128 MB dari PHP CLI membuat `BrandingTest` gagal membuat gambar uji, jadi perlu dinaikkan saat menjalankan tes.

## 2026-12-14 — Pratinjau kartu lengkap di editor paket

**Di mana:** Paket layanan tim → tab "Kartu ke OPD" → kolom pratinjau di sebelah kanan editor kartu.

**Apa yang berubah**

- Pratinjau sekarang memakai komponen yang sama dengan halaman permohonan (`CardBlock`), sehingga tampilannya sama dengan yang dilihat OPD dan tim lain.
- Ada dua pilihan di atas pratinjau:
  - **Lihat sebagai:** `OPD` atau `Tim lain`.
  - **Kondisi:** `Belum diisi` atau `Sudah dikirim`. Kondisi "Sudah dikirim" menampilkan isian contoh per jenis komponen.
- Di bawah pilihan ada baris "Muncul: …" (saat pengajuan, saat tahap mulai, manual, atau saat tahap selesai). Untuk kartu "Saat pengajuan" diberi keterangan bahwa OPD mengisinya di formulir pengajuan.
- Pratinjau tidak bisa diklik atau diisi (`inert`), dan tidak mengirim apa pun.
- Status pratinjau di-reset setiap kali kartu lain dipilih.

**Yang tampil di setiap kondisi**

| Kartu | Lihat sebagai | Belum diisi | Sudah dikirim |
| --- | --- | --- | --- |
| Permintaan | OPD | Judul, penjelasan, isian kosong dengan tanda `*` untuk wajib, tombol kirim | Isian contoh dalam tampilan baca saja, dengan tanggal kirim |
| Permintaan | Tim lain | Judul, nama tim dan tahap, badge "Perlu diisi", tiap komponen bertulisan "Tidak diisi" | Badge "Sudah dikirim", isian contoh dalam tampilan baca saja |
| Informasi | OPD dan tim lain | Judul, penjelasan, badge "Informasi", tanpa pesan | Juga menampilkan pesan contoh dan badge "Berhasil" |

**Batasan**

- Nama tahap ditulis "Nama tahap" karena editor paket tidak tahu tahap mana yang akan memakai paket itu.
- Isian contoh dan pesan contoh hanya untuk pratinjau. Data permohonan sungguhan tidak diubah.
- Tidak ada tes otomatis untuk sisi tampilan (proyek belum punya runner tes frontend). Verifikasi dilakukan dengan `npm run types` dan `npm run build`, keduanya hijau. Tampilan di peramban belum dicek manual.

**Berkas yang berubah**

- `resources/js/components/package/preview.ts` (baru): mengubah definisi kartu menjadi data `CardBlock`, termasuk isian contoh.
- `resources/js/components/package/CardPreview.tsx`: dirombak menjadi pilihan tampilan dan kondisi di atas `CardBlock`.
- `resources/js/components/package/CardsTab.tsx`: prop `color` diganti `team` (nama dan warna tim), dan pratinjau di-`key` menurut kartu yang dipilih.
- `resources/js/pages/Packages/Edit.tsx`: mengirim `team={pkg.team}` ke `CardsTab`.
- `AGENTS.md`: peta berkas diperbarui dengan `preview.ts`.


## 15 Des — Penyederhanaan (S2)

Menindaklanjuti evaluasi arsitektur: pembekuan fitur, editor diagram sebagai pusat, pemeriksaan hanya di server, enam fitur dibekukan di balik sakelar nonaktif, tindakan tahap dikelompokkan menjadi tombol utama + 3 menu, pengaturan lanjutan dilipat, label versi Draf/Aktif, "Perbarui dokumen". PHPUnit 156 OK; semua uji peramban LULUS.

## 16–17 Des — U1–U4, pelonggaran aturan alur, modul, PWA (prototype 5–8)

Ringkasan; rincian di docs/07 (keputusan UI/UX), docs/08 (modul), docs/09 (pelonggaran aturan), docs/10 (perbaikan build & tes).

- **U1–U2:** beranda tim dan OPD disusun menurut prioritas tindakan; detail permohonan dengan langkah yang bisa diklik, tab lama diganti bagian terlipat.
- **U3:** editor tugas tim (kebutuhan, hasil kerja tim, bagian sub-tim, penunjukan banyak orang, simpan draf).
- **U4:** penyusun layanan lima langkah; gambar alur diterjemahkan ke definisi mesin (`App\Workflow\Flow\*`).
- **docs/09:** langkah opsional dilewati koordinator; kebutuhan tak cocok jadi peringatan + formulir susulan; validasi bertingkat; admin website mengelola tugas tim atas nama tim; Tim Verifikasi di tengah = tim biasa; kotak OPD cabang (`type: opd`); satu model Kebutuhan + Hasil kerja dengan `portal:migrasi-tugas-tim` (editor paket lama di balik sakelar `editor_paket_lama`).
- **Modul (docs/08 M0–M1):** `app/Modules` (registry, menu, slot), modul `modules/Ai` (panduan AI dipindah dari inti).
- **Di luar rencana docs/07–09 (dicatat sebagai keputusan):** PWA aman sesi (service worker hanya aset statis) dan indeks performa basis data.
- **17 Des (perapian):** seluruh pekerjaan di-commit; `jalankan.bat`, README, dan docs/01 menjalankan `portal:migrasi-tugas-tim` sesudah seed; instruksi uji peramban agent dipindah ke `docs/12-instruksi-uji-peramban-agent.md`, laporan uji lama ke `docs/uji/`.
- **Catatan terbuka:** seeder sengaja belum memanggil migrasi tugas tim karena sebagian uji mengandalkan data model lama; panduan AI (modul Ai) masih memakai istilah model lama dan perlu diperbarui sebelum sakelarnya dinyalakan.

## 18 Des — Perbaikan UI/UX Beranda, Daftar Permohonan, & Keandalan PWA (docs/17)

- **Beranda Pengawas:** 4 kartu KPI dapat diklik ke daftar terfilter, pita darurat aktif, pembanding 30 hari & menunggu OPD >14 hari, grafik Masuk vs Selesai, segmen merah tertahan di Beban per tim + klik filter tim, penanda Belum diambil & Sudah ditegur, `InquiryDialog` otomatis mode teguran ke tim terkait, tombol cetak ringkasan, dan perbaikan `StageStats::isStalled()` untuk cabang paralel.
- **Diagram Mobile (`MobileTrack`):** ketuk langkah membuka `BottomSheet` rincian + tombol Sebelumnya/Berikutnya tanpa menggulir halaman ke bawah.
- **Beranda Anggota Tim:** penghapusan duplikasi antara *Tugas berikutnya*, *Antrean lainnya*, dan kartu *Minggu ini*; ringkasan kontribusi 1 baris; kartu kosong dipadatkan.
- **Daftar Permohonan:** Desktop Split-View + *view switcher* Daftar ber-header, Mobile Compact Inbox + BottomSheet pratinjau, kartu lega OPD, filter `tertahan`/`team`/`lingkup`/OPD/`sort`.
- **Keandalan PWA:** `sw.js` v3 menjaga `/offline.html` saat logout + fallback HTML, `vite:preloadError` auto-reload, `start_url` `'/?sumber=pwa'`, shortcut aman semua peran, banner melayang mobile dipindah ke `bottom-[72px]`, dan menu tambahan tersedia di BottomSheet Akun. Rincian lengkap di `docs/17-perbaikan-uiux-beranda-dan-daftar.md`.
