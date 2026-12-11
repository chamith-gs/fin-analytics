import { useState } from 'react'
import { AlertTriangle, CheckCircle2, ClipboardCheck, X } from 'lucide-react'
import type { LoadReport } from '@/lib/excelLoader'
import { fmtCurrency, fmtNumber } from '@/lib/format'

/** Shows exactly what was read from the Excel file, so totals can be reconciled. */
export function DataCheck({ report, source }: { report: LoadReport | null; source: string }) {
    const problem = !!report && (!!report.error || report.missingRequired?.length > 0 || report.badDates > 0)
    const [open, setOpen] = useState(problem)

    return (
        <>
            {problem && !open && (
                <button onClick={() => setOpen(true)}
                    className="flex items-center gap-1.5 rounded-lg bg-down/10 px-2.5 py-1 text-xs font-medium text-down">
                    <AlertTriangle size={13} /> Data problem — view
                </button>
            )}
            <button onClick={() => setOpen((o) => !o)}
                className="flex items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 py-1 text-xs text-ink-soft transition hover:text-accent">
                <ClipboardCheck size={13} /> Data check
            </button>

            {open && (
                <div className="fixed inset-0 z-30 flex items-start justify-center bg-black/40 p-6 pt-20" onClick={() => setOpen(false)}>
                    <div className="card w-full max-w-xl p-6" onClick={(e) => e.stopPropagation()}>
                        <div className="mb-4 flex items-start justify-between">
                            <div>
                                <h3 className="text-base font-semibold text-ink">Data check</h3>
                                <p className="text-xs text-ink-soft">Exact figures read from the file — live movement is not applied here.</p>
                            </div>
                            <button onClick={() => setOpen(false)} className="text-ink-soft hover:text-ink" aria-label="Close"><X size={16} /></button>
                        </div>

                        {!report ? (
                            <Msg bad>
                                No Excel file found in the project root folder, so <b>sample data</b> is shown.
                                Put your .xlsx next to <code>package.json</code> and restart <code>npm run dev</code>.
                                (The GitHub Pages site always shows sample data.)
                            </Msg>
                        ) : (
                            <div className="space-y-3 text-sm">
                                {report.error && <Msg bad>{report.error} {source === 'Sample data' && 'Sample data is shown instead.'}</Msg>}
                                {report.missingRequired?.length > 0 && (
                                    <Msg bad>Columns not found: <b>{report.missingRequired.join(', ')}</b>. Check the header spelling in the file.</Msg>
                                )}
                                {report.badDates > 0 && (
                                    <Msg bad>{fmtNumber(report.badDates)} expiry dates could not be read.</Msg>
                                )}
                                {!report.error && !report.missingRequired?.length && !report.badDates && (
                                    <Msg>File read correctly.</Msg>
                                )}
                                {report.otherFiles?.length > 0 && (
                                    <Msg bad>Other spreadsheets in the root folder were ignored: <b>{report.otherFiles.join(', ')}</b>. Remove them so only the right file is there.</Msg>
                                )}

                                {report.sheet && (
                                    <table className="w-full text-xs">
                                        <tbody className="[&_td]:py-1.5 [&_tr]:border-b [&_tr]:border-line/60">
                                            <Row k="File" v={report.file} />
                                            <Row k="Sheet / header row" v={`${report.sheet} · row ${report.headerRow}`} />
                                            <Row k="Rows read" v={`${fmtNumber(report.rowsLoaded)} loaded · ${fmtNumber(report.rowsSkipped)} skipped (blank or no Part No)`} />
                                            <Row k="Parts / sites" v={`${fmtNumber(report.parts)} parts · ${report.sites.join(', ')}`} />
                                            <Row k="Date format" v={report.dateOrder === 'MDY' ? 'Month/Day/Year' : 'Day/Month/Year'} />
                                            <Row k="No expiry date" v={fmtNumber(report.noExpiry)} />
                                            <Row k="Unit cost = 0" v={fmtNumber(report.zeroCost)} />
                                            <Row k="Reorder columns (AMS, Safety Stock)" v={report.reorderColumns ? 'Found' : 'Not found'} />
                                            <Row k="Blank Lead Time (treated as 0)" v={fmtNumber(report.blankLeadTime ?? 0)} />
                                            <Row k="Σ Available Qty" v={fmtNumber(report.sumAvailable)} strong />
                                            <Row k="Σ Available × Unit Cost (dashboard)" v={fmtCurrency(report.sumComputedValue)} strong />
                                            <Row k="Σ Total Inventory Value (file column)" v={fmtCurrency(report.sumFileValue)} />
                                        </tbody>
                                    </table>
                                )}
                                {report.sheet && Math.abs(report.sumFileValue - report.sumComputedValue) > 1 && (
                                    <p className="text-xs text-ink-soft">
                                        The two value totals differ because the dashboard values <b>available</b> stock only
                                        (Available Qty × Unit Cost), while the file’s value column may include reserved stock.
                                    </p>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            )}
        </>
    )
}

function Msg({ children, bad }: { children: React.ReactNode; bad?: boolean }) {
    const Icon = bad ? AlertTriangle : CheckCircle2
    return (
        <div className={`flex gap-2 rounded-lg px-3 py-2 text-xs ${bad ? 'bg-down/10 text-ink' : 'bg-up/10 text-ink'}`}>
            <Icon size={14} className={`mt-0.5 shrink-0 ${bad ? 'text-down' : 'text-up'}`} />
            <div>{children}</div>
        </div>
    )
}

function Row({ k, v, strong }: { k: string; v: string; strong?: boolean }) {
    return (
        <tr>
            <td className="pr-4 text-ink-soft">{k}</td>
            <td className={`tabular text-right ${strong ? 'font-semibold text-ink' : 'text-ink'}`}>{v}</td>
        </tr>
    )
}
