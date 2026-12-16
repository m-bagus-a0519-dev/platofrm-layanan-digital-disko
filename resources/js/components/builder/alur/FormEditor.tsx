import { Lock, Plus, ShieldCheck } from 'lucide-react';
import { ComponentRow } from '@/components/package/ComponentRow';
import { move, patchAt, type TemplateDef } from '@/components/package/types';
import { CheckGroup } from '@/components/ui/check-group';
import { Field, Input, Select } from '@/components/ui/form';
import { componentLabel } from '@/lib/utils';
import type { CardComponent, ComponentType } from '@/types';
import type { FormDef } from './types';

/** Formulir OPD: admin menentukan bagaimana tampilnya. Rahasia = satu-satunya pengaturan siapa yang membaca. */
export function FormEditor({ form, templates, teams, checkable, taken, readOnly, onChange }: {
    form: FormDef; templates: TemplateDef[]; teams: { code: string; name: string }[]; checkable: boolean;
    /** Kunci isian yang sudah dipakai formulir lain di kotak yang sama. */
    taken: string[]; readOnly: boolean; onChange: (f: FormDef) => void;
}) {
    const set = (components: CardComponent[]) => onChange({ ...form, components });
    const add = (t: ComponentType) => {
        let n = 1;
        while ([...taken, ...form.components.map((c) => c.key)].includes(`${t}_${n}`)) n++;
        set([...form.components, {
            key: `${t}_${n}`, type: t, label: componentLabel[t], required: false, options: t === 'choice' || t === 'multi' ? ['Pilihan 1', 'Pilihan 2'] : undefined,
            ...(t === 'table' ? { columns: [{ key: 'nama', label: 'Nama', type: 'text' as const }, { key: 'keterangan', label: 'Keterangan', type: 'text' as const }] } : {}),
        }]);
    };
    const codes = Object.fromEntries(teams.map((t) => [t.name, t.code]));
    const names = Object.fromEntries(teams.map((t) => [t.code, t.name]));
    return (
        <fieldset disabled={readOnly} className="space-y-2">
            <Field label="Judul formulir"><Input value={form.title ?? ''} placeholder="Judul yang dibaca OPD" onChange={(e) => onChange({ ...form, title: e.target.value })} /></Field>
            {form.components.map((c, k) => (
                <ComponentRow key={k} c={c} templates={templates} siblings={form.components}
                    onChange={(patch) => set(patchAt(form.components, k, patch))}
                    onMove={(d) => set(move(form.components, k, d))}
                    onRemove={() => set(form.components.filter((_, n) => n !== k))}
                    extra={(
                        <details className="mt-2" open={!!c.secret || !!c.verify}>
                            <summary className="cursor-pointer text-xs font-medium text-brand-700">Lanjutan</summary>
                            <div className="mt-2 space-y-2 rounded-lg bg-white p-2.5 ring-1 ring-slate-200">
                                {checkable && (
                                    <label className="flex items-center gap-2 text-xs text-slate-700">
                                        <input type="checkbox" className="accent-brand-800" checked={!!c.verify} onChange={(e) => set(patchAt(form.components, k, { verify: e.target.checked }))} />
                                        <ShieldCheck className="size-3.5 text-amber-600" /> Diperiksa Tim Verifikasi
                                    </label>
                                )}
                                {['text', 'note', 'url'].includes(c.type) ? (
                                    <label className="flex items-center gap-2 text-xs text-slate-700">
                                        <input type="checkbox" className="accent-brand-800" checked={!!c.secret} onChange={(e) => set(patchAt(form.components, k, { secret: e.target.checked, recipients: [] }))} />
                                        <Lock className="size-3.5 text-slate-500" /> Rahasia
                                    </label>
                                ) : <p className="text-xs text-slate-500">Rahasia hanya untuk isian teks atau tautan.</p>}
                                {c.secret && (
                                    <>
                                        <p className="text-xs font-medium text-slate-600">Tim yang boleh membaca</p>
                                        <CheckGroup label="Tim pembaca" value={(c.recipients ?? []).map((x) => names[x] ?? x)} options={teams.map((t) => t.name)}
                                            onChange={(v) => set(patchAt(form.components, k, { recipients: v.map((n) => codes[n]) }))} />
                                    </>
                                )}
                            </div>
                        </details>
                    )} />
            ))}
            {!readOnly && (
                <Select aria-label="Tambah isian" value="" onChange={(e) => e.target.value && add(e.target.value as ComponentType)}>
                    <option value="">+ Tambah isian…</option>
                    {(Object.keys(componentLabel) as ComponentType[]).map((t) => <option key={t} value={t}>{componentLabel[t]}</option>)}
                </Select>
            )}
            {!form.components.length && <p className="flex items-center gap-1.5 text-xs text-slate-500"><Plus className="size-3.5" /> Belum ada isian.</p>}
        </fieldset>
    );
}
