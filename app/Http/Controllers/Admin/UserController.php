<?php

namespace App\Http\Controllers\Admin;

use App\Enums\Role;
use App\Http\Controllers\Controller;
use App\Models\Activity;
use App\Models\Opd;
use App\Models\RequestStage;
use App\Models\SupervisionScope;
use App\Models\Team;
use App\Models\TeamMembership;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

/**
 * Pengelolaan akun pribadi dan keanggotaan timnya: maksimal dua superadmin, superadmin terakhir terlindungi,
 * admin website tidak bisa membuat atau mengubah superadmin. Keanggotaan hanya untuk pegawai dinas.
 */
class UserController extends Controller
{
    public function index(Request $request)
    {
        $q = User::with(['memberships.team', 'supervisionScopes.team', 'opd'])->orderBy('role')->orderBy('name');
        if ($s = $request->input('q')) {
            $q->where(fn ($w) => $w->where('name', 'like', "%{$s}%")->orWhere('email', 'like', "%{$s}%"));
        }
        if ($role = $request->input('role')) {
            $q->where('role', $role);
        }
        if ($team = $request->input('team')) {
            $q->whereHas('memberships', fn ($m) => $m->where('team_id', $team));
        }

        return Inertia::render('Admin/Users', [
            'users' => $q->get()->map(function ($u) {
                $scopes = $u->supervisionScopes;
                $mode = $scopes->isEmpty() ? 'none' : ($scopes->contains('all_teams', true) ? 'all' : 'custom');

                return [
                    'id' => $u->id, 'name' => $u->name, 'email' => $u->email, 'role' => $u->role->value, 'role_label' => $u->role->label(),
                    'title' => $u->title, 'opd_id' => $u->opd_id, 'is_active' => $u->is_active,
                    'memberships' => $u->memberships->sortBy('id')->map(fn ($m) => ['team_id' => $m->team_id, 'role' => $m->role])->values(),
                    'supervision_mode' => $mode,
                    'supervision_bidangs' => $scopes->pluck('bidang')->filter()->unique()->values()->all(),
                    'supervision_team_ids' => $scopes->pluck('team_id')->filter()->unique()->values()->all(),
                    'supervision_label' => $u->role === Role::Pegawai ? ($u->supervisionLabel() ?: null) : null,
                    'unit' => $u->opd?->name ?? ($u->membershipLabel() ?: null),
                ];
            }),
            'roles' => collect(Role::cases())->map(fn ($r) => ['value' => $r->value, 'label' => $r->label()]),
            'teams' => Team::with('parent')->orderBy('parent_id')->orderBy('name')->get()->map(fn ($t) => ['id' => $t->id, 'name' => $t->name, 'full_name' => $t->fullName(), 'kind' => $t->kind, 'bidang' => $t->effectiveBidang()]),
            'bidangs' => Team::whereNull('parent_id')->whereNotNull('bidang')->distinct()->orderBy('bidang')->pluck('bidang')->values(),
            'opds' => Opd::orderBy('name')->get(['id', 'name']),
            'filters' => $request->only('q', 'role', 'team'),
        ]);
    }

    public function store(Request $request)
    {
        $d = $this->validated($request);
        $memberships = $d['memberships'];
        $supervision = $d['supervision'];
        unset($d['memberships'], $d['supervision']);
        $u = DB::transaction(function () use ($d, $memberships, $supervision, $request) {
            $u = User::create($d + ['password' => $request->input('password') ?: 'password']);
            $this->syncMemberships($u, $memberships);
            $this->syncSupervisionScopes($u, $supervision);

            return $u;
        });
        $extra = array_filter([
            $u->membershipLabel() ? "keanggotaan: {$u->membershipLabel()}" : null,
            $u->role === Role::Pegawai && $u->supervisionLabel() ? "lingkup pengawasan: {$u->supervisionLabel()}" : null,
        ]);
        Activity::log(null, 'user_created', "Akun {$u->email} ({$u->role->label()}) dibuat".($extra ? ' ('.implode('; ', $extra).')' : '').'.', true);

        return back()->with('success', 'Akun dibuat.');
    }

