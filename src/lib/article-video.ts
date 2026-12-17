// ============================================================================
// 칼럼 본문 영상 — 관리자 편집기(public/static/js/rte-video.js)가 넣는
//   <figure class="art-video [is-tall]" data-added="YYYY-MM-DD"> … </figure> 를 다룬다.
//   · 올린 파일 : <video src="/api/videos/<이름>.mp4" poster="/api/images/…">
//   · 유튜브    : <iframe src="https://www.youtube-nocookie.com/embed/<id>">
// ============================================================================
import type { Context } from 'hono'
import type { Bindings } from './bindings'

export const VIDEO_KEY_RE = /^[a-z0-9]{8,40}\.mp4$/
/** 한 조각 크기(R2 멀티파트 최소 5MB)와 파일 한도 — rte-video.js 와 같은 값 */
export const VIDEO_PART = 10 * 1024 * 1024
export const VIDEO_MAX = 200 * 1024 * 1024

const FIG_RE = /<figure\b[^>]*\bclass="[^"]*\bart-video\b[^"]*"[^>]*>[\s\S]*?<\/figure>/gi

export const hasArticleVideo = (html: string) => /\bart-video\b/.test(html || '')

export const ARTICLE_VIDEO_CSS = `
  .prose .art-video{margin:2.2rem auto;max-width:100%}
  .prose .art-video video,.prose .art-video iframe{display:block;width:100%;height:auto;aspect-ratio:16/9;border:0;border-radius:12px;background:#0d1524}
  .prose .art-video.is-tall{max-width:min(360px,100%)}
  .prose .art-video.is-tall video,.prose .art-video.is-tall iframe{aspect-ratio:9/16}
  .prose .art-video figcaption{margin-top:.7rem;text-align:center;font-size:.86rem;line-height:1.6;color:var(--mist);word-break:keep-all}`

const unesc = (s: string) => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')

/** 본문 영상 → VideoObject. 미리보기 사진이 없는 영상은 넣지 않는다(구글 필수 항목). */
export function videoSchemas(html: string, o: { base: string; url: string; title: string; description: string; date: string }) {
  const out: any[] = []
  for (const fig of String(html || '').match(FIG_RE) || []) {
    const cap = unesc((fig.match(/<figcaption[^>]*>([\s\S]*?)<\/figcaption>/i)?.[1] || '').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim()
    const added = fig.match(/\bdata-added="(\d{4}-\d{2}-\d{2})"/)?.[1]
    const yt = fig.match(/youtube-nocookie\.com\/embed\/([\w-]{11})/)?.[1]
    const file = fig.match(/\bsrc="(\/api\/videos\/[a-z0-9]+\.mp4)"/)?.[1]
    const poster = fig.match(/\bposter="(\/api\/images\/[^"]+)"/)?.[1]
    const thumb = yt ? `https://i.ytimg.com/vi/${yt}/hqdefault.jpg` : poster ? o.base + poster : ''
    if (!thumb || (!yt && !file)) continue
    out.push({
      '@type': 'VideoObject',
      '@id': `${o.url}#video-${out.length + 1}`,
      name: cap || o.title,
      description: cap || o.description,
      thumbnailUrl: thumb,
      uploadDate: added ? `${added}T00:00:00+09:00` : o.date,
      ...(yt ? { embedUrl: `https://www.youtube-nocookie.com/embed/${yt}` } : { contentUrl: o.base + file }),
      inLanguage: 'ko',
    })
  }
  return out
}

/** R2 영상 재생 — 아이폰은 구간 요청(Range)에 206 으로 답해야 재생된다. */
export async function serveVideo(c: Context<{ Bindings: Bindings }>) {
  const name = c.req.param('key') || ''
  if (!VIDEO_KEY_RE.test(name)) return c.notFound()
  const key = `videos/${name}`
  const head = await c.env.R2.head(key)
  if (!head) return c.notFound()
  const size = head.size
  const headers: Record<string, string> = {
    'Content-Type': 'video/mp4',
    'Accept-Ranges': 'bytes',
    'Cache-Control': 'public, max-age=2592000',
    ETag: head.httpEtag,
  }
  const m = (c.req.header('range') || '').match(/^bytes=(\d*)-(\d*)$/)
  if (m && (m[1] || m[2])) {
    const start = m[1] ? Number(m[1]) : Math.max(0, size - Number(m[2]))
    const end = m[1] && m[2] ? Math.min(Number(m[2]), size - 1) : size - 1
    if (start >= size || start > end) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } })
    headers['Content-Range'] = `bytes ${start}-${end}/${size}`
    headers['Content-Length'] = String(end - start + 1)
    if (c.req.method === 'HEAD') return new Response(null, { status: 206, headers })
    const part = await c.env.R2.get(key, { range: { offset: start, length: end - start + 1 } })
    return part ? new Response(part.body, { status: 206, headers }) : c.notFound()
  }
  headers['Content-Length'] = String(size)
  if (c.req.method === 'HEAD') return new Response(null, { headers })
  const obj = await c.env.R2.get(key)
  return obj ? new Response(obj.body, { headers }) : c.notFound()
}
