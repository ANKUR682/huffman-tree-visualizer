import React, { useEffect, useMemo, useState } from 'react'
import {
  Sun,
  Moon,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react'
import { buildHuffmanData, SAMPLE_PRESETS } from './utils/huffmanEngine'
import TreeCanvas from './components/TreeCanvas'
import CodeTable from './components/CodeTable'
import MetricsPanel from './components/MetricsPanel'

const SPEED_OPTIONS = [0.5, 1, 2]

export default function App() {
  const [inputText, setInputText] = useState('ankur singh')
  const [isDark, setIsDark] = useState(true)
  const [stepIndex, setStepIndex] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)
  const [hoveredChar, setHoveredChar] = useState(null)
  const [pinnedChar, setPinnedChar] = useState(null)

  useEffect(() => {
    const root = document.documentElement
    if (isDark) {
      root.classList.add('dark')
    } else {
      root.classList.remove('dark')
    }
  }, [isDark])

  const huffmanData = useMemo(() => buildHuffmanData(inputText), [inputText])
  const totalSteps = huffmanData.steps.length
  const safeStepIndex = totalSteps > 0 ? Math.min(stepIndex, totalSteps - 1) : 0
  const currentStep = totalSteps > 0 ? huffmanData.steps[safeStepIndex] : null

  const handleInputChange = (nextVal) => {
    setIsPlaying(false)
    setHoveredChar(null)
    setPinnedChar(null)
    setInputText(nextVal)
    const nextData = buildHuffmanData(nextVal)
    setStepIndex(Math.max(0, nextData.steps.length - 1))
  }

  useEffect(() => {
    setStepIndex(Math.max(0, huffmanData.steps.length - 1))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!isPlaying || totalSteps <= 1) return

    const delayMs = Math.round(1200 / speed)
    const timer = setInterval(() => {
      setStepIndex((prev) => {
        if (prev >= totalSteps - 1) {
          setIsPlaying(false)
          return prev
        }
        return prev + 1
      })
    }, delayMs)

    return () => clearInterval(timer)
  }, [isPlaying, speed, totalSteps])

  const handleTogglePlay = () => {
    if (totalSteps <= 1) return
    if (isPlaying) {
      setIsPlaying(false)
      return
    }
    if (safeStepIndex >= totalSteps - 1) {
      setStepIndex(0)
    }
    setIsPlaying(true)
  }

  const handleSelectChar = (ch) => {
    setPinnedChar((prev) => (prev === ch ? null : ch))
  }

  const activeChar = hoveredChar ?? pinnedChar
  const highlightedPathIds = useMemo(() => {
    if (!activeChar || !huffmanData.codeMap[activeChar]) return []
    if (currentStep?.isFinal) {
      return huffmanData.codeMap[activeChar].pathNodeIds
    }
    return [huffmanData.codeMap[activeChar].leafId]
  }, [activeChar, huffmanData.codeMap, currentStep])

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#09090B] text-zinc-900 dark:text-zinc-100">
      {/* Compact 48px Header */}
      <header className="sticky top-0 z-30 h-12 border-b border-[#E2E8F0] dark:border-[#27272A] bg-white dark:bg-[#111113]">
        <div className="max-w-5xl mx-auto h-full px-4 flex items-center justify-between gap-3">
          <h1 className="text-sm font-semibold tracking-tight text-zinc-900 dark:text-zinc-100 shrink-0">
            Huffman Tree Visualizer
          </h1>

          <div className="hidden md:flex items-center gap-1 overflow-x-auto">
            {SAMPLE_PRESETS.map((preset) => {
              const isSelected = inputText === preset.value
              return (
                <button
                  key={preset.value}
                  type="button"
                  onClick={() => handleInputChange(preset.value)}
                  className={`px-2 py-1 rounded text-[11px] font-mono transition-colors border ${
                    isSelected
                      ? 'bg-[#2563EB] text-white border-[#2563EB]'
                      : 'bg-[#F8FAFC] dark:bg-[#18181B] text-zinc-600 dark:text-zinc-300 border-[#E2E8F0] dark:border-[#27272A] hover:border-zinc-400 dark:hover:border-zinc-600'
                  }`}
                >
                  {preset.label}
                </button>
              )
            })}
          </div>

          <button
            type="button"
            onClick={() => setIsDark((d) => !d)}
            aria-label="Toggle color theme"
            className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded border border-[#E2E8F0] dark:border-[#27272A] bg-[#F8FAFC] dark:bg-[#18181B] text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:border-zinc-400 dark:hover:border-zinc-600 transition-colors shrink-0"
          >
            {isDark ? (
              <>
                <Sun className="w-3.5 h-3.5 text-zinc-400" />
                <span className="hidden sm:inline">Light</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5 text-zinc-600" />
                <span className="hidden sm:inline">Dark</span>
              </>
            )}
          </button>
        </div>
      </header>

      {/* Clean Sequential Single-Column Flow */}
      <main className="max-w-5xl mx-auto px-4 py-5 space-y-4">
        {/* 1. Input Text */}
        <section className="rounded-md border border-[#E2E8F0] dark:border-[#27272A] bg-white dark:bg-[#111113] p-3 space-y-2">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
            <label
              htmlFor="huffman-input"
              className="font-mono text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 shrink-0"
            >
              Input Text
            </label>

            <div className="relative flex-1">
              <input
                id="huffman-input"
                type="text"
                value={inputText}
                onChange={(e) => handleInputChange(e.target.value)}
                placeholder="Type or paste text to encode..."
                className="w-full h-9 rounded border border-[#E2E8F0] dark:border-[#27272A] bg-[#F8FAFC] dark:bg-[#18181B] px-3 pr-8 font-mono text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-[#2563EB] dark:focus:border-[#3B82F6] transition-colors"
              />
              {inputText.length > 0 && (
                <button
                  type="button"
                  onClick={() => handleInputChange('')}
                  title="Clear input"
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <span className="font-mono tabular-nums text-[11px] text-zinc-500 dark:text-zinc-400 shrink-0">
              {inputText.length} {inputText.length === 1 ? 'char' : 'chars'}
            </span>
          </div>

          {/* Mobile Presets */}
          <div className="flex md:hidden flex-wrap items-center gap-1">
            {SAMPLE_PRESETS.map((preset) => {
              const isSelected = inputText === preset.value
              return (
                <button
                  key={preset.value}
                  type="button"
                  onClick={() => handleInputChange(preset.value)}
                  className={`px-2 py-0.5 rounded text-[11px] font-mono border transition-colors ${
                    isSelected
                      ? 'bg-[#2563EB] text-white border-[#2563EB]'
                      : 'bg-[#F8FAFC] dark:bg-[#18181B] text-zinc-600 dark:text-zinc-300 border-[#E2E8F0] dark:border-[#27272A]'
                  }`}
                >
                  {preset.label}
                </button>
              )
            })}
          </div>

          {huffmanData.isEmpty && (
            <div className="rounded border border-amber-300 dark:border-amber-800/70 bg-amber-50 dark:bg-amber-950/30 px-2.5 py-1.5 font-mono text-xs text-amber-800 dark:text-amber-300">
              Input is empty. Enter text above to construct a Huffman tree.
            </div>
          )}

          {huffmanData.isSingleChar && (
            <div className="rounded border border-[#2563EB]/30 bg-[#EFF6FF] dark:bg-[#172554]/50 px-2.5 py-1.5 font-mono text-xs text-[#1D4ED8] dark:text-[#93C5FD]">
              Single unique character: assigned 1-bit prefix code &quot;0&quot;.
            </div>
          )}
        </section>

        {/* 2. Step-by-Step Playback Controls (Play / Previous / Next) */}
        {!huffmanData.isEmpty && currentStep && (
          <section className="rounded-md border border-[#E2E8F0] dark:border-[#27272A] bg-white dark:bg-[#111113] px-3 py-2.5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setIsPlaying(false)
                    setStepIndex(0)
                  }}
                  disabled={safeStepIndex === 0}
                  title="Step 0"
                  className="inline-flex items-center gap-1 h-7 px-2 rounded border border-[#E2E8F0] dark:border-[#27272A] bg-[#F8FAFC] dark:bg-[#18181B] text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-40 transition-colors"
                >
                  <SkipBack className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Start</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsPlaying(false)
                    setStepIndex((s) => Math.max(0, s - 1))
                  }}
                  disabled={safeStepIndex === 0}
                  className="inline-flex items-center gap-1 h-7 px-2.5 rounded border border-[#E2E8F0] dark:border-[#27272A] bg-[#F8FAFC] dark:bg-[#18181B] text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-40 transition-colors"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  Previous
                </button>

                <button
                  type="button"
                  onClick={handleTogglePlay}
                  disabled={totalSteps <= 1}
                  className="inline-flex items-center gap-1.5 h-7 px-3.5 rounded bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-40 text-xs font-medium text-white transition-colors"
                >
                  {isPlaying ? (
                    <>
                      <Pause className="w-3.5 h-3.5" />
                      Pause
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5" />
                      Play
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsPlaying(false)
                    setStepIndex((s) => Math.min(totalSteps - 1, s + 1))
                  }}
                  disabled={safeStepIndex >= totalSteps - 1}
                  className="inline-flex items-center gap-1 h-7 px-2.5 rounded border border-[#E2E8F0] dark:border-[#27272A] bg-[#F8FAFC] dark:bg-[#18181B] text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-40 transition-colors"
                >
                  Next
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsPlaying(false)
                    setStepIndex(totalSteps - 1)
                  }}
                  disabled={safeStepIndex >= totalSteps - 1}
                  className="inline-flex items-center gap-1 h-7 px-2.5 rounded border border-[#E2E8F0] dark:border-[#27272A] bg-[#F8FAFC] dark:bg-[#18181B] text-xs font-medium text-[#2563EB] dark:text-[#60A5FA] hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-40 transition-colors"
                >
                  <SkipForward className="w-3.5 h-3.5" />
                  Final Tree
                </button>
              </div>

              <div className="flex items-center gap-2.5">
                <div className="inline-flex items-center rounded border border-[#E2E8F0] dark:border-[#27272A] bg-[#F8FAFC] dark:bg-[#18181B] p-0.5">
                  {SPEED_OPTIONS.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setSpeed(opt)}
                      className={`px-2 py-0.5 rounded-[3px] font-mono tabular-nums text-[11px] font-medium transition-colors ${
                        speed === opt
                          ? 'bg-[#2563EB] text-white'
                          : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                      }`}
                    >
                      {opt}x
                    </button>
                  ))}
                </div>

                <span className="font-mono tabular-nums text-xs font-medium text-zinc-600 dark:text-zinc-300">
                  Step {safeStepIndex}/{totalSteps - 1}
                </span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-[#E2E8F0] dark:border-[#27272A]">
              <div className="flex items-center gap-2">
                <p className="font-mono text-xs text-zinc-800 dark:text-zinc-200">
                  {currentStep.description}
                </p>
                {pinnedChar && (
                  <button
                    type="button"
                    onClick={() => setPinnedChar(null)}
                    className="inline-flex items-center gap-1 rounded border border-[#2563EB] bg-[#EFF6FF] dark:bg-[#172554] px-1.5 py-0.5 font-mono text-[11px] text-[#2563EB] dark:text-[#60A5FA]"
                  >
                    pinned:&apos;{pinnedChar === ' ' ? '␣' : pinnedChar}&apos;
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1 overflow-x-auto">
                <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-400 dark:text-zinc-500 mr-1 shrink-0">
                  Queue:
                </span>
                {currentStep.queueSummary.map((item, idx) => {
                  const isNext = !currentStep.isFinal && idx < 2
                  return (
                    <span
                      key={item.id}
                      className={`inline-flex items-center rounded border px-1.5 py-0.5 font-mono tabular-nums text-[11px] shrink-0 ${
                        isNext
                          ? 'border-[#2563EB] bg-[#EFF6FF] dark:bg-[#172554]/60 text-[#2563EB] dark:text-[#60A5FA] font-semibold'
                          : 'border-[#E2E8F0] dark:border-[#27272A] bg-[#F8FAFC] dark:bg-[#18181B] text-zinc-600 dark:text-zinc-400'
                      }`}
                    >
                      {item.type === 'leaf' ? `${item.label}:${item.freq}` : `[${item.freq}]`}
                    </span>
                  )
                })}
              </div>
            </div>
          </section>
        )}

        {/* 3. Tree Topology */}
        <TreeCanvas
          step={currentStep}
          highlightedPathIds={highlightedPathIds}
          hoveredChar={hoveredChar}
          pinnedChar={pinnedChar}
          onHoverChar={setHoveredChar}
          onSelectChar={handleSelectChar}
          isDark={isDark}
        />

        {/* 4. Frequency & Prefix-Free Code Table */}
        <CodeTable
          codeTable={huffmanData.codeTable}
          totalChars={huffmanData.metrics.charCount}
          hoveredChar={hoveredChar}
          pinnedChar={pinnedChar}
          onHoverChar={setHoveredChar}
          onSelectChar={handleSelectChar}
        />

        {/* 5. Compression Analytics -> 6. Encoded Bitstream -> 7. Decoder Tester */}
        <MetricsPanel
          huffmanData={huffmanData}
          hoveredChar={hoveredChar}
          pinnedChar={pinnedChar}
          onHoverChar={setHoveredChar}
          onSelectChar={handleSelectChar}
        />
      </main>
    </div>
  )
}
