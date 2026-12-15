<?php

namespace App\Models;

use App\Enums\Role;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;

/**
 * Akun pribadi dengan satu jenis akun (App\Enums\Role). Pegawai dinas bekerja lewat keanggotaan tim
 * (App\Models\TeamMembership); operator OPD terikat ke satu OPD.
 */
class User extends Authenticatable
{
    use Notifiable;

    protected $guarded = [];

    protected $hidden = ['password', 'remember_token'];

    protected function casts(): array
    {
        return [
            'password' => 'hashed',
            'role' => Role::class,
            'is_active' => 'boolean',
            'opd_id' => 'integer',
        ];
    }

    public function opd(): BelongsTo
    {
        return $this->belongsTo(Opd::class);
    }

    public function memberships(): HasMany
    {
        return $this->hasMany(TeamMembership::class);
    }

    public function hasRole(Role ...$roles): bool
    {
        return in_array($this->role, $roles, true);
    }

    public function isSuperadmin(): bool
    {
        return $this->role === Role::Superadmin;
    }

    /** Keanggotaan (dimuat sekali per objek, karena dipanggil berkali-kali saat memeriksa hak akses). */
    private function cachedMemberships()
    {
        if (! $this->relationLoaded('memberships')) {
            $this->load('memberships.team');
        }

        return $this->memberships;
    }

    /** ID tim/sub-tim tempat ia anggota: tahap dan paket unit ini yang ia kerjakan. */
    public function workTeamIds(): array
    {
        return $this->is_active ? $this->cachedMemberships()->where('role', 'anggota')->pluck('team_id')->values()->all() : [];
    }

    /** ID tim yang ia koordinasikan beserta seluruh sub-timnya (hanya pemantauan). */
    public function coordinatedTeamIds(): array
    {
        $ids = $this->cachedMemberships()->where('role', 'koordinator')->pluck('team_id')->all();

        return $ids ? array_values(array_unique(array_merge($ids, Team::whereIn('parent_id', $ids)->pluck('id')->all()))) : [];
    }

    /** ID tim yang pekerjaannya ia lihat: tempat ia anggota + yang ia koordinasikan. */
    public function teamScopeIds(): array
    {
        return array_values(array_unique(array_merge($this->workTeamIds(), $this->coordinatedTeamIds())));
    }

    /** Anggota Tim Penerima dan Verifikasi Berkas. */
    public function isVerifier(): bool
    {
        $ver = Team::verification();

        return $ver && in_array($ver->id, $this->workTeamIds(), true);
    }

    /** Anggota setidaknya satu tim/sub-tim layanan (bukan Tim Verifikasi). */
    public function isServiceTeamMember(): bool
    {
        return $this->cachedMemberships()->where('role', 'anggota')->contains(fn ($m) => $m->team?->kind !== 'verifikasi');
    }

    public function isWorker(): bool
    {
        return $this->role === Role::Pegawai && $this->workTeamIds() !== [];
    }

    public function isCoordinator(): bool
    {
        return $this->role === Role::Pegawai && $this->cachedMemberships()->where('role', 'koordinator')->isNotEmpty();
    }

    /** Tim pertama tempat ia anggota (pengirim bawaan pemberitahuan, dsb.). */
    public function primaryTeam(): ?Team
    {
        return $this->cachedMemberships()->where('role', 'anggota')->sortBy('id')->first()?->team;
    }

    /** Label singkat keanggotaan untuk tampilan, mis. "Anggota Sub Tim Uji Beban; Koordinator Tim Infrastruktur". */
    public function membershipLabel(): string
    {
        return $this->cachedMemberships()->sortBy(fn ($m) => [$m->role === 'koordinator' ? 0 : 1, $m->id])
            ->map(fn ($m) => TeamMembership::ROLES[$m->role].' '.$m->team?->name)->implode('; ');
    }

    /** Keterangan singkat di riwayat: tim pertama untuk pegawai dinas, selain itu jenis akunnya. */
    public function unitLabel(): string
    {
        if ($this->role !== Role::Pegawai) {
            return $this->role->label();
        }
        $m = $this->cachedMemberships()->sortBy(fn ($m) => [$m->role === 'anggota' ? 0 : 1, $m->id])->first();

        return $m ? ($m->role === 'koordinator' ? 'Koordinator ' : '').$m->team?->name : $this->role->label();
    }

    /** Lupakan keanggotaan yang sudah dimuat (dipakai setelah keanggotaan diubah). */
    public function forgetMemberships(): void
    {
        $this->unsetRelation('memberships');
    }
}
