<?php

namespace App\Support;

use App\Models\SiteSetting;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Storage;

/**
 * Identitas portal (nama, subjudul, nama instansi, logo). Nilai dari site_settings, jatuh ke config('portal.branding').
 * Hasil Branding::data() disimpan di cache hingga diubah superadmin; logo disimpan di disk privat.
 */
class Branding
{
    public const KEYS = ['name', 'subtitle', 'institution'];

    private const LOGO_KEY = 'brand_logo';

    private const CACHE_KEY = 'portal_branding';

    public static function get(string $key): string
    {
        return SiteSetting::read("brand_{$key}", config("portal.branding.{$key}")) ?? '';
    }

    public static function logoPath(): ?string
    {
        $path = SiteSetting::read(self::LOGO_KEY);

        return $path && Storage::disk('local')->exists($path) ? $path : null;
    }

    /** URL logo dengan penanda versi supaya peramban mengambil ulang setelah diganti; null = pakai logo bawaan. */
    public static function logoUrl(): ?string
    {
        $path = self::logoPath();

        return $path ? '/branding/logo?v='.substr(md5($path), 0, 8) : null;
    }

    /** @return array{name: string, subtitle: string, institution: string, logo: string|null} */
    public static function data(): array
    {
        return Cache::rememberForever(self::CACHE_KEY, fn () => [
            'name' => self::get('name'),
            'subtitle' => self::get('subtitle'),
            'institution' => self::get('institution'),
            'logo' => self::logoUrl(),
        ]);
    }

    public static function clearCache(): void
    {
        Cache::forget(self::CACHE_KEY);
    }

    /** Simpan teks identitas. String kosong = kembali ke bawaan. */
    public static function saveTexts(array $values): void
    {
        $rows = [];
        foreach (self::KEYS as $k) {
            if (array_key_exists($k, $values)) {
                $v = trim((string) $values[$k]);
                $rows["brand_{$k}"] = $v === '' || $v === config("portal.branding.{$k}") ? null : $v;
            }
        }
        SiteSetting::putMany($rows);
        self::clearCache();
    }

    public static function saveLogo(UploadedFile $file): void
    {
        $old = SiteSetting::read(self::LOGO_KEY);
        $path = $file->storeAs('branding', 'logo-'.bin2hex(random_bytes(6)).'.'.strtolower($file->extension()), 'local');
        SiteSetting::putMany([self::LOGO_KEY => $path]);
        if ($old) {
            Storage::disk('local')->delete($old);
        }
        self::clearCache();
    }

    public static function removeLogo(): void
    {
        if ($old = SiteSetting::read(self::LOGO_KEY)) {
            Storage::disk('local')->delete($old);
        }
        SiteSetting::putMany([self::LOGO_KEY => null]);
        self::clearCache();
    }
}
