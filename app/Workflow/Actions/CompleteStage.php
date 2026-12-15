<?php

namespace App\Workflow\Actions;

use App\Events\Workflow\CardShown;
use App\Models\Activity;
use App\Models\RequestStage;
use App\Models\StageOutput;
use App\Workflow\CardService;
use App\Workflow\Definition;
use App\Workflow\StageGuard;
use App\Workflow\StageScheduler;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;

/**
 * Anggota tim menyelesaikan tahap dengan catatan serah terima (internal) dan keluaran paketnya (berkas atau tautan,
 * wajib bila ditandai wajib). Kartu paket "saat selesai" dikirim ke OPD dengan status berhasil/perubahan/masalah.
 * Tahap berikutnya dimajukan penjadwal.
 */
class CompleteStage
{
    public const INFO_STATUSES = ['berhasil', 'perubahan', 'masalah'];

    public function __construct(private StageGuard $guard, private CardService $cards, private StageScheduler $scheduler) {}

    public function handle(RequestStage $s, ?string $note, string $infoStatus, ?string $infoMessage, array $outputs = []): void
    {
        DB::transaction(function () use ($s, $note, $infoStatus, $infoMessage, $outputs) {
            $r = $this->guard->lock($s);
            $this->guard->type($s, 'team');
            $this->guard->started($s, 'Tahap belum dikerjakan.');
            $this->guard->noOpenRequestCards($s);
            if (! in_array($infoStatus, self::INFO_STATUSES, true)) {
                $this->guard->fail('info_status', 'Status informasi tidak dikenal.');
            }

            $this->storeOutputs($r, $s, $outputs);
            $s->update(['status' => 'done', 'completed_at' => now(), 'handover_note' => $note, 'notice' => null]);
            foreach ($this->cards->packageCards($s, 'complete') as $card) {
                $ci = $this->cards->instantiate($r, $s, $card, ['info_status' => $infoStatus, 'message' => $infoMessage]);
                CardShown::dispatch($r, $s, $ci);
            }
            Activity::log($r, 'stage_done', "{$s->team->name} menyelesaikan \"{$s->name}\".");
            if ($note) {
                Activity::log($r, 'handover', "Catatan serah terima {$s->team->name}: {$note}", true);
            }
            $this->scheduler->advance($r);
        });
    }

    /** Simpan keluaran yang dikenal paket; keluaran wajib yang kosong menolak penyelesaian. */
    private function storeOutputs($r, RequestStage $s, array $given): void
    {
        $defs = $s->package ? Definition::of($r->version)->packages()->outputs($s->package->code) : [];
        foreach ($defs as $o) {
            if (! empty($o['required']) && empty($given[$o['key']])) {
                $this->guard->fail("outputs.{$o['key']}", "Lampirkan {$o['label']} sebelum menandai selesai.");
            }
        }
        foreach ($defs as $o) {
            $v = $given[$o['key']] ?? null;
            if (! $v) {
                continue;
            }
            StageOutput::create([
                'service_request_id' => $r->id, 'request_stage_id' => $s->id, 'output_key' => $o['key'], 'label' => $o['label'],
                'official' => (bool) ($o['official'] ?? false), 'uploaded_by' => auth()->id() ?? 0,
            ] + ($v instanceof UploadedFile
                ? ['path' => $v->store("permohonan/{$r->id}/keluaran"), 'original_name' => $v->getClientOriginalName(), 'size' => $v->getSize()]
                : ['link' => (string) $v]));
        }
    }
}
