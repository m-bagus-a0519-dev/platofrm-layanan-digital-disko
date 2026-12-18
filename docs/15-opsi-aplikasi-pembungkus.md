# Opsi aplikasi pembungkus (wrapper) Android/iOS (18 Des 2026)

Status: **opsional, belum diputuskan.** Dipakai bila PWA (docs/14) kurang, terutama karena push di iPhone mensyaratkan
pemasangan ke layar utama, tetapi aplikasi mobile penuh belum bisa dibuat. Prinsip: **tidak membuat ulang tampilan atau
logika**; cangkang native memuat portal web yang sama dan hanya menambah kemampuan native.

## 1. Kapan dipakai

Ukur dulu setelah PWA P1–P3 berjalan 1–2 bulan (catat di jejak/statistik):
- persentase pengguna HP yang memasang PWA (per platform),
- persentase yang mengaktifkan notifikasi,
- keluhan "tidak dapat notifikasi" dari pengguna iPhone.

Bila pemasangan/aktivasi di iPhone rendah → buat cangkang iOS (Capacitor). Kehadiran di Play Store diinginkan →
TWA Android (murah, bisa kapan saja).

## 2. Pilihan teknologi

| | TWA (Trusted Web Activity) | Capacitor |
|---|---|---|
| Platform | Android | Android + iOS |
| Isi | PWA dibungkus, berjalan di mesin Chrome tanpa bilah alamat | WebView native memuat `https://<alamat-portal>` + plugin |
| Alat | Bubblewrap CLI atau PWABuilder (dari `manifest.webmanifest`) | `@capacitor/core`, `@capacitor/android`, `@capacitor/ios` |
| Notifikasi | Web Push yang sama dengan PWA | Push native: FCM (Android) dan APNs (iOS) via `@capacitor/push-notifications` atau `@capacitor-firebase/messaging` |
| Login | Cookie Chrome (sama seperti PWA) | Cookie WebView + opsi biometrik (`@capgo/capacitor-native-biometric` atau sejenis) untuk membuka sesi tersimpan |
| Pembaruan tampilan | Otomatis (memuat situs) | Otomatis; cangkang diperbarui hanya bila plugin/konfigurasi berubah |
| Repo | `mobile/twa/` | `mobile/capacitor/` (terpisah dari aplikasi Laravel, satu repo) |

## 3. Perubahan di portal web

1. **Kenali cangkang**: tambahkan penanda di User-Agent (`LayananSPBE-App/1.0 (android|ios)`) atau query `?shell=…`
   saat pertama dibuka, disimpan di sesi. Helper `isNativeShell()` (server + `lib/shell.ts`).
2. Di cangkang: **sembunyikan** pita pasang, lembar ajakan pasang, dan alur izin notifikasi web (docs/14 bagian 2–3);
   izin notifikasi diminta oleh cangkang lewat API native, dipicu dari kartu yang sama (jembatan JS → plugin).
3. **Token perangkat**: tabel `device_push_tokens` (`user_id`, `platform` android/ios, `token` unik, `app_version`,
   `last_seen_at`); rute `POST/DELETE /api/v1/perangkat/token` (modul **MobileApi**, docs/08 M3; sebelum modul ada,
   cukup rute web ber-sesi). Hapus token saat logout dan bila FCM/APNs menjawab tidak valid.
4. **Kanal notifikasi**: `Notifier` mengirim ke Web Push (docs/14) **dan** FCM/APNs; satu kejadian = satu notifikasi per
   perangkat; email cadangan hanya bila tidak ada push aktif di perangkat mana pun.
5. **Tautan dalam aplikasi**: Android App Links (`/.well-known/assetlinks.json`) dan iOS Universal Links
   (`/.well-known/apple-app-site-association`) untuk `/permohonan/*`, `/beranda` → tautan dari notifikasi/WhatsApp
   membuka aplikasi.
6. **Unduhan berkas** di cangkang: buka dengan pratinjau/berbagi native (plugin `@capacitor/filesystem` + `share`),
   karena WebView tidak menangani unduhan seperti peramban.
7. Aturan isi notifikasi tetap: hanya jenis kejadian + nomor tiket/nama layanan.

## 4. Langkah teknis

### TWA (Android)
1. Pastikan PWA lulus kriteria instal (HTTPS, manifest, service worker, ikon 512, maskable).
2. `npx @bubblewrap/cli init --manifest https://<alamat>/manifest.webmanifest` → isi package id
   `id.go.lampungprov.layananspbe`, nama, warna.
3. Buat keystore penandatanganan (simpan aman, **jangan** di repo); `bubblewrap build` → `.aab`.
4. Pasang `assetlinks.json` berisi sidik jari SHA-256 sertifikat (Play App Signing) di `/.well-known/`.
5. Unggah ke Play Console (jalur Internal testing dulu, lalu Produksi).

