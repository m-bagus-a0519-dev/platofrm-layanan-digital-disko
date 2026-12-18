import { Link, router } from '@inertiajs/react';
import { AlertTriangle, CheckCircle2, FileCheck2, Hourglass, MessageSquareWarning, Search, Timer } from 'lucide-react';
import { useMemo, useState } from 'react';
import { InquiryDialog } from '@/components/request/RequestDialogs';
import { Slot } from '@/components/Slot';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardHeader } from '@/components/ui/card';
import { Select } from '@/components/ui/form';
import { cn, tc, timeAgo } from '@/lib/utils';

/**
 * Beranda pengawas "Ringkasan layanan SPBE" (docs/16 §8):
 * pemilih lingkup, 4 kartu KPI, daftar Perlu perhatian Anda + cari + Tegur tim,
 * dua grafik batang (masuk per minggu 8 minggu & beban per tim), kolom kanan, dan slot modul (hanya tampil bila terdaftar).
 */

export interface SupervisorAttention {
    id: number;
    ticket_no: string;
    title: string;
    service: string;
    opd: string;
    team: string;
    stage: string;
    days_stalled: number;
    can_inquire: boolean;
    inquiry_teams: { id: number; name: string }[];
}

export interface SupervisorData {
    label: string;
    active_scope: string;
    scope_options: { value: string; label: string }[];
    updated_at: string;
    kpis: { running: number; done_30d: number; avg_work_days: number | null; stalled: number; waiting_opd: number };
    attention: SupervisorAttention[];
    weekly_incoming: { label: string; count: number }[];
    team_load: { id: number; name: string; code: string; color: string; bidang?: string | null; active: number; stalled: number; waiting: number; is_mine: boolean }[];
    inquiries: { id: number; kind: string; message: string; team: string; answered: boolean; request: { id: number; ticket_no: string; title: string }; created_at: string }[];
    top_services: { name: string; count: number }[];
    recent_results: { id: number; title: string; request: { id: number; ticket_no: string; opd: string }; created_at: string }[];
}

