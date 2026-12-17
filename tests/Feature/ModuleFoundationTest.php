<?php

namespace Tests\Feature;

use App\Enums\Role;
use App\Models\FeatureSwitch;
use App\Models\User;
use App\Modules\Menu;
use App\Modules\ModuleRegistry;
use App\Modules\Slots;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use RecursiveDirectoryIterator;
use RecursiveIteratorIterator;
use Tests\TestCase;

/** Uji fondasi modul M0 (docs/08): registry, isolasi sakelar, menu, slot, dan batas ketergantungan satu arah. */
class ModuleFoundationTest extends TestCase
{
    use RefreshDatabase;

    protected bool $seed = true;

    protected function beforeRefreshingDatabase(): void
    {
        Storage::fake();
    }

    public function test_inti_tidak_pernah_mengimpor_namespace_modul(): void
    {
        $it = new RecursiveIteratorIterator(new RecursiveDirectoryIterator(app_path()));
        foreach ($it as $file) {
            if (! $file->isFile() || $file->getExtension() !== 'php') {
                continue;
            }
            $content = (string) file_get_contents($file->getPathname());
            // Memastikan inti tidak pernah memakai namespace root Modules\ (App\Modules\ adalah kontrak inti).
            $this->assertDoesNotMatchRegularExpression('/(?<![A-Za-z0-9_\\\\])Modules\\\\/', $content, "Berkas inti {$file->getPathname()} tidak boleh merujuk namespace modul.");
        }
    }

    public function test_registry_menemukan_modul_dan_sakelar_nonaktif_bawaan(): void
    {
        $found = collect(ModuleRegistry::discover())->firstWhere('key', 'ai');
        $this->assertNotNull($found);
        $this->assertSame('modul_ai', $found['switch']);
        $this->assertFalse(FeatureSwitch::enabled('modul_ai'));
    }

    public function test_menu_dan_slot_menghormati_sakelar_dan_peran(): void
    {
        Menu::add(['key' => 'uji_mod', 'label' => 'Menu Uji', 'href' => '/uji', 'roles' => [Role::AdminWeb]], 'modul_ai');
        Slots::add('dashboard.internal.bottom', 'modul::ai/Uji', fn () => ['ok' => true], 'modul_ai');

        $admin = User::where('email', 'adminweb@spbe.test')->firstOrFail();
        $opd = User::where('email', 'opd.bkd@spbe.test')->firstOrFail();

        try {
            $this->assertEmpty(Menu::forUser($admin));
            $this->assertEmpty(Slots::resolve('dashboard.internal.bottom'));

            $this->switchOn('modul_ai');
            $this->assertCount(1, Menu::forUser($admin));
            $this->assertEmpty(Menu::forUser($opd));
            $this->assertCount(1, Slots::resolve('dashboard.internal.bottom'));
        } finally {
            Menu::reset();
        }
    }
}
