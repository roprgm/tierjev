import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { rankingImage } from '@/bot/answer/ranking'
import type { Post } from '@/bot/answer/types'
import { answerThread } from '@/bot/answer/verdict'
import { required } from './env'

const IMAGE_PATH = join(tmpdir(), 'tierjev-ranking.png')

const texts = process.argv.slice(2)
if (texts.length === 0) {
  console.error('Usage: bun run bot:ask "<post>" ["<reply>" ...] "<post that mentions the bot>"')
  process.exit(1)
}
required('AI_GATEWAY_API_KEY')

const posts: Post[] = texts.map((text, i) => ({ id: String(i + 1), text, authorUsername: `user${i + 1}` }))
const { reply, confidence, ranking } = await answerThread(posts)
if (ranking) {
  await Bun.write(IMAGE_PATH, await rankingImage(ranking))
  console.log(`Reply: ${reply} with the tier board in ${IMAGE_PATH}`)
} else console.log(reply ? `Reply: ${reply} (confidence ${confidence})` : 'No reply')
