# Instruksi Uji Peramban untuk Agent (Browser MCP / Playwright)

Dokumen ini adalah panduan operasional bagi coding agent yang memakai **Browser MCP** (atau Playwright) untuk memverifikasi seluruh skenario antarmuka dan integrasi lintas peran pada **Portal Layanan SPBE (Prototipe 8)**, melengkapi pengujian otomatis di `docs/11-instruksi-uji-menyeluruh-agent.md` (Bagian 4).

---

## 0. Prasyarat & Aturan Wajib

1. **Hanya lingkungan lokal dengan data demo:**
   - Pastikan server berjalan di `http://127.0.0.1:8123` (atau `http://localhost:8000`) dengan `APP_ENV=local` dan basis data sudah di-seed:
     ```bash
     php artisan migrate:fresh --seed
     php artisan portal:migrasi-tugas-tim
     php artisan serve --port=8123
     ```
   - Jika `APP_ENV` bukan `local` atau alamat bukan lokal, **berhenti**.
2. **Berperan murni sebagai pengguna:**
   - Masuk melalui `/login` memakai formulir login atau tombol akun demo.
   - Jangan menambah rute pintasan, tombol khusus agent, atau memodifikasi basis data secara langsung untuk melewati langkah UI.
   - Catat setiap galat konsol peramban (`console.error`), `pageerror`, atau respons HTTP `500` sebagai temuan.
3. **Daftar akun uji (`DatabaseSeeder` — semua kata sandi: `password`):**
   - Admin website: `adminweb@spbe.test`
   - Superadmin: `superadmin@spbe.test`
   - OPD pemohon: `opd.bkd@spbe.test`
   - Tim Verifikasi: `verifikasi@spbe.test`
   - Anggota tim layanan: `pse@spbe.test`, `sandi@spbe.test`, `infra@spbe.test`
   - Koordinator tim: `koordinator.kiuf@spbe.test`, `koordinator.infra@spbe.test`

---

## 1. Skenario A — Penyusun Layanan & Kanvas Diagram (`adminweb@spbe.test`)

1. Masuk sebagai `adminweb@spbe.test`, buka `/penyusun`, lalu buat layanan baru (atau buka draf layanan).
2. **Navigasi Langkah 1–5:**
   - Pastikan tiap langkah memiliki tombol **Kembali** dan **Lanjut**.
   - Di Langkah 2, pastikan **Tim Verifikasi** tercentang otomatis.
3. **Kanvas Diagram (Langkah 3):**
   - Klik salah satu kotak langkah: pastikan **palet kiri tidak hilang**.
   - Tarik garis antar-kotak, lalu klik garis tersebut: pastikan tombol **Hapus garis** muncul di tengah garis dan tombol keyboard `Delete` menghapus garis.
   - Geser ujung panah ke kotak lain (`onReconnect`) dan pastikan garis berpindah.
   - Uji tombol **Urungkan (`Ctrl+Z`)** untuk membatalkan perubahan terakhir.
4. **Pantauan Jaringan (Network) & Lazy-Load `elkjs`:**
   - Buka panel Network sebelum menggeser kotak.
   - Geser posisi kotak (`x, y`): pastikan **tidak** ada permintaan `POST .../periksa` yang ditembak hanya karena geser posisi.
   - Klik tombol **Rapikan**: pastikan chunk `elk.bundled-*.js` baru diunduh saat tombol diklik dan tata letak diagram tersusun rapi.
5. **Verifikasi di Tengah & Kotak OPD Cabang Paralel:**
   - Susun alur `OPD → PSE → Tim Verifikasi → INFRA-DEP → Hasil`.
   - Susun cabang paralel `OPD → PSE → [SANDI || Kotak OPD] → INFRA-DEP → Hasil`:
     - Pastikan sub-label kotak OPD menampilkan `"Tunggu OPD di cabang"`.
     - Terbitkan, ajukan sebagai `opd.bkd@spbe.test`, selesaikan langkah sebelum cabang dan isi kotak OPD cabang, lalu pastikan jawaban OPD cabang muncul pada bagian **Bahan masuk dari OPD** di langkah berikutnya (`INFRA-DEP`).
6. **Langkah Opsional Tanpa Tim Verifikasi:**
   - Buat/terbitkan alur dengan langkah opsional tanpa verifikasi manual, ajukan sebagai `opd.bkd@spbe.test`.
   - Masuk sebagai koordinator tim pemilik langkah opsional tersebut, buka detail permohonan, lalu pilih **Koordinasi internal → Lewati langkah ini** dan isi alasan.
   - Pastikan status langkah menjadi dilewati dan langkah berikutnya langsung berstatus **Siap dikerjakan**.

---

## 2. Skenario B — Tugas Tim Model Tunggal (`adminweb@spbe.test` & `superadmin@spbe.test`)

1. Masuk sebagai `adminweb@spbe.test` dan buka `/paket` lalu pilih salah satu paket (`/paket/{id}`).
2. **Tampilan bawaan (sakelar `editor_paket_lama` nonaktif):**
   - Pastikan halaman hanya menampilkan:
     - *Data yang dibutuhkan*
     - Kotak tugas
     - *Hasil kerja tim*
     - Sakelar *Dibagi ke sub-tim* (tertutup bila kosong)
     - *Template dokumen tim*
   - Pastikan tab lama (*Kartu* / *Item*) **tersembunyi**.
3. **Tambah Kebutuhan Katalog & Jejak Audit:**
   - Tambahkan kebutuhan jenis **Pilihan dari katalog Inventaris**, lalu simpan.
   - Muat ulang halaman (`/paket/{id}`) dan pastikan perubahan tetap tersimpan.
   - Periksa **Jejak Audit**: pastikan tercatat keterangan *"oleh admin website ... untuk ..."*.
