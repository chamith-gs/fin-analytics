import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'

type Theme = 'light' | 'dark'
const KEY = 'fin-analytics-theme'

function initialTheme(): Theme {
    try {
        const saved = localStorage.getItem(KEY)
        if (saved === 'light' || saved === 'dark') return saved
    } catch { /* storage unavailable */ }
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

const Ctx = createContext<{ theme: Theme; toggle: () => void }>({ theme: 'light', toggle: () => {} })

export function ThemeProvider({ children }: { children: ReactNode }) {
    const [theme, setTheme] = useState<Theme>(initialTheme)

    useEffect(() => {
        document.documentElement.classList.toggle('dark', theme === 'dark')
        try { localStorage.setItem(KEY, theme) } catch { /* ignore */ }
    }, [theme])

    return (
        <Ctx.Provider value={{ theme, toggle: () => setTheme((t) => (t === 'dark' ? 'light' : 'dark')) }}>
            {children}
        </Ctx.Provider>
    )
}

export const useTheme = () => useContext(Ctx)

/** Hex colours for charts (Recharts needs real colours, not CSS classes). */
export function useChartColors() {
    const { theme } = useTheme()
    const dark = theme === 'dark'
    const base = dark
        ? { accent: '#2DD4BF', second: '#E76624', grid: '#2A313D', axis: '#94A0B2', ink: '#ECF0F5', surface: '#151920', line: '#2A313D' }
        : { accent: '#0D9488', second: '#F47230', grid: '#E7EBF0', axis: '#64748B', ink: '#0F172A', surface: '#FFFFFF', line: '#E2E8F0' }
    // urgency ramp: red → orange → amber → greens → neutral
    const urgency = dark
        ? { expired: '#EB6263', '0-30': '#F18A59', '31-90': '#FBB315', '91-180': '#A3D977', '181-365': '#53C556', '>365': '#1E9E5A', none: '#64748B' }
        : { expired: '#DC3C3D', '0-30': '#F18A59', '31-90': '#F2A600', '91-180': '#8CC63F', '181-365': '#2EA84A', '>365': '#0F7A3E', none: '#A3AEBD' }
    return {
        ...base,
        categorical: dark
            ? ['#338CED', '#E76624', '#00A888', '#D28E05', '#E24D8B', '#0AAC23', '#9887EF', '#EB6263']
            : ['#257DE0', '#F47230', '#00B894', '#F2A600', '#EE7FAC', '#008A17', '#6A4CE2', '#EC4647'],
        expiry: urgency as Record<string, string>,
        reorder: (dark
            ? { 'below-safety': '#EB6263', reorder: '#FBB315', ok: '#53C556', 'no-data': '#64748B' }
            : { 'below-safety': '#DC3C3D', reorder: '#F2A600', ok: '#0AAC23', 'no-data': '#A3AEBD' }) as Record<string, string>,
        // ordinal violet ramp for unit-cost categories (A = strongest)
        abc: (dark ? { A: '#B3A6F5', B: '#8775EC', C: '#5A45C4' } : { A: '#4F35C9', B: '#7F6BE6', C: '#B7AAF5' }) as Record<string, string>,
        life: {
            expired: urgency.expired, '<25': urgency['0-30'], '25-50': urgency['31-90'],
            '50-75': urgency['181-365'], '>75': urgency['>365'], unknown: urgency.none,
        } as Record<string, string>,
        status: (dark
            ? { Active: '#2DD4BF', 'Slow moving': '#94A0B2', Restricted: '#E76624', Frozen: '#338CED' }
            : { Active: '#0D9488', 'Slow moving': '#94A3B8', Restricted: '#F47230', Frozen: '#257DE0' }) as Record<string, string>,
    }
}
