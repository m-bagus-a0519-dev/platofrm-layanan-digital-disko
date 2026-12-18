import { Link, usePage } from '@inertiajs/react';
import { AlertTriangle, CalendarClock, ClipboardList, Hourglass, MessageSquareWarning, Timer } from 'lucide-react';
import { useState } from 'react';
import { CoordinationCard, type CoordTeam } from '@/components/dashboard/CoordinationCard';
import { StageItem, type StageRow } from '@/components/dashboard/StageItem';
import { SupervisionSection, type SupervisionData } from '@/components/dashboard/SupervisionSection';
import { RequestRow } from '@/components/RequestRow';
import { Card, CardHeader } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/misc';
import { Slot } from '@/components/Slot';
import AppLayout from '@/layouts/AppLayout';
import { cn, tc, timeAgo, firstName } from '@/lib/utils';
import type { RequestSummary, SharedProps } from '@/types';

/** Beranda peran internal: antrean kerja, beban tim, permohonan tertunda, pertanyaan pimpinan. */

interface Props {
    stats: { verifikasi: number; diproses: number; jeda: number; selesai: number };
    queue: StageRow[]; upcoming: StageRow[]; waitingOpd?: StageRow[];
    teamLoad: { name: string; code: string; color: string; active: number; waiting: number }[];
    stalled: RequestSummary[]; recent: RequestSummary[]; stalledDays: number;
    coordination: CoordTeam[];
    supervision?: SupervisionData | null;
    inquiries: { id: number; kind: string; message: string; from: string; team?: string; request: { id: number; ticket_no: string; title: string }; created_at: string }[];
}


const greet = () => {
    const h = new Date().getHours();
    return h < 11 ? 'Selamat pagi' : h < 15 ? 'Selamat siang' : h < 18 ? 'Selamat sore' : 'Selamat malam';
};

