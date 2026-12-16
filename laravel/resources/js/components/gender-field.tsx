import InputError from '@/components/input-error';

// Keep the characters in step with User::DEFAULT_AVATARS.
const GENDERS = [
    { value: 'f', label: 'Perempuan', src: '/avatars/f7.png' },
    { value: 'm', label: 'Laki-laki', src: '/avatars/m4.png' },
];

/** Asked, never guessed from the name: it decides the account's default 3D character. */
export default function GenderField({
    current,
    required,
    tabIndex,
    error,
}: {
    current?: string | null;
    required?: boolean;
    tabIndex?: number;
    error?: string;
}) {
    return (
        <fieldset aria-describedby="gender-hint">
            <legend className="font-display text-sm leading-none font-medium">
                Jenis kelamin
            </legend>
            <div className="mt-2 grid grid-cols-2 gap-3">
                {GENDERS.map((g) => (
                    <label
                        key={g.value}
                        className="flex cursor-pointer flex-wrap items-center gap-x-3 gap-y-2 rounded-md border border-input bg-background p-3 text-sm font-medium transition-colors hover:border-primary has-checked:border-primary has-checked:bg-secondary has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50"
                    >
                        <img
                            src={g.src}
                            alt=""
                            width={48}
                            height={48}
                            className="size-12 rounded-full border-2 border-card-line bg-secondary"
                        />
                        <span className="flex items-center gap-2">
                            <input
                                type="radio"
                                name="gender"
                                value={g.value}
                                defaultChecked={current === g.value}
                                required={required}
                                tabIndex={tabIndex}
                                className="size-4 accent-primary"
                            />
                            {g.label}
                        </span>
                    </label>
                ))}
            </div>
            <p id="gender-hint" className="mt-2 text-sm text-muted-foreground">
                Menentukan karakter avatarmu. Avatar: Ramy Wafaa,{' '}
                <a
                    href="https://creativecommons.org/licenses/by/2.5/"
                    className="underline underline-offset-2 hover:text-foreground"
                    rel="license noopener"
                    target="_blank"
                >
                    CC BY 2.5
                </a>
                .
            </p>
            <InputError className="mt-2" message={error} />
        </fieldset>
    );
}
