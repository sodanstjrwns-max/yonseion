// ============================================================================
// 공개 API — 예약 접수 / 조회수 집계 / 이미지 서빙
// ============================================================================
import { serveVideo } from '../lib/article-video'
import { Hono } from 'hono'
import type { Bindings } from '../lib/bindings'
import { Store, newId } from '../lib/store'
import { canSeeMemberPhotos, isBot } from '../lib/auth'
import { isMemberPhotoKey } from '../lib/member-photos'
import type { Reservation, Notice } from '../data/types'
import { STATS_KEY, MASTER_KEY } from './stats'
import { POPUP_MAX, sortedActivePopups } from '../lib/popups'

export const api = new Hono<{ Bindings: Bindings }>()

// --- 실예약 로컬 통계 (PF 중앙 대시보드 수집용) — 개인정보 없이 건수만 반환 ---
api.get('/local-stats', async (c) => {
  const key = c.req.query('key')
  if (key !== STATS_KEY && key !== MASTER_KEY) return c.notFound()
  if (!c.env.R2) return c.json({ supported: false })
  try {
    const now = Date.now()
    const d28 = 28 * 24 * 60 * 60 * 1000
    let cur = 0
    let prev = 0
    const store = new Store(c.env.R2)
    const idx = await store.index<{ createdAt?: string }>('reservations')
    if (idx.length > 0) {
      for (const it of idx) {
        const ts = it.createdAt ? Date.parse(it.createdAt) : NaN
        if (!Number.isFinite(ts)) continue
        if (ts >= now - d28) cur++
        else if (ts >= now - 2 * d28) prev++
      }
    } else {
      // 인덱스가 없으면 R2 객체 업로드 시각으로 집계
      let cursor: string | undefined
      do {
        const res = await c.env.R2.list({ prefix: 'reservations/', cursor })
        for (const obj of res.objects) {
          if (obj.key.endsWith('_index.json')) continue
          const ts = obj.uploaded ? obj.uploaded.getTime() : NaN
          if (!Number.isFinite(ts)) continue
          if (ts >= now - d28) cur++
          else if (ts >= now - 2 * d28) prev++
        }
        cursor = res.truncated ? res.cursor : undefined
      } while (cursor)
    }
    return c.json({ supported: true, tables: [{ name: 'reservations', cur, prev }], total: { cur, prev } })
  } catch {
    return c.json({ supported: false })
  }
})

// --- 활성 팝업 공지 조회 (메인 히어로 팝업용) ---
api.get('/popups', async (c) => {
  const store = new Store(c.env.R2)
  const idx = await store.index<{ id: string; popup?: boolean; published?: boolean; popupUntil?: string; pinned?: boolean; createdAt?: string }>('notices')
  // 활성(KST 오늘 기준) → 고정 먼저·최신순, 최대 5건 동시 표시
  const active = sortedActivePopups(idx)
  const out: Array<{ id: string; title: string; contentHtml: string; image?: string; link?: string }> = []
  for (const it of active.slice(0, POPUP_MAX)) {
    const n = await store.getJSON<Notice>(`notices/${it.id}.json`)
    if (n && n.popup && n.published) {
      out.push({ id: n.id, title: n.title, contentHtml: n.contentHtml, image: n.image, link: n.link })
    }
  }
  return c.json({ ok: true, popups: out }, 200, {
    'Cache-Control': 'public, max-age=120',
  })
})

