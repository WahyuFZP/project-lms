import { Form, Head, Link } from '@inertiajs/react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { index, store, update } from '@/routes/admin/modules';

type Module = {
    id: number;
    topic_id: number;
    title: string;
    summary: string;
    body: string;
    video_id: string | null;
    sort: number;
};
type Topic = { id: number; type: string; name: string };

const field =
    'mt-1.5 w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50';

export default function ModuleForm({
    module: m,
    topics,
}: {
    module: Module | null;
    topics: Topic[];
}) {
    return (
        <>
            <Head title={m ? 'Ubah modul' : 'Tambah modul'} />
            <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-4 sm:p-6">
                <h1 className="text-3xl leading-tight font-bold tracking-tight">
                    {m ? 'Ubah modul' : 'Tambah modul'}
                </h1>
                <Form
                    {...(m ? update.form(m.id) : store.form())}
                    className="flex flex-col gap-4"
                >
                    {({ processing, errors }) => (
                        <>
                            <div>
                                <Label htmlFor="topic_id">Topik</Label>
                                <select
                                    id="topic_id"
                                    name="topic_id"
                                    defaultValue={m?.topic_id ?? ''}
                                    required
                                    className={`${field} h-9 py-0`}
                                >
                                    <option value="" disabled>
                                        Pilih topik
                                    </option>
                                    {topics.map((t) => (
                                        <option key={t.id} value={t.id}>
                                            {t.type} · {t.name}
                                        </option>
                                    ))}
                                </select>
                                <InputError message={errors.topic_id} />
                            </div>
                            <div>
                                <Label htmlFor="title">Judul</Label>
                                <Input
                                    id="title"
                                    name="title"
                                    defaultValue={m?.title}
                                    required
                                    maxLength={255}
                                    className="mt-1.5"
                                />
                                <InputError message={errors.title} />
                            </div>
                            <div>
                                <Label htmlFor="summary">Ringkasan</Label>
                                <Input
                                    id="summary"
                                    name="summary"
                                    defaultValue={m?.summary}
                                    required
                                    maxLength={255}
                                    className="mt-1.5"
                                />
                                <InputError message={errors.summary} />
                            </div>
                            <div>
                                <Label htmlFor="body">Isi</Label>
                                <p className="text-xs text-muted-foreground">
                                    Pisahkan paragraf dengan baris kosong. Awali
                                    baris dengan &quot;## &quot; untuk subjudul.
                                </p>
                                <textarea
                                    id="body"
                                    name="body"
                                    defaultValue={m?.body}
                                    required
                                    rows={16}
                                    className={field}
                                />
                                <InputError message={errors.body} />
                            </div>
                            <div className="grid gap-4 sm:grid-cols-[1fr_8rem]">
                                <div>
                                    <Label htmlFor="video">
                                        Video YouTube (opsional)
                                    </Label>
                                    <Input
                                        id="video"
                                        name="video"
                                        defaultValue={
                                            m?.video_id
                                                ? `https://youtu.be/${m.video_id}`
                                                : ''
                                        }
                                        placeholder="https://youtu.be/…"
                                        className="mt-1.5"
                                    />
                                    <InputError message={errors.video} />
                                </div>
                                <div>
                                    <Label htmlFor="sort">Urutan</Label>
                                    <Input
                                        id="sort"
                                        name="sort"
                                        type="number"
                                        min={0}
                                        defaultValue={m?.sort ?? 0}
                                        className="mt-1.5"
                                    />
                                    <InputError message={errors.sort} />
                                </div>
                            </div>
                            <div className="flex gap-2">
                                <Button disabled={processing}>Simpan</Button>
                                <Button variant="outline" asChild>
                                    <Link href={index()}>Batal</Link>
                                </Button>
                            </div>
                        </>
                    )}
                </Form>
            </div>
        </>
    );
}

ModuleForm.layout = {
    breadcrumbs: [{ title: 'Materi', href: index() }],
};
