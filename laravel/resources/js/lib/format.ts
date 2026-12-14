export const rupiah = (n: number) => `Rp${n.toLocaleString('id-ID')}`;

// Laravel timestamps without a time zone column are UTC but carry no offset; read them as UTC, not browser-local.
export const dateTime = (iso: string) =>
    new Date(
        /[zZ]|[+-]\d\d(:?\d\d)?$/.test(iso) ? iso : `${iso.replace(' ', 'T')}Z`,
    ).toLocaleString('id-ID', {
        dateStyle: 'medium',
        timeStyle: 'short',
    });

export const ORDER_STATUS: Record<string, string> = {
    pending: 'Menunggu pembayaran',
    paid: 'Lunas',
    cancelled: 'Dibatalkan',
};
