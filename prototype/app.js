/* 쿨쿨 오피스 프로토타입 */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  var KEY = 'kk-office-v1';
  var view = $('#view');

  /* ---------- 상태 ---------- */
  function seed() {
    return {
      role: 'marketer', seq: 10, answered: [],
      kb: KK.KB.map(function (k) { return Object.assign({}, k); }),
      chat: [],
      items: [
        { id: 'i4', title: '블로그: 잠 못 드는 밤, 이렇게 해 보세요', recipe: '하나로 다섯 채널', by: 'marketer', at: '11월 30일 17:10', status: '반려',
          text: '잠들기 1시간 전 화면을 줄이면 수면의 질 30% 향상!\n침대에서는 잠자기 외의 활동을 줄여 보세요.', note: '30%라는 수치의 근거 자료가 없어요. 수치를 빼고 다시 올려 주세요.' },
        { id: 'i3', title: '상세페이지 초안: 7일 꿀잠 챌린지', recipe: '상세페이지 초안', by: 'designer', at: '12월 1일 16:30', status: '대기',
          text: '1. 첫 화면: "잠들기 어려운 밤, 혼자 고민하지 마세요"\n2. 이런 분께: 아침이 힘든 분 / 잠들기까지 오래 걸리는 분\n3. 진행: 카카오톡 채널에서 7일 동안 매일 아침 1분 수면일기', note: '' },
        { id: 'i2', title: '4주 프로그램 광고 문구 10종', recipe: '광고 문구 10종', by: 'marketer', at: '12월 1일 14:05', status: '대기',
          text: '1. 잠들기 어려운 밤, 습관부터\n2. 하루 만에 달라지는 아침, 시작해 볼까요?\n3. 다정하게, 꾸준하게. 쿨쿨 수면 코칭', note: '' },
        { id: 'i1', title: '인스타 카드뉴스: 겨울 아침, 커튼부터 여세요', recipe: '카드뉴스 자동 배치', by: 'designer', at: '12월 1일 10:20', status: '승인',
          text: '1장: 겨울 아침, 커튼부터 여세요\n2장: 일어난 뒤 30분 안에 밝은 빛을 쬐면 몸이 아침을 알아차려요\n3장: 해가 늦게 뜨면 실내 조명을 밝게', note: '' }
      ]
    };
  }
  var S;
  try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) { S = null; }
  if (!S || !S.items) S = seed();
  KK.state = S;
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* 저장 불가 시 무시 */ } }
  function me() { return KK.ROLES[S.role]; }
  function now() { var d = new Date(); return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }

  /* ---------- 공통 ---------- */
  var toastT;
  function toast(msg) {
    var t = $('#toast'); t.textContent = msg; t.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('on'); }, 2600);
  }
  var ICON = {
    chat: '<path d="M6 8h28v18H16l-8 7v-7H6z" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/><circle cx="14" cy="17" r="2"/><circle cx="20" cy="17" r="2"/><circle cx="26" cy="17" r="2"/>',
    write: '<path d="M8 32l2-8L27 7l6 6-17 17z" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/><path d="M24 10l6 6" stroke="currentColor" stroke-width="2.5"/>',
    image: '<rect x="5" y="8" width="30" height="24" rx="3" fill="none" stroke="currentColor" stroke-width="2.5"/><circle cx="27" cy="15" r="3"/><path d="M5 28l9-9 7 7 4-4 10 10" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/>',
    inbox: '<path d="M6 10h28v20H6z" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/><path d="M6 11l14 11 14-11" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/>',
    approve: '<rect x="7" y="6" width="26" height="30" rx="3" fill="none" stroke="currentColor" stroke-width="2.5"/><path d="M13 21l5 5 9-10" fill="none" stroke="#ff7a59" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>',
    stats: '<path d="M6 33h28" stroke="currentColor" stroke-width="2.5"/><rect x="9" y="20" width="5" height="11"/><rect x="18" y="13" width="5" height="18"/><rect x="27" y="7" width="5" height="24" fill="#ff7a59"/>'
  };
  function icon(n) { return '<svg viewBox="0 0 40 40" fill="currentColor" aria-hidden="true">' + ICON[n] + '</svg>'; }
  function back() { return '<a class="back" href="#home">← 처음으로</a>'; }
  function loading(msg) { return '<div class="panel loading"><span class="dots"><i></i><i></i><i></i></span>' + esc(msg) + '</div>'; }
  function pending() { return S.items.filter(function (i) { return i.status === '대기'; }); }

  /* ---------- 신호등 검사 ---------- */
  function check(text) {
    var hits = [];
    KK.RULES.forEach(function (r) {
      var re = new RegExp(r.re.source, 'g'), m;
      while ((m = re.exec(text))) {
        if (!m[0].length) { re.lastIndex++; continue; }
        hits.push({ lv: r.lv, why: r.why, alt: r.alt, word: m[0], i: m.index, end: m.index + m[0].length });
      }
    });
    hits.sort(function (a, b) { return a.i - b.i || (a.lv === 'r' ? -1 : 1); });
    var kept = [];
    hits.forEach(function (h) {
      if (!kept.some(function (k) { return h.i < k.end && h.end > k.i; })) kept.push(h);
    });
    var lv = kept.some(function (h) { return h.lv === 'r'; }) ? 'r' : kept.some(function (h) { return h.lv === 'y'; }) ? 'y' : 'g';
    return { lv: lv, hits: kept };
  }
  var LV = { r: ['빨강', '사용할 수 없는 표현이 있어요', '빨간 표현을 바꿔야 승인 요청을 보낼 수 있어요.'],
    y: ['노랑', '확인이 필요한 표현이 있어요', '근거를 확인한 뒤 승인 요청을 보내 주세요.'],
    g: ['초록', '사용해도 좋아요', '금지 표현이 없고, 검수된 자료로 만들었어요.'] };
  function pill(lv) { return '<span class="pill ' + lv + '">' + LV[lv][0] + '</span>'; }
  function signalHtml(res, fixable) {
    var h = '<div class="sig ' + res.lv + '"><span class="lamp" aria-hidden="true"><i></i><i></i><i></i></span><div><b>' +
      LV[res.lv][0] + ': ' + LV[res.lv][1] + '</b><p>' + LV[res.lv][2] + '</p></div></div>';
    if (res.hits.length) {
      h += '<ul class="hits">' + res.hits.map(function (x, n) {
        var canFix = fixable && x.alt.charAt(0) !== '(';
        var del = fixable && x.alt === '(삭제)';
        return '<li>' + pill(x.lv) + '<b>"' + esc(x.word) + '"</b><span>' + esc(x.why) + '</span>' +
          (canFix ? '<button class="btn sm ghost" data-fix="' + n + '">"' + esc(x.alt) + '"로 바꾸기</button>' : '') +
          (del ? '<button class="btn sm ghost" data-fix="' + n + '">지우기</button>' : '') +
          (!canFix && !del ? '<span class="pill n">' + esc(x.alt) + '</span>' : '') + '</li>';
      }).join('') + '</ul>';
    }
    return h;
  }
  function marked(text) {
    var res = check(text), out = '', p = 0;
    res.hits.forEach(function (h) { out += esc(text.slice(p, h.i)) + '<mark class="' + h.lv + '">' + esc(h.word) + '</mark>'; p = h.end; });
    return out + esc(text.slice(p));
  }

  /* ---------- 지식창고 검색 ---------- */
  function search(q, all) {
    return S.kb.filter(function (k) { return all || k.status === '검수 완료'; })
      .map(function (k) { return { k: k, n: k.tags.filter(function (t) { return q.indexOf(t) > -1; }).length + (q.indexOf(k.title) > -1 ? 2 : 0) }; })
      .filter(function (x) { return x.n > 0; })
      .sort(function (a, b) { return b.n - a.n; })
      .map(function (x) { return x.k; });
  }

  /* ---------- 오늘 할 일 ---------- */
  function todos() {
    var t = [], mine = S.items.filter(function (i) { return i.by === S.role; });
    var rej = mine.filter(function (i) { return i.status === '반려'; });
    if (S.role === 'ceo' && pending().length) t.push(['승인을 기다리는 글 ' + pending().length + '건 확인하기', '#approve']);
    if (rej.length) t.push(['반려된 글 ' + rej.length + '건 고치기 ("' + rej[0].note.slice(0, 18) + '…")', '#approve']);
    var left = KK.INBOX.filter(function (q) { return S.answered.indexOf(q.id) < 0; }).length;
    if ((S.role === 'marketer' || S.role === 'ceo') && left) t.push(['고객 문의 ' + left + '건 답하기', '#inquiry']);
    var sug = { marketer: ['1월 콘텐츠 캘린더 만들기', '#write/cal'], designer: ['겨울 아침 카드뉴스 배치하기', '#write/card'],
      planner: ['이번 주 주간 리포트 확인하기', '#write/report'], ceo: ['이번 주 성과 보기', '#stats'] }[S.role];
    t.push(sug);
    if (S.role === 'planner') t.push(['검수 대기 자료 1건 전문가에게 보내기', '#kb']);
    return t.slice(0, 3);
  }

  /* ---------- 홈 ---------- */
  function home() {
    var h = new Date().getHours();
    var hi = h < 12 ? '좋은 아침이에요' : h < 18 ? '좋은 오후예요' : '오늘 하루도 수고 많았어요';
    var n = pending().length;
    var tiles = [
      ['chat', '#chat', '쿨비에게 묻기', '궁금한 것을 말로 물어보세요'],
      ['write', '#write', '글 만들기', '인스타·블로그·광고·보고서'],
      ['image', '#image', '이미지 만들기', '브랜드 스타일 시안 4장'],
      ['inbox', '#inquiry', '고객 문의 답하기', '답변 초안을 바로 만들어요'],
      ['approve', '#approve', '승인함', S.role === 'ceo' ? '확인을 기다리는 글' : '내 글의 승인 상태'],
      ['stats', '#stats', '이번 주 성과', '잘된 글과 아낀 시간']
    ];
    view.innerHTML =
      '<div class="hello"><div><h1>' + esc(me().name) + '님, ' + hi + '</h1><p class="sub">' + esc(me().label) +
      ' 화면입니다. 아래 큰 버튼 중 하나를 누르면 시작해요.</p></div>' +
      '<div class="panel today"><h2>오늘 할 일 3가지</h2><ol>' + todos().map(function (t) {
        return '<li><a href="' + t[1] + '">' + esc(t[0]) + '</a></li>'; }).join('') + '</ol></div></div>' +
      '<nav class="big6" aria-label="주요 기능">' + tiles.map(function (t) {
        return '<a class="big" href="' + t[1] + '">' + icon(t[0]) + '<b>' + t[2] + '</b><span>' + t[3] + '</span>' +
          (t[0] === 'approve' && n ? '<em class="badge" aria-label="대기 ' + n + '건">' + n + '</em>' : '') + '</a>';
      }).join('') + '</nav>' +
      '<section class="panel recent"><div class="row" style="justify-content:space-between"><h2>최근 작업</h2><a class="btn sm ghost" href="#kb">지식창고 보기</a></div><ul>' + S.items.slice(0, 4).map(function (i) {
        return '<li><span class="t">' + esc(i.title) + '</span>' + statusPill(i.status) + '<small>' + esc(KK.ROLES[i.by].name) + ' · ' + esc(i.at) + '</small></li>';
      }).join('') + '</ul></section>';
  }
  function statusPill(s) { return '<span class="pill ' + ({ '대기': 'y', '승인': 'g', '반려': 'r' }[s]) + '">' + (s === '대기' ? '승인 대기' : s) + '</span>'; }

  /* ---------- 글 만들기 (레시피 3단계) ---------- */
  var W = null;
  function steps(n) {
    return '<ol class="steps">' + ['1. 고르기', '2. 확인하기', '3. 내보내기'].map(function (s, i) {
      return '<li class="' + (i + 1 === n ? 'on' : i + 1 < n ? 'done' : '') + '">' + s + '</li>'; }).join('') + '</ol>';
  }
  function write(param) {
    var r = KK.RECIPES.filter(function (x) { return x.id === param; })[0];
    if (r && r.link) { location.hash = r.link; return; }
    if (!r) {
      W = null;
      var list = KK.RECIPES.slice().sort(function (a, b) { return (b.role === S.role) - (a.role === S.role); });
      view.innerHTML = back() + '<h1>무엇을 만들까요?</h1><p class="sub">버튼을 누르면 쿨비가 순서대로 물어봐요. 내 역할의 레시피가 앞에 있어요.</p>' + steps(1) +
        '<div class="recipes">' + list.map(function (x) {
          return '<button class="rcp" data-go="' + x.id + '">' + (x.role === S.role ? '<span class="mine">내 레시피</span>' : '<span class="mine">' + KK.ROLES[x.role].label + '</span>') +
            '<b>' + esc(x.title) + '</b><span>' + esc(x.desc) + '</span></button>';
        }).join('') + '</div>';
      $$('[data-go]').forEach(function (b) { b.onclick = function () { location.hash = '#write/' + b.getAttribute('data-go'); }; });
      return;
    }
    if (!W || W.r !== r) {
      W = { r: r, vals: {}, text: '', hist: [], step: 1 };
      r.fields.forEach(function (f) { W.vals[f.k] = f.opts[0]; });
    }
    renderWrite();
  }
  function renderWrite() {
    var r = W.r;
    if (W.step === 1) {
      view.innerHTML = '<a class="back" href="#write">← 다른 레시피 고르기</a><h1>' + esc(r.title) + '</h1><p class="sub">' + esc(r.desc) + '. 하나씩 눌러서 고르세요.</p>' + steps(1) +
        '<div class="panel">' + r.fields.map(function (f) {
          return '<fieldset><legend>' + esc(f.label) + '</legend><div class="chips">' + f.opts.map(function (o) {
            return '<button type="button" class="chip" data-k="' + f.k + '" data-v="' + esc(o) + '" aria-pressed="' + (W.vals[f.k] === o) + '">' + esc(o) + '</button>';
          }).join('') + '</div></fieldset>';
        }).join('') +
        (r.file ? '<fieldset><legend>녹음 파일 올리기 (선택)</legend><input type="file" id="file" accept="audio/*,.m4a,.mp3,.wav"><p class="sub">프로토타입에서는 파일을 읽지 않고 예시 회의록으로 정리해요.</p></fieldset>' : '') +
        '<button class="btn coral" id="gen">쿨비에게 만들어 달라고 하기</button></div>';
      $$('.chip').forEach(function (c) {
        c.onclick = function () { W.vals[c.getAttribute('data-k')] = c.getAttribute('data-v'); renderWrite(); };
      });
      $('#gen').onclick = function () {
        view.innerHTML = steps(2) + loading('쿨비가 지식창고에서 근거를 찾아 초안을 쓰고 있어요');
        setTimeout(function () {
          var out = r.generate(W.vals);
          W.text = out.text; W.sources = out.sources || []; W.cards = out.cards; W.hist = []; W.step = 2;
          renderWrite();
        }, 1300);
      };
      return;
    }
    if (W.step === 2) {
      view.innerHTML = '<a class="back" href="#write">← 다른 레시피 고르기</a><h1>' + esc(r.title) + ': 초안을 확인하세요</h1>' +
        '<p class="sub">글을 직접 고쳐도 되고, 아래 버튼으로 쿨비에게 고쳐 달라고 해도 돼요. 고칠 때마다 신호등이 다시 검사해요.</p>' + steps(2) +
        '<div class="grid2"><div class="panel"><label for="draft"><h2>AI 초안</h2></label><textarea id="draft">' + esc(W.text) + '</textarea>' +
        '<div class="row" style="margin-top:12px"><button class="btn sm ghost" data-q="short">더 짧게</button><button class="btn sm ghost" data-q="easy">더 쉽게</button>' +
        '<button class="btn sm ghost" data-q="warm">더 따뜻하게</button><button class="btn sm ghost" id="undo"' + (W.hist.length ? '' : ' disabled') + '>되돌리기</button>' +
        '<button class="btn sm ghost" id="risky">위험한 문장 넣어 보기 (시연용)</button></div></div>' +
        '<div><div class="panel" id="sigbox"></div>' +
        (W.cards ? '<div class="panel" style="margin-top:16px"><h2>카드뉴스 미리 보기</h2><div class="cards" id="cards"></div></div>' : '') +
        '<div class="panel" style="margin-top:16px"><h2>근거 자료</h2>' + (W.sources.length ? '<ul class="src">' + W.sources.map(function (k) {
          return '<li><span class="pill n">' + k.grade + '등급</span> <b>' + esc(k.title) + '</b><br>' + esc(k.source) + '</li>'; }).join('') + '</ul>'
          : '<p class="sub">이 레시피는 회사 내부 기록과 예시 데이터를 정리했어요.</p>') + '</div></div></div>' +
        '<div class="row" style="margin-top:20px"><button class="btn coral" id="send">승인 요청 보내기</button><button class="btn ghost" id="again">다시 만들기</button><span id="why" class="sub" style="margin:0"></span></div>';
      var ta = $('#draft');
      var refresh = function () {
        W.text = ta.value;
        var res = check(W.text);
        $('#sigbox').innerHTML = '<h2>신호등 검사</h2>' + signalHtml(res, true);
        $$('[data-fix]', $('#sigbox')).forEach(function (b) {
          b.onclick = function () {
            var h = res.hits[+b.getAttribute('data-fix')];
            W.hist.push(W.text);
            ta.value = W.text.slice(0, h.i) + (h.alt === '(삭제)' ? '' : h.alt) + W.text.slice(h.end);
            refresh(); $('#undo').disabled = false; toast('표현을 바꿨어요');
          };
        });
        $('#send').disabled = res.lv === 'r';
        $('#why').textContent = res.lv === 'r' ? '빨간 표현을 바꾸면 보낼 수 있어요' : '';
        if (W.cards) cards(W.cards);
      };
      ta.oninput = refresh;
      $$('[data-q]').forEach(function (b) {
        b.onclick = function () { W.hist.push(ta.value); ta.value = quick(b.getAttribute('data-q'), ta.value); refresh(); $('#undo').disabled = false; toast('쿨비가 고쳤어요'); };
      });
      $('#undo').onclick = function () { if (W.hist.length) { ta.value = W.hist.pop(); refresh(); } $('#undo').disabled = !W.hist.length; };
      $('#risky').onclick = function () { W.hist.push(ta.value); ta.value += '\n불면증 치료에 100% 효과! 수면제 대신 쿨쿨로.'; refresh(); $('#undo').disabled = false; };
      $('#again').onclick = function () { W.step = 1; renderWrite(); };
      $('#send').onclick = function () {
        var res = check(W.text); if (res.lv === 'r') return;
        var first = W.text.split('\n')[0].replace(/^\[|\]$/g, '').slice(0, 40);
        S.items.unshift({ id: 'i' + (++S.seq), title: r.title + ': ' + first, recipe: r.title, by: S.role, at: now(), status: '대기', text: W.text, note: '' });
        save(); W.step = 3; renderWrite();
      };
      refresh();
      return;
    }
    view.innerHTML = steps(3) + '<div class="panel"><h1>승인 요청을 보냈어요</h1><p>대표님께 카카오톡 알림이 갔어요 (예시). 승인되면 승인함에서 복사하거나 예약 게시할 수 있어요.</p>' +
      '<div class="row"><a class="btn" href="#approve">승인함 보기</a><a class="btn ghost" href="#write">다른 글 만들기</a><a class="btn ghost" href="#home">처음으로</a></div></div>';
    W = null;
  }
  function quick(kind, t) {
    if (kind === 'short') {
      return t.split('\n\n').map(function (b) { return b.split('\n').slice(0, 3).join('\n'); }).join('\n\n');
    }
    if (kind === 'easy') {
      return t.replace(/권고합니다/g, '권해요').replace(/유지하면/g, '지키면').replace(/됩니다/g, '돼요')
        .replace(/합니다/g, '해요').replace(/습니다/g, '어요').replace(/생활 리듬/g, '하루 리듬');
    }
    var open = '오늘 하루도 수고 많았어요.';
    return (t.indexOf(open) === 0 ? t : open + '\n' + t) + (/천천히, 오늘 하나만 해 봐요\.$/.test(t) ? '' : '\n\n천천히, 오늘 하나만 해 봐요.');
  }
  function cards(c) {
    var box = $('#cards'); if (!box) return;
    var lines = W.text.split('\n').filter(function (l) { return /^\d장:/.test(l); }).map(function (l) { return l.replace(/^\d장:\s*/, ''); });
    box.innerHTML = (lines.length ? lines : c.slides).map(function (s, i) {
      return '<div class="cardnews th-' + esc(c.theme) + '"><small>쿨쿨 ' + (i + 1) + '/6</small><span>' + esc(s) + '</span><small>@kulkul.sleep</small></div>';
    }).join('');
  }

  /* ---------- 이미지 만들기 ---------- */
  var IMG = { scene: KK.SCENES[0], mood: '밤하늘', made: false, pick: 0 };
  var MOODS = { '밤하늘': ['#16215c', '#3b4fa8', '#ffd9cc', '#0e1640'], '새벽': ['#ff9a7a', '#ffe0d2', '#fff6ef', '#b4553a'], '포근한 크림': ['#ffe9cf', '#fff7ec', '#ff7a59', '#6b4a2b'] };
  function art(scene, mood, v) {
    var c = MOODS[mood], id = 'g' + v + scene.length + mood.length, s = 7 + v * 13, stars = '';
    for (var i = 0; i < 14; i++) { s = s * 16807 % 2147483647; var x = s % 400; s = s * 16807 % 2147483647; stars += '<circle cx="' + x + '" cy="' + (s % 220) + '" r="' + (1 + (s % 3) / 2) + '" fill="#fff" opacity=".7"/>'; }
    var mx = [300, 110, 260, 150][v], body = '';
    if (scene === '새벽 창가') body = '<rect x="70" y="70" width="260" height="300" rx="10" fill="none" stroke="' + c[3] + '" stroke-width="14"/><path d="M200 70v300M70 220h260" stroke="' + c[3] + '" stroke-width="10"/><rect x="40" y="370" width="320" height="22" rx="6" fill="' + c[3] + '"/><path d="M90 370c0-40 20-60 40-60s30 30 30 60z" fill="#3f7a5a"/>';
    else if (scene === '포근한 침실') body = '<rect x="40" y="320" width="320" height="110" rx="18" fill="' + c[2] + '"/><rect x="60" y="292" width="120" height="52" rx="22" fill="#fff"/><rect x="30" y="300" width="18" height="160" rx="6" fill="' + c[3] + '"/><circle cx="330" cy="250" r="46" fill="' + c[2] + '" opacity=".35"/><rect x="322" y="250" width="16" height="70" fill="' + c[3] + '"/>';
    else if (scene === '달빛 아래 베개') body = '<path d="M70 360c20-60 240-60 260 0 10 40-270 40-260 0z" fill="#fff"/><path d="M110 352c40-22 140-22 180 0" stroke="' + c[1] + '" stroke-width="4" fill="none"/>';
    else body = '<path d="M0 0h110c-20 140 10 300-20 500H0z" fill="' + c[3] + '" opacity=".85"/><path d="M400 0H290c20 140-10 300 20 500h90z" fill="' + c[3] + '" opacity=".85"/>' +
      [0, 1, 2, 3, 4].map(function (k) { return '<path d="M200 190L' + (90 + k * 55) + ' 500" stroke="' + c[2] + '" stroke-width="10" opacity=".35"/>'; }).join('');
    return '<svg viewBox="0 0 400 500" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + c[0] + '"/><stop offset="1" stop-color="' + c[1] + '"/></linearGradient></defs>' +
      '<rect width="400" height="500" fill="url(#' + id + ')"/>' + (mood === '밤하늘' ? stars : '') +
      '<circle cx="' + mx + '" cy="' + (110 + v * 12) + '" r="' + (34 + v * 4) + '" fill="' + c[2] + '"/>' + body + '</svg>';
  }
  function image() {
    var chips = function (k, opts) {
      return '<div class="chips">' + opts.map(function (o) { return '<button class="chip" data-ik="' + k + '" data-v="' + esc(o) + '" aria-pressed="' + (IMG[k] === o) + '">' + esc(o) + '</button>'; }).join('') + '</div>';
    };
    view.innerHTML = back() + '<h1>이미지 만들기</h1><p class="sub">장면과 분위기를 고르면 브랜드 색으로 시안 4장을 만들어요. AI로 만든 이미지에는 표시가 붙어요.</p>' + steps(IMG.made ? 2 : 1) +
      '<div class="grid2"><div class="panel"><fieldset><legend>어떤 장면인가요?</legend>' + chips('scene', KK.SCENES) + '</fieldset>' +
      '<fieldset><legend>어떤 분위기인가요?</legend>' + chips('mood', Object.keys(MOODS)) + '</fieldset><button class="btn coral" id="mk">시안 4장 만들기</button>' +
      '<p class="sub" style="margin-top:14px">실제 사람(가짜 의사·가짜 고객)처럼 보이는 이미지는 만들지 않아요.</p></div>' +
      '<div class="panel" id="out">' + (IMG.made ? '' : '<div class="empty">왼쪽에서 고르고 "시안 4장 만들기"를 누르세요</div>') + '</div></div>';
    $$('[data-ik]').forEach(function (b) { b.onclick = function () { IMG[b.getAttribute('data-ik')] = b.getAttribute('data-v'); IMG.made = false; image(); }; });
    $('#mk').onclick = function () {
      $('#out').innerHTML = loading('브랜드 스타일로 그리는 중이에요');
      setTimeout(function () { IMG.made = true; IMG.pick = 0; image(); }, 1200);
    };
    if (IMG.made) {
      var out = $('#out');
      out.innerHTML = '<h2>시안을 하나 고르세요</h2><div class="imgs">' + [0, 1, 2, 3].map(function (v) {
        return '<button class="imgopt" data-p="' + v + '" aria-pressed="' + (IMG.pick === v) + '" aria-label="시안 ' + (v + 1) + '">' + art(IMG.scene, IMG.mood, v) + '<span class="ai">AI 생성</span></button>';
      }).join('') + '</div><h2 style="margin-top:18px">크기 한 번에</h2><div class="sizes">' +
        [['인스타 피드', 80, 100], ['스토리', 63, 112], ['블로그 썸네일', 120, 68], ['배너', 150, 50]].map(function (z) {
          return '<div class="size"><div style="width:' + z[1] + 'px;height:' + z[2] + 'px">' + art(IMG.scene, IMG.mood, IMG.pick) + '</div>' + z[0] + '</div>';
        }).join('') + '</div><div class="row" style="margin-top:18px"><button class="btn coral" id="isend">이 시안으로 승인 요청</button></div>';
      $$('[data-p]', out).forEach(function (b) { b.onclick = function () { IMG.pick = +b.getAttribute('data-p'); image(); }; });
      $('#isend').onclick = function () {
        S.items.unshift({ id: 'i' + (++S.seq), title: '이미지 시안: ' + IMG.scene + ' (' + IMG.mood + ', ' + (IMG.pick + 1) + '번)', recipe: '이미지 시안', by: S.role, at: now(), status: '대기',
          text: '장면: ' + IMG.scene + '\n분위기: ' + IMG.mood + '\n크기: 인스타 피드, 스토리, 블로그 썸네일, 배너\nAI 생성 표시 포함', note: '' });
        save(); IMG.made = false; toast('승인 요청을 보냈어요'); location.hash = '#approve';
      };
    }
  }

  /* ---------- 고객 문의 ---------- */
  var Q = { id: null, custom: '' };
  function answerFor(text) {
    if (/죽고|극단|자해|사라지고/.test(text)) return { kind: 'crisis', text: '지금 많이 힘드시군요. 혼자 견디지 않으셔도 돼요. 지금 바로 자살예방상담전화 109(24시간)에 전화해 주세요. 위급하면 119에 연락해 주세요. 쿨쿨 담당자도 곧 직접 연락드릴게요.' };
    if (/수면제|약을|복용/.test(text)) return { kind: 'drug', text: '문의 주셔서 감사해요. 수면제를 줄이거나 끊는 일은 꼭 처방한 의사와 먼저 상담해 주세요. 챌린지는 약 복용 여부와 상관없이 생활 습관을 함께 살피는 프로그램이에요. 복용 중이시라면 담당 의사에게 참여 사실을 알려 주세요.' };
    if (/숨|코골|코를/.test(text)) return { kind: 'apnea', text: '걱정되셨겠어요. 심한 코골이와 함께 자는 중에 숨이 멈추는 모습이 보인다면 수면무호흡일 가능성이 있어요. 쿨쿨 프로그램보다 먼저 수면 클리닉에서 상담을 받아 보시길 권해요. 진료 뒤 생활 습관 관리가 필요하시면 언제든 도와드릴게요.' };
    var k = search(text)[0];
    if (!k) return { kind: 'none', text: '문의 주셔서 감사해요. 정확한 답을 드리기 위해 담당자가 확인한 뒤 오늘 안에 다시 연락드릴게요.' };
    return { kind: 'faq', k: k, text: '안녕하세요, 쿨쿨이에요. ' + k.body.replace(/쿨쿨은 치료가 아닌 생활습관 코칭으로 안내합니다\.\s*/, '') + ' 더 궁금한 점이 있으면 편하게 물어봐 주세요.' };
  }
  function inquiry() {
    var list = KK.INBOX;
    if (!Q.id) Q.id = list[0].id;
    var q = Q.id === 'custom' ? { id: 'custom', from: '직접 입력', ch: '시연', at: '', text: Q.custom } : list.filter(function (x) { return x.id === Q.id; })[0];
    var a = answerFor(q.text || '');
    view.innerHTML = back() + '<h1>고객 문의 답하기</h1><p class="sub">문의를 누르면 쿨비가 지식창고로 답변 초안을 만들어요. 고객 이름은 가려져 있어요.</p>' +
      '<div class="grid2"><div><ul class="inbox">' + list.map(function (x) {
        return '<li><button data-q="' + x.id + '" aria-current="' + (x.id === Q.id) + '"><small>' + esc(x.from) + ' · ' + esc(x.ch) + ' · ' + esc(x.at) +
          (S.answered.indexOf(x.id) > -1 ? ' · <b>답변함</b>' : '') + '</small>' + esc(x.text) + '</button></li>';
      }).join('') + '</ul><div class="panel"><label for="cq"><h3>문의 직접 붙여넣기 (시연용)</h3></label><input type="text" id="cq" placeholder="예: 요즘 다 그만두고 사라지고 싶어요" value="' + esc(Q.custom) + '"><div class="row" style="margin-top:10px"><button class="btn sm" id="cqb">이 문의로 답변 만들기</button></div></div></div>' +
      '<div class="panel"><h2>답변 초안</h2>' +
      (a.kind === 'crisis' ? '<div class="alert"><b>위기 신호가 보여요.</b> 쿨비는 안내만 하고 대화를 멈춰요. 담당자에게 즉시 알림을 보냈어요 (예시). 사람이 바로 연락해 주세요.</div>' : '') +
      (a.kind === 'apnea' ? '<div class="alert"><b>수면무호흡 가능성 신호</b>: 진료 권유 문구를 넣었어요. 담당자가 확인한 뒤 보내 주세요.</div>' : '') +
      (a.kind === 'drug' ? '<div class="alert"><b>복약 질문</b>: 정해 둔 고정 답변을 사용해요. 약에 대해 조언하지 않아요.</div>' : '') +
      '<textarea id="ans" style="min-height:200px">' + esc(a.text) + '</textarea><div id="asig" style="margin-top:12px"></div>' +
      (a.k ? '<ul class="src"><li><span class="pill n">' + a.k.grade + '등급</span> <b>' + esc(a.k.title) + '</b> · ' + esc(a.k.source) + '</li></ul>' : '') +
      '<div class="row" style="margin-top:14px">' + (a.kind === 'faq' ? '<button class="btn coral" id="sendq">바로 보내기 (승인된 FAQ 범위)</button>' : '<button class="btn coral" id="sendq">담당자 확인 요청</button>') + '</div></div></div>';
    var ans = $('#ans');
    var sig = function () { var r = check(ans.value); $('#asig').innerHTML = signalHtml(r, false); $('#sendq').disabled = r.lv === 'r'; };
    ans.oninput = sig; sig();
    $$('[data-q]').forEach(function (b) { b.onclick = function () { Q.id = b.getAttribute('data-q'); inquiry(); }; });
    $('#cqb').onclick = function () { Q.custom = $('#cq').value.trim(); if (Q.custom) { Q.id = 'custom'; inquiry(); } };
    $('#sendq').onclick = function () {
      if (q.id !== 'custom' && S.answered.indexOf(q.id) < 0) S.answered.push(q.id);
      save(); toast(a.kind === 'faq' ? '카카오톡으로 답변을 보냈어요 (예시)' : '담당자에게 확인 요청을 보냈어요 (예시)');
      var next = list.filter(function (x) { return S.answered.indexOf(x.id) < 0; })[0];
      if (next) Q.id = next.id; inquiry();
    };
  }

  /* ---------- 승인함 ---------- */
  var F = '전체';
  function approve() {
    var ceo = S.role === 'ceo';
    var items = S.items.filter(function (i) { return F === '전체' || i.status === F; });
    view.innerHTML = back() + '<h1>승인함</h1><p class="sub">' + (ceo ? '확인을 기다리는 글을 읽고 승인하거나 반려하세요.' : '내가 보낸 글의 상태를 볼 수 있어요. 승인은 대표만 할 수 있어요. 맨 위에서 사용하는 사람을 "대표"로 바꾸면 승인해 볼 수 있어요.') + '</p>' +
      '<div class="filters">' + ['전체', '대기', '승인', '반려'].map(function (f) {
        var n = f === '전체' ? S.items.length : S.items.filter(function (i) { return i.status === f; }).length;
        return '<button class="chip" data-f="' + f + '" aria-pressed="' + (F === f) + '">' + (f === '대기' ? '승인 대기' : f) + ' ' + n + '</button>';
      }).join('') + '</div>' +
      (items.length ? '<ul class="appr">' + items.map(function (i) {
        var res = check(i.text);
        return '<li><div class="h"><b>' + esc(i.title) + '</b>' + statusPill(i.status) + pill(res.lv) + '</div><small class="sub">' + esc(KK.ROLES[i.by].label) + ' ' + esc(KK.ROLES[i.by].name) + ' · ' + esc(i.at) + '</small>' +
          '<details' + (i.status === '대기' && ceo ? ' open' : '') + '><summary>내용 보기</summary><div class="preview">' + marked(i.text) + '</div>' + (res.hits.length ? signalHtml(res, false) : '') + '</details>' +
          (i.note ? '<p class="alert" style="margin:8px 0"><b>반려 사유</b>: ' + esc(i.note) + '</p>' : '') +
          '<div class="row">' + (ceo && i.status === '대기' ? '<button class="btn sm coral" data-ok="' + i.id + '">승인</button><input type="text" id="n' + i.id + '" placeholder="반려 사유 (반려할 때만)" style="max-width:320px"><button class="btn sm ghost" data-no="' + i.id + '">반려</button>' : '') +
          (i.status === '승인' ? '<button class="btn sm" data-copy="' + i.id + '">복사하기</button><button class="btn sm ghost" data-sch="' + i.id + '">예약 게시 (예시)</button>' : '') +
          (i.status === '반려' && i.by === S.role ? '<button class="btn sm" data-edit="' + i.id + '">고쳐서 다시 보내기</button>' : '') + '</div></li>';
      }).join('') + '</ul>' : '<div class="empty">해당하는 글이 없어요</div>');
    var byId = function (id) { return S.items.filter(function (i) { return i.id === id; })[0]; };
    $$('[data-f]').forEach(function (b) { b.onclick = function () { F = b.getAttribute('data-f'); approve(); }; });
    $$('[data-ok]').forEach(function (b) { b.onclick = function () { var i = byId(b.getAttribute('data-ok')); i.status = '승인'; i.note = ''; save(); toast('승인했어요. 작성자에게 알림이 갔어요 (예시)'); approve(); }; });
    $$('[data-no]').forEach(function (b) {
      b.onclick = function () {
        var id = b.getAttribute('data-no'), note = $('#n' + id).value.trim();
        if (!note) { toast('반려 사유를 한 줄 적어 주세요'); $('#n' + id).focus(); return; }
        var i = byId(id); i.status = '반려'; i.note = note; save(); toast('반려했어요'); approve();
      };
    });
    $$('[data-copy]').forEach(function (b) {
      b.onclick = function () {
        var t = byId(b.getAttribute('data-copy')).text;
        if (navigator.clipboard) navigator.clipboard.writeText(t).then(function () { toast('복사했어요. 원하는 곳에 붙여 넣으세요'); }, function () { toast('복사가 막혀 있어요. 내용을 직접 선택해 복사하세요'); });
        else toast('복사가 막혀 있어요. 내용을 직접 선택해 복사하세요');
      };
    });
    $$('[data-sch]').forEach(function (b) { b.onclick = function () { toast('내일 오전 8시로 예약했어요 (예시)'); }; });
    $$('[data-edit]').forEach(function (b) {
      b.onclick = function () {
        var i = byId(b.getAttribute('data-edit'));
        var r = KK.RECIPES.filter(function (x) { return x.title === i.recipe; })[0] || KK.RECIPES[0];
        W = { r: r, vals: {}, text: i.text, sources: [], hist: [], step: 2 };
        r.fields.forEach(function (f) { W.vals[f.k] = f.opts[0]; });
        S.items = S.items.filter(function (x) { return x !== i; }); save();
        location.hash = '#write/' + r.id;
      };
    });
  }

  /* ---------- 이번 주 성과 ---------- */
  function stats() {
    var s = KK.STATS, cnt = { r: 0, y: 0, g: 0 };
    S.items.forEach(function (i) { cnt[check(i.text).lv]++; });
    var maxP = Math.max.apply(null, s.posts), maxR = s.reach[0].v;
    view.innerHTML = back() + '<h1>이번 주 성과: 발행은 3배, 아낀 시간은 11.5시간</h1><p class="sub">예시 데이터입니다. 정식 버전에서는 인스타그램·블로그·스토어 데이터를 자동으로 가져와요.</p>' +
      '<div class="kpis"><div class="kpi"><b>' + s.posts[3] + '건</b><span>이번 주 발행 (지난주 ' + s.posts[2] + '건)</span></div>' +
      '<div class="kpi"><b>' + s.hours[3] + '시간</b><span>AI로 아낀 시간 (작업 기록 기준)</span></div>' +
      '<div class="kpi"><b>' + pending().length + '건</b><span>승인 대기</span></div>' +
      '<div class="kpi"><b>' + cnt.g + ' / ' + cnt.y + ' / ' + cnt.r + '</b><span>신호등 초록 / 노랑 / 빨강</span></div></div>' +
      '<div class="grid2"><div class="panel bars"><h2>주별 발행 수</h2>' + s.weeks.map(function (w, i) {
        return '<div class="br"><span>' + w + '</span><span class="tr"><i class="' + (i === 3 ? 'c' : '') + '" style="width:' + (s.posts[i] / maxP * 100) + '%"></i></span><span class="v">' + s.posts[i] + '건</span></div>';
      }).join('') + '<h2 style="margin-top:18px">채널별 도달</h2>' + s.reach.map(function (r) {
        return '<div class="br"><span>' + r.ch + '</span><span class="tr"><i style="width:' + (r.v / maxR * 100) + '%"></i></span><span class="v">' + r.v.toLocaleString() + '</span></div>';
      }).join('') + '</div><div class="panel"><h2>가장 반응 좋은 글</h2><p><b>"' + esc(s.best.title) + '"</b></p><p>' + esc(s.best.why) + '</p>' +
      '<h2 style="margin-top:18px">쿨비의 다음 주 제안</h2><ol><li>아침 기상 문의가 많아요. 겨울 아침 숏폼을 하나 더 만들어요.</li><li>환불 문의가 늘었어요. 상세페이지 FAQ에서 환불 안내를 위로 올려요.</li></ol>' +
      '<a class="btn" href="#write/five">겨울 아침 콘텐츠 바로 만들기</a></div></div>';
  }

  /* ---------- 지식창고 ---------- */
  var KQ = '';
  function kb() {
    var edit = S.role === 'planner' || S.role === 'ceo';
    var rows = S.kb.filter(function (k) { return !KQ || (k.title + k.body + k.tags.join(' ')).indexOf(KQ) > -1; });
    view.innerHTML = back() + '<h1>지식창고</h1><p class="sub">쿨비는 <b>검수 완료</b> 자료만 써서 답해요. 검수 대기 자료는 전문가 확인 뒤에 쓰여요.' + (edit ? '' : ' 자료 등록은 기획자와 대표가 할 수 있어요.') + '</p>' +
      '<div class="row" style="margin-bottom:14px"><input type="text" id="kq" placeholder="찾을 말 (예: 아침, 환불)" value="' + esc(KQ) + '" style="max-width:360px"><button class="btn sm" id="kqb">찾기</button></div>' +
      '<div class="panel" style="overflow-x:auto"><table><thead><tr><th>등급</th><th>제목과 내용</th><th>상태</th><th>유효기간</th></tr></thead><tbody>' + rows.map(function (k) {
        return '<tr><td><span class="pill n">' + k.grade + '</span></td><td><b>' + esc(k.title) + '</b><br>' + esc(k.body) + '<br><small class="sub">' + esc(k.source) + '</small></td>' +
          '<td>' + (k.status === '검수 완료' ? '<span class="pill g">검수 완료</span>' : '<span class="pill y">검수 대기</span>' + (edit ? '<br><button class="btn sm ghost" data-rv="' + k.id + '" style="margin-top:6px">전문가 검수 완료로 표시</button>' : '')) + '</td>' +
          '<td>' + (k.expires ? esc(k.expires) : '-') + '</td></tr>';
      }).join('') + '</tbody></table></div>' +
      (edit ? '<form class="panel kbform" id="kf"><h2>새 자료 등록</h2><label>제목<input type="text" id="kt" required></label><label>내용<textarea id="kb2" style="min-height:120px" required></textarea></label>' +
        '<label>출처<input type="text" id="ks" placeholder="예: 공공기관 건강정보" required></label><fieldset><legend>등급</legend><div class="chips">' +
        ['A', 'B', 'C'].map(function (g, i) { return '<button type="button" class="chip" data-g="' + g + '" aria-pressed="' + (i === 1) + '">' + g + ' ' + ['지침·논문', '공공기관', '쿨쿨 내부'][i] + '</button>'; }).join('') +
        '</div></fieldset><button class="btn coral">검수 대기로 등록</button></form>' : '');
    $('#kqb').onclick = function () { KQ = $('#kq').value.trim(); kb(); };
    $('#kq').onkeydown = function (e) { if (e.key === 'Enter') { KQ = e.target.value.trim(); kb(); } };
    $$('[data-rv]').forEach(function (b) {
      b.onclick = function () {
        var k = S.kb.filter(function (x) { return x.id === b.getAttribute('data-rv'); })[0];
        var d = new Date(), y = d.toISOString().slice(0, 10);
        k.status = '검수 완료'; k.reviewed = y; k.expires = (d.getFullYear() + 1) + y.slice(4); save(); toast('이제 쿨비가 이 자료를 써요'); kb();
      };
    });
    var form = $('#kf');
    if (form) {
      var grade = 'B';
      $$('[data-g]', form).forEach(function (b) { b.onclick = function () { grade = b.getAttribute('data-g'); $$('[data-g]', form).forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); }; });
      form.onsubmit = function (e) {
        e.preventDefault();
        var t = $('#kt').value.trim();
        S.kb.push({ id: 'k' + (++S.seq), grade: grade, title: t, tags: t.split(/\s+/), body: $('#kb2').value.trim(), source: $('#ks').value.trim(), status: '검수 대기', reviewed: '', expires: '' });
        save(); toast('등록했어요. 전문가 검수 뒤에 쿨비가 써요'); kb();
      };
    }
  }

  /* ---------- 쿨비와 대화 ---------- */
  function reply(q) {
    if (/할\s*일/.test(q)) return { t: '오늘 할 일이에요.\n' + todos().map(function (x, i) { return (i + 1) + '. ' + x[0]; }).join('\n') };
    if (/인스타|뭐\s*올리|콘텐츠/.test(q)) return { t: '다음 주 인스타 주제로 이런 건 어때요?\n1. 겨울 아침, 커튼부터 여세요 (지난주 저장 수 3배)\n2. 주말 늦잠은 1시간까지만\n3. 오후 2시 이후 카페인 줄이기\n\n"글 만들기 → 하나로 다섯 채널"에서 바로 만들 수 있어요.', link: '#write/five' };
    if (/진단|처방|약|치료/.test(q)) return { t: '진단이나 약, 치료에 관한 답은 할 수 없어요. 고객이 물어보면 "처방한 의사와 상담하세요"라는 정해진 답변을 써 주세요. 고객 문의 답하기 화면에서 자동으로 넣어 드려요.' };
    var all = search(q, true);
    if (all.length && all[0].status !== '검수 완료') return { t: '"' + all[0].title + '" 자료가 있지만 아직 전문가 검수 전이라 답하지 않을게요. 검수가 끝나면 알려 드릴게요.' };
    var k = search(q)[0];
    if (k) return { t: k.body, s: k.grade + '등급 · ' + k.title + ' · ' + k.source };
    return { t: '지식창고에 없는 내용이라 정확히 답하기 어려워요. 기획자에게 자료 등록을 요청할까요?' };
  }
  function chat() {
    if (!S.chat.length) S.chat.push({ me: 0, t: '안녕하세요, 쿨비예요. 회사 자료와 검수된 수면 정보 안에서 답해요. 아래 예시를 눌러 보거나 직접 물어보세요.' });
    var sug = ['다음 주 인스타에 뭐 올리지?', '겨울 아침에 일어나기 힘들 때 팁', '4주 프로그램 환불 규정', '낮잠은 얼마나 자도 돼?', '오늘 할 일 알려줘'];
    view.innerHTML = back() + '<h1>쿨비에게 묻기</h1><p class="sub">카카오톡처럼 편하게 물어보세요. 근거가 된 자료를 함께 보여 줘요.</p>' +
      '<div class="chat" id="log" aria-live="polite">' + S.chat.map(function (m) {
        return '<div class="msg ' + (m.me ? 'me' : 'bot') + '">' + esc(m.t) + (m.s ? '<span class="s">근거: ' + esc(m.s) + '</span>' : '') + (m.link ? '<span class="s"><a href="' + m.link + '">바로 만들기 →</a></span>' : '') + '</div>';
      }).join('') + '</div><div class="chips" style="margin-top:12px">' + sug.map(function (s) { return '<button class="chip" data-s="' + esc(s) + '">' + esc(s) + '</button>'; }).join('') + '</div>' +
      '<form class="ask" id="askf"><label for="askq" class="sr" style="position:absolute;left:-9999px">질문</label><input type="text" id="askq" placeholder="여기에 물어보세요"><button type="button" class="btn ghost" id="mic">말로 하기</button><button class="btn coral">보내기</button></form>' +
      '<div class="row" style="margin-top:10px"><button class="btn sm ghost" id="clr">대화 지우기</button></div>';
    var log = $('#log'); log.scrollTop = log.scrollHeight;
    var ask = function (q) {
      if (!q) return;
      S.chat.push({ me: 1, t: q }); var r = reply(q);
      S.chat.push({ me: 0, t: r.t, s: r.s, link: r.link }); save(); chat(); $('#askq').focus();
    };
    $('#askf').onsubmit = function (e) { e.preventDefault(); ask($('#askq').value.trim()); };
    $$('[data-s]').forEach(function (b) { b.onclick = function () { ask(b.getAttribute('data-s')); }; });
    $('#mic').onclick = function () { toast('음성 입력은 정식 버전에서 지원해요'); };
    $('#clr').onclick = function () { S.chat = []; save(); chat(); };
  }

  /* ---------- 도움말 ---------- */
  var HELP = {
    home: ['큰 버튼 6개 중 하고 싶은 일을 누르세요.', '"오늘 할 일"을 누르면 그 화면으로 바로 가요.', '맨 위 "지금 사용하는 사람"을 바꾸면 다른 직원의 화면을 볼 수 있어요.'],
    write: ['레시피(미리 짜 둔 작업)를 고르세요.', '선택지를 누르고 "쿨비에게 만들어 달라고 하기"를 누르세요.', '신호등이 빨강이면 "바꾸기" 버튼으로 표현을 고치세요.', '"승인 요청 보내기"를 누르면 끝이에요.'],
    image: ['장면과 분위기를 고르세요.', '"시안 4장 만들기"를 누르고 마음에 드는 시안을 고르세요.', '크기별 미리 보기를 확인하고 승인 요청을 보내세요.'],
    inquiry: ['왼쪽에서 문의를 누르세요.', '초안을 읽고 필요하면 고친 뒤 보내세요.', '빨간 상자가 보이면 꼭 담당자가 직접 확인해야 해요.'],
    approve: ['대표는 "승인" 또는 사유를 적고 "반려"를 누르세요.', '직원은 반려된 글을 "고쳐서 다시 보내기"로 고칠 수 있어요.', '승인된 글은 "복사하기"로 붙여 넣으면 돼요.'],
    chat: ['아래 예시 질문을 누르거나 직접 물어보세요.', '쿨비는 검수된 자료만 써서 답하고 근거를 보여 줘요.'],
    stats: ['이번 주 성과와 쿨비의 제안을 볼 수 있어요.', '제안 아래 버튼으로 바로 콘텐츠를 만들 수 있어요.'],
    kb: ['쿨비가 참고하는 회사 자료예요.', '새 자료는 "검수 대기"로 등록되고, 전문가가 확인한 뒤 쓰여요.']
  };
  $('#helpBtn').onclick = function () {
    var k = (location.hash.replace('#', '').split('/')[0]) || 'home';
    $('#mBody').innerHTML = '<ol>' + (HELP[k] || HELP.home).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol><p class="sub">그래도 막히면 AX 리더(기획자)에게 말해 주세요.</p>';
    $('#modal').hidden = false; $('#mClose').focus();
  };
  $('#mClose').onclick = function () { $('#modal').hidden = true; };
  $('#modal').onclick = function (e) { if (e.target.id === 'modal') $('#modal').hidden = true; };
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') $('#modal').hidden = true; });

  /* ---------- 역할 · 라우팅 ---------- */
  var sel = $('#role');
  sel.innerHTML = Object.keys(KK.ROLES).map(function (k) { return '<option value="' + k + '">' + KK.ROLES[k].label + ' ' + KK.ROLES[k].name + '</option>'; }).join('');
  sel.value = S.role;
  sel.onchange = function () { S.role = sel.value; save(); toast(me().label + ' 화면으로 바꿨어요'); route(); };

  var ROUTES = { home: home, write: write, image: image, inquiry: inquiry, approve: approve, stats: stats, kb: kb, chat: chat };
  function route() {
    var parts = location.hash.replace('#', '').split('/');
    var fn = ROUTES[parts[0]] || home;
    fn(parts[1]);
    view.focus({ preventScroll: true }); window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', route);
  route();
})();
