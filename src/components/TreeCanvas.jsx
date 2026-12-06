import React, { useMemo, useRef, useState, useEffect, useCallback } from 'react'
import { ZoomIn, ZoomOut, Maximize2, RotateCcw } from 'lucide-react'

const LEAF_GAP_X = 74
const TREE_GAP_X = 40
const LEVEL_HEIGHT = 80
const PAD_X = 52
const PAD_Y = 40

/**
 * Computes deterministic, non-overlapping (x, y) coordinates for all trees in a forest.
 */
function layoutForest(forest) {
  if (!forest || forest.length === 0) {
    return { nodes: [], edges: [], width: 640, height: 320 }
  }

  let cursorX = PAD_X
  let maxDepth = 0
  const nodes = []
  const edges = []

  function traverse(node, depth) {
    if (depth > maxDepth) maxDepth = depth
    const y = PAD_Y + depth * LEVEL_HEIGHT

    if (!node.left && !node.right) {
      const x = cursorX
      cursorX += LEAF_GAP_X
      nodes.push({ x, y, depth, node })
      return { x, y }
    }

    const leftPos = node.left ? traverse(node.left, depth + 1) : null
    const rightPos = node.right ? traverse(node.right, depth + 1) : null

    let x
    if (leftPos && rightPos) {
      x = (leftPos.x + rightPos.x) / 2
    } else if (leftPos) {
      x = leftPos.x + LEAF_GAP_X / 2
    } else {
      x = rightPos.x - LEAF_GAP_X / 2
    }

    nodes.push({ x, y, depth, node })

    if (leftPos && node.left) {
      edges.push({
        id: `${node.id}->${node.left.id}`,
        parentId: node.id,
        childId: node.left.id,
        x1: x,
        y1: y,
        x2: leftPos.x,
        y2: leftPos.y,
        bit: '0',
      })
    }

    if (rightPos && node.right) {
      edges.push({
        id: `${node.id}->${node.right.id}`,
        parentId: node.id,
        childId: node.right.id,
        x1: x,
        y1: y,
        x2: rightPos.x,
        y2: rightPos.y,
        bit: '1',
      })
    }

    return { x, y }
  }

  forest.forEach((root, idx) => {
    traverse(root, 0)
    if (idx < forest.length - 1) {
      cursorX += TREE_GAP_X
    }
  })

  const totalWidth = Math.max(640, cursorX - LEAF_GAP_X + PAD_X)
  const totalHeight = Math.max(320, maxDepth * LEVEL_HEIGHT + PAD_Y * 2 + 20)

  return { nodes, edges, width: totalWidth, height: totalHeight }
}

