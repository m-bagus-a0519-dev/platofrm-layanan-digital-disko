<?php

namespace App\Workflow\Flow;

use App\Models\Package;
use App\Workflow\TeamTaskRules;
use Illuminate\Support\Collection;

/**
 * "Data mengikuti garis": untuk setiap kebutuhan tugas di kotak tim, tentukan sumbernya — hasil kerja bernama sama
 * dari tim sebelumnya, atau isian formulir di kotak OPD sebelumnya. Yang tidak keduanya = belum ditanyakan.
 */
final class FlowNeeds
{
    /** @var array<string, list<array{need: string, label: string, source: string, from?: string}>> bahan masuk per kotak tim */
    public array $materials = [];

    /** @var array<string, list<string>> hasil kerja yang dibaca tiap kotak tim: "kodepaket:kunci" */
    public array $reads = [];

    /** @var array<string, list<string>> kebutuhan (dinormalkan) yang tidak dihasilkan tim sebelumnya */
    public array $fromOpd = [];

    /** @var array<string, list<array{need: string, label: string, teams: list<string>}>> per kotak OPD */
    public array $unasked = [];

    /** @param  Collection<string, Package>  $packages  menurut kode */
    public function __construct(private FlowGraph $graph, private Collection $packages)
    {
        $pending = []; // kebutuhan => [kotak OPD, label, tim]
        foreach ($graph->segments as $i => $segment) {
            foreach ($segment['teams'] as $id) {
                $pkg = $this->package($id);
                foreach ($pkg ? TeamTaskRules::needsOf($pkg) : [] as $need) {
                    $this->resolve($id, $i, $need, $pending);
                }
            }
        }
        foreach ($pending as $need => $p) {
            $this->unasked[$p['opd']][] = ['need' => (string) $need, 'label' => $p['label'], 'teams' => array_values(array_unique($p['teams']))];
        }
    }

    /** Nama-nama yang dipenuhi satu isian formulir: penanda kebutuhan, labelnya, dan label isian bakunya. */
    public static function provides(array $component): array
    {
        return array_values(array_filter([
            Label::norm($component['need'] ?? ''), Label::norm($component['label'] ?? ''),
            Label::norm(config('workflow.standard_fields')[$component['field'] ?? ''] ?? ''),
        ]));
    }

    private function resolve(string $id, int $segment, array $need, array &$pending): void
    {
        $key = Label::norm($need['label']);
        foreach (array_reverse($this->graph->teamsBefore($id)) as $producer) {
            $pkg = $this->package($producer);
            foreach ($pkg?->outputs ?? [] as $o) {
                $ref = "{$pkg->code}:{$o['key']}";
                if (Label::norm($o['label']) === $key || ($need['from'] ?? null) === $ref) {
                    $this->materials[$id][] = ['need' => $key, 'label' => $need['label'], 'source' => 'tim', 'from' => $this->graph->nodes[$producer]['team'] ?? ''];
                    $this->reads[$id][] = $ref;

                    return;
                }
            }
        }
        $this->fromOpd[$id][] = $key;
        $asked = $this->asked($key, $segment);
        $this->materials[$id][] = ['need' => $key, 'label' => $need['label'], 'source' => $asked ? 'opd' : 'belum'];
        if (! $asked) {
            $pending[$key] ??= ['opd' => $this->graph->segments[$segment]['source'], 'label' => $need['label'], 'teams' => []];
            $pending[$key]['teams'][] = $this->graph->nodes[$id]['team'] ?? '';
        }
    }

    /** Sudah ditanyakan di formulir kotak OPD bagian ini atau sebelumnya. */
    private function asked(string $need, int $segment): bool
    {
        for ($i = 0; $i <= $segment; $i++) {
            $node = $this->graph->nodes[$this->graph->segments[$i]['source']];
            foreach (['form', 'later'] as $where) {
                foreach ($node[$where]['components'] ?? [] as $c) {
                    if (in_array($need, self::provides($c), true)) {
                        return true;
                    }
                }
            }
        }

        return false;
    }

    private function package(string $id): ?Package
    {
        $node = $this->graph->nodes[$id];
        $pkg = $this->packages[$node['package'] ?? ''] ?? null;

        return $pkg && $pkg->team?->code === ($node['team'] ?? null) ? $pkg : null;
    }
}
