<?php

return [
    // Tombol login cepat akun demo. WAJIB false di produksi.
    'demo_login' => env('PORTAL_DEMO_LOGIN', env('APP_ENV') !== 'production'),
    // Ukuran maksimal unggahan (KB)
    'max_upload_kb' => 20480,

    // Identitas bawaan. Superadmin bisa menggantinya di menu Identitas portal (tabel site_settings).
    'branding' => [
        'name' => 'Layanan SPBE',
        'subtitle' => 'Diskominfotik Prov. Lampung',
        'institution' => 'Dinas Komunikasi, Informatika, dan Statistik Provinsi Lampung',
        'logo_max_kb' => 1024,
        'logo_mimes' => ['png', 'jpg', 'jpeg', 'webp'],
    ],
];
