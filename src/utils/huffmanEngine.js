/**
 * Huffman Tree Construction, Encoding, and Decoding Engine
 *
 * Pre-computes every discrete merge step of the greedy min-heap algorithm
 * so the UI can scrub forward/backward smoothly through tree construction.
 */

export const SAMPLE_PRESETS = [
  { label: 'ankur singh', value: 'ankur singh' },
  { label: 'mississippi river', value: 'mississippi river' },
  { label: 'to be or not to be', value: 'to be or not to be' },
  { label: 'aaaa (single char)', value: 'aaaa' },
]

export const GROUP_COLORS = [
  { bg: 'bg-indigo-500/20', border: 'border-indigo-400/50', text: 'text-indigo-300', lightBg: 'bg-indigo-100', lightBorder: 'border-indigo-300', lightText: 'text-indigo-800' },
  { bg: 'bg-emerald-500/20', border: 'border-emerald-400/50', text: 'text-emerald-300', lightBg: 'bg-emerald-100', lightBorder: 'border-emerald-300', lightText: 'text-emerald-800' },
  { bg: 'bg-amber-500/20', border: 'border-amber-400/50', text: 'text-amber-300', lightBg: 'bg-amber-100', lightBorder: 'border-amber-300', lightText: 'text-amber-800' },
  { bg: 'bg-cyan-500/20', border: 'border-cyan-400/50', text: 'text-cyan-300', lightBg: 'bg-cyan-100', lightBorder: 'border-cyan-300', lightText: 'text-cyan-800' },
  { bg: 'bg-rose-500/20', border: 'border-rose-400/50', text: 'text-rose-300', lightBg: 'bg-rose-100', lightBorder: 'border-rose-300', lightText: 'text-rose-800' },
  { bg: 'bg-violet-500/20', border: 'border-violet-400/50', text: 'text-violet-300', lightBg: 'bg-violet-100', lightBorder: 'border-violet-300', lightText: 'text-violet-800' },
  { bg: 'bg-teal-500/20', border: 'border-teal-400/50', text: 'text-teal-300', lightBg: 'bg-teal-100', lightBorder: 'border-teal-300', lightText: 'text-teal-800' },
  { bg: 'bg-orange-500/20', border: 'border-orange-400/50', text: 'text-orange-300', lightBg: 'bg-orange-100', lightBorder: 'border-orange-300', lightText: 'text-orange-800' },
]

/**
 * Formats whitespace and control characters into visible symbols.
 */
export function formatCharLabel(char) {
  if (char === ' ') return '␣'
  if (char === '\n') return '↵'
  if (char === '\t') return '⇥'
  if (char === '\r') return '␍'
  return char
}

/**
 * Formats a character's standard 8-bit ASCII binary string (or UTF-16 if > 255).
 */
export function toAsciiBinary(char) {
  const code = char.codePointAt(0) ?? 0
  if (code <= 255) {
    return code.toString(2).padStart(8, '0')
  }
  return code.toString(2).padStart(16, '0')
}

/**
 * Deterministic comparator for priority queue / min-heap ordering.
 * Sorts by frequency ascending, then leaves before internal nodes, then creation order.
 */
function compareNodes(a, b) {
  if (a.freq !== b.freq) return a.freq - b.freq
  if (a.type !== b.type) return a.type === 'leaf' ? -1 : 1
  return a.order - b.order
}

/**
 * Deep-clones a tree node while annotating current subtree codes.
 */
function cloneSubtree(node, prefix = '') {
  if (!node) return null
  const cloned = {
    id: node.id,
    type: node.type,
    char: node.char,
    label: node.label,
    freq: node.freq,
    order: node.order,
    subtreeCode: prefix,
    finalCode: node.finalCode || '',
    left: null,
    right: null,
  }
  if (node.left) {
    cloned.left = cloneSubtree(node.left, `${prefix}0`)
  }
  if (node.right) {
    cloned.right = cloneSubtree(node.right, `${prefix}1`)
  }
  return cloned
}

/**
 * Traverses the completed Huffman tree to assign prefix-free codes and root-to-leaf paths.
 */
function assignFinalCodes(node, prefix, pathIds, codeMap, isSingleChar) {
  if (!node) return
  const currentPath = [...pathIds, node.id]

  if (node.type === 'leaf') {
    const code = isSingleChar ? '0' : prefix
    node.finalCode = code
    node.pathNodeIds = currentPath
    codeMap[node.char] = {
      char: node.char,
      label: node.label,
      freq: node.freq,
      asciiBinary: toAsciiBinary(node.char),
      asciiBitsPerChar: node.char.codePointAt(0) > 255 ? 16 : 8,
      code,
      bitLength: code.length,
      pathNodeIds: currentPath,
      leafId: node.id,
    }
    return
  }

  assignFinalCodes(node.left, `${prefix}0`, currentPath, codeMap, false)
  assignFinalCodes(node.right, `${prefix}1`, currentPath, codeMap, false)
}

function describeNodeShort(node) {
  if (node.type === 'leaf') {
    return `'${node.label}' (${node.freq})`
  }
  return `[${node.freq}]`
}

