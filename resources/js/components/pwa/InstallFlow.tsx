import { ArrowDown, ArrowUp, Check, Copy, Download, ExternalLink, MoreVertical, Share, Smartphone, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Button } from '@/components/ui/button';
import {
    dismissForSession,
    install,
    isDismissedForSession,
    isIos,
    isIpad,
    isMobileViewport,
    isStandalone,
    onInstallChange,
    type InstallOutcome,
} from '@/lib/install';

/**
 * Komponen pemasangan PWA (docs/14 §2):
 * - lembar bawah "Pasang Layanan SPBE" setiap kunjungan di HP;
 * - pita pasang tetap di atas setiap halaman setelah login (HP non-standalone);
 * - panduan 4 perilaku tombol "Pasang aplikasi" (Chrome prompt, iOS, in-app browser, manual).
 */

export function InstallGuideSheet({ outcome, onClose }: { outcome: Exclude<InstallOutcome, 'prompted'> | null; onClose: () => void }) {
    const [copied, setCopied] = useState(false);
    const ipad = isIpad();

    const copyUrl = async () => {
        try {
            await navigator.clipboard.writeText(window.location.href);
            setCopied(true);
            setTimeout(() => setCopied(false), 2500);
        } catch {
            // Fallback bila clipboard API tidak tersedia.
        }
    };

    if (!outcome) return null;

    if (outcome === 'in_app') {
        return (
            <BottomSheet
                open
                onOpenChange={(o) => !o && onClose()}
                title="Buka di Chrome atau Safari"
                description="Anda sedang membuka portal dari peramban di dalam aplikasi (WhatsApp, Instagram, Telegram, atau sejenisnya), yang tidak mendukung pemasangan aplikasi."
                footer={<Button onClick={onClose}>Mengerti</Button>}
            >
                <div className="space-y-4 text-sm text-ink">
                    <ol className="list-decimal space-y-2 pl-5 text-xs leading-relaxed text-muted">
                        <li>Ketuk ikon menu <b>⋮</b> atau <b>⋯</b> di pojok kanan atas layar Anda.</li>
                        <li>Pilih <b>Buka di Chrome</b> (Android) atau <b>Buka di Safari</b> (iPhone).</li>
                        <li>Atau salin tautan di bawah lalu tempelkan di Chrome / Safari.</li>
                    </ol>
                    <div className="flex items-center gap-2 rounded-xl border border-line bg-canvas p-2.5">
                        <ExternalLink className="size-4 shrink-0 text-brand-700" />
                        <span className="min-w-0 flex-1 truncate text-xs text-muted">{typeof window !== 'undefined' ? window.location.href : ''}</span>
                        <Button size="sm" variant="secondary" onClick={copyUrl}>
                            {copied ? <><Check className="size-3.5" /> Tersalin</> : <><Copy className="size-3.5" /> Salin tautan</>}
                        </Button>
                    </div>
                </div>
            </BottomSheet>
        );
    }

    if (outcome === 'ios') {
        return (
            <BottomSheet
                open
                onOpenChange={(o) => !o && onClose()}
                title="Pasang di iPhone / iPad"
                description="Di iPhone, notifikasi hanya bisa diterima bila Layanan SPBE dipasang ke layar utama."
                footer={<Button onClick={onClose}>Selesai</Button>}
            >
                <div className="space-y-3 text-xs leading-relaxed text-ink">
                    <div className="flex items-start gap-3 rounded-xl border border-line bg-canvas p-3">
                        <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-brand-900 font-bold text-gold-400">1</span>
                        <p className="flex-1">
                            Ketuk ikon <b>Bagikan</b> (<Share className="inline size-3.5 text-brand-700" />) di bilah {ipad ? 'atas' : 'bawah'} Safari.
                        </p>
                    </div>
                    <div className="flex items-start gap-3 rounded-xl border border-line bg-canvas p-3">
                        <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-brand-900 font-bold text-gold-400">2</span>
                        <p className="flex-1">Geser daftar ke bawah lalu pilih <b>Tambahkan ke Layar Utama</b>.</p>
                    </div>
                    <div className="flex items-start gap-3 rounded-xl border border-line bg-canvas p-3">
                        <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-brand-900 font-bold text-gold-400">3</span>
                        <p className="flex-1">Ketuk <b>Tambah</b> di pojok kanan atas. Ikon Layanan SPBE akan muncul di layar utama Anda.</p>
                    </div>
                    <div className="flex items-center justify-center gap-2 pt-1 text-xs font-semibold text-brand-700">
                        {ipad ? <ArrowUp className="size-4 animate-bounce" /> : <ArrowDown className="size-4 animate-bounce" />}
                        <span>Ikon Bagikan berada di bilah {ipad ? 'atas' : 'bawah'} layar</span>
                    </div>
                </div>
            </BottomSheet>
        );
    }

    return (
        <BottomSheet
            open
            onOpenChange={(o) => !o && onClose()}
            title="Pasang aplikasi secara manual"
            description="Pasang Layanan SPBE agar terbuka cepat dari layar utama dan siap menerima pemberitahuan."
            footer={<Button onClick={onClose}>Mengerti</Button>}
        >
            <ol className="list-decimal space-y-2.5 pl-5 text-xs leading-relaxed text-muted">
                <li>Ketuk tombol menu peramban (<MoreVertical className="inline size-3.5 text-ink" /> di pojok kanan atas atau bawah).</li>
                <li>Pilih <b>Tambahkan ke layar utama</b> atau <b>Instal aplikasi</b>.</li>
                <li>Konfirmasi pemasangan. Ikon Layanan SPBE akan langsung muncul di layar utama.</li>
            </ol>
        </BottomSheet>
    );
}

