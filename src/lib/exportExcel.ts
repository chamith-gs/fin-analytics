import * as XLSX from 'xlsx'
import type { InventoryItem } from '@/types/inventory'

const d = (x: Date | null) => (x ? x : '')

/** Export lines with the exact figures from the source file. */
export function exportLines(items: InventoryItem[], name = 'inventory-export.xlsx') {
    const rows = items.map((i) => ({
        'Site': i.site,
        'Part No': i.partNo,
        'Part Description': i.partDescription,
        'Lot/Batch No': i.lotBatchNo,
        'Location No': i.locationNo,
        'On Hand Qty': i.onHandQty,
        'Reserved Qty': i.reservedQty,
        'Available Qty': i.availableQty,
        'UoM': i.uom,
        'Expiration Date': d(i.expirationDate),
        'Days to Expiry': i.daysToExpiry ?? '',
        'Shelf Life Left %': i.shelfLifePct === null ? '' : Math.round(i.shelfLifePct * 100),
        'Status': i.stockStatus,
        'Unit Cost': i.unitCost,
        'Total Inventory Value': i.totalInventoryValue,
        'Receipt Date': d(i.receiptDate),
        'Last Activity Date': d(i.lastActivityDate),
    }))
    const ws = XLSX.utils.json_to_sheet(rows, { cellDates: true, dateNF: 'dd-mmm-yyyy' })
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Stock lines')
    XLSX.writeFile(wb, name)
}
