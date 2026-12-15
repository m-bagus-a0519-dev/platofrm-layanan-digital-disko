<?php

namespace App\Http\Controllers;

use App\Models\Activity;
use App\Models\Service;
use App\Models\ServiceVersion;
use App\Support\AiGuide;
use App\Support\BuilderPresenter;
use App\Support\ServiceTemplates;
use App\Workflow\ComponentRules;
use App\Workflow\DefinitionValidator;
use App\Workflow\PackageSet;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Inertia\Inertia;

/**
 * Penyusun layanan dinas (admin website). Satu definisi JSON berversi, disunting lewat mode kolom
 * atau editor diagram. Versi terbit tidak pernah diubah; perubahan selalu lewat draf baru.
 */
class ServiceBuilderController extends Controller
{
    public function index()
    {
        return Inertia::render('Services/Index', [
            'services' => Service::with(['versions', 'activeVersion'])->withCount('requests')->orderBy('name')->get()->map(fn ($s) => [
                'id' => $s->id, 'code' => $s->code, 'name' => $s->name, 'icon' => $s->icon, 'category' => $s->category, 'description' => $s->description,
                'is_active' => $s->is_active, 'requests_count' => $s->requests_count,
                'active_version' => $s->activeVersion?->number,
                'phases' => count($s->activeVersion?->definition['phases'] ?? $s->versions->first()?->definition['phases'] ?? []),
                'draft' => $s->versions->firstWhere('status', 'draft')?->only(['id', 'number']),
                'latest_id' => $s->versions->first()?->id,
                'emergency' => (($s->activeVersion ?? $s->versions->first())?->definition['verification_mode'] ?? '') === 'auto',
            ]),
        ]);
    }

    public function store(Request $request)
    {
        $d = $request->validate(['name' => 'required|string|max:200', 'category' => 'nullable|string|max:60', 'template' => 'required|in:A,B,C,D,kosong']);
        $s = Service::create(['name' => $d['name'], 'category' => $d['category'] ?? null, 'code' => self::codeFor($d['name']), 'is_active' => false]);
        $v = ServiceVersion::create(['service_id' => $s->id, 'number' => 1, 'status' => 'draft', 'definition' => ServiceTemplates::definition($d['template']), 'created_by' => $request->user()->id]);
        Activity::log(null, 'service_created', "Layanan dinas {$s->name} dibuat (templat {$d['template']}).", true);

        return redirect("/penyusun/{$s->id}/versi/{$v->id}");
    }

    public function edit(Service $service, ServiceVersion $version)
    {
        abort_unless($version->service_id === $service->id, 404);

        return Inertia::render('Services/Builder', BuilderPresenter::props($service, $version));
    }


    /** Pemeriksaan sebelum terbit untuk definisi yang sedang disunting (satu sumber aturan, dipanggil penyusun). */
    public function check(Request $request, Service $service, ServiceVersion $version)
    {
        abort_unless($version->service_id === $service->id, 404);
        $d = $request->validate(['definition' => 'required|array', 'definition.phases' => 'required|array']);

        return response()->json(['issues' => (new DefinitionValidator)->validate($request->input('definition'))]);
    }

    public function update(Request $request, Service $service, ServiceVersion $version)
    {
        abort_unless($version->service_id === $service->id, 404);
        abort_if($version->status !== 'draft', 422, 'Versi terbit tidak bisa diubah. Buat draf baru.');
        $d = $request->validate([
            'definition' => 'required|array', 'definition.phases' => 'required|array|min:1', 'layout' => 'nullable|array',
            'service.name' => 'required|string|max:200', 'service.description' => 'nullable|string|max:2000', 'service.category' => 'nullable|string|max:60', 'service.icon' => 'nullable|string|max:40',
            'definition.phases.*.items' => 'nullable|array', 'definition.phases.*.items.*' => 'integer',
            'definition.phases.*.service_cards' => 'nullable|array',
            'definition.phases.*.service_cards.*.key' => 'required|alpha_dash|max:60', 'definition.phases.*.service_cards.*.title' => 'required|string|max:200',
            'definition.phases.*.service_cards.*.description' => 'nullable|string|max:2000', 'definition.phases.*.service_cards.*.components' => 'array',
            ...ComponentRules::rules('definition.phases.*.service_cards.*.components.*', true),
        ], ComponentRules::messages('definition.phases.*.service_cards.*.components.*'),
            ['definition.phases.*.service_cards.*.title' => 'judul kartu layanan', 'definition.phases.*.service_cards.*.components.*.label' => 'label isian']);
        $service->update($d['service']);
        // Definisi disimpan utuh dari input: validated() hanya memuat kunci yang punya aturan (lihat temuan B-2).
        $version->update(['definition' => $request->input('definition'), 'layout' => $d['layout'] ?? null]);

        return back()->with('success', 'Draf tersimpan.');
    }

