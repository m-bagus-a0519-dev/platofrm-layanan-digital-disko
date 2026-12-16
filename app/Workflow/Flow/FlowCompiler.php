<?php

namespace App\Workflow\Flow;

use App\Models\Package;
use App\Workflow\ComponentRules;
use Illuminate\Support\Collection;

/**
 * Penerjemah gambar alur menjadi definisi mesin: bagian antar kotak OPD → fase, kotak tim → tahap, garis → "after",
 * formulir kotak OPD → kartu layanan (pengajuan) dan kartu susulan (saat tim mulai). Mesin tidak membaca gambarnya.
 */
final class FlowCompiler
{
    /** @param  Collection<string, Package>  $packages  menurut kode */
    public function __construct(private FlowGraph $graph, private FlowNeeds $needs, private Collection $packages) {}

    /** @return list<array> fase mesin */
    public function phases(): array
    {
        return array_map(fn ($i) => $this->phase($i), array_keys($this->graph->segments));
    }

    private function phase(int $i): array
    {
        $seg = $this->graph->segments[$i];
        $source = $this->graph->nodes[$seg['source']];
        $close = $this->graph->nodes[$seg['close']];
        $last = $i === count($this->graph->segments) - 1;
        $title = trim($source['title'] ?? '');

        $phase = [
            'key' => 'f'.($i + 1),
            'name' => $i === 0 ? 'Pengajuan' : ($title ?: 'Lanjutan '.($i + 1)),
            'opened_by' => $i === 0 ? 'submission' : 'opd',
            'result_label' => ($close['result_label'] ?? null) ?: ($last ? 'Hasil akhir' : 'Hasil tahap '.($i + 1)),
            'service_cards' => $this->formCards($source, $seg['check'] !== null),
            'items' => $this->items($source, $seg['teams']),
            'stages' => array_map(fn ($id) => $this->stage($id, $seg), $seg['teams']),
        ];
        if ($i > 0) {
            $phase['opening_card'] = array_filter(['title' => $title ?: 'Lanjutkan permohonan', 'description' => $source['description'] ?? null]);
            if (! empty($source['wait'])) {
                $phase['wait'] = $source['wait'];
            }
        }
        // Yang digambar = yang terjadi: tanpa kotak Tim Verifikasi tidak ada pemeriksaan / konsolidasi.
        if ($seg['check'] !== null) {
            $phase['verify'] = true;
        }
        if ($seg['result'] === null) {
            $phase['closing'] = 'team';
        }
        if (! empty($close['inventory_status'])) {
            $phase['on_complete'] = ['inventory_status' => $close['inventory_status']];
        }

        return $phase;
    }

    /** Formulir kotak OPD menjadi satu kartu layanan; tanpa Tim Verifikasi di awal tanda periksa diabaikan. */
    private function formCards(array $source, bool $checked): array
    {
        $comps = $source['form']['components'] ?? [];
        if (! $comps) {
            return [];
        }
        if (! $checked) {
            $comps = array_map(fn ($c) => array_diff_key($c, ['verify' => 0, 'verify_hint' => 0]), $comps);
        }

        return [['key' => 'f_'.$source['id'], 'title' => ($source['form']['title'] ?? null) ?: 'Formulir permohonan',
            'description' => $source['form']['description'] ?? null, 'components' => array_values($comps)]];
    }

    /** Item pilihan OPD: yang dipilih di kotak OPD, atau semua item tugas di bagian itu. */
    private function items(array $source, array $teams): array
    {
        $all = collect($teams)->flatMap(fn ($id) => $this->packages[$this->graph->nodes[$id]['package'] ?? '']?->items->pluck('id') ?? [])->unique()->values();

        return is_array($source['items'] ?? null) ? $all->intersect($source['items'])->values()->all() : $all->all();
    }

    private function stage(string $id, array $seg): array
    {
        $node = $this->graph->nodes[$id];
        $after = [];
        foreach ($this->graph->prevOf($id) as $p) {
            $after[] = $p === $seg['source'] ? '@start' : ($p === $seg['check'] ? 'ver' : $p);
        }
        if (array_diff($after, ['@start'])) {
            $after = array_values(array_diff($after, ['@start']));
        }
        $stage = [
            'key' => $id,
            'team' => $node['team'] ?? '',
            'package' => $node['package'] ?? '',
            'name' => trim($node['name'] ?? '') ?: ($this->packages[$node['package'] ?? '']?->name ?? 'Langkah tim'),
            'after' => $after,
            'reads' => array_values(array_unique($this->needs->reads[$id] ?? [])),
        ];
        if (! empty($node['optional'])) {
            $stage += ['optional' => true, 'optional_hint' => $node['optional_hint'] ?? ''];
        }
        if ($card = $this->startCard($id, $seg)) {
            $stage['start_card'] = $card;
        }

        return $stage;
    }

    /**
     * Isian "tanya saat tim mulai" untuk satu kotak tim: yang dibutuhkannya. Isian tambahan yang tidak dibutuhkan tim
     * mana pun ditanyakan oleh tim pertama di bagian itu.
     */
    private function startCard(string $id, array $seg): ?array
    {
        $source = $this->graph->nodes[$seg['source']];
        $mine = $this->needs->fromOpd[$id] ?? [];
        $anyone = array_merge(...array_values(array_map(fn ($t) => $this->needs->fromOpd[$t] ?? [], array_combine($seg['teams'], $seg['teams']))) ?: [[]]);
        $first = ! array_intersect($this->graph->prevOf($id), $seg['teams']);
        $comps = array_values(array_filter($source['later']['components'] ?? [], function ($c) use ($mine, $anyone, $first) {
            $names = FlowNeeds::provides($c);

            return array_intersect($names, $mine) || (! array_intersect($names, $anyone) && $first);
        }));
        $comps = array_map(fn ($c) => array_diff_key($c, ['verify' => 0, 'verify_hint' => 0]), $comps); // tidak ada pemeriksaan sesudah tim mulai
        if (! array_filter($comps, fn ($c) => ! ComponentRules::isDisplay($c))) {
            return null;
        }

        return ['key' => 'f_'.$source['id'].'_later', 'title' => ($source['later']['title'] ?? null) ?: 'Data tambahan',
            'description' => $source['later']['description'] ?? null, 'components' => $comps];
    }
}
