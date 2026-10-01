import type {
  Experimental_EvaluationAnswer as EvaluationAnswer,
  Experimental_EvaluationQuestion as EvaluationQuestion,
} from 'ai'
import type { Candidates } from '@/bot/answer/types'

export type ChoiceQuestion = Extract<EvaluationQuestion, { type: 'choice' }>
export type ChoiceAnswer = EvaluationAnswer<ChoiceQuestion>

export const NONE = 'none_of_the_above'
const MAX_OPTIONS = 255
const MIN_PROBABILITY = 0.3

export const INSTRUCTIONS =
  'Which option best answers the question asked in the summons, or the question asked earlier in the thread when the summons only calls the bot? ' +
  'This includes polls and other matters of taste: when the options are competing named answers to the same question, pick the one most people would choose, even on a close call. ' +
  'Choose none_of_the_above only when the options do not address the question at all.'

// One option per candidate, escape option last. Candidates come from the thread, so NONE cannot collide.
// A whole set covers every possible answer, so it gets no escape: Jev took it for matters of taste.
export function choiceQuestion(candidates: Candidates, wholeSet = false): ChoiceQuestion {
  const options = [...candidates.keys()].slice(0, MAX_OPTIONS - 1)
  return {
    type: 'choice',
    instructions: wholeSet ? WHOLE_SET_INSTRUCTIONS : INSTRUCTIONS,
    criteria: {
      ...Object.fromEntries(options.map((option) => [option, null])),
      ...(!wholeSet && { [NONE]: 'None of the options correctly answers the question' }),
    },
  }
}

const WHOLE_SET_INSTRUCTIONS =
  'Which option best answers the question asked in the summons, or the question asked earlier in the thread when the summons only calls the bot? ' +
  'The options are every possible answer. For matters of taste, pick the one most people would choose, even on a close call.'

export const topProbability = ({ choice, probabilities }: ChoiceAnswer) => probabilities?.[choice] ?? 0

// The text to reply with, or null when the bot should stay quiet.
export function decide(answer: ChoiceAnswer, candidates: Candidates): string | null {
  if (answer.choice === NONE || topProbability(answer) < MIN_PROBABILITY) return null
  return candidates.get(answer.choice) ?? null
}
