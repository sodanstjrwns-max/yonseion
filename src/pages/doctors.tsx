import { html, raw } from 'hono/html'
import { Layout, Sub } from '../components/layout'
import { AR, band, hero, portrait } from '../components/skin'
import { clinic } from '../data/clinic'
import { doctors, getDoctor } from '../data/doctors'
import { treatments } from '../data/treatments'
import { breadcrumbSchema, personSchema, speakableSchema } from '../lib/schema'

export function DoctorsIndex() {
  const crumb = [{ name: '홈', url: '/' }, { name: '의료진', url: '/doctors' }]
  const top = hero({
    ring: 'port', crumb, eb: 'Medical Staff', h1: '의료진', obj: `<div class="ob pt">${portrait(2, '', '(max-width:899px) 80vw, 60vh')}</div>`,
    lead: '<p class="ld">지켜야 할 치료의 원칙을 지키는 의료진이 진료합니다.</p>',
  })
  const body = html`
  <section class="section">
    <div class="container">
      <div class="grid gg g1">
        ${raw(doctors.map((d) => `
          <a href="/doctors/${d.slug}" class="card">
            <span class="dci-p">${portrait(1, `${d.name} ${d.role}`, '(max-width:899px) 90vw, 40vw', ' loading="lazy" decoding="async"')}</span>
            <div>
              <h2>${d.name} <span>${d.role}</span></h2>
              <p>${d.title}</p>
              <span class="arrow">프로필 보기 ${AR}</span>
            </div>
          </a>`).join(''))}
      </div>
    </div>
  </section>
  `
  return Layout({
    title: `의료진 소개 | ${clinic.nameKo}`,
    description: `${clinic.nameKo} 의료진 소개. 치과보철과·통합치의학과 전문의 김경희 대표원장. 자연치 보존을 중시하는 생체모방치의학 진료. 의료진: ${doctors.map((d) => `${d.name} ${d.role}`).join('·')}. ${clinic.subway}.`,
    path: '/doctors',
    bodyClass: 'dci',
    // 목록에도 의료진 Physician 엔티티(상세와 같은 @id) — 화면 카드의 이름·직함·사진과 1:1
    jsonLd: [breadcrumbSchema(crumb), ...doctors.map((d) => personSchema(d))],
  }, Sub(top, body, band()))
}

export function DoctorDetail(slug: string) {
  const d = getDoctor(slug)
  if (!d) return null
  const crumb = [{ name: '홈', url: '/' }, { name: '의료진', url: '/doctors' }, { name: d.name, url: '/doctors/' + d.slug }]
  // 이 원장이 담당하는 진료 (인링크)
  const myTreatments = treatments.filter((t) => t.doctorSlugs.includes(d.slug))

  const top = hero({
    kind: 'big', ring: 'port', crumb, eb: d.role, h1: d.name,
    obj: `<div class="ob pt">${portrait(1, `${d.name} ${d.role} ${d.title}`, '(max-width:899px) 80vw, 80vh')}</div>`,
    lead: `<p class="cr2">${d.title}</p><p class="ld">${d.intro}</p>`,
    extra: `<p class="acts"><a class="bt" href="/reservation">예약 상담 ${AR}</a></p>`,
  })
  const dk = (h: string, inner: string) => `<div class="dk"><h2>${h}</h2><div>${inner}</div></div>`
  const list = (a: readonly string[]) => `<ul>${a.map((x) => `<li>${x}</li>`).join('')}</ul>`
  const body = html`
  <section class="section">
    <div class="container dks">
      ${raw(dk('전문의 자격 · 경력', list([...d.licenses, ...d.career])) + dk('학회 활동', list(d.memberships)) + dk('진료 철학', d.philosophy.map((p) => `<p>${p}</p>`).join('')) + (d.personalNote ? dk('환자의 마음을 아는 이유', `<blockquote>${d.personalNote}</blockquote>`) : ''))}
    </div>
  </section>

  ${d.greeting ? html`
  <section class="section greeting-sec" id="greeting">
    <div class="container container-narrow">
      <div class="greeting-card">
        <span class="greeting-eyebrow">대표원장 인사말</span>
        <h2 class="greeting-headline">
          ${raw(d.greeting.headline.map((line) =>
            d.greeting!.headlineAccent && line.includes(d.greeting!.headlineAccent)
              ? line.replace(d.greeting!.headlineAccent, `<span class="gx-accent">${d.greeting!.headlineAccent}</span>`)
              : line
          ).join('<br>'))}
        </h2>
        <div class="greeting-body">
          ${raw(d.greeting.paragraphs.map((p) => `<p>${p}</p>`).join(''))}
        </div>
        <p class="greeting-sign">${d.greeting.sign}</p>
      </div>
    </div>
  </section>` : ''}

  ${myTreatments.length ? html`
  <section class="section bg-paper2">
    <div class="container">
      <div class="sec-head"><p class="eyebrow">Treatments</p><h2 class="sec-title">${d.name} 원장이 진료하는 분야</h2></div>
      <div class="grid grid-3">
        ${raw(myTreatments.map((t) => `
          <a href="/treatments/${t.slug}" class="card">
            <h3>${t.name}</h3>
            <p>${t.short}</p>
            <span class="arrow">보기 ${AR}</span>
          </a>`).join(''))}
      </div>
      <p><a href="/cases/gallery?doctor=${d.slug}" class="btn btn-outline">${d.name} 원장 비포/애프터 ${AR}</a></p>
    </div>
  </section>` : ''}
  
  `
  return Layout({
    title: `${d.name} ${d.role} | ${d.title} · ${clinic.nameKo}`,
    description: `${clinic.nameKo} ${d.role} ${d.name}. ${d.licenses.join(', ')}. ${d.career[0]}. 자연치 보존을 중시하는 생체모방 진료.`,
    path: '/doctors/' + d.slug,
    bodyClass: 'dcd',
    jsonLd: [breadcrumbSchema(crumb), personSchema(d), speakableSchema(['.ld'])],
  }, Sub(top, body, band()))
}

export const doctorSlugs = doctors.map((d) => d.slug)
