import { useCallback, useEffect, useState } from 'react'
import { Moon, Sun, Pause, Play } from 'lucide-react'
import Dashboard from '@/pages/Dashboard'
import logoLight from '@/assets/divasa-logo.png'
import logoDark from '@/assets/divasa-logo-dark.png'
import { ThemeProvider, useTheme } from '@/hooks/useTheme'

function useSecondsSince(d: Date) {
    const [now, setNow] = useState(Date.now())
    useEffect(() => {
        const id = window.setInterval(() => setNow(Date.now()), 5000)
        return () => window.clearInterval(id)
    }, [])
    return Math.max(0, Math.round((now - d.getTime()) / 1000))
}

function LiveBadge({ live, lastUpdate }: { live: boolean; lastUpdate: Date }) {
    const secs = useSecondsSince(lastUpdate)
    return (
        <div className="flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-xs">
            <span className="relative flex h-2 w-2">
                {live && <span className="absolute inline-flex h-full w-full animate-ping2 rounded-full bg-up" />}
                <span className={`relative inline-flex h-2 w-2 rounded-full ${live ? 'bg-up' : 'bg-ink-soft'}`} />
            </span>
            <span className={`font-semibold ${live ? 'text-up' : 'text-ink-soft'}`}>{live ? 'LIVE' : 'PAUSED'}</span>
            <span className="tabular hidden text-ink-soft sm:inline">· updated {secs < 60 ? `${secs}s` : `${Math.floor(secs / 60)}m`} ago</span>
        </div>
    )
}

function Shell() {
    const { theme, toggle } = useTheme()
    const [live, setLive] = useState(true)
    const [lastUpdate, setLastUpdate] = useState(() => new Date())
    const onTick = useCallback((d: Date) => setLastUpdate(d), [])

    const iconBtn = 'flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-surface text-ink-soft transition hover:text-accent'

    return (
        <div className="min-h-full">
            <nav className="sticky top-0 z-10 border-b border-line bg-surface/85 backdrop-blur">
                <div className="h-0.5 bg-gradient-to-r from-[#E4313F] via-[#E4313F]/70 to-transparent" />
                <div className="mx-auto flex max-w-[1360px] items-center justify-between px-6 py-2.5">
                    <div className="flex items-center gap-3">
                        <img src={theme === 'dark' ? logoDark : logoLight} alt="Divasa" className="h-7 w-auto" />
                        <span className="hidden border-l border-line pl-3 text-xs font-medium text-ink-soft sm:inline">Inventory Analytics</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <LiveBadge live={live} lastUpdate={lastUpdate} />
                        <button className={iconBtn} onClick={() => setLive((l) => !l)}
                            title={live ? 'Pause live feed (shows exact figures from the file)' : 'Resume live feed'}
                            aria-label={live ? 'Pause live feed' : 'Resume live feed'}>
                            {live ? <Pause size={15} /> : <Play size={15} />}
                        </button>
                        <button className={iconBtn} onClick={toggle}
                            title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
                            aria-label="Toggle theme">
                            {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
                        </button>
                    </div>
                </div>
            </nav>
            <Dashboard live={live} onTick={onTick} />
        </div>
    )
}

export default function App() {
    return (
        <ThemeProvider>
            <Shell />
        </ThemeProvider>
    )
}
