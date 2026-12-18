import { ArrowRight, Clock, LogIn, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Logo, PageTitle, useBrand } from '@/components/Brand';
import { Icon } from '@/components/icons';
import { JourneyIllustration } from '@/components/public/JourneyIllustration';
import { LoginDialog, type DemoItem } from '@/components/public/LoginDialog';
import { InstallButton } from '@/components/pwa/InstallFlow';
import { PwaStatusBars } from '@/components/pwa/PwaStatusBars';
import { Slot } from '@/components/Slot';
import { Tapis } from '@/components/Tapis';
import { Flash } from '@/layouts/Flash';

/**
 * Halaman depan publik ("/") untuk tamu (docs/16 §3–4):
 * bilah atas publik, hero dengan ilustrasi perjalanan permohonan, pita emas, katalog layanan per kategori,
 * cara kerja 4 langkah bertapis, footer, dan dialog masuk.
 */

interface PublicService {
    id: number;
    code: string;
    name: string;
    icon: string;
    category?: string | null;
    description?: string | null;
    estimate_label?: string | null;
}

interface Props {
    services: PublicService[];
    demoAccounts: DemoItem[];
    openLogin?: boolean;
    intended?: string | null;
}

const howItWorks = [
    { n: '01', title: 'Pilih layanan & isi formulir', desc: 'OPD memilih layanan dari katalog dan melengkapi formulir beserta dokumen pendukung sekali saja.' },
    { n: '02', title: 'Verifikasi kelengkapan', desc: 'Tim pintu depan memeriksa berkas. Jika ada yang kurang, OPD langsung menerima catatan perbaikan.' },
    { n: '03', title: 'Tim teknis bekerja', desc: 'Setiap tim bekerja sesuai alur — berurutan atau paralel — dan posisi langkah selalu terlihat.' },
    { n: '04', title: 'Terima hasil akhir', desc: 'Dokumen resmi dan lampiran teknis diterbitkan di halaman permohonan dan siap diunduh.' },
];

