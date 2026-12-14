import { Form, Head } from '@inertiajs/react';
import QuestionController from '@/actions/App/Http/Controllers/Admin/QuestionController';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';

export default function QuestionImport({ headers }: { headers: string[] }) {
    return (
        <>
            <Head title="Impor soal" />
            <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-4">
                <div>
                    <h1 className="text-xl font-semibold">
                        Impor soal dari Excel
                    </h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Semua soal masuk sebagai draf. Kalau ada satu baris
                        salah, tidak ada yang diimpor; perbaiki lalu unggah
                        lagi.
                    </p>
                </div>

                <section className="text-sm">
                    <h2 className="font-medium">Format file</h2>
                    <p className="mt-1">
                        File .xlsx, sheet pertama, baris pertama berisi judul
                        kolom berikut (urutan bebas):
                    </p>
                    <p className="mt-2 font-mono text-xs break-words">
                        {headers.join(', ')}
                    </p>
                    <ul className="mt-2 list-disc space-y-1 pl-5">
                        <li>
                            tipe: TWK, TIU, TKP, atau SKB; topik harus sudah
                            ada.
                        </li>
                        <li>
                            TWK/TIU/SKB: isi kunci (A–E), kolom bobot
                            dikosongkan.
                        </li>
                        <li>
                            TKP: isi bobot_a sampai bobot_e (1–5, masing-masing
                            sekali), kunci dikosongkan.
                        </li>
                        <li>Maksimal 2.000 soal per file.</li>
                    </ul>
                </section>

                <Form
                    {...QuestionController.upload.form()}
                    className="grid gap-3"
                >
                    {({ processing, errors }) => {
                        const rows = Object.entries(errors)
                            .filter(([k]) => k.startsWith('rows.'))
                            .map(([, v]) => v);

                        return (
                            <>
                                <Label htmlFor="file">File Excel</Label>
                                <input
                                    id="file"
                                    name="file"
                                    type="file"
                                    accept=".xlsx"
                                    required
                                    className="text-sm file:mr-3 file:rounded-md file:border file:bg-background file:px-3 file:py-1.5"
                                />
                                <InputError message={errors.file} />
                                {rows.length > 0 && (
                                    <div role="alert" className="text-sm">
                                        <p className="font-medium text-destructive">
                                            Tidak ada soal yang diimpor.
                                            Perbaiki baris berikut:
                                        </p>
                                        <ul className="mt-1 list-disc space-y-1 pl-5">
                                            {rows.map((r) => (
                                                <li key={r}>{r}</li>
                                            ))}
                                        </ul>
                                        {rows.length === 50 && (
                                            <p className="mt-1 text-muted-foreground">
                                                Hanya 50 kesalahan pertama yang
                                                ditampilkan.
                                            </p>
                                        )}
                                    </div>
                                )}
                                <div>
                                    <Button disabled={processing}>
                                        {processing ? 'Mengimpor…' : 'Impor'}
                                    </Button>
                                </div>
                            </>
                        );
                    }}
                </Form>
            </div>
        </>
    );
}

QuestionImport.layout = {
    breadcrumbs: [
        { title: 'Bank soal', href: QuestionController.index() },
        { title: 'Impor', href: QuestionController.importForm() },
    ],
};
