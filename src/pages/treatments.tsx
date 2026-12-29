import { html, raw } from 'hono/html'
import { Layout, Sub, picture } from '../components/layout'
import { AR, BOOK_CALL, band, hero, obj3d, portrait, tx3d } from '../components/skin'
import { FaqAccordion } from '../components/faq'
import { clinic } from '../data/clinic'
import { hubA } from '../lib/hub-link'
import { treatments, getTreatment, coreTreatments, treatmentGroups, treatmentsByGroup, type Treatment } from '../data/treatments'
import { getDoctor } from '../data/doctors'
import { faqGroups } from '../data/faqs'
import { getEntry } from '../data/encyclopedia'
import { breadcrumbSchema, procedureSchema, speakableSchema, howToSchema, medicalWebPageSchema, itemListSchema, compareQaSchema } from '../lib/schema'
import { autoLink } from '../lib/inlink'
import { isMemberPhoto, memberPhotoLock } from '../lib/member-photos'
import { treatmentReviewed } from '../lib/content-dates'

// ---------- 진료 전체 목록 ----------
export function TreatmentsIndex() {
  const crumb = [{ name: '홈', url: '/' }, { name: '진료안내', url: '/treatments' }]
  const top = hero({
    kind: 'big', obj: obj3d('esthetic-prosthetics'), crumb, eb: 'Treatments', h1: '진료 안내',
    lead: `<p class="ld" id="tx-index-answer">${clinic.nameKo}는 생체모방치의학 원칙을 바탕으로, 치아를 최대한 보존하는 진료를 제공합니다.<br>중장년 심미보철·전체임플란트(All-on-X)·접착수복 등 정밀 진료부터 보존·치주, 턱관절 치료까지<br>${treatments.length}개 진료 과목을 ${clinic.subway} 위치에서 운영합니다.</p>`,
  })
  const thumb = (slug: string) => `<span class="tb"><img src="/static/on/tx/${tx3d(slug)}-on-1000.webp" alt="" width="1000" height="1000" loading="lazy" decoding="async"></span>`
  const body = html`
  <section class="section">
    <div class="container">
      <div class="sec-head"><p class="eyebrow">Signature</p><h2 class="sec-title">집중 진료</h2></div>
      <div class="grid grid-3">
        ${raw(coreTreatments.map((t, i) => `
          <a href="/treatments/${t.slug}" class="core-card">
            ${thumb(t.slug)}
            <span class="tag">0${i + 1} · ${t.group}</span>
            <h3>${t.name}</h3><p>${t.short}</p>
            <span class="arrow">자세히 보기 ${AR}</span>
          </a>`).join(''))}
      </div>
    </div>
  </section>

  <section class="section bg-paper2">
    <div class="container">
      <div class="sec-head"><p class="eyebrow">All Treatments</p><h2 class="sec-title">전체 진료 과목</h2></div>
      ${raw(treatmentGroups.map((g) => `
        <div>
          <h3>${g}</h3>
          <div class="grid grid-3">
            ${treatmentsByGroup(g).map((t) => `
              <a href="/treatments/${t.slug}" class="card">
                ${thumb(t.slug)}<h3>${t.name}${t.category === 'core' ? ' <span class="pill">핵심</span>' : ''}</h3>
                <p>${t.short}</p>
                <span class="arrow">보기 ${AR}</span>
              </a>`).join('')}
          </div>
        </div>`).join(''))}
    </div>
  </section>
  `
  return Layout({
    title: `진료안내 | ${clinic.nameKo} · 부산 동래 생체모방치과`,
    description: `${clinic.nameKo} 진료 안내 — 중장년 심미보철, 전체임플란트(All-on-X), 생체모방 접착수복, 턱관절·교합치료 등. 치아를 최대한 보존하는 정밀 진료.`,
    path: '/treatments',
    bodyClass: 'txi',
    jsonLd: [
      breadcrumbSchema(crumb),
      itemListSchema({
        name: `${clinic.nameKo} 진료 과목`,
        items: treatments.map((t) => ({ name: t.name, url: '/treatments/' + t.slug, description: t.short })),
      }),
      speakableSchema(['#tx-index-answer']),
    ],
  }, Sub(top, body, band()))
}

