<?php

namespace App\Http\Controllers;

use App\Enums\Role;
use App\Http\Requests\SubmitServiceRequest;
use App\Models\Activity;
use App\Models\Service;
use App\Models\ServiceRequest;
use App\Support\Access;
use App\Support\ApplyFormPresenter;
use App\Support\RequestExport;
use App\Support\RequestPresenter;
use App\Workflow\WorkflowEngine;
use Illuminate\Http\Request;
use Inertia\Inertia;

/** Daftar, detail, pengajuan, dan pembatalan permohonan. Logika alur ada di WorkflowEngine. */
class RequestController extends Controller
{
    public function __construct(private WorkflowEngine $engine) {}

    public function index(Request $request)
    {
        $u = $request->user();
        $q = ServiceRequest::visibleTo($u)->with(['service', 'opd', 'phases', 'stages.team', 'version']);
        $defaultTab = match (true) {
            $u->role === Role::Opd => 'semua',
            $u->isWorker() => 'tindakan',
            $u->isSupervisor() => 'pengawasan',
            $u->isCoordinator() => 'tim',
            default => 'tindakan',
        };
        $tab = $request->input('tab', $defaultTab);
        if ($tab === 'tindakan') {
            if ($u->isWorker()) {
                // Gabungan semua keanggotaan: tahap verifikasi (bila anggota Tim Verifikasi) dan tahap unit tempat ia anggota.
                $q->whereHas('stages', fn ($s) => DashboardController::myWork($s, $u)->whereIn('status', ['ready', 'in_progress', 'waiting_opd', 'review']));
            } elseif ($u->role === Role::Opd) {
                $q->whereHas('cards', fn ($c) => $c->where('kind', 'request')->where('status', 'open'));
            } else {
                $q->whereNotIn('status', ServiceRequest::CLOSED);
            }
        } elseif ($tab === 'tim') {
            $scopeIds = $u->teamScopeIds();
            $q->whereNotIn('status', ServiceRequest::CLOSED)
                ->whereHas('stages', fn ($s) => $s->whereIn('team_id', $scopeIds ?: [0])
                    ->orWhereHas('parts', fn ($p) => $p->whereIn('team_id', $scopeIds ?: [0])));
        } elseif ($tab === 'pengawasan') {
            $q->whereNotIn('status', ServiceRequest::CLOSED);
            if (! $u->hasAllTeamSupervision()) {
                $supIds = $u->supervisedTeamIds();
                $q->whereHas('stages', fn ($s) => $s->whereIn('team_id', $supIds ?: [0])
                    ->orWhereHas('parts', fn ($p) => $p->whereIn('team_id', $supIds ?: [0])));
            }
        } elseif ($tab === 'berjalan') {
            $q->whereNotIn('status', ServiceRequest::CLOSED);
        } elseif ($tab === 'selesai') {
            $q->whereIn('status', ServiceRequest::CLOSED);
        }
        if ($s = $request->input('q')) {
            $q->where(fn ($w) => $w->where('title', 'like', "%{$s}%")->orWhere('ticket_no', 'like', "%{$s}%"));
        }
        if ($status = $request->input('status')) {
            $status === 'menunggu_opd' ? ServiceRequest::scopeWaitingOpd($q) : $q->where('status', $status);
        }
        if ($svc = $request->input('service')) {
            $q->where('service_id', $svc);
        }

        return Inertia::render('Requests/Index', [
            'requests' => $q->latest('updated_at')->paginate(15)->withQueryString()->through(fn ($r) => RequestPresenter::summary($r)),
            'filters' => ['tab' => $tab, 'q' => $request->input('q'), 'status' => $request->input('status'), 'service' => $request->input('service')],
            'services' => Service::orderBy('name')->get(['id', 'name']),
            'statuses' => ServiceRequest::STATUS_LABELS + ['menunggu_opd' => 'Menunggu OPD (semua)'],
        ]);
    }

    public function show(Request $request, ServiceRequest $serviceRequest)
    {
        abort_unless(Access::canView($request->user(), $serviceRequest), 403);

        return Inertia::render('Requests/Show', RequestPresenter::detail($serviceRequest, $request->user()));
    }

    /** Satu ZIP berisi ringkasan, lampiran, dan hasil resmi, sesuai hak pengunduh (lihat RequestExport). */
    public function export(Request $request, ServiceRequest $serviceRequest)
    {
        $u = $request->user();
        abort_unless(Access::canView($u, $serviceRequest), 403);
        abort_if($serviceRequest->status === 'draft', 404);
        $path = RequestExport::build($serviceRequest, $u);
        Activity::log($serviceRequest, 'export', "{$u->name} ({$u->role->label()}) mengunduh paket dokumen permohonan.", true);

        return response()->download($path, RequestExport::filename($serviceRequest), ['Content-Type' => 'application/zip'])->deleteFileAfterSend();
    }

    public function catalog()
    {
        return Inertia::render('Portal/Catalog', ['services' => ApplyFormPresenter::catalog()]);
    }

    /** Formulir pengajuan: item yang bisa dipilih + kartu pengajuan fase pertama. */
    public function apply(Service $service)
    {
        abort_unless($service->is_active && $service->active_version_id, 404);

        return Inertia::render('Portal/Apply', ApplyFormPresenter::form($service, request()->user()));
    }

    public function submit(SubmitServiceRequest $request, Service $service)
    {
        $u = $request->user();
        $r = ServiceRequest::create([
            'service_id' => $service->id, 'service_version_id' => $service->active_version_id,
            'opd_id' => $u->opd_id, 'user_id' => $u->id, 'title' => $request->input('title'),
        ]);
        $this->engine->submit($r, $request->input('items', []), $request->input('cards', []), $request->file('files', []));

        return redirect("/permohonan/{$r->id}")->with('success', "Permohonan terkirim dengan nomor {$r->fresh()->ticket_no}.");
    }

    public function cancel(Request $request, ServiceRequest $serviceRequest)
    {
        abort_unless(Access::isOpdOf($request->user(), $serviceRequest) || $request->user()->isSuperadmin() || $request->user()->isVerifier(), 403);
        $data = $request->validate(['reason' => 'required|string|max:1000']);
        $this->engine->cancel($serviceRequest, $data['reason']);

        return back()->with('success', 'Permohonan dibatalkan.');
    }
}
