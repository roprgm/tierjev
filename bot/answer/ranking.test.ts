import { expect, test } from 'bun:test'
import { rankingImage } from '@/bot/answer/ranking'
import { TIERS } from '@/lib/types'

// Width and height sit at fixed offsets of a PNG's IHDR chunk.
const size = (png: Buffer) => ({ width: png.readUInt32BE(16), height: png.readUInt32BE(20) })

const ranking = (count: number) => {
  const items = Array.from({ length: count }, (_, i) => ({ name: `Country number ${i}`, emoji: '🏳️' }))
  const placements = items.map((it, i) => ({ name: it.name, tier: TIERS[Math.floor((i * 6) / count)] }))
  return { criterion: 'Best country to live in', items, placements }
}

test('renders a short ranking about the size of a social card', async () => {
  const { width, height } = size(await rankingImage(ranking(5)))
  expect(width).toBe(1200)
  expect(height).toBeLessThan(700)
})

test('grows the image to show every option of a long ranking', async () => {
  const { width, height } = size(await rankingImage(ranking(40)))
  expect(width).toBe(1200)
  expect(height).toBeGreaterThan(800)
})
