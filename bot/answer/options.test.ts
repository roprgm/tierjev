import { expect, test } from 'bun:test'
import { extractOptions } from '@/bot/answer/options'
import type { Post } from '@/bot/answer/types'

const pick = (options: string[]) => ({
  mode: 'pick' as const,
  criterion: '',
  options: options.map((name) => ({ name, emoji: '' })),
})

const thread: Post[] = [
  { id: '1', text: 'Largest planet: Mars or Jupiter?', authorUsername: 'alice', lang: 'en' },
  { id: '2', text: '@alice @tierjev', authorUsername: 'bob', lang: 'en' },
]

test('sends the thread state and keeps the proposed options trimmed and deduped', async () => {
  const states: unknown[] = []
  const propose = async (state: unknown) => {
    states.push(state)
    return pick(['Jupiter', ' Mars ', 'jupiter', ''])
  }
  const { candidates, source, mode, wholeSet } = await extractOptions(thread, propose)
  expect(source).toBe('deepseek')
  expect(mode).toBe('pick')
  expect(wholeSet).toBe(false)
  expect([...candidates]).toEqual([
    ['jupiter', 'Jupiter'],
    ['mars', 'Mars'],
  ])
  expect(states[0]).toEqual({
    thread: [{ from: '@alice', text: 'Largest planet: Mars or Jupiter?' }],
    summons: { from: '@bob', text: '@alice @tierjev' },
  })
})

test('returns no candidates when the model proposes none', async () => {
  expect((await extractOptions(thread, async () => pick([]))).candidates.size).toBe(0)
})

test('keeps the mode, the criterion and an emoji per option, capped at fifty options', async () => {
  const options = Array.from({ length: 55 }, (_, i) => ({ name: `Country ${i}`, emoji: i ? '🏳️' : ' ' }))
  const { mode, criterion, candidates, emojis, wholeSet } = await extractOptions(thread, async () => ({
    mode: 'rank',
    criterion: ' Best country to live in ',
    options,
  }))
  expect(mode).toBe('rank')
  expect(criterion).toBe('Best country to live in')
  expect(candidates.size).toBe(50)
  expect(wholeSet).toBe(true)
  expect(emojis.has('country 0')).toBe(false)
  expect(emojis.get('country 1')).toBe('🏳️')
})

test('falls back to the words of the thread when the model fails', async () => {
  const { candidates, source, mode } = await extractOptions(thread, async () => {
    throw new Error('gateway down')
  })
  expect(source).toBe('words')
  expect(mode).toBe('pick')
  expect([...candidates.keys()]).toEqual(['largest', 'planet', 'mars', 'jupiter'])
})
