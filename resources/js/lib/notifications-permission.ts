/**
 * Pembantu status & permintaan izin notifikasi (docs/14 §3, sesi P1 tanpa pengiriman push):
 * membedakan default (belum dijawab), granted (diizinkan), dan denied (diblokir),
 * mendeteksi kotak izin senyap Chrome (< 300ms tetap default), dan memberi panduan buka blokir per peramban.
 */

export type NotifStatus = 'default' | 'granted' | 'denied' | 'unsupported';

export function getNotificationStatus(): NotifStatus {
    if (typeof window === 'undefined' || !('Notification' in window)) {
        return 'unsupported';
    }
    return Notification.permission as NotifStatus;
}

export async function requestNotificationPermission(): Promise<{ status: NotifStatus; suppressed: boolean }> {
    if (typeof window === 'undefined' || !('Notification' in window)) {
        return { status: 'unsupported', suppressed: false };
    }
    const before = performance.now();
    try {
        const result = (await Notification.requestPermission()) as NotifStatus;
        const elapsed = performance.now() - before;
        // Jika Chrome menahan kotak izin (setelah ±3x diabaikan), janji selesai < 300ms dengan status tetap default.
        return { status: result, suppressed: result === 'default' && elapsed < 300 };
    } catch {
        return { status: getNotificationStatus(), suppressed: false };
    }
}

export function browserUnblockGuide(): { title: string; steps: string[] } {
    if (typeof navigator === 'undefined') {
        return {
            title: 'Cara mengaktifkan notifikasi',
            steps: ['Buka pengaturan izin situs di bilah alamat peramban.', 'Ubah Notifikasi menjadi Izinkan, lalu muat ulang halaman.'],
        };
    }
    const ua = navigator.userAgent;
    if (/iPhone|iPad|iPod/i.test(ua)) {
        return {
            title: 'Aktifkan notifikasi di iPhone / iPad',
            steps: [
                'Pastikan aplikasi sudah dipasang ke Layar Utama (notifikasi iOS hanya aktif di aplikasi terpasang).',
                'Buka Pengaturan iPhone → Notifikasi → pilih Layanan SPBE.',
                'Nyalakan "Izinkan Notifikasi", lalu kembali ke aplikasi dan ketuk "Saya sudah mengizinkan".',
            ],
        };
    }
    if (/SamsungBrowser/i.test(ua)) {
        return {
            title: 'Aktifkan notifikasi di Samsung Internet',
            steps: [
                'Ketuk ikon gembok di samping alamat situs pada bilah alamat.',
                'Pilih Izin → Notifikasi → aktifkan Izinkan.',
                'Kembali ke halaman ini dan ketuk "Saya sudah mengizinkan".',
            ],
        };
    }
    if (/Android/i.test(ua)) {
        return {
            title: 'Aktifkan notifikasi di Chrome Android',
            steps: [
                'Ketuk ikon pengaturan situs (gembok / penggeser) di sebelah kiri alamat situs.',
                'Pilih Izin → Notifikasi → aktifkan.',
                'Kembali ke halaman ini dan ketuk "Saya sudah mengizinkan".',
            ],
        };
    }
    return {
        title: 'Aktifkan notifikasi di peramban komputer',
        steps: [
            'Klik ikon gembok atau pengaturan situs di sebelah kiri bilah alamat.',
            'Ubah izin Notifikasi dari "Blokir" menjadi "Izinkan".',
            'Klik "Saya sudah mengizinkan" atau muat ulang halaman.',
        ],
    };
}
