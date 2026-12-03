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