/**
 * Builds the full Huffman step history, code table, encoded bitstream, and compression metrics.
 */
export function buildHuffmanData(rawText) {
  const text = rawText ?? ''

  if (text.length === 0) {
    return {
      isEmpty: true,
      isSingleChar: false,
      text: '',
      steps: [],
      finalTree: null,
      codeMap: {},
      codeTable: [],
      encodedGroups: [],
      encodedBits: '',
      metrics: {
        charCount: 0,
        uniqueCharCount: 0,
        asciiBits: 0,
        asciiBytes: 0,
        huffmanBits: 0,
        huffmanBytes: 0,
        bitsSaved: 0,
        savingsPercent: 0,
        compressionRatio: 0,
        avgBitsPerChar: 0,
      },
    }
  }

  // Count character frequencies preserving order of first appearance
  const freqMap = new Map()
  for (const ch of text) {
    freqMap.set(ch, (freqMap.get(ch) || 0) + 1)
  }

  let orderCounter = 0
  const leaves = Array.from(freqMap.entries()).map(([char, freq]) => ({
    id: `leaf-${orderCounter}`,
    type: 'leaf',
    char,
    label: formatCharLabel(char),
    freq,
    order: orderCounter++,
    finalCode: '',
    left: null,
    right: null,
  }))

  leaves.sort(compareNodes)

  const isSingleChar = leaves.length === 1
  const steps = []

  if (isSingleChar) {
    const onlyLeaf = leaves[0]
    onlyLeaf.finalCode = '0'
    const codeMap = {}
    assignFinalCodes(onlyLeaf, '', [], codeMap, true)

    steps.push({
      stepIndex: 0,
      totalSteps: 1,
      actionType: 'single',
      description: `Single unique character '${onlyLeaf.label}' (${onlyLeaf.freq}) — assigned prefix code "0".`,
      forest: [cloneSubtree(onlyLeaf, '0')],
      mergedPairIds: [],
      mergedParentId: onlyLeaf.id,
      nextPairIds: [],
      queueSummary: [{ id: onlyLeaf.id, label: onlyLeaf.label, freq: onlyLeaf.freq, type: 'leaf' }],
      isFinal: true,
    })

    const encodedGroups = Array.from(text).map((ch, idx) => ({
      index: idx,
      char: ch,
      label: formatCharLabel(ch),
      code: '0',
      colorIndex: 0,
      leafId: onlyLeaf.id,
      pathNodeIds: codeMap[ch].pathNodeIds,
    }))

    const asciiBits = text.length * 8
    const huffmanBits = text.length
    const bitsSaved = asciiBits - huffmanBits

    return {
      isEmpty: false,
      isSingleChar: true,
      text,
      steps,
      finalTree: steps[0].forest[0],
      codeMap: {
        [onlyLeaf.char]: { ...codeMap[onlyLeaf.char], colorIndex: 0 },
      },
      codeTable: [{ ...codeMap[onlyLeaf.char], colorIndex: 0 }],
      encodedGroups,
      encodedBits: encodedGroups.map((g) => g.code).join(''),
      metrics: {
        charCount: text.length,
        uniqueCharCount: 1,
        asciiBits,
        asciiBytes: asciiBits / 8,
        huffmanBits,
        huffmanBytes: Math.ceil(huffmanBits / 8),
        bitsSaved,
        savingsPercent: (bitsSaved / asciiBits) * 100,
        compressionRatio: asciiBits / huffmanBits,
        avgBitsPerChar: huffmanBits / text.length,
      },
    }
  }

  // Multi-character greedy min-heap construction
  let queue = [...leaves]

  steps.push({
    stepIndex: 0,
    totalSteps: leaves.length, // will be updated after loop
    actionType: 'init',
    description: `Step 0: Initialized ${leaves.length} sorted leaf nodes in min-priority queue.`,
    forest: queue.map((node) => cloneSubtree(node)),
    mergedPairIds: [],
    mergedParentId: null,
    nextPairIds: [queue[0].id, queue[1].id],
    queueSummary: queue.map((n) => ({ id: n.id, label: n.label, freq: n.freq, type: n.type })),
    isFinal: false,
  })

  let mergeStep = 1
  while (queue.length > 1) {
    const left = queue[0]
    const right = queue[1]
    const remaining = queue.slice(2)

    const parent = {
      id: `internal-${mergeStep}`,
      type: 'internal',
      char: null,
      label: `[${left.freq + right.freq}]`,
      freq: left.freq + right.freq,
      order: orderCounter++,
      finalCode: '',
      left,
      right,
    }

    queue = [...remaining, parent].sort(compareNodes)
    const isFinal = queue.length === 1

    if (isFinal) {
      // Assign final codes before cloning the final step
      const tempCodeMap = {}
      assignFinalCodes(queue[0], '', [], tempCodeMap, false)
    }

    steps.push({
      stepIndex: mergeStep,
      totalSteps: leaves.length,
      actionType: 'merge',
      description: `Step ${mergeStep}: Merged ${describeNodeShort(left)} and ${describeNodeShort(right)} into internal node [${parent.freq}]${isFinal ? ' — Huffman Tree Complete!' : ''}`,
      forest: queue.map((node) => cloneSubtree(node)),
      mergedPairIds: [left.id, right.id],
      mergedParentId: parent.id,
      nextPairIds: queue.length > 1 ? [queue[0].id, queue[1].id] : [],
      queueSummary: queue.map((n) => ({ id: n.id, label: n.label, freq: n.freq, type: n.type })),
      isFinal,
    })

    mergeStep++
  }

  // Ensure totalSteps is accurate
  for (const s of steps) {
    s.totalSteps = steps.length
  }

  const finalRoot = queue[0]
  const codeMap = {}
  assignFinalCodes(finalRoot, '', [], codeMap, false)

  // Assign consistent color indices sorted by frequency desc then code length
  const codeTable = Object.values(codeMap)
    .sort((a, b) => b.freq - a.freq || a.bitLength - b.bitLength || a.char.localeCompare(b.char))
    .map((entry, idx) => {
      const enriched = { ...entry, colorIndex: idx % GROUP_COLORS.length }
      codeMap[entry.char] = enriched
      return enriched
    })

  const encodedGroups = Array.from(text).map((ch, idx) => {
    const entry = codeMap[ch]
    return {
      index: idx,
      char: ch,
      label: entry.label,
      code: entry.code,
      colorIndex: entry.colorIndex,
      leafId: entry.leafId,
      pathNodeIds: entry.pathNodeIds,
    }
  })

  const encodedBits = encodedGroups.map((g) => g.code).join('')
  const asciiBits = text.length * 8
  const huffmanBits = encodedBits.length
  const bitsSaved = asciiBits - huffmanBits

  return {
    isEmpty: false,
    isSingleChar: false,
    text,
    steps,
    finalTree: steps[steps.length - 1].forest[0],
    codeMap,
    codeTable,
    encodedGroups,
    encodedBits,
    metrics: {
      charCount: text.length,
      uniqueCharCount: leaves.length,
      asciiBits,
      asciiBytes: asciiBits / 8,
      huffmanBits,
      huffmanBytes: Math.ceil(huffmanBits / 8),
      bitsSaved,
      savingsPercent: asciiBits > 0 ? (bitsSaved / asciiBits) * 100 : 0,
      compressionRatio: huffmanBits > 0 ? asciiBits / huffmanBits : 0,
      avgBitsPerChar: text.length > 0 ? huffmanBits / text.length : 0,
    },
  }
}

