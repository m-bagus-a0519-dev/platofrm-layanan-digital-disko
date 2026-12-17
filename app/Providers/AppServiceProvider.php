<?php

namespace App\Providers;

use App\Modules\ModuleRegistry;
use Illuminate\Support\ServiceProvider;

/** Pendaftaran layanan aplikasi dan pemindaian modul (docs/08). Event/listener alur ditemukan otomatis dari app/Listeners. */
class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        ModuleRegistry::register($this->app);
    }

    public function boot(): void
    {
        //
    }
}
