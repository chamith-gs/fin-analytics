export type ExpiryBucket = 'expired' | '0-30' | '31-90' | '91-180' | '>180' | 'none'

export interface InventoryItem {
    // Raw columns (typed / normalized)
    site: string
    partNo: string
    partDescription: string
    onHandQty: number
    reservedQty: number
    availableQty: number
    locationNo: string
    lotBatchNo: string
    expirationDate: Date | null
    availabilityControlId: string
    availabilityControlDescription: string
    frozen: boolean
    locationType: string
    unitCost: number
    totalInventoryValue: number
    lastActivityDate: Date | null
    receiptDate: Date | null
    conditionCode: string
    conditionCodeDescription: string
    warehouse: string
    bay: string
    row: string
    tier: string
    bin: string
    uom: string
    countVariance: number
    baseCurr: string
    ownership: string
    owner: string
    ownerName: string

    // Derived
    isNoCost: boolean       // unit cost = 0 OR part ends "-F"
    isRestricted: boolean   // availability control = RESTRICTED
    daysToExpiry: number | null
    expiryBucket: ExpiryBucket
    daysSinceActivity: number | null
    isDead: boolean         // no activity in > 180 days
    isExpired: boolean
}