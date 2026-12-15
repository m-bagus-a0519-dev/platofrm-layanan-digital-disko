import { Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox, Input, Select } from '@/components/ui/form';
import { uniqueKey, type PartDef, type WorkResult } from './types';

/**
 * "Dibagi ke sub-tim" (opsional): bagian tugas, sub-tim pemegang, dan hasil kerja tiap bagian. Satu hasil dipegang satu bagian.
 * Disiapkan sekali di sini; saat permohonan berjalan, tugas selesai otomatis bila semua bagian selesai.
 */
export function PartsSection({ parts, results, subteams, onChange, readOnly }: {
    parts: PartDef[]; results: WorkResult[]; subteams: { id: number; name: string }[]; onChange: (p: PartDef[]) => void; readOnly: boolean;
}) {
    const set = (key: string, patch: Partial<PartDef>) => onChange(parts.map((p) => (p.key === key ? { ...p, ...patch } : p)));
    const holder = (resultKey: string) => parts.find((p) => p.outputs.includes(resultKey));
    // Memilih hasil yang sudah dipegang bagian lain memindahkannya ke bagian ini (satu hasil = satu bagian).
    const toggle = (p: PartDef, resultKey: string, on: boolean) => onChange(parts.map((x) => ({
        ...x, outputs: x.key === p.key ? (on ? [...x.outputs, resultKey] : x.outputs.filter((k) => k !== resultKey)) : x.outputs.filter((k) => k !== resultKey || !on),
    })));
    return (
        <section className="space-y-3 rounded-xl bg-white p-4 ring-1 ring-slate-200">
            <h3 className="text-sm font-semibold text-slate-900">Dibagi ke sub-tim <span className="text-xs font-normal text-slate-500">(opsional)</span></h3>
            {subteams.length === 0 ? <p className="text-sm text-slate-500">Tim ini tidak punya sub-tim, jadi tugas tidak bisa dibagi.</p> : (
                <>
                    {parts.map((p) => (
                        <div key={p.key} className="space-y-2 rounded-lg bg-slate-50 p-3 ring-1 ring-slate-200">
                            <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
                                <Input value={p.name} aria-label="Nama bagian" placeholder="Nama bagian" disabled={readOnly} onChange={(e) => set(p.key, { name: e.target.value })} />
                                <Select value={p.team_id} aria-label="Sub-tim pemegang" disabled={readOnly} onChange={(e) => set(p.key, { team_id: Number(e.target.value) })}>
                                    {subteams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                                </Select>
                                {!readOnly && <Button variant="ghost" size="icon" aria-label={`Hapus bagian ${p.name}`} onClick={() => onChange(parts.filter((x) => x.key !== p.key))}><Trash2 /></Button>}
                            </div>
                            <div>
                                <p className="mb-1 text-xs font-medium text-slate-600">Formulir hasil bagian ini</p>
                                {results.length === 0 ? <p className="text-xs text-slate-500">Tambahkan hasil kerja tim dulu.</p> : (
                                    <div className="grid gap-x-4 gap-y-1 sm:grid-cols-2">
                                        {results.map((r) => (
                                            <Checkbox key={r.key} label={r.label} checked={p.outputs.includes(r.key)} onChange={(v) => !readOnly && toggle(p, r.key, v)}
                                                description={holder(r.key) && holder(r.key)!.key !== p.key ? `Sekarang di bagian "${holder(r.key)!.name}"` : undefined} />
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    ))}
                    {!readOnly && (
                        <Button variant="secondary" size="sm"
                            onClick={() => onChange([...parts, { key: uniqueKey(parts.map((p) => p.key), `bagian ${parts.length + 1}`), name: `Bagian ${parts.length + 1}`, team_id: subteams[0].id, outputs: [] }])}>
                            <Plus /> Bagian
                        </Button>
                    )}
                    <p className="text-xs text-slate-500">Tugas selesai otomatis bila semua bagian selesai. Koordinator dapat melewati bagian yang tidak perlu untuk permohonan tertentu, dan boleh menunjuk satu orang atau lebih per bagian (penanda, bukan kunci).</p>
                </>
            )}
        </section>
    );
}
