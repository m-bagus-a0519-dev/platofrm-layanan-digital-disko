import { Link } from '@inertiajs/react';
import { AlertTriangle, Eye, MessageSquareWarning, Timer } from 'lucide-react';
import { useState } from 'react';
import { InquiryDialog } from '@/components/request/RequestDialogs';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardHeader } from '@/components/ui/card';
import { tc, timeAgo } from '@/lib/utils';
import type { RequestSummary } from '@/types';

/**
 * Bagian Pengawasan di beranda internal (Pimpinan & Pegawai dengan lingkup pengawasan):
 * label lingkup, permohonan lama tidak bergerak (dengan tombol Tegur), pertanyaan/teguran belum dijawab,
 * dan ringkasan beban per tim (tim yang dikoordinasikan ditandai "Tim Anda" di urutan teratas).
 */

export interface SupervisionStalled extends RequestSummary {
    can_inquire: boolean;
    inquiry_teams: { id: number; name: string }[];
}

export interface SupervisionData {
    label: string;
    all_teams: boolean;
    stalled: SupervisionStalled[];
    inquiries: { id: number; kind: string; message: string; team: string; request: { id: number; ticket_no: string; title: string }; created_at: string }[];
    teams: { id: number; name: string; code: string; color: string; bidang?: string | null; active: number; waiting: number; is_mine: boolean }[];
}

export function SupervisionSection({ data, stalledDays }: { data: SupervisionData; stalledDays: number }) {
    const [target, setTarget] = useState<SupervisionStalled | null>(null);
    const maxLoad = Math.max(1, ...data.teams.map((t) => t.active + t.waiting));

    return (
        <section className="mb-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                    <Eye className="size-4 text-brand-800" />
                    <h2 className="text-base font-semibold text-slate-900">Pengawasan</h2>
                    <Badge tone="brand">{data.label}</Badge>
                </div>
                <Link href="/permohonan?tab=pengawasan" className="text-sm font-medium text-brand-700 hover:underline">
                    Lihat semua di lingkup
                </Link>
            </div>

            <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-2">
                <Card>
                    <CardHeader
                        title={<span className="flex items-center gap-2"><Timer className="size-4 text-rose-500" /> Lama tidak bergerak</span>}
                        description={`Lebih dari ${stalledDays} hari tanpa perubahan dalam lingkup pengawasan.`}
                    />
                    {data.stalled.length ? (
                        <ul className="divide-y divide-slate-100 border-t border-slate-100">
                            {data.stalled.map((r) => (
                                <li key={r.id} className="flex items-center gap-3 px-5 py-3">
                                    <AlertTriangle className="size-4 shrink-0 text-rose-500" />
                                    <Link href={`/permohonan/${r.id}`} className="min-w-0 flex-1 hover:underline">
                                        <span className="block truncate text-sm font-medium text-slate-800">{r.title}</span>
                                        <span className="text-xs text-slate-500">{r.ticket_no} · {r.opd.short || r.opd.name} — {timeAgo(r.updated_at)}</span>
                                    </Link>
                                    {r.can_inquire && r.inquiry_teams.length > 0 && (
                                        <Button variant="secondary" size="sm" onClick={() => setTarget(r)}>Tegur</Button>
                                    )}
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="px-5 pb-5 text-sm text-slate-500">Semua permohonan dalam lingkup bergerak.</p>
                    )}
                </Card>

                <Card>
                    <CardHeader
                        title={<span className="flex items-center gap-2"><MessageSquareWarning className="size-4 text-amber-600" /> Pertanyaan & teguran Anda</span>}
                        description="Yang Anda kirim dan belum dijawab tim."
                    />
                    {data.inquiries.length ? (
                        <ul className="divide-y divide-slate-100 border-t border-slate-100">
                            {data.inquiries.map((q) => (
                                <li key={q.id}>
                                    <Link href={`/permohonan/${q.request.id}`} className="block px-5 py-3 hover:bg-slate-50">
                                        <p className="text-sm text-slate-800">{q.message}</p>
                                        <p className="mt-1 text-xs text-slate-500">
                                            <span className={q.kind === 'teguran' ? 'font-semibold text-rose-600' : 'font-semibold text-amber-700'}>
                                                {q.kind === 'teguran' ? 'Teguran' : 'Pertanyaan'}
                                            </span>{' '}
                                            ke {q.team} — {q.request.ticket_no} · {timeAgo(q.created_at)}
                                        </p>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="px-5 pb-5 text-sm text-slate-500">Tidak ada pertanyaan atau teguran yang menunggu jawaban.</p>
                    )}
                </Card>
            </div>

            <Card>
                <CardHeader title="Ringkasan beban per tim" description="Tahap aktif dan tahap akan datang untuk tim dalam lingkup pengawasan." />
                <div className="space-y-3 px-5 pb-5">
                    {data.teams.map((t) => (
                        <div key={t.id} className="grid grid-cols-[minmax(0,260px)_1fr_auto] items-center gap-4">
                            <div className="flex min-w-0 items-center gap-2">
                                <span className="truncate text-sm text-slate-700">{t.name.replace(/^Tim /, '')}</span>
                                {t.is_mine && <Badge tone="gold">Tim Anda</Badge>}
                            </div>
                            <div className="flex h-2.5 overflow-hidden rounded-full bg-slate-100">
                                <div className={tc(t.color).dot} style={{ width: `${(t.active / maxLoad) * 100}%` }} />
                                <div className="bg-slate-300" style={{ width: `${(t.waiting / maxLoad) * 100}%` }} />
                            </div>
                            <span className="w-24 text-right text-xs tabular-nums text-slate-500">{t.active} aktif · {t.waiting}</span>
                        </div>
                    ))}
                    <p className="pt-1 text-xs text-slate-400">Abu-abu = tahap yang belum mulai (menunggu tahap sebelumnya).</p>
                </div>
            </Card>

            {target && <InquiryDialog id={target.id} teams={target.inquiry_teams} onClose={() => setTarget(null)} />}
        </section>
    );
}
