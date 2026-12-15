import { Link } from '@inertiajs/react';
import { Siren } from 'lucide-react';
import { useState } from 'react';
import { Icon } from '@/components/icons';
import { buttonClass } from '@/components/ui/button';
import { Input } from '@/components/ui/form';
import { PageHeader } from '@/components/ui/misc';
import PortalLayout from '@/layouts/PortalLayout';
import { cn } from '@/lib/utils';

/** Katalog layanan untuk OPD dengan saring kategori. */

interface Svc { id: number; code: string; name: string; icon: string; category: string; description: string; emergency: boolean; phases: { name: string; teams: string[] }[] }

export default function Catalog({ services }: { services: Svc[] }) {
    const [q, setQ] = useState(() => new URLSearchParams(typeof window !== 'undefined' ? window.location.search : '').get('q') ?? '');
    const [cat, setCat] = useState<string | null>(null);
    const cats = [...new Set(services.map((s) => s.category))];
    const list = services.filter((s) => (!cat || s.category === cat) && (s.name + s.description).toLowerCase().includes(q.toLowerCase()));

    return (
        <PortalLayout title="Katalog layanan" active="layanan">
            <PageHeader title="Katalog layanan" description="Pilih layanan yang Anda butuhkan. Setiap layanan menunjukkan fase dan tim yang terlibat, jadi Anda tahu apa yang akan terjadi." />
            <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center">
                <Input placeholder="Cari layanan" value={q} onChange={(e) => setQ(e.target.value)} className="sm:max-w-xs" />
                <div className="flex flex-wrap gap-1.5">
                    {[null, ...cats].map((c) => (
                        <button key={c ?? 'all'} onClick={() => setCat(c)} className={cn('rounded-full px-3 py-1 text-sm font-medium ring-1 ring-inset', cat === c ? 'bg-brand-900 text-white ring-brand-900' : 'bg-white text-slate-600 ring-slate-200 hover:ring-slate-300')}>
                            {c ?? 'Semua'}
                        </button>
                    ))}
                </div>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
                {list.map((s) => (
                    <div key={s.id} className="flex flex-col rounded-2xl bg-white p-5 ring-1 ring-slate-200 shadow-soft">
                        <div className="flex items-start gap-4">
                            <span className={cn('flex size-11 shrink-0 items-center justify-center rounded-xl', s.emergency ? 'bg-rose-50 text-rose-600' : 'bg-brand-50 text-brand-800')}>
                                <Icon name={s.icon} className="size-5" />
                            </span>
                            <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                    <h3 className="text-base font-semibold text-slate-900">{s.name}</h3>
                                    {s.emergency && <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700 ring-1 ring-rose-200"><Siren className="size-3" /> Darurat</span>}
                                </div>
                                <p className="mt-1 text-sm leading-relaxed text-slate-600">{s.description}</p>
                            </div>
                        </div>
                        <ol className="mt-4 space-y-2 border-l-2 border-slate-100 pl-4">
                            {s.phases.map((p, i) => (
                                <li key={i} className="relative text-sm">
                                    <span className="absolute -left-[21px] top-1.5 size-2 rounded-full bg-brand-600 ring-4 ring-white" />
                                    <span className="font-medium text-slate-800">{p.name}</span>
                                    {p.teams.length > 0 && <span className="text-slate-500"> — {p.teams.map((t) => t.replace(/^(Tim|Sub Tim) /, '')).join(', ')}</span>}
                                </li>
                            ))}
                        </ol>
                        <div className="mt-5 flex justify-end">
                            <Link href={`/layanan/${s.code}/ajukan`} className={buttonClass({ variant: s.emergency ? 'danger' : 'primary' })}>
                                {s.emergency ? 'Laporkan sekarang' : 'Ajukan layanan'}
                            </Link>
                        </div>
                    </div>
                ))}
            </div>
        </PortalLayout>
    );
}
