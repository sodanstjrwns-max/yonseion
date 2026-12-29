/* 연세온치과 홈 시안 2판 「빛이 통과하는 치아」 — 연출
   원칙: 위치는 크기가 바뀔 때만 재고, 스크롤 중에는 계산과 쓰기만 한다. 화면 고정은 CSS sticky.
   휠은 가로채지 않는다(이 사이트는 휠 지연 문제로 관성 스크롤을 껐다). 대신 장면 값만 부드럽게 따라간다. */
(function () {
  'use strict';
  var D = document, R = D.documentElement, B = D.body;
  var $ = function (s, c) { return (c || D).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || D).querySelectorAll(s)); };
  var cl = function (v, a, b) { a = a === undefined ? 0 : a; b = b === undefined ? 1 : b; return v < a ? a : v > b ? b : v; };
  var mix = function (a, b, t) { return a + (b - a) * t; };
  var sm = function (t) { t = cl(t); return t * t * (3 - 2 * t); };
  var seg = function (p, a, b) { return sm((p - a) / (b - a)); };
  var win = function (p, a, b, c, d) { return Math.min(sm((p - a) / (b - a)), 1 - sm((p - c) / (d - c))); };
  var pw = function (p, k) { for (var i = 1; i < k.length; i++) if (p <= k[i][0]) return mix(k[i - 1][1], k[i][1], sm((p - k[i - 1][0]) / (k[i][0] - k[i - 1][0]))); return k[k.length - 1][1]; };
  var fx = R.classList.contains('fx');

  /* ── 어디서나 되는 기능: 메뉴 · 질문 분류 · 시계 글 ── */
  var tg = $('#tg'), mn = $('#mn'), hd = $('#hd');
  function menu(o) { mn.hidden = !o; tg.setAttribute('aria-expanded', o); tg.setAttribute('aria-label', o ? '메뉴 닫기' : '메뉴 열기'); B.style.overflow = o ? 'hidden' : ''; }
  tg.addEventListener('click', function () { menu(mn.hidden); });
  D.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !mn.hidden) { menu(false); tg.focus(); } });
  mn.addEventListener('click', function (e) { if (e.target.closest('a')) menu(false); });
  var tabs = $$('.tabs button');
  function pick(i, f) { tabs.forEach(function (t, k) { var on = k === i; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; var p = D.getElementById('p' + k); if (on) p.removeAttribute('data-off'); else p.setAttribute('data-off', ''); }); if (f) tabs[i].focus(); }
  tabs.forEach(function (t, i) { t.tabIndex = i ? -1 : 0; t.addEventListener('click', function () { pick(i); }); t.addEventListener('keydown', function (e) { var d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); pick((i + d + tabs.length) % tabs.length, true); } }); });
  var now = new Date(Date.now() + (new Date().getTimezoneOffset() + 540) * 60000);   // 병원 시각(한국)
  var DN = ['일요일·공휴일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'], day = DN[now.getDay()], arc = [0, 0];
  if (/^(1-1|3-1|5-5|6-6|8-15|10-3|10-9|12-25)$/.test((now.getMonth() + 1) + '-' + now.getDate())) day = DN[0];
  var hl = $('.hrs [data-d="' + day + '"]');
  if (hl) {
    hl.classList.add('now');
    var tt = $('b', hl).textContent, m = tt.match(/(\d+):(\d+) - (\d+):(\d+)/);
    $('#ckd').textContent = day; $('#ckt').textContent = m ? tt.replace(' - ', '–') : tt; $('#ckn').textContent = $('small', hl).textContent;
    if (m) { var a0 = (+m[1] + m[2] / 60) / 12, a1 = (+m[3] + m[4] / 60) / 12; arc = [a0, a1 - a0]; }
  }
  var hour = (now.getHours() % 12 + now.getMinutes() / 60) / 12;
  $('#hand').style.cssText = 'opacity:1;transform:rotate(' + (hour * 360) + 'deg)';

  /* 공지 알약: 머리줄 예약 버튼 왼쪽 */
  (function () {
    var box = $('#noticePopupRoot'), cta = $('.hd-cta');
    function place() { if (cta.offsetWidth) { var c = cta.getBoundingClientRect(); box.style.setProperty('--pr', Math.round(innerWidth - c.left + 12) + 'px'); box.style.setProperty('--pt', Math.round(cta.offsetTop + (c.height - 46) / 2) + 'px'); } }
    place(); addEventListener('resize', place); addEventListener('load', place);
  })();

  if (!fx) return;

  /* ── 빛 고리 셰이더 ── */
  var rc = $('#rc'), gl = rc.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'high-performance' });
  if (!gl) { R.classList.remove('fx'); return; }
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

  /* ── 크기 재기 ── */
  var W, H, q, mob, yn = scrollY, ys = yn, Z = [], tones = [], SC = {};
  var hero = $('#hero'), lays = $('#inside'), ons = $('#on'), doc = $('#doctor'), dial = $('.dial-s'), space = $('#space-gallery'), jour = $('#journey'), clock = $('.clock'), endr = $('.end-r');
  var tooth = $('#tooth'), tOff = $('.off', tooth), tOn = $('.onn', tooth), tc = $('#tc'), names = $$('.names li'), txs = $$('.tx'), strip = $('.strip'), winI = $('.win img'), winB = $('.win');
  var figs = $$('.on figure'), oimg = $$('.on img'), caps = $$('.on .cap'), onsH = $('.ons-h'), docS = $$('.doc-s'), docBg = $('.doc-bg'), portB = $('.port .b'), jli = $$('.jour li'), jn = $('#jn'), layE = $$('.lay'), say = $('.say'), sayP = $$('.say .ph');
  var hr = {}, dc = {}, dl = {}, wn = {}, cov = [], jr = {}, sw = 0;
  var CE = { x: .5398, y: .2446, rx: .1392, ry: .0767 };         // 로비 사진 속 천장 고리 자리(사진 폭·높이 비율)
  var WE = { x: .4975, y: .4995, r: .2655 };                       // 둥근 유리창 자리
  var top = function (e) { return e.getBoundingClientRect().top + scrollY; };
  function cover(iw, ih, fx_, fy_) { var s = Math.max(W / iw, H / ih), w = iw * s, h = ih * s; return { w: w, h: h, x: cl(W * .5 - fx_ * w, W - w, 0), y: cl(H * .5 - fy_ * h, H - h, 0) }; }
  function measure() {
    W = R.clientWidth; H = $('.hero .pin').clientHeight; mob = W < 900; q = Math.min(devicePixelRatio || 1, 1.5, 2600 / W);
    rc.width = Math.round(W * q); rc.height = Math.round(rc.clientHeight * q); gl.viewport(0, 0, rc.width, rc.height);
    gl.uniform2f(U.R, rc.width, rc.height); gl.uniform1f(U.S, q); gl.uniform1f(U.Z, Math.min(W, H) * 1.05 * q);
    hr = mob ? { x: W * .5, y: H * .335, r: Math.min(W * .37, H * .22) } : { x: W * .715, y: H * .53, r: Math.min(H * .355, W * .225) };
    hero.style.setProperty('--rx', hr.x + 'px'); hero.style.setProperty('--ry', hr.y + 'px'); hero.style.setProperty('--rr', hr.r + 'px');
    dc = mob ? { x: W * .5, y: H * .30, r: Math.min(W * .36, H * .21) } : { x: W * .275, y: H * .5, r: Math.min(H * .37, W * .215) };
    doc.style.setProperty('--px', dc.x + 'px'); doc.style.setProperty('--pr', dc.r + 'px');
    dl = { x: 0, y: H * .5, r: Math.min(H * .36, W * .2) };
    cov = [cover(3200, 2133, CE.x, .5), cover(3200, 2133, mob ? .5 : .5, .5), cover(3200, 2133, mob ? .25 : .5, .5)];
    oimg.forEach(function (im, i) { im.style.width = cov[i].w + 'px'; im.style.height = cov[i].h + 'px'; im.style.maxWidth = 'none'; });
    wn = { w: Math.max(W, H * 1.5) };
    sw = strip.scrollWidth; Z = []; SC = {};
    [['hero', hero], ['lays', lays], ['ons', ons], ['doc', doc]].concat(mob ? [] : [['dial', dial], ['space', space], ['jour', jour]]).forEach(function (a) { var t = top(a[1]), z = { n: a[0], t: t, l: a[1].offsetHeight - H }; Z.push(z); SC[a[0]] = z; });
    if (!mob) { var pr = $('.jour .pin').getBoundingClientRect(), jb = $('.jr-ring').getBoundingClientRect(); jr = { x: jb.left - pr.left + pr.left + jb.width / 2, y: jb.top - pr.top + jb.height / 2, r: jb.width / 2 }; }
    [['clock', clock], ['end', endr]].forEach(function (a) { var b = a[1].getBoundingClientRect(), c = b.top + scrollY + b.height / 2; Z.push({ n: a[0], t: c - H * .5, l: 0, c: c, x: b.left + b.width / 2, r: b.width / 2 }); });
    tones = $$('[data-tone]').map(function (e) { return { t: top(e), v: e.getAttribute('data-tone') === 'd' ? 1 : 0 }; });
    last = '';
  }
  var pOf = function (z) { return cl((ys - z.t) / z.l); };

  /* ── 구간별 고리 모양 ── */
  var lit = 0, idx = 0, jprog = 1;
  function lobby(p) {      // 천장으로 물러나는 카메라
    var c = cov[0], u = seg(p, .04, .30), ex = CE.x * c.w, ey = CE.y * c.h, z0 = mob ? 1.28 : Math.max(1.5, W * .30 / (CE.rx * c.w)), z = z0 * Math.pow(1 / z0, u);
    var fx0 = W * .5, fy0 = Math.min(H * .5, ey * z0), X = mix(fx0, c.x + ex, u), Y = mix(fy0, c.y + ey, u);
    return { x: X, y: Y, rx: CE.rx * c.w * z, ry: CE.ry * c.h * z, tx: X - ex * z, ty: Y - ey * z, z: z };
  }
  var dg = function () { return Math.hypot(W, H) * .62; };
  function ap(p, a, b, c) { return p < b ? mix(Math.min(W, H) * .02, Math.min(W, H) * .17, seg(p, a, b)) : Math.min(W, H) * .17 * Math.pow(dg() * 1.05 / (Math.min(W, H) * .17), seg(p, b, c)); }
  var RG = {
    hero: function (p) { return pwr(hr.x, hr.y, hr.r, { I: .1 + lit * 1.05, half: (PI - GAP) * RG.draw, bar: RG.draw }); },
    lays: function (p) {      // 치아 둘레를 도는 고리: 지금 말하는 층의 높이에 걸린다
      var t = place(p), y = pw(p, [[0, .5], [.2, .5], [.40, .21], [.52, .24], [.62, .52], [.72, .54], [.86, .60], [1, .62]]), r = t.h * pw(p, [[0, .30], [.2, .27], [.4, .255], [.62, .235], [.86, .20], [1, .22]]), e = pw(p, [[0, .9], [.18, .24], [1, .2]]);
      return st({ x: t.x + t.h * pw(p, [[0, 0], [.2, .01], [.36, .045], [.5, .02], [.66, 0], [1, 0]]), y: t.y + (y - .52) * t.h, rx: r, ry: r * e, I: 1.05, th: 1.5, occ: r * .74 * seg(p, .02, .16) });
    },
    ons: function (p) {
      var L = lobby(p), M = Math.min(W, H);
      if (p < .385) return st({ x: L.x, y: L.y, rx: L.rx, ry: L.ry, I: mix(1.25, .34, seg(p, .12, .30)), th: mix(2.4, 1.2, seg(p, 0, .3)) });
      if (p < .44) { var u = seg(p, .385, .44), r0 = M * .17; return st({ x: mix(L.x, W / 2, u), y: mix(L.y, H / 2, u), rx: mix(L.rx, r0, u), ry: mix(L.ry, r0, u), I: mix(.34, 1.2, u), th: 1.8 }); }
      if (p < .60) { var a = ap(p, .43, .44, .55); return st({ x: W / 2, y: H / 2, rx: a, ry: a, I: 1.2 * (1 - seg(p, .52, .56)), th: 1.8 }); }
      var c = cov[2], lx = c.x + .72 * c.w, ly = c.y + .47 * c.h;
      if (mob) { lx = W / 2; ly = H * .42; }
      if (p < .68) { var v = seg(p, .63, .68), r1 = M * .17; return st({ x: lx, y: ly, rx: r1 * v + 2, ry: r1 * v + 2, I: 1.2 * v, th: 1.8 }); }
      var b = ap(p, .67, .68, .80); return st({ x: lx, y: ly, rx: b, ry: b, I: 1.2 * (1 - seg(p, .76, .81)), th: 1.8 });
    },
    doc: function (p) { return st({ x: dc.x, y: dc.y, rx: dc.r + 16, ry: dc.r + 16, half: PI - .12, mid: PI + p * 5.2, I: 1, th: 1.8 }); },
    dial: function (p) { return st({ x: dl.x, y: dl.y, rx: dl.r, ry: dl.r, mid: PI / 2, half: .16, dim: .8, I: 1.1, th: 3, tk: 1, tr: -idx * .3, tn: 72 }); },
    space: function (p) { var b = Math.max(W, H * 1.5), z = Math.pow(7, seg(p, 0, .2)), r = WE.r * b * z; return st({ x: W * .5, y: H * .5, rx: r, ry: r, I: 1 - seg(p, .10, .17), th: 2 }); },
    jour: function (p) { return st({ x: jr.x, y: jr.y, rx: jr.r, ry: jr.r, mid: jprog * PI, half: Math.max(.02, jprog * PI), dim: .8, I: 1.05, th: Math.max(3, jr.r * .02) }); },
    clock: function (z) { return st({ x: z.x, y: z.c - yn, rx: z.r, ry: z.r, mid: (arc[0] + arc[1] / 2) * 2 * PI, half: Math.max(.001, arc[1] * PI), dim: .7, I: arc[1] ? 1.1 : 0, th: Math.max(2.5, z.r * .014), tk: 1, tr: 0, tn: 60 }); },
    end: function (z) { var v = seg(yn, z.t - H * .55, z.t - H * .08); return pwr(z.x, z.c - yn, z.r, { I: .12 + v }); }
  };
  RG.draw = 0;
  function at(z) {
    if (z.l === 0) return RG[z.n](z);
    var s = RG[z.n](pOf(z)); if (yn < z.t) s.y += z.t - yn; else if (yn > z.t + z.l) s.y -= yn - z.t - z.l; return s;
  }
  function ringNow() {
    var i = 0; while (i < Z.length - 1 && ys > Z[i].t + Z[i].l) i++;
    var b = Z[i]; if (i === 0 || ys >= b.t) return at(b);
    var a = Z[i - 1], e = a.t + a.l, gap = b.t - e, w = cl((ys - e) / gap), A = at(a), C = at(b), o = {}, u = sm(w);
    K.forEach(function (k) { o[k] = mix(A[k], C[k], u); });
    if (A.tn !== C.tn) o.tn = u < .5 ? A.tn : C.tn;
    // 가운데로 모이며 넘어간다. 사이가 길면(글 구역) 빛을 낮춘다
    if (gap > H * 1.6) { var fd = 1 - sm(Math.min(w, 1 - w) * gap / H * 2.2); o.I *= fd; o.dim *= fd; o.tk *= fd; }
    return o;
  }

  /* ── 치아: 첫 화면 두 장(꺼짐·켜짐) → 스크롤하면 층이 열리는 연속 장면 ── */
  var CX = .514, CY = .52;
  function place(p) {
    var h0 = hr.r * 2.18, hb = mob ? Math.min(H * .60, W * 1.5) : H * 1.0, X = mob ? .5 : 1;
    if (mob) return { x: W * .5, y: mix(hr.y, H * .345, seg(p, 0, .15)), h: mix(h0, hb, seg(p, .1, .3)) };
    return { x: W * pw(p, [[0, .77], [.14, .77], [.26, .66], [.46, .66], [.56, .34], [.66, .34], [.76, .66], [1, .64]]), y: H * .52, h: mix(h0, hb, seg(p, .05, .26)) };
  }
  var N = +B.getAttribute('data-frames') || 0, dir = innerWidth < 900 ? 'm' : 'p', stp = dir === 'm' ? 2 : 1, cnt = N ? Math.floor((N - 1) / stp) + 1 : 0, blobs = [], bm = new Map(), busy = {}, shown = -1, g2 = tc.getContext('2d'), started = false;
  tc.width = dir === 'm' ? 648 : 1080; tc.height = dir === 'm' ? 900 : 1500;
  function load() {
    if (started || !cnt) return; started = true;
    var order = [], seen = {}; [16, 8, 4, 2, 1].forEach(function (s) { for (var i = 0; i < cnt; i += s) if (!seen[i]) { seen[i] = 1; order.push(i); } });
    var run = function () { var i = order.shift(); if (i === undefined) return; fetch('/static/on/seq/' + dir + '/' + String(i * stp).padStart(3, '0') + '.webp').then(function (r) { return r.ok ? r.blob() : null; }).then(function (b) { if (b) { blobs[i] = b; if (i % 8 === 0) dec(i); } }).catch(function () {}).then(run); };
    for (var k = 0; k < 6; k++) run();
  }
  function dec(i) { if (i < 0 || i >= cnt || !blobs[i] || bm.has(i) || busy[i]) return; busy[i] = 1; createImageBitmap(blobs[i]).then(function (b) { busy[i] = 0; bm.set(i, b); if (bm.size > 40) { var far = -1, fd = 0; bm.forEach(function (v, k) { var d = Math.abs(k - shown); if (k % 8 && d > fd) { fd = d; far = k; } }); if (far >= 0) { bm.get(far).close(); bm.delete(far); } } }, function () { busy[i] = 0; }); }
  var pf = 0;
  function frame(t) {
    var i = Math.round(t * (cnt - 1)), v = i >= pf ? 1 : -1, k; pf = i; dec(i); for (k = 1; k < 6; k++) dec(i + k * v); dec(i - v);
    var best = -1; bm.forEach(function (_, n) { if (best < 0 || Math.abs(n - i) < Math.abs(best - i)) best = n; });
    if (best >= 0 && best !== shown) { shown = best; g2.clearRect(0, 0, tc.width, tc.height); g2.drawImage(bm.get(best), 0, 0, tc.width, tc.height); }
    return best >= 0;
  }
  function toothNow() {
    var a = SC.hero, b = SC.lays, c = SC.ons, p = pOf(b), P0, o = 1, t = 0;
    if (ys < b.t) { var u = sm((ys - a.t - a.l * .35) / (b.t - a.t - a.l * .35)), A = { x: hr.x, y: hr.y, h: hr.r * 2.18 }, C = place(0); P0 = { x: mix(A.x, C.x, u), y: mix(A.y, C.y, u) - (yn < 0 ? yn : 0), h: mix(A.h, C.h, u) }; }
    else { P0 = place(p); t = pw(p, [[0, 0], [.2, .03], [.42, .52], [.60, .60], [.84, .95], [1, 1]]); }
    var out = b.t + b.l; if (ys > out - H * .2) o = 1 - sm((ys - out + H * .2) / (H * .55));
    if (o <= 0) { if (tooth.style.visibility !== 'hidden') tooth.style.visibility = 'hidden'; return; }
    tooth.style.visibility = 'visible';
    var s = P0.h / H; tooth.style.height = H + 'px'; tooth.style.transform = 'translate3d(' + (P0.x - CX * .72 * P0.h).toFixed(1) + 'px,' + (P0.y - CY * P0.h).toFixed(1) + 'px,0) scale(' + s.toFixed(4) + ')'; tooth.style.opacity = o.toFixed(3);
    var useC = t > .004 && frame(t); tc.style.opacity = useC ? 1 : 0; tOff.style.opacity = useC ? 0 : 1; tOn.style.opacity = useC ? 0 : lit.toFixed(3);
  }

  /* ── 불 켜기 ── */
  var pwB = $('#pw'), pl = $('.pw-l'), ch = $$('h1 .c'), target = 1, t0 = 0, on = false;
  var FL = [[0, 0], [.10, .55], [.16, .08], [.24, .8], [.30, .22], [.46, 1], [1, 1]];
  function sw_(v, quick) { on = v; target = v ? 1 : 0; t0 = performance.now() - (quick ? 5000 : 0); pwB.setAttribute('aria-pressed', v); pl.textContent = v ? '끄기' : '켜기'; if (v) R.classList.add('lit'); }
  pwB.addEventListener('click', function () { sw_(!on); });
  function light(ts) {
    var e = (ts - t0) / 1000, v;
    if (on) { v = 0; for (var i = 1; i < FL.length; i++) if (e / 1.5 <= FL[i][0]) { v = mix(FL[i - 1][1], FL[i][1], (e / 1.5 - FL[i - 1][0]) / (FL[i][0] - FL[i - 1][0])); break; } if (e >= 1.5) v = 1; v = Math.max(v, 0); }
    else v = t0 ? 1 - cl(e / .35) : 0;
    if (ys > SC.hero.t + SC.hero.l * .6 && !on) sw_(true, true);
    if (v !== lit || e < 3) { lit = v; R.style.setProperty('--lx', v.toFixed(3)); ch.forEach(function (c, i) { var u = on ? cl((e - .35 - i * .075) / .55) : v; if (c._u !== u) { c._u = u; c.style.setProperty('--on', sm(u).toFixed(3)); } }); }
  }

  /* ── 장면 ── */
  var vis = function (e, v) { var h = v <= .002; if (e._h !== h) { e._h = h; e.style.visibility = h ? 'hidden' : 'visible'; } if (!h) e.style.opacity = v.toFixed(3); };
  var inR = function (z, m) { return yn > z.t - H * (1 + (m || 0)) && yn < z.t + z.l + H; };
  function scenes() {
    var p, v, i;
    if (inR(SC.lays)) {
      p = pOf(SC.lays); var pre = (ys - SC.lays.t) / H;          // 앞 장면이 넘어오는 동안부터 문장이 켜진다
      v = Math.min(sm((pre + .55) / .4), 1 - seg(p, .13, .19)); vis(say, v); say.style.transform = 'translate3d(' + (-seg(p, .12, .2) * 60).toFixed(1) + 'px,0,0)';
      sayP.forEach(function (s, k) { s.style.opacity = (.12 + .88 * sm((pre + .42 - k * .11) / .2)).toFixed(3); });
      [[.20, .27, .43, .48], [.50, .56, .64, .69], [.73, .80, 1.2, 1.3]].forEach(function (a, k) { v = win(p, a[0], a[1], a[2], a[3]); vis(layE[k], v); layE[k].style.transform = mob ? 'translate3d(0,' + ((1 - v) * 24).toFixed(1) + 'px,0)' : 'translate3d(0,calc(-50% + ' + ((1 - v) * (p < a[1] ? 60 : -60)).toFixed(1) + 'px),0)'; });
    }
    if (inR(SC.ons)) {
      p = pOf(SC.ons); var L = lobby(p), M = Math.min(W, H), z;
      oimg[0].style.transform = 'translate3d(' + L.tx.toFixed(2) + 'px,' + L.ty.toFixed(2) + 'px,0) scale(' + L.z.toFixed(4) + ')';
      figs[0].style.opacity = (yn < SC.ons.t ? 0 : seg(p, .015, .13)).toFixed(3); figs[0].style.setProperty('--sh', seg(p, .2, .3).toFixed(2));
      v = Math.min(sm(((ys - SC.ons.t) / H + .45) / .3), 1 - seg(p, .05, .10)); vis(onsH, v); onsH.style.transform = 'translate3d(0,' + (H * (mob ? .27 : .30)).toFixed(1) + 'px,0)';
      var C2 = p < .44 ? 0 : ap(p, .43, .44, .55), c3 = cov[2], lx = mob ? W / 2 : c3.x + .72 * c3.w, ly = mob ? H * .42 : c3.y + .47 * c3.h, C3 = p < .68 ? 0 : ap(p, .67, .68, .80);
      figs[1].style.visibility = C2 && C3 < dg() ? 'visible' : 'hidden'; figs[1].style.clipPath = C2 > dg() ? 'none' : 'circle(' + C2.toFixed(1) + 'px at 50% 50%)';
      z = mob ? mix(1.2, 1.04, seg(p, .42, .68)) : mix(1.44, 1.27, seg(p, .42, .68)); oimg[1].style.transform = 'translate3d(' + (mob ? cov[1].x - cov[1].w * (z - 1) * .5 : cov[1].x * z).toFixed(1) + 'px,' + (cov[1].y - cov[1].h * (z - 1) * .3).toFixed(1) + 'px,0) scale(' + z.toFixed(4) + ')'; figs[1].style.setProperty('--sh', seg(p, .5, .56).toFixed(2));
      figs[2].style.visibility = C3 ? 'visible' : 'hidden'; figs[2].style.clipPath = C3 > dg() * 1.02 && p > .82 ? 'none' : 'circle(' + C3.toFixed(1) + 'px at ' + lx.toFixed(1) + 'px ' + ly.toFixed(1) + 'px)';
      z = mix(1.18, 1, seg(p, .66, .95)); oimg[2].style.transform = 'translate3d(' + (c3.x - c3.w * (z - 1) * .72).toFixed(1) + 'px,' + (c3.y - c3.h * (z - 1) * .47).toFixed(1) + 'px,0) scale(' + z.toFixed(4) + ')'; oimg[2].style.opacity = mix(.22, 1, seg(p, .79, .86)).toFixed(3); figs[2].style.setProperty('--sh', seg(p, .8, .86).toFixed(2));
      [[.26, .32, .37, .41], [.53, .58, .62, .66], [.85, .90, 1.2, 1.3]].forEach(function (a, k) { v = win(p, a[0], a[1], a[2], a[3]); vis(caps[k], v); caps[k].style.transform = 'translate3d(0,' + ((1 - v) * (p < a[1] ? 70 : -40)).toFixed(1) + 'px,0)'; });
    }
    if (inR(SC.doc)) {
      p = pOf(SC.doc); docBg.style.transform = 'translate3d(' + mix(W * .16, -W * .30, p).toFixed(1) + 'px,0,0)';
      portB.style.opacity = seg(p, .47, .53).toFixed(3);
      [[-.2, -.1, .22, .27], [.27, .33, .47, .52], [.52, .58, .72, .77], [.77, .83, 1.2, 1.3]].forEach(function (a, k) { v = win(p, a[0], a[1], a[2], a[3]); vis(docS[k], v); var d = (1 - v) * (p < a[1] ? 60 : -60); docS[k].style.transform = mob ? 'translate3d(0,' + d.toFixed(1) + 'px,0)' : 'translate3d(0,calc(-50% + ' + d.toFixed(1) + 'px),0)'; });
    }
    if (mob) return;
    if (inR(SC.dial)) {
      p = pOf(SC.dial) * 6 - .5; i = Math.floor(p); idx = cl(i + sm((p - i - .32) / .36), 0, 5);
      var cur = Math.round(idx);
      names.forEach(function (n, k) { var a = (k - idx) * 17.2, f = Math.abs(k - idx); n.style.transform = 'translate3d(' + dl.x + 'px,0,0) rotate(' + a.toFixed(2) + 'deg) translate3d(' + (dl.r + 34) + 'px,0,0)'; n.style.opacity = cl(1.25 - f * .30).toFixed(2); if ((k === cur) !== !!n._c) { n._c = k === cur; n.classList.toggle('now', n._c); } });
      txs.forEach(function (t, k) { var d = k - idx; v = cl(1 - Math.abs(d) * 2.2); vis(t, v); t.style.transform = 'translate3d(0,' + (d * 90).toFixed(1) + 'px,0)'; });
    }
    if (inR(SC.space)) {
      p = pOf(SC.space); z = Math.pow(7, seg(p, 0, .2)); winI.style.transform = 'scale(' + z.toFixed(4) + ')'; vis(winB, 1 - seg(p, .11, .18));
      strip.style.transform = 'translate3d(' + mix(W * .04 + (1 - seg(p, .10, .26)) * W * .22, -(sw - W), cl((p - .32) / .66)).toFixed(1) + 'px,0,0)';
    }
    if (inR(SC.jour)) {
      p = pOf(SC.jour) * 5.2; i = cl(Math.floor(p), 0, 4); jprog = cl((i + sm((p - i) / .55)) / 5, .0, 1); if (p >= 5) jprog = 1;
      if (jn._i !== i) { jn._i = i; jn.textContent = i + 1; jli.forEach(function (l, k) { l.classList.toggle('now', k === i); }); }
    }
  }

  /* 글이 낱말씩 켜지는 큰 문장 */
  var fills = $$('.fill').map(function (f) {
    $$('.ph', f).forEach(function (s) { s.innerHTML = s.textContent.split(/(\s+)/).map(function (w) { return /^\s*$/.test(w) ? w : '<span class="wd">' + Array.from(w).join('</span><span class="wd">') + '</span>'; }).join(''); });
    return { e: f, w: $$('.wd', f), t: 0 };
  });

  /* 등장 */
  var rv = $$('.phil-s,.phil-g p,.pr li,.dial-h .lead,.dial-f>*,.cs-h .lead,.cs li,.cs-m,.note,.visit dl,.visit-t .hrs,.hsum,.visit-t .acts,.rg-p p,.care li,.region .chips,.faq details,.hub-h p,.hubs li,.end p,.end .bt,.stats li');
  rv.forEach(function (e) { e.classList.add('rv'); var s = Array.prototype.indexOf.call(e.parentNode.children, e); e.style.setProperty('--dl', Math.min(s % 6, 5) * .06 + 's'); });
  var io = new IntersectionObserver(function (es) { es.forEach(function (x) { if (x.isIntersecting) { (x.target._t || [x.target]).forEach(function (e) { e.classList.add('in'); }); io.unobserve(x.target); } }); }, { rootMargin: '0px 0px -8% 0px' });
  rv.forEach(function (e) { io.observe(e); });
  $$('h2').forEach(function (h) { var l = $$('.ln', h); if (l.length) { h._t = l; io.observe(h); } });
  // 옆으로 흐르는 사진은 미리 받아 둔다
  var pre = new IntersectionObserver(function (es) { es.forEach(function (x) { if (x.isIntersecting) { $$('img[loading=lazy]', x.target).forEach(function (i) { i.loading = 'eager'; }); pre.unobserve(x.target); } }); }, { rootMargin: '150% 0px' });
  $$('.space,.ons,.dial-s,.doc').forEach(function (e) { pre.observe(e); });
  $$('.names button').forEach(function (b, i) { b.addEventListener('click', function () { scrollTo({ top: SC.dial.t + SC.dial.l * (i + .5) / 6, behavior: 'smooth' }); }); });
  $$('.txs a').forEach(function (a) { a.addEventListener('focus', function () { if (mob) return; var i = +a.closest('.tx').dataset.i; if (Math.round(idx) !== i) scrollTo(0, SC.dial.t + SC.dial.l * (i + .5) / 6); }); });
  addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') { R.style.setProperty('--mx', e.clientX + 'px'); R.style.setProperty('--my', e.clientY + 'px'); } }, { passive: true });

  /* ── 한 박자 ── */
  var lt = 0, tone = 0, ly = yn;
  function loop(ts) {
    var dt = Math.min(.05, (ts - lt) / 1000 || .016); lt = ts; yn = Math.max(0, scrollY);
    ys += (yn - ys) * (1 - Math.exp(-dt * 11)); if (Math.abs(yn - ys) < .3 || Math.abs(yn - ys) > H * 6) ys = yn;
    light(ts); if (RG.draw < 1 && ts > RG.t) RG.draw = sm((ts - RG.t) / 1100);
    // 밤 ↔ 낮
    var m = yn + H * .55, tv = 0, i; for (i = 0; i < tones.length; i++) { var a = tones[i], b = i ? tones[i - 1].v : a.v; if (m > a.t - H * .2) tv = mix(b, a.v, sm((m - a.t + H * .2) / (H * .4))); }
    if (tv !== tone) { tone = tv; B.style.setProperty('--t', tv.toFixed(3)); B.style.setProperty('--k', cl((tv - .5) * 7 + .5).toFixed(3)); }
    scenes(); toothNow(); draw(ringNow(), tone);
    fills.forEach(function (f) { var u = (yn + H * .86 - f.t) / (H * .62); if (u > -.1 && u < 1.6 || f.u === undefined) { f.u = u; f.w.forEach(function (w, k) { w.style.opacity = (.14 + .86 * sm((u * 1.25 - k / f.w.length) / .22)).toFixed(3); }); } });
    var ev = seg(yn, Z[Z.length - 1].t - H * .5, Z[Z.length - 1].t - H * .08); if (endr._v !== ev) { endr._v = ev; endr.style.setProperty('--eo', ev.toFixed(3)); }
    if (Math.abs(yn - ly) > 6) { hd.classList.toggle('up', yn > ly && yn > H * .8 && mn.hidden); hd.classList.toggle('sk', yn > 60); ly = yn; }
    requestAnimationFrame(loop);
  }
  function fm() { measure(); fills.forEach(function (f) { f.t = top(f.e); f.u = undefined; }); }
  fm(); RG.t = performance.now() + 250;
  setTimeout(function () { if (!on) sw_(true, scrollY > H); }, 1150);
  setTimeout(load, 1600);
  requestAnimationFrame(loop);
  var rt; addEventListener('resize', function () { if (R.clientWidth === W && Math.abs(innerHeight - H) < 140 && mob) return; clearTimeout(rt); rt = setTimeout(fm, 120); });
  addEventListener('load', fm); if (D.fonts && D.fonts.ready) D.fonts.ready.then(fm);
  new ResizeObserver(function () { clearTimeout(rt); rt = setTimeout(fm, 200); }).observe($('#main'));
  window.__on = { get z() { return Z; }, get s() { return ringNow(); }, fm: fm };
})();
