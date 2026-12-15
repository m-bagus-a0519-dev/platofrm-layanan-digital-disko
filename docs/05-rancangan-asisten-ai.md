# Rancangan asisten AI (belum diimplementasi)

Status: **disepakati, belum dikodekan.** Sebelum mulai, pemilik proyek akan meminta saran implementasi dari Claude Code
yang bekerja di repositori ini. Dokumen ini adalah titik awal untuk diskusi itu; keputusan di bagian "Sudah disepakati"
tidak diubah tanpa persetujuan pemilik proyek.

## Pertanyaan untuk Claude Code

Baca dokumen ini, `AGENTS.md`, dan kode yang ada, lalu sarankan:

1. Struktur kode asisten (kelas, berkas, rute, komponen React) yang sesuai aturan arsitektur di `AGENTS.md`.
2. Cara menandai peta halaman (allowlist) agar mudah dirawat dan tidak bocor bila halaman berubah.
3. Cara menguji batas data: tes otomatis yang membuktikan isi data tidak pernah terkirim ke penyedia luar.
4. Urutan implementasi bertahap yang bisa diuji per tahap, dimulai dari yang paling membantu uji pengguna.
5. Risiko, celah, atau keputusan yang menurut Anda perlu ditinjau ulang, beserta alasannya.

Jangan menulis kode sebelum saran dibahas dan disetujui.

## Sudah disepakati

### Fungsi
- Asisten **menuntun dan menjelaskan**, tidak pernah bertindak atas nama pengguna. Contoh: "saya mau daftar PSE" →
  asisten membuka halaman layanan PSE dan menyorot bagiannya; pengguna sendiri yang mengisi dan mengirim.
- Tidak ada AI agentik untuk menyusun layanan. Rancangan layanan dari AI hanya lewat **panduan AI + impor JSON ke draf**
  (sudah ada, `app/Support/AiGuide.php`).
- Asisten untuk admin hanya menjelaskan penyusun dan draf (mis. kenapa pemeriksaan sebelum terbit menolak).

### Alat dan peta halaman
- Alat buatan sendiri, bukan agen siap pakai yang membaca seluruh halaman. Contoh alat: `cari_layanan`,
  `syarat_layanan`, `jelaskan_halaman`, `buka_halaman`, `status_permohonan_saya`, `isi_kartu_saya`,
  `ringkasan_permohonan`, `cek_ketersediaan`.
- **Peta halaman bertanda (allowlist):** AI hanya menerima elemen yang ditandai boleh. Penyaringan di server.
- Tiga golongan informasi:
  - **Struktur/definisi** — boleh: nama layanan, fase, nama kartu, daftar persyaratan dari definisi layanan, bantuan kolom.
  - **Status terstruktur** — boleh, tanpa pengenal: progres, status tahap, jenis pemberitahuan, kartu yang menunggu.
  - **Isi** — tidak pernah: isi pesan dan catatan, nilai isian, nama dan isi berkas, judul permohonan, nama orang dan OPD.
- Contoh: AI tahu status "lengkapi dokumen", lalu mengambil daftar persyaratan dari definisi layanan (bukan daftar berkas
  yang diunggah) dan meminta pengguna memastikan kelengkapannya.
- Permohonan dirujuk dengan token sementara, bukan nomor tiket.
- AI bertindak dengan hak akses pengguna yang bertanya, bukan akun sistem; untuk superadmin dibatasi ke struktur dan definisi.

### Penyedia dan konfigurasi (superadmin)
- Pilihan penyedia: Gemini, kompatibel OpenAI, LLM lokal.
- **Penyedia luar** (masa uji lokal, tanpa data asli): dibatasi di kode, hanya struktur, definisi, dan status terstruktur.
  "Maksimal hanya baca fitur web dan memberi tahu maksud halaman."
- **Data asli hanya boleh dibaca LLM lokal.** Endpoint "lokal" hanya diterima dari jaringan internal yang diizinkan.
- Selalu tertutup tanpa sakelar: isian rahasia, isi berkas, catatan internal untuk OPD, halaman pengaturan.
- Pesan pengguna yang memuat pola NIK, NIP, alamat IP, atau kata sandi ditahan bila penyedia luar dipakai.
- Perubahan konfigurasi tercatat di jejak audit dan butuh 2FA. Catatan percakapan punya masa simpan.
- Fitur tingkat **Ekstra** (sakelar superadmin), lihat Sheet inventaris fitur baris 90–92.

### Hal terkait
- Modul ketersediaan barang (bila dibuat): AI boleh membaca ketersediaan, tidak boleh membaca siapa peminjamnya.
- Agen penguji (`tests/agent`, skill `/uji-persona`) **terpisah** dari asisten ini: alat uji lokal di luar aplikasi.

## Usulan awal (belum disetujui, boleh dikritik)

- Backend: `app/Ai/AiClient.php` (penyedia), `app/Ai/PageMap.php` (peta halaman), `app/Ai/Tools/*` (satu alat satu
  kelas), `app/Ai/Guards/*` (penyaring data dan pola sensitif), `AssistantController`.
- Frontend: panel asisten; elemen yang boleh disorot diberi atribut `data-ai-id`.
- Perintah `php artisan ai:export-peta-halaman` untuk mengekspor peta halaman sebagai JSON (dipakai asisten, bisa juga
  dibaca agen penguji).
