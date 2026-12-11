import * as XLSX from 'xlsx'
import { decorateItem } from './metrics'
import type { InventoryItem } from '@/types/inventory'

/* ------------------------------------------------------------------ */
/*  Value parsers                                                      */
/* ------------------------------------------------------------------ */

/** Parse a number that may be "1,234.56", " 11,925.00 ", "(1,234)", "", "-", "*" */
function toNum(v: unknown): number {
    if (v === null || v === undefined) return 0
    if (typeof v === 'number') return isFinite(v) ? v : 0
    let s = String(v).trim()
    if (!s || s === '-' || s === '*' || s === '—') return 0
    const neg = /^\(.*\)$/.test(s)
    s = s.replace(/[(),\s]/g, '').replace(/^(LKR|Rs\.?)/i, '')
    const n = Number(s)
    return isFinite(n) ? (neg ? -n : n) : 0
}

function toStr(v: unknown): string {
    if (v === null || v === undefined) return ''
    const s = String(v).trim()
    if (s === '*' || s === '-') return ''
    return s
}

type DateOrder = 'MDY' | 'DMY'
const DATE_RE = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})(?:\s+(\d{1,2}):(\d{2}))?/

/** Excel serial, Date, or text date → Date | null */
function toDate(v: unknown, order: DateOrder): Date | null {
    if (v === null || v === undefined || v === '' || v === '*' || v === '-') return null
    if (v instanceof Date) return isNaN(v.getTime()) ? null : v
    if (typeof v === 'number') {
        const d = new Date(Math.round((v - 25569) * 86400 * 1000)) // Excel epoch 1899-12-30
        return isNaN(d.getTime()) ? null : d
    }
    const s = String(v).trim()
    if (!s) return null
    const m = s.match(DATE_RE)
    if (m) {
        const [, a, b, y, hh, mm] = m
        const yr = y.length === 2 ? 2000 + Number(y) : Number(y)
        const [mo, dy] = order === 'MDY' ? [Number(a), Number(b)] : [Number(b), Number(a)]
        const d = new Date(yr, mo - 1, dy, Number(hh ?? 0), Number(mm ?? 0))
        return isNaN(d.getTime()) ? null : d
    }
    const d = new Date(s)
    return isNaN(d.getTime()) ? null : d
}

/* ------------------------------------------------------------------ */
/*  Header handling — tolerant of spacing / case / extra title rows    */
/* ------------------------------------------------------------------ */

const norm = (h: unknown) => String(h ?? '').toLowerCase().replace(/[^a-z0-9]/g, '')

/** Field → accepted header spellings */
const COLUMNS = {
    site: ['Site'],
    partNo: ['Part No', 'Part Number', 'Part'],
    partDescription: ['Part Description', 'Description'],
    onHandQty: ['On Hand Qty', 'On Hand'],
    reservedQty: ['Reserved Qty', 'Reserved'],
    availableQty: ['Available Qty', 'Available Quantity', 'Available'],
    locationNo: ['Location No', 'Location'],
    lotBatchNo: ['Lot/Batch No', 'Lot Batch No', 'Lot No', 'Batch No', 'Batch'],
    expirationDate: ['Expiration Date', 'Expiry Date', 'Expiry'],
    unitCost: ['Unit Cost', 'Cost'],
    totalInventoryValue: ['Total Inventory Value', 'Inventory Value', 'Value'],
    lastActivityDate: ['Last Activity Date'],
    receiptDate: ['Receipt Date', 'Received Date'],
    salesGroup: ['Sales Group'],
    salesManager: ['Sales Manager'],
    ams: ['AMS', 'Avg Monthly Sales', 'Average Monthly Sales'],
    leadTime: ['Lead Time', 'Lead Time (Months)'],
    safetyStock: ['Safety Stock'],
    uom: ['UoM', 'Unit'],
    availabilityControlId: ['Availability Control ID'],
    frozen: ['Frozen'],
} as const
type Field = keyof typeof COLUMNS

export const REQUIRED: Field[] = ['site', 'partNo', 'availableQty', 'lotBatchNo', 'expirationDate', 'unitCost']
const LABEL = (f: Field) => COLUMNS[f][0]

