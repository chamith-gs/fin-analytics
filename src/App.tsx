import Dashboard from '@/pages/Dashboard'

export default function App() {
    return (
        <div className="min-h-full">
            <nav className="border-b border-line bg-white">
                <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-3">
                    <div className="flex items-center gap-2">
                        <div className="h-6 w-6 rounded bg-accent" />
                        <span className="text-sm font-semibold text-ink">Fin Analytics</span>
                    </div>
                    <span className="text-xs text-ink-soft">Inventory</span>
                </div>
            </nav>
            <Dashboard />
        </div>
    )
}