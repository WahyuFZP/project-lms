import { Form, Head, Link } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { dateTime, rupiah } from '@/lib/format';
import { StatusText } from '@/pages/orders/packages';
import { dashboard, packages } from '@/routes';
import { cancel } from '@/routes/orders';

type Order = {
    id: string;
    number: string;
    product_name: string;
    attempts: number;
    valid_days: number;
    price: number;
    discount: number;
    total: number;
    status: string;
    voucher_code: string | null;
    created_at: string;
    paid_at: string | null;
};

export default function OrderShow({
    order,
    customer,
    whatsapp,
}: {
    order: Order;
    customer: { name: string; email: string };
    whatsapp: string | null;
}) {
    const message = encodeURIComponent(
        `Halo, saya ingin membayar invoice ${order.number} (${rupiah(order.total)}).`,
    );

    return (
        <>
            <Head title={`Invoice ${order.number}`} />
            <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 p-4 sm:p-6">
                <article className="rounded-lg card-line bg-card p-5 sm:p-6">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                            <p className="text-sm text-muted-foreground">
                                Invoice
                            </p>
                            <h1 className="text-xl font-semibold">
                                {order.number}
                            </h1>
                            <p className="mt-1 text-sm text-muted-foreground">
                                Dibuat {dateTime(order.created_at)}
                                {order.paid_at &&
                                    ` · Lunas ${dateTime(order.paid_at)}`}
                            </p>
                        </div>
                        <StatusText status={order.status} />
                    </div>

                    <p className="mt-5 text-sm">
                        <span className="text-muted-foreground">Untuk: </span>
                        {customer.name} ({customer.email})
                    </p>

                    <dl className="mt-5 divide-y border-y text-sm">
                        <Row label={order.product_name}>
                            {rupiah(order.price)}
                        </Row>
                        <div className="py-2 text-muted-foreground">
                            <dt className="sr-only">Isi paket</dt>
                            <dd>
                                {order.attempts} try-out, berlaku{' '}
                                {order.valid_days} hari setelah lunas
                            </dd>
                        </div>
                        {order.discount > 0 && (
                            <Row label={`Voucher ${order.voucher_code ?? ''}`}>
                                −{rupiah(order.discount)}
                            </Row>
                        )}
                        <Row label="Total" strong>
                            {rupiah(order.total)}
                        </Row>
                    </dl>

                    {order.status === 'pending' && (
                        <div className="mt-5 rounded-md bg-muted px-4 py-3 text-sm leading-relaxed">
                            <p className="font-medium">Cara membayar</p>
                            <p className="mt-1">
                                Pembayaran online belum tersedia. Hubungi admin
                                dengan menyebut nomor invoice ini. Kuota masuk
                                ke akunmu setelah admin mengonfirmasi
                                pembayaran, dan invoice lunas dikirim ke
                                emailmu.
                            </p>
                        </div>
                    )}
                    {order.status === 'paid' && (
                        <p className="mt-5 text-sm">
                            Kuota {order.attempts} try-out sudah ditambahkan.{' '}
                            <Link
                                href={dashboard()}
                                className="font-medium text-primary underline-offset-4 hover:underline"
                            >
                                Mulai try-out
                            </Link>
                        </p>
                    )}
                </article>

                <div className="flex flex-wrap gap-2 print:hidden">
                    {order.status === 'pending' && whatsapp && (
                        <Button asChild>
                            <a
                                href={`https://wa.me/${whatsapp}?text=${message}`}
                                target="_blank"
                                rel="noopener"
                            >
                                Hubungi admin via WhatsApp
                            </a>
                        </Button>
                    )}
                    <Button variant="outline" onClick={() => window.print()}>
                        Cetak invoice
                    </Button>
                    {order.status === 'pending' && (
                        <Form {...cancel.form(order.id)}>
                            {({ processing }) => (
                                <Button
                                    variant="ghost"
                                    disabled={processing}
                                    onClick={(e) => {
                                        if (!confirm('Batalkan pesanan ini?')) {
                                            e.preventDefault();
                                        }
                                    }}
                                >
                                    Batalkan pesanan
                                </Button>
                            )}
                        </Form>
                    )}
                </div>
            </div>
        </>
    );
}

function Row({
    label,
    strong,
    children,
}: {
    label: string;
    strong?: boolean;
    children: React.ReactNode;
}) {
    return (
        <div
            className={`flex justify-between gap-4 py-2 ${strong ? 'text-base font-semibold' : ''}`}
        >
            <dt>{label}</dt>
            <dd className="font-mono tabular-nums">{children}</dd>
        </div>
    );
}

OrderShow.layout = {
    breadcrumbs: [{ title: 'Beli paket', href: packages() }],
};
