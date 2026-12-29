import { html, raw } from 'hono/html'
import { clinic } from '../data/clinic'
import { HUB_PATH, hubA } from '../lib/hub-link'
import { coreTreatments, treatmentGroups, treatmentsByGroup } from '../data/treatments'
import { AR } from './skin'
import { organizationSchema } from '../lib/schema'

export interface SeoMeta {
  title: string
  description: string
  path: string            // canonical path, e.g. /treatments/all-on-x
  keywords?: string       // 페이지별 키워드(선택). 없으면 기본 지역 키워드 사용
  ogImage?: string
  ogImageAlt?: string     // og:image:alt (없으면 병원명 — 태그라인)
  ogImageSize?: [number, number] | null // og:image 실제 크기. 기본 1200×630, null 이면 width/height 메타 생략(크기를 모르는 R2 사진)
  jsonLd?: object | object[]
  breadcrumb?: { name: string; url: string }[]
  bodyClass?: string     // 하위 쪽 종류 이름(p-…). 스타일은 public/static/on/sub.css. 홈은 비워 둔다
  bodyAttrs?: string     // <body> 에 덧붙일 속성(홈의 data-frames 등)
  robots?: string         // 기본 'index, follow, max-image-preview:large'. 얇은 용어·로그인 등은 'noindex, follow'
  ogType?: 'website' | 'article'
  article?: { published?: string; modified?: string; section?: string } // og:type=article 일 때 article:* 메타
}

// 기본 키워드(주로 네이버 대응) — 페이지에서 meta.keywords로 덮어쓸 수 있음
const DEFAULT_KEYWORDS = '부산치과, 동래구치과, 온천동치과, 온천장역치과, 연세온치과, 임플란트, 심미보철, 생체모방치의학, 부산임플란트, 동래임플란트'

// 사진 — 같은 이름의 .webp 를 쓴다(public/static/img 의 jpg·png 는 모두 webp 짝이 있다)
export function picture(src: string, attrs = ''): string {
  return `<img src="${src.replace(/\.(jpe?g|png)(\?[^"']*)?$/i, '.webp$2')}" ${attrs}>`
}

// --------- 머리줄 ---------
function Header() {
  const col = (t: string, links: [string, string, boolean?][]) => `<div><p>${t}</p>${links.map(([h, n, core]) => `<a href="${h}">${n}${core ? '<em>핵심</em>' : ''}</a>`).join('')}</div>`
  const has = (h: string, n: string, cols: string) => `<div class="has"><a href="${h}">${n}</a><div class="mega"><div class="mega-in">${cols}</div></div></div>`
  const mob: [string, string, boolean?][] = [
    ['/mission', '병원미션'], ['/biomimetic', '생체모방치의학'], ['/doctors', '의료진'], ['/treatments', '진료'],
    ...coreTreatments.map((t): [string, string, boolean] => [`/treatments/${t.slug}`, t.name, true]),
    ['/cases/gallery', '비포 / 애프터'], ['/column', '원장 칼럼'], ['/encyclopedia', '백과사전'], ['/pricing', '진료비용 안내'],
    ['/faq', '자주 묻는 질문'], ['/directions', '오시는 길'], ['/login', '로그인 / 회원가입'], ['/reservation', '예약 상담'],
  ]
  return raw(`<header class="hd" id="hd">
  <div class="hd-in">
    <a class="logo" href="/" aria-label="${clinic.nameKo} 홈"><img class="l-n" src="/static/img/logo-night.png" alt="" width="1024" height="352"><img class="l-d" src="/static/img/logo-horizontal-color-t.png" alt="${clinic.nameKo}" width="1024" height="352"></a>
    <nav class="gnb" aria-label="주 메뉴"><a href="/mission">병원미션</a><a href="/biomimetic">생체모방치의학</a><a href="/doctors">의료진</a>${
      has('/treatments', '진료', treatmentGroups.map((g) => col(g, treatmentsByGroup(g).map((t): [string, string, boolean] => [`/treatments/${t.slug}`, t.name, t.category === 'core']))).join(''))}${
      has('/cases/gallery', '콘텐츠',
        col('케이스', [['/cases/gallery', '비포 / 애프터']]) +
        col('지식', [['/column', '원장 칼럼'], ['/encyclopedia', '치과 백과사전']]) +
        col('영상', [['/video', '병원 영상']]) +
        col('안내', [['/pricing', '진료비용 안내'], ['/faq', '자주 묻는 질문'], ['/notice', '공지사항']]))}<a href="/directions">오시는 길</a></nav>
    <div class="hd-r"><span id="pillSlot"></span><a class="hd-cta" href="/reservation">예약 상담 ${AR}</a>
    <button class="tg" id="tg" aria-label="메뉴 열기" aria-expanded="false" aria-controls="mn"><i></i><i></i></button></div>
  </div>
</header>
<div class="mn" id="mn" hidden><nav aria-label="전체 메뉴">${mob.map(([h, n, sub]) => `<a href="${h}"${sub ? ' class="sub"' : ''}>${n}</a>`).join('')}</nav></div>`)
}

