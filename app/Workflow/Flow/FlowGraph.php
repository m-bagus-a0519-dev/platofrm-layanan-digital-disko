<?php

namespace App\Workflow\Flow;

/**
 * Gambar alur penyusun (definition.flow): kotak OPD, tim, Tim Verifikasi, dan garisnya. Kotak OPD di tengah membagi
 * gambar menjadi bagian berurutan (= fase mesin). Kelas ini hanya memeriksa bentuk gambar dan membaginya;
 * isi kotak (tugas, kebutuhan, formulir) urusan FlowNeeds dan FlowCompiler.
 *
 * Simpul: {id, kind: start|opd|end|team|verif, ...}. Garis: {from, to}.
 */
final class FlowGraph
{
    /** @var array<string, array> simpul menurut id */
    public array $nodes = [];

    private array $next = [];

    private array $prev = [];

    /** @var list<array{source: string, close: string, teams: list<string>, check: ?string, result: ?string}> */
    public array $segments = [];

    /** @var list<array{node?: string, message: string}> */
    public array $errors = [];

    public function __construct(array $flow)
    {
        foreach ($flow['nodes'] ?? [] as $n) {
            $id = (string) ($n['id'] ?? '');
            if (! preg_match('/^[A-Za-z0-9_-]{1,30}$/', $id) || $id === 'ver' || isset($this->nodes[$id])) {
                $this->error(null, 'Ada kotak tanpa nomor yang sah atau bernomor ganda.');

                continue;
            }
            $this->nodes[$id] = $n;
            $this->next[$id] = $this->prev[$id] = [];
        }
        foreach ($flow['edges'] ?? [] as $e) {
            $a = $e['from'] ?? '';
            $b = $e['to'] ?? '';
            if (! isset($this->nodes[$a], $this->nodes[$b]) || $a === $b || $this->kind($a) === 'end' || $this->kind($b) === 'start') {
                $this->error(null, 'Ada garis yang tidak sah. Hapus lalu gambar ulang.');

                continue;
            }
            $this->next[$a][$b] = $b;
            $this->prev[$b][$a] = $a;
        }
        if (count($this->ofKind('start')) !== 1 || count($this->ofKind('end')) !== 1) {
            $this->error(null, 'Alur perlu tepat satu kotak "OPD mengajukan" dan satu "OPD menerima hasil".');

            return;
        }
        if ($this->hasCycle()) {
            $this->error(null, 'Ada garis melingkar. Hapus salah satu garisnya.');

            return;
        }
        $this->split();
    }

    public function kind(string $id): string
    {
        return $this->nodes[$id]['kind'] ?? '';
    }

    /** @return list<string> */
    public function ofKind(string ...$kinds): array
    {
        return array_values(array_map('strval', array_keys(array_filter($this->nodes, fn ($n) => in_array($n['kind'] ?? '', $kinds, true)))));
    }

    /** @return list<string> */
    public function prevOf(string $id): array
    {
        return array_map('strval', array_values($this->prev[$id] ?? []));
    }

    /** Indeks bagian tempat simpul tim/verifikasi berada. */
    public function segmentOf(string $id): ?int
    {
        foreach ($this->segments as $i => $s) {
            if (in_array($id, $s['teams'], true) || $s['check'] === $id || $s['result'] === $id) {
                return $i;
            }
        }

        return null;
    }

    /** Semua tim yang berjalan sebelum simpul ini: tim bagian terdahulu dan tim di jalur garis bagian sendiri. */
    public function teamsBefore(string $id): array
    {
        $seg = $this->segmentOf($id) ?? 0;
        $out = [];
        for ($i = 0; $i < $seg; $i++) {
            $out = [...$out, ...$this->segments[$i]['teams']];
        }
        $seen = [];
        $stack = $this->prevOf($id);
        while ($stack) {
            $n = array_pop($stack);
            if (isset($seen[$n]) || in_array($this->kind($n), ['start', 'opd'], true)) {
                continue;
            }
            $seen[$n] = true;
            if ($this->kind($n) === 'team') {
                $out[] = $n;
            }
            $stack = [...$stack, ...$this->prevOf($n)];
        }

        return array_values(array_unique($out));
    }

