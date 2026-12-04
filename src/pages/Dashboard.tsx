import { useEffect, useMemo, useRef, useState } from 'react'
import { Banknote, Boxes, LockKeyhole, Clock, FileSpreadsheet } from 'lucide-react'
import type { InventoryItem } from '@/types/inventory'
import { computeKpis } from '@/lib/metrics'
import { fmtCurrency, fmtNumber } from '@/lib/format'
import { loadInitial } from '@/lib/excelLoader'
import { useLiveItems, seedHistory } from '@/hooks/useLiveItems'
import { KpiCard } from '@/components/KpiCard'
import { ValueBySiteChart } from '@/components/ValueBySiteChart'
import { LiveTrendChart } from '@/components/LiveTrendChart'
import { StockSplitChart } from '@/components/StockSplitChart'
import { ExpiryChart } from '@/components/ExpiryChart'
import { TopItemsTable } from '@/components/TopItemsTable'
import { FileUpload } from '@/components/FileUpload'

const HISTORY_POINTS = 45
const HISTORY_SPACING_MS = 4500

export default function Dashboard({ live, onTick }: { live: boolean; onTick: (d: Date) => void }) {
    const [items, setItems] = useState<InventoryItem[]>([])
    const [source, setSource] = useState('')
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        loadInitial()
            .then(({ items, source }) => { setItems(items); setSource(source) })
            .finally(() => setLoading(false))
    }, [])

    const { liveItems, tick, lastUpdate } = useLiveItems(items, live)
    useEffect(() => onTick(lastUpdate), [lastUpdate, onTick])

    const openKpis = useMemo(() => computeKpis(items), [items])   // real figures from the file
    const kpis = useMemo(() => computeKpis(liveItems), [liveItems])

    // Streaming history for the trend chart
    const [history, setHistory] = useState<{ t: number; value: number }[]>([])
    const seededFor = useRef<InventoryItem[] | null>(null)
    useEffect(() => {
        if (!items.length) return
        if (seededFor.current !== items) {
            seededFor.current = items
            setHistory(seedHistory(openKpis.totalValue, HISTORY_POINTS, HISTORY_SPACING_MS))
            return
        }
        setHistory((h) => [...h, { t: Date.now(), value: kpis.totalValue }].slice(-HISTORY_POINTS))
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [tick, items])

    if (loading) {
        return (
            <div className="flex h-[60vh] items-center justify-center gap-2 text-ink-soft">
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-accent border-t-transparent" />
                Loading inventory…
            </div>
        )
    }

    const reservedPct = (kpis.totalReserved / Math.max(kpis.totalOnHand, 1)) * 100

    return (
        <div className="mx-auto max-w-7xl px-6 py-8">
            <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-semibold text-ink">Inventory Overview</h1>
                    <p className="text-sm text-ink-soft">
                        {fmtNumber(items.length)} stock lines across {new Set(items.map((i) => i.site)).size} sites
                    </p>
                </div>
                <div className="flex items-center gap-3">
                    <span className="flex items-center gap-1.5 text-xs text-ink-soft">
                        <FileSpreadsheet size={14} /> {source}
                    </span>
                    <FileUpload onLoad={(it, name) => { setItems(it); setSource(name) }} />
                </div>
            </header>

            <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <KpiCard label="Total Inventory Value" value={kpis.totalValue} open={openKpis.totalValue}
                    format={fmtCurrency} sub="LKR · all sites" icon={<Banknote size={16} />} />
                <KpiCard label="On-Hand Units" value={kpis.totalOnHand} open={openKpis.totalOnHand}
                    format={(n) => fmtNumber(Math.round(n))}
                    sub={<>{fmtNumber(kpis.totalOnHand - kpis.totalReserved)} available</>}
                    icon={<Boxes size={16} />} />
                <KpiCard label="Reserved Units" value={kpis.totalReserved} open={openKpis.totalReserved}
                    format={(n) => fmtNumber(Math.round(n))}
                    sub={`${reservedPct.toFixed(1)}% of on-hand`} icon={<LockKeyhole size={16} />} />
                <KpiCard label="Value Expiring ≤ 90 days" value={kpis.expiring90Value} open={openKpis.expiring90Value}
                    format={fmtCurrency} sub={`${fmtNumber(kpis.expiring90Count)} lines at risk (incl. expired)`}
                    icon={<Clock size={16} />} tone="warn" />
            </section>

            <section className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-5">
                <div className="lg:col-span-3"><LiveTrendChart history={history} /></div>
                <div className="lg:col-span-2"><ValueBySiteChart items={liveItems} /></div>
            </section>

            <section className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
                <StockSplitChart items={liveItems} />
                <ExpiryChart items={liveItems} />
            </section>

            <section className="mt-4">
                <TopItemsTable items={liveItems} />
            </section>
        </div>
    )
}