// --------- 바닥글 ---------
function Footer(path = '') {
  const out = (h: string | undefined, n: string) => (h ? `<a href="${h}" target="_blank" rel="noopener">${n}</a>` : '')
  return raw(`<footer class="ft"><div class="w"><div class="ft-g"><div><img src="/static/img/logo-night.png" alt="${clinic.nameKo}" width="1024" height="352" loading="lazy"><span>${clinic.mission}</span></div>
<div><p>바로가기</p><a href="/mission">병원미션</a><a href="/biomimetic">생체모방치의학</a><a href="/doctors">의료진</a><a href="/treatments">진료안내</a><a href="/cases/gallery">비포/애프터</a></div>
<div><p>안내</p><a href="/directions">오시는 길</a>${path === HUB_PATH ? '' : hubA()}<a href="/pricing">비용 안내</a><a href="/faq">자주 묻는 질문</a><a href="/notice">공지사항</a><a href="/reservation">예약 상담</a><a href="/signup">회원가입</a><a href="/login">로그인</a></div>
<div><p>연락처</p><a href="tel:${clinic.phoneRaw}">${clinic.phone}</a>${out(clinic.sns.instagram, '인스타그램')}${out(clinic.sns.youtube, '유튜브')}${out(clinic.sns.blog, '블로그')}${out(clinic.sns.naverBooking, '네이버 예약')}${out(clinic.sns.naverPlace, '네이버플레이스')}${out(clinic.sns.kakaoChannel, '카카오톡 채널')}<span>${clinic.address}</span><span>${clinic.subway}</span></div></div>
<p class="ft-l">${clinic.business.company} · 대표자 ${clinic.business.owner} · 사업자등록번호 ${clinic.business.bizNo} (부가가치세 면세사업자) · ${clinic.address} · 개업 ${clinic.business.openDate} · TEL ${clinic.phone}<br>
본 사이트의 진료 정보는 일반적인 의학 정보이며, 개인의 상태에 따라 진단·치료 방법과 결과가 다를 수 있습니다. 정확한 내용은 내원하여 전문의와 상담하시기 바랍니다. 의료광고는 관련 법령을 준수합니다.</p>
<p class="ft-b"><span>&copy; ${new Date().getFullYear()} ${clinic.nameKo}. All rights reserved.</span><a href="/privacy">개인정보처리방침</a><a href="/terms">이용약관</a><a href="/sitemap.xml">사이트맵</a></p></div></footer>`)
}

