import { Link, router, usePage } from '@inertiajs/react';
import { Inbox, SlidersHorizontal, X } from 'lucide-react';
import { useState } from 'react';
import { RequestRow } from '@/components/RequestRow';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Button, buttonClass } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Field, Select } from '@/components/ui/form';
import { EmptyState, PageHeader, Tabs } from '@/components/ui/misc';
import { Pagination } from '@/components/ui/pagination';
import { SearchInput } from '@/components/ui/search-input';
import Shell from '@/layouts/Shell';
import { cn } from '@/lib/utils';
import type { Paginated, RequestSummary, SharedProps } from '@/types';

interface Props {
    requests: Paginated<RequestSummary>;
    filters: { tab: string; q?: string; status?: string; service?: string };
    services: { id: number; name: string }[];
    statuses: Record<string, string>;
}

/**
 * Daftar permohonan dengan tab, penyaring, dan paginasi.
 * Di HP (≤640px): kotak cari + tombol Filter (membuka lembar bawah) + chip filter aktif agar hemat ruang layar.
 * Di desktop: satu baris kotak cari + dropdown Status & Layanan.
 */
export default function RequestIndex({ requests, filters, services, statuses }: Props) {
    const user = usePage<SharedProps>().props.auth!.user;
    const isOpd = user.role === 'opd';
    const go = (patch: Record<string, string | undefined>) =>
        router.get('/permohonan', { ...filters, ...patch }, { preserveState: true, preserveScroll: true, replace: true });
    const { work: worker, coordinate: coordinator, supervise: supervisor } = user.can;

    const [filterOpen, setFilterOpen] = useState(false);
    const [draftStatus, setDraftStatus] = useState(filters.status ?? '');
    const [draftService, setDraftService] = useState(filters.service ?? '');

    const activeFilterCount = (filters.status ? 1 : 0) + (filters.service ? 1 : 0);
    const activeServiceName = filters.service ? services.find((s) => String(s.id) === String(filters.service))?.name : null;
    const activeStatusName = filters.status ? statuses[filters.status] : null;

    const openFilterSheet = () => {
        setDraftStatus(filters.status ?? '');
        setDraftService(filters.service ?? '');
        setFilterOpen(true);
    };

    const applyFilterSheet = () => {
        setFilterOpen(false);
        go({ status: draftStatus || undefined, service: draftService || undefined, page: undefined });
    };

    const resetFilters = () => {
        setDraftStatus('');
        setDraftService('');
        setFilterOpen(false);
        go({ status: undefined, service: undefined, page: undefined });
    };

    const tabs = isOpd
        ? [
            { value: 'tindakan', label: 'Perlu Anda isi' },
            { value: 'berjalan', label: 'Berjalan' },
            { value: 'selesai', label: 'Ditutup' },
            { value: 'semua', label: 'Semua' },
        ]
        : [
            ...(worker ? [{ value: 'tindakan', label: 'Pekerjaan saya' }] : []),
            ...(worker || coordinator ? [{ value: 'tim', label: 'Tim saya' }] : []),
            ...(supervisor ? [{ value: 'pengawasan', label: 'Lingkup pengawasan' }] : []),
            ...(!worker && !coordinator && !supervisor ? [{ value: 'tindakan', label: 'Berjalan' }] : []),
            { value: 'selesai', label: 'Ditutup' },
            { value: 'semua', label: 'Semua' },
        ];

    return (
        <Shell title={isOpd ? 'Permohonan saya' : 'Permohonan'} active="permohonan">
            <PageHeader
                title={isOpd ? 'Permohonan saya' : worker ? 'Antrean kerja' : 'Permohonan'}
                description={
                    isOpd
                        ? 'Semua permohonan dari Perangkat Daerah Anda.'
                        : worker && supervisor
                            ? 'Pekerjaan tim Anda dan permohonan dalam lingkup pengawasan.'
                            : worker
                                ? 'Permohonan yang punya tahap untuk tim Anda.'
                                : supervisor
                                    ? `Pantau permohonan dalam lingkup ${user.supervision_label ?? 'pengawasan'}.`
                                    : 'Pantau permohonan di semua tim.'
                }
                actions={isOpd ? <Link href="/layanan" className={buttonClass()}>Ajukan layanan</Link> : undefined}
            />
            <Card className="rounded-2xl border border-line shadow-none ring-0">
                <div className="px-4 pt-3 sm:px-5">
                    <Tabs value={filters.tab} onChange={(tab) => go({ tab, page: undefined })} items={tabs} />
                </div>

                {/* Baris pencarian & filter: compact 1 baris di HP (cari + tombol Filter), 3 kolom di desktop */}
                <div className="border-b border-slate-100 px-4 py-3 sm:px-5">
                    <div className="flex items-center gap-2">
                        <div className="min-w-0 flex-1">
                            <SearchInput initial={filters.q} onSearch={(q) => go({ q, page: undefined })} placeholder="Cari judul atau nomor tiket" />
                        </div>

                        {/* Tombol Filter khusus HP */}
                        <button
                            type="button"
                            onClick={openFilterSheet}
                            className={cn(
                                'relative flex h-10 shrink-0 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition sm:hidden',
                                activeFilterCount > 0
                                    ? 'border-brand-900 bg-brand-900 text-gold-400'
                                    : 'border-line bg-white text-ink hover:bg-slate-50',
                            )}
                        >
                            <SlidersHorizontal className="size-4" />
                            <span>Filter</span>
                            {activeFilterCount > 0 && (
                                <span className="flex size-4 items-center justify-center rounded-full bg-gold-400 text-[10px] font-extrabold text-brand-950">
                                    {activeFilterCount}
                                </span>
                            )}
                        </button>

                        {/* Dropdown langsung untuk desktop */}
                        <div className="hidden items-center gap-2 sm:flex">
                            <Select value={filters.status ?? ''} onChange={(e) => go({ status: e.target.value || undefined, page: undefined })} className="w-48">
                                <option value="">Semua status</option>
                                {Object.entries(statuses).filter(([k]) => k !== 'draft').map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                            </Select>
                            <Select value={filters.service ?? ''} onChange={(e) => go({ service: e.target.value || undefined, page: undefined })} className="w-56">
                                <option value="">Semua layanan</option>
                                {services.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                            </Select>
                        </div>
                    </div>

                    {/* Chip filter aktif di HP agar langsung terlihat & bisa dihapus satu ketuk */}
                    {activeFilterCount > 0 && (
                        <div className="mt-2 flex flex-wrap items-center gap-1.5 sm:hidden">
                            {activeStatusName && (
                                <button
                                    type="button"
                                    onClick={() => go({ status: undefined, page: undefined })}
                                    className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-1 text-[11px] font-semibold text-brand-800"
                                >
                                    <span>{activeStatusName}</span>
                                    <X className="size-3" />
                                </button>
                            )}
                            {activeServiceName && (
                                <button
                                    type="button"
                                    onClick={() => go({ service: undefined, page: undefined })}
                                    className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-1 text-[11px] font-semibold text-brand-800"
                                >
                                    <span className="max-w-[160px] truncate">{activeServiceName}</span>
                                    <X className="size-3" />
                                </button>
                            )}
                        </div>
                    )}
                </div>

                {requests.data.length ? (
                    <div className="divide-y divide-slate-100">{requests.data.map((r) => <RequestRow key={r.id} r={r} showOpd={!isOpd} />)}</div>
                ) : (
                    <EmptyState icon={<Inbox />} title={filters.tab === 'tindakan' ? 'Tidak ada yang perlu ditindaklanjuti' : 'Tidak ada permohonan'}>
                        Coba tab lain atau ubah penyaring.
                    </EmptyState>
                )}
                <Pagination page={requests} />
            </Card>

            {/* Lembar bawah Filter khusus HP */}
            <BottomSheet
                open={filterOpen}
                onOpenChange={setFilterOpen}
                title="Saring permohonan"
                description="Pilih status atau jenis layanan untuk mempersempit daftar."
                footer={
                    <>
                        <Button variant="ghost" onClick={resetFilters}>Reset</Button>
                        <Button onClick={applyFilterSheet}>Terapkan</Button>
                    </>
                }
            >
                <div className="space-y-4">
                    <Field label="Status permohonan">
                        <Select value={draftStatus} onChange={(e) => setDraftStatus(e.target.value)}>
                            <option value="">Semua status</option>
                            {Object.entries(statuses).filter(([k]) => k !== 'draft').map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                        </Select>
                    </Field>
                    <Field label="Jenis layanan">
                        <Select value={draftService} onChange={(e) => setDraftService(e.target.value)}>
                            <option value="">Semua layanan</option>
                            {services.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                        </Select>
                    </Field>
                </div>
            </BottomSheet>
        </Shell>
    );
}
