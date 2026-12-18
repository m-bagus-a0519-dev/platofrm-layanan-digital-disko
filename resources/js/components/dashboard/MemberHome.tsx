import { Link } from '@inertiajs/react';
import { ArrowRight, CalendarClock, CheckCircle2, ClipboardList, Hourglass, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { StageItem, type StageRow } from '@/components/dashboard/StageItem';
import { Slot } from '@/components/Slot';
import { Tapis } from '@/components/Tapis';
import { Card, CardHeader } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/misc';
import { cn, timeAgo } from '@/lib/utils';

/**
 * Beranda anggota tim (docs/16 §6):
 * kartu sorotan tapis "Tugas berikutnya", antrean berlabel + kotak cari klien,
 * kartu Menunggu pihak lain & Akan datang, serta kolom kanan (Minggu ini, Kontribusi bulan ini, slot modul).
 */

export interface MemberData {
    teams: string[];
    totalTodo: number;
    nextTask: { kind: string; tag: string; title: string; sub: string; href: string; cta: string } | null;
    inquiries: { id: number; kind: string; message: string; from: string; team: string; request: { id: number; ticket_no: string; title: string }; created_at: string }[];
    queue: StageRow[];
    waitingOpd: StageRow[];
    upcoming: (StageRow & { estimate?: { steps_ahead: number; estimate_days: number | null; label: string } })[];
    thisWeek: { label: string; title: string; href: string; urgent: boolean }[];
    contribution: { done_month: number; avg_days: number | null };
}

export function MemberHome({ data }: { data: MemberData }) {
    const [search, setSearch] = useState('');
    const multiTeam = data.teams.length > 1;

    const q = search.trim().toLowerCase();
    const filteredInquiries = useMemo(
        () => (q ? data.inquiries.filter((x) => `${x.request.ticket_no} ${x.request.title} ${x.message} ${x.from}`.toLowerCase().includes(q)) : data.inquiries),
        [data.inquiries, q],
    );
    const filteredQueue = useMemo(
        () => (q ? data.queue.filter((s) => `${s.request.ticket_no} ${s.request.title} ${s.request.opd} ${s.name} ${s.team}`.toLowerCase().includes(q)) : data.queue),
        [data.queue, q],
    );

    return (
        <section className="mb-8 grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
            <div className="min-w-0 space-y-6">
                {/* Kartu sorotan "Tugas berikutnya" berlatar tapis navy */}
                {data.nextTask && (
                    <div className="relative overflow-hidden rounded-2xl bg-brand-900 p-6 text-white">
                        <Tapis className="pointer-events-none absolute inset-0 text-gold-400" opacity={0.13} />
                        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                            <div className="min-w-0">
                                <span className="inline-flex items-center rounded-full bg-white/12 px-2.5 py-0.5 text-xs font-semibold text-gold-300">
                                    Tugas berikutnya · {data.nextTask.tag}
                                </span>
                                <h2 className="mt-2 text-lg font-extrabold tracking-tight text-white sm:text-xl">{data.nextTask.title}</h2>
                                <p className="mt-1 truncate text-sm text-brand-200">{data.nextTask.sub}</p>
                            </div>
                            <Link
                                href={data.nextTask.href}
                                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-gold-400 px-5 py-2.5 text-sm font-bold text-brand-950 transition hover:bg-gold-300"
                            >
                                {data.nextTask.cta} <ArrowRight className="size-4" />
                            </Link>
                        </div>
                    </div>
                )}

                {/* Antrean Anda + kotak cari klien */}
                <Card className="rounded-2xl border border-line shadow-none ring-0">
                    <div className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <h2 className="text-base font-bold text-ink">Antrean Anda</h2>
                            <p className="text-xs text-muted">Diurutkan dari yang paling mendesak.</p>
                        </div>
                        <label className="relative w-full sm:w-72">
                            <span className="sr-only">Cari di antrean: tiket, aplikasi, OPD</span>
                            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                            <input
                                type="search"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Cari di antrean: tiket, aplikasi, OPD"
                                className="h-9 w-full rounded-xl border border-line bg-canvas pl-9 pr-3 text-xs text-ink placeholder:text-slate-400 focus:border-brand-400 focus:bg-white focus:outline-none"
                            />
                        </label>
                    </div>
                    {filteredInquiries.length + filteredQueue.length > 0 ? (
                        <ul className="divide-y divide-slate-100 border-t border-slate-100">
                            {filteredInquiries.map((inq) => (
                                <li key={`inq-${inq.id}`} className="flex flex-col gap-3 px-5 py-3.5 sm:flex-row sm:items-center">
                                    <span className="self-start rounded-md bg-[#FDECEC] px-2 py-0.5 text-xs font-semibold text-[#8A1F1F] sm:self-center">
                                        {inq.kind === 'teguran' ? 'Teguran pimpinan' : 'Pertanyaan pimpinan'}
                                    </span>
                                    <span className="min-w-0 flex-1">
                                        <span className="block truncate text-sm font-semibold text-ink">{inq.request.ticket_no} — {inq.request.title}</span>
                                        <span className="block truncate text-xs text-muted">{inq.from}: "{inq.message}"</span>
                                    </span>
                                    <Link href={`/permohonan/${inq.request.id}`} className="shrink-0 rounded-xl bg-brand-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-brand-800">
                                        Jawab
                                    </Link>
                                </li>
                            ))}
                            {filteredQueue.map((s) => {
                                const tag = s.status === 'review' ? 'Tinjauan ulang' : s.status === 'ready' ? 'Siap dikerjakan' : s.mine ? 'Sedang Anda kerjakan' : 'Sedang dikerjakan tim';
                                const tone = s.status === 'review' ? 'bg-[#FDECEC] text-[#8A1F1F]' : s.status === 'ready' ? 'bg-[#E2F4EE] text-[#0B5B46]' : 'bg-[#FCF1DC] text-[#7A4A06]';
                                return (
                                    <li key={s.id} className="flex flex-col gap-3 px-5 py-3.5 sm:flex-row sm:items-center">
                                        <span className={cn('self-start rounded-md px-2 py-0.5 text-xs font-semibold sm:self-center', tone)}>{tag}</span>
                                        <span className="min-w-0 flex-1">
                                            <span className="block truncate text-sm font-semibold text-ink">{s.name} — {s.request.title}</span>
                                            <span className="block truncate text-xs text-muted">
                                                {s.request.ticket_no} · {s.request.opd}{multiTeam ? ` · ${s.team}` : ''}{s.assignee && !s.mine ? ` · ${s.assignee}` : ''} · {timeAgo(s.since)}
                                            </span>
                                        </span>
                                        <Link href={`/permohonan/${s.request.id}`} className="shrink-0 rounded-xl bg-brand-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-brand-800">
                                            {s.status === 'review' ? 'Jawab tinjauan' : s.status === 'ready' ? 'Mulai kerjakan' : 'Lanjutkan'}
                                        </Link>
                                    </li>
                                );
                            })}
                        </ul>
                    ) : (
                        <EmptyState icon={<ClipboardList />} title={q ? 'Tidak ada antrean yang cocok' : 'Antrean kosong'}>
                            {q ? 'Coba kata kunci lain.' : 'Tugas baru muncul di sini saat langkah sebelumnya selesai.'}
                        </EmptyState>
                    )}
                </Card>

                {/* Dua kartu: Segera giliran Anda (dengan perkiraan) & Menunggu pihak lain (terlipat di HP) */}
                <div className="grid grid-cols-[minmax(0,1fr)] gap-6 md:grid-cols-2">
                    <Card className="rounded-2xl border border-line shadow-none ring-0">
                        <CardHeader title={<span className="flex items-center gap-2"><CalendarClock className="size-4 text-brand-700" /> Segera giliran Anda</span>} description="Langkah mendatang beserta perkiraan giliran." />
                        {data.upcoming.length ? (
                            <ul className="divide-y divide-slate-100 border-t border-slate-100">
                                {data.upcoming.map((s) => (
                                    <li key={s.id}>
                                        <Link href={`/permohonan/${s.request.id}`} className="block px-5 py-3 hover:bg-slate-50">
                                            <p className="truncate text-sm font-semibold text-ink">{s.name} — {s.request.title}</p>
                                            <p className="mt-0.5 text-xs text-muted">
                                                {s.request.ticket_no} · {s.request.opd}
                                                {s.estimate && <span className="ml-1.5 font-semibold text-brand-700">· {s.estimate.label}</span>}
                                            </p>
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <p className="px-5 pb-5 text-sm text-muted">Tidak ada langkah mendatang.</p>
                        )}
                    </Card>
                    <details className="rounded-2xl border border-line bg-white md:open" open>
                        <summary className="flex cursor-pointer list-none items-center justify-between px-5 py-4 text-sm font-bold text-ink">
                            <span className="flex items-center gap-2"><Hourglass className="size-4 text-amber-600" /> Menunggu pihak lain</span>
                            <span className="text-xs font-medium text-muted">({data.waitingOpd.length})</span>
                        </summary>
                        {data.waitingOpd.length ? (
                            <ul className="divide-y divide-slate-100 border-t border-slate-100">{data.waitingOpd.map((s) => <StageItem key={s.id} s={s} compact />)}</ul>
                        ) : (
                            <p className="px-5 pb-5 text-sm text-muted">Tidak ada yang menunggu OPD.</p>
                        )}
                    </details>
                </div>
            </div>

            {/* Kolom kanan 340px: Minggu ini, Kontribusi bulan ini, slot modul */}
            <aside className="space-y-6">
                <Card className="rounded-2xl border border-line shadow-none ring-0">
                    <CardHeader title="Minggu ini" description="Teguran dan langkah yang perlu diselesaikan segera." />
                    {data.thisWeek.length ? (
                        <ul className="divide-y divide-slate-100 border-t border-slate-100">
                            {data.thisWeek.map((item, i) => (
                                <li key={i}>
                                    <Link href={item.href} className="block px-5 py-3 hover:bg-slate-50">
                                        <span className={cn('inline-block rounded px-1.5 py-0.5 text-[11px] font-semibold', item.urgent ? 'bg-[#FDECEC] text-[#8A1F1F]' : 'bg-[#E7EEFB] text-[#1F3E85]')}>
                                            {item.label}
                                        </span>
                                        <span className="mt-1 block truncate text-sm font-medium text-ink">{item.title}</span>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="px-5 pb-5 text-sm text-muted">Tidak ada tenggat mendesak minggu ini.</p>
                    )}
                </Card>

                <Card className="rounded-2xl border border-line shadow-none ring-0">
                    <CardHeader title={<span className="flex items-center gap-2"><CheckCircle2 className="size-4 text-[#0B5B46]" /> Kontribusi Anda bulan ini</span>} />
                    <div className="grid grid-cols-2 gap-3 px-5 pb-5">
                        <div className="rounded-xl bg-canvas p-3.5">
                            <p className="text-2xl font-extrabold tabular-nums text-ink">{data.contribution.done_month}</p>
                            <p className="mt-0.5 text-xs text-muted">Langkah selesai</p>
                        </div>
                        <div className="rounded-xl bg-canvas p-3.5">
                            <p className="text-2xl font-extrabold tabular-nums text-ink">
                                {data.contribution.avg_days !== null ? `${data.contribution.avg_days} hr` : '—'}
                            </p>
                            <p className="mt-0.5 text-xs text-muted">Rata-rata waktu</p>
                        </div>
                    </div>
                </Card>

                <Slot name="dashboard.member.aside" />
            </aside>
        </section>
    );
}
