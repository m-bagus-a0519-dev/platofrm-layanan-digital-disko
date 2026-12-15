<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Activity;
use App\Models\FeatureSwitch;
use Illuminate\Http\Request;
use Inertia\Inertia;

/** Halaman superadmin: sakelar fitur dan jejak audit. */
class SystemController extends Controller
{
    public function switches()
    {
        return Inertia::render('Admin/Switches', [
            'switches' => FeatureSwitch::orderBy('group')->orderBy('label')->get(['id', 'key', 'label', 'description', 'status', 'group']),
        ]);
    }

    public function updateSwitch(Request $request, FeatureSwitch $switch)
    {
        $d = $request->validate(['status' => 'required|in:active,inactive,idea']);
        $switch->update($d);
        Activity::log(null, 'switch', "Sakelar \"{$switch->label}\" diubah menjadi {$d['status']}.", true);

        return back()->with('success', 'Sakelar diperbarui.');
    }

    public function audit(Request $request)
    {
        $q = Activity::with(['user', 'request'])->orderByDesc('id');
        if ($s = $request->input('q')) {
            $q->where('description', 'like', "%{$s}%");
        }

        return Inertia::render('Admin/Audit', [
            'items' => $q->paginate(30)->withQueryString()->through(fn ($a) => [
                'id' => $a->id, 'action' => $a->action, 'description' => $a->description, 'internal' => $a->internal,
                'user' => $a->user?->name, 'role' => $a->user?->unitLabel(), 'created_at' => $a->created_at->toIso8601String(),
                'request' => $a->request ? ['id' => $a->request->id, 'ticket_no' => $a->request->ticket_no] : null,
            ]),
            'filters' => $request->only('q'),
        ]);
    }
}
