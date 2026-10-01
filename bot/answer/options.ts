import { generateText, Output } from 'ai'
import { z } from 'zod'
import { buildState, type State } from '@/bot/answer/state'
import type { Candidates, Post } from '@/bot/answer/types'
import { extractWords } from '@/bot/answer/words'
import { log, logError } from '@/bot/log'
import { truncate } from '@/lib/parse'

const MODEL = 'deepseek/deepseek-v4.1-flash'
const TIMEOUT_MS = 15_000
const MAX_OPTIONS = 50
const MAX_CRITERION = 80

const schema = z.object({
  mode: z
    .enum(['pick', 'rank'])
    .describe('pick: the bot replies with one option; rank: it replies with a tier list'),
  criterion: z.string().describe('rank only: what to rank by, e.g. "Best language model"; empty for pick'),
  options: z
    .array(z.object({ name: z.string().max(60), emoji: z.string().describe('One emoji for the option') }))
    .describe('Candidate options'),
})

const INSTRUCTIONS =
  'You receive an X thread as JSON: `thread` holds the earlier posts, `summons` is the post that mentioned the bot. ' +
  'The bot answers the question the summons asks, or the question asked earlier in the thread when the summons only calls the bot. ' +
  'Set mode to "rank" when that question asks to rank, rate, classify, sort or tier several things, or asks for a tier list: ' +
  'the bot then replies with a tier list of every option. Otherwise set mode to "pick": the bot replies with exactly one option. ' +
  'List the candidate options. When the thread names them, copy each as written there, a name, a number or a phrase of at most four words, ' +
  'without the surrounding words of the post; when the thread labels its options with letters or numbers, list the things behind the labels, never the labels. ' +
  `When the question is about a well-known set the thread does not spell out (the countries of South America, the days of the week), list its members yourself, at most ${MAX_OPTIONS}. ` +
  'Never add options to a list the thread already gives, and never invent options for an open question. ' +
  'No duplicates, no @handles, no links. Give each option one emoji that represents it. ' +
  'In rank mode, criterion is the question to rank by, in the language of the summons, starting with Best, Most or Worst or their translation; ' +
  'when the summons names no criterion, rank by which is best, e.g. "Best day of the week". In pick mode leave it empty. ' +
  'Return an empty list when the thread asks nothing that a list of options could answer.'

export type Proposal = z.infer<typeof schema>
export type Propose = (state: State) => Promise<Proposal>
export type Source = 'deepseek' | 'words'
export type Options = {
  candidates: Candidates
  source: Source
  mode: Proposal['mode']
  criterion: string
  // The model listed the members of a well-known set itself, so the options cover every answer.
  wholeSet: boolean
  // Keyed like the candidates.
  emojis: Map<string, string>
}

export const proposeWithDeepSeek: Propose = async (state) => {
  const { output } = await generateText({
    model: MODEL,
    output: Output.object({ schema }),
    instructions: INSTRUCTIONS,
    prompt: JSON.stringify(state),
    maxOutputTokens: 1600,
    providerOptions: { deepseek: { thinking: { type: 'disabled' } } },
    abortSignal: AbortSignal.timeout(TIMEOUT_MS),
  })
  return output ?? { mode: 'pick', criterion: '', options: [] }
}

// DeepSeek proposes the candidates; the thread's own words are the fallback when it fails.
export async function extractOptions(thread: Post[], propose = proposeWithDeepSeek): Promise<Options> {
  try {
    const { mode, criterion, options } = await propose(buildState(thread))
    const candidates: Candidates = new Map()
    const emojis = new Map<string, string>()
    for (const { name, emoji } of options) {
      const text = name.trim()
      const key = text.toLowerCase()
      if (!text || candidates.has(key) || candidates.size >= MAX_OPTIONS) continue
      candidates.set(key, text)
      if (emoji.trim()) emojis.set(key, emoji.trim())
    }
    const text = thread.map((post) => post.text.toLowerCase()).join('\n')
    const unseen = [...candidates.keys()].filter((key) => !text.includes(key)).length
    const wholeSet = unseen > candidates.size / 2
    log('options', { source: 'deepseek', mode, criterion, wholeSet, options: [...candidates.values()] })
    return {
      candidates,
      source: 'deepseek',
      mode,
      criterion: truncate(criterion.trim(), MAX_CRITERION),
      wholeSet,
      emojis,
    }
  } catch (error) {
    logError('options.failed', error)
    return {
      candidates: extractWords(thread),
      source: 'words',
      mode: 'pick',
      criterion: '',
      wholeSet: false,
      emojis: new Map(),
    }
  }
}
