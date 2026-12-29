import { html, raw } from 'hono/html'
import { Layout, Sub } from '../components/layout'
import { AR, band, cleanInline, glyph, hero } from '../components/skin'
import { articleEndCta } from '../components/article-end-cta'
import { clinic } from '../data/clinic'
import { columnHubLine, htmlHasHubLink } from '../lib/hub-link'
import { getTreatment, treatments as ALL_TREATMENTS } from '../data/treatments'
import { answerSummary, faqsFromArticleHtml, enhanceArticleImages, caseAutoSummary, flatText, clipSentences, kstYmd } from '../lib/column-seo'
import { getDoctor } from '../data/doctors'
import { columnDoctor, CLINIC_GENERAL_INFO_NOTE } from '../lib/authorship'
import { breadcrumbSchema, articleSchema } from '../lib/schema'
import type { CaseItem, Column, Notice } from '../data/types'
import { autoLink } from '../lib/inlink'
import { getMergedVideos } from '../lib/youtube'
import { videoSchemas } from '../lib/article-video'
import { isThinNotice, NOINDEX_FOLLOW } from '../lib/thin-content'
import { columnThumbLite } from '../lib/column-og'
import { hasMemberPhoto, isMemberPhoto, lockMemberPhotos, memberPhotoLock } from '../lib/member-photos'

const fmt = (iso: string) => (iso || '').slice(0, 10).replace(/-/g, '.')
const BASE = clinic.domain
export const LIST_PER = 12
const escA = (s: any) => String(s ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** 서버 렌더 페이지네이션 — 1페이지는 쿼리 없는 주소, 나머지 ?page=N (a 링크) */
function pagerHtml(base: string, page: number, pages: number): string {
  if (pages <= 1) return ''
  const href = (n: number) => (n === 1 ? base.replace(/[?&]$/, '') : `${base}page=${n}`)
  return `<nav class="list-pager" aria-label="페이지">${Array.from({ length: pages }, (_, i) => i + 1).map((n) => `<a href="${href(n)}"${n === page ? ' aria-current="page"' : ''}>${n}</a>`).join('')}</nav>`
}

/** 편집기에서 쓴 본문을 화면용으로 — 붙여 온 글꼴·크기 꾸밈과 빈 줄을 걷고, 표는 좁은 화면에서 옆으로 밀리게 한다 */
function articleHtml(h: string): string {
  let out = cleanInline(h)
  for (let n = 0, prev = ''; n < 4 && prev !== out; n++) {
    prev = out
    out = out.replace(/<(p|div|span)\b[^>]*>(?:\s|&nbsp;|\u200b|<br\s*\/?>)*<\/\1>/gi, '')
  }
  return out.replace(/<table\b[\s\S]*?<\/table>/gi, (t) => `<div class="table-scroll">${t}</div>`)
}

/** 목록 CollectionPage + ItemList + Breadcrumb (@graph) */
function collectionGraph(opts: { path: string; name: string; total: number; offset: number; items: { name: string; path: string }[]; crumb: { name: string; url: string }[] }) {
  const url = BASE + opts.path
  const bc: any = breadcrumbSchema(opts.crumb); delete bc['@context']; bc['@id'] = url + '#breadcrumb'
  return {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'CollectionPage', '@id': url + '#webpage', url, name: opts.name, inLanguage: 'ko', isPartOf: { '@id': BASE + '/#website' }, mainEntity: { '@id': url + '#itemlist' }, breadcrumb: { '@id': url + '#breadcrumb' } },
      { '@type': 'ItemList', '@id': url + '#itemlist', name: opts.name, numberOfItems: opts.total, itemListOrder: 'https://schema.org/ItemListOrderDescending',
        itemListElement: opts.items.map((it, i) => ({ '@type': 'ListItem', position: opts.offset + i + 1, name: it.name, url: BASE + it.path })) },
      bc,
    ],
  }
}
const byNewest = <T extends { createdAt?: string }>(a: T, b: T) => String(b.createdAt || '').localeCompare(String(a.createdAt || ''))

