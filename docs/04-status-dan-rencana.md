# Status prototype 3 dan rencana berikutnya

## Sudah ada

- Akun per orang, lima jenis: OPD, pegawai dinas, pimpinan, admin website, superadmin (intervensi tahap dengan akunnya sendiri dan tercatat "oleh superadmin X untuk tim Y"; tidak bisa sebagai OPD; maks. 2; superadmin terakhir terlindungi). Pegawai dinas bekerja lewat keanggotaan tim: anggota (mengerjakan tahap dan paket unitnya, setara; anggota Tim Verifikasi = verifikator) atau koordinator (memantau tim + sub-tim, kemajuan tim dihitung otomatis). Satu orang bisa beberapa keanggotaan.
- **Tahap A prototipe 3**: keanggotaan banyak tim; beranda gabungan + pantauan koordinator; paket diubah anggota unit pemilik (koordinator bisa menunjuk pengelola paket; admin website hanya melihat); penanggung jawab tahap (yang menekan Mulai kerjakan, bisa dialihkan); dasar SK per tim; peringatan tim tanpa anggota aktif (notifikasi jatuh ke koordinator); pengalih akun demo; penyusun hanya menawarkan tim yang punya paket.
- **Tahap B prototipe 3**:
  - *B1 kartu layanan*: kartu milik versi layanan disusun admin website (tampilan Kartu layanan di penyusun), formulir mulai dari surat
    permohonan, isian baku menutup kartu paket yang sama (OPD tidak mengisi dua kali), isian diteruskan ke tim penerima (Masukan dari OPD),
    isian rahasia, item kebutuhan per fase (pengajuan atau kartu pembuka), sumber katalog item, komponen judul/teks info, isian otomatis,
    batas jenis/ukuran berkas per isian.
  - *B2 mesin*: keluaran dan masukan paket, lampiran teknis hasil resmi, penerbitan ulang, paket berversi (salinan paket saat terbit),
    penutupan oleh tim, waktu menunggu OPD terpisah dari waktu tim, tahap opsional mengikuti isian, pengingat dan batas waktu titik tunggu,
    tutup "tidak dilanjutkan".
  - *B3 penyusun*: titik resmi dan titik tunggu di kolom langkah, verifikasi hanya bila ada isian diperiksa, Uji jalan, tab permohonan
    di layar sempit, tabel isian berulang, isian bersyarat, salin kartu dari paket lain, peringatan kombinasi kartu, perbaikan diagram.
- **Perbaikan segera (uji 14 Des)**: lihat tab "Temuan uji" di Sheet inventaris fitur.
- Mesin alur: fase dengan jeda, tahap berurutan/paralel/saat pengajuan, opsional dengan klasifikasi, masa jeda, verifikasi otomatis untuk darurat, pengembalian ke OPD dengan pemberitahuan ke tim paralel, tinjau ulang antartim (tidak valid / diperbaiki / perlu OPD), pembatalan, penolakan, konsolidasi dan hasil resmi per fase.
- Kartu: permintaan/informasi, empat waktu tampil, komponen catatan/isian/unggah/ya-tidak, pesan teknis langsung ke OPD, template dokumen berversi.
- Jenis isian kartu (sembilan jenis): *Pilih satu* (radio), *Pilih beberapa* (ceklis, simpan sebagai daftar), *Tanggal*, *Angka* (dengan minimum, maksimum, dan satuan), *Tautan (URL)* (hanya http/https, maks. 2.000 karakter), *Isian singkat*, *Catatan*, *Unggah file*, *Ya/tidak*. Setiap jenis boleh punya **bantuan** (teks kecil untuk OPD). Aturan nilai satu tempat (`App\Workflow\CardValueRules`) dipakai pengajuan dan respons kartu, sehingga keduanya memeriksa dengan aturan yang sama. Ekspor ZIP menampilkan tanggal dengan format Indonesia, angka dengan satuan, dan tautan.
- Item pilihan OPD termasuk dari katalog Inventaris SPBE, keputusan per item.
- Penyusun layanan: mode kolom (seret), editor diagram (React Flow, tarik garis, Rapikan dengan ELK), panel pengaturan, pemeriksaan langsung, draf/terbit/arsip, pratinjau, ekspor/impor JSON, templat pola A–D.
- Paket layanan tim: editor kartu dengan pratinjau (OPD dan tim lain, belum diisi atau sudah dikirim), editor item, unggah template.
- Peta progres diagram di setiap permohonan, dashboard per peran, notifikasi web, pertanyaan/teguran pimpinan, jejak audit, sakelar fitur + bank ide.
- Aksi otomatis status Inventaris SPBE (Pengembangan, Aktif) lewat sakelar.
- Identitas portal: superadmin mengganti nama, subjudul, nama instansi, dan logo (PNG/JPG/WEBP, tanpa SVG) dari menu Identitas portal; berlaku di sidebar, halaman masuk, judul tab, favicon, dan kaki halaman OPD.
- **Tahap C prototipe 3** (fitur inti, tanpa sakelar):
  - *Pemberitahuan kegiatan ke OPD*: tim, Tim Verifikasi, koordinator, admin website, atau superadmin mengabari satu/semua OPD (pemeriksaan, pemeliharaan, tindak lanjut, informasi), dengan jadwal dan permintaan konfirmasi. OPD melihatnya di beranda dan menandai "sudah kami terima"; pengirim melihat OPD mana yang belum. Bisa dibatalkan dengan alasan. OPD tidak melihat OPD lain yang ikut dikabari.
  - *Ekspor dokumen permohonan*: tombol **Unduh paket dokumen** di halaman permohonan menghasilkan ZIP berisi `ringkasan.html` (bisa dicetak ke PDF), `lampiran/`, dan `hasil/`. Isi sama dengan yang boleh dilihat pengunduh: salinan OPD tanpa catatan internal; setiap unduhan tercatat di audit.
  - *Unduh panduan AI dari penyusun*: panduan dibangkitkan dari tim, paket, dan kartu yang berlaku (bisa juga menyertakan draf yang sedang disusun). Hanya struktur, tanpa data permohonan atau nama orang. Menggantikan daftar statis di `docs/03`.
  - *Agen penguji*: skenario persona di `tests/agent/skenario/` dan skill Claude Code `/uji-persona` (`.claude/skills/uji-persona/`). Tidak menambah kode aplikasi.

