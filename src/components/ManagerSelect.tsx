import { UserRound, X } from 'lucide-react'

export function ManagerSelect({ options, value, onChange }: {
    options: { name: string; group: string; parts: number }[]
    value?: string
    onChange: (v: string | undefined) => void
}) {
    return (
        <div className="relative w-full max-w-xs">
            <UserRound size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-soft" />
            <select value={value ?? ''} onChange={(e) => onChange(e.target.value || undefined)}
                className={`w-full appearance-none rounded-xl border bg-surface py-2.5 pl-9 pr-9 text-sm text-ink focus:border-accent focus:outline-none ${value ? 'border-accent/60' : 'border-line'}`}>
                <option value="">All sales managers</option>
                {options.map((m) => (
                    <option key={m.name} value={m.name}>
                        {m.name}{m.group ? ` · ${m.group}` : ''} ({m.parts})
                    </option>
                ))}
            </select>
            {value ? (
                <button onClick={() => onChange(undefined)} aria-label="Clear manager"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-soft hover:text-ink"><X size={15} /></button>
            ) : (
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-ink-soft">▾</span>
            )}
        </div>
    )
}
