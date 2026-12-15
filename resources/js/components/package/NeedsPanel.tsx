import { AlertTriangle, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input, Select } from '@/components/ui/form';

import { uniqueKey, type AvailableOutput, type NeedDef, type NeedSource, type UsageRow } from './types';

/**
 * Kolom kiri editor tugas tim: "Data dan informasi yang dibutuhkan". Satu daftar; tim hanya menulis apa yang dibutuhkan.
 * Sumbernya (dari tim lain atau ditanyakan ke OPD) ditentukan alur tiap layanan dan ditampilkan baca-saja.
 */
export function NeedsPanel({ needs, available, usage, onChange, readOnly }: {
    needs: NeedDef[]; available: AvailableOutput[]; usage: UsageRow[]; onChange: (n: NeedDef[]) => void; readOnly: boolean;
}) {
    const [typed, setTyped] = useState('');
    const free = available.filter((a) => !needs.some((n) => n.from === a.ref));
    const add = (n: Omit<NeedDef, 'key'>) => onChange([...needs, { key: uniqueKey(needs.map((x) => x.key), n.label), ...n }]);
    return (
        <section className="space-y-3 rounded-xl bg-slate-50 p-4 ring-1 ring-slate-200">
            <h3 className="text-sm font-semibold text-slate-800">Data dan informasi yang dibutuhkan</h3>
            {needs.length === 0 && <p className="text-xs text-slate-500">Belum ada. Tulis apa yang dibutuhkan tim untuk mengerjakan tugas ini.</p>}
            <ul className="space-y-1.5">
                {needs.map((n, i) => (
                    <li key={n.key} className="rounded-lg bg-white p-2.5 ring-1 ring-slate-200">
                        <div className="flex items-start justify-between gap-2">
                            <span className="text-sm text-slate-900">{n.label}</span>
                            {!readOnly && <button type="button" onClick={() => onChange(needs.filter((_, x) => x !== i))} aria-label={`Hapus kebutuhan ${n.label}`} className="text-slate-400 hover:text-rose-600"><Trash2 className="size-3.5" /></button>}
                        </div>
                        {usage.length === 0 ? <p className="mt-0.5 text-[11px] text-slate-500">Sumber ditentukan saat tugas dipakai di layanan.</p>
                            : usage.map((u) => <SourceLine key={`${u.service}-${u.stage}`} u={u} s={u.sources[n.key]} />)}
                    </li>
                ))}
            </ul>
            {!readOnly && (
                <div className="space-y-2 border-t border-slate-200 pt-3">
                    {free.length > 0 && (
                        <Select aria-label="Pilih hasil kerja tim lain" value="" onChange={(e) => { const a = free.find((x) => x.ref === e.target.value); if (a) add({ label: a.label, from: a.ref }); }}>
                            <option value="">+ Pilih hasil kerja yang sudah ada…</option>
                            {free.map((a) => <option key={a.ref} value={a.ref}>{a.label} ({a.team})</option>)}
                        </Select>
                    )}
                    <div className="flex gap-2">
                        <Input value={typed} placeholder="atau ketik kebutuhan baru" onChange={(e) => setTyped(e.target.value)}
                            onKeyDown={(e) => { if (e.key === 'Enter' && typed.trim()) { add({ label: typed.trim() }); setTyped(''); } }} />
                        <Button variant="secondary" size="icon" aria-label="Tambah kebutuhan" disabled={!typed.trim()} onClick={() => { add({ label: typed.trim() }); setTyped(''); }}><Plus /></Button>
                    </div>
                    <p className="text-[11px] text-slate-500">Kebutuhan yang diketik baru dianggap selalu ditanyakan ke OPD.</p>
                </div>
            )}
        </section>
    );
}

function SourceLine({ u, s }: { u: UsageRow; s?: NeedSource }) {
    if (!s) return null;
    if (s.kind === 'hilang') {
        return <p className="mt-0.5 flex items-center gap-1 text-[11px] font-medium text-rose-700"><AlertTriangle className="size-3" /> {u.service}: belum ada tim penghasilnya sebelum langkah ini</p>;
    }
    return <p className="mt-0.5 text-[11px] text-slate-500">{u.service}: {s.kind === 'tim' ? `dari ${s.team}` : 'ditanyakan ke OPD'}</p>;
}
