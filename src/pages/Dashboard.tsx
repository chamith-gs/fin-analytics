import { useEffect, useMemo, useState } from 'react'
import { Banknote, Boxes, LockKeyhole, Clock } from 'lucide-react'
import type { InventoryItem } from '@/types/inventory'
import { computeKpis } from '@/lib/metrics'
import { fmtCurrency, fmtNumber } from '@/lib/format'
import { loadMock } from '@/lib/excelLoader'
import { KpiCard } from '@/components/KpiCard'
import { ValueBySiteChart } from '@/components/ValueBySiteChart'
import { FileUpload } from '@/components/FileUpload'

export default function Dashboard() {
    const [items, setItems] = useState<InventoryItem[]>([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        loadMock()
            .then(setItems)
            .finally(() => setLoading(false))
    }, [])

    const kpis = useMemo(() => computeKpis(items), [items])

    if (loading) {
        return <div className="flex h-full items-center justify-center text-ink-soft">Loading…</div>
    }

    return (
        <div className="mx-auto max-w-7xl px-6 py-8">
            <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-semibold text-ink">Inventory Overview</h1>
                    <p className="text-sm text-ink-soft">
                        {fmtNumber(items.length)} items · {fmtCurrency(kpis.totalValue)} total value
                    </p>
                </div>
                <div className="w-full max-w-md">
                    <FileUpload onLoad={setItems} />
                </div>
            </header>

            <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <KpiCard
                    label="Total Inventory Value"
                    value={fmtCurrency(kpis.totalValue)}
                    sub="LKR · all sites"
                    icon={<Banknote size={16} />}
                />
                <KpiCard
                    label="On-Hand Units"
                    value={fmtNumber(kpis.totalOnHand)}
                    sub="across all items"
                    icon={<Boxes size={16} />}
                />
                <KpiCard
                    label="Reserved Units"
                    value={fmtNumber(kpis.totalReserved)}
                    sub={`${((kpis.totalReserved / Math.max(kpis.totalOnHand, 1)) * 100).toFixed(1)}% of on-hand`}
                    icon={<LockKeyhole size={16} />}
                />
                <KpiCard
                    label="Expiring ≤ 90 days"
                    value={fmtNumber(kpis.expiring90Count)}
                    sub={`${fmtCurrency(kpis.expiring90Value)} at risk`}
                    icon={<Clock size={16} />}
                    tone="warn"
                />
            </section>

            <section className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
                <ValueBySiteChart items={items} />
                <div className="rounded-xl border border-line bg-white p-5 shadow-sm">
                    <h3 className="text-sm font-semibold text-ink">Next up</h3>
                    <p className="mt-1 text-xs text-ink-soft">
                        Expiry radar · Dead stock · Reserved/available split · Count variance — being built in
                        the next step.
                    </p>
                </div>
            </section>
        </div>
    )
}