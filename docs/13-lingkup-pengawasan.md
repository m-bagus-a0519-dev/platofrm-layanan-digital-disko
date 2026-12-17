# Lingkup pengawasan dan peran ganda (17 Des 2026)

Status: **rancangan disetujui, belum diterapkan.**

## Masalah

- Peran **Pimpinan** sekarang melihat seluruh portal tanpa batas, dan akun Pimpinan tidak bisa menjadi anggota tim.
- Draft SK: **Kepala Bidang TIK** adalah koordinator satu tim, tetapi sebagai kepala bidang harus mengawasi semua tim
  di bidang TIK. **Kepala Dinas** mengawasi semua tanpa menjadi anggota tim mana pun.

## Model

- **Pengawasan = kemampuan tambahan**, bukan peran. Akun Pegawai boleh punya keanggotaan tim (anggota/koordinator)
  dan sekaligus **lingkup pengawasan**.
- Peran **Pimpinan** tetap ada untuk pengawas murni: lingkup selalu "semua", tanpa keanggotaan tim
  (perilaku sekarang, tidak berubah).
- **Bidang**: kolom baru `teams.bidang` (teks pendek, mis. `TIK`, `Persandian`, `Statistik`), diisi di halaman Tim.
  Sub-tim mewarisi bidang induknya.
- Lingkup pengawasan disimpan di tabel `supervision_scopes` (`user_id`, `bidang` nullable, `team_id` nullable,
  `all_teams` boolean): satu baris per bidang atau per tim, atau satu baris `all_teams = true`.
  Lingkup efektif = semua tim di bidang terpilih + tim terpilih + seluruh sub-timnya; `all_teams` = semua tim,
  termasuk tim yang dibuat kemudian.
- Contoh kasus:

  | Akun | Peran | Keanggotaan | Lingkup |
  |---|---|---|---|
  | Kepala Dinas | Pimpinan | — | semua (otomatis) |
  | Kepala Bidang TIK | Pegawai | koordinator satu tim | bidang TIK |
  | Kepala Bidang SPBE (bidang pengelola portal) | Pegawai | anggota/koordinator tim SPBE | **semua tim** |

- **Koordinator + lingkup semua tim** (mis. Kepala Bidang SPBE yang juga koordinator satu tim): hak koordinator
  (menunjuk orang, melewati bagian, menu Koordinasi internal) **hanya di tim yang ia koordinasikan**; di tim lain hanya
  melihat dan menegur. Beranda: "Perlu tindakan Anda" berisi keputusan koordinator untuk timnya (teguran ke timnya,
  langkah timnya yang macet); bagian Pengawasan mencakup semua tim dengan timnya ditandai "Tim Anda" di urutan
  teratas (tidak tampil dua kali).

- **Mengawasi semua ≠ mengelola portal.** Lingkup "semua tim" hanya memberi hak melihat dan menegur. Mengatur layanan,
  akun, dan tugas tim tetap hak admin website/superadmin. (Bila kelak pengawas juga harus mengelola portal,
  bahas terpisah apakah admin website boleh punya keanggotaan tim.)
- Hak akhir = gabungan:
  - **Melihat**: permohonan yang menyentuh tim kerja/koordinasi **atau** tim dalam lingkup pengawasan.
  - **Menegur/bertanya** (`canInquire`): hanya ke tim dalam lingkup pengawasan atau tim yang ia koordinasikan.
  - **Mengerjakan**: tetap hanya tim tempat ia anggota. Pengawasan tidak memberi hak mengerjakan.
  - **Tim dan tugas tim**: melihat (baca saja) untuk tim dalam lingkup.

## Perubahan kode

1. Migrasi: `teams.bidang`, tabel `supervision_scopes`. Seeder: isi bidang tim contoh; akun contoh
   `kabid.tik@spbe.test` (Pegawai, koordinator satu tim TIK, lingkup bidang TIK) dan
   `kabid.spbe@spbe.test` (Pegawai, koordinator satu tim SPBE, lingkup semua tim).
