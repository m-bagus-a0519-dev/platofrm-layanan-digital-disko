# Rencana PWA (18 Des 2026)

Status: **sesi P1 dan P2 diterapkan (18 Des 2026); sesi P3 (push, email cadangan, sesi perangkat) belum diterapkan.** Mockup: kanvas desain, halaman *Mobile (PWA)* (baris "PWA: pasang,
notifikasi, giliran tim, pengawas") dan *Redesain desktop*. Melanjutkan PWA dasar prototype 8 (manifest, `public/sw.js`,
`/offline.html`).

## 1. Fungsi utama per peran (di HP)

Prinsip: di layar kecil yang tampil hanya **yang sedang berjalan dan yang menuntut tindakan**. Notifikasi adalah pintu
masuk utama (ketuk → langsung ke langkah yang dimaksud). Penyusun layanan, editor tugas tim, dan menu admin tidak
tersedia di HP (pesan "Buka di komputer").

| Peran | Pertanyaan utama beranda | Isi beranda (urutan) | Tab bawah |
|---|---|---|---|
| Publik | Layanan apa yang ada? | Judul + perjalanan permohonan vertikal, cari, ubin kategori 2×2, tombol **Pasang aplikasi** di bilah atas | — |
| OPD | Apa yang perlu saya lakukan, sampai mana permohonan saya? | Perlu Anda isi → Sedang berjalan (batang langkah + kalimat posisi + perkiraan) → + Ajukan | Beranda, Ajukan, Permohonan, Notifikasi |
| Tim | Apa yang saya kerjakan sekarang, kapan giliran tim saya? | Giliran Anda sekarang → **Segera giliran Anda** (n langkah lagi, perkiraan) → Menunggu pihak lain (terlipat). Koordinator: + Perlu keputusan Anda | Beranda, Antrean, Notifikasi, Akun |
| Pengawas | Apakah berjalan sesuai ketentuan, mana yang perlu ditegur? | Pilihan lingkup → kartu ringkasan geser (Tertahan pertama) → Perlu perhatian (tombol **Tegur**) → Sedang berjalan → ruang modul | Ringkasan, Berjalan, Notifikasi, Akun |

Tegur/Tanya di HP = lembar bawah: jenis (Pertanyaan/Teguran), tim tujuan otomatis (pemegang langkah), kalimat siap pakai
yang bisa diubah, tombol kirim.

## 2. Ajakan pasang (intens)

- Lembar **"Pasang Layanan SPBE"** muncul **setiap kunjungan** di peramban HP dan sekali lagi setelah login, selama
  belum terpasang. "Nanti" = sembunyikan untuk **sesi itu saja** (`sessionStorage`).
- Tombol tetap **"Pasang aplikasi"**: bilah atas halaman depan publik (HP), kartu di beranda (selama belum terpasang),
  menu Akun.
- Perilaku satu tombol (`lib/install.ts`, fungsi `install()`):
  1. `deferredPrompt` (dari `beforeinstallprompt`) tersedia → `prompt()` = kotak instal bawaan Chrome/Edge.
  2. iOS (Safari, atau `CriOS`/`FxiOS`) → panduan 3 langkah bergambar (Bagikan → Tambahkan ke Layar Utama → Tambah),
     panah menunjuk letak ikon Bagikan (bawah di iPhone, atas di iPad).
  3. Browser dalam aplikasi (UA mengandung `FBAN|FBAV|Instagram|Line/|WhatsApp|Telegram|wv\)`) → "Buka di Chrome/Safari",
     tombol salin tautan, petunjuk menu.
  4. Selain itu (Samsung Internet, Firefox, Chrome yang menahan kotak setelah ditolak) → panduan manual
     (menu ⋮ → Tambahkan ke layar utama / Instal aplikasi).
