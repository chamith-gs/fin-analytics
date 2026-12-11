import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Banknote, ShieldAlert, PackageCheck, FileSpreadsheet, PackageSearch, CalendarClock, Table2, LayoutDashboard } from 'lucide-react'
import type { InventoryItem } from '@/types/inventory'
import { availability, byExpiry, byReorder, bySite, computeKpis, expiryAtRisk, managers, partCover, partIndex, reorderIndex, twinCellFor, unitCostABC, type PartReorder, type ReorderStatus, type TwinCell } from '@/lib/metrics'
import { fmtCurrency, fmtNumber } from '@/lib/format'
import { loadInitial, type LoadReport } from '@/lib/excelLoader'
import { applyFilters, type FilterCtx, type FilterKey, type Filters } from '@/lib/filters'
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
import { ReorderRows } from '@/components/Reorder'
import { ExpiryAlerts } from '@/components/ExpiryAlerts'
import { DataCheck } from '@/components/DataCheck'
import { TwinLensTile, TwinRows, summarizeTwin, lineKey } from '@/components/TwinLens'
import { Toasts, type Toast } from '@/components/Toasts'

const kpiMoney = (n: number) => (Math.round(n) === 0 ? 'LKR 0' : fmtCurrency(n))
const pct = (a: number, b: number) => (b ? `${((a / b) * 100).toFixed(1)}%` : '0%')

/** Twin cell + Expiry-at-Risk lookups for a list of lines (movement is measured on all sites). */
function twinContext(list: InventoryItem[]) {
    const cover = partCover(list)
    const risk = expiryAtRisk(list)
    const twinOf = (i: InventoryItem): TwinCell | null => twinCellFor(i, cover.get(i.partNo))
    const riskQty = (i: InventoryItem) => risk.get(i) ?? 0
    const riskValue = (i: InventoryItem) => (i.availableQty > 0 ? riskQty(i) * (i.totalInventoryValue / i.availableQty) : 0)
    const extra: Pick<FilterCtx, 'twinOf' | 'riskOf'> = { twinOf, riskOf: (i) => (riskQty(i) > 0 ? 'y' : null) }
    return { cover, twinOf, riskValue, extra }
}

const matchesSearch = (i: InventoryItem, q: string) =>
    !q || [i.partNo, i.partDescription, i.lotBatchNo, i.locationNo, i.site].some((v) => v.toLowerCase().includes(q))