## Struktur kode (setelah refaktor platform)

- **Backend:** `WorkflowEngine` hanya pintu masuk (±120 baris) yang meneruskan ke 16 kelas aksi di `app/Workflow/Actions`
  (`VerifyStage`, `CompleteStage`, `Consolidate`, …). Penjadwalan tahap, fase, kartu, dan status dipegang modul terpisah
  (`StageScheduler`, `PhaseManager`, `CardService`, `RequestStatusResolver`); penjaga status di `StageGuard`.
- **Efek samping lewat event:** aksi memicu 12 event di `app/Events/Workflow`; notifikasi di `SendWorkflowNotifications`,
  otomasi fase di `RunPhaseAutomations` (daftar otomasi di `config/workflow.php`).
- **Konfigurasi, bukan kode:** prefiks tiket, ambang "lama tidak bergerak", nama tahap sistem, judul kartu sistem,
  dan pilihan status inventaris ada di `config/workflow.php` dan dikirim ke frontend sebagai prop.
- **Frontend:** halaman hanya menata letak dan memegang state; bagian halaman di `components/request`, `components/package`,
  `components/apply`, `components/builder`; komponen menengah (`FormDialog`, `ChoiceGroup`, `DataTable`, `Pagination`,
  `SearchInput`, `ListCard`, `KeyValueList`) di `components/ui`. Tidak ada berkas TypeScript/PHP di atas 200 baris.
- Peta berkas lengkap: `AGENTS.md`.

## Uji otomatis

- **PHP (150 tes):** alur bahagia (`WorkflowFlowTest`), penolakan status/izin di mesin (`WorkflowGuardTest`) dan lewat HTTP
  (`HttpRejectionTest`, `HttpAccessTest`), efek samping notifikasi dan otomasi (`WorkflowSideEffectTest`), identitas portal
  (`BrandingTest`), pemberitahuan ke OPD (`AnnouncementTest`), ekspor paket (`RequestExportTest`), panduan AI (`AiGuideTest`), jenis isian kartu
  (`CardValueRulesTest`, `CardResponseTypesTest`, `SubmitCardValueTest`, `PackageComponentTest`), perbaikan segera (`PerbaikanSegeraTest`),
  keanggotaan tim Tahap A (`MembershipTest`), Tahap B (`KartuLayananTest`, `TahapB2Test`, `TahapB3Test`). `php -d memory_limit=512M vendor/bin/phpunit`.
- **Uji peramban (Playwright, Python):** `tests/browser/happy_flow.py` (alur utuh lintas peran) dan `tests/browser/ui_parts.py`
  (dialog, editor paket, tabel, panel fase, pembatalan; hasil diperiksa di basis data), `tests/browser/branding.py` (identitas portal), `tests/browser/tahap_c.py` (pemberitahuan, unduh paket, panduan AI),
  `tests/browser/tipe_kartu.py` (jenis isian kartu), `tests/browser/tahap_a.py` (keanggotaan, pantauan koordinator, pengelola paket, ganti akun demo), `tests/browser/tahap_b.py`
  (formulir surat dulu, masukan dari OPD, rahasia, kartu layanan di penyusun, keluaran wajib) dan `tests/browser/tahap_b3.py` (uji jalan, tabel isian,
  isian bersyarat, tab di layar sempit). Cara menjalankan:
  `php artisan migrate:fresh --seed && php artisan serve --port=8123`, lalu `cd tests/browser && python3 happy_flow.py`
  (pakai `CHROME=/jalur/chrome` bila tidak memakai Chromium bawaan Playwright). Tangkapan layar ke `storage/app/browser-shots`.
