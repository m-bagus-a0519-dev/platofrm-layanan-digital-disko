import { router, usePage } from '@inertiajs/react';
import { PlayCircle, Rocket, Upload } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { BuilderHeader } from '@/components/builder/alur/BuilderHeader';
import { FlowCanvas } from '@/components/builder/alur/FlowCanvas';
import { NameStep } from '@/components/builder/alur/NameStep';
import { OpdBoxPanel } from '@/components/builder/alur/OpdBoxPanel';
import { Palette } from '@/components/builder/alur/Palette';
import { ResultSettings } from '@/components/builder/alur/ResultSettings';
import { Stepper } from '@/components/builder/alur/Stepper';
import { TeamBoxPanel } from '@/components/builder/alur/TeamBoxPanel';
import { TeamStep } from '@/components/builder/alur/TeamStep';
import { nextId, patchBox, VERIF, type Analysis, type Flow, type FlowBox, type FlowDefinition, type FlowIssue } from '@/components/builder/alur/types';
import { useFlowCheck } from '@/components/builder/alur/useFlowCheck';
import { IssueList } from '@/components/builder/IssueList';
import { PanelHeader } from '@/components/builder/PanelSection';
import type { ServiceMeta } from '@/components/builder/ServicePanel';
import { TestRunDialog } from '@/components/builder/testrun/TestRunDialog';
import { CardOptionsContext, type CardOptions } from '@/components/package/card-options';
import type { TemplateDef } from '@/components/package/types';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/AppLayout';
import { setFlowFeatures, type TeamInfo } from '@/lib/flow';
import { blocking } from '@/lib/flow-validate';
import type { SharedProps } from '@/types';

/** Penyusun layanan lima langkah (admin website): yang digambar = yang terjadi; server menerjemahkannya. */

interface Props {
    service: { id: number; name: string; description?: string; category?: string; icon?: string };
    version: { id: number; number: number; status: string; definition: FlowDefinition };
    versions: { id: number; number: number; status: string; published_at?: string | null }[];
    teams: TeamInfo[]; inventoryStatuses: string[]; issues: FlowIssue[]; analysis: Analysis; cardOptions: CardOptions; templates: TemplateDef[];
    packageChanges: { code: string; name: string; used: number; current: number }[];
}