/** Tombol satu klik "Pasang aplikasi" yang otomatis memilih 1 dari 4 perilaku install(). */
export function InstallButton({ label = 'Pasang aplikasi', className, variant = 'gold' }: { label?: string; className?: string; variant?: 'gold' | 'secondary' | 'ghost' }) {
    const [guide, setGuide] = useState<Exclude<InstallOutcome, 'prompted'> | null>(null);
    const [installed, setInstalled] = useState(() => isStandalone());

    useEffect(() => onInstallChange(() => setInstalled(isStandalone())), []);
    if (installed) return null;

    const trigger = async () => {
        const res = await install();
        if (res !== 'prompted') setGuide(res);
    };

    const styles = {
        gold: 'inline-flex items-center gap-1.5 rounded-xl bg-gold-400 px-3 py-2 text-xs font-bold text-brand-950 transition hover:bg-gold-300',
        secondary: 'inline-flex items-center gap-1.5 rounded-xl border border-line bg-white px-3 py-2 text-xs font-semibold text-ink hover:bg-slate-50',
        ghost: 'inline-flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm text-slate-700 hover:bg-slate-100',
    }[variant];

    return (
        <>
            <button type="button" onClick={trigger} className={className ?? styles}>
                <Download className="size-4 shrink-0" />
                <span>{label}</span>
            </button>
            <InstallGuideSheet outcome={guide} onClose={() => setGuide(null)} />
        </>
    );
}

/** Pita pasang tetap di atas setiap halaman setelah login, khusus HP non-standalone (docs/14 §2). */
export function InstallBanner() {
    const [dismissed, setDismissed] = useState(() => isDismissedForSession('pwaBannerDismissed'));
    const [installed, setInstalled] = useState(() => isStandalone());
    const [guide, setGuide] = useState<Exclude<InstallOutcome, 'prompted'> | null>(null);

    useEffect(() => onInstallChange(() => setInstalled(isStandalone())), []);
    if (installed || dismissed) return null;

    const ios = isIos();
    const trigger = async () => {
        const res = await install();
        if (res !== 'prompted') setGuide(res);
    };

    return (
        <>
            <div
                data-pwa-install-banner
                className="flex items-center gap-2.5 border-b border-gold-300/60 bg-gold-100 px-4 py-2.5 text-xs text-brand-950 md:hidden"
            >
                <Smartphone className="size-4 shrink-0 text-brand-900" />
                <p className="min-w-0 flex-1 leading-snug">
                    {ios
                        ? 'Di iPhone, notifikasi hanya bisa diterima bila Layanan SPBE dipasang ke layar utama.'
                        : 'Pasang aplikasi untuk memantau permohonan Anda. Tanpa dipasang, Anda tidak mendapat pemberitahuan saat tim meminta data atau hasil akhir terbit.'}
                </p>
                <button
                    type="button"
                    onClick={trigger}
                    className="shrink-0 rounded-lg bg-brand-900 px-2.5 py-1.5 text-[11px] font-bold text-gold-400"
                >
                    Pasang sekarang
                </button>
                <button
                    type="button"
                    aria-label="Sembunyikan pita pasang untuk sesi ini"
                    onClick={() => {
                        dismissForSession('pwaBannerDismissed');
                        setDismissed(true);
                    }}
                    className="rounded-lg p-1 text-brand-900/70 hover:bg-black/5"
                >
                    <X className="size-3.5" />
                </button>
            </div>
            <InstallGuideSheet outcome={guide} onClose={() => setGuide(null)} />
        </>
    );
}

/** Lembar bawah "Pasang Layanan SPBE" muncul setiap kunjungan di HP selama belum terpasang (docs/14 §2). */
export function InstallPromptSheet() {
    const [open, setOpen] = useState(false);
    const [guide, setGuide] = useState<Exclude<InstallOutcome, 'prompted'> | null>(null);

    useEffect(() => {
        if (!isStandalone() && isMobileViewport() && !isDismissedForSession('pwaPromptDismissed')) {
            setOpen(true);
        }
        return onInstallChange(() => {
            if (isStandalone()) setOpen(false);
        });
    }, []);

    const later = () => {
        dismissForSession('pwaPromptDismissed');
        setOpen(false);
    };

    const doInstall = async () => {
        setOpen(false);
        const res = await install();
        if (res !== 'prompted') setGuide(res);
    };

    return (
        <>
            <BottomSheet
                open={open}
                onOpenChange={(o) => !o && later()}
                title="Pasang Layanan SPBE"
                description="Buka lebih cepat dari layar utama HP dan terima pemberitahuan langsung saat ada permintaan data atau hasil akhir terbit."
                footer={
                    <>
                        <Button variant="ghost" onClick={later}>Nanti</Button>
                        <Button onClick={doInstall}><Download className="size-4" /> Pasang sekarang</Button>
                    </>
                }
            >
                <div className="rounded-xl border border-line bg-canvas p-3.5 text-xs leading-relaxed text-muted">
                    {isIos()
                        ? 'Di iPhone, pemasangan ke Layar Utama diperlukan agar notifikasi dapat diterima.'
                        : 'Ukuran sangat ringan, tidak perlu mengunduh dari toko aplikasi, dan memakai akun dinas Anda.'}
                </div>
            </BottomSheet>
            <InstallGuideSheet outcome={guide} onClose={() => setGuide(null)} />
        </>
    );
}
