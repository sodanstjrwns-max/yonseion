// ============================================================================
// 치료 전후 사진 — 로그인한 회원만 본다 (2026-12-18, 보건소 유튜브 지적 뒤 정리)
//   · 2026-12-28: 칼럼 사진은 원장 요청으로 다시 누구나 본다. 사례 「치료 후」·접착수복(ba-) 은 그대로 회원 전용.
//   · 사진 주소만 보고 정한다: 이름이 ba- 로 시작하거나 아래 목록에 있으면 회원 전용.
//   · 비회원 화면에는 사진 주소를 싣지 않고, 주소를 직접 열어도 /api/images 가 403 으로 막는다.
//   · 새 사진은 관리자 편집기의 「전후 사진」 버튼(또는 사진을 눌러 자물쇠)으로 올리면 ba- 이름이 붙는다.
// ============================================================================
import type { LiteImage } from './column-og'

export const MEMBER_PHOTO_PREFIX = 'ba-'

/** 2026-12-18 회원 전용으로 돌렸던 칼럼 사진 — 2026-12-28 김경희 원장 요청·대표 승인으로 다시 누구나 보게 함(기록용, 잠그지 않음).
 *  민원이 오면 아래 LOCKED_PHOTO_IDS 에 이 목록을 다시 넣으면 된다. */
export const COLUMN_PHOTOS_UNLOCKED_20261228 = [
  'mvsv4xdn51vj', 'mvollfserby8', 'mvyyfny0vzno', 'mvyygfpikxbs', 'mvz0qvb6d56q', 'mx72f59u9uep', 'mx72hav5xriy',
  'mxqwdx8o8n00', 'mxqxeel3kpsk', 'mxqxg7qsjcge', 'muxfbbtef73o', 'mwbyg852pkal', 'mvf02z4lgcgn', 'mvf03gbg3kv7',
  'mxhcgrzikx31', 'mxhcrtw0jrrk', 'mva8op2da2wj', 'mvsv3majbocv', 'mvsv1gzme3ka', 'mwsrmwv8ejtv', 'mwsrndumtmir',
  'msnzan2p5yp3', 'mso06aic9bvv', 'mso04m9s8m0y', 'mruek09j6rlb', 'mruekctoa84i', 'mruen8woc8dk', 'mtl4pdlqwccf',
  'mtl4rrhgnebx', 'mtl4snt1496j', 'ms6t9gv8khie', 'ms6t9wm73nlk', 'mt8bw8y6l2o7', 'mt8bx7w5zu9m', 'mszt2kmon3j2',
  'mse6vhs0e85w', 'mse6xrmtijnk', 'mse6yqkoxq3l', 'mtcn7mv8kcu6',
  'mrlh58tt0psq', // 앞 사진(뼈 부족)과 짝인 식립 뒤 CT
]
/** 칼럼 사진 중 회원 전용 — 2026-12-28 부터 비움 */
export const LOCKED_PHOTO_IDS: string[] = []

/** 치료 사례의 「치료 후」 사진 — 화면에서는 전부터 회원 전용이었고, 이제 주소를 직접 열어도 막힌다 (2026-12-18 현재 54장) */
const CASE_AFTER_IDS = [
  'mx77djhpsvf5', 'mx77dqcfshuw', 'mwy9f6jbgndf', 'mwy9i656k2m6', 'face-mwy9ibwgodro', 'mwnap34mtf4p',
  'mwnaophqfxye', 'face-mwnar4cirm13', 'mw2sxxxjjt9x', 'mw2t188yja7k', 'mvonikc85gfb', 'mvonies54bpn',
  'case-allonx-02-pano-after', 'case-allonx-02-intra-after', 'face-mvon9gq1oq5k', 'case-allonx-03-pano-after', 'case-allonx-03-intra-after', 'case-allonx-04-pano-after',
  'case-allonx-04-intra-after', 'mvj2xfzu932o', 'mvj2wycd8k7l', 'face-mvj2xm6fgr7r', 'mvaacdca0nvp', 'case-allonx-01-pano-after',
  'case-allonx-01-intra-after', 'face-case-allonx-01-after', 'muxg299ooi15', 'muxg1wm551dn', 'mum9kjn9mz13', 'mum9k7lzbk6z',
  'mu56gmbjdql8', 'mu56gg5w51ck', 'mtva3sz32ddi', 'mtva3fts4si7', 'mtc7mx6n63xk', 'mtc7mrm4lnvw',
  'mszd5eqmqxnt', 'mszd2hnuzxaq', 'msoerw6huueq', 'msoesbb77ws5', 'msi7dn86mawy', 'msi7dgmqhpup',
  'ms6rimzi7zg1', 'ms6rh92ukc2v', 'mrslfwcgz8k8', 'mrslfpafbu8n', 'mrn5dm9c0h2v', 'mrlmhpzdp79g',
  'mrlmhkwg0xre', 'mrketidxdy5y', 'mrketalukxof', 'mrij4efj5d2d', 'mrij49cuhuau', 'mrfn7wfgeajv',
]
const LOCKED = new Set([...LOCKED_PHOTO_IDS, ...CASE_AFTER_IDS])

