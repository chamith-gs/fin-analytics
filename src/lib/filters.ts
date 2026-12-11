import type { InventoryItem } from '@/types/inventory'
import { EXPIRY_BUCKETS, LIFE_BUCKETS, REORDER_STATUSES, TWIN_CELLS } from './metrics'

export type FilterKey = 'manager' | 'twin' | 'risk' | 'abc' | 'reorder' | 'part' | 'site' | 'expiry' | 'life' | 'status' | 'month'
export type Filters = Partial<Record<FilterKey, string>>

export const FILTER_LABEL: Record<FilterKey, string> = {
    manager: 'Manager', twin: 'Twin Lens', risk: 'Expiry risk', abc: 'Unit cost', reorder: 'Reorder', part: 'Part', site: 'Site', expiry: 'Expiry', life: 'Shelf life', status: 'Status', month: 'Expires in',
}

export function filterValueLabel(key: FilterKey, value: string) {
    if (key === 'twin') { const c = TWIN_CELLS.find((t) => t.key === value); return c ? `${c.key} · ${c.name}` : value }
    if (key === 'risk') return 'At-risk batches'
    if (key === 'abc') return `Category ${value}`
    if (key === 'reorder' && value === 'under') return 'Under reorder level'
    if (key === 'reorder') return REORDER_STATUSES.find((s) => s.key === value)?.label ?? value
    if (key === 'expiry' && value === 'le90') return 'Within 90 days'
    if (key === 'expiry') return EXPIRY_BUCKETS.find((b) => b.key === value)?.label ?? value
    if (key === 'life') return LIFE_BUCKETS.find((b) => b.key === value)?.label ?? value
    if (key === 'month') {
        const [y, m] = value.split('-').map(Number)
        return new Intl.DateTimeFormat('en-GB', { month: 'short', year: 'numeric' }).format(new Date(y, m - 1, 1))
    }
    return value
}

type PartLookup = (partNo: string) => string | undefined
type ItemLookup = (i: InventoryItem) => string | null | undefined
type Ctx = { abcOf?: PartLookup; reorderOf?: PartLookup; twinOf?: ItemLookup; riskOf?: ItemLookup }
export type FilterCtx = Ctx
const match: Record<FilterKey, (i: InventoryItem, v: string, ctx: Ctx) => boolean> = {
    manager: (i, v) => i.salesManager === v,
    twin: (i, v, ctx) => (ctx.twinOf ? ctx.twinOf(i) === v : true),
    risk: (i, _v, ctx) => (ctx.riskOf ? !!ctx.riskOf(i) : true),
    abc: (i, v, ctx) => (ctx.abcOf ? ctx.abcOf(i.partNo) === v : true),
    reorder: (i, v, ctx) => {
        if (!ctx.reorderOf) return true
        const st = ctx.reorderOf(i.partNo)
        return v === 'under' ? st === 'below-safety' || st === 'reorder' : st === v
    },
    part: (i, v) => i.partNo === v,
    site: (i, v) => i.site === v,
    expiry: (i, v) => (v === 'le90' ? i.expiryBucket === '0-30' || i.expiryBucket === '31-90' : i.expiryBucket === v),
    life: (i, v) => i.lifeBucket === v,
    status: (i, v) => i.stockStatus === v,
    month: (i, v) => i.expiryMonth === v && !i.isExpired,
}

/** Apply every active filter, optionally skipping some (so a chart still shows all of its own slices). */
export function applyFilters(items: InventoryItem[], f: Filters, skip?: FilterKey | FilterKey[],
    abcOf?: PartLookup, reorderOf?: PartLookup, extra?: Pick<Ctx, 'twinOf' | 'riskOf'>) {
    const skips = Array.isArray(skip) ? skip : skip ? [skip] : []
    const active = (Object.entries(f) as [FilterKey, string][]).filter(([k, v]) => v && !skips.includes(k))
    if (!active.length) return items
    const ctx: Ctx = { abcOf, reorderOf, ...extra }
    return items.filter((i) => active.every(([k, v]) => match[k](i, v, ctx)))
}
