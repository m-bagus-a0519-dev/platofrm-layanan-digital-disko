<?php

namespace App\Workflow\Actions;

use App\Events\Workflow\CardResponded;
use App\Models\Activity;
use App\Models\CardInstance;
use App\Models\RequestItem;
use App\Models\RequestStage;
use App\Models\User;
use App\Workflow\CardService;
use App\Workflow\PhaseManager;
use App\Workflow\RequestStatusResolver;
use App\Workflow\StageGuard;
use Illuminate\Support\Facades\DB;

/**
 * OPD merespons kartu. Akibatnya bergantung pada tujuan kartu: perbaikan → verifikasi dilanjutkan,
 * opening → item kebutuhan fase itu disimpan lalu fase dibuka, tanya_opd → tahap kembali ditinjau ulang, kartu biasa → tahap lepas dari "menunggu OPD".
 */
class RespondCard
{
    public function __construct(private StageGuard $guard, private CardService $cards, private PhaseManager $phases, private RequestStatusResolver $status) {}

    public function handle(CardInstance $ci, array $values, array $files, User $user, array $items = []): void
    {
        DB::transaction(function () use ($ci, $values, $files, $user, $items) {
            $r = $this->guard->lockRequest($ci->service_request_id);
            $ci->refresh();
            if ($ci->status !== 'open' || $ci->kind !== 'request') {
                $this->guard->fail('card', 'Kartu ini sudah ditutup.');
            }
            if ($ci->purpose === 'opening') {
                $this->phases->ensureOpeningAllowed($r, $ci);
            }
            $this->cards->storeResponses($ci, $values, $files, $user, true);
            if ($ci->purpose === 'opening') {
                foreach ($items as $it) {
                    RequestItem::create(['service_request_id' => $r->id, 'package_item_id' => $it['package_item_id'], 'stage_key' => $it['stage_key'], 'data' => $it['data'] ?? []]);
                }
            }
            Activity::log($r, 'card_responded', "OPD merespons kartu \"{$ci->title}\".");
            $stage = $ci->stage;

            match ($ci->purpose) {
                'perbaikan' => $this->afterRepair($r, $stage),
                'opening' => $this->phases->openFromOpd($r),
                'tanya_opd' => CardService::setStatus($stage, 'review'),
                default => $stage ? $this->cards->syncWaitingOpd($stage) : null,
            };
            CardResponded::dispatch($r, $ci);
        });
    }

    private function afterRepair($r, RequestStage $ver): void
    {
        CardService::setStatus($ver, 'in_progress');
        RequestStage::where('service_request_id', $r->id)->where('notice', 'berkas_dikembalikan')->update(['notice' => null]);
        $this->status->sync($r);
    }
}