    public function publish(Request $request, Service $service, ServiceVersion $version)
    {
        abort_unless($version->service_id === $service->id && $version->status === 'draft', 422);
        $issues = DefinitionValidator::errors((new DefinitionValidator)->validate($version->definition));
        if ($issues) {
            return back()->with('error', 'Belum bisa diterbitkan: '.count($issues).' masalah perlu diperbaiki.');
        }
        DB::transaction(function () use ($service, $version) {
            ServiceVersion::where('service_id', $service->id)->where('status', 'published')->update(['status' => 'archived']);
            // Salinan paket saat terbit: perubahan paket berikutnya tidak mengubah layanan yang sedang berjalan (Fitur baris 41).
            $version->update(['status' => 'published', 'published_at' => now(), 'package_snapshot' => PackageSet::take($version->definition)]);
            $service->update(['active_version_id' => $version->id, 'is_active' => true]);
        });
        Activity::log(null, 'service_published', "Layanan dinas {$service->name} versi {$version->number} diterbitkan.", true);

        return back()->with('success', "Versi {$version->number} diterbitkan. Permohonan baru memakai versi ini; permohonan berjalan tetap memakai versinya.");
    }

    /** Buat draf baru dari versi mana pun. */
    public function draft(Service $service, ServiceVersion $version)
    {
        $existing = ServiceVersion::where('service_id', $service->id)->where('status', 'draft')->first();
        if ($existing) {
            return redirect("/penyusun/{$service->id}/versi/{$existing->id}")->with('success', 'Melanjutkan draf yang sudah ada.');
        }
        $v = ServiceVersion::create([
            'service_id' => $service->id, 'number' => ServiceVersion::where('service_id', $service->id)->max('number') + 1,
            'status' => 'draft', 'definition' => $version->definition, 'layout' => $version->layout, 'created_by' => auth()->id(),
        ]);

        return redirect("/penyusun/{$service->id}/versi/{$v->id}")->with('success', "Draf versi {$v->number} dibuat.");
    }

    public function toggle(Service $service)
    {
        abort_unless($service->active_version_id, 422);
        $service->update(['is_active' => ! $service->is_active]);

        return back()->with('success', $service->is_active ? 'Layanan ditampilkan di katalog OPD.' : 'Layanan disembunyikan dari katalog OPD.');
    }

    public function export(Service $service, ServiceVersion $version)
    {
        $json = ['format' => 'portal-spbe/layanan-dinas', 'format_version' => 1, 'service' => $service->only(['code', 'name', 'description', 'category', 'icon'])] + $version->definition;

        return response()->streamDownload(fn () => print (json_encode($json, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES)),
            Str::slug($service->name)."-v{$version->number}.json", ['Content-Type' => 'application/json']);
    }

    /** Panduan AI dinamis (lihat App\Support\AiGuide). Dengan versi: draf itu ikut disertakan agar AI bisa mengubahnya. */
    public function aiGuide()
    {
        return $this->guide(null, null);
    }

    public function aiGuideForVersion(Service $service, ServiceVersion $version)
    {
        abort_unless($version->service_id === $service->id, 404);

        return $this->guide($service, $version);
    }

    private function guide(?Service $service, ?ServiceVersion $version)
    {
        $md = AiGuide::markdown($service, $version);
        Activity::log(null, 'ai_guide', 'Panduan AI penyusun diunduh'.($service ? " untuk {$service->name} v{$version->number}" : '').'.', true);

        return response()->streamDownload(fn () => print ($md), AiGuide::filename($service, $version), ['Content-Type' => 'text/markdown; charset=UTF-8']);
    }

    /** Impor definisi (mis. hasil rancangan AI) ke draf. */
    public function import(Request $request, Service $service, ServiceVersion $version)
    {
        abort_if($version->status !== 'draft', 422);
        $request->validate(['file' => 'required|file|max:512']);
        $data = json_decode(file_get_contents($request->file('file')->getRealPath()), true);
        if (! is_array($data) || empty($data['phases'])) {
            return back()->with('error', 'Berkas bukan definisi layanan dinas yang valid.');
        }
        $version->update(['definition' => ['verification_mode' => $data['verification_mode'] ?? 'manual', 'phases' => $data['phases']], 'layout' => null]);

        return back()->with('success', 'Definisi diimpor ke draf. Periksa daftar masalah sebelum menerbitkan.');
    }

    /** Kode layanan dari huruf awal nama (dipakai juga tes); lihat ServiceTemplates::codeFor. */
    public static function codeFor(string $name): string
    {
        return ServiceTemplates::codeFor($name);
    }
}