// --------- 빠른 연결(PC 오른쪽 아래) · 휴대폰 아래 막대 ---------
const IC = {
  naver: '<path d="M5 6h14v13H5zM5 10h14M9 3v4M15 3v4M9 14.5l2 2 4-4"/>',
  kakao: '<path d="M12 4.5c-4.7 0-8.3 2.8-8.3 6.4 0 2.3 1.5 4.3 3.8 5.4l-.8 3.2 3.6-2.3c.6.1 1.1.1 1.7.1 4.7 0 8.3-2.8 8.3-6.4s-3.6-6.4-8.3-6.4z"/>',
  youtube: '<path d="M3.5 7.5c0-1.1.9-2 2-2h13c1.1 0 2 .9 2 2v9c0 1.1-.9 2-2 2h-13c-1.1 0-2-.9-2-2zM10 9.2v5.6l4.8-2.8z"/>',
  place: '<path d="M12 21s6.5-6 6.5-11A6.5 6.5 0 0 0 5.5 10c0 5 6.5 11 6.5 11zM12 12.3a2.3 2.3 0 1 0 0-4.6 2.3 2.3 0 0 0 0 4.6z"/>',
  tel: '<path d="M7 3.5 4.5 6c0 7.5 6 13.5 13.5 13.5l2.5-2.5-4-3-2 1.5c-2-.9-4-2.9-5-5L11 8.5z"/>',
}
function Quick() {
  const q = (h: string | undefined, k: keyof typeof IC, n: string) => (h ? `<a href="${h}"${h.startsWith('http') ? ' target="_blank" rel="noopener"' : ''} aria-label="${n}" data-l="${n}"><svg viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg></a>` : '')
  return raw(`<nav class="qk" aria-label="빠른 연결">${q(clinic.sns.naverBooking, 'naver', '네이버 예약')}${q(clinic.sns.kakaoChannel, 'kakao', '카카오톡 상담')}${q(clinic.sns.youtube, 'youtube', '유튜브')}${q(clinic.sns.naverPlace, 'place', '네이버 플레이스')}${q(`tel:${clinic.phoneRaw}`, 'tel', `전화 ${clinic.phone}`)}</nav>
<nav class="bar" aria-label="빠른 상담"><a href="tel:${clinic.phoneRaw}">전화</a><a href="${clinic.sns.kakaoChannel}" target="_blank" rel="noopener">카카오</a><a class="k" href="/reservation">예약 신청</a></nav>`)
}

