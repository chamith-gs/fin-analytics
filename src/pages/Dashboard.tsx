import { useEffect, useMemo, useState } from 'react'
import { Banknote, Boxes, Clock, AlertTriangle, FileSpreadsheet } from 'lucide-react'
import { PartSearch } from '@/components/PartSearch'
import { PartPanel } from '@/components/PartPanel'
import { ShelfLifeScatter } from '@/components/ShelfLifeScatter'
import type { InventoryItem } from '@/types/inventory'
import { byExpiry, bySite, byStatus, computeKpis, partIndex } from '@/lib/metrics'
import { fmtCurrency, fmtNumber } from '@/lib/format'

const kpiMoney = (n: number) => (Math.round(n) === 0 ? 'LKR 0' : fmtCurrency(n))
import { loadInitial, type LoadReport } from '@/lib/excelLoader'
import { DataCheck } from '@/components/DataCheck'
import { applyFilters, type FilterKey, type Filters } from '@/lib/filters'
import { exportLines } from '@/lib/exportExcel'
import { useLiveItems, type Movement } from '@/hooks/useLiveItems'
import { useChartColors } from '@/hooks/useTheme'
import { KpiCard } from '@/components/KpiCard'
import { DonutCard } from '@/components/DonutCard'
import { ExpiryTimeline } from '@/components/ExpiryTimeline'
import { BatchWatchlist } from '@/components/BatchWatchlist'
import { StockSplitChart } from '@/components/StockSplitChart'
import { DetailTable } from '@/components/DetailTable'
import { FilterBar } from '@/components/FilterBar'
import { ActivityLine } from '@/components/ActivityLine'

const matchesSearch = (i: InventoryItem, q: string) =>
    !q || [i.partNo, i.partDescription, i.lotBatchNo, i.locationNo, i.site].some((v) => v.toLowerCase().includes(q))

function SectionTitle({ children, hint }: { children: string; hint?: string }) {
    return (
        <div className="mb-3 mt-8 flex items-baseline gap-3">
            <h2 className="text-base font-semibold text-ink">{children}</h2>
            {hint && <span className="text-xs text-ink-soft">{hint}</span>}
        </div>
    )
}

