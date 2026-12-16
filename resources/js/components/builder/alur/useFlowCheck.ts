import { useEffect, useRef, useState } from 'react';
import type { Analysis, Flow, FlowDefinition, FlowIssue } from './types';

export interface CheckResult { issues: FlowIssue[]; analysis: Analysis; definition: FlowDefinition }

/** Terjemahan dan pemeriksaan gambar alur oleh server, diminta ulang 0,4 detik setelah perubahan terakhir. */
export function useFlowCheck(url: string, flow: Flow, initial: CheckResult): CheckResult & { checking: boolean } {
    const [result, setResult] = useState(initial);
    const [checking, setChecking] = useState(false);
    const first = useRef(true);
    useEffect(() => {
        if (first.current) { first.current = false; return; }
        const ctrl = new AbortController();
        setChecking(true);
        const t = setTimeout(async () => {
            try {
                const xsrf = decodeURIComponent(document.cookie.split('; ').find((c) => c.startsWith('XSRF-TOKEN='))?.split('=')[1] ?? '');
                const res = await fetch(url, {
                    method: 'POST', signal: ctrl.signal, credentials: 'same-origin',
                    headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-XSRF-TOKEN': xsrf, 'X-Requested-With': 'XMLHttpRequest' },
                    body: JSON.stringify({ definition: { flow } }),
                });
                if (res.ok) setResult(await res.json());
                setChecking(false);
            } catch {
                // dibatalkan oleh perubahan berikutnya atau jaringan putus: biarkan hasil terakhir
            }
        }, 400);
        return () => { clearTimeout(t); ctrl.abort(); };
    }, [url, flow]);
    return { ...result, checking };
}
