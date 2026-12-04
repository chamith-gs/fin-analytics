import { useEffect, useRef, useState } from 'react'
import type { InventoryItem } from '@/types/inventory'

/**
 * Demo "live feed" simulation.
 *
 * Never touches the source data: it keeps a small, mean-reverting drift per item
 * and returns a *copy* of the items with quantities/values nudged by that drift.
 * All KPIs and charts are derived from the returned copy, so every number on
 * screen stays consistent with every other number.
 */

const TICK_MIN_MS = 3500   // slow, calm updates
const TICK_MAX_MS = 5500
const MAX_DRIFT = 0.012    // an item never strays more than ±1.2 % from its real value
const STEP = 0.0035        // typical per-tick move
const ACTIVE_SHARE = 0.4   // ~40 % of items move on any given tick
const VALUE_DRIFT = 0.004  // small valuation wobble (±0.4 %) so small-qty lines still breathe

function randn() {
    // Box–Muller
    const u = 1 - Math.random()
    const v = Math.random()
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
}

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n))

function nextDrift(d: number) {
    if (Math.random() > ACTIVE_SHARE) return d
    // pull back towards 0 so values hover around the real figure instead of wandering off
    return clamp(d * 0.85 + randn() * STEP, -MAX_DRIFT, MAX_DRIFT)
}

function applyDrift(items: InventoryItem[], qty: Float64Array, res: Float64Array, val: Float64Array): InventoryItem[] {
    return items.map((it, i) => {
        if (it.onHandQty <= 0) return it
        const onHand = Math.max(0, Math.round(it.onHandQty * (1 + qty[i])))
        const reserved = clamp(Math.round(it.reservedQty * (1 + res[i])), 0, onHand)
        const ratio = onHand / it.onHandQty
        return {
            ...it,
            onHandQty: onHand,
            reservedQty: reserved,
            availableQty: Math.max(0, onHand - reserved),
            totalInventoryValue: it.totalInventoryValue * ratio * (1 + val[i]),
        }
    })
}

export function useLiveItems(items: InventoryItem[], enabled: boolean) {
    const qty = useRef(new Float64Array(0))
    const res = useRef(new Float64Array(0))
    const val = useRef(new Float64Array(0))
    const [live, setLive] = useState(items)
    const [tick, setTick] = useState(0)
    const [lastUpdate, setLastUpdate] = useState(() => new Date())

    // New source data → reset drift
    useEffect(() => {
        qty.current = new Float64Array(items.length)
        res.current = new Float64Array(items.length)
        val.current = new Float64Array(items.length)
        setLive(items)
        setLastUpdate(new Date())
    }, [items])

    useEffect(() => {
        if (!enabled) {
            setLive(items)
            return
        }
        let timer: number
        const schedule = () => {
            timer = window.setTimeout(() => {
                for (let i = 0; i < qty.current.length; i++) {
                    qty.current[i] = nextDrift(qty.current[i])
                    res.current[i] = nextDrift(res.current[i])
                    val.current[i] = clamp(nextDrift(val.current[i]), -VALUE_DRIFT, VALUE_DRIFT)
                }
                setLive(applyDrift(items, qty.current, res.current, val.current))
                setTick((t) => t + 1)
                setLastUpdate(new Date())
                schedule()
            }, TICK_MIN_MS + Math.random() * (TICK_MAX_MS - TICK_MIN_MS))
        }
        schedule()
        return () => window.clearTimeout(timer)
    }, [items, enabled])

    return { liveItems: live, tick, lastUpdate }
}

/** Back-filled history so the trend chart looks populated the moment it opens. */
export function seedHistory(current: number, points: number, spacingMs: number) {
    const out: { t: number; value: number }[] = []
    let v = current
    const now = Date.now()
    for (let i = 0; i < points; i++) {
        out.unshift({ t: now - i * spacingMs, value: v })
        v = v * (1 + randn() * 0.0006) + (current - v) * 0.15
    }
    return out
}
