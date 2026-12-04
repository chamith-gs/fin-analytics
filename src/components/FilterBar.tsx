import { Filter, X } from 'lucide-react'
import { FILTER_LABEL, filterValueLabel, type FilterKey, type Filters } from '@/lib/filters'

export function FilterBar({ filters, search, onRemove, onClearSearch, onClearAll }: {
    filters: Filters
    search: string
    onRemove: (k: FilterKey) => void
    onClearSearch: () => void
    onClearAll: () => void
}) {
    const active = (Object.entries(filters) as [FilterKey, string][]).filter(([, v]) => v)
    if (!active.length && !search) {
        return (
            <div className="flex items-center gap-2 text-xs text-ink-soft">
                <Filter size={13} /> Click any chart slice, bar or KPI to drill down.
            </div>
        )
    }
    return (
        <div className="flex flex-wrap items-center gap-2">
            <Filter size={13} className="text-ink-soft" />
            {active.map(([k, v]) => (
                <span key={k} className="inline-flex items-center gap-1 rounded-full border border-accent/40 bg-accent/10 py-0.5 pl-2.5 pr-1 text-xs text-ink">
                    <span className="text-ink-soft">{FILTER_LABEL[k]}:</span> {filterValueLabel(k, v)}
                    <button onClick={() => onRemove(k)} className="rounded-full p-0.5 hover:bg-accent/20" aria-label={`Remove ${FILTER_LABEL[k]} filter`}>
                        <X size={12} />
                    </button>
                </span>
            ))}
            {search && (
                <span className="inline-flex items-center gap-1 rounded-full border border-accent/40 bg-accent/10 py-0.5 pl-2.5 pr-1 text-xs text-ink">
                    <span className="text-ink-soft">Search:</span> {search}
                    <button onClick={onClearSearch} className="rounded-full p-0.5 hover:bg-accent/20" aria-label="Clear search"><X size={12} /></button>
                </span>
            )}
            <button onClick={onClearAll} className="text-xs font-medium text-accent hover:underline">Clear all</button>
        </div>
    )
}
