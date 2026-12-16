import { PanelHeader, PanelSection } from '@/components/builder/PanelSection';
import { Badge } from '@/components/ui/badge';
import { Checkbox, Field, Input, Select } from '@/components/ui/form';
import type { TeamInfo } from '@/lib/flow';
import type { FlowBox, Material } from './types';

/** Panel kotak tim: pilih tugas tim itu, lihat bahan masuk (baca saja), dan pengaturan lanjutan. */
export function TeamBoxPanel({ box, team, teams, materials, onChange }: {
    box: FlowBox; team?: TeamInfo; teams: TeamInfo[]; materials: Material[]; onChange: (patch: Partial<FlowBox>) => void;
}) {
    const name = (code?: string) => teams.find((t) => t.code === code)?.name ?? code;
    const pkg = team?.packages.find((p) => p.code === box.package);
    return (
        <>
            <PanelHeader context="Kotak tim" title={team?.name ?? box.team} />
            <PanelSection title="Tugas tim">
                <Select aria-label="Tugas tim" value={box.package ?? ''} onChange={(e) => onChange({ package: e.target.value })}>
                    <option value="">Pilih tugas…</option>
                    {team?.packages.map((p) => <option key={p.code} value={p.code}>{p.name}</option>)}
                </Select>
                {pkg?.description && <p className="text-xs text-slate-500">{pkg.description}</p>}
                {!!pkg?.outputs.length && <p className="text-xs text-slate-500">Hasil kerja tim: {pkg.outputs.map((o) => o.label).join(', ')}</p>}
            </PanelSection>
            <PanelSection title="Bahan masuk">
                {materials.length ? (
                    <ul className="space-y-1.5">
                        {materials.map((m) => (
                            <li key={m.need} className="flex items-start justify-between gap-2 text-sm">
                                <span>{m.label}</span>
                                {m.source === 'tim' ? <Badge tone="green">dari {name(m.from)}</Badge> : m.source === 'opd' ? <Badge tone="violet">dari OPD</Badge> : <Badge tone="red">belum ditanyakan</Badge>}
                            </li>
                        ))}
                    </ul>
                ) : <p className="text-sm text-slate-500">{box.package ? 'Tugas ini tidak meminta bahan khusus.' : 'Pilih tugas dulu.'}</p>}
                <p className="text-xs text-slate-500">Kotak ini juga membaca semua data dari kotak sebelumnya di jalurnya.</p>
            </PanelSection>
            <details className="border-t border-slate-100 px-4 py-3">
                <summary className="cursor-pointer text-sm font-medium text-brand-700">Lanjutan</summary>
                <div className="mt-3 space-y-3">
                    <Field label="Nama langkah" hint="Kosong = nama tugas"><Input value={box.name ?? ''} onChange={(e) => onChange({ name: e.target.value })} /></Field>
                    <Checkbox label="Opsional" description="Tim Verifikasi memilih apakah langkah ini dikerjakan." checked={!!box.optional} onChange={(v) => onChange({ optional: v })} />
                    {box.optional && <Field label="Kapan dipilih" required><Input value={box.optional_hint ?? ''} onChange={(e) => onChange({ optional_hint: e.target.value })} /></Field>}
                </div>
            </details>
        </>
    );
}
