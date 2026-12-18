import { router, useForm } from '@inertiajs/react';
import { LogIn } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Field, Input } from '@/components/ui/form';
import { Avatar } from '@/components/ui/misc';

/**
 * Dialog masuk dari halaman depan publik (docs/16 §4):
 * mendukung masuk umum maupun masuk untuk mengajukan layanan tertentu (intended),
 * serta daftar akun demo saat PORTAL_DEMO_LOGIN aktif.
 */

export interface DemoItem {
    email: string;
    name: string;
    role: string;
    role_label: string;
    group: string;
    unit?: string | null;
}

interface Props {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    serviceName?: string | null;
    intended?: string | null;
    demoAccounts: DemoItem[];
}

const demoOrder = ['Perangkat Daerah', 'Tim Verifikasi', 'Tim layanan', 'Pimpinan dan koordinator', 'Pengelola'];

export function LoginDialog({ open, onOpenChange, serviceName, intended, demoAccounts }: Props) {
    const form = useForm({
        email: '',
        password: '',
        remember: true,
        intended: intended ?? '',
    });

    const groups = demoAccounts.reduce<Record<string, DemoItem[]>>((acc, d) => ((acc[d.group] ??= []).push(d), acc), {});

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        form.transform((data) => ({ ...data, intended: intended ?? '' }));
        form.post('/login', { preserveScroll: true });
    };

    const fromPwa =
        (typeof window !== 'undefined' && window.location.search.includes('sumber=pwa')) ||
        (intended?.includes('sumber=pwa') ?? false);

    return (
        <Dialog
            open={open}
            onOpenChange={onOpenChange}
            size="md"
            title={serviceName ? `Masuk untuk mengajukan ${serviceName}` : 'Masuk ke portal'}
            description={
                fromPwa
                    ? 'Masuk sekali untuk mulai menggunakan aplikasi.'
                    : 'Gunakan akun dinas yang diberikan admin. Setelah masuk, Anda langsung diarahkan ke halaman tujuan.'
            }
        >
            <form className="space-y-4" onSubmit={submit}>
                <Field label="Email dinas" required error={form.errors.email}>
                    <Input
                        type="email"
                        autoComplete="username"
                        value={form.data.email}
                        onChange={(e) => form.setData('email', e.target.value)}
                        placeholder="nama@lampungprov.go.id"
                    />
                </Field>
                <Field label="Kata sandi" required error={form.errors.password}>
                    <Input
                        type="password"
                        autoComplete="current-password"
                        value={form.data.password}
                        onChange={(e) => form.setData('password', e.target.value)}
                    />
                </Field>
                <Button type="submit" size="lg" className="w-full" disabled={form.processing}>
                    <LogIn /> {serviceName ? 'Masuk dan lanjutkan' : 'Masuk'}
                </Button>
            </form>

            {demoAccounts.length > 0 && (
                <div className="mt-6">
                    <div className="flex items-center gap-3">
                        <span className="h-px flex-1 bg-slate-200" />
                        <span className="text-xs font-medium text-slate-500">Akun demo lokal (kata sandi: password)</span>
                        <span className="h-px flex-1 bg-slate-200" />
                    </div>
                    <div className="mt-3 max-h-60 space-y-3 overflow-y-auto pr-1 scrollbar-thin">
                        {demoOrder.filter((g) => groups[g]).map((g) => (
                            <div key={g}>
                                <p className="mb-1 text-[11px] font-semibold text-slate-500">{g}</p>
                                <div className="grid gap-1.5 sm:grid-cols-2">
                                    {groups[g].map((d) => (
                                        <button
                                            key={d.email}
                                            type="button"
                                            onClick={() => router.post('/login/demo', { email: d.email, intended: intended ?? '' })}
                                            className="flex items-center gap-2 rounded-xl bg-white p-2 text-left ring-1 ring-slate-200 transition hover:ring-brand-400"
                                        >
                                            <Avatar name={d.name} className="size-7 text-[10px]" />
                                            <span className="min-w-0">
                                                <span className="block truncate text-xs font-semibold text-ink">{d.name}</span>
                                                <span className="block truncate text-[11px] text-muted">{d.unit ?? d.role_label}</span>
                                            </span>
                                        </button>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </Dialog>
    );
}