/** Find the header row (first 30 rows) and map each field to a column index. */
function locateHeader(grid: unknown[][]) {
    for (let r = 0; r < Math.min(30, grid.length); r++) {
        const cells = (grid[r] ?? []).map(norm)
        if (!cells.includes('partno') && !cells.includes('partnumber')) continue
        const index: Partial<Record<Field, number>> = {}
        for (const f of Object.keys(COLUMNS) as Field[]) {
            for (const alias of COLUMNS[f]) {
                const i = cells.indexOf(norm(alias))
                if (i >= 0) { index[f] = i; break }
            }
        }
        return { row: r, index }
    }
    return null
}

/* ------------------------------------------------------------------ */
/*  Data-check report                                                  */
/* ------------------------------------------------------------------ */

export interface LoadReport {
    file: string
    otherFiles: string[]
    sheet: string
    headerRow: number          // 1-based, as Excel shows it
    rowsInSheet: number
    rowsLoaded: number
    rowsSkipped: number
    missingRequired: string[]
    dateOrder: DateOrder
    badDates: number
    noExpiry: number
    zeroCost: number
    reorderColumns: boolean    // AMS + Safety Stock present
    blankLeadTime: number      // rows with an empty Lead Time (treated as 0)
    sites: string[]
    parts: number
    sumAvailable: number
    sumFileValue: number       // the file's own "Total Inventory Value" column
    sumComputedValue: number   // available × unit cost — what the dashboard shows
    error?: string
}

function detectDateOrder(grid: unknown[][], from: number, cols: (number | undefined)[]): DateOrder {
    for (let r = from; r < grid.length; r++) {
        for (const c of cols) {
            if (c === undefined) continue
            const m = String(grid[r]?.[c] ?? '').match(DATE_RE)
            if (!m) continue
            if (Number(m[1]) > 12) return 'DMY'
            if (Number(m[2]) > 12) return 'MDY'
        }
    }
    return 'MDY'
}

/** Parse workbook bytes → items + report. Uses the first sheet that has a "Part No" header. */
export function parseInventoryBuffer(buf: ArrayBuffer, file = 'workbook'): { items: InventoryItem[]; report: LoadReport } {
    const wb = XLSX.read(buf, { type: 'array', cellDates: true })
    let sheet = '', grid: unknown[][] = [], header: ReturnType<typeof locateHeader> = null
    for (const name of wb.SheetNames) {
        const g = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[name], {
            header: 1, defval: '', raw: false, blankrows: true, dateNF: 'm/d/yyyy h:mm',
        })
        const h = locateHeader(g)
        if (h) { sheet = name; grid = g; header = h; break }
    }

    const report: LoadReport = {
        file, otherFiles: [], sheet, headerRow: header ? header.row + 1 : 0, rowsInSheet: 0, rowsLoaded: 0,
        rowsSkipped: 0, missingRequired: [], dateOrder: 'MDY', badDates: 0, noExpiry: 0, zeroCost: 0,
        reorderColumns: false, blankLeadTime: 0,
        sites: [], parts: 0, sumAvailable: 0, sumFileValue: 0, sumComputedValue: 0,
    }
    if (!header) {
        report.error = `No sheet has a "Part No" header in its first 30 rows (sheets: ${wb.SheetNames.join(', ')}).`
        return { items: [], report }
    }

    const { row: hr, index } = header
    report.reorderColumns = index.ams !== undefined && index.safetyStock !== undefined
    report.missingRequired = REQUIRED.filter((f) => index[f] === undefined).map(LABEL)
    const order = detectDateOrder(grid, hr + 1, [index.expirationDate, index.receiptDate])
    report.dateOrder = order
    const get = (r: unknown[], f: Field) => (index[f] === undefined ? '' : r[index[f]!])

    const items: InventoryItem[] = []
    const sites = new Set<string>(), parts = new Set<string>()
    for (let r = hr + 1; r < grid.length; r++) {
        const row = grid[r] ?? []
        if (!row.some((c) => toStr(c))) continue // blank line
        report.rowsInSheet++
        const partNo = toStr(get(row, 'partNo'))
        if (!partNo || norm(partNo) === 'partno' || /^total/i.test(partNo)) { report.rowsSkipped++; continue }

        const expRaw = get(row, 'expirationDate')
        const expirationDate = toDate(expRaw, order)
        if (!expirationDate) {
            if (toStr(expRaw)) report.badDates++
            else report.noExpiry++
        }
        const fileValue = toNum(get(row, 'totalInventoryValue'))
        const availableQty = toNum(get(row, 'availableQty'))
        const unitCost = toNum(get(row, 'unitCost'))
        if (!unitCost) report.zeroCost++
        const leadRaw = toStr(get(row, 'leadTime'))
        if (index.leadTime !== undefined && !leadRaw) report.blankLeadTime++

        const raw = {
            site: toStr(get(row, 'site')), partNo, partDescription: toStr(get(row, 'partDescription')),
            onHandQty: toNum(get(row, 'onHandQty')), reservedQty: toNum(get(row, 'reservedQty')), availableQty,
            locationNo: toStr(get(row, 'locationNo')), lotBatchNo: toStr(get(row, 'lotBatchNo')), expirationDate,
            availabilityControlId: toStr(get(row, 'availabilityControlId')), availabilityControlDescription: '',
            frozen: toStr(get(row, 'frozen')).toUpperCase() === 'Y', locationType: '', unitCost,
            // Dashboard works on AVAILABLE stock: value = available × unit cost (falls back to the file's value)
            totalInventoryValue: unitCost > 0 ? availableQty * unitCost : fileValue,
            lastActivityDate: toDate(get(row, 'lastActivityDate'), order), receiptDate: toDate(get(row, 'receiptDate'), order),
            conditionCode: '', conditionCodeDescription: '', warehouse: '', bay: '', row: '', tier: '', bin: '',
            uom: toStr(get(row, 'uom')), countVariance: 0, baseCurr: '', ownership: '', owner: '', ownerName: '',
            salesGroup: toStr(get(row, 'salesGroup')), salesManager: toStr(get(row, 'salesManager')),
            ams: toNum(get(row, 'ams')), leadTime: leadRaw ? toNum(leadRaw) : null, safetyStock: toNum(get(row, 'safetyStock')),
        }
        const item = decorateItem(raw)
        items.push(item)
        sites.add(item.site)
        parts.add(item.partNo)
        report.sumAvailable += availableQty
        report.sumFileValue += fileValue
        report.sumComputedValue += item.totalInventoryValue
    }
    report.rowsLoaded = items.length
    report.sites = [...sites].sort()
    report.parts = parts.size
    return { items, report }
}

