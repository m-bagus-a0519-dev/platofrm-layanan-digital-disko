<?php

namespace App\Workflow\Flow;

use App\Models\Package;
use App\Workflow\DefinitionValidator;

/**
 * Pintu masuk penyusun baru: dari definition.flow menghasilkan definisi mesin lengkap, daftar masalah (bentuk yang
 * sama dengan DefinitionValidator, ditambah "node"), dan keterangan per kotak untuk panel. Definisi tanpa "flow"
 * (penyusun lama) diteruskan apa adanya.
 */
final class FlowTranslator
{
    public static function isFlow(?array $definition): bool
    {
        return is_array($definition['flow'] ?? null);
    }

    /** Draf layanan baru: hanya kotak awal dan akhir, belum ada garis. */
    public static function blank(): array
    {
        return ['verification_mode' => 'manual', 'phases' => [], 'flow' => ['nodes' => [
            ['id' => 'start', 'kind' => 'start', 'x' => 0, 'y' => 160], ['id' => 'end', 'kind' => 'end', 'x' => 720, 'y' => 160],
        ], 'edges' => []]];
    }

    /** @return array{definition: array, issues: list<array>, analysis: ?array} */
    public static function run(array $definition): array
    {
        if (! self::isFlow($definition)) {
            return ['definition' => $definition, 'issues' => (new DefinitionValidator)->validate($definition), 'analysis' => null];
        }
        $flow = $definition['flow'];
        $graph = new FlowGraph($flow);
        $packages = Package::with('team', 'items')->whereIn('code', array_filter(array_column($graph->nodes, 'package')))->get()->keyBy('code');
        $needs = new FlowNeeds($graph, $packages);
        $compiled = ['verification_mode' => 'manual', 'phases' => (new FlowCompiler($graph, $needs, $packages))->phases(), 'flow' => $flow];

        $issues = [...$graph->errors, ...FlowRules::check($graph, $needs, $packages)];
        // Aturan mesin (anggota tim, kartu layanan, dll.) baru diperiksa bila gambarnya sudah benar, agar tidak dobel.
        if (! $issues) {
            $issues = array_map(fn ($i) => $i + FlowRules::locate($graph, $i), (new DefinitionValidator)->validate($compiled));
        }

        return ['definition' => $compiled, 'issues' => $issues, 'analysis' => self::analysis($graph, $needs)];
    }

    private static function analysis(FlowGraph $graph, FlowNeeds $needs): array
    {
        $roles = [];
        foreach ($graph->segments as $s) {
            foreach (['check', 'result'] as $role) {
                if ($s[$role] !== null) {
                    $roles[$s[$role]] = $role;
                }
            }
        }

        return [
            'roles' => (object) $roles,
            'materials' => (object) $needs->materials,
            'unasked' => (object) $needs->unasked,
            'segments' => array_map(fn ($s) => ['source' => $s['source'], 'close' => $s['close'], 'teams' => $s['teams'], 'checked' => $s['check'] !== null], $graph->segments),
        ];
    }
}
