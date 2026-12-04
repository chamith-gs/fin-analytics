import { useEffect, useRef, useState } from 'react'

/** Smoothly tweens between values and briefly flashes green/red on change. */
export function AnimatedNumber({
    value, format, duration = 1400, className = '',
}: { value: number; format: (n: number) => string; duration?: number; className?: string }) {
    const [shown, setShown] = useState(value)
    const [flash, setFlash] = useState<'up' | 'down' | null>(null)
    const from = useRef(value)
    const raf = useRef<number>()

    useEffect(() => {
        const start = from.current
        if (start === value) return
        setFlash(value > start ? 'up' : 'down')
        const t0 = performance.now()
        const step = (now: number) => {
            const p = Math.min(1, (now - t0) / duration)
            const e = 1 - Math.pow(1 - p, 3)
            const v = start + (value - start) * e
            from.current = v
            setShown(v)
            if (p < 1) raf.current = requestAnimationFrame(step)
        }
        raf.current = requestAnimationFrame(step)
        const clear = window.setTimeout(() => setFlash(null), 1600)
        return () => {
            if (raf.current) cancelAnimationFrame(raf.current)
            window.clearTimeout(clear)
        }
    }, [value, duration])

    const flashCls = flash === 'up' ? 'animate-flashUp' : flash === 'down' ? 'animate-flashDown' : ''
    return (
        <span key={flash ? `${flash}-${value}` : 'idle'} className={`tabular -mx-1 rounded px-1 ${flashCls} ${className}`}>
            {format(shown)}
        </span>
    )
}