- Terpasang terdeteksi: `matchMedia('(display-mode: standalone)')`, `navigator.standalone` (iOS), event `appinstalled`
  → semua ajakan berhenti permanen di perangkat itu (`localStorage`).
- Desktop: hanya tombol di menu Akun (tidak ada lembar ajakan).
- **Pita pasang tetap** di atas setiap halaman setelah login, di semua peramban HP yang belum memasang (Safari, Chrome,
  Samsung Internet, Firefox): "Pasang aplikasi untuk memantau permohonan Anda. Tanpa dipasang, Anda tidak mendapat
  pemberitahuan saat tim meminta data atau hasil akhir terbit." + tombol **Pasang sekarang** (perilaku sama dengan
  `install()`). iOS: "Di iPhone, notifikasi hanya bisa diterima bila Layanan SPBE dipasang ke layar utama." Hanya bisa
  disembunyikan untuk sesi itu. Tidak tampil di mode terpasang dan di desktop.

## 3. Izin notifikasi (dua tahap, intens)

- Kartu **"Aktifkan notifikasi"** di beranda **setiap kunjungan** sampai `Notification.permission === 'granted'` dan
  langganan push tersimpan.
- Kotak izin bawaan hanya dipanggil **setelah tombol kartu diketuk** (menghindari kotak senyap Chrome).
- **Bedakan status**:
  - `default` (kotak izin ditutup/diabaikan) → kartu ajakan **terus muncul** di semua titik pengecekan; tiap ketukan
    memanggil `Notification.requestPermission()` lagi. Bila kotak tidak muncul (Chrome menahan setelah ±3 kali diabaikan,
    status tetap `default`; deteksi: janji selesai < 300 ms tanpa perubahan status) → langsung tampilkan panduan
    mengaktifkan lewat ikon gembok.
  - `denied` (pengguna memilih Blokir) → **pita peringatan tetap di atas setiap halaman**: "Notifikasi diblokir. Anda
    tidak akan tahu saat tim meminta data atau hasil akhir terbit." + tombol **Cara mengaktifkan** (panduan per peramban:
    Chrome Android, Samsung Internet, Safari/iOS Pengaturan → Notifikasi → Layanan SPBE, Chrome desktop). Hanya bisa
    disembunyikan untuk sesi itu; tombol "Saya sudah mengizinkan" memeriksa ulang.
- iOS: kartu di Safari berbunyi "Pasang dulu ke layar utama untuk menerima notifikasi"; permintaan izin hanya di mode
  terpasang (iOS 16.4+).
