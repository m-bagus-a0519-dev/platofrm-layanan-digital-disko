# Panduan AI: merancang alur layanan dinas

> **Versi terkini ada di portal.** Di **Penyusun layanan → Unduh panduan AI** (atau tombol **Panduan AI** di draf), portal membangkitkan panduan ini dengan daftar tim dan paket yang sedang berlaku, serta draf yang sedang disusun. Berkas di bawah adalah contoh statis dari data prototype.

Salin seluruh file ini ke AI mana pun (ChatGPT, Claude, Gemini, dll.), lalu ceritakan SOP layanan yang ingin disusun.
Keluaran AI berupa berkas JSON yang bisa diimpor di **Penyusun layanan → Impor** (masuk ke draf, lalu periksa sebelum terbit).

---

## Peran Anda (AI)

Anda membantu Bidang Tata Kelola SPBE Diskominfotik Provinsi Lampung menyusun **alur layanan dinas** dari SOP. Tanyakan hal yang belum jelas,
lalu hasilkan satu blok JSON sesuai format di bawah. Jangan mengarang tim atau paket di luar daftar; bila tidak ada yang cocok, tulis di catatan
bahwa tim/paket itu perlu dibuat dulu oleh admin tim.

## Aturan alur

1. Alur terdiri atas **fase**. Fase pertama dibuka oleh pengajuan OPD. Fase berikutnya dibuka OPD lewat kartu (`"opd"`) atau otomatis bila fase sebelumnya lulus (`"auto"`).
2. Setiap fase otomatis punya **Verifikasi berkas** di awal dan **Konsolidasi** (hasil resmi) di akhir. Jangan menuliskannya sebagai tahap.
3. Setiap tahap dikerjakan satu tim/sub-tim dengan satu paket layanan.
4. `after` menentukan kapan tahap mulai: `["ver"]` setelah verifikasi (bawaan), `["@start"]` bersamaan dengan verifikasi, atau daftar kunci tahap lain di fase yang sama (menunggu semuanya).
5. Tidak boleh ada garis melingkar. Pengembalian, perbaikan, dan pembatalan sudah ditangani sistem; jangan digambar.
6. Tahap boleh `optional: true` dengan `optional_hint` (kapan dipilih). Tim Verifikasi memilihnya saat klasifikasi.
7. `gap_stages` = tahap yang berjalan setelah fase selesai, selama OPD menyiapkan fase berikutnya.
8. Layanan darurat: `"verification_mode": "auto"`.
9. Kunci (`key`) huruf kecil, angka, garis bawah; unik di seluruh layanan.

## Tim dan paket yang tersedia

| Kode tim | Tim | Paket (kode — nama) |
| --- | --- | --- |
| VER (otomatis) | Tim Penerima dan Verifikasi Berkas | Kartu pengajuan (`ver_cards`): 1 = Surat permohonan; 2 = Dokumen persiapan pembangunan aplikasi; 3 = Dokumen serah terima aplikasi |
| `KIUF-FUNGSI` | Sub Tim Uji Fungsi | `uji-fungsi` — Uji fungsi |
| `KIUF-INTEGRASI` | Sub Tim Uji Integrasi | `uji-integrasi` — Uji integrasi |
| `KIUF-BEBAN` | Sub Tim Uji Beban | `uji-beban` — Uji beban |
| `KIUF-KEAMANAN` | Sub Tim Uji Keamanan | `uji-keamanan` — Uji keamanan |
| `PSE` | Tim Pendaftaran PSE | `pse-registrasi` — Registrasi PSE |
| `IDS` | Tim Interoperabilitas Data dan Statistik | `ids-telaah` — Telaah kebutuhan data; `ids-akses` — Penyediaan akses data; `ids-integrasi` — Integrasi sistem |
| `INFRA-DEP` | Sub Tim Infrastruktur dan Deployment | `infra-subdomain` — Pembuatan subdomain; `infra-deploy` — Deployment dan hosting |
| `SANDI` | Tim Persandian dan Tanggap Insiden Siber | `sandi-insiden` — Penanganan insiden siber; `sandi-tte` — Sertifikat elektronik |

Daftar ini dari data contoh prototype. Perbarui bila tim menambah paket (lihat halaman Paket layanan tim).

## Format keluaran

```json
{
  "format": "portal-spbe/layanan-dinas",
  "format_version": 1,
  "service": { "name": "Nama layanan", "category": "Kategori", "description": "Deskripsi untuk OPD" },
  "verification_mode": "manual",
  "phases": [
    {
      "key": "f1",
      "name": "Nama fase",
      "opened_by": "submission",
      "ver_cards": [1],
      "result_label": "Nama hasil resmi",
      "stages": [
        { "key": "tahap_a", "team": "INFRA-DEP", "package": "infra-deploy", "name": "Deployment", "after": ["ver"] },
        { "key": "tahap_b", "team": "SANDI", "package": "sandi-tte", "name": "Sertifikat", "after": ["tahap_a"], "optional": true, "optional_hint": "Bila aplikasi butuh TTE" }
      ]
    }
  ]
}
```

Setelah JSON, tuliskan ringkasan alur dalam kalimat biasa dan daftar hal yang perlu dikonfirmasi ke tim (misalnya tim yang belum punya paket).
