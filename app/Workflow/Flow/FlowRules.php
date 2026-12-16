<?php

namespace App\Workflow\Flow;

use App\Models\Package;
use Illuminate\Support\Collection;

/** Pemeriksaan isi kotak pada gambar alur (tugas, kebutuhan, opsional, rahasia). Bentuk gambarnya diperiksa FlowGraph. */
final class FlowRules
{
    /** @param  Collection<string, Package>  $packages */
    public static function check(FlowGraph $graph, FlowNeeds $needs, Collection $packages): array
    {
        $issues = [];
        foreach ($graph->ofKind('team') as $id) {
            $node = $graph->nodes[$id];
            $pkg = $packages[$node['package'] ?? ''] ?? null;
            if (! $pkg || $pkg->team?->code !== ($node['team'] ?? null)) {
                $issues[] = ['node' => $id, 'stage' => $id, 'message' => 'Ada kotak tim yang belum dipilih tugasnya.'];

                continue;
            }
            $seg = $graph->segmentOf($id);
            if (! empty($node['optional']) && $seg !== null && $graph->segments[$seg]['check'] === null) {
                $issues[] = ['node' => $id, 'stage' => $id, 'message' => "\"{$pkg->name}\" opsional, jadi perlu Tim Verifikasi di awal untuk memilihnya."];
            }
        }
        foreach ($needs->unasked as $opd => $list) {
            foreach ($list as $n) {
                $issues[] = ['node' => (string) $opd, 'message' => "\"{$n['label']}\" dibutuhkan tim tetapi belum ditanyakan ke OPD dan tidak dihasilkan tim sebelumnya."];
            }
        }
        foreach ($graph->ofKind('start', 'opd') as $id) {
            foreach (['form', 'later'] as $where) {
                foreach ($graph->nodes[$id][$where]['components'] ?? [] as $c) {
                    if (! empty($c['secret']) && empty($c['recipients'])) {
                        $issues[] = ['node' => $id, 'message' => "Isian rahasia \"{$c['label']}\": pilih tim yang boleh membaca."];
                    }
                }
            }
        }

        return $issues;
    }

    /** Kotak tempat masalah dari DefinitionValidator berada, agar bisa diklik di penyusun. */
    public static function locate(FlowGraph $graph, array $issue): array
    {
        if (isset($issue['stage'], $graph->nodes[$issue['stage']])) {
            return ['node' => $issue['stage']];
        }
        if (isset($issue['phase'])) {
            $i = (int) substr((string) $issue['phase'], 1) - 1;

            return isset($graph->segments[$i]) ? ['node' => $graph->segments[$i]['source']] : [];
        }

        return [];
    }
}
