<?php

namespace Tests\Feature\Workflow;

use App\Models\Service;
use App\Models\ServiceVersion;
use App\Workflow\Flow\FlowTranslator;

/** U4: penyusun gambar alur dari HTTP sampai mesin — simpan, periksa, terbit, formulir susulan, dan penolakannya. */
class PenyusunAlurU4Test extends WorkflowTestCase
{
    private const LATER = ['title' => 'Data uji', 'components' => [
        ['key' => 'tautan', 'type' => 'url', 'label' => 'Tautan aplikasi uji', 'required' => true, 'need' => 'tautan aplikasi uji'],
        ['key' => 'skenario', 'type' => 'note', 'label' => 'Skenario uji', 'required' => true, 'need' => 'skenario uji'],
    ]];

    /** Pemeriksaan berkas → uji terpadu → hasil akhir disusun Tim Verifikasi. */
    private function flow(array $start = [], array $extraNodes = []): array
    {
        return ['nodes' => [
            ['id' => 'start', 'kind' => 'start', 'x' => 0, 'y' => 0] + $start,
            ['id' => 'v1', 'kind' => 'verif', 'x' => 1, 'y' => 0],
            ['id' => 't1', 'kind' => 'team', 'x' => 2, 'y' => 0, 'team' => 'KIUF', 'package' => 'kiuf-uji-terpadu'],
            ['id' => 'v2', 'kind' => 'verif', 'x' => 3, 'y' => 0],
            ['id' => 'end', 'kind' => 'end', 'x' => 4, 'y' => 0],
            ...$extraNodes,
        ], 'edges' => [['from' => 'start', 'to' => 'v1'], ['from' => 'v1', 'to' => 't1'], ['from' => 't1', 'to' => 'v2']]];
    }

    private function create(): array
    {
        $this->as('adminweb@spbe.test');
        $this->post('/penyusun', ['name' => 'Uji alur baru'])->assertRedirect();
        $svc = Service::where('name', 'Uji alur baru')->firstOrFail();
        $v = $svc->versions()->first();

        return [$svc, $v, "/penyusun/{$svc->id}/versi/{$v->id}"];
    }

    private function save(string $url, array $flow)
    {
        return $this->put($url, ['definition' => ['flow' => $flow], 'service' => ['name' => 'Uji alur baru']]);
    }

    public function test_layanan_baru_kosong_dan_tidak_bisa_terbit(): void
    {
        [, $v, $url] = $this->create();
        $this->assertSame([], $v->definition['phases']);
        $this->get($url)->assertInertia(fn ($p) => $p->component('Services/FlowBuilder'));
        $this->post("{$url}/terbitkan")->assertSessionHas('error');
        $this->assertSame('draft', $v->fresh()->status);
    }

    public function test_kebutuhan_belum_ditanyakan_menahan_terbit(): void
    {
        [, $v, $url] = $this->create();
        $res = $this->postJson("{$url}/periksa", ['definition' => ['flow' => $this->flow()]])->assertOk();
        $this->assertSame(['tautan aplikasi uji', 'skenario uji'], array_column($res->json('analysis.unasked.start'), 'need'));
        $this->save($url, $this->flow())->assertSessionHasNoErrors();
        $this->post("{$url}/terbitkan")->assertSessionHas('error');
        $this->assertSame('draft', $v->fresh()->status);
    }

    public function test_kiriman_fase_dari_peramban_diabaikan(): void
    {
        [, $v, $url] = $this->create();
        $this->put($url, ['definition' => ['flow' => $this->flow(), 'phases' => [['key' => 'palsu']]], 'service' => ['name' => 'X']]);
        $this->assertSame(['f1'], array_column($v->fresh()->definition['phases'], 'key'));
    }

    public function test_isian_rahasia_tanpa_tim_pembaca_ditolak(): void
    {
        $start = ['form' => ['components' => [['key' => 'akses', 'type' => 'text', 'label' => 'Akun uji', 'secret' => true]]], 'later' => self::LATER];
        $issues = FlowTranslator::run(['flow' => $this->flow($start)])['issues'];
        $this->assertStringContainsString('rahasia', implode(' ', array_column($issues, 'message')));
    }

    public function test_kotak_tanpa_garis_masuk_menahan_terbit(): void
    {
        $flow = $this->flow(['later' => self::LATER], [['id' => 't2', 'kind' => 'team', 'team' => 'PSE', 'package' => 'pse-registrasi']]);
        $issues = FlowTranslator::run(['flow' => $flow])['issues'];
        $this->assertSame('t2', $issues[0]['node']);
    }

    public function test_formulir_susulan_muncul_saat_tim_mulai_lalu_bisa_diajukan(): void
    {
        [$svc, , $url] = $this->create();
        $this->save($url, $this->flow(['later' => self::LATER]))->assertSessionHasNoErrors();
        $this->post("{$url}/terbitkan")->assertSessionHas('success');
        $this->assertSame('published', ServiceVersion::where('service_id', $svc->id)->first()->status);

        $r = $this->submit($svc->fresh()->code);
        $this->assertSame(0, $r->cards()->where('purpose', 'followup')->count());
        $this->as('verifikasi@spbe.test');
        $this->e->verify($this->st($r, 'f1.ver'));
        $this->as('koordinator.kiuf@spbe.test');
        $this->e->accept($this->st($r, 't1'));

        $card = $r->cards()->where('purpose', 'followup')->sole();
        $this->assertSame('Data uji', $card->title);
        $this->assertSame('open', $card->status);
        $this->respondAll($r, 't1');
        $this->assertSame('responded', $card->fresh()->status);
    }
}
