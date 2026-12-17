/* 칼럼 편집기 — 본문 영상 넣기 (파일 올리기 / 유튜브 주소). src/lib/article-video.ts 와 짝. */
(function () {
  var PART = 10 * 1024 * 1024, MAX = 200 * 1024 * 1024, saved = null;
  var $ = function (id) { return document.getElementById(id); };
  var editor = function () { return $('rteEditor'); };
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function note(text, bad) { var n = $('rteVideoNote'); if (n) { n.textContent = text || ''; n.style.color = bad ? '#B23A2E' : '#5a6478'; } }
  function changed() { if (window.afterChange) window.afterChange(); }
  function today() { return new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10); }

  // 파일 창·주소 칸을 누르면 커서 자리를 잃으므로, 영상 칸을 열 때 자리를 기억해 둔다
  function remember() {
    var s = window.getSelection();
    if (s && s.rangeCount && editor().contains(s.getRangeAt(0).commonAncestorContainer)) saved = s.getRangeAt(0).cloneRange();
  }
  document.addEventListener('selectionchange', function () { if (editor()) remember(); });
  function insertFigure(fig) {
    var ed = editor(), at = null;
    if (saved && ed.contains(saved.startContainer)) {
      at = saved.startContainer;
      while (at && at !== ed && at.parentNode !== ed) at = at.parentNode;
      if (at === ed) at = ed.childNodes[saved.startOffset - 1] || null;
    }
    if (at) ed.insertBefore(fig, at.nextSibling); else ed.appendChild(fig);
    var next = fig.nextElementSibling;
    if (!next) { next = document.createElement('p'); next.innerHTML = '<br>'; ed.appendChild(next); }
    saved = document.createRange(); saved.setStart(next, 0); saved.collapse(true);
    fig.scrollIntoView({ block: 'center' });
  }
  function figure(inner, tall) {
    var f = document.createElement('figure');
    f.className = 'art-video' + (tall ? ' is-tall' : '');
    f.setAttribute('contenteditable', 'false');
    f.setAttribute('data-added', today());
    f.innerHTML = inner + '<figcaption contenteditable="true"></figcaption>';
    return f;
  }

  window.rteVideoToggle = function () {
    var p = $('rteVideoPanel'), open = p.style.display !== 'none';
    if (!open) { remember(); note(''); }
    p.style.display = open ? 'none' : 'block';
    $('rteVideoBtn').classList.toggle('on', !open);
  };

  window.rteVideoYoutube = function () {
    var raw = $('rteVideoUrl').value.trim();
    var m = raw.match(/(?:youtube(?:-nocookie)?\.com\/(?:shorts\/|embed\/|live\/|watch\?(?:[^#]*&)?v=)|youtu\.be\/)([\w-]{11})/);
    if (!m) { note('유튜브 영상 주소를 넣어 주세요. 예: https://www.youtube.com/shorts/…', true); return; }
    insertFigure(figure('<iframe src="https://www.youtube-nocookie.com/embed/' + m[1] + '?playsinline=1&amp;rel=0" title="유튜브 영상" loading="lazy" allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>', /\/shorts\//.test(raw)));
    $('rteVideoUrl').value = ''; note('영상을 넣었습니다. 영상 아래에 설명을 적어 주세요.'); changed();
  };

  // 아이폰 고효율(HEVC) 영상은 윈도우·안드로이드에서 안 나오는 경우가 많아 올리기 전에 막는다
  // 화면 정보가 든 상자(moov)만 찾아 읽는다 — 영상 데이터까지 훑으면 우연히 같은 글자가 나올 수 있다
  function codec(file) {
    var read = function (from, to) { return file.slice(from, to).arrayBuffer().then(function (b) { return new Uint8Array(b); }); };
    var text = function (u) { return new TextDecoder('latin1').decode(u); };
    var num = function (u, i) { return ((u[i] << 24) >>> 0) + (u[i + 1] << 16) + (u[i + 2] << 8) + u[i + 3]; };
    function walk(at, n) {
      if (at + 8 > file.size || n > 200) return Promise.resolve('ok');
      return read(at, at + 16).then(function (h) {
        var type = text(h.slice(4, 8)), size = num(h, 0);
        if (at === 0 && type !== 'ftyp') return 'bad';
        if (size === 1) size = num(h, 8) * 4294967296 + num(h, 12); else if (size === 0) size = file.size - at;
        if (size < 8) return 'bad';
        if (type !== 'moov') return walk(at + size, n + 1);
        return read(at, at + Math.min(size, 20 * 1024 * 1024)).then(function (m) { return /stsd[\s\S]{12}(hvc1|hev1|dvh1|dvhe|av01)/.test(text(m)) ? 'hevc' : 'ok'; });
      });
    }
    return walk(0, 0);
  }
  // 크기(가로·세로)와 첫 화면 사진
  function inspect(file) {
    return new Promise(function (ok, no) {
      var v = document.createElement('video'), url = URL.createObjectURL(file), done = false;
      var end = function (fn, arg) { if (done) return; done = true; clearTimeout(timer); fn(arg); setTimeout(function () { URL.revokeObjectURL(url); }, 1000); };
      var timer = setTimeout(function () { end(no, new Error('영상을 읽지 못했습니다.')); }, 20000);
      v.muted = true; v.playsInline = true; v.preload = 'auto';
      v.onerror = function () { end(no, new Error('이 브라우저에서 재생되지 않는 영상입니다. MP4(H.264)로 저장해 주세요.')); };
      v.onloadeddata = function () { v.currentTime = Math.min(0.6, (v.duration || 1) / 3); };
      v.onseeked = function () {
        var w = v.videoWidth, h = v.videoHeight;
        if (!w || !h) { end(no, new Error('화면이 없는 파일입니다.')); return; }
        var k = Math.min(1, 1080 / Math.max(w, h)), cv = document.createElement('canvas');
        cv.width = Math.round(w * k); cv.height = Math.round(h * k);
        cv.getContext('2d').drawImage(v, 0, 0, cv.width, cv.height);
        cv.toBlob(function (b) { end(ok, { w: w, h: h, poster: b }); }, 'image/jpeg', 0.82);
      };
      v.src = url;
    });
  }
  function call(path, opt) {
    return fetch(path, opt).then(function (r) {
      if (r.redirected) throw new Error('로그인이 풀렸습니다. 새 창에서 다시 로그인한 뒤 올려 주세요.');
      return r.json();
    }).then(function (d) { if (!d.ok) throw new Error(d.error || '올리지 못했습니다.'); return d; });
  }
  function json(body) { return { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }; }
  function retry(fn, n) { return fn().catch(function (e) { if (n <= 1) throw e; return new Promise(function (r) { setTimeout(r, 1500); }).then(function () { return retry(fn, n - 1); }); }); }

  window.rteVideoFile = function (file) {
    if (!file) return;
    if (file.size > MAX) { note('200MB 이하 영상만 올릴 수 있습니다. (현재 ' + Math.round(file.size / 1048576) + 'MB)', true); return; }
    var box, up, info;
    note('영상을 확인하고 있습니다…');
    codec(file).then(function (c) {
      if (c === 'bad') throw new Error('MP4 또는 MOV 영상만 올릴 수 있습니다.');
      if (c === 'hevc') throw new Error('아이폰 고효율(HEVC) 영상이라 일부 휴대폰과 PC에서 나오지 않습니다. MP4(H.264)로 저장한 파일을 올려 주세요.');
      return inspect(file);
    }).then(function (i) {
      info = i;
      box = figure('<div class="art-video-wait"><b>0%</b><span>영상을 올리는 중입니다</span></div>', i.h > i.w);
      box.classList.add('is-uploading'); insertFigure(box); note('');
      return call('/admin/video/start', json({ size: file.size }));
    }).then(function (d) {
      up = d; var parts = [], n = Math.ceil(file.size / PART), chain = Promise.resolve();
      for (var i = 0; i < n; i++) (function (i) {
        chain = chain.then(function () {
          if (!box.isConnected) throw new Error('stopped');
          return retry(function () { return call('/admin/video/part?key=' + up.key + '&id=' + encodeURIComponent(up.id) + '&n=' + (i + 1), { method: 'POST', body: file.slice(i * PART, (i + 1) * PART) }); }, 3);
        }).then(function (p) {
          parts.push({ partNumber: i + 1, etag: p.etag });
          var b = box.querySelector('.art-video-wait b'); if (b) b.textContent = Math.round((i + 1) / n * 96) + '%';
        });
      })(i);
      return chain.then(function () { return call('/admin/video/finish', json({ key: up.key, id: up.id, parts: parts })); });
    }).then(function (d) {
      var fd = new FormData(); fd.append('file', new File([info.poster], 'poster.jpg', { type: 'image/jpeg' }));
      return call('/admin/upload', { method: 'POST', body: fd }).then(function (p) { return { url: d.url, poster: p.url }; }, function () { return { url: d.url, poster: '' }; });
    }).then(function (r) {
      var wait = box.querySelector('.art-video-wait'), t = document.createElement('div');
      t.innerHTML = '<video controls playsinline preload="metadata" width="' + info.w + '" height="' + info.h + '" src="' + esc(r.url) + '"' + (r.poster ? ' poster="' + esc(r.poster) + '"' : '') + ' style="aspect-ratio:' + info.w + '/' + info.h + '"></video>';
      wait.replaceWith(t.firstChild); box.classList.remove('is-uploading');
      note('영상을 넣었습니다. 영상 아래에 설명을 적어 주세요.'); changed();
    }).catch(function (e) {
      if (up && up.id) fetch('/admin/video/abort', json({ key: up.key, id: up.id })).catch(function () {});
      if (box) box.remove(); changed();
      if (e.message !== 'stopped') note('영상을 올리지 못했습니다. ' + e.message, true);
    });
  };

  // 저장 전 확인 (admin.tsx syncEditor 가 부른다)
  window.rteVideoBusy = function () { return !!document.querySelector('#rteEditor .art-video.is-uploading'); };

  // 본문의 영상을 누르면 나오는 작은 메뉴
  function prepare(fig) {
    fig.setAttribute('contenteditable', 'false');
    var cap = fig.querySelector('figcaption');
    if (!cap) { cap = document.createElement('figcaption'); fig.appendChild(cap); }
    cap.setAttribute('contenteditable', 'true');
  }
  window.rteVideoSelect = function (fig) {
    prepare(fig);
    fig.classList.add('is-selected');
    if (fig.querySelector('.img-bar')) return;
    var bar = document.createElement('div'); bar.className = 'img-bar'; bar.contentEditable = 'false';
    bar.innerHTML = '<button type="button" data-v="play" title="재생 확인"><i class="fas fa-play"></i></button>' +
      '<button type="button" data-v="tall" title="세로 영상 / 가로 영상 바꾸기"><i class="fas fa-rotate"></i></button>' +
      '<button type="button" data-v="del" title="삭제"><i class="fas fa-trash"></i></button>';
    fig.appendChild(bar);
    if (fig.querySelector('video')) bar.querySelector('[data-v=tall]').remove();
    bar.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return; e.stopPropagation();
      var v = b.getAttribute('data-v'), media = fig.querySelector('video');
      if (v === 'del') { if (confirm('영상을 본문에서 뺄까요?')) { fig.remove(); changed(); } }
      else if (v === 'tall') { fig.classList.toggle('is-tall'); changed(); }
      else if (media) { if (media.paused) media.play(); else media.pause(); }
      else { window.open('https://www.youtube.com/watch?v=' + fig.querySelector('iframe').src.match(/embed\/([\w-]{11})/)[1], '_blank', 'noopener'); }
    });
  };
  // 저장된 글을 다시 열었을 때 — 비어 있어서 지워진 설명 칸을 되살린다
  document.querySelectorAll('#rteEditor .art-video').forEach(prepare);
})();
