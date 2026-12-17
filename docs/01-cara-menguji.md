# Cara menguji proses bisnis

Pakai dua atau tiga jendela peramban (misalnya satu jendela biasa dan satu jendela penyamaran) supaya bisa berganti peran tanpa keluar-masuk.
Login cepat ada di halaman login; setelah masuk, berganti akun lewat menu akun → **Ganti akun demo**. Kata sandi semua akun: `password`.
Reset data kapan saja: `php artisan migrate:fresh --seed`, lalu `php artisan portal:migrasi-tugas-tim` (mengubah tugas tim contoh ke model Kebutuhan + Hasil kerja, docs/09 poin 8; aman dijalankan berulang).

Akun pegawai dinas bekerja lewat keanggotaan tim. Contoh khusus: **koordinator.infra@** (Hendro Kusuma) adalah anggota Sub Tim
Uji Beban sekaligus koordinator Tim Infrastruktur; **uji.keamanan2@** adalah anggota kedua Sub Tim Uji Keamanan (untuk mencoba
alihkan tahap dan pengelola paket).

## Skenario 1: layanan sederhana dari awal sampai selesai (± 5 menit)

| Langkah | Akun | Yang dilakukan | Yang diperhatikan |
| --- | --- | --- | --- |
| 1 | opd.bappeda@ | Katalog layanan → **Permohonan subdomain** → Ajukan. Langkah pertama: judul dan **surat permohonan** (hanya PDF, template bisa diunduh); langkah kedua: tambah item "Subdomain baru"; kirim | Nomor tiket terbit; rel fase menunjukkan fase berjalan |
| 2 | verifikasi@ | Beranda → antrean → buka permohonan → **Berkas lengkap**, tulis catatan untuk tim | Catatan ini tidak terlihat OPD |
| 3 | infra@ | Antrean kerja → **Mulai kerjakan** → **Tandai selesai** (pilih status kartu informasi + pesan ke OPD) | Konsolidasi menjadi "Siap dikerjakan" |
| 4 | verifikasi2@ | **Kirim hasil resmi** (unggah PDF atau isi tautan) | Permohonan selesai |
| 5 | opd.bappeda@ | Buka permohonan | Hasil resmi bisa diunduh; riwayat tanpa catatan internal |

## Skenario 2: berkas dikembalikan saat tim lain sudah bekerja

1. **opd.bkd@** ajukan **Pengembangan aplikasi** (pilih beberapa data dari katalog).
2. **ids@** buka permohonan itu → **Mulai kerjakan** tahap "Telaah kebutuhan data" (tahap ini mulai bersamaan dengan verifikasi).
3. **verifikasi@** → **Kembalikan ke OPD** dengan catatan.
4. **ids@** lihat pemberitahuan kuning: pilih **Lanjutkan pekerjaan** atau **Kembalikan ke tahap sebelumnya**.
5. **opd.bkd@** isi kartu **Perbaikan berkas** → status kembali ke "Verifikasi berkas".

## Skenario 3: layanan tiga fase (contoh siap pakai)

Buka "Aplikasi Rujukan Pasien Terpadu" (SPBE-…-0002). Fase 1 sudah selesai, fase 2 sedang berjalan.

- **uji.integrasi@**: tandai selesai. **uji.beban@**: menunggu kartu OPD. **uji.keamanan@**: mulai kerjakan, OPD harus mengisi kartu akses (termasuk persetujuan uji penetrasi).
- **opd.dinkes@**: isi kartu yang menunggu.
- Setelah semua uji selesai, **verifikasi@** kirim berita acara → fase 3 (Go-live) dibuka otomatis.
- Di verifikasi fase 3, centang tahap opsional **Integrasi sistem** dan biarkan **Deployment** tidak dicentang → Deployment otomatis dilewati, Integrasi menunggu Registrasi PSE.
- Selesai fase 3 → status aplikasi di Inventaris SPBE berubah menjadi "Aktif" (sakelar *aksi inventaris*).

## Skenario 4: tinjau ulang antartim

Pada tahap yang menunggu tahap lain (misalnya Integrasi menunggu Registrasi PSE): anggota tim yang belakangan memilih
**Kembalikan ke tahap sebelumnya** → tim sebelumnya menerima "Ditinjau ulang" dan memilih *tidak valid*, *diperbaiki sendiri*, atau *perlu data dari OPD*
(OPD menerima kartu klarifikasi).

## Skenario 5: layanan darurat

**opd.dinkes@** ajukan **Penanganan insiden siber** → berkas diloloskan otomatis, **sandi@** langsung bisa bekerja. Contoh berjalan: "Defacement website dinkes…",
lihat kartu "Langkah sementara" yang dimunculkan manual oleh tim.

## Skenario 6: pimpinan

