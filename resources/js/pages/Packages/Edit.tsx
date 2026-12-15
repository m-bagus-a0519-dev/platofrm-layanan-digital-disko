import { router } from '@inertiajs/react';
import { Eye, Save } from 'lucide-react';
import { useState } from 'react';
import { CardOptionsContext, type CardOptions } from '@/components/package/card-options';
import { CardsTab } from '@/components/package/CardsTab';
import type { OtherCard } from '@/components/package/CopyCardDialog';
import { ItemsTab } from '@/components/package/ItemsTab';
import { OutputsTab, type AvailableOutput } from '@/components/package/OutputsTab';
import { TemplatesTab } from '@/components/package/TemplatesTab';
import type { CardDef, ItemDef, TemplateDef } from '@/components/package/types';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Field, Input, Textarea } from '@/components/ui/form';
import { PageHeader, Tabs } from '@/components/ui/misc';
import { Switch } from '@/components/ui/switch';
import AppLayout from '@/layouts/AppLayout';
import type { OutputDef } from '@/lib/flow';
import { cn, tc } from '@/lib/utils';

/**
 * Editor paket layanan tim (admin tim). Menyimpan identitas paket, kartu, dan item dalam satu permintaan;
 * template diunggah terpisah. Isi tiap tab ada di components/package/*.
 */

interface Props {
    package: {
        id: number; code: string; name: string; description?: string | null; is_active: boolean; team: { id: number; name: string; color: string };
        items: ItemDef[]; cards: CardDef[]; version: number; outputs: OutputDef[]; inputs: string[];
    };
    availableOutputs: AvailableOutput[];
    otherCards: OtherCard[];
    templates: TemplateDef[];
    usedIn: string[];
    canEdit: boolean;
    cardOptions: CardOptions;
}

export default function PackageEdit({ package: pkg, templates, usedIn, canEdit = true, cardOptions, availableOutputs, otherCards }: Props) {
    const [tab, setTab] = useState<'kartu' | 'item' | 'keluaran' | 'template'>('kartu');
    const [outputs, setOutputs] = useState<OutputDef[]>(pkg.outputs ?? []);
    const [inputs, setInputs] = useState<string[]>(pkg.inputs ?? []);
    const [name, setName] = useState(pkg.name);
    const [description, setDescription] = useState(pkg.description ?? '');
    const [active, setActive] = useState(pkg.is_active);
    const [items, setItems] = useState<ItemDef[]>(pkg.items);
    const [cards, setCards] = useState<CardDef[]>(pkg.cards);
    const [dirty, setDirty] = useState(false);
    const mark = <T,>(fn: (v: T) => void) => (v: T) => { fn(v); setDirty(true); };
    const save = () => router.put(`/paket/${pkg.id}`, { name, description, is_active: active, items, cards, outputs, inputs } as never, { preserveScroll: true, onSuccess: () => setDirty(false) });

    return (
        <CardOptionsContext.Provider value={cardOptions}>
        <AppLayout title={`Paket: ${pkg.name}`} active="paket" wide>
            <PageHeader
                back={{ href: '/paket', label: 'Tugas tim' }}
                title={name}
                description={<span className="flex items-center gap-2"><span className={cn('size-2 rounded-full', tc(pkg.team.color).dot)} /> {pkg.team.name} · versi {pkg.version}{usedIn.length ? ` — dipakai di ${usedIn.join(', ')}` : ''}</span>}
                actions={canEdit ? <><span className={cn('self-center text-xs font-medium text-amber-700', !dirty && 'invisible')}>Belum disimpan</span><Button onClick={save} disabled={!dirty}><Save /> Simpan paket</Button></> : undefined}
            />
            <div className="space-y-6">
                {!canEdit && (
                    <p className="flex items-center gap-2 rounded-xl bg-slate-100 px-4 py-3 text-sm text-slate-700 ring-1 ring-slate-200">
                        <Eye className="size-4 shrink-0 text-slate-500" />
                        Hanya lihat. Paket diubah oleh anggota {pkg.team.name}{' '}(atau pengelola paket yang ditunjuk koordinatornya). Usulan perubahan disampaikan ke tim itu.
                    </p>
                )}
                <Card className="p-5">
                    <fieldset disabled={!canEdit} className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_auto] lg:items-start">
                        <Field label="Nama paket"><Input value={name} onChange={(e) => mark(setName)(e.target.value)} /></Field>
                        <Field label="Deskripsi" hint="Tampil di penyusun dan saat OPD memilih item."><Textarea rows={2} value={description} onChange={(e) => mark(setDescription)(e.target.value)} /></Field>
                        <div className="flex items-center gap-3 lg:pt-8"><span className="text-sm text-slate-700">Paket aktif</span><Switch checked={active} onCheckedChange={mark(setActive)} disabled={!canEdit} /></div>
                    </fieldset>
                    {usedIn.length > 0 && <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900 ring-1 ring-amber-200">Setiap simpanan menjadi versi paket baru. Layanan terbit tetap memakai versi paket saat terbit; perubahan berlaku setelah admin website menerbitkan versi layanan berikutnya. Paket yang dipakai layanan terbit tidak bisa dinonaktifkan.</p>}
                </Card>

                <div className="min-w-0">
                    <Tabs value={tab} onChange={setTab} items={[{ value: 'kartu', label: 'Kartu ke OPD', count: cards.length }, { value: 'item', label: 'Item pilihan OPD', count: items.length }, { value: 'keluaran', label: 'Keluaran dan masukan', count: outputs.length + inputs.length }, { value: 'template', label: 'Template dokumen', count: templates.filter((t) => t.own !== false).length }]} />
                    <div className="mt-5">
                        {tab === 'kartu' && <CardsTab cards={cards} onChange={mark(setCards)} templates={templates} team={pkg.team} otherCards={canEdit ? otherCards : []} readOnly={!canEdit} />}
                        {tab === 'item' && <fieldset disabled={!canEdit}><ItemsTab items={items} onChange={mark(setItems)} /></fieldset>}
                        {tab === 'keluaran' && <fieldset disabled={!canEdit}><OutputsTab outputs={outputs} inputs={inputs} available={availableOutputs} onOutputs={mark(setOutputs)} onInputs={mark(setInputs)} /></fieldset>}
                        {tab === 'template' && <TemplatesTab pkgId={pkg.id} templates={templates.filter((t) => t.own !== false)} readOnly={!canEdit} />}
                    </div>
                </div>
            </div>
        </AppLayout>
        </CardOptionsContext.Provider>
    );
}
