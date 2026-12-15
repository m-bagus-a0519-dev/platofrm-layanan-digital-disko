# Mesin alur

## Definisi layanan dinas

Disimpan di `service_versions.definition` (JSON). Mode kolom dan editor diagram sama-sama menulis bentuk ini. Posisi kotak editor diagram
disimpan terpisah di `service_versions.layout` dan tidak memengaruhi jalannya alur.

```json
{
  "verification_mode": "manual",
  "phases": [
    {
      "key": "f1", "name": "Pertimbangan teknis", "opened_by": "submission",
      "ver_cards": [1, 2],
      "result_label": "Surat pertimbangan teknis",
      "on_complete": { "inventory_status": "Pengembangan" },
      "stages": [
        { "key": "telaah_data", "team": "IDS", "package": "ids-telaah", "name": "Telaah kebutuhan data", "after": ["@start"] }
      ],
      "gap_stages": [
        { "key": "akses_data", "team": "IDS", "package": "ids-akses", "name": "Penyediaan akses data", "optional": true, "optional_hint": "Bila ada data yang disetujui." }
      ]
    },
    {
      "key": "f2", "name": "Serah terima dan pengujian", "opened_by": "opd",
      "opening_card": { "title": "Ajukan serah terima", "description": "..." },
      "stages": [ { "key": "uji_fungsi", "team": "KIUF-FUNGSI", "package": "uji-fungsi", "name": "Uji fungsi" } ]
    }
  ]
}
```

| Kunci | Arti |
| --- | --- |
| `verification_mode` | `manual` = Tim Verifikasi memeriksa dulu; `auto` = diloloskan otomatis (darurat), semua tahap opsional dijalankan |
| `opened_by` | Fase pertama `submission`; fase berikutnya `opd` (lewat kartu pembuka) atau `auto` (bila fase sebelumnya selesai) |
| `ver_cards` | (bentuk lama) ID kartu paket Tim Verifikasi yang dipakai fase itu; gantinya `service_cards` |
| `service_cards` | Kartu layanan fase itu: `{key, title, description, components}`. Komponen kartu layanan boleh punya `recipients`, `verify`, `verify_hint`, `secret`, `field`. Tidak boleh di fase `auto` |
| `closing` | `verification` (bawaan: Tim Verifikasi mengonsolidasi) atau `team` (fase selesai begitu tahap tim selesai; pesan tim ke OPD menjadi isi hasil) |
| `wait` | Titik tunggu fase yang dibuka OPD: `remind_days` (pengingat ke OPD), `deadline_days` (Tim Verifikasi diberi tahu, bisa menutup "tidak dilanjutkan"). Bawaan di `config/workflow.php` → `wait` |
| (komponen) `show_if`, `table` | Isian bersyarat `{"key", "value"}`; tabel isian berulang dengan `columns` dan `max_rows` |
| (fase) verifikasi | Berjalan hanya bila ada isian `verify`, `ver_cards`, atau tahap opsional tanpa `optional_field`; selain itu dilewati otomatis |
| `optional_field` (tahap) | `"kartu.isian"`: tahap opsional mengikuti jawaban ya/tidak di kartu layanan (pilihan awal klasifikasi; darurat langsung dipakai) |
| `items` | ID item paket yang ditawarkan ke OPD di fase itu (pengajuan atau kartu pembuka). Tanpa kunci ini: semua item saat pengajuan |
| `after` | `["ver"]` (bawaan) = setelah verifikasi; `["@start"]` = saat fase dibuka; `["a","b"]` = menunggu semua tahap itu |
| `optional` + `optional_hint` | Dipilih Tim Verifikasi saat klasifikasi. Tahap jeda opsional berjalan bila ada item yang disetujui |
| `gap_stages` | Tahap masa jeda: berjalan setelah fase selesai, tidak menahan fase berikutnya |
| `on_complete.inventory_status` | Aksi otomatis ke Inventaris SPBE (sakelar `aksi_inventaris`) |

Verifikasi (`{fase}.ver`) dan Konsolidasi (`{fase}.kons`) ditambahkan otomatis. Konsolidasi menunggu semua tahap fase itu.

## Status

**Permohonan**: `draft → verifikasi ⇄ perbaikan → diproses → (jeda → verifikasi …) → selesai`; atau `ditolak` / `dibatalkan`.

**Tahap**:

```
waiting ──syarat terpenuhi──▶ ready ──Mulai──▶ in_progress ──Selesai──▶ done
   │                                         ⇅ kartu permintaan OPD
   └─opsional tidak dipilih─▶ skipped         waiting_opd
                                              in_progress ⇄ review (ditinjau ulang)
apa pun ──batal/tolak──▶ stopped
```

Tahap opsional menunggu klasifikasi (verifikasi fase itu selesai). Tahap tidak bisa diselesaikan bila kartu permintaannya masih terbuka.

## Tabel

| Tabel | Isi |
| --- | --- |
| `teams` | Tim dan sub-tim (`parent_id`), `kind` verifikasi/layanan |
| `packages`, `package_items`, `cards`, `document_templates` | Katalog tim. Template versi baru = baris baru; kartu yang sudah tampil tetap menunjuk versi lama |
| `services`, `service_versions` | Layanan dinas dan definisinya (draf/terbit/arsip) |
| `service_requests` | Permohonan; `service_version_id` mengunci versi |
| `request_phases`, `request_stages` | Keadaan fase dan tahap. Tahap fase berikutnya dibuat saat fase itu disiapkan |
| `request_items` | Item pilihan OPD + keputusan per item |
| `card_instances`, `attachments` | Kartu yang tampil ke OPD (salinan komponen saat tampil) dan berkas |
| `results` | Hasil resmi per fase; `replaced_by` = diganti hasil terbitan ulang |
| `stage_outputs` | Keluaran tahap tim (berkas/tautan); `official` = lampiran hasil resmi, `result_id` = hasil yang memuatnya |
| `activities` | Riwayat permohonan sekaligus jejak audit (`internal` tidak tampil ke OPD) |
| `inquiries` | Pertanyaan/teguran pimpinan |
| `feature_switches` | Sakelar fitur: active / inactive / idea (bank ide) |
| `catalog_apps` | Katalog dari Inventaris SPBE v4 (135 aplikasi) |
