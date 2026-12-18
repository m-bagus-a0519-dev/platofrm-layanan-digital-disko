import { Link, router, usePage } from '@inertiajs/react';
import { ArrowUpRight, Inbox, Megaphone, Search } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Icon } from '@/components/icons';
import { NotificationPromptCard } from '@/components/pwa/NotificationGate';
import { Tapis } from '@/components/Tapis';
import { buttonClass } from '@/components/ui/button';
import { Card, CardHeader } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/misc';
import PortalLayout from '@/layouts/PortalLayout';
import { timeAgo, firstName } from '@/lib/utils';
import type { RequestSummary, SharedProps } from '@/types';

/**
 * Beranda OPD (keputusan UI/UX 16 Des, docs/07): OPD membuka beranda untuk mengajukan layanan atau memantau permohonan,
 * jadi keduanya setara. Atas: cari layanan + kartu "Menunggu Anda". Bawah: permohonan berjalan dan layanan.
 */

interface Ask { title: string; team: string | null; since: string }
interface Props {
    stats: { active: number; action: number; done: number };
    needAction: (RequestSummary & { asks?: Ask[] })[];
    recent: RequestSummary[];
    services: { id: number; code: string; name: string; icon: string; category: string; description: string }[];
    announcements: { id: number; title: string; sender: string; kind: string; kind_label: string; starts_on: string | null; ends_on: string | null; pending_ack: boolean }[];
}

const greeting = () => {
    const h = new Date().getHours();
    return h < 11 ? 'Selamat pagi' : h < 15 ? 'Selamat siang' : h < 18 ? 'Selamat sore' : 'Selamat malam';
};

