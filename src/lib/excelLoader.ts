import * as XLSX from 'xlsx'
import { decorateItem } from './metrics'
import type { InventoryItem } from '@/types/inventory'

/** Parse a number that may be "1,234.56", "", "-", "*" */
function toNum(v: unknown): number {
    if (v === null || v === undefined) return 0
    if (typeof v === 'number') return isFinite(v) ? v : 0
    const s = String(v).trim()
    if (!s || s === '-' || s === '*' || s === '—') return 0
    const cleaned = s.replace(/[,\s]/g, '')
    const n = Number(cleaned)
    return isFinite(n) ? n : 0
}

function toStr(v: unknown): string {
    if (v === null || v === undefined) return ''
    const s = String(v).trim()
    if (s === '*' || s === '-') return ''
    return s
}

/** Excel serial (number) or string date → Date | null */
function toDate(v: unknown): Date | null {
    if (v === null || v === undefined || v === '' || v === '*' || v === '-') return null
    if (v instanceof Date) return isNaN(v.getTime()) ? null : v
    if (typeof v === 'number') {
        // Excel epoch 1899-12-30
        const ms = Math.round((v - 25569) * 86400 * 1000)
        const d = new Date(ms)
        return isNaN(d.getTime()) ? null : d
    }
    const s = String(v).trim()
    if (!s) return null
    // Try M/D/YYYY [H:mm] first, then fallback to Date.parse
    const m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2}))?/)
    if (m) {
        const [, mo, dy, yr, hh, mm] = m
        const d = new Date(Number(yr), Number(mo) - 1, Number(dy), Number(hh ?? 0), Number(mm ?? 0))
        return isNaN(d.getTime()) ? null : d
    }
    const d = new Date(s)
    return isNaN(d.getTime()) ? null : d
}

/** Map a raw Excel row (header → value) to typed object */
function mapRow(row: Record<string, unknown>): InventoryItem {
    const raw = {
        site: toStr(row['Site']),
        partNo: toStr(row['Part No']),
        partDescription: toStr(row['Part Description']),
        onHandQty: toNum(row['On Hand Qty']),
        reservedQty: toNum(row['Reserved Qty']),
        availableQty: toNum(row['Available Qty']),
        locationNo: toStr(row['Location No']),
        lotBatchNo: toStr(row['Lot/Batch No']),
        expirationDate: toDate(row['Expiration Date']),
        availabilityControlId: toStr(row['Availability Control ID']),
        availabilityControlDescription: toStr(row['Availability Control Description']),
        frozen: toStr(row['Frozen']).toUpperCase() === 'Y',
        locationType: toStr(row['Location Type']),
        unitCost: toNum(row['Unit Cost']),
        totalInventoryValue: toNum(row['Total Inventory Value']),
        lastActivityDate: toDate(row['Last Activity Date']),
        receiptDate: toDate(row['Receipt Date']),
        conditionCode: toStr(row['Condition Code']),
        conditionCodeDescription: toStr(row['Condition Code Description']),
        warehouse: toStr(row['Warehouse']),
        bay: toStr(row['Bay']),
        row: toStr(row['Row']),
        tier: toStr(row['Tier']),
        bin: toStr(row['Bin']),
        uom: toStr(row['UoM']),
        countVariance: toNum(row['Count Variance']),
        baseCurr: toStr(row['Base Curr']),
        ownership: toStr(row['Ownership']),
        owner: toStr(row['Owner']),
        ownerName: toStr(row['Owner Name']),
        salesGroup: toStr(row['Sales Group']),
        salesManager: toStr(row['Sales manager'] ?? row['Sales Manager']),
    }
    // Dashboard works on AVAILABLE stock only: value = available qty × unit cost
    if (raw.unitCost > 0) raw.totalInventoryValue = raw.availableQty * raw.unitCost
    return decorateItem(raw)
}

/** Parse workbook bytes → InventoryItem[] (first sheet) */
export function parseInventoryBuffer(buf: ArrayBuffer): InventoryItem[] {
    const wb = XLSX.read(buf, { type: 'array', cellDates: true })
    const ws = wb.Sheets[wb.SheetNames[0]]
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, {
        defval: '',
        raw: false,
        dateNF: 'm/d/yyyy h:mm', // 4-digit years so toDate() never guesses the century
    })
    return rows.map(mapRow).filter((r) => r.partNo || r.partDescription)
}

/**
 * Any .xlsx / .xls / .csv placed in the project root folder is picked up at
 * dev/build time. If there are several, the first one alphabetically wins.
 */
const rootWorkbooks = import.meta.glob('/*.{xlsx,xls,csv}', {
    query: '?url',
    import: 'default',
    eager: true,
}) as Record<string, string>

/** Load the root-folder Excel if present, otherwise the bundled sample data. */
export async function loadInitial(): Promise<{ items: InventoryItem[]; source: string }> {
    const [path] = Object.keys(rootWorkbooks).sort()
    if (path) {
        try {
            const res = await fetch(rootWorkbooks[path])
            const items = parseInventoryBuffer(await res.arrayBuffer())
            if (items.length) return { items, source: path.replace(/^\//, '') }
        } catch (e) {
            console.error('Could not read root workbook, falling back to sample data', e)
        }
    }
    return { items: await loadMock(), source: 'Sample data' }
}

/** Load mock JSON from src/data/mockInventory.json */
export async function loadMock(): Promise<InventoryItem[]> {
    const mod = await import('@/data/mockInventory.json')
    const rows = (mod.default as Record<string, unknown>[])
    return rows.map(mapRow).filter((r) => r.partNo || r.partDescription)
}