### Capacitor (iOS, opsional juga Android)
1. `npm create @capacitor/app` di `mobile/capacitor/`; `capacitor.config.ts`:
   `server: { url: "https://<alamat>", cleartext: false }`, `allowNavigation` hanya domain portal.
2. Plugin: push-notifications, app (deep link), splash-screen, status-bar, filesystem, share, biometric (opsional), camera
   (opsional; `<input type=file>` sudah membuka kamera).
3. iOS: aktifkan capability Push Notifications + Associated Domains; buat kunci APNs (.p8) di Apple Developer; isi
   `NSCameraUsageDescription`/`NSPhotoLibraryUsageDescription` dalam bahasa Indonesia.
4. Halaman luring bawaan cangkang (bila server tak terjangkau) + tombol coba lagi.
5. Build di Xcode → TestFlight → distribusi (lihat bagian 6).

## 5. Persiapan akun dan aset

| Butir | Keterangan |
|---|---|
| Google Play Console | Akun **organisasi** atas nama Diskominfotik Prov. Lampung; biaya sekali ±US$25; verifikasi identitas organisasi (D-U-N-S mungkin diminta) |
| Apple Developer Program | Akun **organisasi**; ±US$99/tahun; butuh nomor D-U-N-S instansi; penanggung jawab dengan Apple ID dinas |
| Firebase project | Untuk FCM (Android, dan iOS bila pakai Firebase); kunci layanan disimpan di `.env`/secret server |
| Kunci APNs (.p8) | Dari Apple Developer; simpan di secret server |
| Keystore Android | Disimpan di brankas rahasia dinas; kehilangan = tidak bisa memperbarui aplikasi |
| Aset toko | Ikon 1024, tangkapan layar HP (6,7" dan 5,5" untuk iOS; Android 2+), deskripsi, kebijakan privasi (URL publik), kontak dukungan |
| Domain tetap HTTPS | Alamat portal final; tidak berpindah domain setelah rilis (App Links/Universal Links terikat domain) |

## 6. Distribusi iOS dan risiko review

- Apple dapat menolak aplikasi yang "hanya membungkus situs" (App Review Guideline 4.2 *Minimum Functionality*).
  Mitigasi: push native, biometrik, unggah dari kamera, tampilan luring yang layak, tautan dalam aplikasi; jelaskan di
  catatan review bahwa ini aplikasi layanan pemerintah untuk pengguna instansi, sertakan akun demo.
- Alternatif bila tidak ingin tampil publik: **Custom App via Apple Business Manager** (distribusi privat ke organisasi
  terdaftar) atau **Unlisted App** (hanya lewat tautan).
- Android: Play Store umumnya meloloskan TWA; alternatif privat: Managed Google Play untuk perangkat dinas.

## 7. Uji

- PHPUnit: rute token perangkat (simpan, hapus, token tidak valid dihapus), Notifier mengirim ke FCM/APNs tiruan tanpa
  data sensitif, `isNativeShell()` menyembunyikan pita pasang/izin web.
- Perangkat nyata: login dan sesi bertahan setelah aplikasi ditutup, push saat aplikasi tertutup, ketuk notifikasi
  membuka permohonan yang tepat, unggah PDF/foto, unduh hasil akhir, luring lalu kembali daring, App Links/Universal
  Links dari WhatsApp.

## 8. Urutan bila diputuskan

| Tahap | Isi | Ukuran |
|---|---|---|
| W1 | Perubahan portal bagian 3 (penanda cangkang, token perangkat, kanal FCM/APNs, `.well-known`) | Sedang |
| W2 | TWA Android → Internal testing → Produksi | Kecil |
| W3 | Capacitor iOS → TestFlight → review/distribusi privat | Sedang |

Prasyarat: docs/14 P1–P3 selesai (cangkang memakai tampilan HP dan Notifier yang sama). Aplikasi native penuh kelak
tetap bisa dibangun di atas `/api/v1` (docs/08 M3) tanpa membuang cangkang ini.

## Pesan pembuka sesi

```
Lanjutkan proyek Portal Layanan SPBE (zip terlampir). Balas dalam bahasa Indonesia.
Baca AGENTS.md, docs/14-rencana-pwa.md, dan docs/15-opsi-aplikasi-pembungkus.md.
Kerjakan tahap W1 (perubahan portal) beserta uji PHPUnit-nya; siapkan kerangka mobile/twa dan mobile/capacitor
tanpa kredensial (placeholder di .env.example). Jalankan npm run types, npm run build, PHPUnit.
Akhiri dengan commit, zip, dan daftar persiapan akun yang masih harus diurus dinas.
```