    public function update(Request $request, User $user)
    {
        $d = $this->validated($request, $user);
        if ($user->isSuperadmin() && ! $request->user()->isSuperadmin()) {
            throw ValidationException::withMessages(['role' => 'Hanya superadmin yang bisa mengubah akun superadmin.']);
        }
        // UA-4: akun sendiri tidak bisa dinonaktifkan atau diturunkan jenisnya dari sini.
        if ($user->is($request->user()) && (! ($d['is_active'] ?? true) || $d['role'] !== $user->role->value)) {
            throw ValidationException::withMessages(['is_active' => 'Anda tidak bisa menonaktifkan atau mengubah jenis akun Anda sendiri.']);
        }
        if ($user->isSuperadmin() && ($d['role'] !== 'superadmin' || ! ($d['is_active'] ?? true)) && User::where('role', 'superadmin')->where('is_active', true)->count() <= 1) {
            return back()->with('error', 'Superadmin terakhir tidak bisa diubah atau dinonaktifkan.');
        }
        if ($request->filled('password')) {
            $d['password'] = $request->input('password');
        }
        $memberships = $d['memberships'];
        $supervision = $d['supervision'];
        unset($d['memberships'], $d['supervision']);
        $before = $user->membershipLabel();
        $beforeScope = $user->role === Role::Pegawai ? $user->supervisionLabel() : '';
        $changes = $this->describeChanges($user, $d);
        DB::transaction(function () use ($user, $d, $memberships, $supervision) {
            $user->update($d);
            $this->syncMemberships($user, $memberships);
            $this->syncSupervisionScopes($user, $supervision);
        });
        $user->forgetMemberships();
        $user->forgetSupervisionScopes();
        $after = $user->membershipLabel();
        if ($before !== $after) {
            $changes[] = 'keanggotaan: '.($before ?: 'tidak ada').' → '.($after ?: 'tidak ada');
        }
        $afterScope = $user->role === Role::Pegawai ? $user->supervisionLabel() : '';
        if ($beforeScope !== $afterScope) {
            $changes[] = 'lingkup pengawasan: '.($beforeScope ?: 'tidak ada').' → '.($afterScope ?: 'tidak ada');
        }
        Activity::log(null, 'user_updated', "Akun {$user->email} diperbarui".($changes ? ': '.implode('; ', $changes) : '').'.', true);
        // UA-5: tahap yang masih dipegang orang ini di tim yang tidak lagi ia ikuti perlu dialihkan.
        $held = RequestStage::with('request')->where('assignee_id', $user->id)->whereIn('status', ['in_progress', 'waiting_opd', 'review'])
            ->get()->filter(fn ($s) => ! $user->is_active || ! in_array($s->team_id, $user->workTeamIds()));

        return back()->with('success', 'Akun diperbarui.'.($held->isNotEmpty()
            ? ' Perhatian: ia masih memegang '.$held->count().' tahap ('.$held->map(fn ($s) => "{$s->request->ticket_no} {$s->name}")->implode(', ').'). Minta timnya menekan Alihkan.'
            : ''));
    }

    /** Ringkasan perubahan untuk jejak audit (UA-13): nama, email, jenis, status aktif, OPD, kata sandi. */
    private function describeChanges(User $user, array $d): array
    {
        $out = [];
        foreach (['name' => 'nama', 'email' => 'email', 'title' => 'jabatan'] as $k => $label) {
            if (array_key_exists($k, $d) && $d[$k] !== $user->{$k}) {
                $out[] = "{$label}: {$user->{$k}} → {$d[$k]}";
            }
        }
        if ($d['role'] !== $user->role->value) {
            $out[] = 'jenis: '.$user->role->label().' → '.Role::from($d['role'])->label();
        }
        if (($d['is_active'] ?? true) !== $user->is_active) {
            $out[] = ($d['is_active'] ?? true) ? 'diaktifkan' : 'dinonaktifkan';
        }
        if (($d['opd_id'] ?? null) != $user->opd_id) {
            $out[] = 'OPD diubah';
        }
        if (! empty($d['password'])) {
            $out[] = 'kata sandi diganti';
        }

        return $out;
    }

