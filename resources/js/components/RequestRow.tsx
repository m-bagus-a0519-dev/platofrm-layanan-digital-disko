import { Link } from '@inertiajs/react';
import { Icon } from '@/components/icons';
import { RequestStatusBadge } from '@/components/ui/misc';
import { cn, tc, timeAgo } from '@/lib/utils';
import type { RequestSummary } from '@/types';

/** Jalur fase ringkas: segmen per fase, yang sedang berjalan diisi sesuai kemajuan. */
export function PhaseTrack({ r, className }: { r: RequestSummary; className?: string }) {
    const n = Math.max(1, r.phase_count);
    const cur = r.phase_position ?? 1;
    const closed = ['selesai'].includes(r.status);
    return (
        <div className={cn('flex gap-1', className)} aria-label={`Fase ${cur} dari ${n}, kemajuan ${r.progress}%`}>
            {Array.from({ length: n }).map((_, i) => {
                const done = closed || i + 1 < cur;
                const active = !closed && i + 1 === cur;
                return (
                    <div key={i} className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-200/80">
                        <div className={cn('h-full rounded-full', done ? 'w-full bg-emerald-500' : active ? 'bg-brand-600' : 'w-0')} style={active ? { width: `${Math.max(8, Math.min(100, r.progress * n - (cur - 1) * 100))}%` } : undefined} />
                    </div>
                );
            })}
        </div>
    );
}

export function RequestRow({ r, showOpd = true }: { r: RequestSummary; showOpd?: boolean }) {
    return (
        <Link href={`/permohonan/${r.id}`} className="group grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 px-5 py-4 transition-colors hover:bg-slate-50/80 md:grid-cols-[auto_minmax(0,1fr)_200px_150px] md:items-center">
            <div className="flex size-10 items-center justify-center rounded-xl bg-brand-50 text-brand-800 ring-1 ring-brand-100">
                <Icon name={r.service.icon} className="size-5" />
            </div>
            <div className="min-w-0">
                <p className="truncate font-semibold text-slate-900 group-hover:text-brand-900">{r.title}</p>
                <p className="mt-0.5 truncate text-sm text-slate-500">
                    <span className="font-medium tabular-nums text-slate-600">{r.ticket_no ?? 'Draf'}</span>
                    <span className="mx-1.5 text-slate-300">/</span>
                    {r.service.name}
                    {showOpd && (
                        <>
                            <span className="mx-1.5 text-slate-300">/</span>
                            {r.opd.short ?? r.opd.name}
                        </>
                    )}
                </p>
            </div>
            <div className="col-start-2 min-w-0 md:col-start-auto">
                <div className="mb-1.5 flex items-center justify-between text-xs text-slate-500">
                    <span className="truncate">{r.phase ?? '—'}</span>
                    <span className="tabular-nums">{r.progress}%</span>
                </div>
                <PhaseTrack r={r} />
                {r.active_stages.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap gap-1">
                        {r.active_stages.slice(0, 3).map((s, i) => (
                            <span key={i} className={cn('inline-flex items-center gap-1 rounded-md px-1.5 py-px text-[11px] font-medium', tc(s.color).soft, tc(s.color).text)}>
                                <span className={cn('size-1.5 rounded-full', tc(s.color).dot)} />
                                {s.name}
                            </span>
                        ))}
                    </div>
                )}
            </div>
            <div className="col-start-2 flex items-center justify-between gap-2 md:col-start-auto md:flex-col md:items-end md:justify-center">
                <RequestStatusBadge status={r.status} />
                <span className="text-xs text-slate-400">{timeAgo(r.updated_at)}</span>
            </div>
        </Link>
    );
}
