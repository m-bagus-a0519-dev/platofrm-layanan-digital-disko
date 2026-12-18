import { Link, router, usePage } from '@inertiajs/react';
import { Inbox } from 'lucide-react';
import { RequestRow } from '@/components/RequestRow';
import { buttonClass } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Select } from '@/components/ui/form';
import { EmptyState, PageHeader, Tabs } from '@/components/ui/misc';
import { Pagination } from '@/components/ui/pagination';
import { SearchInput } from '@/components/ui/search-input';
import Shell from '@/layouts/Shell';
import type { Paginated, RequestSummary, SharedProps } from '@/types';

interface Props {
    requests: Paginated<RequestSummary>;
    filters: { tab: string; q?: string; status?: string; service?: string };
    services: { id: number; name: string }[];
    statuses: Record<string, string>;
}

/** Daftar permohonan dengan tab, penyaring, dan paginasi. Isi tab disaring server sesuai peran. */
export default function RequestIndex({ requests, filters, services, statuses }: Props) {
    const user = usePage<SharedProps>().props.auth!.user;
    const isOpd = user.role === 'opd';
    const go = (patch: Record<string, string | undefined>) => router.get('/permohonan', { ...filters, ...patch }, { preserveState: true, preserveScroll: true, replace: true });
    const { work: worker, coordinate: coordinator, supervise: supervisor } = user.can;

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
            <Card>
                <div className="px-5 pt-3">
                    <Tabs value={filters.tab} onChange={(tab) => go({ tab, page: undefined })} items={tabs} />
                </div>
                <div className="flex flex-col gap-2 border-b border-slate-100 px-5 py-3 sm:flex-row">
                    <SearchInput initial={filters.q} onSearch={(q) => go({ q })} placeholder="Cari judul atau nomor tiket" />
                    <Select value={filters.status ?? ''} onChange={(e) => go({ status: e.target.value || undefined })} className="sm:w-48">
                        <option value="">Semua status</option>
                        {Object.entries(statuses).filter(([k]) => k !== 'draft').map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                    </Select>
                    <Select value={filters.service ?? ''} onChange={(e) => go({ service: e.target.value || undefined })} className="sm:w-56">
                        <option value="">Semua layanan</option>
                        {services.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                    </Select>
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
        </Shell>
    );
}
