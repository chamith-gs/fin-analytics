import type { InventoryItem } from '@/types/inventory'
import { EXPIRY_BUCKETS, LIFE_BUCKETS } from './metrics'

export type FilterKey = 'manager' | 'abc' | 'part' | 'site' | 'expiry' | 'life' | 'status' | 'month'
export type Filters = Partial<Record<FilterKey, string>>

export const FILTER_LABEL: Record<FilterKey, string> = {
    manager: 'Manager', abc: 'Unit cost', part: 'Part', site: 'Site', expiry: 'Expiry', life: 'Shelf life', status: 'Status', month: 'Expires in',
}

export function filterValueLabel(key: FilterKey, value: string) {
    if (key === 'abc') return `Category ${value}`
    if (key === 'expiry' && value === 'le90') return 'Within 90 days'
    if (key === 'expiry') return EXPIRY_BUCKETS.find((b) => b.key === value)?.label ?? value
    if (key === 'life') return LIFE_BUCKETS.find((b) => b.key === value)?.label ?? value
    if (key === 'month') {
        const [y, m] = value.split('-').map(Number)
        return new Intl.DateTimeFormat('en-GB', { month: 'short', year: 'numeric' }).format(new Date(y, m - 1, 1))
    }
    return value
}

type Ctx = { abcOf?: (partNo: string) => string | undefined }
const match: Record<FilterKey, (i: InventoryItem, v: string, ctx: Ctx) => boolean> = {
    manager: (i, v) => i.salesManager === v,
    abc: (i, v, ctx) => (ctx.abcOf ? ctx.abcOf(i.partNo) === v : true),
    part: (i, v) => i.partNo === v,
    site: (i, v) => i.site === v,
    expiry: (i, v) => (v === 'le90' ? i.expiryBucket === '0-30' || i.expiryBucket === '31-90' : i.expiryBucket === v),
    life: (i, v) => i.lifeBucket === v,
    status: (i, v) => i.stockStatus === v,
    month: (i, v) => i.expiryMonth === v && !i.isExpired,
}

/** Apply every active filter, optionally skipping some (so a chart still shows all of its own slices). */
export function applyFilters(items: InventoryItem[], f: Filters, skip?: FilterKey | FilterKey[],
    abcOf?: (partNo: string) => string | undefined) {
    const skips = Array.isArray(skip) ? skip : skip ? [skip] : []
    const active = (Object.entries(f) as [FilterKey, string][]).filter(([k, v]) => v && !skips.includes(k))
    if (!active.length) return items
    const ctx = { abcOf }
    return items.filter((i) => active.every(([k, v]) => match[k](i, v, ctx)))
}