export default function PublicHome({ services, demoAccounts, openLogin = false, intended = null }: Props) {
    const brand = useBrand();
    const [query, setQuery] = useState('');
    const [loginOpen, setLoginOpen] = useState(openLogin);
    const [targetService, setTargetService] = useState<{ name: string; code: string } | null>(null);

    const openGeneralLogin = () => {
        setTargetService(null);
        setLoginOpen(true);
    };

    const openApplyLogin = (s: PublicService) => {
        setTargetService({ name: s.name, code: s.code });
        setLoginOpen(true);
    };

    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!q) return services;
        return services.filter((s) =>
            [s.name, s.description ?? '', s.category ?? '', s.code].some((v) => v.toLowerCase().includes(q)),
        );
    }, [services, query]);

    const grouped = useMemo(() => {
        const map = new Map<string, PublicService[]>();
        filtered.forEach((s) => {
            const cat = s.category?.trim() || 'Lainnya';
            map.set(cat, [...(map.get(cat) ?? []), s]);
        });
        return Array.from(map.entries());
    }, [filtered]);

    const handleSearchSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        document.getElementById('layanan')?.scrollIntoView({ behavior: 'smooth' });
    };

    const activeIntended = targetService ? `/layanan/${targetService.code}/ajukan` : intended;

    return (
        <>
            <PageTitle title={brand.name} />
            <Flash />
            <div className="min-h-screen bg-canvas text-ink">
                <PwaStatusBars authenticated={false} />
                {/* Bilah atas publik */}
                <header className="sticky top-0 z-30 overflow-hidden bg-brand-900 text-white pt-safe">
                    <Tapis className="pointer-events-none absolute inset-0 text-gold-400" opacity={0.13} />
                    <div className="relative mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:px-6">
                        <a href="#top" className="min-w-0 shrink">
                            <Logo light />
                        </a>
                        <nav className="ml-6 hidden items-center gap-6 text-sm font-medium text-brand-100 md:flex">
                            <a href="#layanan" className="hover:text-gold-400">Layanan</a>
                            <a href="#cara-kerja" className="hover:text-gold-400">Cara kerja</a>
                            <a href="#kontak" className="hover:text-gold-400">Kontak</a>
                        </nav>
                        <div className="ml-auto flex items-center gap-2">
                            <div className="md:hidden">
                                <InstallButton label="Pasang" variant="gold" />
                            </div>
                            <button
                                type="button"
                                onClick={openGeneralLogin}
                                className="inline-flex items-center gap-1.5 rounded-xl bg-white/12 px-3.5 py-2 text-xs font-bold text-white ring-1 ring-white/20 transition hover:bg-white/20 md:bg-gold-400 md:px-4 md:text-sm md:text-brand-950 md:ring-0 md:hover:bg-gold-300"
                            >
                                <LogIn className="size-4" /> Masuk
                            </button>
                        </div>
                    </div>
                </header>

                {/* Hero */}
                <section id="top" className="relative overflow-hidden bg-brand-900 text-white">
                    <Tapis className="pointer-events-none absolute inset-0 text-gold-400" opacity={0.13} />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-brand-900/20 via-brand-900/50 to-brand-900" />
                    <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:py-20">
                        <div>
                            <span className="inline-flex items-center rounded-full bg-white/10 px-3.5 py-1 text-xs font-semibold text-gold-300 ring-1 ring-white/15">
                                Portal layanan teknis Pemerintah Provinsi Lampung
                            </span>
                            <h1 className="mt-5 text-4xl font-extrabold leading-[1.06] tracking-[-0.02em] text-white sm:text-5xl lg:text-[60px]">
                                Ajukan sekali.
                                <span className="block text-gold-400">Pantau sampai tuntas.</span>
                            </h1>
                            <p className="mt-5 max-w-xl text-base leading-relaxed text-brand-100/90 sm:text-lg">
                                Satu pintu pengajuan layanan teknis SPBE untuk seluruh Perangkat Daerah — dari verifikasi berkas, pengerjaan tim teknis, hingga hasil akhir yang terukur.
                            </p>
                            <form onSubmit={handleSearchSubmit} className="mt-7 flex flex-col gap-2.5 sm:flex-row sm:max-w-lg">
                                <label className="relative flex-1">
                                    <span className="sr-only">Cari layanan SPBE</span>
                                    <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                                    <input
                                        type="search"
                                        value={query}
                                        onChange={(e) => setQuery(e.target.value)}
                                        placeholder="Cari layanan: aplikasi, subdomain, data..."
                                        className="h-12 w-full rounded-xl bg-white pl-10 pr-4 text-sm text-ink placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-gold-400"
                                    />
                                </label>
                                <button
                                    type="submit"
                                    className="h-12 shrink-0 rounded-xl bg-gold-400 px-5 text-sm font-bold text-brand-950 transition hover:bg-gold-300"
                                >
                                    Cari layanan
                                </button>
                            </form>
                        </div>

                        <div className="hidden sm:block">
                            <JourneyIllustration />
                        </div>
                        {/* Perjalanan permohonan vertikal ringkas untuk layar HP (docs/14 §1) */}
                        <ol className="space-y-2.5 sm:hidden" aria-label="Perjalanan permohonan">
                            {['1. Pengajuan oleh OPD', '2. Verifikasi berkas pintu depan', '3. Tim teknis bekerja sesuai alur', '4. Hasil akhir diterima OPD'].map((step, idx) => (
                                <li key={step} className="flex items-center gap-3 rounded-xl bg-white/10 px-3.5 py-2.5 text-xs font-semibold text-white ring-1 ring-white/15">
                                    <span className={`size-2.5 shrink-0 rounded-full ${idx === 3 ? 'bg-gold-400' : 'bg-gold-300/70'}`} />
                                    <span>{step}</span>
                                </li>
                            ))}
                        </ol>
                    </div>
                </section>

                {/* Pita emas */}
                <div className="bg-gold-400 text-brand-950">
                    <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-4 gap-y-1.5 px-4 py-3 text-center text-xs font-bold sm:px-6 sm:text-sm">
                        <span>Untuk seluruh perangkat daerah</span>
                        <span aria-hidden="true">·</span>
                        <span>Satu akun dinas</span>
                        <span aria-hidden="true">·</span>
                        <span>Status setiap langkah terlihat</span>
                        <span aria-hidden="true">·</span>
                        <span>Tanpa surat bolak-balik</span>
                    </div>
                </div>

                {/* Daftar layanan per kategori */}
                <section id="layanan" className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:py-16">
                    <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                        <div>
                            <h2 className="text-2xl font-extrabold tracking-[-0.02em] text-ink sm:text-[32px]">Katalog layanan aktif</h2>
                            <p className="mt-1 text-sm text-muted">Pilih layanan yang dibutuhkan Perangkat Daerah Anda. Masuk dengan akun dinas untuk langsung mengajukan.</p>
                        </div>
                        {query && (
                            <button type="button" onClick={() => setQuery('')} className="self-start text-sm font-semibold text-brand-600 hover:underline sm:self-auto">
                                Tampilkan semua ({services.length})
                            </button>
                        )}
                    </div>

                    {/* Ubin kategori 2x2 ringkas di HP untuk lompat cepat ke kategori (docs/14 §1) */}
                    {grouped.length > 1 && !query && (
                        <div className="mb-6 grid grid-cols-2 gap-2.5 sm:hidden">
                            {grouped.map(([cat, items]) => (
                                <a
                                    key={cat}
                                    href={`#kat-${cat.toLowerCase().replace(/\s+/g, '-')}`}
                                    className="flex items-center gap-2.5 rounded-2xl border border-line bg-white p-3"
                                >
                                    <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand-900 text-gold-400">
                                        <Icon name={items[0].icon} className="size-4" />
                                    </span>
                                    <span className="min-w-0">
                                        <span className="block truncate text-xs font-bold text-ink">{cat}</span>
                                        <span className="block text-[11px] text-muted">{items.length} layanan</span>
                                    </span>
                                </a>
                            ))}
                        </div>
                    )}

                    {grouped.length === 0 ? (
                        <div className="rounded-2xl border border-line bg-white p-10 text-center">
                            <p className="text-sm font-semibold text-ink">Tidak ada layanan yang cocok dengan "{query}".</p>
                            <p className="mt-1 text-xs text-muted">Coba kata kunci lain atau lihat seluruh daftar layanan.</p>
                        </div>
                    ) : (
                        <div className="space-y-10">
                            {grouped.map(([category, items]) => (
                                <div key={category} id={`kat-${category.toLowerCase().replace(/\s+/g, '-')}`}>
                                    <div className="mb-4 flex items-center gap-3.5">
                                        <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-brand-900 text-gold-400">
                                            <Icon name={items[0].icon} className="size-6" />
                                        </span>
                                        <div>
                                            <h3 className="text-lg font-bold text-ink">{category}</h3>
                                            <p className="text-xs text-muted">{items.length} layanan tersedia</p>
                                        </div>
                                    </div>
                                    <div className="grid gap-4 md:grid-cols-2">
                                        {items.map((s) => (
                                            <article key={s.id} className="flex flex-col justify-between rounded-2xl border border-line bg-white p-5 transition hover:border-brand-300">
                                                <div>
                                                    <div className="flex items-start justify-between gap-3">
                                                        <h4 className="text-base font-bold text-ink">{s.name}</h4>
                                                        {s.estimate_label && (
                                                            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-gold-100 px-2.5 py-0.5 text-[11px] font-semibold text-[#7A4A06]">
                                                                <Clock className="size-3" /> {s.estimate_label}
                                                            </span>
                                                        )}
                                                    </div>
                                                    {s.description && <p className="mt-2 text-sm leading-relaxed text-muted">{s.description}</p>}
                                                </div>
                                                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3.5">
                                                    <span className="text-xs font-medium text-slate-400">{s.code}</span>
                                                    <button
                                                        type="button"
                                                        onClick={() => openApplyLogin(s)}
                                                        className="inline-flex items-center gap-1.5 text-sm font-bold text-brand-700 hover:text-brand-900"
                                                    >
                                                        Ajukan <ArrowRight className="size-4" />
                                                    </button>
                                                </div>
                                            </article>
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

                {/* Cara kerja 4 langkah bertapis */}
                <section id="cara-kerja" className="relative overflow-hidden bg-brand-900 text-white">
                    <Tapis className="pointer-events-none absolute inset-0 text-gold-400" opacity={0.13} />
                    <div className="relative mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:py-16">
                        <h2 className="text-2xl font-extrabold tracking-[-0.02em] sm:text-[32px]">Cara kerja portal</h2>
                        <p className="mt-1 text-sm text-brand-200">Empat tahap jelas yang dapat dipantau bersama oleh OPD dan tim teknis.</p>
                        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                            {howItWorks.map((step) => (
                                <div key={step.n} className="rounded-2xl bg-white/8 p-5 ring-1 ring-white/12">
                                    <span className="inline-flex size-9 items-center justify-center rounded-xl bg-gold-400 text-xs font-extrabold text-brand-950">{step.n}</span>
                                    <h3 className="mt-4 text-base font-bold text-white">{step.title}</h3>
                                    <p className="mt-1.5 text-sm leading-relaxed text-brand-200">{step.desc}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* Footer */}
                <footer id="kontak" className="border-t border-line bg-white">
                    <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                        <div>
                            <p className="text-sm font-bold text-ink">{brand.name}</p>
                            <p className="mt-0.5 text-xs text-muted">{brand.institution} · {brand.subtitle}</p>
                        </div>
                        <div className="text-xs text-muted sm:text-right">
                            <p>Bantuan akun dan layanan teknis: hubungi Admin Portal SPBE di {brand.institution}.</p>
                            <button type="button" onClick={openGeneralLogin} className="mt-1 font-semibold text-brand-700 hover:underline">
                                Masuk dengan akun dinas
                            </button>
                        </div>
                    </div>
                </footer>
            </div>

            <LoginDialog
                open={loginOpen}
                onOpenChange={setLoginOpen}
                serviceName={targetService?.name}
                intended={activeIntended}
                demoAccounts={demoAccounts}
            />
            <Slot name="floating.assistant" />
        </>
    );
}
