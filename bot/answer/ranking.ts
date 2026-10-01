import { isUnsafe, type Scored, scoreItems, toTiers } from '@/lib/jev'
import { boardImage } from '@/lib/og'
import { type Item, type Placement, TIERS } from '@/lib/types'

// Jev answers 40 questions reliably; longer lists are scored in batches against the whole list.
const BATCH = 25

export type Ranking = { criterion: string; items: Item[]; placements: Placement[] }
export type Rank = (criterion: string, items: Item[]) => Promise<Placement[] | null>

// The web's scoring and curve, behind the same safety check as a public share. Null when it fails that check.
export const rankWithJev: Rank = async (criterion, items) => {
  if (await isUnsafe(`${criterion}. ${items.map((it) => it.name).join(', ')}`)) return null
  const scored: Scored[] = []
  for (let start = 0; start < items.length; start += BATCH) {
    scored.push(...(await scoreItems(criterion, items.slice(start, start + BATCH), items)))
  }
  return toTiers(scored)
}

// The tier board as a PNG, every option shown, best first within each tier.
export async function rankingImage({ criterion, items, placements }: Ranking): Promise<Buffer> {
  const emojis = new Map(items.map((it) => [it.name, it.emoji]))
  const label = (name: string) => (emojis.get(name) ? `${emojis.get(name)} ${name}` : name)
  const rows = TIERS.map((tier) => ({
    tier,
    names: placements.filter((p) => p.tier === tier).map((p) => label(p.name)),
  }))
  const image = boardImage(rows, { title: criterion, subtitle: 'Ranked by Jev' }, { wrap: true })
  return Buffer.from(await image.arrayBuffer())
}
