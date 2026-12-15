import { Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox, Input } from '@/components/ui/form';
import type { OutputDef } from '@/lib/flow';
import { patchAt, slug } from './types';

export interface AvailableOutput { ref: string; label: string; package: string; team: string }

/**
 * Tab "Keluaran dan masukan" (Fitur baris 36): keluaran yang dilampirkan tim saat tahap selesai (lampiran resmi ikut
 * hasil resmi dan terbaca OPD) dan keluaran paket tim lain yang dibutuhkan paket ini (tampil di tahapnya).
 */
export function OutputsTab({ outputs, inputs, available, onOutputs, onInputs }: {
    outputs: OutputDef[]; inputs: string[]; available: AvailableOutput[]; onOutputs: (o: OutputDef[]) => void; onInputs: (i: string[]) => void;
}) {
    const set = (i: number, patch: Partial<OutputDef>) => onOutputs(patchAt(outputs, i, patch));
    const byTeam = available.reduce<Record<string, AvailableOutput[]>>((acc, a) => ({ ...acc, [a.team]: [...(acc[a.team] ?? []), a] }), {});
    return (
        <div className="grid gap-5 xl:grid-cols-2">
            <Card className="space-y-3 p-5">
                <div>
                    <h3 className="font-semibold text-slate-900">Keluaran</h3>
                    <p className="text-sm text-slate-500">Dilampirkan tim saat menandai tahap selesai, mis. laporan teknis.</p>
                </div>
                {outputs.map((o, i) => (
                    <div key={i} className="rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200">
                        <div className="flex items-center gap-2">
                            <Input value={o.label} placeholder="Nama keluaran" aria-label="Nama keluaran" onChange={(e) => set(i, { label: e.target.value, key: o.key || slug(e.target.value) })} />
                            <Button variant="ghost" size="icon" onClick={() => onOutputs(outputs.filter((_, n) => n !== i))} aria-label="Hapus keluaran"><Trash2 /></Button>
                        </div>
                        <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1">
                            <Checkbox label="Wajib dilampirkan" checked={!!o.required} onChange={(v) => set(i, { required: v })} />
                            <Checkbox label="Lampiran hasil resmi" description="Ikut hasil resmi fase dan terbaca OPD." checked={!!o.official} onChange={(v) => set(i, { official: v })} />
                        </div>
                    </div>
                ))}
                <Button variant="secondary" size="sm" onClick={() => onOutputs([...outputs, { key: `keluaran_${outputs.length + 1}`, label: 'Keluaran baru', required: false, official: false }])}><Plus /> Keluaran</Button>
            </Card>
            <Card className="space-y-3 p-5">
                <div>
                    <h3 className="font-semibold text-slate-900">Masukan dari tim lain</h3>
                    <p className="text-sm text-slate-500">Keluaran yang dibutuhkan tahap paket ini. Tampil di tahapnya bila tim penghasil sudah mengirim; penyusun memperingatkan bila tidak ada penghasil sebelumnya.</p>
                </div>
                {Object.keys(byTeam).length === 0 && <p className="text-sm text-slate-500">Belum ada paket lain yang punya keluaran.</p>}
                {Object.entries(byTeam).map(([team, list]) => (
                    <div key={team} className="space-y-1.5">
                        <p className="text-xs font-semibold text-slate-500">{team}</p>
                        {list.map((a) => (
                            <Checkbox key={a.ref} label={a.label} description={a.package} checked={inputs.includes(a.ref)}
                                onChange={(v) => onInputs(v ? [...inputs, a.ref] : inputs.filter((x) => x !== a.ref))} />
                        ))}
                    </div>
                ))}
            </Card>
        </div>
    );
}
