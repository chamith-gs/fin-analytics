import { Upload } from 'lucide-react'
import { useRef } from 'react'
import { parseInventoryFile } from '@/lib/excelLoader'
import type { InventoryItem } from '@/types/inventory'

export function FileUpload({ onLoad }: { onLoad: (items: InventoryItem[], name: string) => void }) {
    const inputRef = useRef<HTMLInputElement>(null)

    async function handleFile(file: File) {
        try {
            onLoad(await parseInventoryFile(file), file.name)
        } catch (e) {
            console.error(e)
            alert('Could not parse the file. Please check the Excel format.')
        }
    }

    return (
        <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
                e.preventDefault()
                const f = e.dataTransfer.files?.[0]
                if (f) handleFile(f)
            }}
        >
            <button
                onClick={() => inputRef.current?.click()}
                className="flex items-center gap-2 rounded-lg border border-dashed border-line bg-surface px-3 py-2 text-xs font-medium text-ink-soft transition hover:border-accent hover:text-accent"
            >
                <Upload size={14} />
                Upload Excel
            </button>
            <input
                ref={inputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                className="hidden"
                onChange={(e) => {
                    const f = e.target.files?.[0]
                    if (f) handleFile(f)
                    e.target.value = ''
                }}
            />
        </div>
    )
}
