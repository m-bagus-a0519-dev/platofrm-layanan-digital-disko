import { RefreshCw, WifiOff } from 'lucide-react';
import { useEffect, useState } from 'react';
import { InstallBanner, InstallPromptSheet } from '@/components/pwa/InstallFlow';
import { NotificationBlockedBanner } from '@/components/pwa/NotificationGate';
import { applyPwaUpdate, hasPwaUpdate, onPwaUpdate } from '@/lib/pwa';

/**
 * Kumpulan pita status PWA di bagian atas layar (docs/14 §2, §3, §6):
 * - Pita luring (offline) + pesan ramah bila navigasi Inertia gagal jaringan;
 * - Pita versi baru Service Worker (+ tombol Muat ulang);
 * - Pita peringatan notifikasi diblokir (status denied);
 * - Pita pasang tetap (khusus HP non-standalone setelah login) & lembar ajakan pasang setiap kunjungan di HP.
 */

export function PwaStatusBars({ authenticated }: { authenticated: boolean }) {
    const [offline, setOffline] = useState(() => (typeof navigator !== 'undefined' ? !navigator.onLine : false));
    const [updateReady, setUpdateReady] = useState(() => hasPwaUpdate());

    useEffect(() => {
        const goOffline = () => setOffline(true);
        const goOnline = () => setOffline(false);
        window.addEventListener('offline', goOffline);
        window.addEventListener('online', goOnline);
        window.addEventListener('pwa:offline-error', goOffline);
        const offUpdate = onPwaUpdate(() => setUpdateReady(true));
        return () => {
            window.removeEventListener('offline', goOffline);
            window.removeEventListener('online', goOnline);
            window.removeEventListener('pwa:offline-error', goOffline);
            offUpdate();
        };
    }, []);

    return (
        <>
            {offline && (
                <div role="status" className="flex items-center justify-center gap-2 bg-slate-900 px-4 py-2 text-xs font-medium text-white">
                    <WifiOff className="size-4 shrink-0 text-gold-400" />
                    <span>Anda sedang luring. Data tidak disimpan di perangkat ini.</span>
                </div>
            )}
            {updateReady && (
                <div role="status" className="flex items-center justify-center gap-3 bg-brand-900 px-4 py-2 text-xs text-white">
                    <span>Versi baru aplikasi tersedia.</span>
                    <button
                        type="button"
                        onClick={applyPwaUpdate}
                        className="inline-flex items-center gap-1 rounded-lg bg-gold-400 px-2.5 py-1 text-[11px] font-bold text-brand-950"
                    >
                        <RefreshCw className="size-3" /> Muat ulang
                    </button>
                </div>
            )}
            {authenticated && <NotificationBlockedBanner />}
            {authenticated && <InstallBanner />}
            <InstallPromptSheet />
        </>
    );
}
