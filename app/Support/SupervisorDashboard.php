<?php

namespace App\Support;

use App\Models\Inquiry;
use App\Models\RequestStage;
use App\Models\Result;
use App\Models\ServiceRequest;
use App\Models\Team;
use App\Models\User;

/**
 * Presenter beranda pengawas "Ringkasan layanan SPBE" (docs/16 §8):
 * semua angka dihitung di server dan dibatasi lingkup pengawasan (docs/13).
 * Mendukung pemilih lingkup (Semua tim / per bidang sesuai lingkup sah pengguna).
 */
final class SupervisorDashboard
{
    public static function for(User $u, ?string $scopeFilter = null): ?array
    {
        if (! $u->isSupervisor()) {
            return null;
        }

        $allSupervisedIds = $u->supervisedTeamIds();
        $coordRootIds = $u->memberships()->where('role', 'koordinator')->pluck('team_id')->all();
        $coordAllIds = $u->coordinatedTeamIds();
        $baseScopeIds = array_values(array_unique(array_merge($allSupervisedIds, $coordAllIds)));

        // Daftar pilihan lingkup (hanya bidang yang berada di dalam lingkup sah pengguna).
        $allowedRoots = Team::with('children:id,parent_id,name')
            ->whereNull('parent_id')
            ->when(! $u->hasAllTeamSupervision(), fn ($q) => $q->where(fn ($w) => $w->whereIn('id', $baseScopeIds ?: [0])
                ->orWhereHas('children', fn ($c) => $c->whereIn('id', $baseScopeIds ?: [0]))))
            ->orderByRaw("kind = 'verifikasi' asc")
            ->orderBy('name')
            ->get();

        $availableBidangs = $allowedRoots->pluck('bidang')->filter()->unique()->sort()->values()->all();
        $activeScope = ($scopeFilter && in_array($scopeFilter, $availableBidangs, true)) ? $scopeFilter : 'all';

        // Tentukan ID tim efektif berdasarkan filter bidang yang dipilih (tetap di dalam lingkup sah).
        if ($activeScope !== 'all') {
            $filteredRoots = $allowedRoots->where('bidang', $activeScope);
            $effectiveTeamIds = $filteredRoots->flatMap(fn (Team $t) => array_merge([$t->id], $t->children->pluck('id')->all()))->unique()->values()->all();
            if (! $u->hasAllTeamSupervision()) {
                $effectiveTeamIds = array_values(array_intersect($effectiveTeamIds, $baseScopeIds));
            }
            $isUnrestricted = false;
        } else {
            $filteredRoots = $allowedRoots;
            $effectiveTeamIds = $baseScopeIds;
            $isUnrestricted = $u->hasAllTeamSupervision();
        }

        $scopeReq = function ($q) use ($isUnrestricted, $effectiveTeamIds) {
            $q->where('status', '!=', 'draft');
            if (! $isUnrestricted) {
                $q->whereHas('stages', fn ($s) => $s->whereIn('team_id', $effectiveTeamIds ?: [0])
                    ->orWhereHas('parts', fn ($p) => $p->whereIn('team_id', $effectiveTeamIds ?: [0])));
            }

            return $q;
        };

        $stalledDays = (int) config('workflow.stalled_days');
        $stalledCutoff = now()->subDays($stalledDays);

        // 4 kartu angka (KPI)
        $running = $scopeReq(ServiceRequest::query())->whereNotIn('status', ServiceRequest::CLOSED)->count();
        $done30Rows = $scopeReq(ServiceRequest::query())
            ->where('status', 'selesai')
            ->where('completed_at', '>=', now()->subDays(30))
            ->get(['id', 'submitted_at', 'completed_at']);
        $avgWorkDays = null;
        if ($done30Rows->isNotEmpty()) {
            $totalDays = $done30Rows->sum(fn ($r) => $r->submitted_at && $r->completed_at ? $r->submitted_at->diffInSeconds($r->completed_at, true) / 86400 : 1);
            $avgWorkDays = round($totalDays / $done30Rows->count(), 1);
        }
        $waitingOpd = ServiceRequest::scopeWaitingOpd($scopeReq(ServiceRequest::query()))->count();

        $activeCandidates = $scopeReq(ServiceRequest::with(['service', 'opd', 'phases', 'stages.team', 'version']))
            ->whereNotIn('status', ServiceRequest::CLOSED)
            ->oldest('updated_at')
            ->get()
            ->filter(fn (ServiceRequest $r) => StageStats::isStalled($r))
            ->values();

        $stalledCount = $activeCandidates->count();
        $attention = $activeCandidates->take(12)->map(function (ServiceRequest $r) use ($u) {
            $active = $r->stages->first(fn ($s) => $s->isActive());
            $limit = StageStats::stallDaysFor($r, $active);

            return [
                'id' => $r->id,
                'ticket_no' => $r->ticket_no,
                'title' => $r->title,
                'service' => $r->service->name,
                'opd' => $r->opd->short ?: $r->opd->name,
                'team' => $active?->team?->name ?? 'Tim Verifikasi',
                'stage' => $active?->name ?? $r->statusLabel(),
                'days_stalled' => max(1, (int) ($active?->updated_at ?? $r->updated_at)->diffInDays(now())),
                'stall_limit' => $limit,
                'can_inquire' => Access::canInquire($u, $r),
                'inquiry_teams' => Access::inquirableTeamsFor($u, $r),
            ];
        })->values()->all();

        // Grafik 1: Permohonan masuk per minggu (8 minggu terakhir) dalam lingkup.
        $weeklyIncoming = [];
        $eightWeeksAgo = now()->startOfWeek()->subWeeks(7);
        $recentSubmitted = $scopeReq(ServiceRequest::query())
            ->where('submitted_at', '>=', $eightWeeksAgo)
            ->get(['submitted_at']);
        for ($i = 7; $i >= 0; $i--) {
            $start = now()->startOfWeek()->subWeeks($i);
            $end = (clone $start)->endOfWeek();
            $weeklyIncoming[] = [
                'label' => $start->locale('id')->translatedFormat('j M'),
                'count' => $recentSubmitted->filter(fn ($r) => $r->submitted_at && $r->submitted_at->betweenIncluded($start, $end))->count(),
            ];
        }

        // Grafik 2: Beban per tim (langkah aktif, tertahan, menunggu) dalam lingkup; tim koordinator di atas.
        $stageAgg = RequestStage::query()
            ->selectRaw('team_id, status, updated_at')
            ->whereIn('status', ['ready', 'in_progress', 'review', 'waiting'])
            ->whereHas('request', fn ($r) => $r->whereNotIn('status', ServiceRequest::CLOSED))
            ->when(! $isUnrestricted, fn ($q) => $q->whereIn('team_id', $effectiveTeamIds ?: [0]))
            ->get();

        $loadByTeam = [];
        foreach ($stageAgg as $st) {
            $tid = $st->team_id;
            $loadByTeam[$tid] ??= ['active' => 0, 'stalled' => 0, 'waiting' => 0];
            if ($st->status === 'waiting') {
                $loadByTeam[$tid]['waiting']++;
            } else {
                $loadByTeam[$tid]['active']++;
                if ($st->updated_at && $st->updated_at->lt($stalledCutoff)) {
                    $loadByTeam[$tid]['stalled']++;
                }
            }
        }

        $teamLoad = $filteredRoots->map(function (Team $t) use ($loadByTeam, $coordRootIds, $effectiveTeamIds, $isUnrestricted) {
            $ids = array_merge([$t->id], $t->children->pluck('id')->all());
            if (! $isUnrestricted && ! in_array($t->id, $effectiveTeamIds, true)) {
                $ids = array_values(array_intersect($ids, $effectiveTeamIds));
            }
            $active = $stalled = $waiting = 0;
            foreach ($ids as $id) {
                $active += $loadByTeam[$id]['active'] ?? 0;
                $stalled += $loadByTeam[$id]['stalled'] ?? 0;
                $waiting += $loadByTeam[$id]['waiting'] ?? 0;
            }

            return [
                'id' => $t->id, 'name' => $t->name, 'code' => $t->code, 'color' => $t->color, 'bidang' => $t->bidang,
                'active' => $active, 'stalled' => $stalled, 'waiting' => $waiting,
                'is_mine' => in_array($t->id, $coordRootIds, true),
            ];
        })->sortBy(fn ($row) => [$row['is_mine'] ? 0 : 1, $row['name']])->values()->all();

        // Pertanyaan dan teguran pengawas (dengan status dijawab).
        $inquiries = Inquiry::with(['request', 'team'])
            ->where('from_user_id', $u->id)
            ->latest()->limit(6)->get()
            ->map(fn ($q) => [
                'id' => $q->id, 'kind' => $q->kind, 'message' => $q->message,
                'team' => $q->team?->name ?? 'Tim Verifikasi',
                'answered' => (bool) $q->answer,
                'request' => ['id' => $q->request->id, 'ticket_no' => $q->request->ticket_no, 'title' => $q->request->title],
                'created_at' => $q->created_at->toIso8601String(),
            ])->values()->all();

        // Layanan paling banyak diminta (30 hari terakhir dalam lingkup).
        $topServices = $scopeReq(ServiceRequest::with('service:id,name,code'))
            ->where('submitted_at', '>=', now()->subDays(30))
            ->get(['service_id'])
            ->groupBy('service_id')
            ->map(fn ($rows) => ['name' => $rows->first()->service->name, 'count' => $rows->count()])
            ->sortByDesc('count')->take(5)->values()->all();

        // Hasil akhir terbaru dalam lingkup.
        $recentResults = Result::with(['request.opd', 'request.service'])
            ->whereHas('request', fn ($q) => $scopeReq($q))
            ->latest()->limit(5)->get()
            ->map(fn ($res) => [
                'id' => $res->id, 'title' => $res->title,
                'request' => ['id' => $res->request->id, 'ticket_no' => $res->request->ticket_no, 'opd' => $res->request->opd->short ?: $res->request->opd->name],
                'created_at' => $res->created_at->toIso8601String(),
            ])->values()->all();

        $scopeOptions = [['value' => 'all', 'label' => $u->hasAllTeamSupervision() ? 'Semua tim' : ($u->supervisionLabel() ?: 'Semua lingkup')]];
        if (count($availableBidangs) > 1) {
            foreach ($availableBidangs as $b) {
                $scopeOptions[] = ['value' => $b, 'label' => "Bidang {$b}"];
            }
        }

        $teamCount = $isUnrestricted ? Team::count() : count($effectiveTeamIds);
        $label = $activeScope !== 'all'
            ? "Bidang {$activeScope} · {$teamCount} tim"
            : ($u->hasAllTeamSupervision() ? "Semua tim · {$teamCount} tim" : ($u->supervisionLabel() ?: 'Pengawasan')." · {$teamCount} tim");

        return [
            'label' => $label,
            'active_scope' => $activeScope,
            'scope_options' => $scopeOptions,
            'updated_at' => now()->toIso8601String(),
            'kpis' => [
                'running' => $running,
                'done_30d' => $done30Rows->count(),
                'avg_work_days' => $avgWorkDays,
                'stalled' => $stalledCount,
                'waiting_opd' => $waitingOpd,
            ],
            'attention' => $attention,
            'weekly_incoming' => $weeklyIncoming,
            'team_load' => $teamLoad,
            'inquiries' => $inquiries,
            'top_services' => $topServices,
            'recent_results' => $recentResults,
        ];
    }
}