// --------- FULL PAGE SHELL ---------
export function Layout(meta: SeoMeta, body: ReturnType<typeof html>) {
  const canonical = clinic.domain + meta.path
  const ogImage = meta.ogImage || clinic.domain + '/static/img/og-default.jpg'
  const pageJsonLd = meta.jsonLd ? (Array.isArray(meta.jsonLd) ? meta.jsonLd : [meta.jsonLd]) : []
  // 지역 SEO: 전역 병원 엔티티(#clinic — Dentist/MedicalClinic/LocalBusiness)를 모든 페이지에 노출.
  // 홈·지역 허브처럼 페이지가 같은 @id 를 직접 정의하면 중복 주입하지 않는다.
  const clinicId = clinic.domain + '/#clinic'
  const hasClinic = pageJsonLd.some((j) => j && typeof j === 'object' && (j as Record<string, unknown>)['@id'] === clinicId)
  const jsonLdArr = hasClinic ? pageJsonLd : [organizationSchema(), ...pageJsonLd]

  const home = !meta.bodyClass

  return html`<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>${meta.title}</title>
  <meta name="description" content="${meta.description}">
  <meta name="keywords" content="${meta.keywords || DEFAULT_KEYWORDS}">
  ${meta.path ? raw(`<link rel="canonical" href="${canonical}">`) : ''}
  <link rel="alternate" type="application/rss+xml" title="${clinic.nameKo} 칼럼·공지 RSS" href="${clinic.domain}/rss.xml">
  <meta name="robots" content="${meta.robots || 'index, follow, max-image-preview:large'}">
  <meta name="theme-color" content="#0A0F18">

  <!-- 검색엔진 소유권 인증 (Search Engine Verification) -->
  <!-- 구글 서치콘솔 · 빙 웹마스터: Cloudflare DNS(TXT) 방식으로 인증 완료 — 메타태그 불필요 -->
  <!-- 네이버 서치어드바이저: 메타태그 방식 인증 -->
  <meta name="naver-site-verification" content="5f2e390bb9247da01f5983bfa2664e4003b21289">

  <!-- Open Graph -->
  <meta property="og:type" content="${meta.ogType || 'website'}">
  ${raw(meta.ogType === 'article' && meta.article ? [
    meta.article.published ? `<meta property="article:published_time" content="${meta.article.published}">` : '',
    meta.article.modified ? `<meta property="article:modified_time" content="${meta.article.modified}">` : '',
    meta.article.section ? `<meta property="article:section" content="${meta.article.section.replace(/"/g, '&quot;')}">` : '',
  ].filter(Boolean).join('\n  ') : '')}
  <meta property="og:site_name" content="${clinic.nameKo}">
  <meta property="og:title" content="${meta.title}">
  <meta property="og:description" content="${meta.description}">
  ${meta.path ? raw(`<meta property="og:url" content="${canonical}">`) : ''}
  <meta property="og:image" content="${ogImage}">
  ${raw(meta.ogImageSize === null ? '' : `<meta property="og:image:width" content="${(meta.ogImageSize || [1200, 630])[0]}">
  <meta property="og:image:height" content="${(meta.ogImageSize || [1200, 630])[1]}">`)}
  <meta property="og:image:alt" content="${meta.ogImageAlt || `${clinic.nameKo} — ${clinic.tagline}`}">
  <meta property="og:locale" content="ko_KR">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${meta.title}">
  <meta name="twitter:description" content="${meta.description}">
  <meta name="twitter:image" content="${ogImage}">

  <!-- 지역(Local) 시그널 — 네이버/구글 로컬 SEO 보조 -->
  <meta name="geo.region" content="KR-26">
  <meta name="geo.placename" content="${clinic.addressLocality}">
  <meta name="geo.position" content="${clinic.geo.lat};${clinic.geo.lng}">
  <meta name="ICBM" content="${clinic.geo.lat}, ${clinic.geo.lng}">
  <meta name="author" content="${clinic.nameKo}">
  <meta name="format-detection" content="telephone=yes">

  <!-- 서체 주소는 on.css 의 @font-face 와 글자까지 같아야 두 번 안 받는다. 서체를 바꾸면 파일 이름을 바꿀 것 -->
  <!-- 스타일은 측정 스크립트보다 먼저. 파일 이름 뒤 ?v= 는 내용 해시(vite.config.ts) -->
  <link rel="preload" as="font" type="font/woff2" href="/static/on/font/yo-9.woff2" crossorigin>
  ${home ? raw(`<link rel="preload" as="font" type="font/woff2" href="/static/on/font/yo-1.woff2" crossorigin>`) : ''}
  <link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css">
  <link rel="stylesheet" href="/static/on/on.css?v=${__ON_CSS_V__}">
  ${home ? '' : raw(`<link rel="stylesheet" href="/static/on/sub.css?v=${__SUB_CSS_V__}">`)}
  ${raw(`<script>(function(d){d.classList.add('js');if(!matchMedia('(prefers-reduced-motion: reduce)').matches)d.classList.add('${home ? 'fx' : 'sfx'}')})(document.documentElement)</script>`)}

  <link rel="icon" href="/favicon.ico?v=fav20261014" sizes="any">
  <link rel="icon" type="image/png" sizes="48x48" href="/favicon-48.png?v=fav20261014">
  <link rel="icon" type="image/png" sizes="96x96" href="/favicon-96.png?v=fav20261014">
  <link rel="icon" type="image/png" sizes="192x192" href="/favicon-192.png?v=fav20261014">
  <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png?v=fav20261014">
  <link rel="manifest" href="/site.webmanifest">
  <meta name="apple-mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-status-bar-style" content="default">
  <meta name="apple-mobile-web-app-title" content="${clinic.nameKo}">

  ${raw(jsonLdArr.map((j) => `<script type="application/ld+json">${JSON.stringify(j).replace(/</g, '\\u003c')}</script>`).join('\n'))}
<script async src="https://www.googletagmanager.com/gtag/js?id=G-0RW6336MTG"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','G-0RW6336MTG',{anonymize_ip:true});</script>
<script>(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,"clarity","script","yc84syrzew");</script>
<script defer src="https://pf-dashboard-2nt.pages.dev/beacon.js"></script>
</head>
<body${raw(home ? meta.bodyAttrs || '' : ` class="sub p-${meta.bodyClass}"`)}>
<a class="skip" href="#main">본문 바로가기</a>
${home ? raw('<div class="bgx" aria-hidden="true"></div>') : ''}
${Header()}
${body}
${Footer(meta.path)}
${Quick()}
${raw(home ? `<script src="/static/on/on.js?v=${__ON_JS_V__}" defer></script>` : `<script src="/static/on/sub.js?v=${__SUB_JS_V__}" defer></script>`)}
</body>
</html>`
}

// --------- 하위 쪽 틀: 첫 장면 + 본문 판 + 끝 띠 ---------
type Part = ReturnType<typeof html> | ReturnType<typeof raw>
export function Sub(top: Part, inner: Part, end: Part | string = '') {
  return html`<main id="main">${top}<div class="sheet">${inner}</div>${end}</main>`
}
