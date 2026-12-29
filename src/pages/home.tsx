import { html, raw } from 'hono/html'
import { Layout } from '../components/layout'
import { AR, esc } from '../components/skin'
import { clinic } from '../data/clinic'
import { treatments } from '../data/treatments'
import { faqGroups } from '../data/faqs'
import { seoRegions, seoTreatments } from '../data/facilities'
import { encyclopedia } from '../data/encyclopedia'
import { doctors } from '../data/doctors'
import type { CaseItem } from '../data/types'
import { ONCHEONJANG_CARDS, areaCardItemList, cardAlt, cardThumb } from '../lib/area-cards'
import { organizationSchema, websiteSchema, faqSchema, breadcrumbSchema, personSchema, reserveActionSchema } from '../lib/schema'

// ============================================================================
// 홈 「빛이 통과하는 치아」 (2026-12-29)
//   전원을 켜면 치아에 빛이 들어오고, 스크롤을 따라 구조 → 병원 이름 → 원장 → 진료 → 공간 → 여정 → 오시는 길로 이어진다.
//   움직임은 public/static/on/on.js, 모양은 on.css. 동작 줄이기·스크립트 없음이면 위에서 아래로 다 보인다.
// ============================================================================

/** 제목을 의미 단위 줄로 — 줄은 여기서 나눈 곳에서만 바뀐다 */
const ln = (...p: string[]) => p.map((x) => `<span class="ln"><span class="li">${x}</span></span>`).join(' ')
/** 문장을 의미 덩어리로 — 덩어리 안에서는 줄이 안 바뀐다 */
const ph = (...p: string[]) => p.map((x) => `<span class="ph">${x}</span>`).join(' ')
const cells = (s: string) => Array.from(s).map((c) => (c === ' ' ? '<span class="sp"> </span>' : `<span class="c" data-c="${c}">${c}</span>`)).join('')
/** "이름 (설명)" 의 괄호는 작게 */
const nameHtml = (n: string) => n.replace(/^(.*?) (\(.*\))$/, '$1 <small>$2</small>')
/** 두 크기로 준비한 사진 */
const pic2 = (name: string, s: number, l: number, w: number, h: number, sizes: string, alt: string, attrs = ' loading="lazy" decoding="async"') =>
  `<img src="/static/on/img/${name}-${l}.webp" srcset="/static/on/img/${name}-${s}.webp ${s}w,/static/on/img/${name}-${l}.webp ${l}w" sizes="${sizes}" width="${w}" height="${h}" alt="${alt}"${attrs}>`

const FRAMES = 96 // public/static/on/seq/p/*.webp 장 수 (치아 회전)

/** 홈에 거는 사례 3건 — 치료 전 사진을 홈 크기로 다시 만든 것. 비공개로 바꾸면 홈에서도 빠지고 최신 사례로 채운다(index.tsx) */
export const HOME_CASES: { id: string; img: string }[] = [
  { id: 'cs_mx77dy5mfoapvk', img: '/static/on/img/case-1.webp' },
  { id: 'cs_mvonin2zgr67ru', img: '/static/on/img/case-2.webp' },
  { id: 'cs_muxg2lppdc2098', img: '/static/on/img/case-3.webp' },
]

const LAYERS = [
  { slug: 'enamel', ko: '법랑질', en: 'Enamel', a: '치아의 가장 바깥을 덮는 인체에서 가장 단단한 조직으로, 치아 내부를 보호하는 방어막 역할을 합니다.', b: '한 번 손상되면 스스로 재생되지 않는다는 특징이 있습니다.' },
  { slug: 'dentin', ko: '상아질', en: 'Dentin', a: '법랑질 안쪽에 있는 조직으로, 치아의 대부분을 이루며 미세한 관을 통해 신경과 연결되어 자극에 반응합니다.', b: '치아의 색은 상아질의 색이 비치는 영향을 크게 받습니다.' },
  { slug: 'dental-pulp', ko: '치수', en: 'Dental Pulp', a: '치아 중심부에 있는 신경과 혈관 조직으로, 치아에 영양을 공급하고 외부 자극을 감지하는 역할을 합니다.', b: '가능하면 신경을 살리는 것이 좋습니다.' },
]
const ON_PHOTOS = [
  { img: 'lobby', alt: '연세온치과의원 로비 — 둥근 천장 조명과 리셉션' },
  { img: 'warm', alt: '상담실에서 치료 계획을 설명하는 김경희 대표원장' },
  { img: 'lamp', alt: '‘치아를 소중히 여기는 마음, 언제나 켜져있습니다’ — 연세온치과의원 벽면 글귀와 조명' },
]
const TX_PHOTOS: Record<string, { img: string; alt: string }> = {
  'esthetic-prosthetics': { img: 'tx1', alt: '치아 모형을 들고 보철 계획을 설명하는 김경희 대표원장' },
  'all-on-x': { img: 'tx2', alt: '화면을 가리키며 치료 계획을 설명하는 상담 장면' },
  'adhesive-restoration': { img: 'tx3', alt: '확대경을 쓰고 진료하는 김경희 대표원장' },
  'implant-guide': { img: 'tx4', alt: '구강스캐너로 스캔하는 진료 장면' },
  conservative: { img: 'tx5', alt: '모니터 화면을 보며 진료하는 장면' },
  'tmj-occlusion': { img: 'tx6', alt: '연세온치과의원 진료실' },
}
const PRINCIPLES = [
  { t: '최소 삭제', en: 'Minimal Invasion', d: '건강한 치아 조직은 최대한 남깁니다. 손상된 부위만 정밀하게 제거하고 수복합니다.' },
  { t: '정밀 접착', en: 'Adhesion', d: '러버댐 방습과 IDS 등 접착 원칙을 지켜, 자연치와 수복물이 견고하게 결합하도록 합니다.' },
  { t: '구조 회복', en: 'Biomimicry', d: '자연치의 강도·탄성·형태를 모방하여, 씹는 힘을 자연스럽게 분산시키는 구조를 복원합니다.' },
]
const SPACES = [
  { c: '리셉션 · 첫인상을 결정하는 공간', alt: `${clinic.nameKo} 리셉션 — 로고 사인이 새겨진 메인 데스크` },
  { c: '진료실 · 채광이 드는 1인 공간', alt: `${clinic.nameKo} 진료실 — 로고가 새겨진 진료 의자와 밝은 채광`, tall: true },
  { c: '대기 라운지', alt: `${clinic.nameKo} 대기 라운지 — 소파와 자연광` },
  { c: '개별 진료실', alt: `${clinic.nameKo} 개별 진료실 — 그린톤 인테리어와 디지털 장비` },
  { c: '“치아를 소중히 여기는 마음, 언제나 켜져 있습니다”', alt: `${clinic.nameKo} 브랜드 월 — 치아를 소중히 여기는 마음, 언제나 켜져 있습니다` },
  { c: '오픈 진료 공간', alt: `${clinic.nameKo} 오픈 진료 공간 — 다수의 진료 유닛` },
  { c: '디지털 영상 진단실 (3D CT)', alt: `${clinic.nameKo} 디지털 영상 진단실 — 3D CT 장비` },
]
const JOURNEY = [
  { t: '상담 접수', d: '전화·온라인으로 편하게. 불편한 점과 궁금한 점을 먼저 듣습니다.' },
  { t: '정밀 진단', d: '구강스캔·사진·CT 등으로 현재 상태를 정확히 파악합니다.' },
  { t: '치료 계획 설명', d: '진단 결과·치료 방법·기간·비용을 함께 설명드리고 동의를 구합니다.' },
  { t: '치료 진행', d: '처음 설명드린 계획대로, 큰 변함없이 일관되게 진행합니다.' },
  { t: '사후 관리', d: '정기 점검과 위생 관리로 치료 결과를 오래 유지하도록 돕습니다.' },
]

