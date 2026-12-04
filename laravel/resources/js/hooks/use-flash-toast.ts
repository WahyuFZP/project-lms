import { router } from '@inertiajs/react';
import { useEffect } from 'react';
import { toast } from 'sonner';
import type { FlashToast } from '@/types/ui';

const HTTP_MESSAGE: Record<number, string> = {
    403: 'Kamu tidak punya akses untuk aksi ini.',
    404: 'Halaman atau data yang dituju tidak ditemukan.',
    419: 'Sesi kedaluwarsa. Muat ulang halaman lalu coba lagi.',
    429: 'Terlalu banyak permintaan. Tunggu sebentar lalu coba lagi.',
};

/**
 * One place that gives every module feedback on its actions: a "processing" toast for
 * slow form submits, the server's flash message on success, and a plain-language
 * error when validation, the server, or the network fails.
 */
export function useFlashToast(): void {
    useEffect(() => {
        let slow: ReturnType<typeof setTimeout> | undefined;
        const busy = 'visit-busy';

        const off = [
            router.on('flash', (event) => {
                const data = event.detail.flash?.toast as FlashToast | undefined;

                if (data) {
                    toast[data.type](data.message);
                }
            }),
            router.on('start', (event) => {
                if (event.detail.visit.method === 'get') {
                    return;
                }

                // Only show it when the server is slow, so quick saves don't flicker.
                slow = setTimeout(
                    () => toast.loading('Sedang diproses…', { id: busy }),
                    400,
                );
            }),
            router.on('finish', () => {
                clearTimeout(slow);
                toast.dismiss(busy);
            }),
            router.on('error', () => {
                toast.error('Ada isian yang perlu diperbaiki. Lihat pesan berwarna merah.');
            }),
            router.on('httpException', (event) => {
                const status = event.detail.response.status;

                toast.error(
                    HTTP_MESSAGE[status] ??
                        'Terjadi gangguan di server. Coba lagi beberapa saat lagi.',
                );

                // In production, show a toast instead of Inertia's full-screen error modal.
                if (!import.meta.env.DEV) {
                    event.preventDefault();
                }
            }),
            router.on('networkError', () => {
                toast.error('Tidak terhubung ke server. Periksa koneksimu.');
            }),
        ];

        return () => off.forEach((stop) => stop());
    }, []);
}
