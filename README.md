# Huffman Tree Visualizer

An interactive, developer-focused web application for visualizing **Huffman Coding** — from greedy min-heap tree construction to prefix-free binary code assignment, bitstream encoding, real-time decoding, and compression analytics.

## Features

- **Live Input & Quick-Load Presets**:
  - Real-time input validation handling empty strings and single-character edge cases (e.g., `"aaaa"` assigns `"0"`).
  - One-click sample presets: `"ankur singh"`, `"mississippi river"`, `"to be or not to be"`, and `"aaaa"`.
- **Step-by-Step Huffman Construction Engine**:
  - Pre-computes every discrete greedy min-heap merge step from initial sorted leaves to the final binary tree.
  - Full playback controls: **Start**, **Previous Step**, **Play / Pause** (`0.5x`, `1x`, `2x` speeds), **Next Step**, and **Jump to Final Tree**.
  - Live action status banner and Min-Heap Priority Queue strip highlighting the next smallest pair.
- **Interactive SVG Tree Visualization**:
  - Crisp, dynamically laid-out **SVG** binary tree with smooth transitions across merge steps.
  - Distinct visual badges for **Leaf Nodes** (character, frequency, assigned binary code) and **Internal Nodes** (combined frequency).
  - Clear `0` (left) and `1` (right) branch edge labels.
  - Supports **horizontal/vertical scrolling**, **drag-to-pan**, and **zoom controls** (`Zoom In`, `Zoom Out`, `Fit to View`, `100%`) so wide trees never clip or overlap.
  - **Real-Time Path Highlighting**: Hovering or clicking any row in the Code Table, any character group in the encoded bitstream, or any leaf node on the SVG highlights the exact root-to-leaf path.
- **Sortable Frequency & Prefix-Free Code Table**:
  - Sortable by Character (rendering spaces visibly as `␣`), Frequency, Standard ASCII (8-bit), Huffman Code, and Huffman Bit Length.
- **Bit-Level Output, Decoder Tester & Analytics**:
  - Color-coded encoded bitstream grouped by character (plus raw binary view & one-click copy).
  - Real-time **Decoder Tester** that decodes pasted binary strings back to text and flags invalid bits or incomplete prefix sequences.
  - Compression metrics comparing **Original ASCII Size** (`N × 8 bits`), **Huffman Compressed Size**, **Compression Ratio**, and **Percentage Saved**.
- **Dark & Light Theme**:
  - Defaults to a sleek dark slate/indigo theme with a one-click light/dark toggle.

## Project Structure

```text
├── index.html
├── package.json
├── vite.config.js
└── src/
    ├── App.jsx                   # Main layout, playback engine, theme & shared highlight state
    ├── main.jsx                  # React entry point
    ├── index.css                 # Tailwind CSS & smooth SVG transition styles
    ├── utils/
    │   └── huffmanEngine.js      # Greedy min-heap steps, prefix codes, encoder & decoder
    └── components/
        ├── TreeCanvas.jsx        # Interactive pan/zoom SVG binary tree renderer
        ├── CodeTable.jsx         # Sortable character frequency & Huffman code table
        └── MetricsPanel.jsx      # Compression analytics, bitstream viewer & decoder tester
```

## Getting Started

### Prerequisites

- **Node.js** (v18+ recommended)
- **npm**

### Installation & Local Development

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (typically `http://localhost:5173`) in your browser.

### Production Build

```bash
npm run build
npm run preview
```
