import { CheckCircle2, X } from 'lucide-react'

export interface Toast { id: number; title: string; message: string }

/** Small confirmation boxes in the top-right corner. */
export function Toasts({ toasts, onDismiss }: { toasts: Toast[]; onDismiss: (id: number) => void }) {
    return (
        <div className="pointer-events-none fixed right-6 top-20 z-50 flex w-80 flex-col gap-2">
            {toasts.map((t) => (
                <div key={t.id} role="status"
                    className="pointer-events-auto flex items-start gap-3 rounded-xl border border-up/40 bg-surface px-4 py-3 shadow-xl animate-[toastIn_0.35s_ease-out]">
                    <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-up" />
                    <div className="min-w-0 flex-1">
                        <div className="text-sm font-semibold text-ink">{t.title}</div>
                        <div className="text-xs text-ink-soft">{t.message}</div>
                    </div>
                    <button onClick={() => onDismiss(t.id)} aria-label="Dismiss" className="text-ink-soft hover:text-ink"><X size={14} /></button>
                </div>
            ))}
        </div>
    )
}