**ketua@** atau **pimpinan@** → buka permohonan → **Tanya / tegur tim**. Tim yang dituju melihatnya di beranda dan tab *Pimpinan*, lalu menjawab.
**koordinator.kiuf@** hanya melihat permohonan yang melibatkan Tim KIUF dan sub-timnya.

## Skenario 7: menyusun layanan tanpa koding

1. **adminweb@** → Penyusun layanan → **Pengembangan aplikasi** → **Buat draf dari versi ini**.
2. Mode **Kolom langkah**: seret tahap ke kolom lain; tambah tahap; klik tahap untuk mengatur tim, paket, syarat mulai, opsional, masa jeda.
3. Mode **Editor diagram**: tarik garis dari titik kanan kotak ke kotak lain; pilih garis lalu tekan Delete; **Rapikan** untuk menata otomatis.
4. Panel **Pemeriksaan sebelum terbit** menunjukkan masalah (coba hapus tim dari sebuah tahap). **Terbitkan** baru aktif bila bersih.
5. **Ekspor** menghasilkan JSON; **Impor** menerima JSON dari AI. Panduan untuk AI diunduh dari tombol **Unduh panduan AI** (daftar layanan) atau **Panduan AI** (di draf, ikut menyertakan draf itu).
6. Layanan baru: tombol **Layanan baru** → pilih pola A–D.

Anggota tim (misalnya **ids@**) mengubah paket unitnya di **Paket layanan tim**: kartu dan komponennya (dengan pratinjau tampilan OPD), item pilihan OPD, dan template dokumen berversi.

## Skenario 8: superadmin

**superadmin@** → **Sakelar fitur** (matikan *Editor diagram* lalu lihat penyusun hanya punya mode kolom) → **Jejak audit**.
Superadmin juga bisa menjalankan tindakan tahap mana pun (intervensi), tetapi tidak bisa membuka halaman OPD.

## Skenario 9: pemberitahuan kegiatan dan arsip permohonan

1. **uji.keamanan@** → **Pemberitahuan ke OPD** → **Pemberitahuan baru**: jenis *Pemeriksaan*, isi jadwal, centang BKD dan Dinas Kesehatan, biarkan *Minta OPD menandai sudah diterima* tercentang → kirim.
2. **opd.bkd@** → beranda menampilkan kartu *Pemberitahuan dari dinas* bertanda *Mohon konfirmasi* → buka → **Sudah kami terima**.
3. **uji.keamanan@** → buka pemberitahuan itu: BKD sudah, Dinas Kesehatan belum. Coba **Batalkan** dengan alasan; **opd.dinkes@** menerima notifikasi pembatalan.
4. **opd.bkd@** → buka salah satu permohonan → **Unduh paket dokumen** → buka `ringkasan.html` di ZIP (tanpa catatan internal). Ulangi sebagai **pimpinan@**: ringkasan bertanda *Salinan internal* dan memuat catatan internal.

## Skenario 10: jenis isian kartu baru (tanggal, angka, pilih beberapa, tautan)

1. Masuk sebagai **adminweb@spbe.test** (kata sandi `password`), buka **Paket layanan tim** → **Penanganan insiden siber**.
2. Pilih kartu **Laporan insiden**. Di bagian Komponen ada jenis **Tanggal**, **Pilih beberapa** (opsi: Portal SPBE, Aplikasi OPD, Jaringan internal, Layanan publik), **Angka** (min 1, maks 1000, satuan *sistem*), dan **Tautan (URL)** dengan bantuan di bawah kolom.
3. Di pratinjau, ganti **Lihat sebagai** ke *Tim lain* dan **Kondisi** ke *Sudah dikirim*. Isian contoh tampil sesuai jenisnya.
4. Coba pengaturan yang salah: angka dengan maksimum di bawah minimum, atau pilihan tanpa opsi. Penyusun harus menolak simpan dan menunjuk kolom yang salah.
5. Keluar, masuk sebagai **opd.bkd@spbe.test**, lalu **Ajukan layanan** → *Penanganan insiden siber*. Isi judul, lanjut ke langkah Dokumen, dan isi keempat isian:
   - tanggal kejadian (mis. 10 Des 2026)
   - pilih beberapa, mis. Portal SPBE dan Aplikasi OPD
   - angka 5 (satuan *sistem* muncul di samping kolom)
   - tautan `https://contoh.go.id/laporan`
6. Coba tautan tanpa `https://` (mis. `contoh.go.id`). Pengajuan harus ditolak dengan pesan di bawah kolom, dan tidak membuat permohonan.
7. Kirim. Di halaman permohonan, kartu **Laporan insiden** menampilkan tanggal sebagai *10 Des 2026*, pilihan sebagai label, angka dengan satuan, dan tautan yang bisa diklik.

Uji otomatis: `php -d memory_limit=512M vendor/bin/phpunit` (aturan nilai, jalur respons, jalur pengajuan, dan validasi paket). Uji peramban: `tests/browser/tipe_kartu.py` (lihat catatan di berkas itu). Tangkapan layar contoh ada di `docs/screenshots/tipe-kartu-*.jpg`.

