<?php

namespace App\Support;

use App\Models\Inquiry;
use App\Models\RequestStage;
use App\Models\ServiceRequest;
use App\Models\Team;
use App\Models\User;

/**
 * Menyusun data bagian Pengawasan di beranda internal (Pimpinan dan Pegawai dengan lingkup pengawasan):
 * label lingkup, permohonan lama tidak bergerak, pertanyaan/teguran yang belum dijawab, dan ringkasan beban per tim.
 */
final class SupervisionDashboard
{
    /** @param array<int, array{active?: int, waiting?: int}> $loadByTeam */
    public static function for(User $u, array $loadByTeam): ?array
    {
        if (! $u->isSupervisor()) {
            return null;
        }

        $supervisedIds = $u->supervisedTeamIds();
        $coordRootIds = $u->memberships()->where('role', 'koordinator')->pluck('team_id')->all();
        $coordAllIds = $u->coordinatedTeamIds();
        $allScopeIds = array_values(array_unique(array_merge($supervisedIds, $coordAllIds)));

        $teamCount = count($supervisedIds);
        $baseLabel = $u->supervisionLabel() ?: 'Pengawasan';
        $label = $u->hasAllTeamSupervision()
            ? "Semua tim · {$teamCount} tim"
            : "{$baseLabel} · {$teamCount} tim";

        // Permohonan lama tidak bergerak dalam lingkup pengawasan (termasuk tim yang dikoordinasikan).
        $stalledQuery = ServiceRequest::with(['service', 'opd', 'phases', 'stages.team', 'version'])
            ->whereNotIn('status', array_merge(ServiceRequest::CLOSED, ['draft']))
            ->where('updated_at', '<', now()->subDays(config('workflow.stalled_days')));

        if (! $u->hasAllTeamSupervision()) {
            $stalledQuery->whereHas('stages', fn ($s) => $s->whereIn('team_id', $allScopeIds ?: [0])
                ->orWhereHas('parts', fn ($p) => $p->whereIn('team_id', $allScopeIds ?: [0])));
        }

        $stalled = $stalledQuery->oldest('updated_at')->limit(8)->get()
            ->map(fn ($r) => RequestPresenter::summary($r) + [
                'can_inquire' => Access::canInquire($u, $r),
                'inquiry_teams' => Access::inquirableTeamsFor($u, $r),
            ])->values()->all();

        // Pertanyaan/teguran yang dikirim pengawas ini dan belum dijawab.
        $inquiries = Inquiry::with(['request', 'team'])
            ->whereNull('answer')
            ->where('from_user_id', $u->id)
            ->latest()->limit(8)->get()
            ->map(fn ($q) => [
                'id' => $q->id, 'kind' => $q->kind, 'message' => $q->message,
                'team' => $q->team?->name ?? 'Tim Verifikasi',
                'request' => ['id' => $q->request->id, 'ticket_no' => $q->request->ticket_no, 'title' => $q->request->title],
                'created_at' => $q->created_at->toIso8601String(),
            ])->values()->all();

        // Ringkasan beban per tim induk dalam lingkup; tim yang dikoordinasikan ditandai "Tim Anda" di urutan teratas (tidak ganda).
        $roots = Team::with('children:id,parent_id,name')
            ->whereNull('parent_id')
            ->when(! $u->hasAllTeamSupervision(), fn ($q) => $q->where(fn ($w) => $w->whereIn('id', $allScopeIds ?: [0])
                ->orWhereHas('children', fn ($c) => $c->whereIn('id', $allScopeIds ?: [0]))))
            ->orderByRaw("kind = 'verifikasi' asc")
            ->orderBy('name')
            ->get();

        $teams = $roots->map(function (Team $t) use ($loadByTeam, $coordRootIds, $allScopeIds, $u) {
            $childIds = $t->children->pluck('id')->all();
            $ids = array_merge([$t->id], $childIds);
            if (! $u->hasAllTeamSupervision() && ! in_array($t->id, $allScopeIds, true)) {
                $ids = array_values(array_intersect($ids, $allScopeIds));
            }
            $active = $waiting = 0;
            foreach ($ids as $id) {
                $active += $loadByTeam[$id]['active'] ?? 0;
                $waiting += $loadByTeam[$id]['waiting'] ?? 0;
            }
            $isMine = in_array($t->id, $coordRootIds, true);

            return [
                'id' => $t->id, 'name' => $t->name, 'code' => $t->code, 'color' => $t->color, 'bidang' => $t->bidang,
                'active' => $active, 'waiting' => $waiting, 'is_mine' => $isMine,
            ];
        })->sortBy(fn ($row) => [$row['is_mine'] ? 0 : 1, $row['name']])->values()->all();

        return [
            'label' => $label,
            'all_teams' => $u->hasAllTeamSupervision(),
            'stalled' => $stalled,
            'inquiries' => $inquiries,
            'teams' => $teams,
        ];
    }
}