export default function TreeCanvas({
  step,
  highlightedPathIds = [],
  hoveredChar = null,
  onHoverChar,
  onSelectChar,
  pinnedChar = null,
  isDark = true,
}) {
  const scrollContainerRef = useRef(null)
  const [zoom, setZoom] = useState(1)
  const [isDragging, setIsDragging] = useState(false)
  const dragStartRef = useRef({ x: 0, y: 0, scrollLeft: 0, scrollTop: 0 })

  const { nodes, edges, width, height } = useMemo(
    () => layoutForest(step?.forest || []),
    [step]
  )

  const highlightedSet = useMemo(() => new Set(highlightedPathIds), [highlightedPathIds])
  const hasPathHighlight = step?.isFinal && highlightedSet.size > 0

  const mergedPairSet = useMemo(() => new Set(step?.mergedPairIds || []), [step])
  const nextPairSet = useMemo(() => new Set(step?.nextPairIds || []), [step])

  const fitToContainer = useCallback(() => {
    const el = scrollContainerRef.current
    if (!el || width <= 0) return
    const availW = el.clientWidth - 20
    const availH = el.clientHeight - 20
    const scaleW = availW / width
    const scaleH = availH / height
    const nextZoom = Math.min(1.1, Math.max(0.4, Math.min(scaleW, scaleH)))
    setZoom(Number(nextZoom.toFixed(2)))
  }, [width, height])

  useEffect(() => {
    const el = scrollContainerRef.current
    if (!el) return
    if (width > el.clientWidth || height > el.clientHeight) {
      fitToContainer()
    } else {
      setZoom(1)
    }
  }, [width, height, fitToContainer])

  const handleMouseDown = (e) => {
    if (e.target.closest('[data-interactive-node="true"]')) return
    const el = scrollContainerRef.current
    if (!el) return
    setIsDragging(true)
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      scrollLeft: el.scrollLeft,
      scrollTop: el.scrollTop,
    }
  }

  const handleMouseMove = (e) => {
    if (!isDragging) return
    const el = scrollContainerRef.current
    if (!el) return
    const dx = e.clientX - dragStartRef.current.x
    const dy = e.clientY - dragStartRef.current.y
    el.scrollLeft = dragStartRef.current.scrollLeft - dx
    el.scrollTop = dragStartRef.current.scrollTop - dy
  }

  const stopDragging = () => setIsDragging(false)

  const accentStroke = isDark ? '#3B82F6' : '#2563EB'
  const accentFillTint = isDark ? '#172554' : '#EFF6FF'

  return (
    <div className="flex flex-col rounded-md border border-[#E2E8F0] dark:border-[#27272A] bg-white dark:bg-[#111113] overflow-hidden">
      {/* Compact Workbench Pane Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 h-9 px-3 border-b border-[#E2E8F0] dark:border-[#27272A] bg-[#F8FAFC] dark:bg-[#18181B]">
        <div className="flex items-center gap-4 text-xs">
          <span className="font-semibold tracking-tight text-zinc-800 dark:text-zinc-200">
            Tree Topology
          </span>
          <div className="hidden sm:flex items-center gap-3 text-[11px] text-zinc-500 dark:text-zinc-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-[2px] border border-zinc-400 dark:border-zinc-500 bg-white dark:bg-zinc-900 inline-block" />
              Leaf
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full border border-zinc-400 dark:border-zinc-500 bg-zinc-100 dark:bg-zinc-800 inline-block" />
              Internal
            </span>
            {!step?.isFinal && nextPairSet.size > 0 && (
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full border border-dashed border-[#2563EB] dark:border-[#3B82F6] inline-block" />
                Next Min Pair
              </span>
            )}
            {step?.isFinal && (
              <span className="text-zinc-400 dark:text-zinc-500">
                Hover or click any leaf to trace prefix path
              </span>
            )}
          </div>
        </div>

        {/* Zoom Controls */}
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.35, Number((z - 0.15).toFixed(2))))}
            title="Zoom Out"
            className="p-1 rounded text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200/70 dark:hover:bg-zinc-800 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="min-w-[44px] text-center text-[11px] font-mono tabular-nums font-medium text-zinc-600 dark:text-zinc-300">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(2.0, Number((z + 0.15).toFixed(2))))}
            title="Zoom In"
            className="p-1 rounded text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200/70 dark:hover:bg-zinc-800 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <div className="mx-1 h-3.5 w-px bg-[#E2E8F0] dark:bg-[#27272A]" />
          <button
            type="button"
            onClick={fitToContainer}
            title="Fit Tree to View"
            className="p-1 rounded text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200/70 dark:hover:bg-zinc-800 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setZoom(1)}
            title="Reset Zoom to 100%"
            className="p-1 rounded text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200/70 dark:hover:bg-zinc-800 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Scrollable + Drag-Pannable Viewport */}
      <div
        ref={scrollContainerRef}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={stopDragging}
        onMouseLeave={stopDragging}
        className={`relative w-full h-[430px] overflow-auto select-none ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        } bg-[#FAFAFA] dark:bg-[#0C0C0E] bg-[radial-gradient(#E2E8F0_1px,transparent_1px)] dark:bg-[radial-gradient(#27272A_1px,transparent_1px)] [background-size:16px_16px]`}
      >
        {nodes.length === 0 ? (
          <div className="flex h-full items-center justify-center font-mono text-xs text-zinc-500 dark:text-zinc-500">
            [empty input — enter text above to construct Huffman tree]
          </div>
        ) : (
          <div
            className="mx-auto flex items-start justify-center"
            style={{
              width: `${Math.max(width * zoom, 100)}px`,
              height: `${height * zoom}px`,
              minWidth: '100%',
            }}
          >
            <svg
              width={width * zoom}
              height={height * zoom}
              viewBox={`0 0 ${width} ${height}`}
              className="overflow-visible"
              role="img"
              aria-label="Huffman Binary Tree Visualization"
            >
              {/* Edges + Branch Bit Labels (0 / 1) */}
              <g>
                {edges.map((edge) => {
                  const isEdgeHighlighted =
                    hasPathHighlight &&
                    highlightedSet.has(edge.parentId) &&
                    highlightedSet.has(edge.childId)
                  const isDimmed = hasPathHighlight && !isEdgeHighlighted
                  const isNewMergeEdge =
                    !hasPathHighlight &&
                    step?.mergedParentId === edge.parentId &&
                    mergedPairSet.has(edge.childId)

                  const midX = (edge.x1 + edge.x2) / 2
                  const midY = (edge.y1 + edge.y2) / 2

                  const strokeColor =
                    isEdgeHighlighted || isNewMergeEdge
                      ? accentStroke
                      : isDark
                        ? '#3F3F46'
                        : '#CBD5E1'

                  return (
                    <g key={edge.id} style={{ opacity: isDimmed ? 0.22 : 1 }}>
                      <line
                        x1={edge.x1}
                        y1={edge.y1}
                        x2={edge.x2}
                        y2={edge.y2}
                        stroke={strokeColor}
                        strokeWidth={isEdgeHighlighted ? 2.5 : isNewMergeEdge ? 2 : 1.5}
                        strokeLinecap="round"
                        className="tree-edge-line"
                      />

                      {/* Crisp 0 / 1 Branch Bit Pill */}
                      <g
                        transform={`translate(${midX}, ${midY})`}
                        className="tree-edge-label"
                      >
                        <rect
                          x={-9}
                          y={-9}
                          width={18}
                          height={18}
                          rx={4}
                          fill={
                            isEdgeHighlighted
                              ? '#2563EB'
                              : isDark
                                ? '#18181B'
                                : '#FFFFFF'
                          }
                          stroke={
                            isEdgeHighlighted
                              ? '#2563EB'
                              : isNewMergeEdge
                                ? accentStroke
                                : isDark
                                  ? '#3F3F46'
                                  : '#CBD5E1'
                          }
                          strokeWidth={1}
                        />
                        <text
                          textAnchor="middle"
                          dominantBaseline="central"
                          className="font-mono text-[10px] font-semibold select-none"
                          fill={
                            isEdgeHighlighted
                              ? '#FFFFFF'
                              : edge.bit === '1'
                                ? isDark
                                  ? '#60A5FA'
                                  : '#2563EB'
                                : isDark
                                  ? '#A1A1AA'
                                  : '#475569'
                          }
                        >
                          {edge.bit}
                        </text>
                      </g>
                    </g>
                  )
                })}
              </g>

              {/* Tree Nodes */}
              <g>
                {nodes.map(({ x, y, node }) => {
                  const isLeaf = node.type === 'leaf'
                  const isNodeHighlighted = hasPathHighlight && highlightedSet.has(node.id)
                  const isDimmed = hasPathHighlight && !isNodeHighlighted
                  const isJustCreated = !hasPathHighlight && step?.mergedParentId === node.id
                  const isJustMergedChild = !hasPathHighlight && mergedPairSet.has(node.id)
                  const isNextPair = !hasPathHighlight && !step?.isFinal && nextPairSet.has(node.id)
                  const isSelectedChar =
                    isLeaf && (hoveredChar === node.char || pinnedChar === node.char)

                  if (isLeaf) {
                    const codeToShow = step?.isFinal ? node.finalCode : null
                    const boxW = Math.max(54, codeToShow ? codeToShow.length * 7.5 + 20 : 54)
                    const boxH = codeToShow ? 54 : 42

                    const isAccent = isNodeHighlighted || isSelectedChar || isJustMergedChild

                    return (
                      <g
                        key={node.id}
                        data-interactive-node="true"
                        transform={`translate(${x}, ${y})`}
                        className="tree-node-group cursor-pointer"
                        style={{ opacity: isDimmed ? 0.25 : 1 }}
                        onMouseEnter={() => onHoverChar && onHoverChar(node.char)}
                        onMouseLeave={() => onHoverChar && onHoverChar(null)}
                        onClick={() => onSelectChar && onSelectChar(node.char)}
                      >
                        {isNextPair && (
                          <rect
                            x={-boxW / 2 - 4}
                            y={-boxH / 2 - 4}
                            width={boxW + 8}
                            height={boxH + 8}
                            rx={6}
                            fill="none"
                            stroke={accentStroke}
                            strokeWidth={1.5}
                            strokeDasharray="3 2"
                          />
                        )}

                        <rect
                          x={-boxW / 2}
                          y={-boxH / 2}
                          width={boxW}
                          height={boxH}
                          rx={4}
                          fill={
                            isAccent
                              ? accentFillTint
                              : isDark
                                ? '#18181B'
                                : '#FFFFFF'
                          }
                          stroke={
                            isAccent
                              ? accentStroke
                              : isDark
                                ? '#3F3F46'
                                : '#CBD5E1'
                          }
                          strokeWidth={isAccent ? 1.75 : 1.25}
                        />

                        {/* Character + Frequency */}
                        <text
                          y={codeToShow ? -11 : -4}
                          textAnchor="middle"
                          dominantBaseline="central"
                          className="font-mono text-xs font-bold select-none"
                          fill={isDark ? '#F4F4F5' : '#09090B'}
                        >
                          {node.label}
                          <tspan
                            dx={4}
                            className="text-[10px] font-medium"
                            fill={isDark ? '#A1A1AA' : '#64748B'}
                          >
                            :{node.freq}
                          </tspan>
                        </text>

                        {/* Binary Code Strip */}
                        {codeToShow ? (
                          <g transform="translate(0, 12)">
                            <rect
                              x={-(boxW - 10) / 2}
                              y={-9}
                              width={boxW - 10}
                              height={18}
                              rx={3}
                              fill={
                                isNodeHighlighted || isSelectedChar
                                  ? '#2563EB'
                                  : isDark
                                    ? '#27272A'
                                    : '#F1F5F9'
                              }
                            />
                            <text
                              textAnchor="middle"
                              dominantBaseline="central"
                              className="font-mono text-[10.5px] font-semibold select-none"
                              fill={
                                isNodeHighlighted || isSelectedChar
                                  ? '#FFFFFF'
                                  : isDark
                                    ? '#60A5FA'
                                    : '#2563EB'
                              }
                            >
                              {codeToShow}
                            </text>
                          </g>
                        ) : (
                          <text
                            y={11}
                            textAnchor="middle"
                            dominantBaseline="central"
                            className="font-mono text-[9.5px] uppercase tracking-wider select-none"
                            fill={isDark ? '#71717A' : '#94A3B8'}
                          >
                            leaf
                          </text>
                        )}
                      </g>
                    )
                  }

                  // Internal Node
                  const isInternalAccent = isNodeHighlighted || isJustCreated

                  return (
                    <g
                      key={node.id}
                      transform={`translate(${x}, ${y})`}
                      className="tree-node-group"
                      style={{ opacity: isDimmed ? 0.25 : 1 }}
                    >
                      {isNextPair && (
                        <circle
                          r={24}
                          fill="none"
                          stroke={accentStroke}
                          strokeWidth={1.5}
                          strokeDasharray="3 2"
                        />
                      )}

                      <circle
                        r={19}
                        fill={
                          isInternalAccent
                            ? accentFillTint
                            : isDark
                              ? '#18181B'
                              : '#F8FAFC'
                        }
                        stroke={
                          isInternalAccent
                            ? accentStroke
                            : isDark
                              ? '#52525B'
                              : '#94A3B8'
                        }
                        strokeWidth={isInternalAccent ? 2 : 1.25}
                      />

                      <text
                        textAnchor="middle"
                        dominantBaseline="central"
                        className="font-mono text-[11px] font-semibold select-none"
                        fill={
                          isInternalAccent
                            ? isDark
                              ? '#93C5FD'
                              : '#1D4ED8'
                            : isDark
                              ? '#E4E4E7'
                              : '#1E293B'
                        }
                      >
                        {node.freq}
                      </text>
                    </g>
                  )
                })}
              </g>
            </svg>
          </div>
        )}
      </div>
    </div>
  )
}
