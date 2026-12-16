import { Form, Head, Link } from '@inertiajs/react';
import { ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { CardBanner, VIVID } from '@/components/card-art';
import { GovBuilding } from '@/components/dashboard-insights';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { dateTime, ORDER_STATUS, rupiah } from '@/lib/format';
import { cn } from '@/lib/utils';
import { packages } from '@/routes';
import { show, store } from '@/routes/orders';

type Product = {
    id: number;
    name: string;
    description: string | null;
    price: number;
    attempts: number;
    valid_days: number;
};
type Order = {
    id: string;
    number: string;
    product_name: string;
    total: number;
    status: string;
    created_at: string;
};

export default function Packages({
    products,
    orders,
}: {
    products: Product[];
    orders: Order[];
}) {
    const [voucher, setVoucher] = useState('');

    return (
        <>
            <Head title="Beli paket" />
            <div className="mx-auto flex w-full max-w-5xl flex-col gap-8 p-4 sm:p-6">
                <div>
                    <h1 className="text-3xl leading-tight font-bold tracking-tight">
                        Beli paket
                    </h1>
                    <p className="mt-1 text-muted-foreground">
                        Setiap paket menambah kuota try-out SKD lengkap. Kuota
                        dari beberapa paket dijumlahkan.
                    </p>
                </div>

                <div className="max-w-xs">
                    <Label htmlFor="voucher">Kode voucher (opsional)</Label>
                    <Input
                        id="voucher"
                        value={voucher}
                        onChange={(e) => setVoucher(e.target.value)}
                        autoComplete="off"
                        className="mt-1.5 uppercase"
                    />
                </div>

                {products.length === 0 ? (
                    <p className="rounded-lg border border-dashed p-6 text-sm text-muted-foreground">
                        Belum ada paket yang dijual.
                    </p>
                ) : (
                    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {products.map((p) => (
                            <li key={p.id}>
                                <article className="flex h-full flex-col overflow-hidden rounded-lg card-line bg-card">
                                    <CardBanner
                                        vivid={VIVID[p.id % VIVID.length]}
                                        art={<GovBuilding />}
                                    >
                                        <p className="text-xs font-medium text-muted-foreground font-mono tabular-nums">
                                            {p.attempts} kali try-out
                                        </p>
                                        <h2 className="leading-snug font-semibold">
                                            {p.name}
                                        </h2>
                                    </CardBanner>
                                    <div className="flex flex-1 flex-col gap-3 p-4">
                                        <div>
                                            {p.description && (
                                                <p className="mt-0.5 text-sm text-muted-foreground">
                                                    {p.description}
                                                </p>
                                            )}
                                        </div>
                                        <p className="text-2xl font-semibold font-mono tabular-nums">
                                            {rupiah(p.price)}
                                        </p>
                                        <p className="text-sm text-muted-foreground">
                                            Berlaku {p.valid_days} hari sejak
                                            pembayaran dikonfirmasi.
                                        </p>
                                        <Form
                                            {...store.form()}
                                            className="mt-auto"
                                        >
                                            {({ processing, errors }) => (
                                                <>
                                                    <input
                                                        type="hidden"
                                                        name="product_id"
                                                        value={p.id}
                                                    />
                                                    <input
                                                        type="hidden"
                                                        name="voucher"
                                                        value={voucher}
                                                    />
                                                    <Button
                                                        className="w-full"
                                                        disabled={processing}
                                                    >
                                                        Pesan paket ini
                                                    </Button>
                                                    <InputError
                                                        className="mt-2"
                                                        message={
                                                            errors.voucher ??
                                                            errors.product
                                                        }
                                                    />
                                                </>
                                            )}
                                        </Form>
                                    </div>
                                </article>
                            </li>
                        ))}
                    </ul>
                )}

                <section aria-labelledby="my-orders">
                    <h2 id="my-orders" className="text-lg font-semibold">
                        Pesananmu
                    </h2>
                    {orders.length === 0 ? (
                        <p className="mt-2 text-sm text-muted-foreground">
                            Invoice pesananmu muncul di sini.
                        </p>
                    ) : (
                        <ul className="mt-3 divide-y overflow-hidden rounded-lg card-line bg-card">
                            {orders.map((o) => (
                                <li key={o.id}>
                                    <Link
                                        href={show(o.id)}
                                        className="flex items-center gap-4 px-4 py-3 outline-none hover:bg-muted/60 focus-visible:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset"
                                    >
                                        <span className="min-w-0 flex-1">
                                            <span className="block truncate font-medium">
                                                {o.product_name}
                                            </span>
                                            <span className="block text-sm text-muted-foreground">
                                                {o.number} ·{' '}
                                                {dateTime(o.created_at)}
                                            </span>
                                        </span>
                                        <span className="text-right text-sm">
                                            <span className="block font-semibold font-mono tabular-nums">
                                                {rupiah(o.total)}
                                            </span>
                                            <StatusText status={o.status} />
                                        </span>
                                        <ChevronRight
                                            aria-hidden
                                            className="size-4 text-muted-foreground"
                                        />
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>
            </div>
        </>
    );
}

export function StatusText({ status }: { status: string }) {
    return (
        <span
            className={cn(
                'text-xs font-medium',
                status === 'paid' && 'text-primary',
                status === 'pending' && 'text-highlight-ink',
                status === 'cancelled' && 'text-muted-foreground',
            )}
        >
            {ORDER_STATUS[status] ?? status}
        </span>
    );
}

Packages.layout = {
    breadcrumbs: [{ title: 'Beli paket', href: packages() }],
};
