# Redesain desktop (17–18 Des 2026)

Status: **rancangan disetujui, belum diterapkan.** Mockup: kanvas desain, halaman *Redesain desktop*
(Depan, DepanLogin, DepanAsisten, RdAnggota, RdKoordinator, RdPengawas, RdAdmin). Bergantung pada docs/13
(lingkup pengawasan) untuk beranda pengawas. Tampilan HP (docs/14 P2) memakai komponen yang sama.

## 1. Arah visual

- Warna: navy `#13213F` (dasar), emas `#F2B33D` (aksen), latar `#F4F6FA`, garis `#E3E7EE`, teks `#16213A`/`#5B6478`.
  Status: merah `#FDECEC/#8A1F1F`, kuning `#FCF1DC/#7A4A06`, hijau `#E2F4EE/#0B5B46`, biru `#E7EEFB/#1F3E85`.
- Huruf: **Plus Jakarta Sans** (400–800). Judul halaman 32px/800, tracking −0.02em.
- Identitas: pola **tapis Lampung** (belah ketupat halus, emas 13% di atas navy) untuk bilah atas, menu admin,
  pita "Cara kerja", dan kartu sorotan. Komponen `Tapis` yang ada dipakai ulang/diperbarui.
- Kartu: putih, garis 1px, radius 16px; tanpa bayangan kecuali jendela/dialog.
- Admin dan superadmin tetap fungsional; perubahan visual terutama untuk publik, OPD, anggota, koordinator, pengawas.

## 2. Navigasi menurut peran

| Peran | Navigasi | Menu |
|---|---|---|
| Publik | Bilah atas | Layanan, Cara kerja, Kontak, tombol **Masuk** |
| OPD | Bilah atas (sudah ada) | Beranda, Katalog layanan, Permohonan saya |
| Anggota tim | **Bilah atas** | Beranda, Antrean kerja, Tugas tim, Tim |
| Koordinator | **Bilah atas** | sama dengan anggota |
| Pengawas/Pimpinan | **Bilah atas** | Beranda, Permohonan, Tim, Pemberitahuan |
| Admin website, superadmin | **Menu samping yang bisa disempitkan** | semua menu berkelompok (Katalog, Sistem) |

- Bilah atas (komponen baru `TopNav`): logo, menu, notifikasi (titik emas bila ada yang belum dibaca), avatar + nama +
  peran. **Tanpa kotak cari** di bilah atas.
- Peran ganda (docs/13): navigasi mengikuti peran tertinggi yang punya menu banyak; pegawai pengawas tetap bilah atas.
- Menu admin: tombol ‹/› di pojok menu; sempit = ikon saja (label sebagai `title`/tooltip), lebar 248px ↔ 72px.
  Pilihan diingat di `localStorage` (`menuSempit`), dibungkus try/catch.

## 3. Halaman depan publik (`/`, sebelum masuk)

Urutan: bilah atas → **hero** → pita emas → daftar layanan per kategori → Cara kerja → footer.
- Hero: label "Portal layanan teknis Pemerintah Provinsi Lampung"; judul **"Ajukan sekali. Pantau sampai tuntas."**
  (kalimat kedua emas, 64px/800); paragraf singkat; kotak cari layanan + tombol emas "Cari layanan".
- Sisi kanan hero: ilustrasi **perjalanan permohonan** — belah ketupat besar bermotif tapis, jalur putus-putus SVG
  melewati 4 kartu (Pengajuan, Verifikasi berkas, Tim teknis bekerja, Hasil akhir); titik emas bergerak di jalur
  (`offset-path` + animasi 6 dtk bolak-balik). `prefers-reduced-motion`: titik diam.
- Pita emas: "Untuk seluruh perangkat daerah · Satu akun dinas · Status setiap langkah terlihat · Tanpa surat bolak-balik".
- Layanan: dikelompokkan per kategori (ikon navy berisi ikon emas 56px, nama kategori), 2 kolom kartu layanan
  (nama, penjelasan, perkiraan lama, "Ajukan →"). Data dari katalog layanan aktif yang ada (bukan isi statis).
  Perkiraan lama: kolom baru opsional di layanan (`estimate_label`, mis. "± 3 hari kerja"; kosong = tidak tampil).
- Cara kerja: 4 langkah bernomor di atas latar tapis.
- Footer: nama instansi dan kontak bantuan dari Identitas portal.
- Rute: `/` menampilkan halaman ini untuk tamu; pengguna yang sudah masuk diarahkan ke `/beranda`.

## 4. Login sebagai jendela (bukan halaman terpisah)

- Tombol **Masuk** → dialog "Masuk ke portal".
- **Ajukan** pada layanan mana pun (tamu) → dialog "Masuk untuk mengajukan {nama layanan}", tombol
  "Masuk dan lanjutkan"; setelah berhasil diarahkan ke formulir layanan itu (`intended`).
- Dialog: email dinas, kata sandi, tombol utama, × tutup, Esc menutup, fokus terkunci di dalam dialog; posisi tetap
  terlihat saat halaman digulir. Galat validasi tampil di dalam dialog.
