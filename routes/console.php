<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

// Pengingat titik tunggu: OPD diingatkan membuka fase berikutnya; lewat batas waktu, Tim Verifikasi diberi tahu.
Artisan::command('portal:pengingat', function () {
    if (! \App\Models\FeatureSwitch::enabled('pengingat_titik_tunggu')) {
        $this->info('Sakelar pengingat_titik_tunggu nonaktif; tidak ada pengingat dikirim.');

        return;
    }
    $n = \App\Workflow\WaitReminders::run();
    $this->info("Pengingat ke OPD: {$n['reminded']}, lewat batas waktu: {$n['overdue']}.");
})->purpose('Kirim pengingat titik tunggu (jalankan harian)');

Schedule::command('portal:pengingat')->dailyAt('08:05');

// Migrasi bertahap item & kartu paket lama ke model tunggal Kebutuhan + Hasil kerja (docs/09 poin 8).
Artisan::command('portal:migrasi-tugas-tim', function () {
    $r = \App\Workflow\LegacyTaskMigrator::migrateAll();
    $this->info("Migrasi selesai: {$r['packages']} tugas tim diperbarui ({$r['items']} item katalog, {$r['cards']} isian kartu, {$r['outputs']} hasil OPD). Snapshot layanan terbit tidak diubah.");
})->purpose('Konversi item dan kartu paket lama ke model Kebutuhan + Hasil kerja (idempoten)');