2. `User::supervisedTeamIds()` (dengan cache seperti `teamScopeIds`); Pimpinan → semua tim.
   `User::isSupervisor()` = Pimpinan atau punya baris lingkup.
3. `ServiceRequest::scopeVisibleTo`: cabang Pegawai memakai `teamScopeIds() ∪ supervisedTeamIds()`.
   Pimpinan tetap "semua".
4. `Access::canInquire(User, ServiceRequest|teamId)`: Pimpinan semua; pegawai hanya tim dalam
   lingkup/koordinasi. `InquiryController` memvalidasi tim tujuan.
5. `Access::nav`: menu Tim dan Tugas tim tampil untuk pengawas.
6. Formulir akun (`admin/pengguna`): isian **Lingkup pengawasan** (Tidak ada / Semua tim / pilih bidang dan/atau tim), hanya untuk Pegawai.
   Superadmin dan admin website yang mengatur; tercatat di audit.
7. Halaman Tim: isian **Bidang** dan filter per bidang.

## Tampilan

- **Beranda pegawai berperan ganda**, satu halaman dengan urutan:
  1. **Perlu tindakan Anda**: hanya pekerjaan sendiri sebagai anggota (pengawasan tidak menambah antrean).
  2. **Pengawasan** (hanya bila punya lingkup): label lingkup (mis. "Bidang TIK · 9 tim"); yang lama tidak bergerak
     dengan tombol Tegur; pertanyaan/teguran Anda yang belum dijawab; ringkasan beban per tim.
     Pantauan tim koordinator digabung ke sini (tim yang sama tidak tampil dua kali).
  3. Informasi: menunggu pihak lain, akan datang.
  - Bila punya pekerjaan dan lingkup sekaligus: tombol filter **Pekerjaan saya / Pengawasan** di kanan atas
    (bawaan: keduanya).
- **Beranda Pimpinan** (Kepala Dinas): hanya bagian Pengawasan dengan lingkup "Semua tim"; tanpa antrean kerja.
- **Daftar permohonan**: tab *Pekerjaan saya*, *Tim saya*, *Lingkup pengawasan* (tab yang tidak relevan disembunyikan).
- **Detail permohonan** dibuka sebagai pengawas (bukan anggota tim langkah aktif): tidak ada kotak
  "Tugas Anda sekarang"; tampil pita "Anda melihat sebagai pengawas" + tombol **Tegur / Tanya tim**.

## Uji (PHPUnit)

- Pimpinan tanpa lingkup tetap melihat semua permohonan (regresi).
- Kabid TIK: melihat permohonan tim TIK mana pun; tidak melihat permohonan yang hanya menyentuh tim di luar bidang TIK;
  bisa menegur tim TIK; ditolak menegur tim di luar lingkup; tidak bisa menyelesaikan langkah tim yang hanya diawasi;
  tetap bisa mengerjakan langkah timnya sendiri.
- Sub-tim baru di bidang TIK otomatis masuk lingkup.
- Kabid SPBE sebagai koordinator satu tim + lingkup semua tim: bisa menunjuk/melewati bagian di timnya, ditolak di tim lain.
- Kabid SPBE (lingkup semua tim): melihat dan bisa menegur semua tim, termasuk tim baru; tetap tidak bisa mengelola layanan/akun dan tidak bisa mengerjakan langkah tim lain.
- Perubahan lingkup tercatat di jejak audit.

## Pesan pembuka sesi

```
Lanjutkan proyek Portal Layanan SPBE (zip terlampir). Balas dalam bahasa Indonesia.
Baca AGENTS.md dan docs/13-lingkup-pengawasan.md, lalu terapkan seluruhnya beserta uji PHPUnit-nya.
Jalankan npm run types, npm run build, PHPUnit; uji peramban cukup tests/browser/smoke_p8.py
(tambahkan akun kabid.tik dan kabid.spbe ke daftar USERS). Akhiri dengan commit, zip, dan daftar uji manual singkat.
```