/* ------------------------------------------------------------------ */
/*  Root-folder file pickup                                            */
/* ------------------------------------------------------------------ */

/**
 * Any .xlsx / .xls / .csv in the project ROOT folder is picked up by the dev server
 * (restart `npm run dev` after adding or replacing it). Excel's temporary "~$" lock
 * files are ignored. If several files exist, the first alphabetically is used and the
 * others are listed in the data check.
 */
const rootWorkbooks = import.meta.glob('/*.{xlsx,xls,csv,XLSX,XLS,CSV}', {
    query: '?url',
    import: 'default',
    eager: true,
}) as Record<string, string>

export async function loadInitial(): Promise<{ items: InventoryItem[]; source: string; report: LoadReport | null }> {
    const files = Object.keys(rootWorkbooks)
        .filter((p) => !p.split('/').pop()!.startsWith('~$'))
        .sort()
    const [path, ...others] = files
    if (path) {
        const name = path.replace(/^\//, '')
        try {
            const res = await fetch(rootWorkbooks[path])
            const { items, report } = parseInventoryBuffer(await res.arrayBuffer(), name)
            report.otherFiles = others.map((p) => p.replace(/^\//, ''))
            if (items.length) return { items, source: name, report }
            report.error ??= 'The file was read but no stock rows were found.'
            return { items: await loadMock(), source: 'Sample data', report }
        } catch (e) {
            console.error(e)
            const report = { file: name, error: `Could not read the file: ${(e as Error).message}` } as LoadReport
            return { items: await loadMock(), source: 'Sample data', report }
        }
    }
    return { items: await loadMock(), source: 'Sample data', report: null }
}

/** Bundled sample data (src/data/mockInventory.json) — used when no root file is present. */
export async function loadMock(): Promise<InventoryItem[]> {
    const mod = await import('@/data/mockInventory.json')
    const rows = mod.default as Record<string, unknown>[]
    if (!rows.length) return []
    const headers = Object.keys(rows[0])
    const grid = [headers, ...rows.map((r) => headers.map((h) => r[h] ?? ''))]
    const ws = XLSX.utils.aoa_to_sheet(grid)
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Sample')
    const buf = XLSX.write(wb, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer
    return parseInventoryBuffer(buf, 'Sample data').items
}
