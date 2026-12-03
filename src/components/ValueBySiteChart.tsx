import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell } from 'recharts'
import type { InventoryItem } from '@/types/inventory'
import { valueBySite } from '@/lib/metrics'
import { fmtCurrency } from '@/lib/format'

const COLORS = ['#0D9488', '#0EA5E9', '#8B5CF6', '#F59E0B', '#EF4444', '#64748B']

export function ValueBySiteChart({ items }: { items: InventoryItem[] }) {
    const data = valueBySite(items)
    return (
        <div className="rounded-xl border border-line bg-white p-5 shadow-sm">
            <div className="mb-4">
                <h3 className="text-sm font-semibold text-ink">Inventory Value by Site</h3>
                <p className="text-xs text-ink-soft">Total value (LKR) across all locations</p>
            </div>
            <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data} margin={{ top: 8, right: 8, bottom: 8, left: 8 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                        <XAxis dataKey="site" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                        <YAxis
                            tick={{ fontSize: 12, fill: '#64748B' }}
                            axisLine={false}
                            tickLine={false}
                            tickFormatter={(v: number) => `${(v / 1_000_000).toFixed(1)}M`}
                        />
                        <Tooltip
                            formatter={(v: number) => [fmtCurrency(v), 'Value']}
                            contentStyle={{ borderRadius: 8, border: '1px solid #E2E8F0', fontSize: 12 }}
                        />
                        <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                            {data.map((_, i) => (
                                <Cell key={i} fill={COLORS[i % COLORS.length]} />
                            ))}
                        </Bar>
                    </BarChart>
                </ResponsiveContainer>
            </div>
        </div>
    )
}