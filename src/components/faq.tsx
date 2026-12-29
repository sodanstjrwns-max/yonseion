import { raw } from 'hono/html'
import type { Faq } from '../data/faqs'
import { qa } from './skin'

export function FaqAccordion(faqs: Faq[]) {
  return raw(`<div>${faqs.map(qa).join('')}</div>`)
}