/**
 * Decodes a binary string back into text using the generated Huffman tree.
 */
export function decodeBitstream(rawBits, finalTree, isSingleChar = false) {
  const cleaned = (rawBits || '').replace(/\s+/g, '')
  if (!finalTree) {
    return { decodedText: '', segments: [], valid: false, errorMessage: 'No Huffman tree available.', remainingBits: '' }
  }
  if (cleaned.length === 0) {
    return { decodedText: '', segments: [], valid: true, errorMessage: '', remainingBits: '' }
  }

  for (let i = 0; i < cleaned.length; i++) {
    if (cleaned[i] !== '0' && cleaned[i] !== '1') {
      return {
        decodedText: '',
        segments: [],
        valid: false,
        errorMessage: `Invalid character '${cleaned[i]}' at bit ${i + 1}. Only '0' and '1' are allowed.`,
        remainingBits: '',
      }
    }
  }

  if (isSingleChar) {
    const segments = []
    for (let i = 0; i < cleaned.length; i++) {
      if (cleaned[i] !== '0') {
        return {
          decodedText: segments.map((s) => s.char).join(''),
          segments,
          valid: false,
          errorMessage: `Unexpected bit '1' at position ${i + 1}: single-character tree only accepts '0'.`,
          remainingBits: cleaned.slice(i),
        }
      }
      segments.push({ char: finalTree.char, label: finalTree.label, bits: '0' })
    }
    return {
      decodedText: segments.map((s) => s.char).join(''),
      segments,
      valid: true,
      errorMessage: '',
      remainingBits: '',
    }
  }

  const segments = []
  let current = finalTree
  let buffer = ''

  for (let i = 0; i < cleaned.length; i++) {
    const bit = cleaned[i]
    buffer += bit
    current = bit === '0' ? current.left : current.right

    if (!current) {
      return {
        decodedText: segments.map((s) => s.char).join(''),
        segments,
        valid: false,
        errorMessage: `Invalid prefix sequence "${buffer}" at bit ${i + 1}.`,
        remainingBits: cleaned.slice(i),
      }
    }

    if (current.type === 'leaf') {
      segments.push({ char: current.char, label: current.label, bits: buffer })
      current = finalTree
      buffer = ''
    }
  }

  return {
    decodedText: segments.map((s) => s.char).join(''),
    segments,
    valid: buffer.length === 0,
    errorMessage: buffer.length > 0 ? `Incomplete trailing code "${buffer}" (waiting for more bits to reach a leaf).` : '',
    remainingBits: buffer,
  }
}
