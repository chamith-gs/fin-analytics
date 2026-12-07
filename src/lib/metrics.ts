import { differenceInCalendarDays, format } from 'date-fns'
import type { ExpiryBucket, InventoryItem, LifeBucket, StockStatus } from '@/types/inventory'

const TODAY = new Date()

export function expiryBucketFor(date: Date | null): { bucket: ExpiryBucket; days: number | null } {
    if (!date) return { bucket: 'none', days: null }
    const days = differenceInCalendarDays(date, TODAY)
    if (days < 0) return { bucket: 'expired', days }
    if (days <= 30) return { bucket: '0-30', days }
    if (days <= 90) return { bucket: '31-90', days }
    if (days <= 180) return { bucket: '91-180', days }
    if (days <= 365) return { bucket: '181-365', days }
    return { bucket: '>365', days }
}

function lifeBucketFor(pct: number | null, expired: boolean): LifeBucket {
    if (expired) return 'expired'
    if (pct === null) return 'unknown'
    if (pct < 0.25) return '<25'
    if (pct < 0.5) return '25-50'
    if (pct < 0.75) return '50-75'
    return '>75'
}

type Derived = 'isNoCost' | 'isRestricted' | 'daysToExpiry' | 'expiryBucket' | 'daysSinceActivity' |
    'isDead' | 'isExpired' | 'shelfLifePct' | 'lifeBucket' | 'stockStatus' | 'expiryMonth'

export function decorateItem(raw: Omit<InventoryItem, Derived>): InventoryItem {
    const { bucket, days } = expiryBucketFor(raw.expirationDate)
    const daysSinceActivity = raw.lastActivityDate ? differenceInCalendarDays(TODAY, raw.lastActivityDate) : null
    const isRestricted = raw.availabilityControlId?.toUpperCase() === 'RESTRICTED'
    const isDead = daysSinceActivity !== null && daysSinceActivity > 180
    const isExpired = bucket === 'expired'

    let shelfLifePct: number | null = null
    if (raw.expirationDate && raw.receiptDate && days !== null) {
        const total = differenceInCalendarDays(raw.expirationDate, raw.receiptDate)
        if (total > 0) shelfLifePct = Math.min(1, Math.max(0, days / total))
    }
    const stockStatus: StockStatus =
        isRestricted ? 'Restricted' : raw.frozen ? 'Frozen' : isDead ? 'Slow moving' : 'Active'

    return {
        ...raw,
        isNoCost: raw.unitCost === 0 || raw.partNo.endsWith('-F'),
        isRestricted,
        daysToExpiry: days,
        expiryBucket: bucket,
        daysSinceActivity,
        isDead,
        isExpired,
        shelfLifePct,
        lifeBucket: lifeBucketFor(shelfLifePct, isExpired),
        stockStatus,
        expiryMonth: raw.expirationDate ? format(raw.expirationDate, 'yyyy-MM') : null,
    }
}

export interface Kpis {
    totalValue: number
    totalAvailable: number
    parts: number
    lines: number
    batches: number
    expiring90Count: number
    expiring90Value: number
    expiredValue: number
    expiredCount: number
}

export function computeKpis(items: InventoryItem[]): Kpis {
    const k: Kpis = { totalValue: 0, totalAvailable: 0, parts: 0, lines: items.length, batches: 0,
        expiring90Count: 0, expiring90Value: 0, expiredValue: 0, expiredCount: 0 }
    const batches = new Set<string>()
    const parts = new Set<string>()
    for (const it of items) {
        k.totalValue += it.totalInventoryValue
        k.totalAvailable += it.availableQty
        parts.add(it.partNo)
        if (it.lotBatchNo) batches.add(`${it.partNo}|${it.lotBatchNo}`)
        if (it.expiryBucket === '0-30' || it.expiryBucket === '31-90') {
            k.expiring90Count += 1
            k.expiring90Value += it.totalInventoryValue
        }
        if (it.isExpired) { k.expiredCount += 1; k.expiredValue += it.totalInventoryValue }
    }
    k.batches = batches.size
    k.parts = parts.size
    return k
}

export interface Slice { key: string; label: string; value: number; count: number }

