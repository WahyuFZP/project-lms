import { useFlashToast } from '@/hooks/use-flash-toast';
import { useAppearance } from '@/hooks/use-appearance';
import { Toaster as Sonner, type ToasterProps } from 'sonner';

function Toaster({ ...props }: ToasterProps) {
    const { appearance } = useAppearance();

    useFlashToast();

    return (
        <Sonner
            theme={appearance}
            className="toaster group"
            position="bottom-right"
            richColors
            closeButton
            style={
                {
                    '--normal-bg': 'var(--popover)',
                    '--normal-text': 'var(--popover-foreground)',
                    '--normal-border': 'var(--border)',
                    // Status colours come from the app's tokens, so they mean the same as everywhere else.
                    '--success-bg':
                        'color-mix(in oklab, var(--success) 10%, var(--popover))',
                    '--success-text': 'var(--success)',
                    '--success-border': 'var(--success)',
                    '--error-bg':
                        'color-mix(in oklab, var(--destructive) 8%, var(--popover))',
                    '--error-text': 'var(--destructive)',
                    '--error-border': 'var(--destructive)',
                    '--warning-bg':
                        'color-mix(in oklab, var(--warning) 18%, var(--popover))',
                    '--warning-text': 'var(--popover-foreground)',
                    '--warning-border': 'var(--warning)',
                    '--info-bg': 'var(--secondary)',
                    '--info-text': 'var(--secondary-foreground)',
                    '--info-border': 'var(--primary)',
                } as React.CSSProperties
            }
            {...props}
        />
    );
}

export { Toaster };
