import { Form, Head, Link } from '@inertiajs/react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { dateTime, ORDER_STATUS, rupiah } from '@/lib/format';
import { cn } from '@/lib/utils';
import { cancel, confirm, index } from '@/routes/admin/orders';
import { store as storeVoucher, toggle } from '@/routes/admin/vouchers';

type Status = 'pending' | 'paid' | 'cancelled';
type Order = {
    id: string;
    number: string;
    product_name: string;
    total: number;
    created_at: string;
    paid_at: string | null;
    name: string;
    email: string;
};
type Voucher = {
    id: number;
    code: string;
    percent_off: number;
    max_uses: number | null;
    used: number;
    expires_at: string | null;
    active: boolean;
};

export default function AdminOrders({
    status,
    summary,
    counts,
    orders,
    vouchers,
}: {
    status: Status;
    summary: {
        month_revenue: number;
        month_paid: number;
        all_revenue: number;
        pending_total: number;
    };
    counts: Partial<Record<Status, number>>;
    orders: Order[];
    vouchers: Voucher[];
}) {
    return (
        <>
            <Head title="Pesanan" />
            <div className="flex flex-col gap-10 p-4 sm:p-6">
                <section
                    aria-labelledby="orders"
                    className="flex flex-col gap-4"
                >
                    <div>
                        <h1
                            id="orders"
                            className="text-3xl leading-tight font-bold tracking-tight"
                        >
                            Pesanan
                        </h1>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Konfirmasi hanya setelah uang benar-benar masuk.
                            Konfirmasi langsung menambah kuota peserta dan
                            mengirim invoice lunas ke emailnya.
                        </p>
                    </div>

                    <dl className="grid gap-3 sm:grid-cols-3">
                        {[
                            [
                                'Pendapatan bulan ini',
                                rupiah(summary.month_revenue),
                                `${summary.month_paid} pesanan lunas`,
                            ],
                            [
                                'Menunggu konfirmasi',
                                rupiah(summary.pending_total),
                                `${counts.pending ?? 0} pesanan`,
                            ],
                            [
                                'Total pendapatan',
                                rupiah(summary.all_revenue),
                                `${counts.paid ?? 0} pesanan lunas`,
                            ],
                        ].map(([label, value, note]) => (
                            <div
                                key={label}
                                className="rounded-lg card-line bg-card p-4"
                            >
                                <dt className="text-sm text-muted-foreground">
                                    {label}
                                </dt>
                                <dd className="mt-1 text-xl font-semibold font-mono tabular-nums">
                                    {value}
                                </dd>
                                <dd className="text-xs text-muted-foreground">
                                    {note}
                                </dd>
                            </div>
                        ))}
                    </dl>

                    <nav
                        aria-label="Status pesanan"
                        className="flex flex-wrap gap-1"
                    >
                        {(['pending', 'paid', 'cancelled'] as Status[]).map(
                            (s) => (
                                <Link
                                    key={s}
                                    href={index({ query: { status: s } })}
                                    aria-current={
                                        s === status ? 'page' : undefined
                                    }
                                    className="h-9 rounded-md px-3 text-sm leading-9 whitespace-nowrap text-muted-foreground outline-none hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-[current=page]:bg-secondary aria-[current=page]:font-medium aria-[current=page]:text-foreground"
                                >
                                    {ORDER_STATUS[s]} ({counts[s] ?? 0})
                                </Link>
                            ),
                        )}
                    </nav>

                    {orders.length === 0 ? (
                        <p className="rounded-lg border border-dashed p-6 text-sm text-muted-foreground">
                            Tidak ada pesanan dengan status ini.
                        </p>
                    ) : (
                        <div className="overflow-x-auto rounded-lg card-line bg-card">
                            <table className="w-full min-w-[640px] text-sm">
                                <thead className="border-b text-left text-muted-foreground">
                                    <tr>
                                        <th className="px-4 py-2 font-medium">
                                            Invoice
                                        </th>
                                        <th className="px-4 py-2 font-medium">
                                            Peserta
                                        </th>
                                        <th className="px-4 py-2 font-medium">
                                            Paket
                                        </th>
                                        <th className="px-4 py-2 text-right font-medium">
                                            Total
                                        </th>
                                        {status === 'pending' && (
                                            <th className="px-4 py-2 font-medium">
                                                <span className="sr-only">
                                                    Aksi
                                                </span>
                                            </th>
                                        )}
                                    </tr>
                                </thead>
                                <tbody className="divide-y">
                                    {orders.map((o) => (
                                        <tr key={o.id}>
                                            <td className="px-4 py-3">
                                                <span className="block font-medium">
                                                    {o.number}
                                                </span>
                                                <span className="text-muted-foreground">
                                                    {dateTime(
                                                        o.paid_at ??
                                                            o.created_at,
                                                    )}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3">
                                                <span className="block">
                                                    {o.name}
                                                </span>
                                                <span className="text-muted-foreground">
                                                    {o.email}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3">
                                                {o.product_name}
                                            </td>
                                            <td className="px-4 py-3 text-right font-semibold font-mono tabular-nums">
                                                {rupiah(o.total)}
                                            </td>
                                            {status === 'pending' && (
                                                <td className="px-4 py-3">
                                                    <div className="flex justify-end gap-2">
                                                        <Form
                                                            {...confirm.form(
                                                                o.id,
                                                            )}
                                                        >
                                                            {({
                                                                processing,
                                                            }) => (
                                                                <Button
                                                                    size="sm"
                                                                    disabled={
                                                                        processing
                                                                    }
                                                                    onClick={(
                                                                        e,
                                                                    ) => {
                                                                        if (
                                                                            !window.confirm(
                                                                                `Uang ${rupiah(o.total)} untuk ${o.number} sudah masuk?`,
                                                                            )
                                                                        ) {
                                                                            e.preventDefault();
                                                                        }
                                                                    }}
                                                                >
                                                                    Konfirmasi
                                                                    lunas
                                                                </Button>
                                                            )}
                                                        </Form>
                                                        <Form
                                                            {...cancel.form(
                                                                o.id,
                                                            )}
                                                        >
                                                            {({
                                                                processing,
                                                            }) => (
                                                                <Button
                                                                    size="sm"
                                                                    variant="outline"
                                                                    disabled={
                                                                        processing
                                                                    }
                                                                >
                                                                    Batalkan
                                                                </Button>
                                                            )}
                                                        </Form>
                                                    </div>
                                                </td>
                                            )}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>

                <section
                    aria-labelledby="vouchers"
                    className="flex flex-col gap-4"
                >
                    <h2 id="vouchers" className="text-lg font-semibold">
                        Voucher
                    </h2>
                    <Form
                        {...storeVoucher.form()}
                        resetOnSuccess
                        className="grid gap-3 rounded-lg card-line bg-card p-4 sm:grid-cols-[1fr_8rem_8rem_12rem_auto] sm:items-end"
                    >
                        {({ processing, errors }) => (
                            <>
                                <div>
                                    <Label htmlFor="code">Kode</Label>
                                    <Input
                                        id="code"
                                        name="code"
                                        required
                                        className="mt-1.5 uppercase"
                                    />
                                    <InputError message={errors.code} />
                                </div>
                                <div>
                                    <Label htmlFor="percent_off">
                                        Diskon (%)
                                    </Label>
                                    <Input
                                        id="percent_off"
                                        name="percent_off"
                                        type="number"
                                        min={1}
                                        max={100}
                                        required
                                        className="mt-1.5"
                                    />
                                    <InputError message={errors.percent_off} />
                                </div>
                                <div>
                                    <Label htmlFor="max_uses">
                                        Maks. pakai
                                    </Label>
                                    <Input
                                        id="max_uses"
                                        name="max_uses"
                                        type="number"
                                        min={1}
                                        placeholder="Tanpa batas"
                                        className="mt-1.5"
                                    />
                                    <InputError message={errors.max_uses} />
                                </div>
                                <div>
                                    <Label htmlFor="expires_at">
                                        Berlaku sampai
                                    </Label>
                                    <Input
                                        id="expires_at"
                                        name="expires_at"
                                        type="datetime-local"
                                        className="mt-1.5"
                                    />
                                    <InputError message={errors.expires_at} />
                                </div>
                                <Button disabled={processing}>
                                    Buat voucher
                                </Button>
                            </>
                        )}
                    </Form>

                    {vouchers.length === 0 ? (
                        <p className="text-sm text-muted-foreground">
                            Belum ada voucher.
                        </p>
                    ) : (
                        <ul className="divide-y rounded-lg card-line bg-card">
                            {vouchers.map((v) => (
                                <li
                                    key={v.id}
                                    className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 text-sm"
                                >
                                    <span
                                        className={cn(
                                            'font-mono font-medium',
                                            !v.active &&
                                                'text-muted-foreground line-through',
                                        )}
                                    >
                                        {v.code}
                                    </span>
                                    <span>{v.percent_off}%</span>
                                    <span className="text-muted-foreground">
                                        Dipakai {v.used}
                                        {v.max_uses !== null &&
                                            ` dari ${v.max_uses}`}
                                        {v.expires_at &&
                                            ` · sampai ${dateTime(v.expires_at)}`}
                                    </span>
                                    <Form
                                        {...toggle.form(v.id)}
                                        className="ml-auto"
                                    >
                                        {({ processing }) => (
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                disabled={processing}
                                            >
                                                {v.active
                                                    ? 'Nonaktifkan'
                                                    : 'Aktifkan'}
                                            </Button>
                                        )}
                                    </Form>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>
            </div>
        </>
    );
}

AdminOrders.layout = {
    breadcrumbs: [{ title: 'Pesanan', href: index() }],
};
