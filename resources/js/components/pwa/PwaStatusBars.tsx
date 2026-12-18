import { Bell, BellOff, Download, RefreshCw, WifiOff, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { InstallGuideSheet, InstallPromptSheet } from '@/components/pwa/InstallFlow';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Button } from '@/components/ui/button';
import { dismissForSession, install, isDismissedForSession, isIos, isStandalone, onInstallChange, type InstallOutcome } from '@/lib/install';
import { browserUnblockGuide, getNotificationStatus, requestNotificationPermission, type NotifStatus } from '@/lib/notifications-permission';
import { applyPwaUpdate, hasPwaUpdate, onPwaUpdate } from '@/lib/pwa';

/**
 * Pita status PWA (revisi 18 Des, docs/14 §1):
 * - Hanya SATU pita peringatan tampil pada satu waktu, satu baris ringkas (ikon + kalimat pendek + tombol),
 *   dengan prioritas: notifikasi diblokir > aplikasi belum dipasang (HP) > notifikasi belum aktif.
 * - Menggunakan pt-safe agar tidak terpotong bilah status HP.
 */

export function PwaStatusBars({ authenticated }: { authenticated: boolean }) {
    const [offline, setOffline] = useState(() => (typeof navigator !== 'undefined' ? !navigator.onLine : false));
    const [updateReady, setUpdateReady] = useState(() => hasPwaUpdate());
    const [installed, setInstalled] = useState(() => isStandalone());
    const [notifStatus, setNotifStatus] = useState<NotifStatus>(() => getNotificationStatus());
    const [dismissedBlocked, setDismissedBlocked] = useState(() => isDismissedForSession('notifBlockedDismissed'));
    const [dismissedInstall, setDismissedInstall] = useState(() => isDismissedForSession('pwaBannerDismissed'));
    const [dismissedNotif, setDismissedNotif] = useState(() => isDismissedForSession('notifDefaultBannerDismissed'));

    const [installGuide, setInstallGuide] = useState<Exclude<InstallOutcome, 'prompted'> | null>(null);
    const [unblockOpen, setUnblockOpen] = useState(false);

    useEffect(() => {
        const goOffline = () => setOffline(true);
        const goOnline = () => setOffline(false);
        const refreshNotif = () => setNotifStatus(getNotificationStatus());
        window.addEventListener('offline', goOffline);
        window.addEventListener('online', goOnline);
        window.addEventListener('pwa:offline-error', goOffline);
        window.addEventListener('focus', refreshNotif);
        const offUpdate = onPwaUpdate(() => setUpdateReady(true));
        const offInstall = onInstallChange(() => setInstalled(isStandalone()));
        return () => {
            window.removeEventListener('offline', goOffline);
            window.removeEventListener('online', goOnline);
            window.removeEventListener('pwa:offline-error', goOffline);
            window.removeEventListener('focus', refreshNotif);
            offUpdate();
            offInstall();
        };
    }, []);

    const triggerInstall = async () => {
        const res = await install();
        if (res !== 'prompted') setInstallGuide(res);
    };

    const triggerNotif = async () => {
        if (isIos() && !installed) {
            await triggerInstall();
            return;
        }
        const res = await requestNotificationPermission();
        setNotifStatus(res.status);
        if (res.suppressed || res.status === 'denied') {
            setUnblockOpen(true);
        }
    };

    const guide = browserUnblockGuide();

    // Prioritas tunggal setelah login: 1) notifikasi diblokir, 2) belum dipasang (khusus HP), 3) notifikasi belum aktif (HP).
    const showBlocked = authenticated && notifStatus === 'denied' && !dismissedBlocked;
    const showInstall = authenticated && !showBlocked && !installed && !dismissedInstall;
    const showNotifDefault = authenticated && !showBlocked && !showInstall && notifStatus === 'default' && !dismissedNotif;

    return (
        <>
            {offline && (
                <div role="status" className="flex items-center justify-center gap-2 bg-slate-900 px-4 py-2 text-xs font-medium text-white pt-safe">
                    <WifiOff className="size-4 shrink-0 text-gold-400" />
                    <span className="truncate">Anda sedang luring. Data tidak disimpan di perangkat ini.</span>
                </div>
            )}

            {updateReady && (
                <div role="status" className="flex items-center justify-center gap-3 bg-brand-900 px-4 py-2 text-xs text-white pt-safe">
                    <span>Versi baru tersedia.</span>
                    <button type="button" onClick={applyPwaUpdate} className="inline-flex items-center gap-1 rounded-lg bg-gold-400 px-2.5 py-1 text-[11px] font-bold text-brand-950">
                        <RefreshCw className="size-3" /> Muat ulang
                    </button>
                </div>
            )}

            {showBlocked && (
                <div role="alert" data-notif-blocked-banner className="flex items-center gap-2 border-b border-rose-200 bg-[#FDECEC] px-3.5 py-2 text-xs text-[#8A1F1F] pt-safe">
                    <BellOff className="size-4 shrink-0" />
                    <span className="min-w-0 flex-1 truncate font-medium">Notifikasi diblokir. Aktifkan agar tahu saat ada pembaruan.</span>
                    <button type="button" onClick={() => setUnblockOpen(true)} className="shrink-0 rounded-lg bg-[#8A1F1F] px-2.5 py-1 text-[11px] font-bold text-white">
                        Aktifkan
                    </button>
                    <button type="button" aria-label="Tutup peringatan" onClick={() => { dismissForSession('notifBlockedDismissed'); setDismissedBlocked(true); }} className="rounded p-1 hover:bg-black/5">
                        <X className="size-3.5" />
                    </button>
                </div>
            )}

            {showInstall && (
                <div data-pwa-install-banner className="flex items-center gap-2 border-b border-gold-300/60 bg-gold-100 px-3.5 py-2 text-xs text-brand-950 pt-safe md:hidden">
                    <Download className="size-4 shrink-0 text-brand-900" />
                    <span className="min-w-0 flex-1 truncate font-medium">
                        {isIos() ? 'Pasang ke layar utama iPhone agar notifikasi aktif.' : 'Pasang Layanan SPBE untuk pantau & terima notifikasi.'}
                    </span>
                    <button type="button" onClick={triggerInstall} className="shrink-0 rounded-lg bg-brand-900 px-2.5 py-1 text-[11px] font-bold text-gold-400">
                        Pasang
                    </button>
                    <button type="button" aria-label="Tutup pita pasang" onClick={() => { dismissForSession('pwaBannerDismissed'); setDismissedInstall(true); }} className="rounded p-1 hover:bg-black/5">
                        <X className="size-3.5" />
                    </button>
                </div>
            )}

            {showNotifDefault && (
                <div data-notif-default-banner className="flex items-center gap-2 border-b border-brand-200 bg-brand-50 px-3.5 py-2 text-xs text-brand-900 pt-safe md:hidden">
                    <Bell className="size-4 shrink-0 text-brand-700" />
                    <span className="min-w-0 flex-1 truncate font-medium">Notifikasi belum aktif.</span>
                    <button type="button" onClick={triggerNotif} className="shrink-0 rounded-lg bg-brand-900 px-2.5 py-1 text-[11px] font-bold text-white">
                        Aktifkan
                    </button>
                    <button type="button" aria-label="Tutup pengingat notifikasi" onClick={() => { dismissForSession('notifDefaultBannerDismissed'); setDismissedNotif(true); }} className="rounded p-1 hover:bg-black/5">
                        <X className="size-3.5" />
                    </button>
                </div>
            )}

            <InstallPromptSheet />
            <InstallGuideSheet outcome={installGuide} onClose={() => setInstallGuide(null)} />

            <BottomSheet
                open={unblockOpen}
                onOpenChange={setUnblockOpen}
                title={guide.title}
                description="Setelah izin diubah di pengaturan peramban, tekan tombol periksa ulang."
                footer={
                    <>
                        <Button variant="ghost" onClick={() => setUnblockOpen(false)}>Tutup</Button>
                        <Button onClick={() => { const next = getNotificationStatus(); setNotifStatus(next); if (next !== 'denied') setUnblockOpen(false); }}>
                            <RefreshCw className="size-4" /> Saya sudah mengizinkan
                        </Button>
                    </>
                }
            >
                <ol className="list-decimal space-y-2.5 pl-5 text-xs leading-relaxed text-ink">
                    {guide.steps.map((step, i) => <li key={i}>{step}</li>)}
                </ol>
            </BottomSheet>
        </>
    );
}