export default function Dashboard({ live, onTick }: { live: boolean; onTick: (d: Date) => void }) {
    const c = useChartColors()
    const [items, setItems] = useState<InventoryItem[]>([])
    const [source, setSource] = useState('')
    const [report, setReport] = useState<LoadReport | null>(null)
    const [loading, setLoading] = useState(true)
    const [filters, setFilters] = useState<Filters>({})
    const [search, setSearch] = useState('')

    useEffect(() => {
        loadInitial()
            .then(({ items, source, report }) => { setItems(items); setSource(source); setReport(report) })
            .finally(() => setLoading(false))
    }, [])

    const { liveItems, lastMove, lastUpdate } = useLiveItems(items, live)
    useEffect(() => onTick(lastUpdate), [lastUpdate, onTick])

    const toggle = (k: FilterKey) => (v: string) =>
        setFilters((f) => ({ ...f, [k]: f[k] === v ? undefined : v }))
    const removeFilter = (k: FilterKey) => setFilters((f) => ({ ...f, [k]: undefined }))
    const filtered = Object.values(filters).some(Boolean)

    // Each chart ignores its own filter so it keeps showing every slice (selected one highlighted)
    const view = (skip?: FilterKey) => applyFilters(liveItems, filters, skip)
    const all = useMemo(() => applyFilters(liveItems, filters), [liveItems, filters])
    const kpis = useMemo(() => computeKpis(all), [all])
    const sites = useMemo(() => [...new Set(items.map((i) => i.site))].sort(), [items])
    const parts = useMemo(() => partIndex(liveItems), [liveItems])
    const partLines = useMemo(() => (filters.part ? liveItems.filter((i) => i.partNo === filters.part) : []), [liveItems, filters.part])
    const siteColor = (k: string) => c.categorical[Math.max(0, sites.indexOf(k)) % c.categorical.length]
    const openPart = (partNo: string) => {
        setFilters((f) => ({ ...f, part: partNo }))
        window.scrollTo({ top: 0, behavior: 'smooth' })
    }

    const openBatch = (lot: string) => {
        setSearch(lot)
        document.getElementById('detail-table')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
    const doExport = () => {
        const q = search.trim().toLowerCase()
        exportLines(applyFilters(items, filters).filter((i) => matchesSearch(i, q)))
    }

    if (loading) {
        return (
            <div className="flex h-[60vh] items-center justify-center gap-2 text-ink-soft">
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-accent border-t-transparent" />
                Loading inventory…
            </div>
        )
    }

    return (
        <div className="mx-auto max-w-7xl px-6 pb-12 pt-8">
            <header className="mb-5 space-y-3">
                <div className="flex flex-wrap items-end justify-between gap-3">
                    <div>
                        <h1 className="text-2xl font-semibold text-ink">Inventory Overview</h1>
                        <p className="text-sm text-ink-soft">
                            {fmtNumber(computeKpis(items).parts)} parts · {fmtNumber(computeKpis(items).batches)} batches · {sites.join(', ')}
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        <span className="flex items-center gap-1.5 text-xs text-ink-soft">
                            <FileSpreadsheet size={14} /> {source}
                        </span>
                        <DataCheck report={report} source={source} />
                    </div>
                </div>
                <PartSearch parts={parts} selected={filters.part} onSelect={(p) => setFilters((f) => ({ ...f, part: p }))} />
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface px-4 py-2.5">
                    <FilterBar filters={filters} search={search} onRemove={removeFilter}
                        onClearSearch={() => setSearch('')} onClearAll={() => { setFilters({}); setSearch('') }} />
                    {live && <ActivityLine move={lastMove as Movement | null} />}
                </div>
            </header>

            {filters.part && <PartPanel lines={partLines} onClose={() => removeFilter('part')} />}

            <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <KpiCard label="Available Stock Value" value={kpis.totalValue} format={kpiMoney}
                    sub={`LKR · ${fmtNumber(kpis.batches)} batches`} icon={<Banknote size={16} />} />
                <KpiCard label="Available Units" value={kpis.totalAvailable} format={(n) => fmtNumber(Math.round(n))}
                    sub={`${fmtNumber(kpis.parts)} parts · ${fmtNumber(kpis.lines)} lines`}
                    icon={<Boxes size={16} />} />
                <KpiCard label="Expiring within 90 days" value={kpis.expiring90Value} format={kpiMoney}
                    sub={`${fmtNumber(kpis.expiring90Count)} lines · click to view`} icon={<Clock size={16} />} tone="warn"
                    onClick={() => toggle('expiry')('le90')} active={filters.expiry === 'le90'} />
                <KpiCard label="Expired Stock" value={kpis.expiredValue} format={kpiMoney}
                    sub={`${fmtNumber(kpis.expiredCount)} lines · click to view`} icon={<AlertTriangle size={16} />} tone="danger"
                    onClick={() => toggle('expiry')('expired')} active={filters.expiry === 'expired'} />
            </section>

            <SectionTitle hint="Click to filter everything on the page">Stock by Site &amp; Status</SectionTitle>
            <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <DonutCard title="Value by Site" subtitle="Share of available stock value" slices={bySite(view('site'))}
                    colorOf={siteColor} selected={filters.site} onSelect={toggle('site')} />
                <DonutCard title="Stock Status" subtitle="Slow moving = no activity for 180+ days" slices={byStatus(view('status'))}
                    colorOf={(k) => c.status[k]} selected={filters.status} onSelect={toggle('status')} />
            </section>
            <section className="mt-4">
                <StockSplitChart items={view('site')} selected={filters.site} onSelect={toggle('site')} colorOf={siteColor} />
            </section>

            <SectionTitle hint="Shelf life measured from receipt date to expiry date">Expiry &amp; Shelf Life</SectionTitle>
            <section className="grid grid-cols-1 gap-4 lg:grid-cols-5">
                <div className="lg:col-span-2">
                    <DonutCard title="Stock by Time to Expiry" subtitle="Share of available value · click a slice to drill down"
                        slices={byExpiry(view('expiry'))} colorOf={(k) => c.expiry[k]}
                        selected={filters.expiry !== 'le90' ? filters.expiry : undefined} onSelect={toggle('expiry')} />
                </div>
                <div className="lg:col-span-3">
                    <ShelfLifeScatter items={view('life')} selected={filters.life} onSelectLife={toggle('life')} onOpenPart={openPart} />
                </div>
            </section>
            <section className="mt-4">
                <ExpiryTimeline items={view('month')} selected={filters.month} onSelect={toggle('month')} />
            </section>
            <section className="mt-4">
                <BatchWatchlist items={all} onOpenBatch={openBatch} />
            </section>

            <SectionTitle hint="Every line behind the charts above">Stock Line Details</SectionTitle>
            <DetailTable items={all} search={search} onSearch={setSearch} onExport={doExport} filtered={filtered} />
        </div>
    )
}
