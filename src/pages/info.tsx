import { html, raw } from 'hono/html'
import { Layout, Sub } from '../components/layout'
import { AR, band, bandBook, glyph, hero, qa } from '../components/skin'
import { clinic } from '../data/clinic'
import { faqGroups, allFaqs } from '../data/faqs'
import { getPricing } from '../lib/pricing-store'
import { breadcrumbSchema, faqSchema } from '../lib/schema'

// ============================================================================
// 정보·신뢰 페이지: FAQ 전체 / 비용 안내 / 오시는 길 / 개인정보 / 이용약관
// ============================================================================

// ---------- FAQ 전체 ----------
export function FaqPage() {
  const crumb = [{ name: '홈', url: '/' }, { name: '자주 묻는 질문', url: '/faq' }]
  const groups = Object.entries(faqGroups)
  const top = hero({ ring: 'arc', obj: glyph('?'), crumb, eb: 'FAQ', h1: '자주 묻는 질문', lead: '<p class="ld">환자분들이 가장 많이 궁금해하시는 내용을 모았습니다.</p>' })
  const fullBody = html`
  <section class="section--tight">
    <div class="container">
      <nav class="faq-tabs" aria-label="FAQ 분류">
        ${raw(groups.map(([key, g]) => `<a href="#faq-${key}" class="faq-tab">${g.label}</a>`).join(''))}
      </nav>
      ${raw(groups.map(([key, g]) => `
        <section class="faq-group" id="faq-${key}">
          <h2>${g.label}</h2>
          <div class="faq-list">
            ${g.faqs.map(qa).join('')}
          </div>
        </section>`).join(''))}

      <div class="cta-inline">
        <p>찾으시는 답변이 없으신가요? 편하게 문의해 주세요.</p>
        <div class="fx1">
          <a href="/reservation" class="btn btn-primary">예약 상담 ${AR}</a>
          <a href="tel:${clinic.phoneRaw}" class="btn btn-ghost">${clinic.phone} ${AR}</a>
        </div>
      </div>
    </div>
  </section>
  `
  return Layout({
    title: `자주 묻는 질문 | ${clinic.nameKo}`,
    description: `${clinic.nameKo} FAQ — 심미보철, 임플란트(All-on-X), 접착수복, 턱관절 치료에 대해 자주 묻는 질문과 답변. ${groups.map(([, g]) => g.label).join(', ')} 분야 질문 ${allFaqs().length}개.`,
    path: '/faq',
    bodyClass: 'fqs',
    jsonLd: [breadcrumbSchema(crumb), faqSchema(allFaqs())],
  }, Sub(top, fullBody))
}

