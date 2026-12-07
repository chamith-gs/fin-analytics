import { useEffect, useMemo, useState } from 'react'
import { Banknote, Boxes, Clock, AlertTriangle, FileSpreadsheet } from 'lucide-react'
import type { InventoryItem } from '@/types/inventory'
import { byExpiry, bySite, byStatus, computeKpis, managers, partIndex, unitCostABC } from '@/lib/metrics'
import { fmtCurrency, fmtNumber } from '@/lib/format'
import { loadInitial, type LoadReport } from '@/lib/excelLoader'
import { applyFilters, type FilterKey, type Filters } from '@/lib/filters'
import { exportLines } from '@/lib/exportExcel'
import { useLiveItems, type Movement } from '@/hooks/useLiveItems'
import { useChartColors } from '@/hooks/useTheme'
import { KpiCard } from '@/components/KpiCard'
import { DonutCard } from '@/components/DonutCard'
import { ExpiryTimeline } from '@/components/ExpiryTimeline'
import { BatchWatchlist } from '@/components/BatchWatchlist'
import { DetailTable } from '@/components/DetailTable'
import { FilterBar } from '@/components/FilterBar'
import { ActivityLine } from '@/components/ActivityLine'
import { PartSearch } from '@/components/PartSearch'
import { PartPanel } from '@/components/PartPanel'
import { ManagerSelect } from '@/components/ManagerSelect'
import { CategoryRows } from '@/components/UnitCostABC'
import { DataCheck } from '@/components/DataCheck'

