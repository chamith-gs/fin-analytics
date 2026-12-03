import { differenceInCalendarDays } from 'date-fns'
import type { ExpiryBucket, InventoryItem } from '@/types/inventory'

const TODAY = new Date()

export function expiryBucketFor(date: Date | null): { bucket: ExpiryBucket; days: number | null } {
    if (!date) return { bucket: 'none', days: null }
    const days = differenceInCalendarDays(date, TODAY)
    if (days < 0) return { bucket: 'expired', days }
    if (days <= 30) return { bucket: '0-30', days }
    if (days <= 90) return { bucket: '31-90', days }
    if (days <= 180) return { bucket: '91-180', days }
    return { bucket: '>180', days }
}

export function decorateItem(raw: Omit<InventoryItem,
    'isNoCost' | 'isRestricted' | 'daysToExpiry' | 'expiryBucket' |
    'daysSinceActivity' | 'isDead' | 'isExpired'>): InventoryItem {
    const { bucket, days } = expiryBucketFor(raw.expirationDate)
    const daysSinceActivity = raw.lastActivityDate
        ? differenceInCalendarDays(TODAY, raw.lastActivityDate)
        : null
    return {
        ...raw,
        isNoCost: raw.unitCost === 0 || raw.partNo.endsWith('-F'),
        isRestricted: raw.availabilityControlId?.toUpperCase() === 'RESTRICTED',
        daysToExpiry: days,
        expiryBucket: bucket,
        daysSinceActivity,
        isDead: daysSinceActivity !== null && daysSinceActivity > 180,
        isExpired: bucket === 'expired',
    }
}

export interface Kpis {
    totalValue: number
    totalOnHand: number
    totalReserved: number
    expiring90Count: number
    expiring90Value: number
}

export function computeKpis(items: InventoryItem[]): Kpis {
    let totalValue = 0, totalOnHand = 0, totalReserved = 0
    let expiring90Count = 0, expiring90Value = 0
    for (const it of items) {
        totalValue += it.totalInventoryValue
        totalOnHand += it.onHandQty
        totalReserved += it.reservedQty
        if (it.expiryBucket === 'expired' || it.expiryBucket === '0-30' || it.expiryBucket === '31-90') {
            expiring90Count += 1
            expiring90Value += it.totalInventoryValue
        }
    }
    return { totalValue, totalOnHand, totalReserved, expiring90Count, expiring90Value }
}

export function valueBySite(items: InventoryItem[]) {
    const map = new Map<string, number>()
    for (const it of items) map.set(it.site, (map.get(it.site) ?? 0) + it.totalInventoryValue)
    return Array.from(map, ([site, value]) => ({ site, value }))
        .sort((a, b) => b.value - a.value)
}