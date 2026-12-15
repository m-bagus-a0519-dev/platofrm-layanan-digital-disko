<?php

namespace Tests\Feature;

use App\Models\Opd;
use App\Models\Package;
use App\Models\ServiceRequest;
use App\Models\Team;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

/** Panduan AI dari penyusun: isi mengikuti data terkini, hanya struktur (tanpa data permohonan), hanya untuk penyusun. */
class AiGuideTest extends TestCase
{
    use RefreshDatabase;

    protected bool $seed = true;

    protected function beforeRefreshingDatabase(): void
    {
        Storage::fake();
    }

    protected function setUp(): void
    {
        parent::setUp();
        $this->switchOn('panduan_ai');
        $this->withoutVite();
    }

    private function u(string $email): User
    {
        return User::where('email', $email)->firstOrFail();
    }

    private function guide(string $url = '/penyusun/panduan-ai'): string
    {
        $res = $this->actingAs($this->u('adminweb@spbe.test'))->get($url);
        $res->assertOk();

        return $res->streamedContent();
    }

    public function test_daftar_tim_dan_paket_mengikuti_data_terkini(): void
    {
        $team = Team::where('code', 'PSE')->firstOrFail();
        Package::create(['team_id' => $team->id, 'code' => 'pse-perubahan', 'name' => 'Perubahan data PSE', 'is_active' => true]);
        $md = $this->guide();

        $this->assertStringContainsString('`KIUF-FUNGSI`', $md);
        $this->assertStringContainsString('`uji-fungsi`', $md);
        $this->assertStringContainsString('`pse-perubahan` — Perubahan data PSE', $md);
        $this->assertStringContainsString('"format": "portal-spbe/layanan-dinas"', $md);
    }

    public function test_tidak_memuat_data_permohonan_atau_opd(): void
    {
        $md = $this->guide();
        foreach (ServiceRequest::all() as $r) {
            $this->assertStringNotContainsString($r->ticket_no, $md);
            $this->assertStringNotContainsString($r->title, $md);
        }
        foreach (Opd::pluck('name') as $name) {
            $this->assertStringNotContainsString($name, $md);
        }
        foreach (User::pluck('email') as $email) {
            $this->assertStringNotContainsString($email, $md);
        }
    }

    public function test_versi_tertentu_menyertakan_drafnya(): void
    {
        $md = $this->guide('/penyusun/1/versi/1/panduan-ai');
        $this->assertStringContainsString('Draf yang sedang disusun', $md);
        $this->assertStringContainsString('"phases"', $md);
    }

    public function test_hanya_penyusun(): void
    {
        $this->actingAs($this->u('opd.bkd@spbe.test'))->get('/penyusun/panduan-ai')->assertForbidden();
        $this->actingAs($this->u('ids@spbe.test'))->get('/penyusun/panduan-ai')->assertForbidden();
        $this->actingAs($this->u('superadmin@spbe.test'))->get('/penyusun/panduan-ai')->assertOk();
    }
}
