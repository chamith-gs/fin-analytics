import { useMemo, useRef, useState } from 'react'
import { Search, X } from 'lucide-react'
import { fmtNumber } from '@/lib/format'

export interface PartOption { partNo: string; description: string; available: number; batches: number }

/** Autocomplete on Part No / description. Selecting a part filters the dashboard. */
export function PartSearch({ parts, selected, onSelect }:
    { parts: PartOption[]; selected?: string; onSelect: (partNo: string | undefined) => void }) {
    const [q, setQ] = useState('')
    const [open, setOpen] = useState(false)
    const [hi, setHi] = useState(0)
    const inputRef = useRef<HTMLInputElement>(null)
    const current = parts.find((p) => p.partNo === selected)

    const matches = useMemo(() => {
        const s = q.trim().toLowerCase()
        if (!s) return parts.slice().sort((a, b) => a.partNo.localeCompare(b.partNo)).slice(0, 8)
        const starts: PartOption[] = [], contains: PartOption[] = []
        for (const p of parts) {
            const no = p.partNo.toLowerCase(), d = p.description.toLowerCase()
            if (no.startsWith(s)) starts.push(p)
            else if (no.includes(s) || d.includes(s)) contains.push(p)
        }
        return [...starts, ...contains].slice(0, 8)
    }, [q, parts])

    const pick = (p: PartOption) => {
        onSelect(p.partNo)
        setQ('')
        setOpen(false)
        inputRef.current?.blur()
    }

    return (
        <div className="relative w-full max-w-md">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-soft" />
            <input
                ref={inputRef}
                value={open ? q : current ? `${current.partNo} — ${current.description}` : q}
                onChange={(e) => { setQ(e.target.value); setOpen(true); setHi(0) }}
                onFocus={() => { setOpen(true); setQ('') }}
                onBlur={() => setTimeout(() => setOpen(false), 120)}
                onKeyDown={(e) => {
                    if (e.key === 'ArrowDown') { e.preventDefault(); setHi((h) => Math.min(h + 1, matches.length - 1)) }
                    if (e.key === 'ArrowUp') { e.preventDefault(); setHi((h) => Math.max(h - 1, 0)) }
                    if (e.key === 'Enter' && matches[hi]) pick(matches[hi])
                    if (e.key === 'Escape') { setOpen(false); inputRef.current?.blur() }
                }}
                placeholder="Search part no or name…"
                className={`w-full rounded-xl border bg-surface py-2.5 pl-9 pr-9 text-sm text-ink placeholder:text-ink-soft focus:border-accent focus:outline-none ${current ? 'border-accent/60' : 'border-line'}`}
            />
            {(current || q) && (
                <button onClick={() => { onSelect(undefined); setQ('') }} aria-label="Clear part"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-soft hover:text-ink">
                    <X size={15} />
                </button>
            )}
            {open && (
                <ul className="absolute z-20 mt-1 max-h-80 w-full overflow-auto rounded-xl border border-line bg-surface py-1 shadow-xl">
                    {matches.map((p, i) => (
                        <li key={p.partNo}>
                            <button onMouseDown={(e) => { e.preventDefault(); pick(p) }} onMouseEnter={() => setHi(i)}
                                className={`flex w-full items-center gap-3 px-3 py-2 text-left ${i === hi ? 'bg-surface-muted' : ''}`}>
                                <span className="w-24 shrink-0 font-mono text-xs font-semibold text-accent">{p.partNo}</span>
                                <span className="min-w-0 flex-1 truncate text-sm text-ink">{p.description}</span>
                                <span className="tabular shrink-0 text-xs text-ink-soft">{fmtNumber(p.available)} · {p.batches} batch{p.batches === 1 ? '' : 'es'}</span>
                            </button>
                        </li>
                    ))}
                    {!matches.length && <li className="px-3 py-3 text-xs text-ink-soft">No parts match “{q}”.</li>}
                </ul>
            )}
        </div>
    )
}
