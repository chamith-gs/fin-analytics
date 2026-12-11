import { BellRing } from 'lucide-react'
import type { ReactNode } from 'react'

export interface NotifyDetail { label: string; value: ReactNode; strong?: boolean }

/** "Do you want to notify this manager?" — shared by Rescue and Reorder lists. */
export function NotifyDialog({ manager, group, alert, details, accent = '#8E1B1B', onCancel, onConfirm }: {
    manager: string
    group?: string
    alert: string                 // e.g. "Rescue alert", "Reorder alert"
    details: NotifyDetail[]
    accent?: string
    onCancel: () => void
    onConfirm: () => void
}) {
    return (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/45 p-6" onClick={onCancel}>
            <div role="dialog" aria-modal="true" aria-labelledby="notify-title" onClick={(e) => e.stopPropagation()}
                className="w-full max-w-md rounded-2xl border border-line bg-surface p-6 shadow-2xl animate-[modalIn_0.2s_ease-out]">
                <div className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full" style={{ background: `${accent}1A`, color: accent }}>
                        <BellRing size={18} />
                    </span>
                    <div>
                        <h3 id="notify-title" className="text-base font-semibold text-ink">
                            {manager ? 'Do you want to notify this manager?' : 'No sales manager on this item'}
                        </h3>
                        <p className="mt-1 text-sm text-ink-soft">
                            {manager
                                ? <>Send a {alert.toLowerCase()} to <b className="text-ink">{manager}</b>{group ? ` (${group})` : ''}.</>
                                : 'Add the Sales manager in the Excel file to notify someone.'}
                        </p>
                    </div>
                </div>
                <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 rounded-xl bg-surface-muted px-4 py-3 text-xs">
                    {details.map((d) => (
                        <div key={d.label} className="contents">
                            <dt className="text-ink-soft">{d.label}</dt>
                            <dd className={`tabular truncate text-right ${d.strong ? 'font-semibold text-down' : 'text-ink'}`}>{d.value}</dd>
                        </div>
                    ))}
                </dl>
                <div className="mt-5 flex justify-end gap-2">
                    <button onClick={onCancel} className="rounded-lg border border-line px-4 py-2 text-sm font-medium text-ink-soft hover:text-ink">Cancel</button>
                    <button onClick={onConfirm} disabled={!manager} autoFocus
                        className="rounded-lg px-4 py-2 text-sm font-semibold text-white transition hover:brightness-110 disabled:opacity-40"
                        style={{ background: accent }}>
                        Yes, notify
                    </button>
                </div>
            </div>
        </div>
    )
}
