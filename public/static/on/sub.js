/* 연세온치과 하위 페이지 연출. 고리 셰이더(VS·FS)는 홈(on.js)과 같은 것 — 고칠 때 둘 다 고칠 것 */
(function () {
  'use strict';
  var D = document, R = D.documentElement;
  var $ = function (s, c) { return (c || D).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || D).querySelectorAll(s)); };
  var cl = function (v, a, b) { a = a === undefined ? 0 : a; b = b === undefined ? 1 : b; return v < a ? a : v > b ? b : v; };
  var mix = function (a, b, t) { return a + (b - a) * t; };
  var sm = function (t) { t = cl(t); return t * t * (3 - 2 * t); };
  var fx = R.classList.contains('sfx');

  /* 메뉴 */
  var tg = $('#tg'), mn = $('#mn'), hd = $('#hd');
  function menu(o) { mn.hidden = !o; tg.setAttribute('aria-expanded', o); tg.setAttribute('aria-label', o ? '메뉴 닫기' : '메뉴 열기'); D.body.style.overflow = o ? 'hidden' : ''; }
  tg.addEventListener('click', function () { menu(mn.hidden); });
  D.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !mn.hidden) { menu(false); tg.focus(); } });
  /* 치료 전후 비교 (회원 화면) — 가로 막대 하나로 끌기·키보드·터치를 다 받는다 */
  $$('.cmp').forEach(function (c) { var r = $('input', c), f = function () { c.style.setProperty('--x', r.value + '%'); }; r.addEventListener('input', f); f(); });
  /* 백과 찾기 */
  var gs = $('#glossary-search');
  if (gs) {
    var gb = $$('#glossary-filter .gf-btn'), gg = $$('.glossary-group'), ge = $('#glossary-empty'), cat = 'all';
    var ap = function () { var v = 0, t = gs.value.trim().toLowerCase(); gg.forEach(function (g) { var n = 0, ok = cat === 'all' || g.dataset.cat === cat; $$('.glossary-term', g).forEach(function (a) { var h = ok && (!t || a.dataset.term.toLowerCase().indexOf(t) > -1); a.hidden = !h; if (h) n++; }); g.hidden = !n; v += n; }); if (ge) ge.hidden = !!v; };
    gs.addEventListener('input', ap); gb.forEach(function (b) { b.addEventListener('click', function () { cat = b.dataset.cat; gb.forEach(function (x) { x.classList.toggle('is-active', x === b); }); ap(); }); }); ap();
  }
  /* 지금 읽는 제목 */
  var tl = $$('.tx-toc a, .toc-link').filter(function (a) { return a.hash; }), th = tl.map(function (a) { return D.getElementById(decodeURIComponent(a.hash.slice(1))); });
  /* 머리줄: 밤 위에서는 밝게, 낮 위에서는 어둡게 */
  var hs = $('.sh'), sheet = $('.sheet'), bd = $('.bd'), ft = $('.ft'), ly = 0, rd = D.createElement('div'); rd.className = 'rd'; rd.setAttribute('aria-hidden', 'true');
  var art = $('.p-cld .prose, .p-end1 .prose, .p-csd .detail-grid'); if (art) D.body.appendChild(rd);
  function chrome() {
    var y = scrollY, a = sheet.getBoundingClientRect(), n = bd || ft, b = n.getBoundingClientRect().top, day = sheet.offsetHeight && a.top < 40 && b > 40 ? 1 : 0;
    if (hd._d !== day) { hd._d = day; hd.style.setProperty('--k', day); hd.style.setProperty('--t', day); }
    hd.classList.toggle('sk', y > 60); if (Math.abs(y - ly) > 6) { hd.classList.toggle('up', y > ly && y > innerHeight * .5 && mn.hidden); ly = y; }
    if (th.length) { var k = -1; th.forEach(function (e, i) { if (e && e.getBoundingClientRect().top < innerHeight * .42) k = i; }); if (k !== chrome.k) { chrome.k = k; tl.forEach(function (x, i) { x.classList.toggle('on2', i === k); }); } }
    if (art) { var r = art.getBoundingClientRect(); rd.style.transform = 'scaleX(' + cl(-r.top / Math.max(1, r.height - innerHeight * .7)).toFixed(4) + ')'; }
  }
  addEventListener('scroll', chrome, { passive: true }); addEventListener('resize', chrome); chrome();
  if (!fx) return;

  /* 등장 */
  var rv = $$('.sheet .card,.sheet .core-card,.col-card,.video-card,.qa,.tx-steps li,.tx-hl-card,.tx-after-item,.symptom-box li,.prose>h2,.prose>p,.prose>figure,.prose>div>h2,.answer,.answer-box,.dk,.sec-head,.table-scroll,.tx-table-wrap,.metric,.index-row,.notice-box>div,.tx-evidence-card,.onc-card,.map-embed,.sidebar-box,.greeting-card,.article-end-cta,.form-card,.auth-form,.rsv-step,.sheet blockquote,.sheet figure,.bd h2,.bd .acts,.ba').filter(function (e) { return e.getBoundingClientRect().top > innerHeight * .92; });
  rv.forEach(function (e) { e.classList.add('rv'); var s = Array.prototype.indexOf.call(e.parentNode.children, e); if (!/^(H2|P)$/.test(e.tagName)) e.style.setProperty('--dl', (s % 4) * .07 + 's'); });
  var io = new IntersectionObserver(function (es) { es.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target); } }); }, { rootMargin: '0px 0px -7% 0px' });
  rv.forEach(function (e) { io.observe(e); });

  /* ── 첫 장면 ── */
  var rc = $('.sh-cv'), gl = rc.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false }), W, H, q;
  if (!gl) { hs.style.setProperty('--on', 1); return; }
    var VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  var FS = 'precision highp float;uniform vec2 R;uniform vec4 E,A,T,C;uniform float S,Z;' +
    'float seg(vec2 p,vec2 a,vec2 b){vec2 q=p-a,e=b-a;return length(q-e*clamp(dot(q,e)/dot(e,e),0.,1.));}' +
    'float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}' +
    'void main(){vec2 p=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y)-E.xy;vec2 r=max(E.zw,vec2(1.));' +
    'float k1=length(p/r),k2=length(p/(r*r));float d=k1*(k1-1.)/max(k2,1e-6);' +
    'float an=atan(p.x/r.x,-p.y/r.y);float df=mod(an-A.x+3.14159265,6.2831853)-3.14159265;float da=abs(df)-A.y;' +
    'float rr=.5*(r.x+r.y);float x=da>0.?length(vec2(d,da*rr)):abs(d);' +
    'if(A.z>0.){float o=mix(1.02,1.17,A.z),i=mix(1.02,.80,A.z);x=min(x,seg(p,vec2(0.,-r.y*o),vec2(0.,-r.y*i)));}' +
    'float th=T.z*S;float core=1.-smoothstep(th,th+1.4*S,x);' +
    'float gx=da>0.||A.z>0.&&x<abs(d)?x:abs(mix(d,length(p)*(1.-1./max(k1,.02)),.72));float g=exp(-min(x,gx)/(Z*.012))*.62+exp(-gx/(Z*.05))*.30+exp(-gx/(Z*.16))*.10;' +
    'float full=abs(d);float dim=(1.-smoothstep(.6*S,1.7*S,full))*T.w;' +
    'float tk=0.;if(C.x>0.){float n=C.z;float st=6.2831853/n;float q=(fract((an-C.y)/st+.5)-.5)*st*rr;float big=step(abs(mod(floor((an-C.y)/st+.5),n/12.)),.1);' +
    'tk=(1.-smoothstep(.5*S,1.5*S,abs(q)))*smoothstep(r.x*mix(.945,.90,big)-1.5*S,r.x*mix(.945,.90,big),length(p))*(1.-smoothstep(r.x*.97,r.x*.97+1.5*S,length(p)))*C.x*mix(.45,1.,big);}' +
    'if(C.w>0.&&p.y<0.)  {float oc=1.-smoothstep(C.w*.86,C.w*1.02,abs(p.x));core*=1.-oc;g*=1.-oc*.85*exp(-abs(d)/(Z*.03));}' +
    'float I=T.x;vec3 nc=vec3(1.,.95,.85)*core*I+vec3(1.,.63,.27)*g*I*(1.-core)+vec3(1.,.84,.62)*(dim*.5+tk*.7);float na=max(core*min(I,1.),max(dim*.35,tk*.5));' +
    'vec3 gd=vec3(.72,.53,.27);float a2=clamp(core*min(I*1.2,1.)+g*.34*I+dim*.42+tk*.7,0.,1.);' +
    'vec4 o=mix(vec4(nc,na),vec4(gd*a2,a2),T.y);o.rgb+=(h(gl_FragCoord.xy)-.5)/170.*step(.004,o.r);gl_FragColor=o;}';
  function sh(t, s) { var o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; }
  var P = gl.createProgram(); gl.attachShader(P, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(P, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(P); gl.useProgram(P);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(P, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(P, 'a'), 2, gl.FLOAT, false, 0, 0);
  var U = {}; ['R', 'E', 'A', 'T', 'C', 'S', 'Z'].forEach(function (n) { U[n] = gl.getUniformLocation(P, n); });
  var K = ['x', 'y', 'rx', 'ry', 'mid', 'half', 'bar', 'I', 'th', 'dim', 'tk', 'tr', 'tn', 'occ'], PI = Math.PI;
  function st(o) { var d = { x: W / 2, y: H / 2, rx: 100, ry: 100, mid: PI, half: PI, bar: 0, I: 1, th: 1.6, dim: 0, tk: 0, tr: 0, tn: 72, occ: 0 }; for (var k in o) d[k] = o[k]; return d; }
  var GAP = 0.42;
  function pwr(x, y, r, o) { return st(Object.assign({ x: x, y: y, rx: r, ry: r, half: PI - GAP, bar: 1, th: Math.max(2.2, r * .011) }, o || {})); }
  var last = '';
  function draw(s, tone) {
    var key = K.map(function (k) { return s[k].toFixed(3); }).join() + tone.toFixed(2) + rc.width;
    if (key === last) return; last = key;
    gl.uniform4f(U.E, s.x * q, s.y * q, s.rx * q, s.ry * q); gl.uniform4f(U.A, s.mid, s.half, s.bar, 0); gl.uniform4f(U.T, s.I, tone, s.th, s.dim); gl.uniform4f(U.C, s.tk, s.tr, Math.round(s.tn), s.occ * q);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }


  var mode = hs.getAttribute('data-ring'), ob = $('.ob', hs), g = $('.gl', hs), bgI = $('.bg img', hs), big = /k-(big|photo|scrub)/.test(hs.className), mob, o = {}, ch = $$('h1 .c, .gl .c', hs), lit = 0, t0 = performance.now() + 420, cov;
  var CE = { x: .5398, y: .2446, rx: .1392, ry: .0767 };
  function measure() {
    W = hs.clientWidth; H = hs.clientHeight; mob = innerWidth < 900; q = Math.min(devicePixelRatio || 1, 1.5, 2600 / W); rc.width = Math.round(W * q); rc.height = Math.round(H * q); gl.viewport(0, 0, rc.width, rc.height); gl.uniform2f(U.R, rc.width, rc.height); gl.uniform1f(U.S, q); gl.uniform1f(U.Z, Math.min(W, big ? H : H * 1.25) * 1.02 * q);
    if (big) o = mob ? { x: W * .5, y: H * .30, r: Math.min(W * .37, H * .20) } : { x: W * .745, y: H * .52, r: Math.min(H * .36, W * .215) };
    if (big && mob && mode === 'port') o = { x: W * .5, y: W * .37 + 92, r: W * .36 };
    if (!big) o = mob ? { x: W * .84, y: H * .34, r: W * .24 } : { x: W * .80, y: H * .56, r: Math.min(H * .36, W * .17) };
    if (!big && mob && ob) { var pr = W * (mode === 'port' ? .2 : .155); o = { x: W - 22 - pr, y: 74 + pr, r: pr }; } // 휴대폰: 사진·치아가 제목을 가리거나 잘리지 않게
    hs.style.setProperty('--ox', o.x + 'px'); hs.style.setProperty('--oy', o.y + 'px'); hs.style.setProperty('--os', (mode === 'port' ? o.r * 1.88 : o.r * (g ? 2 : mode === 'orbit' ? 2 : 1.62)) + 'px'); hs.style.setProperty('--oh', (mob ? H * .52 : H * .94) + 'px'); hs.style.setProperty('--gx', o.x + 'px'); hs.style.setProperty('--gy', o.y + 'px');
    if (bgI) { var s = Math.max(W / 3200, H / 2133), w = 3200 * s, h = 2133 * s; cov = { w: w, h: h, x: cl(W * (mob ? .5 : .62) - CE.x * w, W - w, 0), y: cl(-h * .02, H - h, 0) }; bgI.style.width = w + 'px'; bgI.style.height = h + 'px'; }
    last = '';
  }
  /* 시계(오시는 길): 병원 시각과 요일 진료시간 */
  var now = new Date(Date.now() + (new Date().getTimezoneOffset() + 540) * 60000), ho = (now.getHours() % 12 + now.getMinutes() / 60) / 12;
  /* 생체모방: 스크롤로 치아가 열린다 */
  var tc = ob && $('canvas', ob), blobs = [], bm = {}, N = 48, g2 = tc && tc.getContext('2d'), shown = -1;
  if (tc) { var dir = innerWidth < 900 ? 'm' : 'p'; tc.width = dir === 'm' ? 648 : 1080; tc.height = dir === 'm' ? 900 : 1500; var order = []; [8, 4, 2, 1].forEach(function (s) { for (var i = 0; i < N; i += s) if (order.indexOf(i) < 0) order.push(i); }); var run = function () { var i = order.shift(); if (i === undefined) return; fetch('/static/on/seq/' + dir + '/' + String(i * 2).padStart(3, '0') + '.webp').then(function (r) { return r.blob(); }).then(function (b) { return createImageBitmap(b); }).then(function (b) { bm[i] = b; }).catch(function () {}).then(run); }; setTimeout(function () { run(); run(); run(); run(); }, 900); }
  function scrub(p) { if (!tc) return; var i = Math.round(p * (N - 1)), best = -1; for (var k in bm) if (best < 0 || Math.abs(k - i) < Math.abs(best - i)) best = +k; if (best >= 0 && best !== shown) { shown = best; g2.clearRect(0, 0, tc.width, tc.height); g2.drawImage(bm[best], 0, 0, tc.width, tc.height); } var u = p > .004 && best >= 0; tc.style.opacity = u ? 1 : 0; $('.off', ob).style.opacity = u ? 0 : 1; $('.onn', ob).style.opacity = u ? 0 : lit; }
  function ring(p, ts) {
    var I = .08 + lit * (big ? 1.05 : .95), dr = sm((ts - t0 + 260) / 1000), x = o.x, y = o.y, r = o.r, s;
    if (mode === 'ceil') return st({ x: cov.x + CE.x * cov.w, y: cov.y + CE.y * cov.h, rx: CE.rx * cov.w, ry: CE.ry * cov.h, I: lit * .7, th: 1.6 });
    if (mode === 'port') return st({ x: x, y: y, rx: r, ry: r, half: (PI - .12) * dr, mid: PI + ts / 9000 + p * 3, I: I, th: 2 });
    if (mode === 'clock') return st({ x: x, y: y, rx: r, ry: r, mid: ho * 2 * PI, half: .12 * dr, dim: .9, tk: 1, tn: 60, I: I * 1.1, th: 3 });
    if (mode === 'ticks') return st({ x: x, y: y, rx: r, ry: r, mid: p * 4 + dr * 1.2, half: .9 * dr, dim: .7, tk: 1, tn: 72, tr: -p, I: I, th: 2.4 });
    if (mode === 'half') return st({ x: x, y: y, rx: r, ry: r, mid: PI * 1.5, half: PI / 2 * dr, dim: 1, I: I, th: 2.6 });      // 켜진 반쪽 · 꺼진 반쪽
    if (mode === 'radar') { var w = (ts / 3600) % 1; return st({ x: x, y: y, rx: r * mix(.62, 1.12, w), ry: r * mix(.62, 1.12, w), I: I * Math.sin(w * PI), th: 1.8 }); }
    if (mode === 'arc') return st({ x: x, y: y, rx: r, ry: r, mid: ts / 7000 + p * 3, half: (PI - .5) * dr, dim: .5, I: I, th: 2 });
    if (mode === 'orbit') { var a = mob ? H * .52 : H * .94; s = [.52, .21, .50, .60]; var k = p * 3, i = Math.min(2, Math.floor(k)); return st({ x: x, y: y + (mix(s[i], s[i + 1], sm(k - i)) - .52) * a, rx: a * mix(.385, .23, sm(p * 3)), ry: a * mix(.385, .048, sm(p * 5)), I: I, th: 1.6, occ: a * .19 * sm(p * 6) }); }
    return st({ x: x, y: y, rx: r, ry: r, mid: PI, half: (PI - GAP) * dr, bar: dr, I: I, th: Math.max(2.2, r * .011) });
  }
  var FL = [[0, 0], [.12, .55], [.2, .08], [.3, .85], [.38, .25], [.6, 1], [1, 1]], mx = 0, my = 0, ex = 0, ey = 0, ps = 0;
  if (matchMedia('(pointer:fine)').matches) addEventListener('pointermove', function (e) { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; }, { passive: true });
  function loop(ts) {
    requestAnimationFrame(loop);
    var y = scrollY, end = sheet.offsetTop || innerHeight; if (y > end + 40) return;
    var e = (ts - t0) / 1200, v = 0, i; if (e > 0) { v = 1; for (i = 1; i < FL.length; i++) if (e <= FL[i][0]) { v = mix(FL[i - 1][1], FL[i][1], (e - FL[i - 1][0]) / (FL[i][0] - FL[i - 1][0])); break; } }
    if (v !== lit || !loop.i) { loop.i = 1; lit = v; hs.style.setProperty('--on', v.toFixed(3)); }
    if (e < 2.4) ch.forEach(function (c, k) { var u = sm((e * 1.2 - .28 - Math.min(k * .05, .9)) / .5).toFixed(3); if (c._u !== u) { c._u = u; c.style.setProperty('--on', u); } });
    var p = cl(y / Math.max(1, end - H * .35)); ps += (p - ps) * .16; ex += (mx - ex) * .06; ey += (my - ey) * .06;
    if (ob && mode !== 'orbit' && mode !== 'port') ob.style.transform = 'translate3d(' + (ex * -26).toFixed(1) + 'px,' + (ey * -20 + ps * 40).toFixed(1) + 'px,0) scale(' + (1 + ps * .12).toFixed(3) + ')';
    if (bgI) { var z = 1 + ps * .08; bgI.style.transform = 'translate3d(' + cov.x + 'px,' + cov.y + 'px,0)'; }
    scrub(ps); draw(ring(ps, ts), 0);
  }
  measure(); addEventListener('resize', measure); addEventListener('load', measure); requestAnimationFrame(loop);
})();
