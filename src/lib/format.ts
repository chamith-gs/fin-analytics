export const fmtCurrency = (n: number, currency = 'LKR') =>
    n === 0
        ? '—'
        : new Intl.NumberFormat('en-LK', {
            style: 'currency',
            currency,
            maximumFractionDigits: 0,
        }).format(n)

export const fmtNumber = (n: number) =>
    new Intl.NumberFormat('en-LK').format(n)

export const fmtDate = (d: Date | null) =>
    d ? new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium' }).format(d) : '—'

export const fmtDateShort = (d: Date | null) =>
    d ? new Intl.DateTimeFormat('en-GB', { month: 'short', year: 'numeric' }).format(d) : '—'
/** 1.2M / 845K style, for axes and labels */
export const fmtCompact = (n: number, digits = 1) =>
    new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: digits }).format(n)
