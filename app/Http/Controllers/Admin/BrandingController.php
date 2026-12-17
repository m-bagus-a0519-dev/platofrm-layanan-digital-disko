<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Activity;
use App\Support\Branding;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;

/** Identitas portal: superadmin mengubah nama, subjudul, nama instansi, dan logo. Logo dilayani publik (dipakai di halaman masuk). */
class BrandingController extends Controller
{
    public function edit()
    {
        return Inertia::render('Admin/Branding', [
            'brand' => Branding::data(),
            'defaults' => array_intersect_key(config('portal.branding'), array_flip(Branding::KEYS)),
            'logoRules' => ['max_kb' => config('portal.branding.logo_max_kb'), 'mimes' => config('portal.branding.logo_mimes')],
        ]);
    }

    public function update(Request $request)
    {
        $d = $request->validate([
            'name' => 'nullable|string|max:40',
            'subtitle' => 'nullable|string|max:60',
            'institution' => 'nullable|string|max:150',
            'logo' => [
                'nullable', 'file', 'image',
                'mimes:'.implode(',', config('portal.branding.logo_mimes')),
                'max:'.config('portal.branding.logo_max_kb'),
                'dimensions:min_width=32,min_height=32,max_width=2000,max_height=2000',
            ],
            'remove_logo' => 'boolean',
        ], ['logo.mimes' => 'Logo harus PNG, JPG, atau WEBP.', 'logo.dimensions' => 'Ukuran logo antara 32 dan 2000 piksel per sisi.']);

        Branding::saveTexts($d);
        if ($request->hasFile('logo')) {
            Branding::saveLogo($request->file('logo'));
        } elseif ($request->boolean('remove_logo')) {
            Branding::removeLogo();
        }
        Activity::log(null, 'branding', 'Identitas portal diubah: '.Branding::get('name').'.', true);

        return back()->with('success', 'Identitas portal disimpan.');
    }

    /** Berkas logo untuk semua pengunjung, termasuk halaman masuk. 404 bila memakai logo bawaan. */
    public function logo()
    {
        $path = Branding::logoPath();
        abort_unless($path, 404);

        return response()->file(Storage::disk('local')->path($path), [
            'Cache-Control' => 'public, max-age=86400',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }

    /** Manifest PWA dinamis mengikuti identitas portal (Branding::data). */
    public function manifest()
    {
        $brand = Branding::data();
        $name = $brand['name'] ?: 'Portal Layanan SPBE';
        $short = Str::limit($name, 18, '');

        $payload = [
            'name' => $name,
            'short_name' => $short,
            'description' => trim(($brand['subtitle'] ?? '').' — '.($brand['institution'] ?? ''), ' —'),
            'start_url' => '/beranda',
            'scope' => '/',
            'display' => 'standalone',
            'orientation' => 'portrait-primary',
            'background_color' => '#f5f6fa',
            'theme_color' => '#14306b',
            'lang' => 'id',
            'icons' => [
                ['src' => '/icons/icon-192.png', 'sizes' => '192x192', 'type' => 'image/png', 'purpose' => 'any'],
                ['src' => '/icons/icon-512.png', 'sizes' => '512x512', 'type' => 'image/png', 'purpose' => 'any'],
                ['src' => '/icons/icon-maskable-512.png', 'sizes' => '512x512', 'type' => 'image/png', 'purpose' => 'maskable'],
            ],
        ];

        return response()->json($payload, 200, [
            'Content-Type' => 'application/manifest+json; charset=UTF-8',
            'Cache-Control' => 'public, max-age=3600',
        ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    }
}
