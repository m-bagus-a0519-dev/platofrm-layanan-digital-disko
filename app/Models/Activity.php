<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/** Riwayat permohonan sekaligus jejak audit. internal = true tidak ditampilkan ke OPD. */
class Activity extends Model
{
    public const UPDATED_AT = null;

    protected $guarded = [];

    protected $casts = ['meta' => 'array', 'internal' => 'boolean', 'created_at' => 'datetime'];

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function request()
    {
        return $this->belongsTo(ServiceRequest::class, 'service_request_id');
    }

    /**
     * Diisi controller saat superadmin bertindak atas pekerjaan tim yang bukan timnya: setiap catatan dalam permintaan
     * itu diberi keterangan "(oleh superadmin X untuk tim Y)" agar jejak audit jelas tanpa meminjam akun siapa pun.
     */
    public static ?string $onBehalf = null;

    /** Catat aktivitas; dipakai juga sebagai jejak audit. */
    public static function log(?ServiceRequest $request, string $action, string $description, bool $internal = false, array $meta = []): self
    {
        if (self::$onBehalf) {
            $description .= ' ('.self::$onBehalf.')';
            $meta['on_behalf'] = self::$onBehalf;
        }

        return static::create([
            'service_request_id' => $request?->id,
            'user_id' => auth()->id(),
            'action' => $action,
            'description' => $description,
            'internal' => $internal,
            'meta' => $meta ?: null,
        ]);
    }
}
