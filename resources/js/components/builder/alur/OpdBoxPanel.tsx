import { PanelHeader, PanelSection } from '@/components/builder/PanelSection';
import { slug, type TemplateDef } from '@/components/package/types';
import { Button } from '@/components/ui/button';
import { Checkbox, Field, Input, Textarea } from '@/components/ui/form';
import type { TeamInfo } from '@/lib/flow';
import { FormEditor } from './FormEditor';
import { ResultSettings } from './ResultSettings';
import { boxTitle, type Analysis, type Flow, type FlowBox, type FormDef, type Unasked } from './types';

/**
 * Panel kotak OPD: data yang dibutuhkan tim tetapi belum ditanyakan, formulir, item, dan pengaturan lanjutan.
 * Tim menentukan APA yang dibutuhkan; di sini admin menentukan KAPAN ditanyakan dan bagaimana tampilnya.
 */
export function OpdBoxPanel({ box, flow, analysis, teams, templates, inventoryStatuses, readOnly, onChange }: {
    box: FlowBox; flow: Flow; analysis: Analysis; teams: TeamInfo[]; templates: TemplateDef[]; inventoryStatuses: string[];
    readOnly: boolean; onChange: (patch: Partial<FlowBox>) => void;
}) {
    const segment = analysis.segments.find((s) => s.source === box.id);
    const boxes = (segment?.teams ?? []).map((id) => flow.nodes.find((b) => b.id === id)).filter((b): b is FlowBox => !!b);
    const tasks = boxes.map((b) => ({ team: teams.find((t) => t.code === b.team), pkg: teams.find((t) => t.code === b.team)?.packages.find((p) => p.code === b.package) }));
    const items = tasks.flatMap((t) => t.pkg?.item_list ?? []).filter((i, n, all) => all.findIndex((x) => x.id === i.id) === n);
    const autoForms = tasks.flatMap((t) => (t.pkg?.cards ?? []).filter((c) => c.show_when === 'submission' || c.show_when === 'stage_start').map((c) => `${c.title} (${t.team?.name})`));
    const chosenTeams = flow.nodes.filter((b) => b.kind === 'team').map((b) => ({ code: b.team!, name: teams.find((t) => t.code === b.team)?.name ?? b.team! }))
        .filter((t, n, all) => all.findIndex((x) => x.code === t.code) === n);
    const form: FormDef = box.form ?? { components: [] };
    const later: FormDef = box.later ?? { components: [] };
    const teamName = (code: string) => teams.find((t) => t.code === code)?.name ?? code;

    const ask = (u: Unasked, where: 'form' | 'later') => {
        const target = where === 'form' ? form : later;
        const taken = [...form.components, ...later.components].map((c) => c.key);
        let key = slug(u.label) || 'isian';
        for (let n = 2; taken.includes(key); n++) key = `${slug(u.label)}_${n}`;
        onChange({ [where]: { ...target, components: [...target.components, { key, type: 'text', label: u.label, required: true, need: u.need }] } });
    };
    const unasked = analysis.unasked[box.id] ?? [];

    return (
        <>
            <PanelHeader context="Kotak OPD" title={boxTitle(box)} />
            {!!unasked.length && (
                <PanelSection title="Dibutuhkan tim, belum ditanyakan">
                    {unasked.map((u) => (
                        <div key={u.need} className="rounded-lg bg-rose-50 p-2.5 ring-1 ring-rose-200">
                            <p className="text-sm font-medium text-slate-900">{u.label}</p>
                            <p className="text-xs text-slate-500">Untuk {u.teams.map(teamName).join(', ')}</p>
                            {!readOnly && (
                                <div className="mt-2 flex flex-wrap gap-2">
                                    <Button size="sm" variant="secondary" onClick={() => ask(u, 'form')}>Tanya saat pengajuan</Button>
                                    <Button size="sm" variant="secondary" onClick={() => ask(u, 'later')}>Tanya saat tim mulai</Button>
                                </div>
                            )}
                        </div>
                    ))}
                </PanelSection>
            )}
            <PanelSection title={box.kind === 'start' ? 'Formulir pengajuan' : 'Formulir saat OPD melanjutkan'}>
                <FormEditor form={form} templates={templates} teams={chosenTeams} checkable={!!segment?.checked} taken={later.components.map((c) => c.key)} readOnly={readOnly} onChange={(f) => onChange({ form: f })} />
            </PanelSection>
            {!!later.components.length && (
                <PanelSection title="Ditanyakan saat tim mulai">
                    <FormEditor form={later} templates={templates} teams={chosenTeams} checkable={false} taken={form.components.map((c) => c.key)} readOnly={readOnly} onChange={(f) => onChange({ later: f })} />
                </PanelSection>
            )}
            {!!autoForms.length && (
                <PanelSection title="Formulir dari tugas tim (muncul sendiri)">
                    <ul className="list-disc pl-4 text-sm text-slate-600">{autoForms.map((f) => <li key={f}>{f}</li>)}</ul>
                </PanelSection>
            )}
            {!!items.length && (
                <PanelSection title="Item yang bisa dipilih OPD">
                    <fieldset disabled={readOnly} className="space-y-1.5">
                        {items.map((i) => {
                            const chosen = box.items ?? items.map((x) => x.id);
                            return <Checkbox key={i.id} label={i.name} checked={chosen.includes(i.id)} onChange={(v) => onChange({ items: v ? [...chosen, i.id] : chosen.filter((x) => x !== i.id) })} />;
                        })}
                    </fieldset>
                </PanelSection>
            )}
            {box.kind === 'opd' && (
                <details className="border-t border-slate-100 px-4 py-3">
                    <summary className="cursor-pointer text-sm font-medium text-brand-700">Lanjutan</summary>
                    <fieldset disabled={readOnly} className="mt-3 space-y-3">
                        <Field label="Judul ajakan ke OPD"><Input value={box.title ?? ''} placeholder="Lanjutkan permohonan" onChange={(e) => onChange({ title: e.target.value })} /></Field>
                        <Field label="Penjelasan"><Textarea rows={2} value={box.description ?? ''} onChange={(e) => onChange({ description: e.target.value })} /></Field>
                        <Field label="Batas waktu OPD (hari)"><Input type="number" min={1} value={box.wait?.deadline_days ?? ''} onChange={(e) => onChange({ wait: e.target.value ? { ...box.wait, deadline_days: Number(e.target.value) } : undefined })} /></Field>
                        <ResultSettings box={box} inventoryStatuses={inventoryStatuses} onChange={onChange} />
                    </fieldset>
                </details>
            )}
        </>
    );
}
