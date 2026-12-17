<?php

namespace App\Support;

use App\Enums\Role;
use App\Modules\Menu;
use App\Models\Package;
use App\Models\RequestStage;
use App\Models\ServiceRequest;
use App\Models\TeamMembership;
use App\Models\User;

/**
 * Aturan hak akses di satu tempat. Dipakai controller dan presenter.
 * Superadmin bisa bertindak atas semua tahap internal (intervensi), tetapi tidak sebagai OPD.
 */
class Access
{
    public static function canView(User $u, ServiceRequest $r): bool
    {
        return ServiceRequest::visibleTo($u)->whereKey($r->id)->exists();
    }

    public static function canActOnStage(User $u, RequestStage $s): bool
    {
        // Langkah cabang OPD hanya diselesaikan oleh OPD pemohon lewat formulirnya (docs/09 poin 1).
        if ($s->type === 'opd') {
            return false;
        }
        if ($u->isSuperadmin()) {
            return true;
        }
        if (in_array($s->type, ['verification', 'consolidation'], true)) {
            return $u->isVerifier();
        }

        // Hanya anggota unit tahap itu; koordinator memantau, tidak mengerjakan. Tugas yang dibagi ke sub-tim juga
        // dikerjakan anggota sub-timnya (penunjukan penanda, bukan kunci).
        $work = $u->workTeamIds();
        if (in_array($s->team_id, $work, true)) {
            return true;
        }

        return $work !== [] && $s->parts()->whereIn('team_id', $work)->exists();
    }

    /** Menunjuk orang dan melewati bagian: koordinator tim tahap (atau tim induknya); superadmin mewakili. */
    public static function canCoordinateStage(User $u, RequestStage $s): bool
    {
        return $s->type === 'team' && ($u->isSuperadmin() || in_array($s->team_id, $u->coordinatedTeamIds(), true));
    }

    public static function isOpdOf(User $u, ServiceRequest $r): bool
    {
        return $u->role === Role::Opd && $u->opd_id === $r->opd_id;
    }

    public static function canInquire(User $u): bool
    {
        return $u->hasRole(Role::Pimpinan, Role::Superadmin) || $u->isCoordinator();
    }

    /**
     * Mengubah paket/tugas tim: anggota unit pemilik (atau pengelola yang ditunjuk koordinator),
     * admin website (atas nama tim, tercatat di audit — docs/09 poin 6), dan superadmin.
     */
    public static function canManagePackage(User $u, Package $p): bool
    {
        if ($u->hasRole(Role::Superadmin, Role::AdminWeb)) {
            return true;
        }
        if (! in_array($p->team_id, $u->workTeamIds(), true)) {
            return false;
        }
        $managers = TeamMembership::where('team_id', $p->team_id)->where('role', 'anggota')->where('is_package_manager', true)->pluck('user_id');

        return $managers->isEmpty() || $managers->contains($u->id);
    }

    /** Melihat paket (tanpa mengubah): semua peran internal yang menyusun atau mengerjakan layanan. */
    public static function canViewPackage(User $u, Package $p): bool
    {
        return $u->hasRole(Role::Superadmin, Role::AdminWeb, Role::Pimpinan) || in_array($p->team_id, $u->teamScopeIds(), true);
    }

    public static function canBuildServices(User $u): bool
    {
        return $u->hasRole(Role::Superadmin, Role::AdminWeb);
    }

    /** Menu yang tampil di sidebar. */
    public static function nav(User $u): array
    {
        $r = $u->role;
        $items = [['key' => 'beranda', 'label' => 'Beranda', 'href' => '/beranda', 'icon' => 'home']];
        if ($r === Role::Opd) {
            return array_merge($items, [
                ['key' => 'layanan', 'label' => 'Katalog layanan', 'href' => '/layanan', 'icon' => 'layout-grid'],
                ['key' => 'permohonan', 'label' => 'Permohonan saya', 'href' => '/permohonan', 'icon' => 'inbox'],
                ['key' => 'pemberitahuan', 'label' => 'Pemberitahuan', 'href' => '/pemberitahuan', 'icon' => 'megaphone'],
            ]);
        }
        $items[] = ['key' => 'permohonan', 'label' => $u->isWorker() ? 'Antrean kerja' : 'Permohonan', 'href' => '/permohonan', 'icon' => 'inbox'];
        $items[] = ['key' => 'pemberitahuan', 'label' => 'Pemberitahuan ke OPD', 'href' => '/pemberitahuan', 'icon' => 'megaphone'];
        if ($u->hasRole(Role::AdminWeb, Role::Superadmin) || $u->teamScopeIds()) {
            $items[] = ['key' => 'paket', 'label' => 'Tugas tim', 'href' => '/paket', 'icon' => 'package', 'group' => 'Katalog'];
        }
        if ($u->hasRole(Role::AdminWeb, Role::Superadmin, Role::Pimpinan) || $u->isCoordinator()) {
            $items[] = ['key' => 'tim', 'label' => 'Tim dan sub-tim', 'href' => '/tim', 'icon' => 'users', 'group' => 'Katalog'];
        }
        if (self::canBuildServices($u)) {
            $items[] = ['key' => 'penyusun', 'label' => 'Penyusun layanan', 'href' => '/penyusun', 'icon' => 'workflow', 'group' => 'Katalog'];
        }
        if ($u->isSuperadmin() || $r === Role::AdminWeb) {
            $items[] = ['key' => 'pengguna', 'label' => 'Akun pengguna', 'href' => '/admin/pengguna', 'icon' => 'user-cog', 'group' => 'Sistem'];
        }
        if ($u->isSuperadmin()) {
            $items[] = ['key' => 'identitas', 'label' => 'Identitas portal', 'href' => '/admin/identitas', 'icon' => 'image', 'group' => 'Sistem'];
            $items[] = ['key' => 'sakelar', 'label' => 'Sakelar fitur', 'href' => '/admin/sakelar', 'icon' => 'toggle-right', 'group' => 'Sistem'];
            $items[] = ['key' => 'audit', 'label' => 'Jejak audit', 'href' => '/admin/audit', 'icon' => 'scroll-text', 'group' => 'Sistem'];
        }

        return array_merge($items, Menu::forUser($u));
    }
}