- `/login` tetap ada (tautan langsung, sesi habis, PWA) dan menampilkan halaman depan dengan dialog terbuka.
- Mode demo (`PORTAL_DEMO_LOGIN`) tetap hanya di lokal, ditampilkan di bawah formulir dialog.

## 5. Asisten AI di pojok

- Tombol mengambang kanan bawah "Tanya asisten" (navy, ikon "AI" emas) → panel 380px: kepala bertapis, contoh
  tanya-jawab, pertanyaan cepat, kotak tulis, catatan: "Asisten tidak membaca data permohonan atau akun Anda."
- Bagian dari **modul Ai** (docs/08), tampil hanya bila sakelar modul aktif; di halaman publik dan internal (posisi sama).
- Aturan data AI tetap (AGENTS.md): penyedia luar hanya menerima peta halaman/struktur, tidak pernah isi data.
- Sebelum diaktifkan: perbarui panduan AI ke istilah model baru (tugas tim, kebutuhan, hasil kerja, kotak OPD).

## 6. Beranda anggota tim

- Kepala: sapaan (nama tanpa gelar), judul "Hari ini ada N hal untuk Anda", tim.
- **Kartu sorotan "Tugas berikutnya"** (latar tapis navy): langkah teratas antrean + satu tombol emas
  (Mulai kerjakan/Lanjutkan/Jawab).
- **Antrean Anda**: baris berlabel (Teguran pimpinan, Sedang Anda kerjakan, Siap dikerjakan) + tombol; kotak cari
  berlabel di kepala daftar ("Cari di antrean: tiket, aplikasi, OPD"), menyaring di klien.
- Dua kartu: Menunggu pihak lain, Akan datang.
- Kolom kanan 340px: **Minggu ini** (tenggat dari teguran/target, agenda bila ada), **Kontribusi Anda bulan ini**
  (jumlah langkah selesai, rata-rata hari), **ruang panel modul** (slot `dashboard.member.aside`).

## 7. Beranda koordinator — "Papan Tim {nama}"

- Kepala: judul papan, ringkasan (jumlah sub-tim, langkah aktif), tombol Tunjuk anggota, Lihat semua permohonan.
- Kotak cari berlabel di atas papan ("Cari di papan tim: tiket, aplikasi, anggota").
- **Papan 4 kolom**: Siap dikerjakan, Sedang dikerjakan (dengan nama yang ditunjuk), Menunggu OPD,
  **Perlu keputusan Anda** (usulan lewati bagian, teguran ke tim, langkah tertahan).
- Kolom kanan: **Beban anggota** (batang per orang; oranye bila ≥4 langkah), **Waktu penyelesaian tim**
  (rata-rata 30 hari, tanpa waktu menunggu OPD), ruang panel modul (`dashboard.coordinator.aside`).
- Koordinator + pengawas (docs/13): papan tim sendiri tetap, bagian Pengawasan ditambahkan di bawahnya.

## 8. Beranda pengawas — "Ringkasan layanan SPBE"

- Kepala: judul, waktu data, **pilihan lingkup** (Semua tim / per bidang sesuai docs/13).
- **4 kartu angka**: Permohonan berjalan, Selesai 30 hari (rata-rata hari kerja), **Tertahan** (merah, melewati batas
  docs/14 bagian 8), Menunggu OPD (tidak dihitung keterlambatan).
- **Perlu perhatian Anda**: daftar tertahan (layanan · OPD, tim dan langkah, lama) + Lihat + **Tegur tim**; kotak cari
  berlabel ("Cari permohonan: tiket, aplikasi, OPD, tim").
- Dua grafik: **Permohonan masuk per minggu** (8 minggu, batang) dan **Beban per tim** (langkah aktif · tertahan).
- Kolom kanan: Pertanyaan dan teguran Anda (status dijawab), Layanan paling banyak diminta (30 hari), Hasil akhir terbaru.
- **Ruang modul** (garis putus-putus, slot `dashboard.supervisor.*`): kepuasan OPD, kepatuhan SLA, indeks SPBE — kosong
  sampai modulnya ada; tidak tampil bila tidak ada modul terdaftar (di mockup ditampilkan sebagai contoh tempat).
- Semua angka dihitung server (presenter baru `SupervisorDashboard`), dibatasi lingkup pengawasan.

## 9. Admin dan superadmin

- Tata letak tetap, menu samping bisa disempitkan (bagian 2). Tidak ada perubahan isi halaman.

## 10. Uji

- PHPUnit: `/` untuk tamu menampilkan katalog aktif; pengguna masuk diarahkan ke `/beranda`; login lewat dialog
  dengan `intended` ke formulir layanan; presenter beranda pengawas hanya menghitung dalam lingkup (pakai docs/13);
  `estimate_label` opsional.
- Peramban (`tests/browser/smoke_p8.py`, tambah halaman `/` tamu): tanpa galat konsol, tidak melebar di 1440 dan 390,
  dialog masuk terbuka dari Masuk dan dari Ajukan, menu admin menyempit dan tersimpan setelah muat ulang.

## Urutan

Sesudah docs/13. Satu sesi: bagian 1–4, 6–9. Bagian 5 (asisten) mengikuti modul Ai dan pembaruan panduan AI;
bisa di sesi yang sama bila waktu cukup.
