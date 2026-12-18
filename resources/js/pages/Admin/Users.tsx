import { router, useForm } from '@inertiajs/react';
import { Pencil, Plus, Save, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { SupervisionScopeFields, type SupervisionMode } from '@/components/admin/SupervisionScopeFields';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { DataTable, type Column } from '@/components/ui/data-table';
import { FormDialog } from '@/components/ui/form-dialog';
import { Checkbox, Field, Input, Select } from '@/components/ui/form';
import { Avatar, PageHeader } from '@/components/ui/misc';
import { SearchInput } from '@/components/ui/search-input';
import AppLayout from '@/layouts/AppLayout';

interface Membership { team_id: number | ''; role: 'anggota' | 'koordinator' }
interface U {
    id: number; name: string; email: string; role: string; role_label: string; title?: string; opd_id?: number | null; is_active: boolean;
    unit?: string; memberships?: Membership[];
    supervision_mode?: SupervisionMode; supervision_bidangs?: string[]; supervision_team_ids?: number[]; supervision_label?: string | null;
}
interface Props {
    users: U[]; roles: { value: string; label: string }[];
    teams: { id: number; name: string; full_name: string; kind: string; bidang?: string | null }[];
    bidangs: string[];
    opds: { id: number; name: string }[];
    filters: { q?: string; role?: string; team?: string };
}

const columns = (onEdit: (u: U) => void): Column<U>[] => [
    { key: 'name', header: 'Nama', render: (u) => <div className="flex items-center gap-3"><Avatar name={u.name} /><div><p className="font-medium text-slate-900">{u.name}</p><p className="text-xs text-slate-500">{u.email}</p></div></div> },
    { key: 'role', header: 'Jenis akun', render: (u) => <Badge tone={u.role === 'superadmin' ? 'gold' : u.role === 'opd' ? 'slate' : 'brand'}>{u.role_label}</Badge> },
    {
        key: 'unit', header: 'OPD, keanggotaan, atau pengawasan', className: 'max-w-md whitespace-normal text-slate-600',
        render: (u) => (
            <div>
                <div>{u.unit ?? u.title ?? '—'}</div>
                {u.supervision_label && <div className="mt-1"><Badge tone="amber">Awasi: {u.supervision_label}</Badge></div>}
            </div>
        ),
    },
    { key: 'status', header: 'Status', render: (u) => (u.is_active ? <Badge tone="green" dot>Aktif</Badge> : <Badge>Nonaktif</Badge>) },
    { key: 'edit', header: '', className: 'text-right', render: (u) => <Button variant="ghost" size="icon" onClick={() => onEdit(u)} aria-label="Ubah akun"><Pencil /></Button> },
];

/** Kelola akun pengguna (superadmin/admin website): daftar, cari, saring peran, tambah/ubah lewat dialog. */
export default function Users({ users, roles, teams, bidangs = [], opds, filters }: Props) {
    const [edit, setEdit] = useState<Partial<U> | null>(null);
    const go = (p: Record<string, string | undefined>) => router.get('/admin/pengguna', { ...filters, ...p }, { preserveState: true, replace: true });
    return (
        <AppLayout title="Akun pengguna" active="pengguna">
            <PageHeader title="Akun pengguna" description="Satu akun untuk satu orang. Pegawai dinas bisa menjadi anggota beberapa tim dan koordinator tim lain. Superadmin paling banyak dua; superadmin terakhir tidak bisa dinonaktifkan."
                actions={<Button onClick={() => setEdit({ role: 'opd', is_active: true })}><Plus /> Akun baru</Button>} />
            <Card>
                <div className="flex flex-col gap-2 border-b border-slate-100 px-5 py-3 sm:flex-row">
                    <SearchInput initial={filters.q} onSearch={(q) => go({ q })} placeholder="Cari nama atau email" />
                    <Select className="sm:w-56" value={filters.role ?? ''} onChange={(e) => go({ role: e.target.value || undefined })}>
                        <option value="">Semua jenis akun</option>
                        {roles.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
                    </Select>
                    <Select className="sm:w-72" value={filters.team ?? ''} onChange={(e) => go({ team: e.target.value || undefined })} aria-label="Saring tim">
                        <option value="">Semua tim</option>
                        {teams.map((t) => <option key={t.id} value={t.id}>{t.full_name}</option>)}
                    </Select>
                </div>
                <DataTable rows={users} rowKey={(u) => u.id} columns={columns(setEdit)} />
            </Card>
            {edit && <UserDialog user={edit} roles={roles} teams={teams} bidangs={bidangs} opds={opds} onClose={() => setEdit(null)} />}
        </AppLayout>
    );
}

function UserDialog({ user, roles, teams, bidangs, opds, onClose }: { user: Partial<U>; roles: Props['roles']; teams: Props['teams']; bidangs: string[]; opds: Props['opds']; onClose: () => void }) {
    const form = useForm({
        name: user.name ?? '', email: user.email ?? '', role: user.role ?? 'opd', title: user.title ?? '', opd_id: user.opd_id ?? '',
        memberships: (user.memberships ?? []) as Membership[],
        supervision_mode: (user.supervision_mode ?? 'none') as SupervisionMode,
        supervision_bidangs: user.supervision_bidangs ?? [],
        supervision_team_ids: user.supervision_team_ids ?? [],
        is_active: user.is_active ?? true, password: '',
    });
    const errs = form.errors as Record<string, string>;
    const rows = form.data.memberships;
    const setRow = (i: number, patch: Partial<Membership>) => form.setData('memberships', rows.map((r, n) => (n === i ? { ...r, ...patch } : r)));
    const submit = () => (user.id ? form.put(`/admin/pengguna/${user.id}`, { onSuccess: onClose }) : form.post('/admin/pengguna', { onSuccess: onClose }));
    return (
        <FormDialog onClose={onClose} size="lg" title={user.id ? 'Ubah akun' : 'Akun baru'} submitLabel="Simpan" icon={<Save />} processing={form.processing} onSubmit={submit}>
            <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Nama" required error={form.errors.name}><Input value={form.data.name} onChange={(e) => form.setData('name', e.target.value)} /></Field>
                <Field label="Email" required error={form.errors.email}><Input type="email" value={form.data.email} onChange={(e) => form.setData('email', e.target.value)} /></Field>
                <Field label="Jenis akun" required error={form.errors.role}>
                    <Select value={form.data.role} onChange={(e) => form.setData('role', e.target.value)}>{roles.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}</Select>
                </Field>
                <Field label="Jabatan"><Input value={form.data.title} onChange={(e) => form.setData('title', e.target.value)} /></Field>
                {form.data.role === 'pegawai' && (
                    <div className="sm:col-span-2">
                        <p className="text-sm font-medium text-slate-700">Keanggotaan tim</p>
                        <p className="mb-2 text-xs text-slate-500">Anggota mengerjakan tahap dan paket unitnya (Tim Verifikasi: verifikasi berkas). Koordinator memantau tim beserta sub-timnya.</p>
                        <div className="space-y-2">
                            {rows.map((r, i) => (
                                <div key={i} className="flex flex-wrap items-start gap-2">
                                    <div className="min-w-0 flex-1">
                                        <Select aria-label={`Tim ${i + 1}`} value={r.team_id} onChange={(e) => setRow(i, { team_id: e.target.value ? Number(e.target.value) : '' })}>
                                            <option value="">Pilih tim atau sub-tim</option>
                                            {teams.map((t) => <option key={t.id} value={t.id}>{t.full_name}</option>)}
                                        </Select>
                                        {errs[`memberships.${i}.team_id`] && <p className="mt-1 text-xs font-medium text-rose-600">{errs[`memberships.${i}.team_id`]}</p>}
                                    </div>
                                    <Select className="w-40" aria-label={`Peran di tim ${i + 1}`} value={r.role} onChange={(e) => setRow(i, { role: e.target.value as Membership['role'] })}>
                                        <option value="anggota">Anggota</option>
                                        <option value="koordinator">Koordinator</option>
                                    </Select>
                                    <Button variant="ghost" size="icon" aria-label={`Hapus keanggotaan ${i + 1}`} onClick={() => form.setData('memberships', rows.filter((_, n) => n !== i))}><Trash2 /></Button>
                                </div>
                            ))}
                            <Button variant="ghost" size="sm" onClick={() => form.setData('memberships', [...rows, { team_id: '', role: 'anggota' }])}><Plus /> Tambah keanggotaan</Button>
                        </div>
                    </div>
                )}
                {form.data.role === 'pegawai' && (
                    <SupervisionScopeFields
                        mode={form.data.supervision_mode}
                        bidangs={form.data.supervision_bidangs}
                        teamIds={form.data.supervision_team_ids}
                        allBidangs={bidangs}
                        teams={teams}
                        onModeChange={(m) => form.setData('supervision_mode', m)}
                        onBidangsChange={(b) => form.setData('supervision_bidangs', b)}
                        onTeamIdsChange={(ids) => form.setData('supervision_team_ids', ids)}
                    />
                )}
                {form.data.role === 'opd' && (
                    <Field label="Perangkat Daerah" required className="sm:col-span-2" error={form.errors.opd_id}>
                        <Select value={form.data.opd_id} onChange={(e) => form.setData('opd_id', e.target.value)}>
                            <option value="">Pilih OPD</option>
                            {opds.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
                        </Select>
                    </Field>
                )}
                <Field label={user.id ? 'Kata sandi baru (kosongkan bila tetap)' : 'Kata sandi awal'} hint={user.id ? undefined : 'Kosong = "password". Minta pengguna menggantinya.'} error={form.errors.password} className="sm:col-span-2">
                    <Input type="password" value={form.data.password} onChange={(e) => form.setData('password', e.target.value)} />
                </Field>
                <div className="sm:col-span-2"><Checkbox checked={form.data.is_active} onChange={(v) => form.setData('is_active', v)} label="Akun aktif" /></div>
            </div>
        </FormDialog>
    );
}