4. **Uji Sakelar `editor_paket_lama`:**
   - Masuk sebagai `superadmin@spbe.test`, buka `/admin/sakelar`, nyalakan sementara sakelar `editor_paket_lama`.
   - Buka kembali `/paket/{id}` dan pastikan tab lama muncul kembali.
   - **Wajib:** matikan kembali sakelar `editor_paket_lama` setelah selesai menguji.

---

## 3. Skenario C — Isolasi Sistem Modul M0 & M1 (`modul_ai`)

1. **Kondisi bawaan (`modul_ai` nonaktif):**
   - Masuk sebagai `adminweb@spbe.test`.
   - Buka `/penyusun` dan buka salah satu draf `/penyusun/{id}/versi/{v}`: pastikan tombol **Panduan AI** / **Unduh panduan AI** **tidak muncul**.
   - Akses langsung `/penyusun/panduan-ai`: pastikan server mengembalikan **404**.
2. **Aktifkan `modul_ai`:**
   - Masuk sebagai `superadmin@spbe.test`, buka `/admin/sakelar`, aktifkan **Modul: Asisten AI (Panduan AI)** (`modul_ai`).
3. **Verifikasi slot & unduhan saat aktif:**
   - Masuk kembali sebagai `adminweb@spbe.test`, muat ulang `/penyusun` dan editor penyusun (`/penyusun/{id}/versi/{v}`).
   - Pastikan tombol **Panduan AI** / **Unduh panduan AI** muncul dari slot modul.
   - Klik unduh dan periksa isi berkas `.md` hasil unduhan: pastikan hanya berisi struktur tim, paket, dan kartu, serta **tidak** memuat nomor tiket, judul permohonan, nama OPD, atau email pengguna.
4. **Kembalikan ke kondisi bawaan:**
   - Masuk sebagai `superadmin@spbe.test`, matikan kembali sakelar `modul_ai`.
   - Muat ulang `/penyusun` dan akses `/penyusun/panduan-ai`: pastikan tombol hilang dan rute kembali mengembalikan **404**.

---

## 4. Skenario D — PWA, Cache, & Ekspor Paket Dokumen (ZIP)

1. **Manifest & Service Worker:**
   - Buka DevTools → **Application → Manifest & Service Workers**.
   - Pastikan `/manifest.webmanifest` valid dan memuat 3 ikon PNG.
   - Pastikan `/sw.js` berstatus `activated`.
2. **Identitas Portal Dinamis:**
   - Masuk sebagai `adminweb@spbe.test` (atau `superadmin@spbe.test`), buka `/admin/identitas`.
   - Ubah nama portal lalu simpan.
   - Muat ulang `/manifest.webmanifest` (atau cek via fetch di DevTools) dan pastikan nama portal pada manifest langsung ikut berubah.
3. **Mode Offline & Batas Cache Storage:**
   - Di DevTools → **Network** / **Application → Service Workers**, aktifkan mode **Offline**, lalu muat ulang halaman: pastikan `/offline.html` tampil ramah.
   - Periksa **Application → Cache Storage**: pastikan hanya berisi aset statis (`/build/assets/*`, `/icons/*`, `/favicon.svg`, `/offline.html`) dan **tidak** menyimpan respons JSON `X-Inertia` maupun URL `/lampiran/*`, `/hasil/*`, `/keluaran/*`, `/template/*`, `/admin/*`.
   - Matikan kembali mode **Offline**.
4. **Unduh Paket Dokumen (ZIP):**
   - Buka salah satu permohonan yang memiliki lampiran dan hasil akhir.
   - Klik **Unduh paket dokumen (ZIP)** dan buka berkas `ringkasan.html` di dalam ZIP.
   - Pastikan ZIP terbuka bersih dan judul bagian menggunakan istilah baku: *Bagian alur*, *Langkah*, *Formulir dan isian*, dan *Hasil akhir*.

---

## 5. Skenario E — Pemeriksaan Lintas Halaman (Istilah & Stabilitas)

Saat menjelajahi halaman utama (Beranda, Detail Permohonan, Tugas Tim, Tim, Penyusun):
- Pastikan tidak ada sisa istilah lama yang seharusnya diganti sesuai `docs/07-keputusan-uiux.md` (*Tugas tim*, *Formulir*, *Langkah*, *Hasil akhir*, *Hasil kerja tim*, *Bahan masuk / Data yang dibutuhkan*).
- Pastikan **0 error** pada console peramban dan **0 respons HTTP 5xx** selama seluruh alur di atas.

---

## 6. Format Laporan Hasil Uji Browser MCP

Setelah seluruh skenario dijalankan, laporkan hasilnya dengan format ringkas berikut:

1. **Ringkasan Status per Skenario (A–E):** Lulus / Gagal / Terhalang (cantumkan URL dan akun uji).
2. **Bukti Verifikasi Kunci:**
   - Status Network `elk.bundled-*.js` (hanya terunduh saat **Rapikan**) dan bebas `POST /periksa` saat drag kotak.
   - Status rute `/penyusun/panduan-ai` (`404` saat nonaktif, unduhan `.md` bersih saat aktif).
   - Isi Cache Storage & `/offline.html` saat mode Offline.
   - Istilah pada `ringkasan.html` di dalam ekspor ZIP.
3. **Temuan & Tindak Lanjut:** Daftar bug/regresi UI (jika ada), tangkapan layar/pesan galat konsol, serta perbaikan yang diperlukan.
