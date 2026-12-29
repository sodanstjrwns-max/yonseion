import { raw } from 'hono/html'
import { Layout, Sub } from '../components/layout'
import { AR, hero } from '../components/skin'
import { clinic } from '../data/clinic'

/** 없는 주소(404) — 상태 코드는 index.tsx 가 붙인다 */
export function NotFoundPage() {
  return Layout({
    title: `페이지를 찾을 수 없습니다 | ${clinic.nameKo}`,
    description: '요청하신 페이지가 이동되었거나 존재하지 않습니다.',
    path: '', // 대표 주소·og:url 을 싣지 않는다
    robots: 'noindex',
    bodyClass: 'nf',
  }, Sub(hero({
    kind: 'big', h1: '페이지를 찾을 수 없습니다', lead: '<p class="ld">요청하신 페이지가 이동되었거나 존재하지 않습니다.</p>',
    extra: `<p class="acts"><a class="bt" href="/">홈으로 ${AR}</a><a class="tl" href="/treatments">진료 안내 ${AR}</a></p>`,
  }), raw('')))
}
