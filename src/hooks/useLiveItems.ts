import { useEffect, useRef, useState } from 'react'
import type { InventoryItem } from '@/types/inventory'

/**
 * Demo "live feed" — realistic warehouse movements.
 *
 * Every 15–25 s ONE stock line gets a goods receipt or issue, sized to that
 * line's scale (a 2,000-unit line moves by 100s, a 250-unit line by 10s,
 * single items never move). Lines are pulled back towards their real quantity,
 * so the dashboard never strays far from the file. The source data is never
 * modified — movements are applied to an in-memory copy.
 */

const TICK_MIN_MS = 15_000
const TICK_MAX_MS = 25_000
const MIN_QTY_TO_MOVE = 20     // lines smaller than this never move
const MAX_STEP_SHARE = 0.08    // a single movement is at most ~8 % of the line
const BAND = 0.12              // a line stays within ±12 % of its real quantity

export interface Movement {
    kind: 'Received' | 'Issued'
    qty: number
    item: InventoryItem
    at: Date
}

/** 10, 100, 1000 … pack size that fits the line */
function packSize(qty: number) {
    return Math.max(1, Math.pow(10, Math.floor(Math.log10(qty)) - 1))
}

function pickLine(items: InventoryItem[]): number {
    const candidates = items.map((it, i) => ({ i, w: it.onHandQty >= MIN_QTY_TO_MOVE ? Math.sqrt(it.onHandQty) : 0 }))
    const total = candidates.reduce((s, c) => s + c.w, 0)
    if (!total) return -1
    let r = Math.random() * total
    for (const c of candidates) { r -= c.w; if (r <= 0) return c.i }
    return candidates[candidates.length - 1].i
}

export function useLiveItems(items: InventoryItem[], enabled: boolean) {
    const qtyRef = useRef<number[]>([])
    const [live, setLive] = useState(items)
    const [lastMove, setLastMove] = useState<Movement | null>(null)
    const [lastUpdate, setLastUpdate] = useState(() => new Date())

    useEffect(() => {
        qtyRef.current = items.map((i) => i.onHandQty)
        setLive(items)
        setLastMove(null)
    }, [items])

    useEffect(() => {
        if (!enabled) {
            qtyRef.current = items.map((i) => i.onHandQty)
            setLive(items)
            return
        }
        let timer: number
        const schedule = (delay: number) => {
            timer = window.setTimeout(() => {
                const i = pickLine(items)
                if (i >= 0) {
                    const base = items[i]
                    const cur = qtyRef.current[i]
                    const pack = packSize(base.onHandQty)
                    const maxPacks = Math.max(1, Math.floor((base.onHandQty * MAX_STEP_SHARE) / pack))
                    const qty = pack * (1 + Math.floor(Math.random() * maxPacks))
                    const ratio = cur / base.onHandQty
                    // lean back towards the real figure
                    const issue = ratio > 1 + BAND / 2 ? true : ratio < 1 - BAND / 2 ? false : Math.random() < 0.55
                    const next = Math.round(Math.min(base.onHandQty * (1 + BAND),
                        Math.max(base.onHandQty * (1 - BAND), cur + (issue ? -qty : qty))))
                    const moved = Math.abs(next - cur)
                    if (moved > 0) {
                        qtyRef.current[i] = next
                        const nextItems = items.map((it, j) => {
                            const q = qtyRef.current[j]
                            if (q === it.onHandQty) return it
                            const reserved = Math.min(it.reservedQty, q)
                            return { ...it, onHandQty: q, reservedQty: reserved, availableQty: Math.max(0, q - reserved),
                                totalInventoryValue: it.totalInventoryValue * (q / it.onHandQty) }
                        })
                        setLive(nextItems)
                        const now = new Date()
                        setLastMove({ kind: next < cur ? 'Issued' : 'Received', qty: moved, item: base, at: now })
                        setLastUpdate(now)
                    }
                }
                schedule(TICK_MIN_MS + Math.random() * (TICK_MAX_MS - TICK_MIN_MS))
            }, delay)
        }
        schedule(6000 + Math.random() * 4000) // first movement shortly after opening
        return () => window.clearTimeout(timer)
    }, [items, enabled])

    return { liveItems: live, lastMove, lastUpdate }
}