// ---------- 진료 상세 ----------
export function TreatmentDetail(slug: string, relCols: { slug: string; title: string; excerpt?: string; createdAt?: string }[] = [], relCases: { slug: string; title: string; duration?: string }[] = [], isMember = false) {
  const t = getTreatment(slug)
  if (!t) return null
  const crumb = [{ name: '홈', url: '/' }, { name: '진료안내', url: '/treatments' }, { name: t.name, url: '/treatments/' + t.slug }]
  const docs = t.doctorSlugs.map(getDoctor).filter(Boolean)
  const related = t.relatedTreatments.map(getTreatment).filter(Boolean) as Treatment[]
  const faqGroup = faqGroups[t.faqRef]
  // 진료별 전용 FAQ + 그룹 FAQ 병합 (중복 질문 제거) → 더 풍부한 FAQPage
  const mergedFaqs = [
    ...(t.faqs || []),
    ...(faqGroup?.faqs || []).filter((g) => !(t.faqs || []).some((f) => f.q === g.q)),
  ]
  // 백과사전 크로스링크 (존재하는 엔트리만)
  const reviewed = treatmentReviewed(t.slug)
  // 치료 전후 사진은 회원 전용 (lib/member-photos.ts)
  const caseLocked = !isMember && !!t.caseImages?.some((x) => isMemberPhoto(x.src))
  const letter = t.doctorLetter ? docs.find((d) => d!.greeting) : undefined
  const encRefs = (t.encyclopediaRefs || [])
    .map((s) => { const e = getEntry(s); return e ? { slug: s, term: e.term } : null })
    .filter(Boolean) as { slug: string; term: string }[]

  const top = hero({
    kind: 'big', obj: obj3d(t.slug), crumb, eb: `${t.group}${t.category === 'core' ? ' · 집중 진료' : ''}`, h1: t.name,
    lead: `<p class="ld">${t.short}</p>`,
    extra: mergedFaqs.length ? `<p class="acts"><a class="bt" href="/reservation">예약 상담 ${AR}</a><a class="tl" href="#tx-faq">자주 묻는 질문 ${AR}</a></p>` : '',
  })
  const body = html`
  <section class="section">
    <div class="container tx-grid">
      <aside class="tocs">
        ${raw(`
          <nav class="tx-toc" aria-label="목차">
            <span class="tx-toc-label">이 페이지에서 확인하실 내용</span>
            <ul>
              ${t.symptoms?.length ? '<li><a href="#tx-symptoms">이런 분께 권합니다</a></li>' : ''}
              ${t.sections.slice(0, 4).map((s, i) => `<li><a href="#tx-sec-${i}">${s.q.replace(/<[^>]+>/g, '')}</a></li>`).join('')}
              ${t.highlights ? '<li><a href="#tx-highlights">진료 원칙</a></li>' : ''}
              ${t.compare ? '<li><a href="#tx-compare">비교 한눈에 보기</a></li>' : ''}
              ${t.process?.length ? '<li><a href="#tx-process">진료 과정</a></li>' : ''}
              ${t.research ? '<li><a href="#tx-research">학회 발표 증례</a></li>' : ''}
              ${t.aftercare?.length ? '<li><a href="#tx-aftercare">회복·관리</a></li>' : ''}
              ${t.videos?.length ? '<li><a href="#tx-videos">영상으로 보기</a></li>' : ''}
              ${t.caseCta ? '<li><a href="#tx-case-cta">실제 치료 사례</a></li>' : ''}
              ${letter ? '<li><a href="#tx-letter">대표원장 인사말</a></li>' : ''}
              ${mergedFaqs.length ? '<li><a href="#tx-faq">자주 묻는 질문</a></li>' : ''}
            </ul>
          </nav>`)}
<aside class="tx-side">
        <div class="card">
          <p class="h3x">담당 의료진</p>
          ${raw(docs.map((d) => `
            <a href="/doctors/${d!.slug}">
              <span><strong>${d!.name} ${d!.role}</strong><small>${d!.title}</small></span>
            </a>`).join(''))}
          ${raw(related.length ? `<p class="h3x">관련 진료</p>
            ${related.map((r) => `<a href="/treatments/${r.slug}" class="mega-item">${r.name}</a>`).join('')}` : '')}
          <a href="/cases/gallery?treatment=${t.slug}" class="btn btn-outline">관련 비포/애프터 ${AR}</a>
          <a href="/reservation" class="btn btn-navy">예약 상담 ${AR}</a>
          <p>${t.name} 상담 전 위치·진료시간은 ${raw(hubA())} 안내에서 확인하세요.</p>
        </div>
      </aside>
      </aside>
      <div class="prose">
        <p class="lead" id="tx-answer">${t.hero}</p>

        ${t.symptoms?.length ? raw(`
          <div class="symptom-box" id="tx-symptoms">
            <h2>이런 분께 권합니다</h2>
            <ul>
              ${t.symptoms.map((s) => `<li><span>${s}</span></li>`).join('')}
            </ul>
          </div>`) : ''}

        ${raw(autoLink(t.sections.map((s, i) => `
          <div id="tx-sec-${i}">
            <h2>${s.q}</h2>
            <div class="answer">${s.a}</div>
            ${s.body ? `<p>${s.body}</p>` : ''}
            ${s.image ? `<figure class="tx-sec-figure">
              ${picture(s.image.src, `alt="${s.image.alt}" loading="lazy" decoding="async"`)}
              ${s.image.caption ? `<figcaption>${s.image.caption}</figcaption>` : ''}
            </figure>` : ''}
          </div>`).join(''), 12))}

        ${t.highlights ? raw(`
          <div class="tx-highlights" id="tx-highlights">
            <h2>${t.highlights.title}</h2>
            <ol class="tx-hl-grid">
              ${t.highlights.points.map((h, i) => `
                <li class="tx-hl-card">
                  <span class="tx-hl-num">${String(i + 1).padStart(2, '0')}</span>
                  <h3>${h.title}</h3>
                  <p>${h.desc}</p>
                </li>`).join('')}
            </ol>
          </div>`) : ''}

        ${t.compare ? raw(`
          <div class="tx-compare" id="tx-compare">
            <h2>${t.compare.title}</h2>
            <div class="tx-table-wrap">
              <table class="tx-table tx-compare-table">
                <thead><tr>${t.compare.cols.map((c, i) => `<th${i === 0 ? ' class="tx-th-first"' : ''}>${c}</th>`).join('')}</tr></thead>
                <tbody>
                  ${t.compare.rows.map((r) => `<tr>${r.map((cell, i) => i === 0 ? `<th scope="row">${cell}</th>` : `<td>${cell}</td>`).join('')}</tr>`).join('')}
                </tbody>
              </table>
            </div>
          </div>`) : ''}

        ${t.caseImages?.length ? raw(`
          <div class="tx-cases" id="tx-cases">
            <h2>실제 진료 케이스</h2>
            ${caseLocked ? memberPhotoLock(`/treatments/${t.slug}`, { label: `${t.name} 치료 전후 사진 ${t.caseImages.length}장은 회원 전용입니다` }) : `<div class="tx-case-grid">
              ${t.caseImages.map((c) => `
                <figure class="tx-case-card">
                  ${picture(c.src, 'alt="' + c.alt + '" loading="lazy"')}
                  <figcaption>${c.caption}</figcaption>
                </figure>`).join('')}
            </div>`}
            <p>※ 실제 치료 사례이며, 결과는 환자의 구강 상태에 따라 개인차가 있을 수 있습니다.</p>
          </div>`) : ''}

        ${t.process?.length ? raw(`
          <h2 id="tx-process">진료는 이렇게 진행됩니다</h2>
          <ol class="tx-steps">
            ${t.process.map((p, i) => `
              <li>
                <span class="tx-step-num">${i + 1}</span>
                <div><strong>${p.step}</strong><span>${p.desc}</span></div>
              </li>`).join('')}
          </ol>`) : ''}

        ${t.research ? raw(`
          <div class="tx-research" id="tx-research">
            <h2>${t.research.heading}</h2>
            <p>${t.research.intro}</p>
            <div class="tx-rs-wrap">
              <div class="tx-rs-list">
                ${t.research.items.map((it) => `
                  <div class="tx-rs-item">
                    <span class="tx-rs-label">${it.label}</span>
                    <strong>${it.href ? `<a href="${it.href}" target="_blank" rel="noopener">${it.title}</a>` : it.title}</strong>
                    <small>${it.meta}</small>
                  </div>`).join('')}
                ${t.research.summary?.length ? `
                <div class="tx-rs-summary">
                  <h3>${t.research.summaryTitle || '증례 요약'}</h3>
                  <ul>${t.research.summary.map((x) => `<li>${x}</li>`).join('')}</ul>
                  ${t.research.note ? `<p class="tx-rs-note">${t.research.note}</p>` : ''}
                </div>` : ''}
              </div>
              ${t.research.image ? `
              <figure class="tx-rs-figure">
                ${picture(t.research.image.src, `alt="${t.research.image.alt}" width="${t.research.image.width}" height="${t.research.image.height}" loading="lazy" decoding="async"`)}
                <figcaption>${t.research.image.caption}</figcaption>
              </figure>` : ''}
            </div>
          </div>`) : ''}

        ${t.procedures ? raw(`
          <h2>세부 시술</h2>
          <div class="grid grid-2">
            ${t.procedures.map((p) => `
              <div>
                <h3>${p.name}</h3>
                <p>${p.desc}</p>
              </div>`).join('')}
          </div>`) : ''}

        ${t.aftercare?.length ? raw(`
          <h2 id="tx-aftercare">회복과 관리, 이렇게 도와드립니다</h2>
          <div class="tx-after">
            ${t.aftercare.map((a) => `
              <div class="tx-after-item">
                <span class="tx-after-phase">${a.phase}</span>
                <p>${a.desc}</p>
              </div>`).join('')}
          </div>`) : ''}

        ${t.evidence?.length ? raw(`
          <div class="tx-evidence">
            <h3>진료 기준·근거</h3>
            <div class="tx-evidence-grid">
              ${t.evidence.map((e) => `
                <div class="tx-evidence-card">
                  <span class="tx-ev-label">${e.label}</span>
                  <strong class="tx-ev-value">${e.value}</strong>
                  ${e.note ? `<small class="tx-ev-note">${e.note}</small>` : ''}
                </div>`).join('')}
            </div>
          </div>`) : ''}

        ${t.videos?.length ? raw(`
          <div class="tx-videos" id="tx-videos">
            <h2>영상으로 보는 ${t.name}</h2>
            <figure>
              <div class="tx-video-frame">
                <iframe src="https://www.youtube-nocookie.com/embed/${t.videos[0].id}" title="${t.videos[0].title}" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>
              </div>
              <figcaption><strong>${t.videos[0].title}</strong>${t.videos[0].caption}</figcaption>
            </figure>
            ${t.videos.length > 1 ? `<div class="tx-video-grid">
              ${t.videos.slice(1).map((v) => `
                <figure>
                  <div class="tx-video-frame">
                    <iframe src="https://www.youtube-nocookie.com/embed/${v.id}" title="${v.title}" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>
                  </div>
                  <figcaption><strong>${v.title}</strong>${v.caption}</figcaption>
                </figure>`).join('')}
            </div>` : ''}
          </div>`) : ''}

        ${t.priceNote || t.caution ? raw(`
          <div class="notice-box">
            ${t.priceNote ? `<div>
              <h3>비용·보험 안내</h3>
              <p>${t.priceNote}</p>
            </div>` : ''}
            ${t.caution ? `<div>
              <h3>진료 전 알아두실 점</h3>
              <p>${t.caution}</p>
            </div>` : ''}
          </div>`) : ''}

        ${encRefs.length ? raw(`
          <div class="tx-enc">
            <h3>더 알아보기 — 치과 용어 사전</h3>
            <div class="tx-enc-chips">
              ${encRefs.map((e) => `<a href="/encyclopedia/${e.slug}" class="tx-enc-chip">${e.term}</a>`).join('')}
            </div>
          </div>`) : ''}

        ${t.caseCta ? raw(`
          <a href="/cases/gallery?treatment=${t.slug}" class="tx-case-cta" id="tx-case-cta">
            <span class="tx-cc-body">
              <strong>${t.caseCta.title}</strong>
              <span>${t.caseCta.desc}</span>
            </span>
          </a>`) : ''}

        <p>이 내용은 <a href="/doctors/kim-kyunghee">${docs[0]?.name || '대표원장'} ${docs[0]?.role || '원장'}</a>의 감수를 거쳤습니다. 진단·치료 결과는 개인의 구강 상태에 따라 다를 수 있습니다.
          <span>감수: ${docs[0]?.name || '김경희'} ${docs[0]?.role || '대표원장'} · 최종 검토 <time datetime="${reviewed}">${reviewed}</time></span>
        </p>
      </div>
    </div>
  </section>

  ${relCols.length || relCases.length ? html`
  <section class="section--tight" id="tx-related-content">
    <div class="container${raw(relCols.length && relCases.length ? ' gg g2' : '')}">
      ${raw(relCols.length ? `<div>
        <h2>${t.name}, 원장이 직접 쓴 칼럼</h2>
        ${relCols.map((x) => `<a href="/column/${x.slug}" class="link-arrow">${x.title} ${AR}</a>`).join('')}
        <a href="/column?treatment=${t.slug}" class="muted">${t.name} 칼럼 전체 보기</a>
      </div>` : '')}
      ${raw(relCases.length ? `<div>
        <h2>${t.name} 치료 케이스</h2>
        ${relCases.map((x) => `<a href="/cases/${x.slug}" class="link-arrow">${x.title}${x.duration ? ` · ${x.duration}` : ''} ${AR}</a>`).join('')}
        <a href="/cases/gallery?treatment=${t.slug}" class="muted">${t.name} 케이스 전체 보기</a>
      </div>` : '')}
    </div>
  </section>` : ''}

  ${letter?.greeting ? raw(`
  <section class="section--tight tx-letter-sec" id="tx-letter">
    <div class="container tx-letter">
      <figure class="tx-letter-photo">
        ${portrait(1, `${letter.name} ${letter.role}`, '(max-width:899px) 90vw, 40vw', ' loading="lazy" decoding="async"')}
      </figure>
      <div class="tx-letter-body">
        <p class="eyebrow">Letter from the Director</p>
        <h2>${letter.greeting.headline.map((l) => letter.greeting!.headlineAccent && l.includes(letter.greeting!.headlineAccent) ? l.replace(letter.greeting!.headlineAccent, `<span class="gold">${letter.greeting!.headlineAccent}</span>`) : l).join('<br>')}</h2>
        ${letter.greeting.paragraphs.map((p) => `<p>${p}</p>`).join('')}
        <p class="tx-letter-sign">${letter.greeting.sign}<small>${letter.title}</small></p>
        <a href="/doctors/${letter.slug}" class="link-arrow">의료진 소개·경력 보기 ${AR}</a>
      </div>
    </div>
  </section>`) : ''}

  ${mergedFaqs.length ? html`
  <section class="faqs" id="tx-faq">
    <div class="container container-narrow">
      <div class="sec-head center"><p class="eyebrow">FAQ</p><h2 class="sec-title">${t.name} 자주 묻는 질문</h2></div>
      ${FaqAccordion(mergedFaqs)}
      <p><a href="/faq" class="btn btn-outline">전체 FAQ 보기 ${AR}</a></p>
    </div>
  </section>` : ''}

  `

  const jsonLd: object[] = [
    breadcrumbSchema(crumb),
    procedureSchema(t),
    medicalWebPageSchema({
      title: `${t.name} | ${clinic.nameKo}`,
      description: t.hero.slice(0, 155),
      path: '/treatments/' + t.slug,
      reviewerName: docs[0]?.name || '김경희',
      reviewerSlug: docs[0]?.slug || 'kim-kyunghee',
      lastReviewed: reviewed,
      citation: t.research?.citation,
      about: { type: 'MedicalProcedure', id: clinic.domain + '/treatments/' + t.slug + '#procedure', name: t.name },
    }),
    speakableSchema(['#tx-answer', '.answer']),
  ]
  if (t.process?.length) {
    jsonLd.push(howToSchema({
      name: `${t.name} 진료 과정`,
      description: `${clinic.nameKo}의 ${t.name} 진료 단계 안내`,
      steps: t.process,
    }))
  }
  // FAQPage — 병합 FAQ + 비교표를 Q&A로 직렬화(AEO 강화)
  if (mergedFaqs.length || t.compare) {
    const faqEntities: object[] = mergedFaqs.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    }))
    if (t.compare) faqEntities.push(compareQaSchema(t.compare))
    jsonLd.push({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqEntities })
  }
  // VideoObject — 진료 소개·후기 영상 (구글 동영상 리치결과/AEO 강화)
  if (t.videos?.length) {
    t.videos.forEach((v) => {
      jsonLd.push({
        '@context': 'https://schema.org',
        '@type': 'VideoObject',
        name: v.title,
        description: v.caption,
        thumbnailUrl: [`https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`],
        uploadDate: '2024-01-01',
        contentUrl: `https://www.youtube.com/watch?v=${v.id}`,
        embedUrl: `https://www.youtube-nocookie.com/embed/${v.id}`,
        publisher: {
          '@type': 'Organization',
          name: clinic.nameKo,
        },
      })
    })
  }

  return Layout({
    title: t.metaTitle || `${t.name} | ${clinic.nameKo} · 부산 동래 온천장`,
    description: t.metaDescription || t.hero.slice(0, 155),
    path: '/treatments/' + t.slug,
    bodyClass: 'txd',
    jsonLd,
  }, Sub(top, body, band(`${t.name}, 상담받아 보세요`, '<p class="ld">정밀 진단 후 내 치아에 맞는 치료계획을 안내드립니다.</p>', BOOK_CALL)))
}

export const treatmentSlugs = treatments.map((t) => t.slug)
