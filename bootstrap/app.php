<?php

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        // Percayai header proxy (Cloudflare Tunnel / reverse proxy) agar skema HTTPS & host terbaca benar untuk aset Vite dan PWA.
        $middleware->trustProxies(at: '*');
        $middleware->web(append: [\App\Http\Middleware\SecureSession::class, \App\Http\Middleware\HandleInertiaRequests::class]);
        $middleware->alias(['role' => \App\Http\Middleware\EnsureRole::class, 'feature' => \App\Http\Middleware\EnsureFeature::class]);
        $middleware->redirectUsersTo('/beranda');
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') || $request->expectsJson(),
        );
        // Unggahan melebihi batas PHP (413) jangan tampil sebagai layar galat Laravel: kembali ke formulir dengan pesan.
        $exceptions->render(function (\Illuminate\Http\Exceptions\PostTooLargeException $e, Request $request) {
            if ($request->expectsJson() && ! $request->header('X-Inertia')) {
                return null;
            }

            return back(303)->with('error', 'Berkas terlalu besar. Batas unggah '.\App\Support\Uploads::label().' per pengiriman; perkecil berkas atau kirim satu per satu.');
        });
        // UA-8: 403/404 untuk halaman biasa tampil sebagai halaman berpenjelasan berbahasa Indonesia.
        $exceptions->render(function (\Symfony\Component\HttpKernel\Exception\HttpException $e, Request $request) {
            if (! in_array($e->getStatusCode(), [403, 404], true) || ($request->expectsJson() && ! $request->header('X-Inertia')) || ! $request->isMethod('GET')) {
                return null;
            }
            $msg = $e->getMessage();
            $msg = $msg && ! in_array($msg, ['Forbidden', 'This action is unauthorized.', 'Not Found'], true) && ! str_contains($msg, 'No query results') ? $msg : null;

            return \Inertia\Inertia::render('Error', ['status' => $e->getStatusCode(), 'message' => $msg])->toResponse($request)->setStatusCode($e->getStatusCode());
        });
    })->create();