export default function InternalDashboard({ stats, queue, upcoming, waitingOpd = [], teamLoad, stalled, recent, inquiries, stalledDays, coordination = [], supervision = null }: Props) {
    const { user } = usePage<SharedProps>().props.auth!;
    const [focus, setFocus] = useState<'all' | 'work' | 'supervision'>('all');
    // Satu beranda untuk semua keanggotaan: antrean kerja bila anggota tim, pengawasan bila punya lingkup/pimpinan.
    const worker = user.can.work;
    const coordinator = user.can.coordinate;
    const leader = ['superadmin', 'admin_web'].includes(user.role);
    const multiTeam = user.teams.filter((t) => t.role === 'anggota').length > 1;
    const maxLoad = Math.max(1, ...teamLoad.map((t) => t.active + t.waiting));
    const teamInquiries = worker || coordinator ? inquiries : [];
    const todo = teamInquiries.length + (worker ? queue.length : 0);
    const hasBoth = (worker || coordinator) && !!supervision;
    const showWork = focus !== 'supervision';
    const showSup = focus !== 'work';

    return (
        <AppLayout title="Beranda" active="beranda">
            {/* UA-8: pegawai tanpa keanggotaan tim dan tanpa lingkup pengawasan diberi penjelasan. */}
            {user.role === 'pegawai' && !user.teams.length && !user.can.supervise && (
                <div className="mb-6 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200">
                    Anda belum tergabung dalam tim mana pun, jadi belum ada tugas atau pantauan. Minta admin website menambahkan keanggotaan tim Anda.
                </div>
            )}
            {/* Keputusan UI/UX 16 Des (docs/07) & docs/13: pekerjaan sendiri dulu, lalu pengawasan, lalu informasi. */}
            <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <p className="text-sm text-slate-500">{greet()}, {firstName(user.name)}</p>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                        {!worker && !coordinator && supervision
                            ? `Pengawasan · ${supervision.label}`
                            : todo === 0
                                ? 'Tidak ada yang perlu Anda kerjakan sekarang'
                                : `${todo} hal perlu Anda kerjakan`}
                    </h1>
                </div>
                <div className="flex flex-col items-start gap-2 sm:items-end">
                    {hasBoth && (
                        <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-xs font-medium">
                            {([['all', 'Semua'], ['work', 'Pekerjaan saya'], ['supervision', 'Pengawasan']] as const).map(([v, lbl]) => (
                                <button key={v} type="button" onClick={() => setFocus(v)}
                                    className={cn('rounded-md px-2.5 py-1 transition', focus === v ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900')}>
                                    {lbl}
                                </button>
                            ))}
                        </div>
                    )}
                    <p className="flex flex-wrap gap-x-3 text-sm text-slate-500">
                        {[
                            ['di Tim Verifikasi', stats.verifikasi, '/permohonan?tab=semua&status=verifikasi'],
                            ['dikerjakan tim', stats.diproses, '/permohonan?tab=semua&status=diproses'],
                            ['menunggu OPD', stats.jeda, '/permohonan?tab=semua&status=menunggu_opd'],
                            ['selesai', stats.selesai, '/permohonan?tab=selesai'],
                        ].map(([label, value, href]) => (
                            <Link key={label as string} href={href as string} className="hover:text-brand-700 hover:underline"><b className="font-semibold tabular-nums text-slate-700">{value}</b> {label}</Link>
                        ))}
                    </p>
                </div>
            </div>

            {showWork && (todo > 0 || worker) && (
                <Card className="mb-6 ring-brand-200">
                    <CardHeader title="Perlu tindakan Anda" description="Urut dari yang paling mendesak." />
                    {todo ? (
                        <ul className="divide-y divide-slate-100 border-t border-slate-100">
                            {teamInquiries.map((q) => (
                                <TodoRow key={`q${q.id}`} href={`/permohonan/${q.request.id}`} tag={q.kind === 'teguran' ? 'Teguran pimpinan' : 'Pertanyaan pimpinan'} tone="rose"
                                    title={`${q.request.ticket_no} — ${q.request.title}`} sub={`${q.from}: "${q.message}"`} cta="Jawab" />
                            ))}
                            {queue.map((s) => (
                                <TodoRow key={s.id} href={`/permohonan/${s.request.id}`}
                                    tag={s.status === 'review' ? 'Tinjauan ulang' : s.status === 'ready' ? 'Siap dikerjakan' : s.mine ? 'Sedang Anda kerjakan' : 'Sedang dikerjakan tim'}
                                    tone={s.status === 'review' ? 'rose' : s.status === 'ready' ? 'emerald' : 'amber'}
                                    title={`${s.name} — ${s.request.title}`}
                                    sub={`${s.request.ticket_no} · ${s.request.opd}${multiTeam ? ` · ${s.team}` : ''}${s.assignee && !s.mine ? ` · dikerjakan ${s.assignee}` : ''} · ${timeAgo(s.since)}`}
                                    cta={s.status === 'review' ? 'Jawab tinjauan' : s.status === 'ready' ? 'Mulai kerjakan' : 'Lanjutkan'} />
                            ))}
                        </ul>
                    ) : (
                        <EmptyState icon={<ClipboardList />} title="Antrean kosong">Tugas baru muncul di sini saat langkah sebelumnya selesai.</EmptyState>
                    )}
                </Card>
            )}

            {showSup && supervision && <SupervisionSection data={supervision} stalledDays={stalledDays} />}

            {showWork && worker && (
                <div className="mb-6 grid grid-cols-[minmax(0,1fr)] gap-6 md:grid-cols-2 xl:grid-cols-3">
                    <Card>
                        <CardHeader title={<span className="flex items-center gap-2"><Hourglass className="size-4 text-amber-500" /> Menunggu OPD</span>} />
                        {waitingOpd.length ? <ul className="divide-y divide-slate-100 border-t border-slate-100">{waitingOpd.map((s) => <StageItem key={s.id} s={s} compact />)}</ul> : <p className="px-5 pb-5 text-sm text-slate-500">Tidak ada.</p>}
                    </Card>
                    <Card>
                        <CardHeader title={<span className="flex items-center gap-2"><CalendarClock className="size-4 text-slate-500" /> Akan datang</span>} />
                        {upcoming.length ? <ul className="divide-y divide-slate-100 border-t border-slate-100">{upcoming.map((s) => <StageItem key={s.id} s={s} compact />)}</ul> : <p className="px-5 pb-5 text-sm text-slate-500">Tidak ada.</p>}
                    </Card>
                    <Card>
                        <CardHeader title={<span className="flex items-center gap-2"><Timer className="size-4 text-rose-500" /> Lama tidak bergerak</span>} description={`Lebih dari ${stalledDays} hari tanpa perubahan.`} />
                        {stalled.length ? (
                            <ul className="divide-y divide-slate-100 border-t border-slate-100">
                                {stalled.map((r) => (
                                    <li key={r.id}><Link href={`/permohonan/${r.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-slate-50"><AlertTriangle className="size-4 shrink-0 text-rose-500" /><span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium text-slate-800">{r.title}</span><span className="text-xs text-slate-500">{r.ticket_no} — {timeAgo(r.updated_at)}</span></span></Link></li>
                                ))}
                            </ul>
                        ) : <p className="px-5 pb-5 text-sm text-slate-500">Semua permohonan bergerak.</p>}
                    </Card>
                </div>
            )}

            <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
                <div className="space-y-6">
                    {coordination.map((t) => <CoordinationCard key={t.id} t={t} />)}
                    {leader && (
                        <Card>
                            <CardHeader title="Beban tim saat ini" description="Tahap aktif dan tahap yang akan datang per tim." />
                            <div className="space-y-3 px-5 pb-5">
                                {teamLoad.map((t) => (
                                    <div key={t.code} className="grid grid-cols-[minmax(0,220px)_1fr_auto] items-center gap-4">
                                        <span className="truncate text-sm text-slate-700">{t.name.replace(/^Tim /, '')}</span>
                                        <div className="flex h-2.5 overflow-hidden rounded-full bg-slate-100">
                                            <div className={tc(t.color).dot} style={{ width: `${(t.active / maxLoad) * 100}%` }} />
                                            <div className="bg-slate-300" style={{ width: `${(t.waiting / maxLoad) * 100}%` }} />
                                        </div>
                                        <span className="w-20 text-right text-xs tabular-nums text-slate-500">{t.active} aktif · {t.waiting}</span>
                                    </div>
                                ))}
                                <p className="pt-1 text-xs text-slate-400">Abu-abu = tahap yang belum mulai (menunggu tahap sebelumnya).</p>
                            </div>
                        </Card>
                    )}
                    <Card>
                        <CardHeader title="Aktivitas terbaru" description="Informasi saja." action={<Link href="/permohonan?tab=semua" className="text-sm font-medium text-brand-700 hover:underline">Semua permohonan</Link>} />
                        <div className="divide-y divide-slate-100 border-t border-slate-100">{recent.map((r) => <RequestRow key={r.id} r={r} />)}</div>
                    </Card>
                </div>

                <div className="space-y-6">
                    {!worker && !supervision && inquiries.length > 0 && (
                        <Card className="ring-amber-200">
                            <CardHeader title={<span className="flex items-center gap-2"><MessageSquareWarning className="size-4 text-amber-600" /> Pertanyaan pimpinan</span>} description={user.role === 'pimpinan' ? 'Pertanyaan Anda yang belum dijawab.' : 'Menunggu jawaban tim Anda.'} />
                            <ul className="divide-y divide-slate-100 border-t border-slate-100">
                                {inquiries.map((q) => (
                                    <li key={q.id}>
                                        <Link href={`/permohonan/${q.request.id}`} className="block px-5 py-3 hover:bg-slate-50">
                                            <p className="text-sm text-slate-800">{q.message}</p>
                                            <p className="mt-1 text-xs text-slate-500">
                                                <span className={q.kind === 'teguran' ? 'font-semibold text-rose-600' : 'font-semibold text-amber-700'}>{q.kind === 'teguran' ? 'Teguran' : 'Pertanyaan'}</span> dari {q.from} untuk {q.team ?? 'Tim Verifikasi'} — {q.request.ticket_no}
                                            </p>
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </Card>
                    )}
                    {!worker && !supervision && <Card>
                        <CardHeader title={<span className="flex items-center gap-2"><Timer className="size-4 text-rose-500" /> Lama tidak bergerak</span>} description={`Tidak ada perubahan lebih dari ${stalledDays} hari. Ambang SLA resmi menunggu regulasi.`} />
                        {stalled.length ? (
                            <ul className="divide-y divide-slate-100 border-t border-slate-100">
                                {stalled.map((r) => (
                                    <li key={r.id}>
                                        <Link href={`/permohonan/${r.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-slate-50">
                                            <AlertTriangle className="size-4 shrink-0 text-rose-500" />
                                            <span className="min-w-0 flex-1">
                                                <span className="block truncate text-sm font-medium text-slate-800">{r.title}</span>
                                                <span className="text-xs text-slate-500">{r.ticket_no} — {timeAgo(r.updated_at)}</span>
                                            </span>
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <p className="px-5 pb-5 text-sm text-slate-500">Semua permohonan bergerak.</p>
                        )}
                    </Card>}
                </div>
            </div>
            <Slot name="dashboard.internal.bottom" />
        </AppLayout>
    );
}

/** Satu baris "Perlu tindakan Anda": jenis, apa yang harus dilakukan, satu tombol. */
function TodoRow({ href, tag, tone, title, sub, cta }: { href: string; tag: string; tone: 'rose' | 'emerald' | 'amber'; title: string; sub: string; cta: string }) {
    const tones = { rose: 'bg-rose-50 text-rose-800', emerald: 'bg-emerald-50 text-emerald-800', amber: 'bg-amber-50 text-amber-900' };
    return (
        <li className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center">
            <span className={cn('self-start rounded-md px-2 py-0.5 text-xs font-semibold sm:self-center', tones[tone])}>{tag}</span>
            <span className="min-w-0 flex-1">
                <span className="block font-semibold text-slate-900">{title}</span>
                <span className="block text-sm text-slate-600">{sub}</span>
            </span>
            <Link href={href} className="shrink-0 rounded-lg bg-brand-800 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-900">{cta}</Link>
        </li>
    );
}
