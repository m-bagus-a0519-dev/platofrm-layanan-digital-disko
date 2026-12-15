import { Link, router, useForm, usePage } from '@inertiajs/react';
import { Bot, Eye, EyeOff, Plus, Siren } from 'lucide-react';
import { useState } from 'react';
import { Icon } from '@/components/icons';
import { Badge } from '@/components/ui/badge';
import { Button, buttonClass } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { Field, Input } from '@/components/ui/form';
import { PageHeader } from '@/components/ui/misc';
import AppLayout from '@/layouts/AppLayout';
import type { SharedProps } from '@/types';
import { cn } from '@/lib/utils';

interface Svc {
    id: number; code: string; name: string; icon: string; category?: string; description?: string; is_active: boolean; requests_count: number;
    active_version?: number | null; phases: number; draft?: { id: number; number: number } | null; latest_id: number; emergency: boolean;
}

const templates = [
    { code: 'A', name: 'Satu tim', desc: 'Verifikasi, satu tim, konsolidasi.', shape: [1] },
    { code: 'B', name: 'Berurutan', desc: 'Tim kedua mulai setelah tim pertama selesai.', shape: [1, 1] },
    { code: 'C', name: 'Bersamaan', desc: 'Beberapa tim bekerja paralel setelah verifikasi.', shape: [2] },
    { code: 'D', name: 'Dua fase', desc: 'Fase kedua dibuka OPD setelah fase pertama selesai.', shape: [1, 0, 1] },
    { code: 'kosong', name: 'Kosong', desc: 'Mulai dari verifikasi dan konsolidasi saja.', shape: [] },
];

export default function ServicesIndex({ services }: { services: Svc[] }) {
    const [open, setOpen] = useState(false);
    const form = useForm({ name: '', category: '', template: 'A' });
    return (
        <AppLayout title="Penyusun layanan" active="penyusun">
            <PageHeader
                title="Penyusun layanan dinas"
                description="Susun alur layanan dari tahap tim tanpa koding. Setiap perubahan dibuat sebagai draf; permohonan yang sedang berjalan tetap memakai versinya."
                actions={
                    <>
                        {usePage<SharedProps>().props.features.includes('panduan_ai') && (
                            <a href="/penyusun/panduan-ai" className={buttonClass({ variant: 'secondary' })} title="Berisi daftar tim dan paket terkini. Tempel ke AI, lalu impor JSON hasilnya ke draf.">
                                <Bot /> Unduh panduan AI
                            </a>
                        )}
                        <Button onClick={() => setOpen(true)}><Plus /> Layanan baru</Button>
                    </>
                }
            />
            <Card>
                <ul className="divide-y divide-slate-100">
                    {services.map((s) => (
                        <li key={s.id} className="flex flex-col gap-3 px-5 py-4 md:flex-row md:items-center">
                            <span className={cn('flex size-10 shrink-0 items-center justify-center rounded-xl', s.emergency ? 'bg-rose-50 text-rose-600' : 'bg-brand-50 text-brand-800')}><Icon name={s.icon} className="size-5" /></span>
                            <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                    <span className="font-semibold text-slate-900">{s.name}</span>
                                    {s.active_version ? <Badge tone="green">Terbit v{s.active_version}</Badge> : <Badge>Belum terbit</Badge>}
                                    {s.draft && <Badge tone="amber">Draf v{s.draft.number}</Badge>}
                                    {s.emergency && <Badge tone="red"><Siren className="size-3" /> Darurat</Badge>}
                                    {s.active_version && !s.is_active && <Badge>Disembunyikan</Badge>}
                                </div>
                                <p className="mt-0.5 truncate text-sm text-slate-500">{s.category ?? 'Tanpa kategori'} — {s.phases} fase — {s.requests_count} permohonan</p>
                            </div>
                            <div className="flex gap-2">
                                {s.active_version && (
                                    <Button variant="ghost" size="sm" onClick={() => router.post(`/penyusun/${s.id}/tampilkan`, {}, { preserveScroll: true })}>
                                        {s.is_active ? <><EyeOff /> Sembunyikan</> : <><Eye /> Tampilkan</>}
                                    </Button>
                                )}
                                <Link href={`/penyusun/${s.id}/versi/${s.draft?.id ?? s.latest_id}`} className={buttonClass({ variant: s.draft ? 'primary' : 'secondary', size: 'sm' })}>
                                    {s.draft ? 'Lanjutkan draf' : 'Buka penyusun'}
                                </Link>
                            </div>
                        </li>
                    ))}
                </ul>
            </Card>

            <Dialog open={open} onOpenChange={setOpen} size="lg" title="Layanan dinas baru" description="Mulai dari pola yang paling mirip. Tim, paket, dan kartu dipilih di penyusun."
                footer={<><Button variant="ghost" onClick={() => setOpen(false)}>Batal</Button><Button disabled={!form.data.name || form.processing} onClick={() => form.post('/penyusun')}>Buat dan buka penyusun</Button></>}>
                <div className="space-y-5">
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="Nama layanan" required error={form.errors.name}><Input value={form.data.name} onChange={(e) => form.setData('name', e.target.value)} placeholder="Permohonan hosting aplikasi" /></Field>
                        <Field label="Kategori"><Input value={form.data.category} onChange={(e) => form.setData('category', e.target.value)} placeholder="Infrastruktur" /></Field>
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2">
                        {templates.map((t) => (
                            <button key={t.code} type="button" onClick={() => form.setData('template', t.code)}
                                className={cn('flex items-center gap-4 rounded-xl p-3 text-left ring-1 ring-inset', form.data.template === t.code ? 'bg-brand-50 ring-brand-400' : 'bg-white ring-slate-200 hover:ring-slate-300')}>
                                <MiniShape shape={t.shape} />
                                <span>
                                    <span className="block text-sm font-semibold text-slate-900">{t.code !== 'kosong' ? `Pola ${t.code}: ` : ''}{t.name}</span>
                                    <span className="block text-xs text-slate-500">{t.desc}</span>
                                </span>
                            </button>
                        ))}
                    </div>
                </div>
            </Dialog>
        </AppLayout>
    );
}

/** Gambar mini pola: kotak ungu = verifikasi/konsolidasi, biru = tahap tim, garis emas = batas fase. */
function MiniShape({ shape }: { shape: number[] }) {
    return (
        <svg viewBox="0 0 96 36" className="h-9 w-24 shrink-0" aria-hidden="true">
            <rect x="2" y="13" width="12" height="10" rx="2" fill="#8b5cf6" />
            {(() => {
                let x = 22;
                const els: React.ReactNode[] = [];
                shape.forEach((n, i) => {
                    if (n === 0) { els.push(<line key={i} x1={x} y1="4" x2={x} y2="32" stroke="#f5b83d" strokeWidth="2" strokeDasharray="3 2" />); x += 8; return; }
                    for (let k = 0; k < n; k++) els.push(<rect key={`${i}-${k}`} x={x} y={n === 1 ? 13 : 4 + k * 18} width="14" height="10" rx="2" fill="#3557ee" />);
                    x += 22;
                });
                els.push(<rect key="k" x={Math.max(x, 40)} y="13" width="12" height="10" rx="2" fill="#8b5cf6" />);
                return els;
            })()}
        </svg>
    );
}