    private function validated(Request $request, ?User $user = null): array
    {
        // UA-1: email disimpan huruf kecil sehingga unik tanpa peka huruf besar-kecil.
        $request->merge(['email' => mb_strtolower(trim((string) $request->input('email')))]);
        $d = $request->validate([
            'name' => 'required|string|max:200',
            'email' => ['required', 'email', Rule::unique('users')->ignore($user?->id)],
            'role' => ['required', Rule::enum(Role::class)],
            'title' => 'nullable|string|max:200',
            'opd_id' => 'nullable|required_if:role,opd|exists:opds,id',
            'memberships' => 'array|max:10',
            'memberships.*.team_id' => 'required|distinct|exists:teams,id',
            'memberships.*.role' => ['required', Rule::in(array_keys(TeamMembership::ROLES))],
            'supervision_mode' => 'nullable|in:none,all,custom',
            'supervision_bidangs' => 'array',
            'supervision_bidangs.*' => 'string|max:60',
            'supervision_team_ids' => 'array',
            'supervision_team_ids.*' => 'integer|exists:teams,id',
            'is_active' => 'boolean',
            'password' => 'nullable|string|min:8',
        ], ['opd_id.required_if' => 'Pilih OPD untuk operator.', 'memberships.*.team_id.distinct' => 'Tim yang sama dipilih dua kali.']);
        unset($d['password']);
        $role = Role::from($d['role']);
        // UA-2/UA-3: pesan di formulir (bukan halaman galat), dan hanya superadmin aktif yang dihitung.
        if ($role === Role::Superadmin && ($d['is_active'] ?? true) && User::where('role', 'superadmin')->where('is_active', true)->where('id', '!=', $user?->id)->count() >= 2) {
            throw ValidationException::withMessages(['role' => 'Superadmin aktif paling banyak 2 akun.']);
        }
        // Keanggotaan tim dan lingkup pengawasan hanya untuk pegawai dinas.
        $d['memberships'] = $role === Role::Pegawai ? array_values($d['memberships'] ?? []) : [];
        $mode = $role === Role::Pegawai ? ($d['supervision_mode'] ?? 'none') : 'none';
        $d['supervision'] = [
            'mode' => $mode,
            'bidangs' => $mode === 'custom' ? array_values(array_unique(array_filter(array_map('trim', $d['supervision_bidangs'] ?? [])))) : [],
            'team_ids' => $mode === 'custom' ? array_values(array_unique(array_map('intval', $d['supervision_team_ids'] ?? []))) : [],
        ];
        unset($d['supervision_mode'], $d['supervision_bidangs'], $d['supervision_team_ids']);
        if ($role !== Role::Opd) {
            $d['opd_id'] = null;
        }
        if ($request->user()->role === Role::AdminWeb && $role === Role::Superadmin) {
            throw ValidationException::withMessages(['role' => 'Hanya superadmin yang bisa membuat atau mengubah superadmin.']);
        }

        return $d;
    }

    /** Samakan keanggotaan dengan isian formulir; tanda pengelola paket dipertahankan untuk keanggotaan yang tetap. */
    private function syncMemberships(User $u, array $rows): void
    {
        $keep = [];
        foreach ($rows as $row) {
            $m = TeamMembership::firstOrNew(['user_id' => $u->id, 'team_id' => (int) $row['team_id']]);
            $m->role = $row['role'];
            if ($m->role !== 'anggota') {
                $m->is_package_manager = false;
            }
            $m->save();
            $keep[] = $m->id;
        }
        TeamMembership::where('user_id', $u->id)->whereNotIn('id', $keep ?: [0])->delete();
    }

    /** Samakan baris supervision_scopes dengan pilihan formulir akun. */
    private function syncSupervisionScopes(User $u, array $cfg): void
    {
        SupervisionScope::where('user_id', $u->id)->delete();
        if (($cfg['mode'] ?? 'none') === 'all') {
            SupervisionScope::create(['user_id' => $u->id, 'all_teams' => true]);

            return;
        }
        if (($cfg['mode'] ?? 'none') !== 'custom') {
            return;
        }
        foreach ($cfg['bidangs'] ?? [] as $bidang) {
            SupervisionScope::create(['user_id' => $u->id, 'bidang' => $bidang]);
        }
        foreach ($cfg['team_ids'] ?? [] as $teamId) {
            SupervisionScope::create(['user_id' => $u->id, 'team_id' => $teamId]);
        }
    }
}
