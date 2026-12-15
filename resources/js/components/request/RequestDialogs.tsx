import { useForm } from '@inertiajs/react';
import { ChoiceGroup } from '@/components/ui/choice-group';
import { Field, Select, Textarea } from '@/components/ui/form';
import { FormDialog } from '@/components/ui/form-dialog';

/** Dialog tingkat permohonan: pembatalan (OPD pemilik/verifikator) dan pertanyaan/teguran pimpinan. */

export function CancelDialog({ id, onClose }: { id: number; onClose: () => void }) {
    const form = useForm({ reason: '' });
    return (
        <FormDialog onClose={onClose} title="Batalkan permohonan?" description="Semua tugas tim untuk permohonan ini berhenti. Tim Verifikasi akan diberi tahu."
            submitLabel="Batalkan permohonan" danger processing={form.processing} disabled={!form.data.reason.trim()}
            onSubmit={() => form.post(`/permohonan/${id}/batalkan`, { onSuccess: onClose })}>
            <Field label="Alasan pembatalan" required error={form.errors.reason}><Textarea value={form.data.reason} onChange={(e) => form.setData('reason', e.target.value)} /></Field>
        </FormDialog>
    );
}

/** Tim Verifikasi menutup titik tunggu: OPD tidak membuka fase berikutnya. Hasil resmi sebelumnya tetap berlaku. */
export function CloseWaitDialog({ id, onClose }: { id: number; onClose: () => void }) {
    const form = useForm({ reason: '' });
    return (
        <FormDialog onClose={onClose} title="Tutup: tidak dilanjutkan" description="Permohonan berhenti di masa jeda. Hasil resmi fase sebelumnya tetap berlaku dan OPD diberi tahu."
            submitLabel="Tutup permohonan" danger processing={form.processing} disabled={!form.data.reason.trim()}
            onSubmit={() => form.post(`/permohonan/${id}/tidak-dilanjutkan`, { onSuccess: onClose })}>
            <Field label="Alasan (dibaca OPD)" required error={form.errors.reason}><Textarea value={form.data.reason} onChange={(e) => form.setData('reason', e.target.value)} /></Field>
        </FormDialog>
    );
}

const kinds = [
    { value: 'pertanyaan', label: 'Pertanyaan', tone: 'warning' as const },
    { value: 'teguran', label: 'Teguran', tone: 'danger' as const },
];

export function InquiryDialog({ id, teams, onClose }: { id: number; teams: { id: number; name: string }[]; onClose: () => void }) {
    const form = useForm({ kind: 'pertanyaan', team_id: teams[0]?.id ?? '', message: '' });
    return (
        <FormDialog onClose={onClose} title="Kirim pertanyaan atau teguran" description="Tercatat di riwayat internal dan wajib dijawab tim yang dituju."
            submitLabel="Kirim" processing={form.processing} disabled={!form.data.message.trim()}
            onSubmit={() => form.post(`/permohonan/${id}/pertanyaan`, { preserveScroll: true, onSuccess: onClose })}>
            <div className="space-y-4">
                <ChoiceGroup layout="grid" label="Jenis" value={form.data.kind} onChange={(v) => form.setData('kind', v)} options={kinds} />
                <Field label="Untuk tim">
                    <Select value={form.data.team_id} onChange={(e) => form.setData('team_id', Number(e.target.value))}>
                        {teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                    </Select>
                </Field>
                <Field label="Pesan" required><Textarea value={form.data.message} onChange={(e) => form.setData('message', e.target.value)} /></Field>
            </div>
        </FormDialog>
    );
}