    private function split(): void
    {
        $owner = [];
        $source = $this->ofKind('start')[0];
        $done = [];
        while ($source !== null) {
            $done[] = $source;
            [$work, $bounds] = $this->reach($source);
            foreach ($work as $n) {
                if (isset($owner[$n])) {
                    $this->error($n, 'Garis melompati kotak OPD: kotak ini dicapai dari dua sisi kotak OPD.');

                    return;
                }
                $owner[$n] = $source;
            }
            $mids = array_values(array_filter($bounds, fn ($b) => $this->kind($b) === 'opd'));
            if (count($mids) > 1 || ($mids && count($bounds) > 1) || ($mids && in_array($mids[0], $done, true))) {
                $this->error($mids[0], 'Kotak OPD harus berurutan: semua jalur melewati kotak OPD yang sama, satu per satu.');

                return;
            }
            $this->addSegment($source, $mids[0] ?? $this->ofKind('end')[0], $work);
            $source = $mids[0] ?? null;
        }
        foreach ($this->ofKind('opd') as $o) {
            if (! in_array($o, $done, true)) {
                $this->error($o, 'Kotak OPD ini belum punya garis masuk dari alur.');
            }
        }
        foreach ($this->ofKind('team', 'verif') as $n) {
            if (! $this->prev[$n]) {
                $this->error($n, 'Kotak ini belum punya garis masuk.');
            } elseif (! isset($owner[$n])) {
                $this->error($n, 'Kotak ini tidak tersambung dari "OPD mengajukan".');
            }
        }
        $this->checkClosing();
    }

    /** Simpul kerja yang dicapai dari satu kotak OPD tanpa melewati kotak OPD lain, dan kotak batas yang disentuh. */
    private function reach(string $source): array
    {
        $work = $bounds = [];
        $stack = array_values($this->next[$source]);
        while ($stack) {
            $n = (string) array_pop($stack);
            if (in_array($this->kind($n), ['opd', 'end'], true)) {
                $bounds[$n] = $n;
            } elseif (! isset($work[$n])) {
                $work[$n] = $n;
                $stack = [...$stack, ...array_values($this->next[$n])];
            }
        }

        return [array_map('strval', array_values($work)), array_map('strval', array_values($bounds))];
    }

    /** Kelompokkan isi bagian; Tim Verifikasi di awal = periksa berkas, sesudah tim = susun hasil akhir. */
    private function addSegment(string $source, string $close, array $work): void
    {
        $seg = ['source' => $source, 'close' => $close, 'teams' => [], 'check' => null, 'result' => null];
        foreach ($work as $n) {
            if ($this->kind($n) === 'team') {
                $seg['teams'][] = $n;

                continue;
            }
            $kinds = array_map(fn ($p) => $this->kind($p), $this->prevOf($n));
            $role = in_array('team', $kinds, true) ? 'result' : ($this->prevOf($n) === [$source] ? 'check' : null);
            if ($role === null || $seg[$role] !== null) {
                $this->error($n, 'Tim Verifikasi hanya bisa sekali di awal (periksa berkas) dan sekali di akhir (hasil akhir) antara dua kotak OPD.');

                continue;
            }
            $seg[$role] = $n;
        }
        $order = array_flip(array_map('strval', array_keys($this->nodes)));
        usort($seg['teams'], fn ($a, $b) => $order[$a] <=> $order[$b]);
        $this->segments[] = $seg;
    }

    /** Setiap bagian butuh tim; semua jalurnya harus berakhir di penutup bagian (garis tidak diisi otomatis). */
    private function checkClosing(): void
    {
        $last = count($this->segments) - 1;
        foreach ($this->segments as $i => $s) {
            if (! $s['teams']) {
                $this->error($s['source'], 'Sesudah kotak OPD ini perlu minimal satu tim.');
            }
            if ($s['result']) {
                foreach ($s['teams'] as $t) {
                    if (! $this->reaches($t, $s['result'])) {
                        $this->error($t, 'Sambungkan kotak ini ke Tim Verifikasi penyusun hasil akhir.');
                    }
                }
                if (array_diff(array_values($this->next[$s['result']]), [$s['close']])) {
                    $this->error($s['result'], 'Sesudah hasil akhir hanya boleh ke kotak OPD berikutnya.');
                }
            }
            if ($i === $last) {
                continue; // jalur tanpa garis keluar tersambung otomatis ke "OPD menerima hasil"
            }
            foreach (array_filter([...$s['teams'], $s['check'], $s['result']]) as $n) {
                if (! $this->reaches($n, $s['close'])) {
                    $this->error($n, 'Sambungkan kotak ini sampai ke kotak OPD berikutnya.');
                }
            }
        }
    }

    private function reaches(string $from, string $to): bool
    {
        $seen = [];
        $stack = [$from];
        while ($stack) {
            foreach ($this->next[array_pop($stack)] as $n) {
                if ((string) $n === $to) {
                    return true;
                }
                if (! isset($seen[$n])) {
                    $seen[$n] = true;
                    $stack[] = $n;
                }
            }
        }

        return false;
    }

    private function hasCycle(): bool
    {
        $degree = array_map('count', $this->prev);
        $queue = array_keys(array_filter($degree, fn ($d) => $d === 0));
        $visited = 0;
        while ($queue) {
            $n = array_pop($queue);
            $visited++;
            foreach ($this->next[$n] as $m) {
                if (--$degree[$m] === 0) {
                    $queue[] = $m;
                }
            }
        }

        return $visited < count($this->nodes);
    }

    private function error(?string $node, string $message): void
    {
        $this->errors[] = ($node === null ? [] : ['node' => $node]) + ['message' => $message];
    }
}
