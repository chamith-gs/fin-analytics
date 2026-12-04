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
    return theme === 'dark'
        ? {
            accent: '#2DD4BF', accentFill: '#2DD4BF', second: '#E76624',
            grid: '#2A313D', axis: '#94A0B2', ink: '#ECF0F5', surface: '#151920', line: '#2A313D',
            status: { critical: '#EB6263', serious: '#F18A59', warning: '#FBB315', good: '#53C556', neutral: '#64748B' },
        }
        : {
            accent: '#0D9488', accentFill: '#0D9488', second: '#F47230',
            grid: '#E7EBF0', axis: '#64748B', ink: '#0F172A', surface: '#FFFFFF', line: '#E2E8F0',
            status: { critical: '#DC3C3D', serious: '#F18A59', warning: '#F2A600', good: '#0AAC23', neutral: '#94A3B8' },
        }
}