// ---------- 비용 안내 ----------
export async function PricingPage(r2: R2Bucket) {
  const crumb = [{ name: '홈', url: '/' }, { name: '비용 안내', url: '/pricing' }]
  const { groups: priceGroupsRaw, notes: pricingNotes } = await getPricing(r2)
  // 공개(published !== false) 항목만 노출하고, 남은 항목이 없는 분류는 숨김
  const priceGroups = priceGroupsRaw
    .map((g) => ({ ...g, items: g.items.filter((it) => it.published !== false) }))
    .filter((g) => g.items.length)
  const top = hero({ ring: 'ticks', obj: glyph('₩'), crumb, eb: 'Pricing', h1: '비급여 진료비용 안내', lead: '<p class="ld">의료법에 따라 비급여 진료비용을 고지합니다.<br>정확한 비용은 정밀 진단 후 치료계획과 함께 안내드립니다.</p>' })
  const body = html`
  <section class="section--tight">
    <div class="container">
      <nav class="price-nav" aria-label="진료 분류 바로가기">
        ${raw(priceGroups.map((g, i) => `<a href="#price-${i}">${g.label}</a>`).join(''))}
      </nav>

      ${raw(priceGroups.map((g, i) => `
        <div id="price-${i}">
          <h2>${g.label}</h2>
          ${g.desc ? `<p class="muted">${g.desc}</p>` : ''}
          <div class="table-scroll">
            <table class="price-table">
              <thead><tr><th>항목</th><th>비용</th><th>비고</th></tr></thead>
              <tbody>
                ${g.items.map((it) => `
                  <tr>
                    <td>${it.name}</td>
                    <td class="price">${it.price}</td>
                    <td class="muted">${it.note || ''}</td>
                  </tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>`).join(''))}

      <div class="notice-box">
        ${raw(pricingNotes.map((n) => `<p>· ${n}</p>`).join(''))}
      </div>

      <div class="cta-inline">
        <p>내 상태에 맞는 정확한 비용이 궁금하시다면</p>
        <a href="/reservation" class="btn btn-primary">상담 신청하기 ${AR}</a>
      </div>
    </div>
  </section>
  `
  return Layout({
    title: `온천장 치과 비용 안내 (비급여 진료비) | ${clinic.nameKo}`,
    description: `${clinic.nameKo} 비급여 진료비용 고지 — 임플란트, 보철, 심미치료 비용 안내. 정밀 진단 후 정확한 치료계획과 비용을 안내드립니다.`,
    path: '/pricing',
    bodyClass: 'prc',
    jsonLd: [breadcrumbSchema(crumb)],
  }, Sub(top, body, band()))
}

// ---------- 오시는 길 ----------
export function DirectionsPage() {
  const crumb = [{ name: '홈', url: '/' }, { name: '오시는 길', url: '/directions' }]
  const mapQuery = encodeURIComponent(clinic.address)
  const top = hero({ ring: 'clock', obj: glyph('3분'), crumb, eb: 'Directions', h1: '오시는 길', lead: `<p class="ld">${clinic.address}</p>` })
  const body = html`
  <section class="section--tight">
    <div class="container">
      <div class="map-embed">
        <iframe
          src="https://maps.google.com/maps?q=${mapQuery}&z=17&output=embed"
          width="100%" height="440"
          loading="lazy" referrerpolicy="no-referrer-when-downgrade"
          title="${clinic.nameKo} 위치 지도"></iframe>
      </div>
      <div class="fx1">
        <a class="btn btn-ghost" target="_blank" rel="noopener" href="https://map.naver.com/v5/search/${mapQuery}">네이버지도 ${AR}</a>
        <a class="btn btn-ghost" target="_blank" rel="noopener" href="https://map.kakao.com/?q=${mapQuery}">카카오맵 ${AR}</a>
        <a class="btn btn-ghost" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${mapQuery}">구글지도 ${AR}</a>
      </div>

      <div class="metrics">
        <div class="metric">
          <div class="l">지하철</div>
          <p>${clinic.subway}</p>
          <p class="muted">${clinic.directions}</p>
        </div>
        <div class="metric">
          <div class="l">주차</div>
          <p>허브메디타워 건물 주차장 이용</p>
          <p class="muted">자세한 주차 안내는 내원 전 전화 문의 부탁드립니다.</p>
        </div>
        <div class="metric">
          <div class="l">진료시간</div>
          ${raw(clinic.hours.map((h) => `<p><span class="muted">${h.day}</span><span>${h.time}</span></p>`).join(''))}
          <p class="muted">점심 13:00–14:00 (토요일 제외)</p>
        </div>
        <div class="metric">
          <div class="l">연락처</div>
          <p><a href="tel:${clinic.phoneRaw}">${clinic.phone}</a></p>
          <p class="muted">전화 상담 · 네이버 예약 가능</p>
        </div>
      </div>
    </div>
  </section>
  `
  return Layout({
    title: `오시는 길 | ${clinic.nameKo} — 온천장역 도보 3분`,
    description: `${clinic.nameKo} 오시는 길 — ${clinic.address}. ${clinic.directions}. ${clinic.hoursSummary}.`,
    path: '/directions',
    bodyClass: 'dir',
    jsonLd: [breadcrumbSchema(crumb)],
  }, Sub(top, body, bandBook('방문 전, 미리 예약하시면<br>기다림 없이 진료받으실 수 있습니다.')))
}

// ---------- 개인정보처리방침 ----------
export function PrivacyPage() {
  const crumb = [{ name: '홈', url: '/' }, { name: '개인정보처리방침', url: '/privacy' }]
  const top = hero({ ring: 'arc', crumb, eb: 'Privacy', h1: '개인정보처리방침' })
  const body = html`
  <section class="section--tight"><div class="container"><div class="prose">
    <p>${clinic.nameKo}(이하 "병원")은 개인정보 보호법 등 관련 법령을 준수하며, 이용자의 개인정보를 보호하기 위해 다음과 같은 처리방침을 두고 있습니다.</p>
    <h2>1. 수집하는 개인정보 항목 및 수집 방법</h2>
    <p>병원은 예약 상담 신청 시 다음 정보를 수집합니다: 성함, 연락처(휴대전화), 관심 진료, 희망 일정, 상담 내용. 수집 방법: 홈페이지 예약 상담 폼, 전화.</p>
    <h2>2. 개인정보의 수집 및 이용 목적</h2>
    <p>예약 상담 연락, 진료 일정 안내, 상담 이력 관리 목적으로만 이용합니다.</p>
    <h2>3. 보유 및 이용 기간</h2>
    <p>상담 완료 후 1년간 보관 후 지체 없이 파기합니다. 단, 관련 법령에 따라 보존이 필요한 경우 해당 기간 동안 보관합니다. 진료기록은 의료법에 따라 별도 보존됩니다.</p>
    <h2>4. 개인정보의 제3자 제공</h2>
    <p>병원은 이용자의 동의 없이 개인정보를 외부에 제공하지 않습니다. 단, 법령에 의한 요청이 있는 경우는 예외로 합니다.</p>
    <h2>5. 정보주체의 권리</h2>
    <p>이용자는 언제든지 개인정보 열람·정정·삭제·처리정지를 요구할 수 있습니다. 문의: ${clinic.phone} / ${clinic.email}</p>
    <h2>6. 개인정보 보호책임자</h2>
    <p>성명: ${clinic.business.owner} (대표원장) · 연락처: ${clinic.phone}</p>
    <p class="muted">시행일: 2026년 1월 1일</p>
  </div></div></section>
  `
  return Layout({
    title: `개인정보처리방침 | ${clinic.nameKo}`,
    description: `${clinic.nameKo} 개인정보처리방침 — 수집하는 개인정보 항목, 이용 목적, 보유 기간, 파기 절차 및 정보주체의 권리·의무와 행사 방법을 안내드립니다.`,
    path: '/privacy',
    bodyClass: 'law',
    jsonLd: [breadcrumbSchema(crumb)],
  }, Sub(top, body))
}

// ---------- 이용약관 ----------
export function TermsPage() {
  const crumb = [{ name: '홈', url: '/' }, { name: '이용약관', url: '/terms' }]
  const top = hero({ ring: 'arc', crumb, eb: 'Terms', h1: '이용약관' })
  const body = html`
  <section class="section--tight"><div class="container"><div class="prose">
    <h2>제1조 (목적)</h2>
    <p>본 약관은 ${clinic.nameKo} 홈페이지(이하 "사이트")가 제공하는 서비스의 이용 조건 및 절차에 관한 사항을 규정함을 목적으로 합니다.</p>
    <h2>제2조 (의료정보의 한계)</h2>
    <p>사이트에 게시된 진료 정보는 일반적인 의학 정보이며, 개인의 상태에 따라 진단·치료 방법과 결과가 다를 수 있습니다. 정확한 진단과 치료는 반드시 내원하여 전문의와 상담하시기 바랍니다.</p>
    <h2>제3조 (예약 상담)</h2>
    <p>온라인 예약 상담 신청은 접수 후 병원의 연락으로 확정되며, 신청만으로 예약이 확정되지 않습니다.</p>
    <h2>제4조 (저작권)</h2>
    <p>사이트의 콘텐츠(글·이미지·디자인)에 대한 저작권은 병원에 있으며, 무단 복제·배포를 금합니다.</p>
    <h2>제5조 (면책)</h2>
    <p>사이트는 천재지변, 시스템 장애 등 불가항력으로 인한 서비스 중단에 대해 책임지지 않습니다.</p>
    <p class="muted">시행일: 2026년 1월 1일</p>
  </div></div></section>
  `
  return Layout({
    title: `이용약관 | ${clinic.nameKo}`,
    description: `${clinic.nameKo} 이용약관 — 본 웹사이트의 이용 조건, 서비스 제공 범위, 이용자의 권리 및 책임, 면책 조항 등을 안내하는 약관 페이지입니다.`,
    path: '/terms',
    bodyClass: 'law',
    jsonLd: [breadcrumbSchema(crumb)],
  }, Sub(top, body))
}
