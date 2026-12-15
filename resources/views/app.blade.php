<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    @php($brandLogo = \App\Support\Branding::logoUrl())
    <title inertia>{{ \App\Support\Branding::get('name') }}</title>
    @if ($brandLogo)
        <link rel="icon" href="{{ $brandLogo }}">
    @else
        <link rel="icon" href="/favicon.svg" type="image/svg+xml">
    @endif
    @viteReactRefresh
    @vite(['resources/css/app.css', 'resources/js/app.tsx'])
    @inertiaHead
</head>
<body class="antialiased">
    @inertia
</body>
</html>
