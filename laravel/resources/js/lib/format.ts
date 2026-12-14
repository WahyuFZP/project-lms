export const rupiah = (n: number) => `Rp${n.toLocaleString('id-ID')}`;

export const dateTime = (iso: string) =>
    new Date(iso).toLocaleString('id-ID', {
        dateStyle: 'medium',
        timeStyle: 'short',
    });

export const ORDER_STATUS: Record<string, string> = {
    pending: 'Menunggu pembayaran',
    paid: 'Lunas',
    cancelled: 'Dibatalkan',
};