export function SupervisorHome({ data, stalledDays }: { data: SupervisorData; stalledDays: number }) {
    const [search, setSearch] = useState('');
    const [target, setTarget] = useState<SupervisorAttention | null>(null);

    const q = search.trim().toLowerCase();
    const attention = useMemo(
        () => (q ? data.attention.filter((r) => `${r.ticket_no} ${r.title} ${r.service} ${r.opd} ${r.team}`.toLowerCase().includes(q)) : data.attention),
        [data.attention, q],
    );

    const maxWeekly = Math.max(1, ...data.weekly_incoming.map((w) => w.count));
    const maxLoad = Math.max(1, ...data.team_load.map((t) => t.active + t.waiting));

    const changeScope = (value: string) => {
        router.get('/beranda', value === 'all' ? {} : { lingkup: value }, { preserveState: true, preserveScroll: true, replace: true });
    };

    return (
        <section className="mb-8 space-y-6">
            {/* Kepala Ringkasan layanan SPBE + pemilih lingkup */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-2xl font-extrabold tracking-[-0.02em] text-ink sm:text-[32px]">Ringkasan layanan SPBE</h2>
                        <Badge tone="brand">{data.label}</Badge>
                    </div>
                    <p className="mt-1 text-xs text-muted">Data diperbarui {timeAgo(data.updated_at)} · dihitung dalam lingkup pengawasan Anda.</p>
                </div>
                {data.scope_options.length > 1 && (
                    <div className="w-full sm:w-56">
                        <Select aria-label="Pilih lingkup pengawasan" value={data.active_scope} onChange={(e) => changeScope(e.target.value)}>
                            {data.scope_options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                        </Select>
                    </div>
                )}
            </div>

            {/* 4 kartu angka KPI: di HP geser horizontal dengan Tertahan di posisi pertama (docs/14 §1) */}
            <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1 lg:grid lg:grid-cols-4 lg:gap-4 lg:overflow-visible lg:pb-0">
                <KpiCard className="order-2 min-w-[200px] shrink-0 snap-start lg:order-none lg:min-w-0" label="Permohonan berjalan" value={data.kpis.running} sub="Aktif dalam lingkup" tone="blue" />
                <KpiCard
                    className="order-3 min-w-[200px] shrink-0 snap-start lg:order-none lg:min-w-0"
                    label="Selesai 30 hari"
                    value={data.kpis.done_30d}
                    sub={data.kpis.avg_work_days !== null ? `Rata-rata ${data.kpis.avg_work_days} hari kerja` : 'Belum ada data 30 hari'}
                    tone="green"
                />
                <KpiCard className="order-1 min-w-[200px] shrink-0 snap-start lg:order-none lg:min-w-0" label="Tertahan" value={data.kpis.stalled} sub={`Lewat ${stalledDays} hari tanpa progres`} tone="red" />
                <KpiCard className="order-4 min-w-[200px] shrink-0 snap-start lg:order-none lg:min-w-0" label="Menunggu OPD" value={data.kpis.waiting_opd} sub="Tidak dihitung keterlambatan" tone="amber" />
            </div>

            <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
                <div className="min-w-0 space-y-6">
                    {/* Perlu perhatian Anda */}
                    <Card className="rounded-2xl border border-line shadow-none ring-0">
                        <div className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                            <div>
                                <h3 className="flex items-center gap-2 text-base font-bold text-ink">
                                    <Timer className="size-4 text-[#8A1F1F]" /> Perlu perhatian Anda
                                </h3>
                                <p className="text-xs text-muted">Permohonan tertahan lebih dari {stalledDays} hari dalam lingkup.</p>
                            </div>
                            <label className="relative w-full sm:w-72">
                                <span className="sr-only">Cari permohonan: tiket, aplikasi, OPD, tim</span>
                                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                                <input
                                    type="search"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder="Cari permohonan: tiket, aplikasi, OPD, tim"
                                    className="h-9 w-full rounded-xl border border-line bg-canvas pl-9 pr-3 text-xs text-ink placeholder:text-slate-400 focus:border-brand-400 focus:bg-white focus:outline-none"
                                />
                            </label>
                        </div>
                        {attention.length ? (
                            <ul className="divide-y divide-slate-100 border-t border-slate-100">
                                {attention.map((r) => (
                                    <li key={r.id} className="flex flex-col gap-3 px-5 py-3.5 sm:flex-row sm:items-center">
                                        <AlertTriangle className="hidden size-4 shrink-0 text-[#8A1F1F] sm:block" />
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate text-sm font-bold text-ink">{r.title}</p>
                                            <p className="truncate text-xs text-muted">
                                                {r.ticket_no} · {r.service} · {r.opd} — {r.team} ({r.stage}) · <b className="text-[#8A1F1F]">{r.days_stalled} hari</b>
                                            </p>
                                        </div>
                                        <div className="flex shrink-0 items-center gap-2">
                                            <Link href={`/permohonan/${r.id}`} className="rounded-xl border border-line px-3 py-1.5 text-xs font-semibold text-ink hover:bg-slate-50">
                                                Lihat
                                            </Link>
                                            {r.can_inquire && r.inquiry_teams.length > 0 && (
                                                <Button variant="secondary" size="sm" onClick={() => setTarget(r)}>Tegur tim</Button>
                                            )}
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <p className="border-t border-slate-100 px-5 py-6 text-sm text-muted">
                                {q ? 'Tidak ada permohonan tertahan yang cocok.' : 'Semua permohonan dalam lingkup bergerak.'}
                            </p>
                        )}
                    </Card>

                    {/* Dua grafik: Permohonan masuk per minggu & Beban per tim */}
                    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-2">
                        <Card className="rounded-2xl border border-line shadow-none ring-0">
                            <CardHeader title="Permohonan masuk per minggu" description="8 minggu terakhir dalam lingkup." />
                            <div className="flex h-40 items-end gap-2 px-5 pb-5">
                                {data.weekly_incoming.map((w) => (
                                    <div key={w.label} className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
                                        <span className="text-[11px] font-bold tabular-nums text-ink">{w.count}</span>
                                        <div className="flex h-24 w-full items-end rounded-lg bg-canvas p-0.5">
                                            <div className="w-full rounded-md bg-brand-900 transition-all" style={{ height: `${Math.max(6, (w.count / maxWeekly) * 100)}%` }} />
                                        </div>
                                        <span className="truncate text-[10px] text-muted">{w.label}</span>
                                    </div>
                                ))}
                            </div>
                        </Card>

                        <Card className="rounded-2xl border border-line shadow-none ring-0">
                            <CardHeader title="Beban per tim" description="Langkah aktif · tertahan · menunggu." />
                            <div className="space-y-3 px-5 pb-5">
                                {data.team_load.map((t) => (
                                    <div key={t.id} className="space-y-1">
                                        <div className="flex items-center justify-between gap-2 text-xs">
                                            <span className="flex min-w-0 items-center gap-1.5">
                                                <span className="truncate font-medium text-ink">{t.name.replace(/^Tim /, '')}</span>
                                                {t.is_mine && <Badge tone="gold">Tim Anda</Badge>}
                                            </span>
                                            <span className="shrink-0 tabular-nums text-muted">
                                                {t.active} aktif{t.stalled > 0 ? ` · ${t.stalled} tertahan` : ''}
                                            </span>
                                        </div>
                                        <div className="flex h-2 overflow-hidden rounded-full bg-slate-100">
                                            <div className={tc(t.color).dot} style={{ width: `${(t.active / maxLoad) * 100}%` }} />
                                            <div className="bg-slate-300" style={{ width: `${(t.waiting / maxLoad) * 100}%` }} />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </Card>
                    </div>

                    <Slot name="dashboard.supervisor.bottom" />
                </div>

                {/* Kolom kanan: Pertanyaan/teguran, Layanan terbanyak, Hasil akhir terbaru, slot modul */}
                <aside className="space-y-6">
                    <Card className="rounded-2xl border border-line shadow-none ring-0">
                        <CardHeader title={<span className="flex items-center gap-2"><MessageSquareWarning className="size-4 text-amber-600" /> Pertanyaan & teguran Anda</span>} />
                        {data.inquiries.length ? (
                            <ul className="divide-y divide-slate-100 border-t border-slate-100">
                                {data.inquiries.map((inq) => (
                                    <li key={inq.id}>
                                        <Link href={`/permohonan/${inq.request.id}`} className="block px-5 py-3 hover:bg-slate-50">
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="text-[11px] font-bold text-ink">{inq.request.ticket_no} · {inq.team}</span>
                                                <span className={cn('rounded-full px-2 py-0.5 text-[10px] font-semibold', inq.answered ? 'bg-[#E2F4EE] text-[#0B5B46]' : 'bg-[#FCF1DC] text-[#7A4A06]')}>
                                                    {inq.answered ? 'Dijawab' : 'Menunggu'}
                                                </span>
                                            </div>
                                            <p className="mt-1 line-clamp-2 text-xs text-muted">{inq.message}</p>
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <p className="px-5 pb-5 text-sm text-muted">Belum ada pertanyaan atau teguran.</p>
                        )}
                    </Card>

                    <Card className="rounded-2xl border border-line shadow-none ring-0">
                        <CardHeader title="Layanan paling banyak diminta" description="30 hari terakhir dalam lingkup." />
                        {data.top_services.length ? (
                            <ul className="divide-y divide-slate-100 border-t border-slate-100">
                                {data.top_services.map((s) => (
                                    <li key={s.name} className="flex items-center justify-between gap-3 px-5 py-2.5 text-sm">
                                        <span className="truncate text-ink">{s.name}</span>
                                        <span className="shrink-0 font-bold tabular-nums text-brand-700">{s.count}</span>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <p className="px-5 pb-5 text-sm text-muted">Belum ada pengajuan 30 hari terakhir.</p>
                        )}
                    </Card>

                    <Card className="rounded-2xl border border-line shadow-none ring-0">
                        <CardHeader title={<span className="flex items-center gap-2"><FileCheck2 className="size-4 text-[#0B5B46]" /> Hasil akhir terbaru</span>} />
                        {data.recent_results.length ? (
                            <ul className="divide-y divide-slate-100 border-t border-slate-100">
                                {data.recent_results.map((res) => (
                                    <li key={res.id}>
                                        <Link href={`/permohonan/${res.request.id}`} className="block px-5 py-3 hover:bg-slate-50">
                                            <p className="truncate text-sm font-medium text-ink">{res.title}</p>
                                            <p className="mt-0.5 text-xs text-muted">{res.request.ticket_no} · {res.request.opd} · {timeAgo(res.created_at)}</p>
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <p className="px-5 pb-5 text-sm text-muted">Belum ada hasil akhir diterbitkan.</p>
                        )}
                    </Card>

                    <Slot name="dashboard.supervisor.aside" />
                </aside>
            </div>

            {target && <InquiryDialog id={target.id} teams={target.inquiry_teams} onClose={() => setTarget(null)} />}
        </section>
    );
}

function KpiCard({ label, value, sub, tone, className }: { label: string; value: number; sub: string; tone: 'blue' | 'green' | 'red' | 'amber'; className?: string }) {
    const styles = {
        blue: { badge: 'bg-[#E7EEFB] text-[#1F3E85]', icon: CheckCircle2 },
        green: { badge: 'bg-[#E2F4EE] text-[#0B5B46]', icon: CheckCircle2 },
        red: { badge: 'bg-[#FDECEC] text-[#8A1F1F]', icon: AlertTriangle },
        amber: { badge: 'bg-[#FCF1DC] text-[#7A4A06]', icon: Hourglass },
    }[tone];
    const IconComp = styles.icon;
    return (
        <div className={cn('rounded-2xl border border-line bg-white p-4 sm:p-5', className)}>
            <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-muted">{label}</span>
                <span className={cn('flex size-7 items-center justify-center rounded-lg', styles.badge)}>
                    <IconComp className="size-4" />
                </span>
            </div>
            <p className={cn('mt-2 text-2xl font-extrabold tabular-nums sm:text-3xl', tone === 'red' && value > 0 ? 'text-[#8A1F1F]' : 'text-ink')}>{value}</p>
            <p className="mt-1 text-xs text-muted">{sub}</p>
        </div>
    );
}
