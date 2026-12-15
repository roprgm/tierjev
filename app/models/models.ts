import type { TierSet } from '@/lib/types'

export const models: TierSet = {
  id: 'ai-models',
  title: 'AI Models',
  emoji: '🤖',
  criterion: 'Best overall capability and impact',
  items: [
    { name: 'GPT 6.2 Sol', image: '/icons/openai.svg' },
    { name: 'GPT 6.1 Terra', image: '/icons/openai.svg' },
    { name: 'GPT 6 Luna', image: '/icons/openai.svg' },
    { name: 'GPT 6.3 Astra', image: '/icons/openai.svg' },
    { name: 'Claude Opus 5.5', image: '/icons/claude.svg' },
    { name: 'Claude Sonnet 5.5', image: '/icons/claude.svg' },
    { name: 'Claude Haiku 5.5', image: '/icons/claude.svg' },
    { name: 'Claude Fable 5.2', image: '/icons/claude.svg' },
    { name: 'Gemini 4 Neon', image: '/icons/gemini.png' },
    { name: 'Gemini 4 Carbon', image: '/icons/gemini.png' },
    { name: 'Muse Wonder Full', image: '/icons/muse.svg' },
    { name: 'Grok 4.7', image: '/icons/grok.svg' },
  ],
}