// 본문 H2에 anchor id 부여 + 목차(TOC) 추출
function buildToc(htmlStr: string): { html: string; toc: { id: string; text: string; level: number }[] } {
  const toc: { id: string; text: string; level: number }[] = []
  let i = 0
  // H2·H3 모두 목차에 포함 (원장/직원 누구나 소제목만 넣으면 목차 자동 생성)
  const out = htmlStr.replace(/<(h2|h3)(\s[^>]*)?>([\s\S]*?)<\/\1>/gi, (_m, tag, attr, inner) => {
    const text = String(inner).replace(/<[^>]+>/g, '').trim()
    if (!text) return _m
    const id = `sec-${++i}`
    toc.push({ id, text, level: tag.toLowerCase() === 'h3' ? 3 : 2 })
    // 외부 복붙으로 제목 태그·내부 span에 인라인 글자크기가 박혀 있으면 제거해
    // 사이트의 제목 스타일(크게·굵게)이 항상 적용되도록 함
    const cleanAttr = String(attr || '').replace(/\sstyle\s*=\s*("[^"]*"|'[^']*')/gi, '')
    const cleanInner = String(inner).replace(/\s(?:style|face|color|size)\s*=\s*("[^"]*"|'[^']*')/gi, '')
    return `<${tag} id="${id}"${cleanAttr}>${cleanInner}</${tag}>`
  })
  return { html: out, toc }
}
// 읽기 시간 (한글 기준 분당 ~500자)
function readingMin(htmlStr: string): number {
  const text = String(htmlStr).replace(/<[^>]+>/g, '')
  return Math.max(1, Math.round(text.length / 500))
}

function emptyState(label: string, sub: string) {
  return `<div class="empty-state"><p class="t">${label}</p>
    <p class="s">${sub}</p>
  </div>`
}

// ============================================================================
// 비포/애프터 케이스 갤러리
// ============================================================================
export function CasesGalleryPage(items: CaseItem[], filter?: string, pageQ = 1) {
  const published = items.filter((x) => x.published).sort(byNewest)
  const cats = [...new Set(published.map((x) => x.treatmentSlug))]
  const cat = filter && cats.includes(filter) ? filter : ''
  const all = cat ? published.filter((x) => x.treatmentSlug === cat) : published
  const total = all.length
  const pages = Math.max(1, Math.ceil(total / LIST_PER))
  const page = Math.min(Math.max(1, pageQ), pages)
  const offset = (page - 1) * LIST_PER
  const list = all.slice(offset, offset + LIST_PER)
  const catT = cat ? getTreatment(cat) : undefined
  const crumb = [{ name: '홈', url: '/' }, { name: '비포 / 애프터', url: '/cases/gallery' }, ...(catT ? [{ name: catT.name, url: `/cases/gallery?treatment=${cat}` }] : [])]
  const qs = [cat ? `treatment=${cat}` : '', page > 1 ? `page=${page}` : ''].filter(Boolean).join('&')
  const path = `/cases/gallery${qs ? `?${qs}` : ''}`
  const pageSuffix = page > 1 ? ` (${page}페이지)` : ''

  const top = hero({
    ring: 'half', obj: glyph('전후'), crumb, eb: 'Before & After', h1: catT ? `${catT.name} 치료 전후 케이스` : '치료 전후 케이스',
    lead: '<p class="ld">연세온치과에서 진행한 치료의 전후 기록입니다.<br>치료 결과는 개인의 구강 상태에 따라 다를 수 있습니다.</p>',
  })
  const body = html`
  <section class="section--tight">
    <div class="container">
      ${raw(cats.length ? `
      <nav class="faq-tabs" aria-label="케이스 분류">
        <a href="/cases/gallery" class="faq-tab${!cat ? ' active' : ''}">전체</a>
        ${cats.map((slug) => {
          const t = getTreatment(slug)
          return `<a href="/cases/gallery?treatment=${slug}" class="faq-tab${cat === slug ? ' active' : ''}">${t?.name || slug}</a>`
        }).join('')}
      </nav>` : '')}
      ${raw(catT ? `<p class="muted">${catT.name} 케이스 ${total}건 · <a href="/treatments/${catT.slug}" class="link-arrow">${catT.name} 진료 안내 ${AR}</a> · <a href="/column?treatment=${catT.slug}" class="link-arrow">관련 원장 칼럼 ${AR}</a></p>` : '')}

      ${raw(list.length ? `
      <div class="cards cards--3">
        ${list.map((cs, i) => {
          const t = getTreatment(cs.treatmentSlug)
          // 갤러리 카드는 비로그인에게도 노출 → 썸네일은 비포 사진만 사용 (애프터는 회원 전용)
          const img = cs.images.intraBefore || cs.images.panoBefore
          return `
          <a href="/cases/${cs.slug}" class="card">
            <div class="card-img">${img
              ? `<img src="${img}" alt="${escA(t?.name || '치과')} 치료 전" loading="lazy" decoding="async">`
              : `<div class="ph"><span class="ph-label">CASE</span></div>`}</div>
            <span class="tag">${[t?.name || cs.treatmentSlug, [cs.ageGroup, cs.gender].filter(Boolean).join(' ')].filter(Boolean).join(' · ')}</span>
            <h2>${cs.title}</h2>
            ${caseMetaLine(cs) ? `<p>${caseMetaLine(cs)}</p>` : ''}
          </a>`
        }).join('')}
      </div>${pagerHtml(`/cases/gallery?${cat ? `treatment=${cat}&` : ''}`, page, pages)}` : emptyState('등록된 케이스를 준비하고 있습니다', '실제 치료 케이스가 순차적으로 업데이트될 예정입니다.'))}

      <p class="muted">
        ※ 본 게시물은 의료법 제56조를 준수하며, 치료 전후 사진은 동일 환자·동일 부위이며 환자 동의하에 게시되었습니다.
        치료 결과는 개인에 따라 다를 수 있으며, 부작용이 발생할 수 있으므로 전문의와 상담하시기 바랍니다.
      </p>
    </div>
  </section>
  `
  return Layout({
    bodyClass: 'csi',
    title: `${catT ? `${catT.name} ` : ''}비포/애프터 케이스${pageSuffix} | ${clinic.nameKo}`,
    description: (catT
      ? `${clinic.nameKo} ${catT.name} 치료 전후 케이스 ${total}건 — 진단·치료 과정과 치료 기간을 공개합니다(치료 후 사진은 회원 전용). 결과는 개인에 따라 다를 수 있습니다.`
      : `${clinic.nameKo} 치료 전후(비포/애프터) 케이스 — 심미보철, All-on-X 전체임플란트, 접착수복 등 생체모방치의학 기반 실제 치료 기록을 ${clinic.addressLocality}에서 투명하게 공개합니다.`) + pageSuffix,
    path,
    jsonLd: [collectionGraph({ path, name: `${catT ? `${catT.name} ` : ''}치료 전후 케이스 목록${pageSuffix}`, total, offset, items: list.map((x) => ({ name: x.title, path: `/cases/${x.slug}` })), crumb })],
  }, Sub(top, body, band()))
}

/** 목록·상세 보조 줄 — 비어 있는 항목은 건너뜀 (지역·기간이 없는 케이스) */
function caseMetaLine(cs: CaseItem, withPatient = false): string {
  return [withPatient ? [cs.ageGroup, cs.gender].filter(Boolean).join(' ') : '', cs.regionLabel, cs.duration ? `치료기간 ${cs.duration}` : '']
    .filter(Boolean).map(escA).join(' · ')
}

export function CaseDetailPage(cs: CaseItem, isMember = false, siblings: CaseItem[] = [], relCols: Column[] = []) {
  const t = getTreatment(cs.treatmentSlug)
  const doc = getDoctor(cs.doctorSlug)
  const crumb = [{ name: '홈', url: '/' }, { name: '비포 / 애프터', url: '/cases/gallery' }, ...(t ? [{ name: t.name, url: `/cases/gallery?treatment=${t.slug}` }] : []), { name: cs.title, url: `/cases/${cs.slug}` }]
  const txName = t?.name || '치과'
  const summary = caseAutoSummary(cs, txName, doc ? `${doc.name} ${doc.role}` : '', clinic.nameKo)

  // face: 안모(얼굴) — 세로 사진. 회원 전용 규칙은 구내·파노라마와 같다
  const back = encodeURIComponent('/cases/' + cs.slug)
  const pair = (label: string, before?: string, after?: string, face = false) => {
    if (!before && !after) return ''
    const img = (src: string, when: '치료 전' | '치료 후') => `<img src="${src}" alt="${txName} ${when} ${face ? '안모' : `(${label})`}" loading="lazy" decoding="async">`
    const fig = (src: string, when: '치료 전' | '치료 후') => `<figure>${img(src, when)}<figcaption>${when}</figcaption></figure>`
    // 비회원: 치료 후 사진은 주소도 싣지 않는다(주소를 직접 열어도 /api/images 가 막는다)
    if (after && !isMember) {
      return `
      <div>
        <h2>${label}</h2>
        <div class="ba">${before ? fig(before, '치료 전') : ''}<div class="lk"><svg viewBox="0 0 40 40" aria-hidden="true"><path d="M13.2 10.4a13 13 0 1 0 13.6 0M20 4v13"/></svg><strong>${label} 치료 후 사진은 회원 전용입니다</strong><span>로그인하면 전체 전후 비교를 보실 수 있습니다</span><p class="acts"><a class="bt" href="/login?back=${back}">로그인</a><a class="tl" href="/signup?back=${back}">회원가입</a></p></div></div>
        <p class="muted">치료 후 사진은 회원 로그인 후 열람하실 수 있습니다.</p>
      </div>`
    }
    if (before && after) {
      return `
      <div>
        <h2>${label}</h2>
        <div class="cmp${face ? ' cmp-f' : ''}">${img(after, '치료 후')}<div class="cmp-b">${img(before, '치료 전')}</div><b>치료 전</b><b>치료 후</b><i aria-hidden="true"></i><input type="range" min="0" max="100" value="50" step="0.5" aria-label="${label} 전후 비교 — 왼쪽은 치료 전, 오른쪽은 치료 후"></div>
        <p class="muted">좌우로 드래그하여 전후를 비교해 보세요.</p>
      </div>`
    }
    return `
    <div>
      <h2>${label} (${before ? '치료 전' : '치료 후'})</h2>
      <div class="ba ba-1">${fig((before || after)!, before ? '치료 전' : '치료 후')}</div>
    </div>`
  }

  const top = hero({
    ring: 'half', obj: glyph('전후'), crumb, eb: `${t?.name || 'Case'} Case`, h1: cs.title,
    lead: caseMetaLine(cs, true) ? `<p class="ld">${caseMetaLine(cs, true)}</p>` : '',
  })
  const body = html`
  <section class="section--tight">
    <div class="container">
      <div class="detail-grid">
        <div>
          <div class="answer-box">
            <p class="answer-label">CASE SUMMARY · 케이스 요약</p>
            <p class="answer-summary">${summary}</p>
            <dl>
              ${raw(t ? `<div><dt>진료</dt><dd><a href="/treatments/${t.slug}">${t.name}</a></dd></div>` : '')}
              ${raw(cs.duration ? `<div><dt>치료 기간</dt><dd>${escA(cs.duration)}</dd></div>` : '')}
              ${raw(doc ? `<div><dt>담당</dt><dd><a href="/doctors/${doc.slug}">${doc.name} ${doc.role}</a></dd></div>` : '')}
            </dl>
          </div>
          ${raw(pair('구내 사진', cs.images.intraBefore, cs.images.intraAfter))}
          ${raw(pair('파노라마', cs.images.panoBefore, cs.images.panoAfter))}
          ${raw(pair('안모(얼굴)', cs.images.faceBefore, cs.images.faceAfter, true))}
          <div class="prose">
            <h2>치료 이야기</h2>
            ${raw(autoLink(cs.description.split(/\r?\n/).map((p) => p.trim()).filter(Boolean).map((p) => `<p>${p}</p>`).join(''), 8))}
          </div>
          <p class="muted">
            ※ 동일 환자·동일 부위의 치료 전후 사진이며, 환자 동의하에 게시되었습니다. 치료 결과는 개인에 따라 다를 수 있으며 부작용이 발생할 수 있습니다.
          </p>
          ${raw(siblings.length ? `<div><h2>${txName} 다른 케이스</h2>${siblings.map((x) => `<a href="/cases/${x.slug}" class="link-arrow">${x.title} ${AR}</a>`).join('')}<a href="/cases/gallery?treatment=${cs.treatmentSlug}" class="muted">케이스 전체 보기</a></div>` : '')}
          ${raw(relCols.length ? `<div><h2>${txName} 관련 원장 칼럼</h2>${relCols.map((x) => `<a href="/column/${x.slug}" class="link-arrow">${x.title} ${AR}</a>`).join('')}</div>` : '')}
        </div>
        <aside class="sidebar">
          ${raw(doc ? `
          <div class="sidebar-box">
            <h3>담당 의료진</h3>
            <p>${doc.name} ${doc.role}</p>
            <p class="muted">${doc.title}</p>
            <a href="/doctors/${doc.slug}" class="link-arrow">의료진 소개 ${AR}</a>
          </div>` : '')}
          ${raw(t ? `
          <div class="sidebar-box">
            <h3>관련 진료</h3>
            <a href="/treatments/${t.slug}">${t.name} ${AR}</a>
          </div>` : '')}
          <div class="sidebar-box">
            <h3>상담</h3>
            <a href="/reservation">예약 상담 신청 ${AR}</a>
            <a href="tel:${clinic.phoneRaw}">${clinic.phone} ${AR}</a>
          </div>
        </aside>
      </div>
    </div>
  </section>
  <script>fetch('/api/views/case/${cs.id}',{method:'POST'}).catch(function(){});</script>
  `
  const path = `/cases/${cs.slug}`
  const url = BASE + path
  const pubImg = cs.images.intraBefore || cs.images.panoBefore // 공개 사진 = 치료 전만 (안모는 절대 사용 금지)
  const bc: any = breadcrumbSchema(crumb); delete bc['@context']; bc['@id'] = url + '#breadcrumb'
  const desc = clipSentences(`${cs.title}. ${flatText(cs.description) || summary}`, 155, 60)
  // MedicalWebPage (Review·Rating 없음 — 의료법)
  const graph = [
    {
      '@type': 'MedicalWebPage',
      '@id': url + '#webpage',
      url,
      name: `${t ? `${t.name} 케이스 — ` : ''}${cs.title}`,
      description: desc,
      inLanguage: 'ko',
      isPartOf: { '@id': BASE + '/#website' },
      breadcrumb: { '@id': url + '#breadcrumb' },
      about: t ? { '@id': BASE + '/treatments/' + t.slug + '#procedure' } : { '@id': BASE + '/#clinic' },
      ...(doc ? { reviewedBy: { '@id': BASE + '/doctors/' + doc.slug + '#person' } } : {}),
      ...(cs.createdAt ? { datePublished: cs.createdAt, dateModified: (cs as any).updatedAt || cs.createdAt, lastReviewed: kstYmd((cs as any).updatedAt || cs.createdAt) } : {}),
      ...(pubImg ? { primaryImageOfPage: { '@type': 'ImageObject', url: BASE + pubImg, caption: `${txName} 치료 전` } } : {}),
      medicalAudience: { '@type': 'MedicalAudience', audienceType: 'Patient' },
      speakable: { '@type': 'SpeakableSpecification', cssSelector: ['h1', '.answer-summary'] },
    },
    bc,
  ]
  return Layout({
    bodyClass: 'csd',
    title: `${t ? `${t.name} 케이스 — ` : ''}${cs.title}${cs.duration ? ` (${cs.duration})` : ''} | ${clinic.nameKo}`,
    description: desc,
    path,
    // og = 이 케이스의 공개 사진(치료 전 구내/파노라마 단독 사진, 전후 합성 아님 — 안모·치료 후 사진은 쓰지 않음).
    // R2 원본이라 실제 크기를 몰라 og:image:width/height 는 생략
    ...(pubImg ? { ogImage: BASE + pubImg, ogImageSize: null, ogImageAlt: `${txName} 치료 전 (${cs.images.intraBefore ? '구내 사진' : '파노라마'})` } : {}),
    ogType: 'article',
    article: { published: cs.createdAt, modified: (cs as any).updatedAt || cs.createdAt, section: t?.name },
    jsonLd: [{ '@context': 'https://schema.org', '@graph': graph }],
  }, Sub(top, body, band()))
}

// ============================================================================
// 원장 칼럼
// ============================================================================
export function ColumnsPage(items: Column[], pageQ = 1, treatment?: string) {
  const pub = items.filter((x) => x.published).sort(byNewest)
  const usedTx = ALL_TREATMENTS.filter((t) => pub.some((x) => (x.relatedTreatments || []).includes(t.slug)))
  const tx = treatment && usedTx.some((t) => t.slug === treatment) ? getTreatment(treatment) : undefined
  const all = tx ? pub.filter((x) => (x.relatedTreatments || []).includes(tx.slug)) : pub
  const total = all.length
  const pages = Math.max(1, Math.ceil(total / LIST_PER))
  const page = Math.min(Math.max(1, pageQ), pages)
  const offset = (page - 1) * LIST_PER
  const list = all.slice(offset, offset + LIST_PER)
  const crumb = [{ name: '홈', url: '/' }, { name: '원장 칼럼', url: '/column' }, ...(tx ? [{ name: tx.name, url: `/column?treatment=${tx.slug}` }] : [])]
  const qs = [tx ? `treatment=${tx.slug}` : '', page > 1 ? `page=${page}` : ''].filter(Boolean).join('&')
  const path = `/column${qs ? `?${qs}` : ''}`
  const pageSuffix = page > 1 ? ` (${page}페이지)` : ''
  const top = hero({ ring: 'arc', obj: glyph('글'), crumb, eb: 'Column', h1: '원장 칼럼', lead: '<p class="ld">치아 건강에 대해 알아두면 좋은 이야기를 전합니다.</p>' })
  const body = html`
  <section class="section--tight">
    <div class="container">
      ${raw(usedTx.length >= 2 ? `
      <nav class="faq-tabs" aria-label="진료별 칼럼">
        <a href="/column" class="faq-tab${!tx ? ' active' : ''}">전체</a>
        ${usedTx.map((t) => `<a href="/column?treatment=${t.slug}" class="faq-tab${tx?.slug === t.slug ? ' active' : ''}">${t.name}</a>`).join('')}
      </nav>` : '')}
      ${raw(tx ? `<p class="muted">${tx.name} 칼럼 ${total}편 · <a href="/treatments/${tx.slug}" class="link-arrow">${tx.name} 진료 안내 ${AR}</a> · <a href="/cases/gallery?treatment=${tx.slug}" class="link-arrow">${tx.name} 케이스 ${AR}</a></p>` : '')}
      ${raw(list.length ? `
      <div class="col-grid">
        ${list.map((col, i) => {
          const doc = columnDoctor(col)
          const thumb = columnThumbLite(col.thumbnail)?.src || col.thumbnail
          const alt = `${col.title}${doc ? ` — ${doc.name} ${doc.role}` : ''}`
          const media = thumb
            ? `<span class="col-thumb"><img src="${thumb.replace(/^(\/static\/img\/photos\/.*)\.jpe?g$/i, '$1.webp')}" alt="${alt.replace(/"/g, '&quot;')}" loading="lazy" decoding="async"></span>`
            : `<span class="col-thumb col-thumb--ph" aria-hidden="true"></span>`
          return `
          <a class="col-card" href="/column/${col.slug}">
            ${media}
            <div class="col-body">
              <span class="col-date">${fmt(col.createdAt)}</span>
              <h2 class="col-title">${col.title}</h2>
              <span class="col-excerpt">${col.excerpt}</span>
              ${doc ? `<span class="col-author">${doc.name} ${doc.role}</span>` : `<span class="col-author">${clinic.nameKo} 발행</span>`}
            </div>
          </a>`
        }).join('')}
      </div>${pagerHtml(`/column?${tx ? `treatment=${tx.slug}&` : ''}`, page, pages)}` : emptyState('칼럼을 준비하고 있습니다', '원장이 직접 쓰는 치아 건강 이야기가 곧 게시됩니다.'))}
    </div>
  </section>

  
  `
  return Layout({
    bodyClass: 'cli',
    title: `${tx ? `${tx.name} ` : ''}원장 칼럼${pageSuffix} | ${clinic.nameKo}`,
    description: (tx
      ? `${clinic.nameKo} ${tx.name} 칼럼 ${total}편 — ${tx.name} 진료 전에 알아두면 좋은 정보.`
      : `${clinic.nameKo} 원장 칼럼 — 생체모방치의학, 심미보철, 임플란트(All-on-X), 충치·턱관절 치료에 대한 전문의의 깊이 있는 이야기를 ${clinic.addressLocality} 온천장역 연세온치과에서 전합니다.`) + pageSuffix,
    path,
    jsonLd: [collectionGraph({ path, name: `${tx ? `${tx.name} ` : ''}원장 칼럼 목록${pageSuffix}`, total, offset, items: list.map((x) => ({ name: x.title, path: `/column/${x.slug}` })), crumb })],
  }, Sub(top, body, band()))
}

// 스킴 없이 저장된 외부 링크(href="blog.naver.com/…")는 브라우저·크롤러가 현재 경로 기준 상대주소로 해석해
// /column/blog.naver.com/… 404 가 된다 → 도메인 형태의 href 에 https:// 를 붙여 렌더 (저장된 원문은 그대로)
const BARE_HREF_RE = /(<a\b[^>]*?\bhref=)(["'])(?![a-z][a-z0-9+.-]*:|\/|#|\?|\.)((?:[a-z0-9-]+\.)+(?:com|net|org|kr|co|me|io|tv|ly|gl|app|link|page|site|info|biz)(?:[/?#][^"']*)?)\2/gi
export function fixBareHrefs(h: string): string {
  return (h || '').replace(BARE_HREF_RE, '$1$2https://$3$2')
}

export function ColumnDetailPage(col: Column, relCols: Column[] = [], relCases: CaseItem[] = [], isMember = false) {
  // 대행사 투입 글·원장 미지정 글은 병원 발행 — 원장 저자·감수 표시 없음 (lib/authorship.ts)
  const doc = columnDoctor(col)
  const lite = columnThumbLite(col.thumbnail) // 공개용 대표 이미지 (og·Article.image·본문 첫 사진)
  // 치료 전후 사진은 회원 전용 — 비회원 본문에는 자물쇠 안내만 (lib/member-photos.ts)
  const thumbLocked = isMemberPhoto(col.thumbnail)
  const bodyLocked = hasMemberPhoto(col.contentHtml)
  const path = `/column/${col.slug}`
  const topImage = !col.thumbnail ? ''
    : thumbLocked && !isMember ? (bodyLocked ? '' : `<div>${memberPhotoLock(path)}</div>`)
      : thumbLocked ? `<img src="${col.thumbnail}" alt="${escA(col.metaTitle || col.title)}" fetchpriority="high" decoding="async">`
        : `<img src="${lite?.src || col.thumbnail}" alt="${escA(col.metaTitle || col.title)}"${lite ? ` width="${lite.w}" height="${lite.h}"` : ''} fetchpriority="high" decoding="async">`
  const related = (col.relatedTreatments || []).map((s) => getTreatment(s)).filter(Boolean)
  const mainTx = related[0]
  const crumb = [{ name: '홈', url: '/' }, { name: '원장 칼럼', url: '/column' }, ...(mainTx ? [{ name: mainTx.name, url: `/column?treatment=${mainTx.slug}` }] : []), { name: col.title, url: `/column/${col.slug}` }]
  const summary = answerSummary(col.contentHtml, col.excerpt)
  const reviewed = kstYmd(col.updatedAt || col.createdAt)
  const { html: anchoredHtml, toc } = buildToc(articleHtml(enhanceArticleImages(fixBareHrefs(col.contentHtml), col.title)).replace(/<(\/?)h1\b/gi, '<$1h2'))
  const mins = readingMin(col.contentHtml)
  const updated = col.updatedAt && col.updatedAt.slice(0, 10) !== col.createdAt.slice(0, 10)
  const top = hero({
    ring: 'arc', obj: glyph('글'), crumb, eb: `Column · ${fmt(col.createdAt)}${updated ? ` · 수정 ${fmt(col.updatedAt)}` : ''} · 읽기 ${mins}분`, h1: col.title,
    lead: doc ? `<p class="ld">글 · ${doc.name} ${doc.role} (${doc.title})</p>` : `<p class="ld">${clinic.nameKo} 발행 · ${CLINIC_GENERAL_INFO_NOTE}</p>`,
  })
  const body = html`
  <section class="section--tight">
    <div class="container">
      <div class="detail-grid">
        <article class="prose">
          ${raw(summary ? `<div class="answer-box"><p class="answer-label">KEY ANSWER · 핵심 답변</p><p class="answer-summary">${escA(summary)}</p></div>` : '')}
          ${raw(topImage)}
          ${raw(isMember ? autoLink(anchoredHtml, 10) : lockMemberPhotos(autoLink(anchoredHtml, 10), path))}
          ${raw(htmlHasHubLink(col.contentHtml) ? '' : columnHubLine(col.slug))}
          ${raw(doc ? `
          <div>
            <p class="muted">Written &amp; Reviewed by</p>
            <p><a href="/doctors/${doc.slug}">${doc.name} ${doc.role}</a></p>
            <p class="muted">${doc.licenses.join(' · ')}</p>
            <p class="muted">게시 ${fmt(col.createdAt)}${reviewed ? ` · 최종 검토 ${reviewed.replace(/-/g, '.')}` : ''}</p>
          </div>` : `
          <div>
            <p class="muted">Published by</p>
            <p>${clinic.nameKo}</p>
            <p class="muted">${CLINIC_GENERAL_INFO_NOTE}</p>
            <p class="muted">게시 ${fmt(col.createdAt)}${updated ? ` · 수정 ${fmt(col.updatedAt)}` : ''}</p>
          </div>`)}
          <p class="muted">※ 이 글은 일반적인 치과 건강 정보이며 진단을 대신하지 않습니다. 치료 방법과 결과는 개인의 구강 상태에 따라 다를 수 있으니 정확한 내용은 내원하여 전문의와 상담하시기 바랍니다.</p>
          ${raw(articleEndCta())}
          ${raw(relCases.length ? `<div><h2>${mainTx ? mainTx.name + ' ' : ''}치료 케이스</h2>${relCases.map((x) => `<a href="/cases/${x.slug}" class="link-arrow">${x.title} ${AR}</a>`).join('')}</div>` : '')}
          ${raw(relCols.length ? `<div><h2>함께 읽으면 좋은 칼럼</h2>${relCols.map((x) => `<a href="/column/${x.slug}" class="link-arrow">${x.title} ${AR}</a>`).join('')}</div>` : '')}
        </article>
        <aside class="sidebar">
          ${raw(toc.length >= 2 ? `
          <div class="sidebar-box toc-box">
            <h3>목차</h3>
            ${toc.map((t) => `<a href="#${t.id}" class="toc-link${t.level === 3 ? ' toc-sub' : ''}">${t.text}</a>`).join('')}
          </div>` : '')}
          ${raw(related.length ? `
          <div class="sidebar-box">
            <h3>관련 진료</h3>
            ${related.map((t) => `<a href="/treatments/${t!.slug}">${t!.name} ${AR}</a>`).join('')}
          </div>` : '')}
          <div class="sidebar-box">
            <h3>상담</h3>
            <a href="/reservation">예약 상담 신청 ${AR}</a>
            <a href="tel:${clinic.phoneRaw}">${clinic.phone} ${AR}</a>
          </div>
        </aside>
      </div>
    </div>
  </section>
  
  <script>fetch('/api/views/column/${col.id}',{method:'POST'}).catch(function(){});</script>
  `
  const url = BASE + path
  const desc = col.metaDescription || clipSentences(flatText(col.excerpt) || summary, 160, 60)
  const authorId = doc ? BASE + '/doctors/' + doc.slug + '#person' : undefined
  const faqs = faqsFromArticleHtml(col.contentHtml)
  const bc: any = breadcrumbSchema(crumb); delete bc['@context']; bc['@id'] = url + '#breadcrumb'
  const image = col.thumbnail ? BASE + (lite?.src || col.thumbnail) : BASE + '/static/img/og-default.jpg'
  const graph: any[] = [
    {
      '@type': 'BlogPosting',
      '@id': url + '#article',
      headline: (col.metaTitle || col.title).slice(0, 110),
      name: col.title,
      description: desc,
      image: { '@type': 'ImageObject', url: image },
      datePublished: col.createdAt,
      dateModified: col.updatedAt || col.createdAt,
      inLanguage: 'ko',
      ...(authorId ? { author: { '@id': authorId }, reviewedBy: { '@id': authorId } } : { author: { '@id': BASE + '/#clinic' } }),
      publisher: { '@id': BASE + '/#clinic' },
      mainEntityOfPage: { '@id': url + '#webpage' },
      isPartOf: { '@id': BASE + '/#website' },
      ...(mainTx ? { about: related.map((t) => ({ '@id': BASE + '/treatments/' + t!.slug + '#procedure' })), articleSection: mainTx.name } : {}),
      speakable: { '@type': 'SpeakableSpecification', cssSelector: ['h1', '.answer-summary'] },
    },
    {
      '@type': 'MedicalWebPage',
      '@id': url + '#webpage',
      url,
      name: col.metaTitle || col.title,
      description: desc,
      inLanguage: 'ko',
      isPartOf: { '@id': BASE + '/#website' },
      mainEntity: { '@id': url + '#article' },
      breadcrumb: { '@id': url + '#breadcrumb' },
      ...(mainTx ? { about: { '@id': BASE + '/treatments/' + mainTx.slug + '#procedure' } } : {}),
      ...(authorId ? { reviewedBy: { '@id': authorId } } : {}),
      ...(authorId && reviewed ? { lastReviewed: reviewed } : {}),
      datePublished: col.createdAt,
      dateModified: col.updatedAt || col.createdAt,
      medicalAudience: { '@type': 'MedicalAudience', audienceType: 'Patient' },
      speakable: { '@type': 'SpeakableSpecification', cssSelector: ['h1', '.answer-summary'] },
    },
    bc,
    ...(faqs.length ? [{ '@type': 'FAQPage', '@id': url + '#faq', mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) }] : []),
    ...videoSchemas(col.contentHtml, { base: BASE, url, title: col.title, description: desc, date: col.updatedAt || col.createdAt }),
  ]
  return Layout({
    bodyClass: 'cld',
    title: col.metaTitle || `${col.title} | ${clinic.nameKo}`,
    description: desc,
    path,
    // 대표 이미지 경량본(≤300KB, 실제 크기) — 목록에 없으면 원본 + width/height 생략
    ...(col.thumbnail ? { ogImage: clinic.domain + (lite?.src || col.thumbnail), ogImageSize: lite ? [lite.w, lite.h] as [number, number] : null, ogImageAlt: col.metaTitle || col.title } : {}),
    ogType: 'article',
    article: { published: col.createdAt, modified: col.updatedAt || col.createdAt, section: mainTx?.name },
    jsonLd: [{ '@context': 'https://schema.org', '@graph': graph }],
  }, Sub(top, body))
}

// ============================================================================
// 공지사항
// ============================================================================
export function NoticesPage(items: Notice[]) {
  const crumb = [{ name: '홈', url: '/' }, { name: '공지사항', url: '/notice' }]
  const list = items.filter((x) => x.published).sort((a, b) => Number(b.pinned) - Number(a.pinned))
  // 색인 대상(본문 300자 이상) 공지가 하나도 없으면 목록도 noindex, follow (lib/thin-content.ts)
  const listThin = !list.some((n) => !isThinNotice(n))
  const top = hero({ ring: 'arc', crumb, eb: 'Notice', h1: '공지사항' })
  const body = html`
  <section class="section--tight">
    <div class="container">
      ${raw(list.length ? `
      <div class="index-list">
        ${list.map((n) => `
          <a class="index-row" href="/notice/${n.id}">
            <span>
              <span class="row-title">${n.pinned ? '<span class="badge">공지</span>' : ''}${n.title}</span>
            </span>
            <span class="muted">${fmt(n.createdAt)}</span>
          </a>`).join('')}
      </div>` : emptyState('등록된 공지사항이 없습니다', '병원 소식과 안내사항이 게시될 예정입니다.'))}
    </div>
  </section>
  `
  return Layout({
    bodyClass: 'nti',
    title: `공지사항 | ${clinic.nameKo}`,
    description: `${clinic.nameKo} 공지사항 — 진료 일정, 병원 소식 안내.`,
    path: '/notice',
    jsonLd: [breadcrumbSchema(crumb)],
    robots: listThin ? NOINDEX_FOLLOW : undefined,
  }, Sub(top, body, band()))
}

export function NoticeDetailPage(n: Notice) {
  const crumb = [{ name: '홈', url: '/' }, { name: '공지사항', url: '/notice' }, { name: n.title, url: `/notice/${n.id}` }]
  const top = hero({ ring: 'arc', crumb, eb: `Notice · ${fmt(n.createdAt)}`, h1: n.title })
  const body = html`
  <section class="section--tight">
    <div class="container">
      <article class="prose">
        ${raw(n.image ? `<img src="${n.image}" alt="${escA(n.title)}" decoding="async">` : '')}
        ${raw(articleHtml(fixBareHrefs(n.contentHtml)))}
      </article>
      <a href="/notice" class="link-arrow">목록으로 ${AR}</a>
    </div>
  </section>
  <script>fetch('/api/views/notice/${n.id}',{method:'POST'}).catch(function(){});</script>
  `
  return Layout({
    bodyClass: 'ntd',
    title: `${n.title} | 공지사항 | ${clinic.nameKo}`,
    description: `${n.title} — ${clinic.nameKo} 공지사항. ${clinic.subway}. ${(n.contentHtml || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 100) || '진료 일정과 병원 소식을 안내드립니다.'}`,
    path: `/notice/${n.id}`,
    jsonLd: [breadcrumbSchema(crumb)],
    robots: isThinNotice(n) ? NOINDEX_FOLLOW : undefined, // 본문 300자 미만 공지 → noindex, follow
  }, Sub(top, body))
}

// ============================================================================
// 병원 영상
// ============================================================================
export async function VideoPage() {
  const crumb = [{ name: '홈', url: '/' }, { name: '병원 영상', url: '/video' }]
  // 고정 영상 + 유튜브 RSS 자동 영상(쇼츠 제외) 병합. RSS 실패 시 고정 영상만 표시.
  const videos = await getMergedVideos(clinic.youtubeChannelId, clinic.videosPinned ?? [], 9, clinic.videosHidden ?? [])
  const hasVideos = videos.length > 0
  const watchUrl = (id: string) => `https://www.youtube.com/watch?v=${id}`
  // 유튜브 썸네일 자동 생성 (maxresdefault 우선, 실패 시 hqdefault로 fallback)
  const thumbUrl = (id: string) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`

  const grid = `
    <div class="video-grid">
      ${videos.map((v) => `
        <a class="video-card" href="${watchUrl(v.id)}" target="_blank" rel="noopener" aria-label="유튜브에서 재생: ${v.title}">
          <div class="video-thumb">
            <img src="${thumbUrl(v.id)}" alt="${v.title} — 연세온치과 유튜브 영상 썸네일" loading="lazy" width="480" height="360">
          </div>
          <h2 class="video-title">${v.title}</h2>
        </a>`).join('')}
    </div>
    <div>
      <a href="${clinic.sns.youtube}" target="_blank" rel="noopener" class="btn btn-primary">유튜브 채널 전체 보기 ${AR}</a>
    </div>`

  const top = hero({ ring: 'arc', obj: glyph('▶'), crumb, eb: 'Video', h1: '병원 영상', lead: '<p class="ld">연세온치과의 공간과 진료 이야기를 영상으로 만나보세요.</p>' })
  const body = html`
  <section class="section--tight">
    <div class="container">
      ${raw(hasVideos ? grid : emptyState('영상을 준비하고 있습니다', '병원 소개·진료 안내 영상이 곧 게시됩니다.'))}
    </div>
  </section>
  
  `
  return Layout({
    bodyClass: 'vid',
    title: `병원 영상 | ${clinic.nameKo}`,
    description: `${clinic.nameKo} 병원 소개 영상 — 진료실·수술실·장비, 생체모방치의학 진료 과정과 ${clinic.addressLocality} 온천장역 인근 병원 환경을 영상으로 안내합니다.`,
    path: '/video',
    jsonLd: [breadcrumbSchema(crumb)],
  }, Sub(top, body, band()))
}
