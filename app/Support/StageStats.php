<?php

namespace App\Support;

use App\Models\RequestStage;
use App\Models\ServiceRequest;
use Illuminate\Support\Facades\Cache;

/**
 * Perkiraan giliran dan batas "tertahan" per layanan/langkah (docs/14 §8):
 * - Rata-rata durasi per (service_id, stage_key) selama 90 hari terakhir, tanpa waktu menunggu OPD.
 * - Minimal 5 sampel; bila kurang, hanya menampilkan "n langkah lagi" tanpa perkiraan hari/tanggal.
 * - Batas tertahan: baca `stall_days` dari definisi langkah (atau definisi layanan), jatuh ke config('workflow.stalled_days').
 */
final class StageStats
{
    public const CACHE_KEY = 'portal_stage_stats_v1';

    public const MIN_SAMPLES = 5;

    /** Hitung ulang seluruh statistik durasi langkah 90 hari terakhir dan simpan ke cache harian. */
    public static function rebuild(): array
    {
        $rows = RequestStage::query()
            ->join('service_requests', 'service_requests.id', '=', 'request_stages.service_request_id')
            ->where('request_stages.status', 'done')
            ->whereNotNull('request_stages.started_at')
            ->whereNotNull('request_stages.completed_at')
            ->where('request_stages.completed_at', '>=', now()->subDays(90))
            ->get([
                'service_requests.service_id',
                'request_stages.stage_key',
                'request_stages.started_at',
                'request_stages.completed_at',
                'request_stages.opd_wait_seconds',
            ]);

        $grouped = [];
        foreach ($rows as $row) {
            $key = "{$row->service_id}:{$row->stage_key}";
            $start = \Carbon\Carbon::parse($row->started_at);
            $end = \Carbon\Carbon::parse($row->completed_at);
            $secs = max(0, $start->diffInSeconds($end, true) - (int) $row->opd_wait_seconds);
            $grouped[$key][] = $secs / 86400;
        }

        $stats = [];
        foreach ($grouped as $key => $durations) {
            $count = count($durations);
            $stats[$key] = [
                'count' => $count,
                'avg_days' => $count >= self::MIN_SAMPLES ? round(array_sum($durations) / $count, 1) : null,
            ];
        }

        Cache::put(self::CACHE_KEY, $stats, now()->addHours(26));

        return $stats;
    }

    /** Ambil statistik dari cache (atau bangun sekali bila belum ada). */
    public static function all(): array
    {
        return Cache::remember(self::CACHE_KEY, now()->addHours(26), fn () => self::rebuild());
    }

    /** Rata-rata hari untuk satu (service_id, stage_key), atau null bila sampel < MIN_SAMPLES. */
    public static function avgDays(int $serviceId, string $stageKey): ?float
    {
        $entry = self::all()["{$serviceId}:{$stageKey}"] ?? null;
        if (! $entry || ($entry['count'] ?? 0) < self::MIN_SAMPLES) {
            return null;
        }

        return $entry['avg_days'];
    }

    /**
     * Perkiraan giliran untuk tahap berstatus waiting:
     * hitung berapa langkah aktif/waiting di depannya pada permohonan yang sama;
     * bila semua langkah di depan punya ≥5 sampel, sertakan `estimate_days` & label "perkiraan".
     *
     * @return array{steps_ahead: int, estimate_days: float|null, label: string}
     */
    public static function estimateForWaiting(RequestStage $stage): array
    {
        $req = $stage->relationLoaded('request') ? $stage->request : $stage->request()->with('stages')->first();
        if (! $req) {
            return ['steps_ahead' => 0, 'estimate_days' => null, 'label' => 'Segera dimulai'];
        }
        $stages = $req->relationLoaded('stages') ? $req->stages : $req->stages()->get();
        $ahead = $stages->filter(fn (RequestStage $s) => $s->phase_key === $stage->phase_key
            && $s->id < $stage->id
            && in_array($s->status, ['ready', 'in_progress', 'waiting_opd', 'review', 'waiting'], true));

        $stepsAhead = max(1, $ahead->count());
        $totalDays = 0.0;
        $hasAll = $ahead->isNotEmpty();
        foreach ($ahead as $s) {
            $avg = self::avgDays($req->service_id, $s->stage_key);
            if ($avg === null) {
                $hasAll = false;
                break;
            }
            $totalDays += $avg;
        }

        $est = $hasAll ? max(0.5, round($totalDays, 1)) : null;
        $label = $est !== null
            ? "{$stepsAhead} langkah lagi · perkiraan ±{$est} hari"
            : "{$stepsAhead} langkah lagi";

        return ['steps_ahead' => $stepsAhead, 'estimate_days' => $est, 'label' => $label];
    }

    /**
     * Batas "tertahan" (dalam hari) untuk satu langkah pada permohonan:
     * cek `stall_days` pada definisi langkah di versi layanan, lalu `stall_days` tingkat definisi,
     * jatuh ke bawaan config('workflow.stalled_days', 3).
     */
    public static function stallDaysFor(ServiceRequest $r, ?RequestStage $stage = null): int
    {
        $default = (int) config('workflow.stalled_days', 3);
        $def = $r->version?->definition ?? [];

        if ($stage) {
            foreach ($def['phases'] ?? [] as $phase) {
                foreach (array_merge($phase['stages'] ?? [], $phase['gap_stages'] ?? []) as $s) {
                    if (($s['key'] ?? null) === $stage->stage_key && isset($s['stall_days']) && is_numeric($s['stall_days']) && (int) $s['stall_days'] > 0) {
                        return (int) $s['stall_days'];
                    }
                }
            }
        }

        if (isset($def['stall_days']) && is_numeric($def['stall_days']) && (int) $def['stall_days'] > 0) {
            return (int) $def['stall_days'];
        }

        return $default;
    }

    /** Apakah permohonan sudah melewati batas tertahan langkah aktifnya. */
    public static function isStalled(ServiceRequest $r): bool
    {
        if (in_array($r->status, array_merge(ServiceRequest::CLOSED, ['draft']), true)) {
            return false;
        }
        $active = $r->relationLoaded('stages')
            ? $r->stages->first(fn ($s) => $s->isActive())
            : $r->stages()->whereIn('status', ['ready', 'in_progress', 'review'])->first();

        // Tahap menunggu OPD tidak dihitung keterlambatan (docs/14 & docs/16).
        if ($active && $active->status === 'waiting_opd') {
            return false;
        }
        $limit = self::stallDaysFor($r, $active);
        $cutoff = now()->subDays($limit);
        $stageRef = $active?->updated_at;
        $reqRef = $r->updated_at;

        return ($stageRef !== null && $stageRef->lt($cutoff)) || ($reqRef !== null && $reqRef->lt($cutoff));
    }
}
