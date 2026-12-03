import { Upload } from 'lucide-react'
import { useRef } from 'react'
import { parseInventoryFile } from '@/lib/excelLoader'
import type { InventoryItem } from '@/types/inventory'

export function FileUpload({ onLoad }: { onLoad: (items: InventoryItem[]) => void }) {
    const inputRef = useRef<HTMLInputElement>(null)

    async function handleFile(file: File) {
        try {
            const items = await parseInventoryFile(file)
            onLoad(items)
        } catch (e) {
            console.error(e)
            alert('Could not parse the file. Please check the Excel format.')
        }
    }

    return (
        <div
            className="rounded-xl border border-line bg-white p-4 shadow-sm"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
                e.preventDefault()
                const f = e.dataTransfer.files?.[0]
                if (f) handleFile(f)
            }}
        >
            <button
                onClick={() => inputRef.current?.click()}
                className="flex w-full items-center justify-center gap-2 rounded-lg border-2 border-dashed border-line px-4 py-6 text-sm font-medium text-ink-soft transition hover:border-accent hover:text-accent"
            >
                <Upload size={16} />
                Upload Excel (.xlsx) or drag &amp; drop
            </button>
            <input
                ref={inputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                className="hidden"
                onChange={(e) => {
                    const f = e.target.files?.[0]
                    if (f) handleFile(f)
                }}
            />
        </div>
    )
}