import { html, raw } from 'hono/html'
import { Layout, Sub } from '../components/layout'
import { AR, band, hero, lobbyBg } from '../components/skin'
import { clinic } from '../data/clinic'
import { breadcrumbSchema, speakableSchema } from '../lib/schema'

export function MissionPage() {
  const crumb = [{ name: '홈', url: '/' }, { name: '병원미션', url: '/mission' }]
  const top = hero({
    kind: 'photo', ring: 'ceil', obj: lobbyBg, crumb, eb: 'Our Mission', h1: '자연치아를 닮은\n생체모방치의학으로,\n미소에 젊음을 더한다',
    lead: '<p class="ld">연세온치과의원이 존재하는 이유입니다.</p>',
  })
  const pic = (n: number, alt: string) => raw(`<img src="/static/on/img/tx${n}-1000.webp" srcset="/static/on/img/tx${n}-1000.webp 1000w,/static/on/img/tx${n}-2000.webp 2000w" sizes="(max-width:899px) 90vw, 32vw" alt="${alt}" loading="lazy" decoding="async">`)
  const body = html`
  <!-- 슬로건 -->
  <section class="section">
    <div class="container container-narrow">
      <p class="eyebrow">Slogan</p>
      <h2>
        "미소의 젊음을 켜는 치과."
      </h2>
      <p class="lead">
        나이가 들며 자연스럽게 변하는 치아와 미소. 우리는 자연치아의 기능과 형태를 최대한
        보존하고 복원하여, 환자분의 삶의 질을 높이고 미소에 젊음을 더하는 것을 목표로 합니다.
      </p>
    </div>
  </section>

  <!-- '온' 브랜드 스토리 (원장님 답변 Q2 — 세 가지 의미의 언어유희) -->
  <section class="section">
    <div class="container">
      <div class="sec-head center">
        <p class="eyebrow">Why “On”</p>
        <h2 class="sec-title">${clinic.brandStory.headline}</h2>
        <p class="sec-desc">연세온치과의 “온”에는 세 가지 마음이 담겨 있습니다.</p>
      </div>
      <div class="grid grid-3">
        ${raw(clinic.brandStory.meanings.map((m, idx) => `
          <div class="card">
            <h3>
              <span class="fraunces">온</span>
              <span>${m.key}</span>
            </h3>
            <p>${m.desc}</p>
          </div>`).join(''))}
      </div>
    </div>
  </section>

  <!-- 핵심 가치 (Q19·Q28) — 약점은 강점으로 리프레이밍 -->
  <section class="section bg-paper2">
    <div class="container">
      <div class="sec-head center">
        <p class="eyebrow">Core Values</p>
        <h2 class="sec-title">우리가 지키는 <span class="gold">치료의 원칙</span></h2>
        <p class="sec-desc">친절한 말보다, 정직한 치료의 본질로 신뢰를 드립니다.</p>
      </div>
      <div class="grid grid-3">
        ${raw([
          { i: 'fa-shield-halved', t: '원칙을 지키는 치료', d: '러버댐 방습, IDS 등 지켜야 할 접착의 원칙을 지킵니다. 번거롭더라도 유지력 있는 결과를 위해 타협하지 않습니다.' },
          { i: 'fa-tooth', t: '치아 최대 보존', d: '환자의 치아를 최대한 보존하여 활용합니다. 크게 깎기보다, 손상된 부분만 정밀하게 복원하는 것을 우선합니다.' },
          { i: 'fa-comments', t: '명확한 설명', d: '이해하실 수 있도록 명확하게 설명드립니다. 무엇을, 왜, 어떻게 하는지 투명하게 안내합니다.' },
          { i: 'fa-route', t: '포괄적 치료계획', d: '전체 치료계획을 먼저 수립하고, 처음 설명드린 계획대로 일관되게 진행하는 것을 원칙으로 합니다.' },
          { i: 'fa-magnifying-glass', t: '꼼꼼함과 미감', d: '보철과 전문의 특유의 꼼꼼함과 미감으로, 디테일까지 신경 쓴 심미 결과를 추구합니다.' },
          { i: 'fa-microscope', t: '정직한 진단', d: '필요한 치료는 권하고, 필요하지 않은 치료는 권하지 않습니다. 진단의 정직함이 신뢰의 시작입니다.' },
        ].map((v, idx) => `
          <div class="card">            <h3>${v.t}</h3>
            <p>${v.d}</p>
          </div>`).join(''))}
      </div>
    </div>
  </section>

  <!-- 진료 현장 — 원장이 직접 상담하고 진료하는 모습 -->
  <section class="section">
    <div class="container">
      <div class="sec-head center">
        <p class="eyebrow">In the Clinic</p>
        <h2 class="sec-title">설명하고, 보여드리고, <span class="gold">함께 결정합니다</span></h2>
        <p class="sec-desc">대표원장이 직접 진단·상담하고, 디지털 장비로 확인하며 치료합니다.</p>
      </div>
      <div class="grid grid-3">
        <figure>
          ${pic(1, `${clinic.business.owner} 대표원장이 치아 모형으로 치료를 설명하는 상담 장면`)}
        </figure>
        <figure>
          ${pic(4, `구강스캐너로 디지털 인상을 채득하며 진행하는 정밀 진료`)}
        </figure>
        <figure>
          ${pic(3, `확대경(루페)을 착용하고 정밀하게 진행하는 보철 진료`)}
        </figure>
      </div>
    </div>
  </section>

  <!-- 진료 현장 — 원장이 직접 상담하고 진료합니다 -->
  <section class="section">
    <div class="container">
      <div class="sec-head center">
        <p class="eyebrow">In the Chair</p>
        <h2 class="sec-title">설명부터 진료까지, <span class="gold">대표원장이 직접</span></h2>
        <p class="sec-desc">무엇을 왜 하는지 충분히 설명드린 뒤, 정밀 진단과 디지털 장비로 치료합니다.</p>
      </div>
      <div class="grid gg g2" id="practice-gallery">
        <figure>
          ${pic(2, `${clinic.business.owner} 대표원장이 환자에게 치료 계획을 설명하는 상담 장면`)}
          <figcaption>충분한 상담 · 명확한 설명</figcaption>
        </figure>
        <div>
          <figure>
            ${pic(4, `구강 스캐너와 3D 디지털 임프레션을 활용한 디지털 진료`)}
            <figcaption>디지털 정밀 진단</figcaption>
          </figure>
          <figure>
            ${pic(3, `확대경(루페)을 착용하고 정밀하게 진행하는 진료 장면`)}
            <figcaption>루페 정밀 진료</figcaption>
          </figure>
        </div>
      </div>
    </div>
  </section>

  <!-- 원장 메시지 -->
  <section class="section bg-navy">
    <div class="container container-narrow">
      <p class="eyebrow">Director's Message</p>
      <blockquote>
        "제가 생각하는 좋은 치과는,<br>
        <span class="text-gold">환자분들께서 지금보다 더 나은 삶을 영위할 수 있도록 돕는 곳입니다.</span><br>
        한 단계 업그레이드된 삶의 시작을 연세온치과에서 함께하시길 바랍니다."
      </blockquote>
      <p>
        — 연세온치과의원 대표원장 ${clinic.business.owner}
      </p>
      <div>
        <a href="/doctors/kim-kyunghee" class="btn btn-gold">대표원장 프로필 보기 ${AR}</a>
      </div>
    </div>
  </section>

  <!-- 다음 단계 인링크 -->
  <section class="section">
    <div class="container">
      <div class="grid grid-2">
        <a href="/biomimetic" class="card">
          <div><p class="eyebrow">Philosophy</p><h3>생체모방치의학이란?</h3>
          <p>자연치아를 모방하는 우리의 핵심 진료 철학을 더 자세히 알아보세요.</p></div>
          <span class="arrow">알아보기 ${AR}</span>
        </a>
        <a href="/treatments" class="card">
          <div><p class="eyebrow">Treatments</p><h3>진료 안내</h3>
          <p>중장년 심미보철·전체임플란트·접착수복 등 진료 분야를 확인하세요.</p></div>
          <span class="arrow">진료 보기 ${AR}</span>
        </a>
      </div>
    </div>
  </section>
  
  `
  return Layout({
    title: `병원미션 | ${clinic.nameKo} · 미소의 젊음을 켜는 치과`,
    description: `${clinic.nameKo}의 미션과 핵심 가치 — 자연치아를 닮은 생체모방치의학으로 치아를 최대한 보존하며 환자의 미소에 젊음을 더합니다. 원칙을 지키는 정직한 치료.`,
    path: '/mission',
    bodyClass: 'msn',
    jsonLd: [breadcrumbSchema(crumb), speakableSchema(['h1', 'blockquote'])],
  }, Sub(top, body, band()))
}