const kpiMoney = (n: number) => (Math.round(n) === 0 ? 'LKR 0' : fmtCurrency(n))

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
    const setFilter = (k: FilterKey) => (v: string | undefined) => setFilters((f) => ({ ...f, [k]: v }))
    const removeFilter = (k: FilterKey) => setFilters((f) => ({ ...f, [k]: undefined }))
    const filtered = Object.values(filters).some(Boolean)

    // Unit-cost categories (A/B/C) are ranked within the current filters (but not the part / category itself)
    const abc = useMemo(() => unitCostABC(applyFilters(liveItems, filters, ['abc', 'part'])), [liveItems, filters])
    const abcMap = useMemo(() => {
        const m = new Map<string, string>()
        abc.forEach((cat) => cat.parts.forEach((p) => m.set(p.partNo, cat.key)))
        return m
    }, [abc])
    const abcOf = (partNo: string) => abcMap.get(partNo)
    const abcCat = abc.find((cat) => cat.key === filters.abc)

    // Each chart ignores its own filter so it keeps showing every slice (selected one highlighted)
    const view = (skip?: FilterKey) => applyFilters(liveItems, filters, skip, abcOf)
    // eslint-disable-next-line react-hooks/exhaustive-deps
    const all = useMemo(() => applyFilters(liveItems, filters, undefined, abcOf), [liveItems, filters, abcMap])
    const kpis = useMemo(() => computeKpis(all), [all])
    const fileKpis = useMemo(() => computeKpis(items), [items])
    const sites = useMemo(() => [...new Set(items.map((i) => i.site))].sort(), [items])
    const managerOptions = useMemo(() => managers(items), [items])
    // part search & ABC respect the manager filter
    const scoped = useMemo(() => applyFilters(liveItems, { manager: filters.manager }), [liveItems, filters.manager])
    const parts = useMemo(() => partIndex(scoped), [scoped])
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
        exportLines(applyFilters(items, filters, undefined, abcOf).filter((i) => matchesSearch(i, q)))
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
        <div className="mx-auto max-w-7xl px-6 pb-12 pt-4">
            {/* ---- toolbar: search left, manager right ---- */}
            <header className="mb-3 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-soft">
                    <span>
                        <span className="font-semibold text-ink">Inventory Overview</span>
                        {' · '}{fmtNumber(fileKpis.parts)} parts · {fmtNumber(fileKpis.batches)} batches · {sites.join(', ')}
                    </span>
                    <div className="flex items-center gap-2">
                        <span className="flex items-center gap-1.5"><FileSpreadsheet size={13} /> {source}</span>
                        <DataCheck report={report} source={source} />
                    </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <PartSearch parts={parts} selected={filters.part} onSelect={setFilter('part')} />
                    <div className="hidden min-w-0 flex-1 justify-center lg:flex">
                        {live && <ActivityLine move={lastMove as Movement | null} />}
                    </div>
                    <ManagerSelect options={managerOptions} value={filters.manager} onChange={setFilter('manager')} />
                </div>
                {(filtered || search) && (
                    <div className="rounded-xl border border-line bg-surface px-4 py-2">
                        <FilterBar filters={filters} search={search} onRemove={removeFilter}
                            onClearSearch={() => setSearch('')} onClearAll={() => { setFilters({}); setSearch('') }} />
                    </div>
                )}
            </header>

            {filters.part && <PartPanel lines={partLines} onClose={() => removeFilter('part')} />}

            {/* ---- at a glance: 4 cards + 3 pies ---- */}
            <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <KpiCard label="Available Stock Value" value={kpis.totalValue} format={kpiMoney}
                    sub={`LKR · ${fmtNumber(kpis.batches)} batches`} icon={<Banknote size={16} />} />
                <KpiCard label="Available Units" value={kpis.totalAvailable} format={(n) => fmtNumber(Math.round(n))}
                    sub={`${fmtNumber(kpis.parts)} parts · ${fmtNumber(kpis.lines)} lines`} icon={<Boxes size={16} />} />
                <KpiCard label="Expiring within 90 days" value={kpis.expiring90Value} format={kpiMoney}
                    sub={`${fmtNumber(kpis.expiring90Count)} lines · click to view`} icon={<Clock size={16} />} tone="warn"
                    onClick={() => toggle('expiry')('le90')} active={filters.expiry === 'le90'} />
                <KpiCard label="Expired Stock" value={kpis.expiredValue} format={kpiMoney}
                    sub={`${fmtNumber(kpis.expiredCount)} lines · click to view`} icon={<AlertTriangle size={16} />} tone="danger"
                    onClick={() => toggle('expiry')('expired')} active={filters.expiry === 'expired'} />
            </section>

            <section className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
                <DonutCard title="Value by Site" subtitle="Share of available value · click to filter" slices={bySite(view('site'))}
                    colorOf={siteColor} selected={filters.site} onSelect={toggle('site')} />
                <DonutCard title="Stock Status" subtitle="Slow moving = no activity 180+ days" slices={byStatus(view('status'))}
                    colorOf={(k) => c.status[k]} selected={filters.status} onSelect={toggle('status')} />
                <DonutCard title="Stock by Time to Expiry" subtitle="Share of available value · click to filter"
                    slices={byExpiry(view('expiry'))} colorOf={(k) => c.expiry[k]}
                    selected={filters.expiry !== 'le90' ? filters.expiry : undefined} onSelect={toggle('expiry')} />
                <DonutCard title="Unit Cost Categories" subtitle="A = top 20% of parts by unit cost · B = next 30% · C = rest · click to list products"
                    slices={abc.map((cat) => ({ key: cat.key, label: `${cat.label} · ${cat.key === 'A' ? 'top 20%' : cat.key === 'B' ? 'next 30%' : 'rest 50%'}`, value: cat.value, count: cat.parts.length }))}
                    colorOf={(k) => c.abc[k]} selected={filters.abc} onSelect={toggle('abc')} countLabel="part" />
            </section>

            {abcCat && (
                <section className="mt-4">
                    <CategoryRows cat={abcCat} selectedPart={filters.part} onOpenPart={openPart} onClose={() => removeFilter('abc')} />
                </section>
            )}

            <SectionTitle hint="Shelf life measured from receipt date to expiry date">Expiry &amp; Batches</SectionTitle>
            <ExpiryTimeline items={view('month')} selected={filters.month} onSelect={toggle('month')} />
            <section className="mt-4">
                <BatchWatchlist items={all} onOpenBatch={openBatch} />
            </section>

            <SectionTitle hint="Every line behind the charts above">Stock Line Details</SectionTitle>
            <DetailTable items={all} search={search} onSearch={setSearch} onExport={doExport} filtered={filtered} />
        </div>
    )
}
