import React, { useMemo, useState } from 'react'
import { ArrowUpDown, ArrowUp, ArrowDown, Pin } from 'lucide-react'

const COLUMNS = [
  { key: 'char', label: 'Character', align: 'left' },
  { key: 'freq', label: 'Freq', align: 'right' },
  { key: 'asciiBinary', label: 'ASCII (8-bit)', align: 'left' },
  { key: 'code', label: 'Huffman Code', align: 'left' },
  { key: 'bitLength', label: 'Len', align: 'right' },
]

export default function CodeTable({
  codeTable = [],
  totalChars = 0,
  hoveredChar = null,
  pinnedChar = null,
  onHoverChar,
  onSelectChar,
}) {
  const [sortKey, setSortKey] = useState('freq')
  const [sortDir, setSortDir] = useState('desc')

  const handleSort = (key) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortKey(key)
      setSortDir(key === 'freq' ? 'desc' : 'asc')
    }
  }

  const sortedRows = useMemo(() => {
    const copy = [...codeTable]
    copy.sort((a, b) => {
      let cmp = 0
      if (sortKey === 'char') {
        cmp = a.char.localeCompare(b.char)
      } else if (sortKey === 'freq') {
        cmp = a.freq - b.freq
      } else if (sortKey === 'asciiBinary') {
        cmp = a.asciiBinary.localeCompare(b.asciiBinary)
      } else if (sortKey === 'code') {
        cmp = a.code.length - b.code.length || a.code.localeCompare(b.code)
      } else if (sortKey === 'bitLength') {
        cmp = a.bitLength - b.bitLength
      }
      return sortDir === 'asc' ? cmp : -cmp
    })
    return copy
  }, [codeTable, sortKey, sortDir])

  return (
    <div className="flex flex-col rounded-md border border-[#E2E8F0] dark:border-[#27272A] bg-white dark:bg-[#111113] overflow-hidden">
      <div className="flex items-center justify-between h-9 px-3 border-b border-[#E2E8F0] dark:border-[#27272A] bg-[#F8FAFC] dark:bg-[#18181B]">
        <h2 className="text-xs font-semibold tracking-tight text-zinc-800 dark:text-zinc-200">
          Frequency &amp; Prefix-Free Code Table
        </h2>
        <span className="font-mono tabular-nums text-[11px] text-zinc-500 dark:text-zinc-400">
          {codeTable.length} {codeTable.length === 1 ? 'symbol' : 'symbols'}
        </span>
      </div>

      {sortedRows.length === 0 ? (
        <div className="px-3 py-8 text-center font-mono text-xs text-zinc-500 dark:text-zinc-500">
          No symbols to display.
        </div>
      ) : (
        <div className="overflow-x-auto max-h-[372px] overflow-y-auto">
          <table className="w-full text-left border-collapse">
            <thead className="sticky top-0 z-10 bg-[#F8FAFC] dark:bg-[#18181B] border-b border-[#E2E8F0] dark:border-[#27272A] text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              <tr className="h-8">
                {COLUMNS.map((col) => {
                  const isActive = sortKey === col.key
                  return (
                    <th
                      key={col.key}
                      onClick={() => handleSort(col.key)}
                      className={`px-3 py-1.5 cursor-pointer select-none hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors ${
                        col.align === 'right' ? 'text-right' : 'text-left'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1">
                        {col.label}
                        {isActive ? (
                          sortDir === 'asc' ? (
                            <ArrowUp className="w-3 h-3 text-[#2563EB] dark:text-[#3B82F6]" />
                          ) : (
                            <ArrowDown className="w-3 h-3 text-[#2563EB] dark:text-[#3B82F6]" />
                          )
                        ) : (
                          <ArrowUpDown className="w-3 h-3 opacity-35" />
                        )}
                      </span>
                    </th>
                  )
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#27272A] text-xs">
              {sortedRows.map((row) => {
                const isHovered = hoveredChar === row.char
                const isPinned = pinnedChar === row.char
                const isActive = isHovered || isPinned
                const pct = totalChars > 0 ? ((row.freq / totalChars) * 100).toFixed(1) : '0.0'

                return (
                  <tr
                    key={row.char}
                    onMouseEnter={() => onHoverChar && onHoverChar(row.char)}
                    onMouseLeave={() => onHoverChar && onHoverChar(null)}
                    onClick={() => onSelectChar && onSelectChar(row.char)}
                    className={`h-9 cursor-pointer transition-colors ${
                      isActive
                        ? 'bg-[#EFF6FF] dark:bg-[#172554]/60'
                        : 'hover:bg-[#F8FAFC] dark:hover:bg-[#18181B]'
                    }`}
                  >
                    {/* Character */}
                    <td className="px-3 py-1.5">
                      <div className="flex items-center gap-2">
                        <span
                          className={`inline-flex items-center justify-center min-w-[24px] h-6 px-1.5 rounded border font-mono text-xs font-semibold ${
                            isActive
                              ? 'border-[#2563EB] bg-[#2563EB] text-white'
                              : 'border-[#E2E8F0] dark:border-[#27272A] bg-[#F8FAFC] dark:bg-[#18181B] text-zinc-900 dark:text-zinc-100'
                          }`}
                        >
                          {row.label}
                        </span>
                        {row.char === ' ' && (
                          <span className="font-mono text-[10px] text-zinc-400 dark:text-zinc-500">
                            SPACE
                          </span>
                        )}
                        {isPinned && (
                          <Pin className="w-3 h-3 text-[#2563EB] dark:text-[#3B82F6] shrink-0" title="Pinned" />
                        )}
                      </div>
                    </td>

                    {/* Frequency */}
                    <td className="px-3 py-1.5 text-right font-mono tabular-nums">
                      <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                        {row.freq}
                      </span>
                      <span className="ml-1.5 text-[11px] text-zinc-400 dark:text-zinc-500">
                        {pct.padStart(4, ' ')}%
                      </span>
                    </td>

                    {/* Standard ASCII */}
                    <td className="px-3 py-1.5 font-mono tabular-nums text-zinc-500 dark:text-zinc-400">
                      {row.asciiBinary}
                    </td>

                    {/* Huffman Code */}
                    <td className="px-3 py-1.5">
                      <span
                        className={`inline-flex items-center px-1.5 py-0.5 rounded font-mono tabular-nums text-xs font-semibold tracking-wider ${
                          isActive
                            ? 'bg-[#2563EB] text-white'
                            : 'bg-[#F8FAFC] dark:bg-[#18181B] text-[#2563EB] dark:text-[#60A5FA] border border-[#E2E8F0] dark:border-[#27272A]'
                        }`}
                      >
                        {row.code}
                      </span>
                    </td>

                    {/* Huffman Bit Length */}
                    <td className="px-3 py-1.5 text-right font-mono tabular-nums text-zinc-700 dark:text-zinc-300">
                      {row.bitLength}b
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
