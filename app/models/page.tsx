import type { Metadata } from 'next'
import { TierMaker } from '@/components/tier-maker'
import { models } from './models'

export const metadata: Metadata = {
  title: 'AI Model Tier List',
  description: 'Drag 12 AI models into tiers and share your ranking.',
}

export default function ModelsPage() {
  return <TierMaker fixed={models} />
}