- **Titik pengecekan** (selain beranda setiap kunjungan): layar sukses setelah **mengajukan permohonan**, setelah mengirim
  formulir susulan/serah terima, setelah tim menyelesaikan langkah/bagian, dan pita kecil di detail permohonan yang
  masih berjalan. Ajakan di layar sukses dibuat menonjol ("Permohonan terkirim. Aktifkan notifikasi agar Anda tahu saat
  tim meminta data atau hasil akhir terbit.").
- **Sinkron langganan setiap aplikasi dibuka**: bila izin `granted`, panggil `pushManager.getSubscription()`; bila tidak
  ada/berbeda dari yang tercatat → `subscribe()` ulang tanpa bertanya dan kirim ke server; bila izin dicabut → hapus
  langganan di server dan tampilkan kartu lagi.

## 4. Notifikasi push

- Paket `minishlink/web-push` (atau `laravel-notification-channels/webpush`), kunci VAPID di `.env`
  (`VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`).
- Tabel `push_subscriptions` (`user_id`, `endpoint` unik, `p256dh`, `auth`, `user_agent`, `last_used_at`);
  rute `POST/DELETE /akun/push`. Hapus langganan bila server push menjawab 404/410.
- Kanal push ditambahkan ke `Notifier` yang sudah ada (notifikasi dalam portal tetap). Antrekan pengiriman (queue).
- **Isi minimal**: jenis kejadian + nomor tiket/nama layanan; tanpa isian, nama orang, isi pesan. Klik →
  `/permohonan/{id}` (butuh login).
- Kejadian:
  - OPD: diminta data, berkas dikembalikan, giliran OPD (kotak OPD/serah terima), hasil akhir terbit.
  - Tim: langkah siap, ditunjuk, data dari OPD masuk, teguran/pertanyaan pimpinan, diminta tinjau ulang.
  - Pengawas: permohonan melewati batas tertahan (sekali per langkah), tim menjawab, ringkasan harian (opsional, mati bawaan).
- **iOS tanpa pemasangan tidak bisa menerima push sama sekali** (batasan Apple: Web Push hanya untuk aplikasi di layar
  utama, iOS 16.4+). Setelah terpasang, push tetap bekerja jangka panjang (tidak kedaluwarsa walau aplikasi lama tidak
  dibuka) sampai ikon dihapus, notifikasi dimatikan di Pengaturan, atau langganan dicabut sistem (dipulihkan oleh sinkron
  saat dibuka). Panduan pasang iPhone menyebut alasannya: "Di iPhone, notifikasi hanya bisa diterima bila Layanan SPBE
  dipasang ke layar utama."
- **Saluran cadangan email** untuk pengguna tanpa langganan push aktif, hanya kejadian penting (OPD: diminta data,
  berkas dikembalikan, giliran OPD, hasil akhir; tim: langkah siap, teguran pimpinan). Isi sama minimalnya dengan push +
  tautan masuk. Tidak dikirim bila ada langganan push aktif (hindari ganda). Butuh konfigurasi SMTP dinas.
- **WhatsApp** (opsional, nanti): lewat WhatsApp Business API resmi sebagai modul (docs/08); butuh akun resmi, templat
  pesan disetujui, dan biaya per pesan. Dibahas terpisah.
- Badge ikon: `navigator.setAppBadge(n)` = jumlah "perlu tindakan" (Android, desktop, iOS 16.4+ terpasang).

## 5. iOS: aplikasi tidak "hilang" setelah dipasang

- Satu alamat resmi HTTPS; tanpa pengalihan antar-host (http→https dan www dilakukan sebelum pengguna memasang).
  `scope: "/"`, `start_url: "/beranda?sumber=pwa"`, `id: "/"`.
- Tautan internal tidak memakai `target="_blank"`; unduhan/pratinjau berkas dibuka di dalam aplikasi.
- Pertama dibuka dari ikon: layar masuk dengan pesan "Masuk sekali untuk mulai menggunakan aplikasi".
- Sesi: lihat bagian 7 (iOS menghapus data situs yang lama tidak dibuka).
- `apple-touch-icon` 180px, layar pembuka (`apple-touch-startup-image`) untuk ukuran iPhone umum.

## 6. Rasa aplikasi

- Manifest: hapus `orientation` (tidak dikunci), ikon dari logo Identitas portal (dibuat ulang ke 192/512/maskable saat
  logo diunggah), `shortcuts`: OPD "Ajukan layanan" (`/layanan`), internal "Antrean saya" (`/permohonan`).
- CSS: `env(safe-area-inset-*)` untuk bilah bawah/atas; `overscroll-behavior-y: contain` di daftar; isian ≥16px;
  target sentuh ≥44px.
- Tata letak HP (≤768px): navigasi bawah, tombol utama menempel di bawah, formulir hasil/isi formulir sebagai lembar
  bawah, perjalanan langkah vertikal. Satu komponen untuk desktop dan HP (tanpa halaman ganda).
- Kerangka saat memuat, posisi gulir dipertahankan, prefetch tautan beranda, tarik-untuk-segarkan di beranda/antrean.
- Unggah dari kamera (`accept="image/*,application/pdf"`; `capture` hanya pada isian foto).
- Luring: pita "Anda sedang luring. Data tidak disimpan di perangkat ini."; tombol kirim ditahan; navigasi Inertia
  yang gagal karena jaringan menampilkan pesan, bukan galat.
- Pembaruan: SW versi baru → pita "Versi baru tersedia" + Muat ulang (`skipWaiting` lewat pesan, bukan otomatis).
- Keluar: kirim `CLEAR_CACHES` ke SW dan hapus langganan push perangkat itu.

## 7. Sesi "Ingat perangkat ini" (keputusan: 30 hari, menunggu konfirmasi aturan internal)

- Hanya untuk aplikasi terpasang (dikirim dari mode standalone). Cookie remember 30 hari.
- Tabel `user_devices` (nama perangkat dari UA, `last_seen_at`, token hash); menu Akun → **Perangkat yang masuk**,
  bisa dikeluarkan dari jauh; superadmin bisa mencabut semua perangkat satu akun.
- Aksi penting (Selesaikan langkah/bagian, Kirim hasil akhir, kirim formulir OPD) meminta konfirmasi kata sandi bila
  tidak aktif > 12 jam. Kelak: passkey (WebAuthn).

## 8. Perkiraan giliran dan batas "tertahan"

- **Perkiraan**: rata-rata durasi per (layanan, langkah) 90 hari terakhir, waktu menunggu OPD tidak dihitung; minimal
  5 sampel, bila kurang tampilkan "n langkah lagi" saja. Disimpan di cache harian (`portal:statistik-langkah`, 02.00).
  Selalu berlabel "perkiraan".
- **Batas tertahan**: bawaan 3 hari kerja; bisa diatur per layanan dan per langkah oleh superadmin/admin website
  (kolom `stall_days` di definisi langkah, bawaan null = umum). Dipakai beranda pengawas, notifikasi pengawas, dan
  kartu "Lama tidak bergerak".

## 9. Urutan penerapan

| Sesi | Isi |
|---|---|
| P1 | Bagian 6 (kecuali tata letak HP) + 2 + 3 tanpa push (kartu izin hanya mencatat status) + 5 |
| P2 | Tata letak HP semua peran (bagian 1, 6) + perkiraan & batas tertahan (bagian 8) |
| P3 | Notifikasi push + sinkron langganan + titik pengecekan + email cadangan + badge (bagian 3–4) + sesi perangkat (bagian 7) |

Prasyarat produksi: **HTTPS wajib** (PWA dan push). Uji di perangkat nyata: Android Chrome, Samsung Internet,
iPhone Safari (iOS 16.4+), WhatsApp in-app browser.

## 10. Uji

- PHPUnit: manifest (tanpa `orientation`, ada `shortcuts`, ikon dari logo), rute langganan push (simpan, hapus, 410
  menghapus), email cadangan hanya terkirim bila tidak ada langganan push aktif, isi push tanpa data sensitif, batas tertahan per langkah, perkiraan dengan sampel kurang → tanpa tanggal,
  perangkat dikeluarkan → sesi tidak berlaku.
- Peramban (`tests/browser/smoke_p8.py` + skrip baru `pwa_hp.py`, viewport 390×844): tidak melebar, navigasi bawah tampil
  per peran, lembar ajakan pasang muncul lagi setelah muat ulang sesi baru, kartu notifikasi tampil saat izin `default`, pita peringatan tampil saat izin `denied` (izin disimulasikan lewat konteks Playwright), pita pasang tampil di HP non-standalone dan tidak di desktop.

## Pesan pembuka sesi

```
Lanjutkan proyek Portal Layanan SPBE (zip terlampir). Balas dalam bahasa Indonesia.
Baca AGENTS.md dan docs/14-rencana-pwa.md. Kerjakan sesi P1 dari bagian 9.
Jalankan npm run types, npm run build, PHPUnit, dan tests/browser/smoke_p8.py.
Akhiri dengan commit, zip, dan daftar uji manual di HP (Android Chrome dan iPhone Safari).
```
