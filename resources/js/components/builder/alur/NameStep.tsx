import type { ServiceMeta } from '@/components/builder/ServicePanel';
import { Field, Input, Textarea } from '@/components/ui/form';

/** Langkah 1: nama layanan. */
export function NameStep({ meta, readOnly, onChange }: { meta: ServiceMeta; readOnly: boolean; onChange: (m: ServiceMeta) => void }) {
    return (
        <fieldset disabled={readOnly} className="max-w-xl space-y-4 rounded-2xl bg-white p-5 ring-1 ring-slate-200">
            <Field label="Nama layanan" required><Input value={meta.name} onChange={(e) => onChange({ ...meta, name: e.target.value })} /></Field>
            <Field label="Kategori"><Input value={meta.category ?? ''} onChange={(e) => onChange({ ...meta, category: e.target.value })} /></Field>
            <Field label="Penjelasan untuk OPD"><Textarea value={meta.description ?? ''} onChange={(e) => onChange({ ...meta, description: e.target.value })} /></Field>
        </fieldset>
    );
}