- Tes penolakan menemukan dan menutup tiga celah lama: memutuskan item sebelum tahap dimulai, mengembalikan ke tahap
  sebelumnya dari tahap yang belum dimulai, dan notifikasi ganda ke Tim Verifikasi saat pembatalan.
- Perilaku yang kini lebih ketat: "Berkas lengkap" hanya dari tahap siap/dikerjakan; munculkan kartu dan pesan ke OPD
  hanya setelah tahap dimulai; "Lanjutkan pekerjaan" hanya bila ada pemberitahuan berkas dikembalikan.
  Kartu informasi saat tahap selesai kini juga mengirim notifikasi ke OPD.

## Berbeda dari dokumen spesifikasi (sengaja disederhanakan untuk prototype)

| Spesifikasi | Prototype | Langkah ke produksi |
| --- | --- | --- |
| spatie/laravel-permission | Enum `Role` + `Access` | Pasang bila delegasi hak superadmin mulai dibuat |
| spatie/laravel-activitylog | Tabel `activities` sendiri (riwayat + audit) | Bisa tetap; tambah nilai sebelum/sesudah untuk perubahan master data |
| Laravel Fortify + 2FA superadmin | Login sesi biasa | Pasang Fortify, wajibkan 2FA untuk superadmin |
| Pest | PHPUnit | Opsional |
| shadcn/ui | Komponen sendiri gaya shadcn + Radix | Bisa diganti bertahap |
| PostgreSQL | SQLite | Ubah `.env`; tidak ada SQL khusus SQLite |

## Belum ada (berikutnya)

0. **Asisten AI**: rancangan yang sudah disepakati ada di `docs/05-rancangan-asisten-ai.md`. Sebelum implementasi, minta saran Claude Code berdasarkan dokumen itu.
0. **Mode sederhana di penyusun**: masukan/keluaran paket sudah ada (Tahap B), jadi sistem bisa menyusun urutan tahap sendiri.
   Ruang kerja bersama kartu layanan (tim diundang ikut menyunting) belum dibuat; sekarang admin website menyusun, tim penerima membaca.
1. Simulasi permohonan uji coba dari penyusun (saat ini: pratinjau peta + halaman OPD).
2. Delegasi hak superadmin ke admin website (FR-104).
3. SLA per tahap (menunggu regulasi; struktur sakelar sudah ada).
4. Persetujuan Kepala OPD, satu OPD satu akun (sakelar sudah ada, logika belum).
5. TTE, notifikasi WhatsApp/email, API mobile (sakelar sudah ada).
6. Laporan kinerja (waktu proses per tahap/tim) dan ekspor.
7. Ubah judul paket/tim dari penyusun; urutan fase dengan seret.
8. Validasi isi kartu "pilihan" di sisi server terhadap daftar opsi.

## Catatan temuan dari menyusun data contoh

- Draf alur pengembangan aplikasi belum memuat Tim Infrastruktur untuk deployment; di contoh ditambahkan sebagai tahap opsional di fase Go-live.
- "Verifikasi hasil" sebelum registrasi PSE dipetakan menjadi konsolidasi fase 2 + fase 3 otomatis.


## Pembekuan fitur (sejak 15 Des)

Tidak ada fitur baru sampai 3–5 layanan nyata (disarankan: Subdomain, PSE, satu layanan aplikasi, satu layanan sederhana satu fase) dijalankan dan diuji pengguna. Fitur beku dinyalakan lagi lewat Pengaturan → Sakelar fitur hanya bila layanan nyata membutuhkannya.


## Urutan kerja berikutnya (18 Des)

1. docs/13 — lingkup pengawasan dan peran ganda.
2. docs/16 — redesain desktop (halaman depan publik, login sebagai dialog, bilah atas per peran, beranda anggota/koordinator/pengawas, menu admin bisa disempitkan, asisten AI di pojok).
3. docs/14 P1 + P2 — PWA dasar (ajakan pasang, izin notifikasi, iOS) dan tata letak HP per peran.
4. docs/14 P3 — push, email cadangan, sesi perangkat (menunggu akses SMTP dinas dan konfirmasi sesi 30 hari).
5. Menunggu: docs/08 M2–M3, docs/15 (opsional).
