import { ImageResponse } from 'next/og'
import type { Tier } from '@/lib/types'

export const OG_SIZE = { width: 1200, height: 630 }

const COLORS: Record<Tier, string> = {
  S: '#f27272',
  A: '#f2a35c',
  B: '#efc95a',
  C: '#e9e35c',
  D: '#a9df6d',
  F: '#8b93b3',
}

const PADDING = 48
const LABEL_WIDTH = 80
const ROW_PADDING = 12
const CHIP_GAP = 8
const CHIP_HEIGHT = 46
const HEADER_HEIGHT = 151
const MAX_NAME = 20
const MAX_WRAPPED_NAME = 36

type Row = { tier: Tier; names: string[] }

const chipLabel = (name: string, max: number) =>
  name.length > max ? `${[...name].slice(0, max - 1).join('')}…` : name

// Satori never reports text widths, so wrapped rows are sized from a generous per-character estimate.
const chipWidth = (name: string) =>
  30 +
  [...chipLabel(name, MAX_WRAPPED_NAME)].reduce(
    (width, char) => width + ((char.codePointAt(0) ?? 0) > 0x2000 ? 24 : 12),
    0,
  )

function lineCount(names: string[]) {
  const available = OG_SIZE.width - 2 * PADDING - 2 - LABEL_WIDTH - 2 * ROW_PADDING
  let lines = 1
  let used = 0
  for (const width of names.map(chipWidth)) {
    if (used && used + CHIP_GAP + width > available) {
      lines += 1
      used = width
    } else used += (used && CHIP_GAP) + width
  }
  return lines
}

// A dark tier board for social images; `aside` renders left of it when given, `wrap` shows every name and
// grows the image to fit them.
export function boardImage(
  rows: Row[],
  header: { title: string; subtitle: string },
  options?: { rowHeight?: number; aside?: boolean; perRow?: number; wrap?: boolean },
) {
  const rowHeight = options?.rowHeight ?? 74
  const wrap = options?.wrap ?? false
  const heights = rows.map(({ names }) => {
    const lines = wrap ? lineCount(names) : 1
    return Math.max(rowHeight, lines * CHIP_HEIGHT + (lines - 1) * CHIP_GAP + 2 * ROW_PADDING)
  })
  // A long list overflows the row and clips names mid-word, so show what fits and count the rest.
  const perRow = wrap ? Number.POSITIVE_INFINITY : (options?.perRow ?? 4)
  const board = (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        flex: 1,
        borderRadius: 16,
        overflow: 'hidden',
        border: '1px solid #262626',
      }}
    >
      {rows.map(({ tier, names }, i) => (
        <div key={tier} style={{ display: 'flex', height: heights[i], borderBottom: '1px solid #262626' }}>
          <div
            style={{
              width: LABEL_WIDTH,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 32,
              fontWeight: 700,
              color: '#111',
              background: COLORS[tier],
            }}
          >
            {tier}
          </div>
          <div
            style={{
              display: 'flex',
              flex: 1,
              flexWrap: wrap ? 'wrap' : 'nowrap',
              alignItems: 'center',
              alignContent: 'center',
              gap: CHIP_GAP,
              padding: `0 ${ROW_PADDING}px`,
              overflow: 'hidden',
              background: '#171717',
            }}
          >
            {names.slice(0, perRow).map((name) => (
              <div
                key={name}
                style={{
                  display: 'flex',
                  padding: '8px 14px',
                  borderRadius: 8,
                  border: '1px solid #333',
                  background: '#0a0a0a',
                  fontSize: 22,
                  whiteSpace: 'nowrap',
                }}
              >
                {chipLabel(name, wrap ? MAX_WRAPPED_NAME : MAX_NAME)}
              </div>
            ))}
            {names.length > perRow && (
              <div
                style={{
                  display: 'flex',
                  padding: '8px 14px',
                  fontSize: 22,
                  color: '#a1a1a1',
                  whiteSpace: 'nowrap',
                }}
              >
                +{names.length - perRow} more
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  )
  const base = {
    width: '100%',
    height: '100%',
    display: 'flex',
    background: '#0a0a0a',
    color: '#fafafa',
    fontFamily: 'sans-serif',
  } as const
  const height = wrap
    ? Math.max(OG_SIZE.height, HEADER_HEIGHT + heights.reduce((sum, h) => sum + h + 1, 2) + PADDING)
    : OG_SIZE.height
  return new ImageResponse(
    options?.aside ? (
      <div style={{ ...base, padding: 56, gap: 48, alignItems: 'center' }}>
        <div style={{ display: 'flex', flexDirection: 'column', width: 420 }}>
          <div style={{ fontSize: 72, fontWeight: 700, letterSpacing: -2 }}>{header.title}</div>
          <div style={{ fontSize: 28, color: '#a1a1a1', marginTop: 12, lineHeight: 1.3 }}>
            {header.subtitle}
          </div>
        </div>
        {board}
      </div>
    ) : (
      <div style={{ ...base, flexDirection: 'column', padding: PADDING }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <div
            style={{ fontSize: 40, fontWeight: 700, maxWidth: 950, overflow: 'hidden', whiteSpace: 'nowrap' }}
          >
            {header.title}
          </div>
          <div style={{ fontSize: 24, color: '#a1a1a1' }}>tierjev</div>
        </div>
        <div style={{ fontSize: 22, color: '#a1a1a1', marginTop: 4 }}>{header.subtitle}</div>
        <div style={{ display: 'flex', marginTop: 24 }}>{board}</div>
      </div>
    ),
    { width: OG_SIZE.width, height },
  )
}
