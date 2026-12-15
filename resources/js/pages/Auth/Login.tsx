import { router, useForm } from '@inertiajs/react';
import { LogIn } from 'lucide-react';
import { Logo, PageTitle, useBrand } from '@/components/Brand';
import { Tapis } from '@/components/Tapis';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/form';
import { Avatar } from '@/components/ui/misc';
import { Flash } from '@/layouts/Flash';

/** Halaman masuk; tombol akun demo hanya tampil bila PORTAL_DEMO_LOGIN aktif. */

interface Demo { email: string; name: string; role: string; role_label: string; group: string; unit?: string | null }

export default function Login({ demoAccounts }: { demoAccounts: Demo[] }) {
    const brand = useBrand();
    const form = useForm({ email: '', password: '', remember: true });
    const groups = demoAccounts.reduce<Record<string, Demo[]>>((acc, d) => ((acc[d.group] ??= []).push(d), acc), {});
    const order = ['Perangkat Daerah', 'Tim Verifikasi', 'Tim layanan', 'Pimpinan dan koordinator', 'Pengelola'];

    return (
        <>
            <PageTitle title="Masuk" />
            <Flash />
            <div className="grid min-h-screen lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
                <div className="relative hidden overflow-hidden bg-brand-950 lg:block">
                    <Tapis className="absolute inset-0 text-gold-300" opacity={0.12} />
                    <div className="absolute inset-0 bg-gradient-to-t from-brand-950 via-brand-950/70 to-transparent" />
                    <div className="relative flex h-full flex-col justify-between p-12">
                        <Logo light />
                        <div className="max-w-md">
                            <h1 className="text-[2.6rem] font-bold leading-[1.1] tracking-tight text-white">Satu pintu untuk layanan teknis SPBE.</h1>
                            <p className="mt-4 text-[15px] leading-relaxed text-brand-200">
                                Perangkat Daerah mengajukan, Tim Verifikasi memeriksa berkas, tim teknis bekerja berurutan atau bersamaan, dan semua pihak melihat kemajuan yang sama.
                            </p>
                            <div className="mt-10 flex items-center gap-2 text-xs text-brand-300">
                                {['Pengajuan', 'Verifikasi', 'Tim teknis', 'Konsolidasi', 'Hasil resmi'].map((s, i, a) => (
                                    <span key={s} className="flex items-center gap-2">
                                        <span className={i === 0 || i === a.length - 1 ? 'whitespace-nowrap rounded-full bg-gold-400 px-2.5 py-1 font-semibold text-brand-950' : 'whitespace-nowrap rounded-full bg-white/10 px-2.5 py-1 font-medium text-white'}>{s}</span>
                                        {i < a.length - 1 && <span className="h-px w-3 bg-brand-400" />}
                                    </span>
                                ))}
                            </div>
                        </div>
                        <p className="text-xs text-brand-400">{brand.institution}</p>
                    </div>
                </div>

                <div className="flex flex-col justify-center px-6 py-10 sm:px-12">
                    <div className="mx-auto w-full max-w-md">
                        <Logo className="mb-10 lg:hidden" />
                        <h2 className="text-2xl font-bold tracking-tight text-slate-900">Masuk ke portal</h2>
                        <p className="mt-1 text-sm text-slate-500">Gunakan akun dinas yang diberikan admin.</p>
                        <form
                            className="mt-8 space-y-4"
                            onSubmit={(e) => {
                                e.preventDefault();
                                form.post('/login');
                            }}
                        >
                            <Field label="Email" error={form.errors.email}>
                                <Input type="email" autoComplete="username" value={form.data.email} onChange={(e) => form.setData('email', e.target.value)} placeholder="nama@lampungprov.go.id" />
                            </Field>
                            <Field label="Kata sandi" error={form.errors.password}>
                                <Input type="password" autoComplete="current-password" value={form.data.password} onChange={(e) => form.setData('password', e.target.value)} />
                            </Field>
                            <Button type="submit" size="lg" className="w-full" disabled={form.processing}>
                                <LogIn /> Masuk
                            </Button>
                        </form>

                        {demoAccounts.length > 0 && (
                            <div className="mt-10">
                                <div className="flex items-center gap-3">
                                    <span className="h-px flex-1 bg-slate-200" />
                                    <span className="text-xs font-medium text-slate-500">Akun demo prototype (kata sandi: password)</span>
                                    <span className="h-px flex-1 bg-slate-200" />
                                </div>
                                <div className="mt-4 max-h-[46vh] space-y-4 overflow-y-auto pr-1 scrollbar-thin">
                                    {order.filter((g) => groups[g]).map((g) => (
                                        <div key={g}>
                                            <p className="mb-1.5 text-xs font-semibold text-slate-500">{g}</p>
                                            <div className="grid gap-1.5 sm:grid-cols-2">
                                                {groups[g].map((d) => (
                                                    <button
                                                        key={d.email}
                                                        onClick={() => router.post('/login/demo', { email: d.email })}
                                                        className="flex items-center gap-2.5 rounded-xl bg-white p-2 text-left ring-1 ring-slate-200 transition hover:ring-brand-300 hover:shadow-soft"
                                                    >
                                                        <Avatar name={d.name} className="size-7 text-[10px]" />
                                                        <span className="min-w-0">
                                                            <span className="block truncate text-[13px] font-semibold text-slate-800">{d.name}</span>
                                                            <span className="block truncate text-[11px] text-slate-500">{d.role === 'opd' ? d.unit : d.unit ?? d.role_label}</span>
                                                        </span>
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </>
    );
}