function group<K extends string>(items: InventoryItem[], keyOf: (i: InventoryItem) => K,
    order: { key: K; label: string }[]): Slice[] {
    const acc = new Map(order.map((o) => [o.key as string, { key: o.key as string, label: o.label, value: 0, count: 0 }]))
    for (const it of items) {
        const row = acc.get(keyOf(it))
        if (!row) continue
        row.value += it.totalInventoryValue
        row.count += 1
    }
    return Array.from(acc.values())
}

export const EXPIRY_BUCKETS: { key: ExpiryBucket; label: string }[] = [
    { key: 'expired', label: 'Expired' },
    { key: '0-30', label: '0–30 days' },
    { key: '31-90', label: '31–90 days' },
    { key: '91-180', label: '91–180 days' },
    { key: '181-365', label: '6–12 months' },
    { key: '>365', label: 'Over 1 year' },
    { key: 'none', label: 'No expiry' },
]
export const LIFE_BUCKETS: { key: LifeBucket; label: string }[] = [
    { key: 'expired', label: 'Expired (0%)' },
    { key: '<25', label: 'Under 25% left' },
    { key: '25-50', label: '25–50% left' },
    { key: '50-75', label: '50–75% left' },
    { key: '>75', label: 'Over 75% left' },
    { key: 'unknown', label: 'No dates' },
]
export const STATUSES: { key: StockStatus; label: string }[] = [
    { key: 'Active', label: 'Active' },
    { key: 'Slow moving', label: 'Slow moving (>180 d idle)' },
    { key: 'Restricted', label: 'Restricted' },
    { key: 'Frozen', label: 'Frozen' },
]

export const byExpiry = (items: InventoryItem[]) => group(items, (i) => i.expiryBucket, EXPIRY_BUCKETS)
export const byLife = (items: InventoryItem[]) => group(items, (i) => i.lifeBucket, LIFE_BUCKETS)
export const byStatus = (items: InventoryItem[]) => group(items, (i) => i.stockStatus, STATUSES)

export function bySite(items: InventoryItem[]): Slice[] {
    const map = new Map<string, Slice>()
    for (const it of items) {
        const s = map.get(it.site) ?? { key: it.site, label: it.site, value: 0, count: 0 }
        s.value += it.totalInventoryValue
        s.count += 1
        map.set(it.site, s)
    }
    return Array.from(map.values()).sort((a, b) => b.value - a.value)
}

export function availableBySite(items: InventoryItem[]) {
    const map = new Map<string, { site: string; available: number; batches: Set<string> }>()
    for (const it of items) {
        const row = map.get(it.site) ?? { site: it.site, available: 0, batches: new Set<string>() }
        row.available += it.availableQty
        row.batches.add(`${it.partNo}|${it.lotBatchNo}`)
        map.set(it.site, row)
    }
    return Array.from(map.values())
        .map((r) => ({ site: r.site, available: r.available, batches: r.batches.size }))
        .sort((a, b) => b.available - a.available)
}

/** Part list for the search box. */
export function partIndex(items: InventoryItem[]) {
    const map = new Map<string, { partNo: string; description: string; available: number; batches: Set<string> }>()
    for (const it of items) {
        const p = map.get(it.partNo) ?? { partNo: it.partNo, description: it.partDescription, available: 0, batches: new Set<string>() }
        p.available += it.availableQty
        p.batches.add(it.lotBatchNo)
        map.set(it.partNo, p)
    }
    return Array.from(map.values()).map((p) => ({ ...p, batches: p.batches.size }))
}

/** Value expiring in each of the next 12 months (plus already expired). */
export function expiryTimeline(items: InventoryItem[]) {
    const months: { key: string; label: string; value: number; count: number; firstDays: number }[] = []
    const start = new Date(TODAY.getFullYear(), TODAY.getMonth(), 1)
    for (let i = 0; i < 12; i++) {
        const d = new Date(start.getFullYear(), start.getMonth() + i, 1)
        months.push({ key: format(d, 'yyyy-MM'), label: format(d, 'MMM yy'), value: 0, count: 0,
            firstDays: differenceInCalendarDays(d, TODAY) })
    }
    const idx = new Map(months.map((m, i) => [m.key, i]))
    for (const it of items) {
        if (!it.expiryMonth || it.isExpired) continue
        const i = idx.get(it.expiryMonth)
        if (i === undefined) continue
        months[i].value += it.totalInventoryValue
        months[i].count += 1
    }
    return months
}

