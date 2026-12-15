<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Cache;

/**
 * Sakelar fitur. Pakai FeatureSwitch::enabled('kunci') di kode untuk mengecek fitur aktif.
 */
class FeatureSwitch extends Model
{
    protected $guarded = [];

    public static function enabled(string $key): bool
    {
        $map = Cache::rememberForever('feature_switches', fn () => static::pluck('status', 'key')->all());

        return ($map[$key] ?? null) === 'active';
    }

    protected static function booted(): void
    {
        static::saved(fn () => Cache::forget('feature_switches'));
    }
}