// --- 예약 접수 ---
api.post('/reservations', async (c) => {
  let body: Record<string, unknown>
  try { body = await c.req.json() } catch { return c.json({ ok: false, error: '잘못된 요청입니다.' }, 400) }

  const name = String(body.name || '').trim().slice(0, 30)
  const phone = String(body.phone || '').trim().slice(0, 20)
  if (!name || !phone) return c.json({ ok: false, error: '성함과 연락처를 입력해 주세요.' }, 400)
  if (!/^[\d\s\-+().]{8,20}$/.test(phone)) return c.json({ ok: false, error: '연락처 형식을 확인해 주세요.' }, 400)
  if (!body.agreePrivacy) return c.json({ ok: false, error: '개인정보 수집·이용 동의가 필요합니다.' }, 400)

  const rsv: Reservation = {
    id: newId('rsv_'),
    name,
    phone,
    treatment: String(body.treatment || '').slice(0, 60),
    preferredDate: String(body.preferredDate || '').slice(0, 60),
    message: String(body.message || '').slice(0, 800),
    status: 'new',
    createdAt: new Date().toISOString(),
  }

  // R2 주 저장
  const store = new Store(c.env.R2)
  await store.putJSON(`reservations/${rsv.id}.json`, rsv)
  const idx = await store.index<{ id: string; name: string; createdAt: string }>('reservations')
  idx.unshift({ id: rsv.id, name: rsv.name, createdAt: rsv.createdAt })
  await store.setIndex('reservations', idx.slice(0, 1000))

  // D1 인덱스 (빠른 조회용 — 실패해도 접수는 성공)
  try {
    await c.env.DB.prepare(
      'INSERT INTO reservation_index (id, name, phone, treatment, status) VALUES (?, ?, ?, ?, ?)'
    ).bind(rsv.id, rsv.name, rsv.phone, rsv.treatment, rsv.status).run()
  } catch { /* D1 미연결 환경 폴백 */ }

  return c.json({ ok: true, id: rsv.id })
})

// --- 조회수 집계 (봇 제외) ---
api.post('/views/:type/:id', async (c) => {
  const type = c.req.param('type')
  const id = c.req.param('id')
  if (!['case', 'column', 'notice'].includes(type)) return c.json({ ok: false }, 400)
  const ua = c.req.header('user-agent') || ''
  try {
    await c.env.DB.prepare(
      'INSERT INTO page_views (content_type, content_id, is_bot) VALUES (?, ?, ?)'
    ).bind(type, id, isBot(ua) ? 1 : 0).run()
  } catch { /* noop */ }
  return c.json({ ok: true })
})

api.get('/views/:type/:id', async (c) => {
  const type = c.req.param('type')
  const id = c.req.param('id')
  try {
    const row = await c.env.DB.prepare(
      'SELECT COUNT(*) AS n FROM page_views WHERE content_type = ? AND content_id = ? AND is_bot = 0'
    ).bind(type, id).first<{ n: number }>()
    return c.json({ ok: true, views: row?.n || 0 })
  } catch {
    return c.json({ ok: true, views: 0 })
  }
})

// --- 칼럼 본문 영상 ---
api.get('/videos/:key', serveVideo)

// --- R2 이미지 서빙 ---
api.get('/images/:key{.+}', async (c) => {
  const key = c.req.param('key')
  // 치료 전후 사진은 회원 전용 — 주소를 직접 열어도 로그인 없이는 안 보인다 (lib/member-photos.ts)
  const memberOnly = isMemberPhotoKey(key)
  if (memberOnly && !(await canSeeMemberPhotos(c, c.env))) {
    return c.text('회원 전용 사진입니다. 로그인하시면 보실 수 있습니다.', 403, { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex, noimageindex' })
  }
  const obj = await c.env.R2.get(`images/${key}`)
  if (!obj) return c.notFound()
  const headers: Record<string, string> = {
    'Content-Type': obj.httpMetadata?.contentType || 'image/jpeg',
    'Cache-Control': memberOnly ? 'private, no-store' : 'public, max-age=86400',
  }
  if (memberOnly) headers['X-Robots-Tag'] = 'noindex, noimageindex'
  // 안모(얼굴) 사례 사진 — 이미지 검색 색인 제외
  if (key.startsWith('face-')) headers['X-Robots-Tag'] = 'noindex, noimageindex'
  return new Response(obj.body, { headers })
})
