import React, { useMemo, useState } from 'react'
import { Copy, Check } from 'lucide-react'
import { decodeBitstream, formatCharLabel } from '../utils/huffmanEngine'

export default function MetricsPanel({
  huffmanData,
  hoveredChar = null,
  pinnedChar = null,
  onHoverChar,
  onSelectChar,
}) {
  const { isEmpty, isSingleChar, metrics, encodedGroups, encodedBits, finalTree, codeMap } = huffmanData
  const [copied, setCopied] = useState(false)
  const [spacedView, setSpacedView] = useState(true)
  const [decoderInput, setDecoderInput] = useState('')

  const decodeResult = useMemo(
    () => decodeBitstream(decoderInput, finalTree, isSingleChar),
    [decoderInput, finalTree, isSingleChar]
  )

  const handleCopyBits = async () => {
    if (!encodedBits) return
    try {
      await navigator.clipboard.writeText(encodedBits)
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    } catch {
      setCopied(false)
    }
  }

  const savingsPct = metrics.savingsPercent.toFixed(1)
  const ratioStr = metrics.compressionRatio > 0 ? `${metrics.compressionRatio.toFixed(2)}:1` : '—'
  const huffmanBarWidth =
    metrics.asciiBits > 0 ? Math.min(100, (metrics.huffmanBits / metrics.asciiBits) * 100) : 0

  const activeChar = hoveredChar ?? pinnedChar
  const activeEntry = activeChar ? codeMap[activeChar] : null

  return (
    <div className="flex flex-col gap-4">
      {/* Compression Analytics Strip */}
      <div className="rounded-md border border-[#E2E8F0] dark:border-[#27272A] bg-white dark:bg-[#111113] overflow-hidden">
        <div className="flex items-center justify-between h-9 px-3 border-b border-[#E2E8F0] dark:border-[#27272A] bg-[#F8FAFC] dark:bg-[#18181B]">
          <h2 className="text-xs font-semibold tracking-tight text-zinc-800 dark:text-zinc-200">
            Compression Analytics
          </h2>
          {!isEmpty && (
            <span className="font-mono tabular-nums text-[11px] text-zinc-500 dark:text-zinc-400">
              avg {metrics.avgBitsPerChar.toFixed(2)} bits/char
            </span>
          )}
        </div>

        {/* Hairline-divided 3-metric grid */}
        <div className="grid grid-cols-3 divide-x divide-[#E2E8F0] dark:divide-[#27272A]">
          <div className="px-3 py-2.5">
            <div className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
              Original ASCII
            </div>
            <div className="mt-0.5 font-mono tabular-nums text-base font-semibold text-zinc-900 dark:text-zinc-100">
              {metrics.asciiBits} <span className="text-xs font-normal text-zinc-500">bits</span>
            </div>
            <div className="font-mono tabular-nums text-[11px] text-zinc-400 dark:text-zinc-500">
              {metrics.charCount} × 8 ({metrics.asciiBytes} B)
            </div>
          </div>

          <div className="px-3 py-2.5">
            <div className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
              Huffman Encoded
            </div>
            <div className="mt-0.5 font-mono tabular-nums text-base font-semibold text-[#2563EB] dark:text-[#60A5FA]">
              {metrics.huffmanBits} <span className="text-xs font-normal text-zinc-500">bits</span>
            </div>
            <div className="font-mono tabular-nums text-[11px] text-zinc-400 dark:text-zinc-500">
              {metrics.huffmanBytes} packed {metrics.huffmanBytes === 1 ? 'byte' : 'bytes'}
            </div>
          </div>

          <div className="px-3 py-2.5">
            <div className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
              Space Saved
            </div>
            <div className="mt-0.5 font-mono tabular-nums text-base font-semibold text-zinc-900 dark:text-zinc-100">
              {isEmpty ? '0.0%' : `${savingsPct}%`}
            </div>
            <div className="font-mono tabular-nums text-[11px] text-zinc-400 dark:text-zinc-500">
              ratio {ratioStr}
            </div>
          </div>
        </div>

        {/* Tightly coupled horizontal stacked bar */}
        <div className="px-3 py-2.5 border-t border-[#E2E8F0] dark:border-[#27272A] bg-[#F8FAFC]/60 dark:bg-[#18181B]/40 space-y-1.5">
          <div className="h-2 w-full rounded-[2px] bg-[#E2E8F0] dark:bg-[#27272A] overflow-hidden flex">
            <div
              className="h-full bg-[#2563EB] dark:bg-[#3B82F6] transition-all duration-300"
              style={{ width: `${huffmanBarWidth}%` }}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 font-mono tabular-nums text-[11px] text-zinc-500 dark:text-zinc-400">
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-[1px] bg-[#2563EB] dark:bg-[#3B82F6]" />
                Huffman: {metrics.huffmanBits}b ({huffmanBarWidth.toFixed(1)}%)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-[1px] bg-[#E2E8F0] dark:bg-[#27272A]" />
                Saved: {metrics.bitsSaved}b
              </span>
            </div>
            <span>ASCII baseline: {metrics.asciiBits}b</span>
          </div>
        </div>
      </div>

      {/* Encoded Bitstream Buffer */}
      <div className="rounded-md border border-[#E2E8F0] dark:border-[#27272A] bg-white dark:bg-[#111113] overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 h-9 px-3 border-b border-[#E2E8F0] dark:border-[#27272A] bg-[#F8FAFC] dark:bg-[#18181B]">
          <div className="flex items-center gap-3">
            <h2 className="text-xs font-semibold tracking-tight text-zinc-800 dark:text-zinc-200">
              Encoded Bitstream
            </h2>
            {activeEntry && (
              <span className="font-mono tabular-nums text-[11px] text-[#2563EB] dark:text-[#60A5FA]">
                &apos;{activeEntry.label}&apos; → {activeEntry.code}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSpacedView((v) => !v)}
              className="px-2 py-0.5 rounded border border-[#E2E8F0] dark:border-[#27272A] bg-white dark:bg-[#111113] text-[11px] font-medium text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
            >
              {spacedView ? 'Segmented' : 'Continuous'}
            </button>
            <button
              type="button"
              onClick={handleCopyBits}
              disabled={isEmpty}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-[#E2E8F0] dark:border-[#27272A] bg-white dark:bg-[#111113] hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-40 text-[11px] font-medium text-zinc-700 dark:text-zinc-200 transition-colors"
            >
              {copied ? <Check className="w-3 h-3 text-[#2563EB]" /> : <Copy className="w-3 h-3" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
        </div>

        <div className="p-3">
          {isEmpty ? (
            <div className="rounded border border-[#E2E8F0] dark:border-[#27272A] bg-[#F8FAFC] dark:bg-[#18181B] px-3 py-2.5 font-mono text-xs text-zinc-400 dark:text-zinc-500">
              -- empty bitstream --
            </div>
          ) : (
            <div className="rounded border border-[#E2E8F0] dark:border-[#27272A] bg-[#F8FAFC] dark:bg-[#18181B] px-3 py-2.5 max-h-[140px] overflow-y-auto font-mono tabular-nums text-xs leading-6 break-all">
              {encodedGroups.map((grp, idx) => {
                const isActive = hoveredChar === grp.char || pinnedChar === grp.char
                return (
                  <React.Fragment key={grp.index}>
                    <span
                      role="button"
                      tabIndex={0}
                      onMouseEnter={() => onHoverChar && onHoverChar(grp.char)}
                      onMouseLeave={() => onHoverChar && onHoverChar(null)}
                      onClick={() => onSelectChar && onSelectChar(grp.char)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault()
                          onSelectChar && onSelectChar(grp.char)
                        }
                      }}
                      title={`[${grp.index}] '${grp.label}' → ${grp.code}`}
                      className={`cursor-pointer rounded-[2px] px-[2px] transition-colors ${
                        isActive
                          ? 'bg-[#2563EB] text-white font-semibold'
                          : 'text-zinc-800 dark:text-zinc-200 hover:bg-[#2563EB]/15 dark:hover:bg-[#3B82F6]/25'
                      }`}
                    >
                      {grp.code}
                    </span>
                    {spacedView && idx < encodedGroups.length - 1 && (
                      <span className="select-none text-zinc-300 dark:text-zinc-700"> </span>
                    )}
                  </React.Fragment>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {/* Decoder Tester (Terminal / Hex-Editor Buffer Style) */}
      <div className="rounded-md border border-[#E2E8F0] dark:border-[#27272A] bg-white dark:bg-[#111113] overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 h-9 px-3 border-b border-[#E2E8F0] dark:border-[#27272A] bg-[#F8FAFC] dark:bg-[#18181B]">
          <h2 className="text-xs font-semibold tracking-tight text-zinc-800 dark:text-zinc-200">
            Decoder Tester
          </h2>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={isEmpty}
              onClick={() => setDecoderInput(encodedBits)}
              className="px-2 py-0.5 rounded border border-[#E2E8F0] dark:border-[#27272A] bg-white dark:bg-[#111113] hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-40 text-[11px] font-medium text-zinc-700 dark:text-zinc-200 transition-colors"
            >
              Test Encoded Output
            </button>
            {decoderInput && (
              <button
                type="button"
                onClick={() => setDecoderInput('')}
                className="px-2 py-0.5 rounded border border-[#E2E8F0] dark:border-[#27272A] bg-white dark:bg-[#111113] hover:bg-zinc-100 dark:hover:bg-zinc-800 text-[11px] font-medium text-zinc-500 dark:text-zinc-400 transition-colors"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        <div className="p-3 space-y-2.5">
          <input
            type="text"
            value={decoderInput}
            onChange={(e) => setDecoderInput(e.target.value)}
            disabled={isEmpty}
            placeholder={
              isEmpty
                ? 'Construct a Huffman tree first...'
                : 'Enter binary bitstring (0/1) to decode...'
            }
            className="w-full rounded border border-[#E2E8F0] dark:border-[#27272A] bg-[#F8FAFC] dark:bg-[#18181B] px-2.5 py-1.5 font-mono tabular-nums text-xs text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-[#2563EB] dark:focus:border-[#3B82F6] disabled:opacity-50 transition-colors"
          />

          {decoderInput.trim().length > 0 && !isEmpty && (
            <div className="rounded border border-[#E2E8F0] dark:border-[#27272A] bg-[#F8FAFC] dark:bg-[#18181B] px-3 py-2 space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-mono">
                <span className="uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Decoded Buffer
                </span>
                <span
                  className={`font-semibold ${
                    decodeResult.valid
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-amber-600 dark:text-amber-400'
                  }`}
                >
                  {decodeResult.valid ? 'OK' : 'INCOMPLETE / ERR'}
                </span>
              </div>

              <div className="font-mono text-xs font-medium text-zinc-900 dark:text-zinc-100 break-words whitespace-pre-wrap">
                {decodeResult.decodedText.length > 0 ? (
                  decodeResult.decodedText
                ) : (
                  <span className="text-zinc-400 dark:text-zinc-500">(empty)</span>
                )}
              </div>

              {!decodeResult.valid && decodeResult.errorMessage && (
                <div className="font-mono text-[11px] text-amber-600 dark:text-amber-400">
                  {decodeResult.errorMessage}
                </div>
              )}

              {decodeResult.segments.length > 0 && (
                <div className="pt-1 border-t border-[#E2E8F0] dark:border-[#27272A] flex flex-wrap gap-x-2.5 gap-y-0.5 font-mono tabular-nums text-[11px] text-zinc-500 dark:text-zinc-400">
                  {decodeResult.segments.slice(0, 48).map((seg, idx) => (
                    <span key={idx}>
                      {seg.bits}→
                      <span className="text-[#2563EB] dark:text-[#60A5FA] font-semibold">
                        {formatCharLabel(seg.char)}
                      </span>
                    </span>
                  ))}
                  {decodeResult.segments.length > 48 && (
                    <span>+{decodeResult.segments.length - 48} more</span>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