function SectionTitle({ children, hint, icon }: { children: string; hint?: string; icon: ReactNode }) {
    return (
        <div className="mb-4 mt-10 flex items-center gap-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent/10 text-accent">{icon}</span>
            <div>
                <h2 className="text-base font-semibold tracking-tight text-ink">{children}</h2>
                {hint && <p className="text-xs text-ink-soft">{hint}</p>}
            </div>
            <div className="ml-4 h-px flex-1 bg-line" />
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
    const [notified, setNotified] = useState<Map<string, Date>>(new Map())
    const [toasts, setToasts] = useState<Toast[]>([])
    const sendNotice = (key: string, manager: string, message: string) => {
        setNotified((m) => new Map(m).set(key, new Date()))
        const id = Date.now() + Math.random()
        setToasts((t) => [...t, { id, title: `Notification sent to ${manager}`, message }])
        setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 5000)
    }
    const notify = (line: InventoryItem) =>
        sendNotice(lineKey(line), line.salesManager, `Rescue alert · ${line.partDescription} · Lot ${line.lotBatchNo || '—'} · ${line.site}`)
    const notifyReorder = (p: PartReorder) =>
        sendNotice(`reorder|${p.partNo}`, p.salesManager, `Reorder alert · ${p.description} · order at least ${fmtNumber(p.shortfall)}`)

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
    const abc = useMemo(() => unitCostABC(applyFilters(liveItems, filters, ['abc', 'reorder', 'part'])), [liveItems, filters])
    const abcMap = useMemo(() => {
        const m = new Map<string, string>()
        abc.forEach((cat) => cat.parts.forEach((p) => m.set(p.partNo, cat.key)))
        return m
    }, [abc])
    const abcOf = (partNo: string) => abcMap.get(partNo)
    const abcCat = abc.find((cat) => cat.key === filters.abc)

    // Reorder status per part: total available (all sites) vs AMS × Lead Time + Safety Stock
    const reorderAll = useMemo(() => reorderIndex(liveItems), [liveItems])
    const reorderMap = useMemo(() => new Map(reorderAll.map((p) => [p.partNo, p.status as string])), [reorderAll])
    const reorderOf = (partNo: string) => reorderMap.get(partNo)

    // Twin Lens + Expiry-at-Risk
    const twin = useMemo(() => twinContext(liveItems), [liveItems])

    // Each chart ignores its own filter so it keeps showing every slice (selected one highlighted)
    const view = (skip?: FilterKey) => applyFilters(liveItems, filters, skip, abcOf, reorderOf, twin.extra)
    // eslint-disable-next-line react-hooks/exhaustive-deps
    const all = useMemo(() => applyFilters(liveItems, filters, undefined, abcOf, reorderOf, twin.extra), [liveItems, filters, abcMap, reorderMap, twin])
    const atRiskValue = useMemo(() => all.reduce((s, i) => s + twin.riskValue(i), 0), [all, twin])
    const avail = useMemo(() => availability(applyFilters(liveItems, filters, ['twin', 'risk', 'part'], abcOf, reorderOf)), [liveItems, filters, abcMap, reorderMap])
    const kpis = useMemo(() => computeKpis(all), [all])
    const fileKpis = useMemo(() => computeKpis(items), [items])

    // Parts in view (status is still measured on all sites), for the reorder pie / list / KPI
    // eslint-disable-next-line react-hooks/exhaustive-deps
    const reorderView = useMemo(() => {
        const inView = new Set(applyFilters(liveItems, filters, ['reorder', 'part'], abcOf, reorderOf, twin.extra).map((i) => i.partNo))
        return reorderAll.filter((p) => inView.has(p.partNo))
    }, [liveItems, filters, reorderAll, abcMap])
    const underReorder = reorderView.filter((p) => p.status === 'below-safety' || p.status === 'reorder').length

    const sites = useMemo(() => [...new Set(items.map((i) => i.site))].sort(), [items])
    const managerOptions = useMemo(() => managers(items), [items])
    const scoped = useMemo(() => applyFilters(liveItems, { manager: filters.manager }), [liveItems, filters.manager])
    const parts = useMemo(() => partIndex(scoped), [scoped])
    const partLines = useMemo(() => (filters.part ? liveItems.filter((i) => i.partNo === filters.part) : []), [liveItems, filters.part])
    const siteColor = (k: string) => c.categorical[Math.max(0, sites.indexOf(k)) % c.categorical.length]
    const asOf = useMemo(() => {
        const t = Math.max(0, ...items.map((i) => i.lastActivityDate?.getTime() ?? 0))
        return t ? new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).format(t) : null
    }, [items])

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
        exportLines(applyFilters(items, filters, undefined, abcOf, reorderOf, twinContext(items).extra).filter((i) => matchesSearch(i, q)))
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
        <div className="mx-auto max-w-[1360px] px-6 pb-10 pt-4">
            <Toasts toasts={toasts} onDismiss={(id) => setToasts((t) => t.filter((x) => x.id !== id))} />
            {/* ---- title + toolbar ---- */}
            <header className="mb-3 space-y-2.5">
                <div className="flex flex-wrap items-end justify-between gap-3">
                    <div>
                        <h1 className="text-xl font-semibold tracking-tight text-ink">Inventory Overview</h1>
                        <p className="mt-0.5 text-xs text-ink-soft">
                            {fmtNumber(fileKpis.parts)} parts · {fmtNumber(fileKpis.batches)} batches · {sites.join(' · ')}
                            {asOf && <> · last activity {asOf}</>}
                        </p>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-ink-soft">
                        <span className="flex items-center gap-1.5"><FileSpreadsheet size={13} /> {source}</span>
                        <DataCheck report={report} source={source} />
                    </div>
                </div>
                <div className="card flex flex-wrap items-center justify-between gap-3 p-2">
                    <PartSearch parts={parts} selected={filters.part} onSelect={setFilter('part')} />
                    <div className="hidden min-w-0 flex-1 justify-center xl:flex">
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

            {filters.part && (
                <PartPanel lines={partLines} reorder={reorderAll.find((p) => p.partNo === filters.part)} onClose={() => removeFilter('part')} />
            )}

            {/* ---- at a glance: 4 cards + 6 tiles ---- */}
            <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <KpiCard label="Available Stock Value" value={kpis.totalValue} format={kpiMoney}
                    sub={`${fmtNumber(Math.round(kpis.totalAvailable))} units · ${fmtNumber(kpis.batches)} batches`}
                    icon={<Banknote size={17} />} />
                <KpiCard label="Expiry-at-Risk" value={atRiskValue} format={kpiMoney} tone="danger"
                    sub={kpis.expiredValue > 0 ? `+ ${fmtCurrency(kpis.expiredValue)} already expired · click to view` : 'Stock that will expire at current sales rate · click to view'}
                    icon={<ShieldAlert size={17} />}
                    share={kpis.totalValue ? atRiskValue / kpis.totalValue : 0} shareLabel={`${pct(atRiskValue, kpis.totalValue)} of stock value`}
                    onClick={() => toggle('risk')('y')} active={filters.risk === 'y'} />
                <KpiCard label="Availability" value={avail.pct * 100} format={(n) => `${n.toFixed(1)}%`} tone="default"
                    sub={`${fmtNumber(avail.inStock)} of ${fmtNumber(avail.key)} selling products in stock`}
                    icon={<PackageCheck size={17} />}
                    share={avail.pct} shareLabel={avail.outOfStock ? `${fmtNumber(avail.outOfStock)} out of stock` : 'none out of stock'} />
                <KpiCard label="Parts to Reorder" value={underReorder} format={(n) => fmtNumber(Math.round(n))} tone="info"
                    sub="Available below AMS × lead time + safety stock" icon={<PackageSearch size={17} />}
                    share={reorderView.length ? underReorder / reorderView.length : 0} shareLabel={`${pct(underReorder, reorderView.length)} of ${fmtNumber(reorderView.length)} parts`}
                    onClick={() => toggle('reorder')('under')} active={filters.reorder === 'under'} />
            </section>

            <section className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-2 xl:grid-cols-3">
                <DonutCard title="Value by Site" subtitle="Share of available value" slices={bySite(view('site'))}
                    colorOf={siteColor} selected={filters.site} onSelect={toggle('site')} />
                <TwinLensTile summary={summarizeTwin(view('twin'), twin.twinOf, twin.riskValue)} selected={filters.twin} onSelect={toggle('twin')} />
                <DonutCard title="Time to Expiry" subtitle="Share of available value"
                    slices={byExpiry(view('expiry'))} colorOf={(k) => c.expiry[k]}
                    selected={filters.expiry !== 'le90' ? filters.expiry : undefined} onSelect={toggle('expiry')} />
                <DonutCard title="Unit Cost Categories" subtitle="A top 20% · B next 30% · C rest — by unit cost"
                    slices={abc.map((cat) => ({ key: cat.key, label: `${cat.key} · ${cat.key === 'A' ? 'top 20%' : cat.key === 'B' ? 'next 30%' : 'rest 50%'}`, value: cat.value, count: cat.parts.length }))}
                    colorOf={(k) => c.abc[k]} selected={filters.abc} onSelect={toggle('abc')} countLabel="part" />
                <DonutCard title="Reorder Status" subtitle="Parts by available vs reorder level"
                    slices={byReorder(reorderView)} colorOf={(k) => c.reorder[k]}
                    selected={filters.reorder !== 'under' ? filters.reorder : undefined} onSelect={toggle('reorder')}
                    centerLabel="Parts" valueFormat={(n) => `${fmtNumber(n)} part${n === 1 ? '' : 's'}`} centerFormat={(n) => fmtNumber(Math.round(n))} />
                <ExpiryAlerts lines={view('risk')} riskValue={twin.riskValue} onOpenPart={openPart}
                    onViewAll={() => {
                        setFilter('risk')('y')
                        setTimeout(() => document.getElementById('detail-table')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50)
                    }} />
            </section>

            {filters.twin && (
                <section className="mt-4">
                    <TwinRows cellKey={filters.twin as TwinCell} lines={view('twin').filter((i) => twin.twinOf(i) === filters.twin)}
                        abcOf={abcOf} coverOf={(p) => twin.cover.get(p)} riskValue={twin.riskValue}
                        onOpenPart={openPart} onClose={() => removeFilter('twin')} notified={notified} onNotify={notify} />
                </section>
            )}
            {abcCat && (
                <section className="mt-4">
                    <CategoryRows cat={abcCat} selectedPart={filters.part} onOpenPart={openPart} onClose={() => removeFilter('abc')} />
                </section>
            )}
            {filters.reorder && (
                <section className="mt-4">
                    <ReorderRows status={filters.reorder as ReorderStatus | 'under'} parts={reorderView} selectedPart={filters.part}
                        onOpenPart={openPart} onClose={() => removeFilter('reorder')} notified={notified} onNotify={notifyReorder} />
                </section>
            )}

            <SectionTitle icon={<CalendarClock size={16} />} hint="Shelf life measured from receipt date to expiry date">Expiry &amp; Batches</SectionTitle>
            <ExpiryTimeline items={view('month')} selected={filters.month} onSelect={toggle('month')} />
            <section className="mt-4">
                <BatchWatchlist items={all} onOpenBatch={openBatch} />
            </section>

            <SectionTitle icon={<Table2 size={16} />} hint="Every line behind the charts above">Stock Line Details</SectionTitle>
            <DetailTable items={all} search={search} onSearch={setSearch} onExport={doExport} filtered={filtered} />

            <footer className="mt-10 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4 text-[11px] text-ink-soft">
                <span className="flex items-center gap-1.5"><LayoutDashboard size={12} /> Divasa Inventory Analytics</span>
                <span>Source: {source}{asOf ? ` · last activity ${asOf}` : ''} · values = available qty × unit cost (LKR) · Fast = ≤ 6 months of stock cover</span>
            </footer>
        </div>
    )
}