export interface Batch {
    key: string
    partNo: string
    partDescription: string
    lotBatchNo: string
    sites: string[]
    locations: number
    availableQty: number
    unitCost: number
    value: number
    expirationDate: Date | null
    receiptDate: Date | null
    daysToExpiry: number | null
    shelfLifePct: number | null
    expiryBucket: ExpiryBucket
}

/** Lines grouped to Part + Lot (one batch may sit in several locations). */
export function batches(items: InventoryItem[]): Batch[] {
    const map = new Map<string, Batch>()
    for (const it of items) {
        const key = `${it.partNo}|${it.lotBatchNo || '—'}`
        let b = map.get(key)
        if (!b) {
            b = { key, partNo: it.partNo, partDescription: it.partDescription, lotBatchNo: it.lotBatchNo,
                sites: [], locations: 0, availableQty: 0, unitCost: it.unitCost, value: 0,
                expirationDate: it.expirationDate, receiptDate: it.receiptDate, daysToExpiry: it.daysToExpiry,
                shelfLifePct: it.shelfLifePct, expiryBucket: it.expiryBucket }
            map.set(key, b)
        }
        if (!b.sites.includes(it.site)) b.sites.push(it.site)
        b.locations += 1
        b.availableQty += it.availableQty
        b.value += it.totalInventoryValue
        // earliest expiry wins
        if (it.daysToExpiry !== null && (b.daysToExpiry === null || it.daysToExpiry < b.daysToExpiry)) {
            b.daysToExpiry = it.daysToExpiry
            b.expirationDate = it.expirationDate
            b.expiryBucket = it.expiryBucket
            b.shelfLifePct = it.shelfLifePct
        }
    }
    return Array.from(map.values())
}

export interface PartCost {
    partNo: string
    description: string
    unitCost: number
    available: number
    value: number
}
export interface CostCategory {
    key: 'A' | 'B' | 'C'
    label: string
    share: string
    parts: PartCost[]
    minCost: number
    maxCost: number
    value: number
}

/**
 * ABC split by unit cost (per part, highest first):
 * A = top 20 % of parts, B = next 30 %, C = remaining 50 %.
 */
export function unitCostABC(items: InventoryItem[]): CostCategory[] {
    const map = new Map<string, PartCost>()
    for (const it of items) {
        const p = map.get(it.partNo) ?? { partNo: it.partNo, description: it.partDescription, unitCost: 0, available: 0, value: 0 }
        p.unitCost = Math.max(p.unitCost, it.unitCost)
        p.available += it.availableQty
        p.value += it.totalInventoryValue
        map.set(it.partNo, p)
    }
    const all = [...map.values()].filter((p) => p.unitCost > 0).sort((a, b) => b.unitCost - a.unitCost)
    const n = all.length
    const aEnd = Math.ceil(n * 0.2)
    const bEnd = Math.min(n, aEnd + Math.ceil(n * 0.3))
    const make = (key: CostCategory['key'], label: string, share: string, parts: PartCost[]): CostCategory => ({
        key, label, share, parts,
        maxCost: parts[0]?.unitCost ?? 0,
        minCost: parts[parts.length - 1]?.unitCost ?? 0,
        value: parts.reduce((s, p) => s + p.value, 0),
    })
    return [
        make('A', 'Category A', 'Top 20% of parts by unit cost', all.slice(0, aEnd)),
        make('B', 'Category B', 'Next 30% of parts by unit cost', all.slice(aEnd, bEnd)),
        make('C', 'Category C', 'Remaining 50% of parts by unit cost', all.slice(bEnd)),
    ]
}

export function managers(items: InventoryItem[]) {
    const map = new Map<string, { name: string; group: string; parts: Set<string> }>()
    for (const it of items) {
        if (!it.salesManager) continue
        const m = map.get(it.salesManager) ?? { name: it.salesManager, group: it.salesGroup, parts: new Set<string>() }
        m.parts.add(it.partNo)
        map.set(it.salesManager, m)
    }
    return [...map.values()].map((m) => ({ name: m.name, group: m.group, parts: m.parts.size }))
        .sort((a, b) => a.name.localeCompare(b.name))
}
