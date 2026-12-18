<?php

namespace App\Http\Controllers;

use App\Enums\Role;
use App\Models\Activity;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;

/** Masuk, keluar, dan login cepat akun demo (hanya bila config portal.demo_login aktif). */
class AuthController extends Controller
{
    public function show()
    {
        return Inertia::render('Auth/Login', ['demoAccounts' => self::demoAccounts()]);
    }

    /** Akun demo untuk masuk cepat dan pengalih akun (hanya bila PORTAL_DEMO_LOGIN aktif), dikelompokkan menurut pekerjaannya. */
    public static function demoAccounts(): array
    {
        if (! config('portal.demo_login')) {
            return [];
        }

        return User::with(['memberships.team', 'supervisionScopes.team', 'opd'])->where('is_active', true)->orderBy('id')->get()->map(fn (User $u) => [
            'email' => $u->email, 'name' => $u->name, 'role' => $u->role->value, 'role_label' => $u->role->label(),
            'group' => match (true) {
                $u->role === Role::Opd => 'Perangkat Daerah',
                $u->role === Role::Pegawai && $u->isVerifier() => 'Tim Verifikasi',
                $u->role === Role::Pegawai && $u->isWorker() => 'Tim layanan',
                $u->role === Role::Pimpinan || $u->isCoordinator() || $u->isSupervisor() => 'Pimpinan dan koordinator',
                default => 'Pengelola',
            },
            'unit' => $u->opd?->name ?? (implode(' · ', array_filter([$u->membershipLabel(), $u->role === Role::Pegawai && $u->supervisionLabel() ? 'Awasi: '.$u->supervisionLabel() : ''])) ?: $u->title),
        ])->values()->all();
    }

    public function login(Request $request)
    {
        $request->merge(['email' => mb_strtolower(trim((string) $request->input('email')))]);
        $data = $request->validate(['email' => 'required|email', 'password' => 'required']);
        if (! Auth::attempt($data + ['is_active' => true], $request->boolean('remember'))) {
            return back()->withErrors(['email' => 'Email atau kata sandi salah.']);
        }
        $request->session()->regenerate();
        Activity::log(null, 'login', Auth::user()->name.' masuk.', true);

        return redirect()->intended('/beranda');
    }

    /** Login cepat akun demo. Hanya aktif bila config portal.demo_login = true. */
    public function demo(Request $request)
    {
        abort_unless(config('portal.demo_login'), 404);
        $user = User::where('email', $request->input('email'))->where('is_active', true)->firstOrFail();
        if (Auth::check()) {
            Activity::log(null, 'demo_switch', Auth::user()->name." berganti akun demo ke {$user->name}.", true);
        }
        Auth::login($user);
        $request->session()->regenerate();

        return redirect('/beranda');
    }

    public function logout(Request $request)
    {
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect('/login');
    }
}