## Uji persona dengan agen

Lihat `tests/agent/README.md`. Dengan Claude Code: `claude --chrome`, lalu `/uji-persona opd-pse-pertama`.

## Skenario 10: akun per orang dan keanggotaan tim (Tahap A)

1. **koordinator.infra@** → beranda menampilkan **Antrean kerja Anda** (Uji beban, karena ia anggota Sub Tim Uji Beban) dan
   **Pantauan Tim Infrastruktur** (kemajuan tahap tim dan sub-tim per permohonan, tanpa tombol tindakan). Menu akun menampilkan
   kedua keanggotaannya.
2. Buka permohonan yang punya tahap Deployment: Hendro bisa melihat, tetapi tidak bisa mengerjakan (koordinator hanya memantau).
3. **uji.keamanan@** → **Mulai kerjakan** tahap Uji keamanan → tahap tercatat "dikerjakan Yusuf Habibi". Pilih **Alihkan** →
   Rahmat Hidayat; **uji.keamanan2@** menerima notifikasi.
4. **koordinator.kiuf@** → **Tim dan sub-tim** → Sub Tim Uji Keamanan → **Pengelola paket** → centang Rahmat. Lalu
   **uji.keamanan@** membuka paket Uji keamanan: tampil "Hanya lihat", tombol simpan hilang.
5. **adminweb@** → **Akun pengguna** → ubah akun: jenis akun *Pegawai dinas*, tambah keanggotaan (tim + anggota/koordinator).
   Buka paket tim mana pun: hanya lihat. **Tim dan sub-tim** → ubah tim: isi nomor dan tanggal SK.
6. **superadmin@** → kerjakan tahap tim mana pun → riwayat mencatat "(oleh superadmin Rina Superadmin untuk …)".
7. Nonaktifkan akun **infra@** → penyusun memperingatkan "Sub Tim Infrastruktur dan Deployment belum punya anggota aktif";
   notifikasi tahap tim itu dikirim ke koordinatornya.

## Skenario 11: kartu layanan, serah terima antartim, uji jalan (Tahap B)

Mulai dari data contoh segar (`php artisan migrate:fresh --seed` lalu `php artisan portal:migrasi-tugas-tim`).

1. **opd.bkd@** → ajukan **Pengembangan aplikasi**: langkah pertama surat permohonan dan dokumen persiapan (Narahubung terisi
   otomatis), baru item kebutuhan. Item Integrasi API tidak ditanyakan di sini.
2. **verifikasi@** → buka permohonan: isian bertanda **Diperiksa** beserta petunjuknya hanya terlihat tim.
3. Permohonan **Aplikasi Rujukan Pasien Terpadu** (fase serah terima): **uji.beban@** membuka tab Tahap → **Masukan dari OPD** di
   tahap Uji beban (kata sandi akun uji terbaca). **ids@** melihat kartu yang sama: kata sandi "Rahasia, hanya untuk tim penerima".
   Tidak ada kartu "Akses lingkungan uji" yang diminta ulang ke OPD.
4. **uji.keamanan@** → Mulai kerjakan → **Tandai selesai**: laporan uji keamanan wajib dilampirkan. Setelah keempat uji selesai dan
   **verifikasi@** mengirim hasil resmi, OPD melihat empat laporan sebagai **Lampiran teknis**. Coba **Terbitkan ulang**.
5. Fase Go-live: **Registrasi PSE** menampilkan **Masukan dari tim lain** (laporan uji keamanan). Klasifikasi Deployment
   sudah tercentang sesuai jawaban OPD "di-hosting di pusat data".
6. **opd.bkd@** → ajukan **Fasilitas rapat daring**: tabel narasumber (tambah baris), "Rapat perlu direkam" = Ya memunculkan
   isian email. Tanpa verifikasi manual; **infra@** Mulai kerjakan → Tandai selesai dengan pesan tautan → permohonan selesai
   tanpa konsolidasi.
7. **uji.keamanan@** → Paket layanan tim → Uji keamanan → simpan: versi paket naik. **adminweb@** → Penyusun → Pengembangan
   aplikasi: muncul pemberitahuan paket berubah; permohonan baru tetap memakai paket lama sampai versi layanan baru diterbitkan.
8. **adminweb@** → Penyusun → **Kartu layanan**: susun kartu per fase (penerima, diperiksa, rahasia, isian baku, isian bersyarat),
   **Gabungkan kartu paket**, pilih item per fase. Lalu **Uji jalan**: klik titik di diagram, pilih OPD atau Tim internal.
9. Permohonan di masa jeda: **verifikasi@** → **Hentikan permohonan** (tidak dilanjutkan). Pengingat harian: `php artisan portal:pengingat`.