// 콘텐츠 허브에서 노출할 백과사전 대표 용어 (실존 슬러그만)
const encHubSlugs = [
  'biomimetic-dentistry', 'laminate', 'zirconia-crown', 'veneer', 'dental-implant', 'all-on-x',
  'navigation-implant', 'composite-resin', 'root-canal', 'scaling', 'periodontitis', 'wisdom-tooth',
  'tmj-disorder', 'bruxism', 'teeth-whitening', 'tooth-sensitivity', 'halitosis', 'dental-checkup',
]

export function HomePage(cases: CaseItem[] = []) {
  const homeFaqs = [
    { q: '연세온치과는 어디에 있나요?', a: `${clinic.address}에 있습니다. ${clinic.subway} 거리로, 부산 동래·금정·연제·부산진·해운대는 물론 양산·김해·울산에서도 내원하십니다.` },
    { q: '진료시간과 휴진일은 어떻게 되나요?', a: `${clinic.hoursSummary}입니다. ${clinic.closedDays}.` },
    { q: '생체모방치의학이 무엇인가요?', a: '자연치아의 형태와 기능을 최대한 보존·복원하는 치료 철학입니다. 손상 부위만 정밀하게 수복하고 건강한 치아 조직은 최대한 남기는 보존적 접근을 우선합니다.' },
    { q: '연세온치과의 대표원장은 누구인가요?', a: '김경희 대표원장으로, 치과보철과 전문의이자 통합치의학과 전문의(더블보더)입니다.' },
    { q: '주차가 가능한가요?', a: '건물 주차가 가능합니다. 자세한 주차 안내는 오시는 길 페이지에서 확인하실 수 있습니다.' },
    { q: '예약은 어떻게 하나요?', a: `홈페이지의 예약 신청 또는 전화(${clinic.phone})로 상담 예약이 가능합니다.` },
  ]

  // 진료별 FAQ 발췌 — 기존 faqGroups 데이터를 홈에 노출 (FAQPage 스키마와 일치)
  const homeFaqPicks = Object.entries(faqGroups).map(([key, g]) => ({
    key, label: g.label, faqs: g.faqs.slice(0, 3),
  }))
  const allHomeFaqs = [...homeFaqs, ...homeFaqPicks.flatMap((g) => g.faqs)]

  const meta_title = `온천장 치과 | ${clinic.nameKo} — 부산 동래구 온천동 (온천장역 도보 3분)`
  const meta = {
    title: meta_title,
    description: `부산 동래구 온천동 ${clinic.nameKo}(온천장역 도보 3분). 자연치아를 닮은 생체모방치의학으로 중장년 심미보철·전체임플란트·접착수복을 정직하게 진료합니다.`,
    path: '/',
    bodyAttrs: ` data-frames="${FRAMES}"`,
    jsonLd: [
      organizationSchema(),
      websiteSchema(),
      faqSchema(allHomeFaqs),
      // B1 리치 스키마 확장: 원장(Person) + 예약 액션(ReserveAction) + 홈 브레드크럼
      personSchema(doctors[0]),
      reserveActionSchema(),
      breadcrumbSchema([{ name: '홈', url: '/' }]),
      // 온천장 진료별 사진 카드 6개 — 화면 카드와 1:1
      areaCardItemList('/'),
      // 홈 WebPage + speakable — 실제 DOM 의 히어로 태그라인·미션 문장만 지정
      {
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        '@id': clinic.domain + '/#webpage',
        url: clinic.domain + '/',
        name: meta_title,
        inLanguage: 'ko',
        isPartOf: { '@id': clinic.domain + '/#website' },
        about: { '@id': clinic.domain + '/#clinic' },
        speakable: { '@type': 'SpeakableSpecification', cssSelector: ['#hero h1', '#hero .mis'] },
      },
    ],
  }

  const lead = doctors[0]
  const encTerm = (slug: string) => {
    const e = encyclopedia.find((x) => x.slug === slug)
    return e ? `<a href="/encyclopedia/${e.slug}">${e.term}</a>` : ''
  }
  const sizesHalf = '(max-width:899px) 80vw, 45vw'
  const faqTabs = [{ key: '', label: '병원 안내', faqs: homeFaqs }, ...homeFaqPicks]
  const detail = (f: { q: string; a: string }) => `<details><summary>${f.q}</summary><p>${f.a}</p></details>`
  const hubs = [
    { href: '/encyclopedia', t: '치과 백과사전', d: '생체모방치의학부터 임플란트·심미보철·잇몸 질환까지, 치과 용어와 치료 개념을 질문-답변형으로 정리한 ' + encyclopedia.length + '개 항목의 일반 치의학 정보입니다.' },
    { href: '/column', t: '원장 칼럼', d: '진료 이야기와 구강 건강 정보를 연재합니다.' },
    { href: '/cases/gallery', t: '치료 사례', d: '진료과목·지역별로 정리한 치료 사례 기록입니다.' },
    { href: '/video', t: '진료 영상', d: '병원과 진료를 소개하는 공식 유튜브 영상 모음입니다.' },
    { href: '/faq', t: '자주 묻는 질문', d: '심미보철·임플란트·접착수복·턱관절 등 진료별 질문 ' + Object.values(faqGroups).reduce((n, g) => n + g.faqs.length, 0) + '개를 모았습니다.' },
    { href: '/pricing', t: '비급여 진료비 안내', d: '의료법에 따라 고지하는 비급여 항목별 진료 비용 안내입니다.' },
    { href: '/doctors', t: '의료진 소개', d: '치과보철과·통합치의학과 전문의 대표원장의 진료 철학을 소개합니다.' },
    { href: '/mission', t: '병원 이야기', d: '연세온이라는 이름에 담긴 세 가지 "온"의 의미를 전합니다.' },
    { href: '/biomimetic', t: '생체모방치의학', d: '자연치아를 닮게, 최대한 보존하며 치료하는 접근을 설명합니다.' },
    { href: '/notice', t: '공지사항', d: '진료 일정과 병원 소식을 안내합니다.' },
    { href: '/directions', t: '오시는 길', d: '온천장역 도보 3분 — 주차·교통편 상세 안내입니다.' },
    { href: '/reservation', t: '예약 상담', d: '온라인으로 편하게 상담을 신청하실 수 있습니다.' },
  ]

  // 치료 전 사진만 — 치료 후는 회원 전용이라 홈에는 주소도 싣지 않는다
  const caseLis = cases.slice(0, 3).map((c) => {
    const tx = treatments.find((x) => x.slug === c.treatmentSlug)?.name || '치료 사례'
    const img = HOME_CASES.find((h) => h.id === c.id)?.img || c.images.intraBefore || c.images.panoBefore
    return `<li><a href="/cases/${esc(c.slug)}"><span class="cs-p"><img src="${esc(img)}" alt="${esc(tx)} 치료 전" width="1200" height="780" loading="lazy" decoding="async"><b>치료 전</b></span><span class="cs-o"><svg viewBox="0 0 40 40" aria-hidden="true"><path d="M13.2 10.4a13 13 0 1 0 13.6 0M20 4v13"/></svg><b>치료 후</b><small>회원 전용</small></span><span class="cs-t"><small>${esc([tx, [c.ageGroup, c.gender].filter(Boolean).join(' ')].filter(Boolean).join(' · '))}</small><strong>${esc(c.title)}</strong><small>${esc([c.regionLabel, c.duration ? `치료기간 ${c.duration}` : ''].filter(Boolean).join(' · '))}</small></span></a></li>`
  }).join('')

  const body = html`
  ${raw(`<div class="fxl" aria-hidden="true"><div class="tooth" id="tooth"><img class="off" src="/static/on/hero-off-2000.webp" srcset="/static/on/hero-off-1000.webp 1000w,/static/on/hero-off-2000.webp 2000w" sizes="(max-width:899px) 70vw, 70vh" alt="" width="2000" height="2778"><img class="onn" src="/static/on/hero-on-2000.webp" srcset="/static/on/hero-on-1000.webp 1000w,/static/on/hero-on-2000.webp 2000w" sizes="(max-width:899px) 70vw, 70vh" alt="" width="2000" height="2778"><canvas id="tc"></canvas></div><canvas id="rc"></canvas></div>`)}
  <main id="main">

  <!-- 1 첫 화면 — 전원을 켜면 치아에 빛이 들어온다 -->
  <section class="s hero" id="hero" data-tone="n">
    <div class="pin">
      <div class="hero-t">
        <p class="eb rise">온천장 치과 · 부산 동래구 온천동 · ${clinic.nameKo}</p>
        <h1 aria-label="미소의 젊음을 켜드립니다"><span class="h1-a">${raw(cells('미소의 젊음을'))}</span> <span class="h1-b">${raw(cells('켜드립니다'))}</span></h1>
        <p class="mis rise">${raw(ph(...clinic.mission.split(/(?<=,) /)))}</p>
        <p class="acts rise"><a class="bt" href="/reservation">예약 상담 ${AR}</a><a class="tl" href="/biomimetic">생체모방치의학이란 ${AR}</a></p>
      </div>
      <button class="pw" id="pw" type="button" aria-pressed="false"><span class="pw-l">켜기</span></button>
      <p class="cn cn-l">${clinic.nameEn} · 부산 동래 · since ${clinic.openedYear}</p><p class="cn cn-r">Biomimetic Dentistry</p>
      <p class="sc" aria-hidden="true"><i></i>Scroll</p>
    </div>
  </section>

  <!-- 2 치아 속으로 -->
  <section class="s lays" id="inside" data-tone="n" aria-label="빛이 통과하는 치아의 구조">
    <div class="pin">
      <h2 class="say"><span class="say-a">${raw(ph("단순히 '하얗게'가 아니라,"))}</span> <span class="say-b">${raw(ph('빛이 통과하는 결까지'))}</span> <span class="say-c">${raw(ph('자연치를 모방하는 것이', '핵심입니다.'))}</span></h2>
      ${raw(LAYERS.map((l, i) => `<article class="lay lay${i + 1}"><img class="still" src="/static/on/seq/s${i + 1}.webp" alt="${l.ko}을 보여 주는 치아 구조 그림" width="720" height="1000" loading="lazy">
        <p class="lay-n"><span>0${i + 1}</span>${l.en}</p><h3>${l.ko}</h3><p class="lay-a">${l.a}</p><p class="lay-b">${l.b}</p><a class="tl" href="/encyclopedia/${l.slug}">${l.ko} 자세히 ${AR}</a></article>`).join(''))}
    </div>
  </section>

  <!-- 3 불이 켜지는 병원 — 세 가지 온 -->
  <section class="s ons" id="on" data-tone="n" aria-label="병원 이름에 담은 뜻">
    <div class="pin"><h2 class="ons-h">${clinic.brandStory.headline}</h2>
      ${raw(clinic.brandStory.meanings.map((m, i) => `<article class="on on${i + 1}"><figure>${pic2(ON_PHOTOS[i].img, 1600, 3200, 3200, 2133, '100vw', ON_PHOTOS[i].alt, ' decoding="async"')}</figure><div class="cap"><p class="lay-n"><span>0${i + 1}</span>${m.en}</p><h3>${m.key}</h3><p>${ph(...m.desc.split(/(?<=[,—]) /))}</p></div></article>`).join(''))}
    </div>
  </section>

  <!-- 4 원장 -->
  <section class="s doc" id="doctor" data-tone="d" aria-label="대표원장 소개">
    <div class="pin">
      <p class="doc-bg" aria-hidden="true">${lead.name}</p>
      <div class="port" id="port">${raw(pic2('doc1', 900, 1800, 1800, 2700, sizesHalf, `${lead.name} ${lead.role} — ${lead.title}`).replace('<img ', '<img class="a" ') + pic2('doc2', 900, 1800, 1800, 2700, sizesHalf, '').replace('<img ', '<img class="b" '))}</div>
      <div class="doc-s doc-1"><p class="doc-hi">안녕하세요, 대표원장 ${lead.name}입니다.</p><h2>${lead.name} <small>${lead.role}</small></h2><p class="doc-cr">${lead.title}</p></div>
      <div class="doc-s doc-2"><p class="doc-q">${raw(ph('저 역시 13세 외상으로', '앞니를 다쳐', '오래 보철과 함께 살아왔습니다.'))}</p></div>
      <div class="doc-s doc-3"><p class="doc-q">${raw(ph('앞니 하나가', '인상과 자신감에 주는 무게를,', '환자의 입장에서', '잘 알고 있습니다.'))}</p><p class="doc-p">${raw(ph('제가 생각하는 좋은 치과는,', '환자분께서 지금보다 더 나은 삶을', '영위하실 수 있도록 돕는 곳입니다.'))}</p></div>
      <div class="doc-s doc-4"><ul class="cv">${raw([...lead.licenses, ...lead.career].map((x) => `<li>${x}</li>`).join(''))}</ul><ul class="cv cv2">${raw(lead.memberships.map((x) => `<li>${x}</li>`).join(''))}</ul><a class="tl" href="/doctors/${lead.slug}">의료진 소개 ${AR}</a></div>
    </div>
  </section>
  <ul class="stats" data-tone="d" aria-label="병원 한눈에 보기"><li><b>6<small>개 과목</small></b><span>정밀 진료 운영</span></li><li><b>더블<small>보더</small></b><span>보철과·통합치의학과 전문의</span></li><li><b>3<small>분</small></b><span>1호선 온천장역 도보</span></li><li><b>12<small>개 지역</small></b><span>부산·경남·울산 내원</span></li></ul>

  <!-- 5 철학 -->
  <section class="s phil" id="philosophy" data-tone="d">
    <div class="w">
      <p class="lay-n">Our Philosophy</p>
      <blockquote class="big fill">${raw(ph('닳고 무너진 치아에,', '다시 자연의 형태를.'))}</blockquote>
      <p class="phil-s">치아 하나하나의 색조와 형태, 씹는 힘까지 자연이 만든 본래의 모습에 가장 가깝게 되살립니다.</p>
      <div class="phil-g"><h2>${raw(ln('자연이 만든 형태를', '가장 가까이 닮게.'))}</h2><div>
        <p>생체모방치의학은 자연치아의 구조와 물성을 모방하는 접근입니다. 무조건 깎아내기보다, 남은 치아를 살리고 본래의 기능과 형태를 회복하는 것을 우선합니다.</p>
        <p>특히 닳고 무너진 중장년의 앞니 — 그리고 치아·교합이 무너지며 짧아진 안모(얼굴 라인)까지, 전체 치열을 적절히 회복하면 인상의 개선에 도움을 줄 수 있습니다.</p>
        <p>화려한 수치 대신, 오래 쓰는 정직한 치료. 그것이 미소의 젊음을 오래 지키는 길이라 믿습니다.</p>
        <a class="tl" href="/biomimetic">더 알아보기 ${AR}</a></div></div>
      <ol class="pr" aria-label="생체모방치료의 세 가지 원칙">${raw(PRINCIPLES.map((x, i) => `<li><p class="pr-n">0${i + 1}</p><h3>${x.t}</h3><p class="pr-e">${x.en}</p><p>${x.d}</p></li>`).join(''))}</ol>
    </div>
  </section>

  <!-- 6 진료 다이얼 -->
  <section class="s dial" id="treatments" data-tone="d" aria-label="진료 안내">
    <div class="w dial-h"><p class="lay-n">Core Treatments</p><h2>${raw(ln('세 가지 중심 진료'))}</h2><p class="lead">“그 치과, 그 치료 잘하지.” <br>친절한 말보다 정직한 결과로 기억되고 싶습니다. <br>연세온치과는 결과물의 완성도, 유지력, 그리고 <strong>치아를 얼마나 보존하면서 얻어낸 결과인지</strong>를 가장 중요하게 봅니다.</p></div>
    <div class="dial-s"><div class="pin">
      <ul class="names">${raw(treatments.map((t, i) => `<li><button type="button" data-i="${i}">${nameHtml(t.name)}</button></li>`).join(''))}</ul>
      <div class="txs">${raw(treatments.map((t, i) => {
        const u = `/treatments/${t.slug}`, im = TX_PHOTOS[t.slug] || TX_PHOTOS['tmj-occlusion']
        const terms = (t.encyclopediaRefs || []).slice(0, 3).map(encTerm).join('')
        return `<article class="tx" data-i="${i}"><a class="tx-ph" href="${u}" tabindex="-1">${pic2(im.img, 1000, 2000, 2000, 1333, '(max-width:899px) 92vw, 46vw', im.alt)}</a>
        <div class="tx-b"><p class="tx-g">${t.group}${t.category === 'core' ? '<em>중점 진료</em>' : ''}</p><h3><a href="${u}">${nameHtml(t.name)}</a></h3><p class="tx-s">${t.short}</p>
        <div class="tx-d"><p>${t.hero}</p><ul>${(t.symptoms || []).slice(0, 3).map((s) => `<li>${s}</li>`).join('')}</ul></div>
        ${terms ? `<p class="tx-t"><span>관련 용어</span>${terms}</p>` : ''}
        <p class="tx-l"><a class="tl" href="${u}">자세히 보기 ${AR}</a><a class="fq" href="/faq#faq-${t.faqRef}">${t.name} FAQ</a></p></div></article>`
      }).join(''))}</div>
    </div></div>
    <div class="w dial-f"><h2 class="sm">진료과목별 안내</h2><p>연세온치과가 진료하는 과목을 한눈에 정리했습니다. <br>각 진료의 접근 방식과 과정, 자주 묻는 질문은 상세 페이지에서 확인하실 수 있습니다.</p><a class="tl" href="/treatments">전체 진료 안내 ${AR}</a></div>
  </section>

  <!-- 7 치료 전후 -->
  <section class="s cases" id="cases" data-tone="n">
    <div class="w">
      <div class="cs-h"><h2>${raw(ln('치료 전후 케이스'))}</h2><p class="lead">연세온치과에서 진행한 치료의 전후 기록입니다. <br>치료 결과는 개인의 구강 상태에 따라 다를 수 있습니다.</p></div>
      ${raw(caseLis ? `<ul class="cs">${caseLis}</ul>` : '')}
      <div class="cs-m"><p><strong>치료 후 사진은 회원 전용입니다</strong><span>로그인하면 전체 전후 비교를 보실 수 있습니다</span></p><p class="acts"><a class="bt" href="/login?back=/cases/gallery">로그인</a><a class="tl" href="/signup?back=/cases/gallery">회원가입 ${AR}</a><a class="tl" href="/cases/gallery">비포 / 애프터 ${AR}</a></p></div>
      <p class="note">※ 본 게시물은 의료법 제56조를 준수하며, 치료 전후 사진은 동일 환자·동일 부위이며 환자 동의하에 게시되었습니다. 치료 결과는 개인에 따라 다를 수 있으며, 부작용이 발생할 수 있으므로 전문의와 상담하시기 바랍니다.</p>
    </div>
  </section>

  <!-- 8 공간 -->
  <section class="s space" id="space-gallery" data-tone="d" aria-label="병원 공간">
    <div class="pin">
      <div class="win">${raw(pic2('window', 1600, 3200, 3200, 2133, '100vw', `${clinic.nameKo} 이름이 새겨진 둥근 유리창`))}</div>
      <div class="strip"><div class="strip-h"><p class="lay-n">Our Space</p><h2>${raw(ln('머무는 동안 편안하도록,', '공간까지 진료의 일부로.'))}</h2><p>빛과 동선을 섬세하게 설계했습니다. <br>진료과목별 공간 구성과 첨단 디지털 장비, <br>그리고 따뜻한 채광 속에서 진료를 받으실 수 있습니다.</p><a class="tl" href="/directions">오시는 길 · 둘러보기 ${AR}</a></div>${raw(SPACES.map((s, i) => `<figure class="${s.tall ? 'tall' : ''}">${s.tall ? pic2(`sp${i + 1}`, 900, 1600, 1600, 2400, '(max-width:899px) 88vw, 70vw', s.alt) : pic2(`sp${i + 1}`, 1200, 2400, 2400, 1600, '(max-width:899px) 88vw, 70vw', s.alt)}<figcaption><span>0${i + 1}</span>${s.c}</figcaption></figure>`).join(''))}</div>
    </div>
  </section>

  <!-- 9 여정 -->
  <section class="s jour" id="journey" data-tone="d" aria-label="진료 여정">
    <div class="pin"><div class="jr-l"><div class="jr-ring ra" data-ring="journey"><b id="jn">1</b></div></div>
    <div class="jr-r"><p class="lay-n">Patient Journey</p><h2>${raw(ln('처음 오신 순간부터,', '끝까지 함께하는 여정.'))}</h2><p class="lead">한 번의 치료로 끝나지 않습니다. 정확한 진단과 충분한 설명, 그리고 치료 후 관리까지 — 단계마다 환자분이 무엇을 받게 되는지 미리 안내드립니다.</p><ol>${raw(JOURNEY.map((s, i) => `<li><p class="st">STEP 0${i + 1}</p><h3>${s.t}</h3><p>${s.d}</p></li>`).join(''))}</ol></div></div>
  </section>

  <!-- 10 오시는 길 — 고리가 시계가 된다 -->
  <section class="s visit" id="visit" data-tone="n">
    <div class="w visit-g">
      <div class="clock ra" data-ring="clock"><div class="ck-c"><p id="ckd">오늘</p><p class="ck-t" id="ckt">진료시간</p><p id="ckn"></p></div><i class="hand" id="hand"></i></div>
      <div class="visit-t"><h2>${raw(ln('오시는 길'))}</h2>
        <dl><div><dt>위치</dt><dd>${clinic.address}</dd></div><div><dt>교통</dt><dd>${clinic.subway}</dd></div><div><dt>전화</dt><dd class="tel"><a href="tel:${clinic.phoneRaw}">${clinic.phone}</a></dd></div></dl>
        <ul class="hrs" aria-label="요일별 진료시간">${raw(clinic.hours.map((h) => `<li data-d="${h.day}"><span>${h.day}</span><b>${h.time}</b><small>${h.note}</small></li>`).join(''))}</ul><p class="hsum">${clinic.hoursSummary} <span class="muted">${clinic.closedDays}</span></p>
        <p class="acts"><a class="bt" href="${clinic.sns.naverBooking}" target="_blank" rel="noopener">네이버 예약 ${AR}</a><a class="tl" href="/directions">상세 약도 보기 ${AR}</a><a class="tl" href="${clinic.sns.naverPlace}" target="_blank" rel="noopener">네이버플레이스 ${AR}</a></p></div>
    </div>
  </section>

  <!-- 11 지역 안내 -->
  <section class="s region" id="region" data-tone="d" aria-label="지역별 내원 안내"><div class="w">
    <div class="rg-h"><h2>${raw(ln('동래 온천장에서,', '부산 전역과 인근 도시까지.'))}</h2><div class="rg-p">
      <p><a href="/area/oncheonjang">온천장 치과</a> ${clinic.nameKo}은 ${clinic.address}에 있습니다. ${clinic.directions}이며, 도시철도 1호선 노선 위에 있어 부산 도심 어디서든 환승 부담이 적은 위치입니다. 건물 주차가 가능해 차량 내원도 편리합니다.</p>
      <p>병원이 자리한 동래구 온천동을 비롯해 명륜동·사직동·복산동·안락동·명장동 등 동래구 전역, 부산대학교가 있는 금정구(장전동·구서동), 연제구 연산동, 서면이 있는 부산진구에서는 지하철이나 버스로 대략 5~15분 안팎이면 도착합니다. 해운대구·수영구·남구·북구·동구 등에서도 1호선 환승 또는 차량으로 내원하고 계십니다.</p>
      <p>온천장은 경남·울산 방면 접근성도 좋은 편입니다. 양산(차량 약 25~30분), 김해(약 30~40분), 울산(약 40~50분)에서도 상담과 정기 진료를 위해 방문하십니다. 지역별 교통편과 진료 안내는 아래에서 자세히 확인하실 수 있습니다.</p>
    </div></div>
    <div id="oncheonjang-care"><h3>온천장 치과, 진료별로 먼저 읽어보세요</h3><ul class="care">${raw(ONCHEONJANG_CARDS.map((c, i) => `<li><a href="/area/${c.slug}"><img src="${cardThumb(c)}" alt="${cardAlt(c)}" width="600" height="600" loading="lazy" decoding="async"><span><small>0${i + 1} · ${c.tag}</small><strong>${c.name}</strong><span>${c.line}</span></span></a></li>`).join(''))}</ul></div>
    <div class="chips">${raw(seoRegions.map((r, i) => {
      const t = seoTreatments[i % seoTreatments.length]
      return `<a href="/area/${r.slug}-${t.slug}">${r.name} ${t.name}</a>`
    }).join(''))}</div><p class="acts"><a class="tl" href="/area">지역별 안내 전체 보기 ${AR}</a><a class="tl" href="/directions">오시는 길 ${AR}</a></p>
  </div></section>

  <!-- 12 자주 묻는 질문 (FAQPage 구조화 데이터와 같은 글) -->
  <section class="s faq" id="home-faq" data-tone="d" aria-label="자주 묻는 질문"><div class="w faq-g"><div class="faq-l"><h2>${raw(ln('자주 묻는 질문'))}</h2><div class="tabs" role="tablist" aria-label="질문 분류">${raw(faqTabs.map((g, i) => `<button type="button" role="tab" id="t${i}" aria-controls="p${i}" aria-selected="${i === 0}">${g.label}</button>`).join(''))}</div><a class="tl" href="/faq">진료별 전체 FAQ 보기 ${AR}</a></div><div class="faq-r">${raw(faqTabs.map((g, i) => `<div class="pan" role="tabpanel" id="p${i}" aria-labelledby="t${i}"${i ? ' data-off' : ''}><h3>${g.label}</h3>${g.faqs.map(detail).join('')}${g.key ? `<a class="tl" href="/faq#faq-${g.key}">${g.label} FAQ 전체 보기 ${AR}</a>` : ''}</div>`).join(''))}</div></div></section>

  <!-- 13 더 깊이 -->
  <section class="s hub" id="more" data-tone="d" aria-label="콘텐츠 둘러보기"><div class="w"><div class="hub-h"><h2>${raw(ln('더 깊이 알아보기'))}</h2><p>진료 정보부터 치과 상식까지 — 연세온치과가 직접 정리한 콘텐츠입니다.</p></div><ul class="hubs">${raw(hubs.map((h) => `<li><a href="${h.href}"><strong>${h.t}</strong><span>${h.d}</span>${AR}</a></li>`).join(''))}</ul><p class="term-t">자주 찾는 백과사전 용어</p><div class="chips">${raw(encHubSlugs.map(encTerm).join(''))}</div></div></section>

  <!-- 14 끝 -->
  <section class="s end" id="end" data-tone="n"><div class="end-in"><a class="end-r ra" data-ring="end" href="/reservation" aria-label="예약 상담 신청"><img class="off" src="/static/on/hero-off-1000.webp" alt="" width="1000" height="1389" loading="lazy"><img class="onn" src="/static/on/hero-on-1000.webp" alt="" width="1000" height="1389" loading="lazy"></a><h2>${raw(ln('당신의 미소,', '지금 다시 켜질 수 있습니다.'))}</h2><p>진단부터 차근차근. 부담 없이 상담부터 시작하세요.</p><a class="bt" href="/reservation">예약 상담 신청 ${AR}</a></div></section>

  <!-- ===== 공지 팝업 (관리자에서 ON 한 공지를 동적으로 표시) ===== -->
  <div id="noticePopupRoot"></div>
  <style>
    /* 공지 팝업 — 활성 최대 5개. 어느 화면이든 머리줄의 "병원 소식 N" 칩으로 시작하고, 누르면 PC(≥768)는 나란히·모바일(≤767)은 한 장씩 넘겨본다 */
    #noticePopupRoot .np-overlay{position:fixed;inset:0;z-index:9999;background:rgba(14,22,38,.55);backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px);display:flex;padding:1.2rem;overflow-y:auto;overscroll-behavior:contain;opacity:0;transition:opacity .3s ease}
    #noticePopupRoot .np-overlay[hidden]{display:none!important}
    #noticePopupRoot .np-overlay:not(.show){pointer-events:none}
    #noticePopupRoot .np-overlay.show{opacity:1;pointer-events:auto}
    #noticePopupRoot .np-stack{margin:auto;display:flex;flex-wrap:wrap;gap:16px;justify-content:center;align-items:flex-start;max-width:100%}
    #noticePopupRoot .np-card{position:relative;background:#fff;border-radius:18px;width:380px;max-width:100%;overflow:hidden;box-shadow:0 30px 80px rgba(10,18,34,.45);transform:translateY(18px) scale(.98);transition:transform .35s cubic-bezier(.16,1,.3,1),opacity .25s ease;max-height:88vh;display:flex;flex-direction:column}
    #noticePopupRoot .np-overlay.show .np-card{transform:none}
    #noticePopupRoot .np-overlay.show .np-card.np-out{opacity:0;transform:translateY(12px) scale(.94)}
    #noticePopupRoot .np-x{position:absolute;top:10px;right:10px;z-index:3;width:44px;height:44px;border:0;border-radius:50%;background:rgba(255,255,255,.92);color:var(--ink,#14243E);font-size:1.5rem;line-height:1;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.15);transition:transform .2s}
    #noticePopupRoot .np-x:hover{transform:rotate(90deg)}
    #noticePopupRoot .np-scroll{overflow-y:auto;flex:1 1 auto;min-height:0}
    #noticePopupRoot .np-img{width:100%;aspect-ratio:4/3;object-fit:cover;background:#f1ece0;display:block}
    #noticePopupRoot .np-body{padding:1.6rem 1.7rem}
    #noticePopupRoot .np-eyebrow{font-size:.72rem;letter-spacing:.14em;text-transform:uppercase;color:var(--gold,#C59F66);font-weight:600;margin-bottom:.5rem;padding-right:2.6rem}
    #noticePopupRoot .np-title{font-size:1.25rem;font-weight:700;line-height:1.35;color:var(--ink,#14243E);margin:0 0 .8rem;letter-spacing:-.02em;word-break:keep-all}
    #noticePopupRoot .np-content{font-size:.93rem;line-height:1.7;color:#4a5364;word-break:keep-all}
    #noticePopupRoot .np-content p{margin:0 0 .6rem}
    #noticePopupRoot .np-content img{max-width:100%;border-radius:8px;margin:.5rem 0}
    #noticePopupRoot .np-cta{display:inline-flex;align-items:center;gap:.4rem;margin-top:1.1rem;background:var(--ink,#14243E);color:#fff;padding:.7rem 1.3rem;border-radius:9px;font-size:.9rem;font-weight:600;text-decoration:none}
    #noticePopupRoot .np-foot{flex-shrink:0;display:flex;justify-content:space-between;align-items:center;padding:.4rem 1.2rem;border-top:1px solid #eee5d4;background:#faf8f2}
    #noticePopupRoot .np-foot button{background:none;border:0;font:inherit;color:#8A93A6;font-size:.85rem;cursor:pointer;padding:.3rem .3rem;min-height:44px}
    #noticePopupRoot .np-foot button:hover{color:#14243E}
    #noticePopupRoot .np-expand,#noticePopupRoot .np-nav{display:none}
    /* 접힌 알약(모바일): 헤더 줄의 로고와 메뉴 버튼 사이에 둔다 — 첫 화면 글자를 가리지 않는다. 스크롤을 시작하면 숨고 맨 위로 오면 다시 보인다(np-away). */
    #noticePopupRoot .np-overlay.np-compact{inset:22px calc(var(--gutter,1.5rem) + 50px) auto auto;padding:0;background:none;backdrop-filter:none;-webkit-backdrop-filter:none;overflow:visible;transition:opacity .3s ease,transform .3s ease,visibility 0s}
    #noticePopupRoot .np-overlay.np-compact.np-away{opacity:0;pointer-events:none;visibility:hidden;transform:translateY(-10px);transition:opacity .25s ease,transform .25s ease,visibility 0s .25s}
    .mobile-nav.open ~ main #noticePopupRoot .np-overlay.np-compact{visibility:hidden}
    #noticePopupRoot .np-compact .np-stack,#noticePopupRoot .np-compact .np-nav{display:none!important}
    #noticePopupRoot .np-compact .np-expand{display:block;min-height:44px;padding:10px 14px;white-space:nowrap;background:#faf8f2;border:1px solid var(--gold,#C59F66);border-radius:99px;color:var(--ink,#14243E);font-size:14px;font-weight:600;box-shadow:0 4px 18px #14243e22;cursor:pointer}
    #noticePopupRoot .np-count{display:inline-flex;align-items:center;justify-content:center;min-width:22px;height:22px;margin-left:6px;padding:0 6px;border-radius:99px;background:var(--gold,#C59F66);color:#fff;font-size:12px;font-weight:800;vertical-align:1px}
    #noticePopupRoot .np-single{flex-direction:column;align-items:center}
    #noticePopupRoot .np-single .np-stack{margin:auto auto 0;width:100%;max-width:420px;flex-wrap:nowrap}
    #noticePopupRoot .np-single .np-card{display:none;width:100%}
    #noticePopupRoot .np-single .np-card.np-active{display:flex;animation:npIn .25s ease}
    #noticePopupRoot .np-single .np-nav{display:flex;align-items:center;justify-content:center;gap:14px;margin:12px auto auto}
    #noticePopupRoot .np-single .np-nav[hidden]{display:none}
    #noticePopupRoot .np-nav button{width:44px;height:44px;border-radius:50%;border:1px solid var(--gold,#C59F66);background:#faf8f2;color:var(--ink,#14243E);font-size:1.4rem;line-height:1;cursor:pointer;box-shadow:0 4px 14px #14243e33}
    #noticePopupRoot .np-ind{min-width:64px;text-align:center;font-size:14px;font-weight:700;color:#fff;letter-spacing:.04em;text-shadow:0 1px 4px #0006}
    @keyframes npIn{from{opacity:0;transform:translateX(var(--np-dx,0))}to{opacity:1;transform:none}}
    @media(max-width:767px){#noticePopupRoot .np-card{max-height:78svh}#noticePopupRoot .np-img{max-height:34svh;object-fit:contain}#noticePopupRoot .np-single .np-card{max-height:calc(100svh - 110px)}#noticePopupRoot .np-body{padding:1.3rem 1.3rem}}
    @media(prefers-reduced-motion:reduce){#noticePopupRoot .np-overlay,#noticePopupRoot .np-card{transition:none}#noticePopupRoot .np-single .np-card.np-active{animation:none}}
  </style>
  ${raw(`<script>
  (function(){
    var MAX=5;
    var today=new Date(Date.now()+9*3600000).toISOString().slice(0,10); // KST
    function key(id){ return 'np_hide_'+id; }
    function dismissedToday(id){ try{ return localStorage.getItem(key(id))===today; }catch(e){ return false; } }
    function hideToday(id){ try{ localStorage.setItem(key(id), today); }catch(e){} }
    function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;'); }
    function safeHref(u, id){ u=String(u||'').trim(); if(!u || /^(javascript|data|vbscript):/i.test(u)) return '/notice/'+encodeURIComponent(id); return u; }
    fetch('/api/popups').then(function(r){ return r.json(); }).then(function(d){
      if(!d || !d.ok || !d.popups || !d.popups.length) return;
      var items = d.popups.filter(function(p){ return p && p.id && !dismissedToday(p.id); }).slice(0, MAX);
      if(!items.length) return;
      var root = document.getElementById('noticePopupRoot');
      var ov = document.createElement('div');
      ov.className = 'np-overlay';
      ov.hidden = true;
      ov.setAttribute('aria-label', '연세온치과 공지');
      var html = items.map(function(p, k){
        var uid = 'np-card-' + k + '-' + String(p.id).replace(/[^A-Za-z0-9_-]/g, '');
        var href = safeHref(p.link, p.id);
        var ext = /^https?:[/][/]/i.test(href) ? ' target="_blank" rel="noopener"' : '';
        var img = p.image ? '<img class="np-img" src="'+esc(p.image)+'" alt="'+esc(p.title || '연세온치과의원 공지')+'">' : '';
        return '<div class="np-card" id="'+uid+'" data-id="'+esc(p.id)+'" role="group" aria-labelledby="'+uid+'-t">'+
          '<button type="button" class="np-x" data-act="close" aria-label="'+esc(p.title)+' 팝업 닫기">&times;</button>'+
          '<div class="np-scroll">'+ img +
            '<div class="np-body"><div class="np-eyebrow">연세온치과 공지</div>'+
            '<h2 class="np-title" id="'+uid+'-t">'+esc(p.title)+'</h2>'+
            '<div class="np-content">'+(p.contentHtml || '')+'</div>'+
            '<a class="np-cta" href="'+esc(href)+'"'+ext+'>자세히 보기</a></div>'+
          '</div>'+
          '<div class="np-foot"><button type="button" data-act="today">오늘 하루 보지 않기</button><button type="button" data-act="close">닫기 ✕</button></div>'+
        '</div>';
      }).join('');
      ov.innerHTML = '<button type="button" class="np-expand" aria-expanded="false" aria-controls="np-stack">병원 소식</button>'+
        '<div class="np-stack" id="np-stack">'+html+'</div>'+
        '<div class="np-nav" hidden><button type="button" class="np-prev" aria-label="이전 소식">&lsaquo;</button><span class="np-ind" aria-live="polite">1 / '+items.length+'</span><button type="button" class="np-next" aria-label="다음 소식">&rsaquo;</button></div>';
      root.appendChild(ov);
      var stack = ov.querySelector('.np-stack'), nav = ov.querySelector('.np-nav'), ind = ov.querySelector('.np-ind'), chip = ov.querySelector('.np-expand');
      var mq = matchMedia('(max-width:767px)');
      var compact = true, idx = 0, prevOverflow = '', locked = false;
      function cards(){ return Array.prototype.slice.call(stack.querySelectorAll('.np-card:not(.np-out)')); }
      function lock(){ if(!locked){ prevOverflow = document.body.style.overflow; document.body.style.overflow = 'hidden'; locked = true; } }
      function unlock(){ if(locked){ document.body.style.overflow = prevOverflow; locked = false; } }
      function setDialog(on){
        if(on){ ov.setAttribute('role','dialog'); ov.setAttribute('aria-modal','true'); }
        else { ov.setAttribute('role','region'); ov.removeAttribute('aria-modal'); }
      }
      function updateChip(){
        var n = cards().length;
        chip.innerHTML = '병원 소식<span class="np-count">'+n+'</span>';
        chip.setAttribute('aria-label', '병원 소식 '+n+'건 보기');
      }
      function show(i, dir){
        var cs = cards(); if(!cs.length) return;
        idx = (i + cs.length) % cs.length;
        cs.forEach(function(c, k){ c.classList.toggle('np-active', k===idx); c.style.setProperty('--np-dx', dir ? (dir*40)+'px' : '0'); });
        ind.textContent = (idx+1)+' / '+cs.length;
        nav.hidden = cs.length < 2;
      }
      function focusFirst(){
        var c = ov.classList.contains('np-single') ? stack.querySelector('.np-card.np-active') : cards()[0];
        var b = c && c.querySelector('.np-x'); if(b){ try{ b.focus({preventScroll:true}); }catch(e){ b.focus(); } }
      }
      function applyMode(){
        if(compact){ ov.classList.add('np-compact'); ov.classList.remove('np-single'); setDialog(false); updateChip(); return; }
        ov.classList.remove('np-compact'); ov.classList.remove('np-away'); setDialog(true);
        ov.classList.toggle('np-single', mq.matches);
        if(mq.matches) show(idx, 0);
      }
      function closeAll(){
        ov.classList.remove('show'); unlock();
        setTimeout(function(){ ov.hidden = true; }, 320);
      }
      function removeCard(c){
        c.classList.add('np-out');
        var single = ov.classList.contains('np-single');
        var left = cards().length;
        if(!left){ closeAll(); return; }
        if(single){ c.parentNode.removeChild(c); show(Math.min(idx, left-1), 0); }
        else setTimeout(function(){ if(c.parentNode) c.parentNode.removeChild(c); }, 260);
        updateChip();
        setTimeout(focusFirst, single ? 0 : 270);
      }
      stack.addEventListener('click', function(e){
        var b = e.target.closest && e.target.closest('[data-act]');
        if(!b){ if(e.target===stack && !ov.classList.contains('np-single')) closeAll(); return; }
        e.preventDefault();
        var c = b.closest('.np-card');
        if(b.getAttribute('data-act')==='today') hideToday(c.getAttribute('data-id'));
        removeCard(c);
      });
      chip.addEventListener('click', function(){
        compact = false; chip.setAttribute('aria-expanded','true');
        applyMode(); lock(); focusFirst();
      });
      ov.querySelector('.np-prev').addEventListener('click', function(){ show(idx-1, -1); focusFirst(); });
      ov.querySelector('.np-next').addEventListener('click', function(){ show(idx+1, 1); focusFirst(); });
      var sx = 0, sy = 0, tracking = false;
      stack.addEventListener('touchstart', function(e){ if(!ov.classList.contains('np-single') || e.touches.length!==1) return; tracking = true; sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, {passive:true});
      stack.addEventListener('touchend', function(e){
        if(!tracking) return; tracking = false;
        var t = e.changedTouches[0], dx = t.clientX-sx, dy = t.clientY-sy;
        if(Math.abs(dx)>50 && Math.abs(dx)>Math.abs(dy)*1.3){ if(dx<0) show(idx+1, 1); else show(idx-1, -1); }
      }, {passive:true});
      ov.addEventListener('click', function(e){ if(e.target===ov && !compact) closeAll(); });
      document.addEventListener('keydown', function(e){
        if(ov.hidden || compact) return;
        if(e.key==='Escape') closeAll();
        else if(ov.classList.contains('np-single')){ if(e.key==='ArrowRight') show(idx+1, 1); else if(e.key==='ArrowLeft') show(idx-1, -1); }
      });
      var onMq = function(){ if(!compact && !ov.hidden) applyMode(); };
      if(mq.addEventListener) mq.addEventListener('change', onMq); else if(mq.addListener) mq.addListener(onMq);
      applyMode();
      // 접힌 알약은 맨 위에서만 보인다 — 스크롤을 시작하면 숨기고, 맨 위로 돌아오면 다시 보인다.
      var away = false;
      function syncAway(){
        if(!compact) return;
        var a = (window.pageYOffset || document.documentElement.scrollTop || 0) > 24;
        if(a !== away){ away = a; ov.classList.toggle('np-away', a); }
      }
      window.addEventListener('scroll', syncAway, {passive:true});
      syncAway();
      ov.hidden = false;
      requestAnimationFrame(function(){ requestAnimationFrame(function(){ ov.classList.add('show'); }); });
      if(!compact){ lock(); setTimeout(focusFirst, 60); }
    }).catch(function(){});
  })();
  </script>`)}
  </main>
  `

  return Layout(meta, body)
}