export default function FlowBuilder({ service, version, versions, teams, inventoryStatuses, issues: initialIssues, analysis: initialAnalysis, cardOptions, templates, packageChanges = [] }: Props) {
    const { features } = usePage<SharedProps>().props;
    setFlowFeatures(features);
    const readOnly = version.status !== 'draft';
    const [flow, setFlow] = useState<Flow>(version.definition.flow);
    const [meta, setMeta] = useState<ServiceMeta>({ name: service.name, description: service.description, category: service.category, icon: service.icon });
    const [step, setStep] = useState(readOnly ? 3 : 1);
    const [selected, setSelected] = useState<string | null>(null);
    const [dirty, setDirty] = useState(false);
    const [testing, setTesting] = useState(false);
    const fileRef = useRef<HTMLInputElement>(null);
    const base = `/penyusun/${service.id}/versi/${version.id}`;
    const { issues, analysis, definition, checking } = useFlowCheck(`${base}/periksa`, flow, { issues: initialIssues, analysis: initialAnalysis, definition: version.definition });

    useEffect(() => { setFlow(version.definition.flow); setDirty(false); }, [version.id, version.definition]);
    useEffect(() => {
        const h = (e: BeforeUnloadEvent) => { if (dirty) e.preventDefault(); };
        window.addEventListener('beforeunload', h);
        return () => window.removeEventListener('beforeunload', h);
    }, [dirty]);

    const change = useCallback((f: Flow) => { setFlow(f); setDirty(true); }, []);
    const select = useCallback((id: string | null) => { setSelected(id); if (id) setStep(4); }, []);
    const addBox = (what: string, x?: number, y?: number) => {
        const kind = what === VERIF ? 'verif' : what === '@opd' ? 'opd' : 'team';
        const id = nextId(flow, kind === 'verif' ? 'v' : kind === 'opd' ? 'o' : 't');
        const n = flow.nodes.length - 2;
        const tasks = teams.find((t) => t.code === what)?.packages ?? [];
        const box: FlowBox = { id, kind, x: x ?? 220 + (n % 3) * 40, y: y ?? 40 + (n % 5) * 80, ...(kind === 'team' ? { team: what, package: tasks.length === 1 ? tasks[0].code : '' } : {}) };
        change({ ...flow, nodes: [...flow.nodes, box] });
    };

    const save = (then?: () => void) =>
        router.put(base, { definition: { flow }, layout: null, service: meta } as never, {
            preserveScroll: true, preserveState: true, onSuccess: () => { setDirty(false); then?.(); },
            onError: (e) => toast.error(Object.values(e)[0] ?? 'Draf belum tersimpan.'),
        });
    const publish = () => {
        if (!confirm(`Terbitkan versi ${version.number}? Permohonan baru akan memakai versi ini.`)) return;
        const go = () => router.post(`${base}/terbitkan`, {}, { preserveScroll: true });
        dirty ? save(go) : go();
    };

    const box = flow.nodes.find((b) => b.id === selected);
    const patch = (p: Partial<FlowBox>) => box && change(patchBox(flow, box.id, p));
    const errors = blocking(issues).length;

    return (
        <CardOptionsContext.Provider value={cardOptions}>
        <AppLayout title={`Penyusun: ${meta.name}`} active="penyusun" wide>
            <BuilderHeader serviceId={service.id} version={version} versions={versions} name={meta.name} dirty={dirty} readOnly={readOnly} onSave={() => save()} />
            {packageChanges.length > 0 && (
                <p className="mb-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200">
                    Tugas tim berubah sejak versi ini terbit: {packageChanges.map((c) => c.name).join(', ')}. Formulir yang terbit tidak berubah sendiri; buat draf, periksa kotak OPD, lalu terbitkan.
                </p>
            )}
            <div className="mb-4"><Stepper step={step} onStep={setStep} /></div>

            {step === 1 && <NameStep meta={meta} readOnly={readOnly} onChange={(m) => { setMeta(m); setDirty(true); }} />}
            {step === 2 && <TeamStep flow={flow} teams={teams} readOnly={readOnly} onChange={(codes) => change({ ...flow, teams: codes })} />}
            {(step === 3 || step === 4) && (
                <div className={step === 3 ? 'grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[220px_minmax(0,1fr)]' : 'grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1fr)_380px]'}>
                    {step === 3 && (readOnly ? <div /> : <Palette chosen={flow.teams ?? []} teams={teams} onAdd={addBox} />)}
                    <div className="min-w-0 space-y-2">
                        <FlowCanvas flow={flow} analysis={analysis} issues={issues} teams={teams} readOnly={readOnly} selected={selected} onChange={change} onSelect={select} onDropBox={addBox} />
                        <p className="text-xs text-slate-500">{checking ? 'Memeriksa…' : errors ? `${errors} hal perlu diperbaiki (lihat langkah 5).` : 'Alur siap diterbitkan.'}</p>
                    </div>
                    {step === 4 && (
                        <aside className="max-h-[640px] overflow-y-auto rounded-2xl bg-white ring-1 ring-slate-200 shadow-soft scrollbar-thin">
                            {!box && <p className="p-4 text-sm text-slate-500">Klik satu kotak di diagram untuk mengatur isinya.</p>}
                            {box?.kind === 'team' && <fieldset disabled={readOnly}><TeamBoxPanel box={box} team={teams.find((t) => t.code === box.team)} teams={teams} materials={analysis.materials[box.id] ?? []} onChange={patch} /></fieldset>}
                            {(box?.kind === 'start' || box?.kind === 'opd') && (
                                <OpdBoxPanel box={box} flow={flow} analysis={analysis} teams={teams} templates={templates} inventoryStatuses={inventoryStatuses} readOnly={readOnly} onChange={patch} />
                            )}
                            {box?.kind === 'end' && (
                                <><PanelHeader context="Kotak OPD" title="OPD menerima hasil" />
                                    <fieldset disabled={readOnly} className="space-y-3 px-4 pb-4"><ResultSettings box={box} inventoryStatuses={inventoryStatuses} onChange={patch} /></fieldset></>
                            )}
                            {box?.kind === 'verif' && (
                                <><PanelHeader context="Kotak Tim Verifikasi" title={analysis.roles[box.id] === 'result' ? 'Susun hasil akhir' : 'Periksa berkas'} />
                                    <p className="px-4 pb-4 text-sm text-slate-600">
                                        Tepat sesudah kotak OPD: memeriksa berkas sebelum tim bekerja. Sesudah kotak tim: menyusun hasil akhir dari semua tim sebelum dikirim ke OPD.
                                    </p></>
                            )}
                        </aside>
                    )}
                </div>
            )}
            {step === 5 && (
                <div className="max-w-3xl space-y-4">
                    <div className="overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200">
                        <IssueList issues={issues} onPick={(i: FlowIssue) => (i.node ? select(i.node) : setStep(i.message.includes('anggota') ? 2 : 3))} />
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <Button variant="secondary" onClick={() => setTesting(true)} disabled={!definition.phases.length || errors > 0}><PlayCircle /> Uji jalan</Button>
                        {!readOnly && (
                            <>
                                <Button variant="secondary" onClick={() => fileRef.current?.click()}><Upload /> Impor</Button>
                                <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => e.target.files?.[0] && router.post(`${base}/impor`, { file: e.target.files[0] }, { forceFormData: true })} />
                                <Button variant="accent" onClick={publish} disabled={checking || errors > 0}><Rocket /> Terbitkan</Button>
                            </>
                        )}
                    </div>
                </div>
            )}
            {step < 5 && <div className="mt-4 flex justify-end"><Button variant="secondary" onClick={() => setStep(step + 1)}>Lanjut</Button></div>}
            {testing && <TestRunDialog def={definition} layout={null} teams={teams} open onClose={() => setTesting(false)} />}
        </AppLayout>
        </CardOptionsContext.Provider>
    );
}