/** /api/images 의 파일 이름 → 회원 전용인지 */
export const isMemberPhotoKey = (key: string): boolean =>
  key.startsWith(MEMBER_PHOTO_PREFIX) || LOCKED.has(key.replace(/\.[a-z0-9]+$/i, ''))

/** 사진 주소 → 회원 전용인지 */
export function isMemberPhoto(src?: string): boolean {
  const key = (src || '').match(/\/api\/images\/([^?#]+)/)?.[1]
  return !!key && isMemberPhotoKey(key)
}

const IMG_RE = /<img\b[^>]*>/gi
const srcOf = (tag: string) => tag.match(/\ssrc=(["'])(.*?)\1/i)?.[2]
export const hasMemberPhoto = (html: string): boolean => (String(html || '').match(IMG_RE) || []).some((t) => isMemberPhoto(srcOf(t)))

/** 자물쇠 안내. <p>·<figure> 안에 들어가도 깨지지 않게 span 으로 만든다. */
export function memberPhotoLock(path: string, opts: { compact?: boolean; label?: string } = {}): string {
  const back = encodeURIComponent(path)
  const label = opts.label || '치료 전후 사진은 회원 전용입니다'
  if (opts.compact) return `<span class="ba-lock ba-lock--s"><i class="fas fa-lock" aria-hidden="true"></i><span class="ba-lock-t">${label}</span><a href="/login?back=${back}" rel="nofollow">로그인</a></span>`
  return `<span class="ba-lock"><i class="fas fa-lock" aria-hidden="true"></i><span class="ba-lock-t">${label}</span><span class="ba-lock-d">로그인하시면 사진을 보실 수 있습니다</span><span class="ba-lock-b"><a class="ba-lock-in" href="/login?back=${back}" rel="nofollow">로그인</a><a href="/signup?back=${back}" rel="nofollow">회원가입</a></span></span>`
}

/** 본문의 회원 전용 사진을 자물쇠 안내로 바꾼다 — 첫 장은 크게, 다음부터는 한 줄로 */
export function lockMemberPhotos(html: string, path: string, shown = 0): string {
  let n = shown
  return String(html || '').replace(IMG_RE, (tag) => (isMemberPhoto(srcOf(tag)) ? memberPhotoLock(path, { compact: n++ > 0 }) : tag))
}

export const MEMBER_PHOTO_CSS = `
  .ba-lock{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.45rem;min-height:250px;padding:2rem 1.4rem;border-radius:4px;background:linear-gradient(135deg,#1a2c4a,#0c1830);color:#fff;text-align:center;line-height:1.6;word-break:keep-all}
  .ba-lock>i{font-size:1.5rem;color:var(--gold-light,#E0C99B);margin-bottom:.5rem}
  .ba-lock-t{font-weight:600}
  .ba-lock-d{font-size:.86rem;opacity:.78}
  .ba-lock-b{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:.4rem 1.1rem;margin-top:.9rem}
  .ba-lock a,.prose .ba-lock a{display:inline-flex;align-items:center;min-height:44px;color:var(--gold-light,#E0C99B);font-size:.9rem;text-decoration:underline;text-underline-offset:3px}
  .ba-lock a.ba-lock-in,.prose .ba-lock a.ba-lock-in{padding:0 1.5rem;border-radius:3px;background:#fff;color:#14243E;font-weight:600;text-decoration:none}
  .ba-lock--s{flex-direction:row;flex-wrap:wrap;gap:.2rem .9rem;min-height:0;padding:.7rem 1.2rem;font-size:.92rem}
  .ba-lock--s>i{font-size:.95rem;margin:0}`

// --- 목록 썸네일·SNS 공유 이미지 -------------------------------------------------
// 대표 사진이 전후 사진인 칼럼은 누구에게나 병원 사진을 대신 보여 준다(치료 사례 목록이 치료 전 사진만 쓰는 것과 같은 이유).
const photo = (n: string): LiteImage => ({ src: `/static/img/photos/${n}.jpg`, ...(n.startsWith('clinic') ? { w: 1600, h: 1067 } : { w: 1400, h: 933 }) })
const COVER: Record<string, string> = {
  mxqwdx8o8n00: 'consult_07', mxhcgrzikx31: 'treatment_02', mx72f59u9uep: 'treatment_05', mwsrmwv8ejtv: 'consult_01',
  mvyyfny0vzno: 'treatment_06', mvsv3majbocv: 'clinic_21', mvsv4xdn51vj: 'consult_05', mvf02z4lgcgn: 'clinic_03',
  muxfbbtef73o: 'clinic_27', mtl4pdlqwccf: 'consult_08', mt8bw8y6l2o7: 'clinic_25', msnzan2p5yp3: 'treatment_01',
  mse6vhs0e85w: 'clinic_12', ms6t9gv8khie: 'consult_02', mruek09j6rlb: 'clinic_23',
}
const POOL = [...new Set(Object.values(COVER))]

/** 회원 전용 대표 사진 → 대신 보여 줄 병원 사진 */
export function coverFor(thumb: string): LiteImage {
  const id = (thumb.split(/[?#]/)[0].split('/').pop() || '').replace(/\.[a-z0-9]+$/i, '')
  let h = 0
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return photo(COVER[id] || POOL[h % POOL.length])
}