export default function OpdDashboard({ stats, needAction, recent, services, announcements = [] }: Props) {
    const user = usePage<SharedProps>().props.auth!.user;
    const [q, setQ] = useState('');
    const running = recent.filter((r) => !['selesai', 'ditolak', 'dibatalkan', 'tidak_dilanjutkan', 'draft'].includes(r.status));
    const first = needAction[0];
    const ask = first?.asks?.[0];
    const search = (e: React.FormEvent) => {
        e.preventDefault();
        router.get('/layanan', q ? { q } : {});
    };

    const hero = (
        <section className="relative overflow-hidden bg-brand-950">
            <Tapis className="absolute inset-0 text-gold-300" opacity={0.08} />
            <div className="relative mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] items-center gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
                <div>
                    <p className="text-sm font-medium text-gold-300">{greeting()}, {firstName(user.name)} · {user.opd?.short || user.opd?.name}</p>
                    <h1 className="mt-2 text-3xl font-bold tracking-tight text-white">Layanan SPBE apa yang Anda butuhkan?</h1>
                    <form onSubmit={search} role="search" className="mt-5 flex items-center gap-2 rounded-xl bg-white p-1.5 pl-4">
                        <Search className="size-[18px] shrink-0 text-slate-400" aria-hidden />
                        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Cari layanan"
                            placeholder="subdomain, aplikasi, rapat daring" className="min-w-0 flex-1 border-0 bg-transparent py-2 text-[15px] outline-none" />
                        <button className="rounded-lg bg-gold-400 px-4 py-2 text-sm font-semibold text-brand-950 hover:bg-gold-300">Cari</button>
                    </form>
                </div>
                {first ? (
                    <div className="rounded-xl bg-white p-5">
                        <Badge tone="amber">{needAction.length > 1 ? `${needAction.length} permohonan menunggu Anda` : 'Menunggu Anda'}</Badge>
                        <p className="mt-2 font-semibold text-slate-900">{first.title}</p>
                        <p className="mt-1 text-sm text-slate-600">
                            {ask ? <>{ask.team ?? 'Tim'} meminta: {ask.title}. Diminta {timeAgo(ask.since)}.</> : 'Ada formulir yang menunggu isian Anda.'}
                        </p>
                        <Link href={`/permohonan/${first.id}`} className={buttonClass() + ' mt-3'}>Isi sekarang</Link>
                    </div>
                ) : (
                    <div className="rounded-xl bg-white/[0.07] p-5 ring-1 ring-white/10">
                        <p className="text-sm font-semibold text-white">Tidak ada yang menunggu Anda</p>
                        <p className="mt-1 text-sm text-brand-200">{stats.active} permohonan berjalan · {stats.done} selesai</p>
                    </div>
                )}
            </div>
        </section>
    );

    return (
        <PortalLayout title="Beranda" active="beranda" hero={hero}>
            <NotificationPromptCard
                title="Aktifkan notifikasi"
                description="Agar Anda langsung tahu saat tim meminta data, berkas dikembalikan, atau hasil akhir terbit."
            />
            {announcements.some((a) => a.pending_ack) && (
                <Link href="/pemberitahuan" className="mb-6 flex items-center gap-3 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200 hover:bg-amber-100">
                    <Megaphone className="size-4 shrink-0" />
                    <span className="flex-1">Ada pemberitahuan dari dinas yang meminta konfirmasi Anda.</span>
                    <span className="font-medium">Lihat</span>
                </Link>
            )}

            <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-2">
                <Card>
                    <CardHeader title="Permohonan berjalan" action={<Link href="/permohonan" className="text-sm font-medium text-brand-700 hover:underline">Semua permohonan</Link>} />
                    {running.length ? (
                        <ul className="divide-y divide-slate-100 border-t border-slate-100">
                            {running.map((r) => <Running key={r.id} r={r} />)}
                        </ul>
                    ) : (
                        <EmptyState icon={<Inbox />} title="Belum ada permohonan berjalan">Pilih layanan di samping untuk mengajukan.</EmptyState>
                    )}
                </Card>
                <Card>
                    <CardHeader title="Ajukan layanan" action={<Link href="/layanan" className="text-sm font-medium text-brand-700 hover:underline">Katalog lengkap</Link>} />
                    <div className="grid grid-cols-[minmax(0,1fr)] gap-2.5 border-t border-slate-100 p-4 sm:grid-cols-2">
                        {services.slice(0, 6).map((s) => (
                            <Link key={s.id} href={`/layanan/${s.code}/ajukan`} className="group flex items-start gap-3 rounded-xl p-3 ring-1 ring-slate-200 transition hover:ring-brand-300">
                                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-800"><Icon name={s.icon} className="size-[18px]" /></span>
                                <span className="min-w-0 flex-1">
                                    <span className="block text-xs text-slate-500">{s.category}</span>
                                    <span className="block text-sm font-semibold text-slate-800">{s.name}</span>
                                </span>
                                <ArrowUpRight className="size-4 shrink-0 text-slate-300 group-hover:text-brand-700" />
                            </Link>
                        ))}
                    </div>
                </Card>
            </div>
        </PortalLayout>
    );
}

/** Satu permohonan berjalan: batang kemajuan dan satu kalimat posisi (siapa sedang mengerjakan apa). */
function Running({ r }: { r: RequestSummary }) {
    const now = r.active_stages[0];
    const where = r.status === 'perbaikan' || r.status === 'jeda' ? 'Menunggu Anda' : now ? `${now.team}: ${now.name}` : r.status_label;
    return (
        <li>
            <Link href={`/permohonan/${r.id}`} className="block px-5 py-3.5 hover:bg-slate-50">
                <span className="flex items-baseline justify-between gap-3">
                    <span className="truncate font-semibold text-slate-900">{r.title}</span>
                    <span className="shrink-0 text-xs text-slate-500">{r.ticket_no}</span>
                </span>
                <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-valuenow={r.progress} aria-valuemin={0} aria-valuemax={100} aria-label="Kemajuan">
                    <span className="block h-full rounded-full bg-emerald-600" style={{ width: `${Math.max(4, r.progress)}%` }} />
                </span>
                <span className="mt-1.5 block text-sm text-slate-600">{r.service.name} · {where}</span>
            </Link>
        </li>
    );
}
