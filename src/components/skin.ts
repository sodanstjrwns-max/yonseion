// ============================================================================
// 새 디자인 「빛이 통과하는 치아」 공통 부품 (2026-12-29)
//   · 첫 장면(hero) = 밤 배경 + 전원 고리. ring 값마다 고리 모양이 다르다(public/static/on/sub.js).
//   · 본문은 sheet() 안에 넣는다. 끝 상담 띠는 band().
//   · 스타일: public/static/on/on.css(공통·홈) + sub.css(하위). 이름표는 짧은 영문이라 새로 쓸 때 겹침을 먼저 찾을 것.
// ============================================================================
import { html, raw } from 'hono/html'
import { clinic } from '../data/clinic'

type H = ReturnType<typeof raw> | ReturnType<typeof html> | string

/** 링크 끝 화살표 */
export const AR = raw('<svg class="ar" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg>')

export const esc = (s: unknown) => String(s ?? '').replace(/&(?!(?:[a-z]+|#\d+);)/gi, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** 글자마다 얇은 글자 → 굵은 글자로 켜진다. 낱말은 줄 안에서 끊기지 않는다. */
export function letters(t: string): string {
  const m = t.match(/^(.{4,}?) (\([^)]+\))$/)
  if (m) return `${letters(m[1])} <small>${letters(m[2])}</small>`
  if (t.includes('\n')) return t.split('\n').map(letters).join('<br>')
  return t.split(' ').map((w) => `<span class="w1">${Array.from(w).map((c) => `<span class="c" data-c="${esc(c)}">${esc(c)}</span>`).join('')}</span>`).join(' ')
}

/** 첫 장면 뒤에 켜지는 큰 글자 */
export const glyph = (g: string) => `<div class="gl${Array.from(g).length > 1 ? ' gl-w' : ''}" aria-hidden="true">${Array.from(g).map((c) => `<span class="c" data-c="${esc(c)}"></span>`).join('')}</div>`

const TX3D: Record<string, string> = { 'esthetic-prosthetics': 'esthetic', 'all-on-x': 'allonx', 'adhesive-restoration': 'adhesive', 'implant-guide': 'guide', conservative: 'conservative', 'tmj-occlusion': 'tmj' }
export const tx3d = (slug: string) => TX3D[slug] || 'esthetic'
/** 진료별 3D 그림(꺼짐·켜짐 두 장) */
export function obj3d(slug: string): string {
  const k = tx3d(slug)
  const im = (s: string, c: string) => `<img class="${c}" src="/static/on/tx/${k}-${s}-1000.webp" srcset="/static/on/tx/${k}-${s}-1000.webp 1000w,/static/on/tx/${k}-${s}-2000.webp 2000w" sizes="(max-width:899px) 80vw, 80vh" alt="" width="2000" height="2000">`
  return `<div class="ob" aria-hidden="true">${im('off', 'off')}${im('on', 'onn')}</div>`
}
const LOBBY = '<div class="bg"><img src="/static/on/img/lobby-3200.webp" srcset="/static/on/img/lobby-1600.webp 1600w,/static/on/img/lobby-3200.webp 3200w" sizes="100vw" width="3200" height="2133" alt=""></div>'
export const lobbyBg = LOBBY
export const heroTooth = '<div class="ob ht" aria-hidden="true"><img class="off" src="/static/on/hero-off-1000.webp" alt="" width="1000" height="1389"><img class="onn" src="/static/on/hero-on-1000.webp" alt="" width="1000" height="1389"></div>'
export const scrubTooth = '<div class="ob sc3" aria-hidden="true"><img class="off" src="/static/on/hero-off-1000.webp" srcset="/static/on/hero-off-1000.webp 1000w,/static/on/hero-off-2000.webp 2000w" sizes="70vh" alt="" width="2000" height="2778"><img class="onn" src="/static/on/hero-on-1000.webp" srcset="/static/on/hero-on-1000.webp 1000w,/static/on/hero-on-2000.webp 2000w" sizes="70vh" alt="" width="2000" height="2778"><canvas></canvas></div>'
/** 원장 사진 — n: 1 정면 · 2 다른 컷 */
export const portrait = (n: 1 | 2, alt: string, sizes: string, attrs = '') => `<img src="/static/on/img/doc${n}-${attrs ? 900 : n === 1 ? 1800 : 900}.webp" srcset="/static/on/img/doc${n}-900.webp 900w,/static/on/img/doc${n}-1800.webp 1800w" sizes="${sizes}" width="1800" height="2700" alt="${alt}"${attrs}>`

export type Crumb = { name: string; url: string }[]
const crumbNav = (c: Crumb) => `<nav class="cr" aria-label="이동 경로">${c.map((it, i) => (i < c.length - 1 ? `<a href="${it.url}">${esc(it.name)}</a>` : `<span>${esc(it.name)}</span>`)).join('')}</nav>`

export interface HeroOpts {
  h1: string            // 글자 그대로(줄바꿈은 \n)
  eb?: string
  lead?: H              // <p class="ld">…</p>
  obj?: string          // glyph()·obj3d() 등
  extra?: H             // 버튼 줄
  crumb?: Crumb
  kind?: 'c' | 'big' | 'photo' | 'scrub'
  ring?: 'power' | 'port' | 'ceil' | 'orbit' | 'clock' | 'half' | 'arc' | 'radar' | 'ticks'
}
export function hero(o: HeroOpts) {
  const plain = o.h1.replace(/ \([^)]+\)$/, '')
  const n = o.h1.includes('\n') ? Math.max(...o.h1.split('\n').map((x) => Array.from(x).length)) + 5 : Array.from(plain.replace(/ /g, '')).length
  const z = n <= 9 ? 1 : n <= 17 ? 2 : n <= 30 ? 3 : 4
  return raw(`<section class="sh k-${o.kind || 'c'}" data-ring="${o.ring || 'power'}"><canvas class="sh-cv" aria-hidden="true"></canvas>${o.obj || ''}
<div class="sh-t">${o.crumb ? crumbNav(o.crumb) : ''}${o.eb ? `<p class="eb">${esc(o.eb)}</p>` : ''}<h1 class="z${z}">${letters(o.h1)}</h1>${o.lead || ''}${o.extra || ''}</div></section>`)
}

export const BOOK_CALL = `<a class="bt" href="/reservation">예약 상담 ${AR}</a><a class="tl" href="tel:${clinic.phoneRaw}">${clinic.phone}</a>`
/** 끝 상담 띠 */
export function band(h2 = '당신의 미소, <br>지금 다시 켜질 수 있습니다.', p = '<p class="ld">진단부터 차근차근. 부담 없이 상담부터 시작하세요.</p>', btns: string = BOOK_CALL) {
  return raw(`<section class="bd"><div class="bd-in"><a class="bd-r" href="/reservation" aria-label="예약 상담 신청" tabindex="-1"><svg viewBox="0 0 200 200" aria-hidden="true"><path d="M62 38a74 74 0 1 0 76 0M100 8v52"/></svg><img src="/static/on/hero-on-1000.webp" alt="" width="1000" height="1389" loading="lazy"></a><div><h2>${h2}</h2>${p}<p class="acts">${btns}</p></div></div></section>`)
}
export const bandBook = (h2: string, text = '예약 상담 신청') => band(h2, '', `<a class="bt" href="/reservation">${text} ${AR}</a>`)

/** 질문과 답 — 접힌 채로도 글이 문서에 있다 */
export const qa = (f: { q: string; a: string }) => `<details class="qa"><summary>${f.q}</summary><div><p>${f.a}</p></div></details>`

/** 편집기·외부 문서에서 붙여 온 인라인 꾸밈 중 굵기·기울임·정렬·영상 비율만 남긴다 */
export function cleanInline(h: string): string {
  return String(h || '').replace(/(<(\w+)\b[^>]*?)\sstyle\s*=\s*("[^"]*"|'[^']*')/gi, (_m, pre, tag, v) => {
    const keep = String(v).slice(1, -1).split(';').map((d) => d.trim())
      .filter((d) => /^(font-weight\s*:\s*(bold|[6-9]00)|font-style\s*:\s*italic|text-align\s*:\s*(center|right)|text-decoration[\w-]*\s*:\s*[^;]*underline)/i.test(d) || (/^(video|iframe)$/i.test(tag) && /^aspect-ratio/i.test(d)))
    return keep.length ? `${pre} style="${keep.join(';').replace(/"/g, '')}"` : pre
  }).replace(/\s(?:face|size)=("[^"]*"|'[^']*')/gi, '')
}
