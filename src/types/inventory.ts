export type ExpiryBucket = 'expired' | '0-30' | '31-90' | '91-180' | '181-365' | '>365' | 'none'
export type LifeBucket = 'expired' | '<25' | '25-50' | '50-75' | '>75' | 'unknown'
export type StockStatus = 'Active' | 'Restricted' | 'Frozen' | 'Slow moving'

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
    salesGroup: string
    salesManager: string
    ams: number                 // average monthly sales (units)
    leadTime: number | null     // months; null when blank in the file
    safetyStock: number

    // Derived
    isNoCost: boolean       // unit cost = 0 OR part ends "-F"
    isRestricted: boolean   // availability control = RESTRICTED
    daysToExpiry: number | null
    expiryBucket: ExpiryBucket
    daysSinceActivity: number | null
    isDead: boolean         // no activity in > 180 days
    isExpired: boolean
    shelfLifePct: number | null   // remaining life, receipt → expiry (0–1)
    lifeBucket: LifeBucket
    stockStatus: StockStatus
    expiryMonth: string | null    // 'YYYY-MM'
}