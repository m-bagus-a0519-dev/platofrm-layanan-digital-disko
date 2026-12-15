<?php

namespace App\Workflow;

use App\Models\ServiceRequest;
use App\Models\Team;
use App\Models\User;
use App\Notifications\PortalNotification;
use Illuminate\Support\Facades\Notification;

/** Mengirim notifikasi web ke anggota tim atau operator OPD sebuah permohonan. Pelaku tindakan tidak diberi tahu. */
class Notifier
{
    public static function team(int $teamId, ServiceRequest $r, string $title, string $body, string $tone = 'info'): void
    {
        // Anggota aktif unit itu; bila belum ada anggota, koordinator tim atau tim induknya agar kabar tidak hilang.
        $team = Team::find($teamId);
        $users = $team?->workers()->get() ?? collect();
        if ($users->isEmpty() && $team) {
            $users = User::where('is_active', true)->whereHas('memberships', fn ($m) => $m->where('role', 'koordinator')
                ->whereIn('team_id', array_filter([$team->id, $team->parent_id])))->get();
        }
        self::send($users, $r, $title, $body, $tone);
    }

    public static function opd(ServiceRequest $r, string $title, string $body, string $tone = 'info'): void
    {
        self::send(User::where('opd_id', $r->opd_id)->where('is_active', true)->get(), $r, $title, $body, $tone);
    }

    public static function users($users, ServiceRequest $r, string $title, string $body, string $tone = 'info'): void
    {
        self::send($users, $r, $title, $body, $tone);
    }

    private static function send($users, ServiceRequest $r, string $title, string $body, string $tone): void
    {
        $users = collect($users)->reject(fn ($u) => $u->id === auth()->id());
        if ($users->isEmpty()) {
            return;
        }
        Notification::send($users, new PortalNotification("{$r->ticket_no} · {$title}", $body, "/permohonan/{$r->id}", $tone));
    }
}
