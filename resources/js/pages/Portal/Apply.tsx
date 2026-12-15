import type { CardValue } from '@/types';
import { useForm } from '@inertiajs/react';
import { Siren } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { CardsStep } from '@/components/apply/CardsStep';
import { ItemsStep } from '@/components/apply/ItemsStep';
import { ReviewStep } from '@/components/apply/ReviewStep';
import { StepRail } from '@/components/apply/StepRail';
import { initialCardValues, validateStep, type ApplyData, type Catalogs, type Group, type StepKey, type SubmissionCard } from '@/components/apply/types';
import { Icon } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/ui/misc';
import PortalLayout from '@/layouts/PortalLayout';

/**
 * Formulir pengajuan layanan oleh OPD, bertahap: surat permohonan dan dokumen → kebutuhan → tinjau dan kirim.
 * Halaman ini memegang state formulir; isi tiap langkah ada di components/apply/*.
 */

interface Props {
    service: { id: number; code: string; name: string; description: string; icon: string; emergency: boolean; phases: { name: string; opened_by: string; result_label?: string }[] };
    itemGroups: Group[]; cards: SubmissionCard[]; catalogs: Catalogs;
}

export default function Apply({ service, itemGroups, cards, catalogs }: Props) {
    // Urutan dari uji 14 Des: OPD mulai dari surat permohonan, baru memilih kebutuhan.
    const steps = ([
        { key: 'kartu', label: cards.some((c) => c.service) ? 'Surat dan dokumen' : 'Dokumen', show: true },
        { key: 'item', label: 'Kebutuhan', show: itemGroups.length > 0 },
        { key: 'kirim', label: 'Tinjau dan kirim', show: true },
    ] as { key: StepKey; label: string; show: boolean }[]).filter((s) => s.show);
    const [step, setStep] = useState(0);
    const form = useForm<ApplyData>({ title: '', items: [], cards: initialCardValues(cards), files: {} });
    const serverErrors = form.errors as Record<string, string>;
    const [local, setLocal] = useState<Record<string, string>>({});
    const errors = { ...serverErrors, ...local };
    const itemById = useMemo(() => Object.fromEntries(itemGroups.flatMap((g) => g.items.map((i) => [i.id, i]))), [itemGroups]);
    const cur = steps[step].key;

    // K-1: pesan galat hilang begitu isiannya diperbaiki (tanpa memunculkan galat baru sebelum Lanjut ditekan).
    useEffect(() => {
        if (!Object.keys(local).length) return;
        const now = validateStep(cur, form.data, itemById, cards);
        const kept = Object.fromEntries(Object.entries(local).filter(([k]) => k in now).map(([k]) => [k, now[k]]));
        if (Object.keys(kept).length !== Object.keys(local).length) setLocal(kept);
    }, [form.data]); // eslint-disable-line react-hooks/exhaustive-deps

    const next = () => {
        const e = validateStep(cur, form.data, itemById, cards);
        setLocal(e);
        if (!Object.keys(e).length) setStep(step + 1);
    };
    const setCardValue = (id: number | string, key: string, v: CardValue) => form.setData('cards', { ...form.data.cards, [id]: { ...form.data.cards[id], [key]: v } });
    const setCardFile = (id: number | string, key: string, f: File | null) => {
        const { [key]: _old, ...rest } = form.data.files[id] ?? {};
        form.setData('files', { ...form.data.files, [id]: f ? { ...rest, [key]: f } : rest });
    };
    const submit = () => {
        form.transform((d) => ({ ...d, items: d.items.map(({ uid: _u, ...rest }) => rest) }));
        form.post(`/layanan/${service.code}/ajukan`, { forceFormData: true });
    };

    return (
        <PortalLayout title={`Ajukan ${service.name}`} active="layanan">
            <PageHeader back={{ href: '/layanan', label: 'Katalog layanan' }} title={service.name} description={service.description} />

            <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[220px_minmax(0,1fr)]">
                <StepRail steps={steps} step={step} phases={service.phases} />

                <div className="min-w-0 space-y-5">
                    {service.emergency && (
                        <div className="flex gap-3 rounded-xl bg-rose-50 p-4 text-sm text-rose-800 ring-1 ring-rose-200">
                            <Siren className="size-5 shrink-0" />
                            <p>Layanan darurat: berkas diloloskan otomatis supaya tim bisa langsung bertindak. Isi seringkas mungkin.</p>
                        </div>
                    )}

                    {cur === 'kartu' && (
                        <CardsStep cards={cards} data={form.data} onTitle={(v) => form.setData('title', v)} onValue={setCardValue} onFile={setCardFile} errors={errors} />
                    )}
                    {cur === 'item' && (
                        <ItemsStep items={form.data.items} onItems={(v) => form.setData('items', v)} groups={itemGroups} itemById={itemById} catalogs={catalogs} errors={errors} />
                    )}
                    {cur === 'kirim' && (
                        <ReviewStep data={form.data} serviceName={service.name} emergency={service.emergency} itemById={itemById} serverError={Object.values(serverErrors)[0]} />
                    )}

                    <div className="flex items-center justify-between">
                        <Button variant="ghost" onClick={() => setStep(Math.max(0, step - 1))} disabled={step === 0}>Kembali</Button>
                        {step < steps.length - 1 ? (
                            <Button onClick={next}>Lanjut</Button>
                        ) : (
                            <Button variant="accent" size="lg" onClick={submit} disabled={form.processing}>
                                <Icon name="inbox" className="size-4" /> {form.processing ? 'Mengirim…' : 'Kirim permohonan'}
                            </Button>
                        )}
                    </div>
                </div>
            </div>
        </PortalLayout>
    );
}
