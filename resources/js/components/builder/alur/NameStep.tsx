import type { ServiceMeta } from '@/components/builder/ServicePanel';
import { Field, Input, Textarea } from '@/components/ui/form';

/** Langkah 1: nama layanan dan penjelasan singkat untuk OPD. */
export function NameStep({ meta, readOnly, onChange }: { meta: ServiceMeta; readOnly: boolean; onChange: (m: ServiceMeta) => void }) {
    return (
        <div className="max-w-xl space-y-4">
            <div>
                <h2 className="text-lg font-semibold text-slate-900">Layanan apa yang akan disusun?</h2>
                <p className="text-sm text-slate-500">Cukup nama dan penjelasan singkat. Semua bisa diubah lagi nanti.</p>
            </div>
            <fieldset disabled={readOnly} className="space-y-4 rounded-2xl bg-white p-5 ring-1 ring-slate-200">
                <Field label="Nama layanan" required><Input value={meta.name} placeholder="Mis. Fasilitas rapat daring" onChange={(e) => onChange({ ...meta, name: e.target.value })} /></Field>
                <Field label="Penjelasan untuk OPD"><Textarea rows={3} value={meta.description ?? ''} placeholder="Penjelasan singkat yang akan dibaca OPD di katalog layanan." onChange={(e) => onChange({ ...meta, description: e.target.value })} /></Field>
                <Field label="Kategori (opsional)"><Input value={meta.category ?? ''} placeholder="Mis. Infrastruktur, Aplikasi, Data" onChange={(e) => onChange({ ...meta, category: e.target.value })} /></Field>
                <p className="text-xs text-slate-500">Layanan besar yang perlu OPD melanjutkan di tengah jalan cukup menaruh kotak OPD di tengah alur nanti.</p>
            </fieldset>
        </div>
    );
}
