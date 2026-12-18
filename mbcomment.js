/* MEN BOOK(오답노트) 채점 → 선생님이 표지에 손으로 써 줄 '첨삭 멘트' 자동 작성 (2026-12-18)
   · tbmission.html 의 정오표 입력(채점) 화면에서만, 선생님(조교·원장)에게만 보여요. 학생·학부모 화면에는 나오지 않고, 서버에도 저장하지 않아요(화면에서 계산만).
   · 채점 칸(○ ✕ △)을 누를 때마다 바로 다시 써져요.  [복사] 로 가져가거나 눈으로 보면서 표지에 옮겨 적으면 돼요.
   · 쓰는 재료: 이번 정오표(○ ✕ △) · 문제 출처(동형/과제/원본/서술형/KILLER)·단원·난이도 · '틀린 이유 5단계' 체크 · 지난 회차 결과
   tbmission.html 의 S, esc, api, isStaff, gRows, badge 를 건네받아 써요. */
(function () {
  var S, esc, api, isStaff, gRows, badge;
  window.mbcInit = function (c) { S = c.S; esc = c.esc; api = c.api; isStaff = c.isStaff; gRows = c.gRows; badge = c.badge; };

  var GSM_LV = { "tw1": "11121211121323233333123", "tw1h": "11121211121323233333123", "hs2": "11112123313222333333233", "hs2h": "11112123313222333333233", "sh3": "1111122222233333333333", "sh3h": "1111122222233333333333", "yt4": "111122232333333333333", "yt4h": "111122232333333333333", "dm5": "111112222333333333323", "dm5h": "111112222333333333323", "sn6": "11111223233333333332", "sn6h": "11111223233333333332" };
  var CODE = { 1: 'tw', 2: 'hs', 3: 'sh', 4: 'yt', 5: 'dm', 6: 'sn' };
  var LVN = { 1: '하', 2: '중', 3: '상' };
  var WHY = { 1: '조건 읽기', 2: '개념 부족', 3: '계산 실수', 4: '시간 부족', 5: '못 풀었음' };
  var WHYTIP = {
    1: '조건마다 번호를 붙이고 답을 쓰기 전에 마지막 질문을 한 번 더 읽는 습관을 들이겠습니다.',
    2: '“이런 표현이 나오면 → 이 개념”을 연결하는 목록을 만들어 정리하겠습니다.',
    3: '줄을 맞춰 쓰고 나온 답을 원래 식에 넣어 검산하는 연습을 하겠습니다.',
    4: '시간을 재고 풀며, 3분 넘게 막히면 표시하고 넘어가는 연습을 하겠습니다.',
    5: '해설을 덮고 백지에 처음부터 다시 풀어 보는 연습을 하겠습니다.'
  };
  var X = { loaded: false, loading: false, DH: {}, HW: {}, byId: {}, err: '' };

  function isNote() { return !!(S && S.ex && String(S.ex.cls || '').indexOf('note:') === 0); }
  function noteRound(name) { var r = /(\d+)\s*회차/.exec(name || ''); return r ? +r[1] : 0; }

  /* ───── 문제 출처(원본 시험)를 찾기 위해 서버의 시험 목록을 한 번 불러와요 ───── */
  function load() {
    if (X.loaded || X.loading) return;
    X.loading = true;
    api('sync').then(function (j) {
      X.loading = false;
      if (!j || !j.ok) { X.err = (j && j.error) || '시험 목록을 불러오지 못했어요'; X.loaded = true; paint(); return; }
      (j.exams || []).forEach(function (e) {
        X.byId[e.id] = e;
        var nm = String(e.name || '');
        if (String(e.cls || '').indexOf('note:') === 0) return;
        if (nm.indexOf('공수내모') < 0 || /오답|원본|KILLER/.test(nm)) return;
        var m = /(\d+)\s*회/.exec(nm); if (!m) return;
        (nm.indexOf('과제') >= 0 ? X.HW : X.DH)[+m[1]] = e;
      });
      X.loaded = true; paint();
    }, function () { X.loading = false; X.err = '시험 목록을 불러오지 못했어요'; X.loaded = true; paint(); });
  }
  function lvOf(kind, n, no) {
    var s = GSM_LV[(CODE[n] || '') + n + (kind === 'hw' ? 'h' : '')];
    return s && no >= 1 && no <= s.length ? +s.charAt(no - 1) : 0;
  }

  /* 오답노트 한 칸의 출처 풀이: 종류·표시 이름·단원·유형·난이도 */
  function parse(it) {
    var s = String(it.src || ''), m;
    if ((m = /^KILLER (\d+) · (.+)/.exec(s))) return { kind: 'killer', label: 'KILLER ' + m[1] + ' ' + m[2].split(' (')[0], unit: '킬러', sub: m[2], lv: 3 };
    if ((m = /^공수내모 (과제 )?(\d+)회 · .+? · 서술형 (\d+)번/.exec(s))) return { kind: 'essay', label: (m[1] ? '과제 ' : '') + m[2] + '회 서술형 ' + m[3] + '번', unit: '서술형', sub: '서술형', lv: 3 };
    if ((m = /^공수내모 원본 (\d+)회 · .+? · (\d+)번/.exec(s))) {
      var n = +m[1], no = +m[2], d = X.DH[n], t = d && d.items && d.items[no - 1];
      if (d && d.items && no > d.items.length) return { kind: 'essay', label: '원본 ' + n + '회 서술형', unit: '서술형', sub: '서술형(원본)', lv: 3 };
      return { kind: 'orig', label: '원본 ' + n + '회 ' + no + '번', unit: t ? t.unit : (it.unit || ''), sub: t ? t.sub : (it.sub || ''), lv: lvOf('dh', n, no) };
    }
    if ((m = /^공수내모 (과제 )?(\d+)회 · .*? · (\d+)번/.exec(s))) {
      var hw = !!m[1], n2 = +m[2], no2 = +m[3], e = (hw ? X.HW : X.DH)[n2], t2 = e && e.items && e.items[no2 - 1];
      return { kind: 'main', label: (hw ? '과제 ' : '') + n2 + '회 ' + no2 + '번', unit: t2 ? t2.unit : '', sub: t2 ? t2.sub : (it.sub || ''), lv: lvOf(hw ? 'hw' : 'dh', n2, no2) };
    }
    return { kind: 'etc', label: s.slice(0, 16) || '문제', unit: it.unit || '', sub: it.sub || '', lv: 0 };
  }
  function josa(w) { var c = String(w).charCodeAt(String(w).length - 1) - 0xAC00; return c >= 0 && c % 28 !== 0 ? '이' : '가'; }
  function shortSub(s) { return String(s || '').split(' (')[0]; }
  function cnt(a, f) { var n = 0; a.forEach(function (x) { if (f(x)) n++; }); return n; }
  function uniq(a) { var o = [], s = {}; a.forEach(function (x) { if (x && !s[x]) { s[x] = 1; o.push(x); } }); return o; }
  function join(a) { return a.length <= 1 ? (a[0] || '') : a.slice(0, -1).join(', ') + ' 그리고 ' + a[a.length - 1]; }

  /* 지난 회차(같은 학생의 앞 회차 오답노트) 해결률 */
  function prevRate(sid) {
    if (!S.list || !S.ex) return null;
    var cur = noteRound(S.ex.name), best = null;
    S.list.forEach(function (m) {
      if (m.cls !== 'note:' + sid) return; var r = noteRound(m.name);
      if (!r || r >= cur) return; if (!best || r > best.r) best = { r: r, m: m };
    });
    if (!best) return null;
    var e = X.byId[best.m.id], ox = e && e.ox && e.ox[sid];
    if (!ox) return null;
    var o = 0, t = 0, x = 0; String(ox).split('').forEach(function (c) { if (c === 'O') o++; else if (c === 'T') t++; else if (c === 'X') x++; });
    var att = o + t + x; if (!att) return null;
    return { r: best.r, att: att, res: o + t, pct: Math.round((o + t) * 100 / att) };
  }

  /* 한 학생의 멘트 만들기 → 문단(줄) 배열 */
  function compose(r) {
    var items = (S.ex && S.ex.items) || [], g = (S.G && S.G[r.k]) || [], W = (S.W && S.W[r.k]) || {};
    var rows = items.map(function (it, i) {
      var p = parse(it); p.ox = g[i] || '-'; p.no = i + 1; p.why = W[i + 1] || null; return p;
    });
    var rec = rows.filter(function (x) { return 'OTX'.indexOf(x.ox) >= 0; });
    var att = rec.length; if (!att) return null;
    var O = cnt(rec, function (x) { return x.ox === 'O'; }), T = cnt(rec, function (x) { return x.ox === 'T'; }), Xn = cnt(rec, function (x) { return x.ox === 'X'; });
    var res = O + T, name = r.name, L = [];

    /* ① 시작 문장 */
    var l1 = name + ' 학생은 오늘의 MEN BOOK에서 ' + att + '문제를 시도하여 ' + res + '문제를 해결하였습니다.';
    l1 += ' (바로 맞힘 ' + O + ' · 고쳐서 맞힘 ' + T + ' · 아직 틀림 ' + Xn + ')';
    var pv = prevRate(r.k), pct = Math.round(res * 100 / att);
    if (pv) l1 += ' 지난 ' + pv.r + '회차 해결률 ' + pv.pct + '%에서 이번 ' + pct + '%로 ' + (pct > pv.pct ? '올랐습니다.' : pct < pv.pct ? '내려왔습니다.' : '같은 수준을 유지했습니다.');
    if (rows.length > att) l1 += ' (채점 전·기록 없음 ' + (rows.length - att) + '칸 제외)';
    L.push(l1);

    /* ② 해결한 파트 */
    var parts = [], by = {};
    rec.forEach(function (x) {
      if (x.kind === 'main' || x.kind === 'orig') { if (!x.unit) return; var u = by[x.unit] = by[x.unit] || { n: 0, ok: 0 }; u.n++; if (x.ox !== 'X') u.ok++; }
    });
    var full = [], part = [];
    Object.keys(by).forEach(function (u) { if (by[u].ok === by[u].n) full.push(u + ' ' + by[u].n + '문제'); else if (by[u].ok > 0) part.push(u + ' ' + by[u].ok + '/' + by[u].n); });
    if (full.length) parts.push(join(full) + '는 모두 해결하였습니다');
    if (part.length) parts.push(join(part) + '를 해결하는 중입니다');
    [['essay', '서술형'], ['killer', 'KILLER 변형']].forEach(function (k) {
      var a = rec.filter(function (x) { return x.kind === k[0]; }); if (!a.length) return;
      var ok = cnt(a, function (x) { return x.ox !== 'X'; });
      parts.push(k[1] + ' ' + a.length + '문제 중 ' + ok + '문제를 해결하였습니다');
    });
    var hardOk = cnt(rec, function (x) { return (x.kind === 'main' || x.kind === 'orig') && x.lv === 3 && x.ox !== 'X'; }), hardAll = cnt(rec, function (x) { return (x.kind === 'main' || x.kind === 'orig') && x.lv === 3; });
    if (hardAll >= 2 && hardOk >= 1) parts.push('상 유형도 ' + hardAll + '문제 중 ' + hardOk + '문제를 해냈습니다');
    if (parts.length) L.push('잘한 점 — ' + parts.join('. ') + '.' + (T ? ' 특히 한 번 틀린 뒤 스스로 고쳐 맞힌 문제가 ' + T + '문제 있어 오답을 끝까지 붙잡는 모습이 좋습니다.' : ''));
    else if (!res) L.push('잘한 점 — 아직 해결한 문제가 없습니다. 이번 회차의 해설을 덮고 처음부터 다시 풀어 보면서 한 문제씩 ○를 늘려 가요.');

    /* ③ 보완 중인 부분 */
    var xs = rec.filter(function (x) { return x.ox === 'X'; });
    if (xs.length) {
      var subs = uniq(xs.filter(function (x) { return x.kind === 'main' || x.kind === 'orig'; }).map(function (x) { var sb = shortSub(x.sub); return x.unit && sb.indexOf(x.unit) !== 0 ? x.unit + ' ' + sb : sb; })).slice(0, 3);
      var labs = xs.slice(0, 4).map(function (x) { return x.label; });
      var t3 = '보완할 점 — 아직 틀림(✕)으로 남은 문제는 ' + xs.length + '문제(' + labs.join(', ') + (xs.length > 4 ? ' 외' : '') + ')입니다.';
      if (subs.length) t3 += ' 유형은 ' + join(subs) + '입니다.';
      var xh = cnt(xs, function (x) { return x.lv === 3; });
      if (xh && xh >= Math.ceil(xs.length * 0.6)) t3 += (xs.length === 1 ? ' 상 유형이라' : ' 대부분 상 유형이라') + ' 풀이 방법을 유형별로 정리하는 것이 필요합니다.';
      var xe = cnt(xs, function (x) { return x.kind === 'essay'; });
      if (xe) t3 += ' 서술형 ' + xe + '문제는 조건 → 식 → 결론 순서로 중간 과정을 빠짐없이 쓰는 연습이 필요합니다.';
      L.push(t3);
    } else {
      L.push('보완할 점 — 이번 회차는 기록한 문제를 모두 해결하였습니다. 다음에는 상 유형을 조금 더 풀어 보면서 시간 안에 끝까지 푸는 연습을 더하겠습니다.');
    }

    /* ④ 자주 하는 실수 (틀린 이유 체크) */
    var wc = {}, wn = 0, w5 = { u: 0, n: 0 };
    rows.forEach(function (x) { if (!x.why) return; wc[x.why.c] = (wc[x.why.c] || 0) + 1; wn++; if (x.why.c === 5 && x.why.sub) w5[x.why.sub]++; });
    if (wn) {
      var ord = Object.keys(wc).map(Number).sort(function (a, b) { return wc[b] - wc[a] || a - b; });
      var t4 = '자주 하는 실수 — 틀렸던 이유를 체크한 ' + wn + '문제 중 ‘' + WHY[ord[0]] + '’' + josa(WHY[ord[0]]) + ' ' + wc[ord[0]] + '문제(' + Math.round(wc[ord[0]] * 100 / wn) + '%)로 가장 많았습니다.';
      if (ord[1]) t4 += ' 그다음은 ‘' + WHY[ord[1]] + '’ ' + wc[ord[1]] + '문제입니다.';
      if (ord[0] === 5 && (w5.u || w5.n)) t4 += w5.n >= w5.u ? ' 해설을 봐도 모르겠다는 문제가 많아 앞 단원 개념을 먼저 확인하겠습니다.' : ' 해설을 보면 이해되는 문제가 많아 같은 유형을 몇 문제 더 풀면 해결될 가능성이 큽니다.';
      else t4 += ' ' + WHYTIP[ord[0]];
      var miss = rows.length - wn;
      if (miss > 0) t4 += ' (이유 체크 ' + wn + '/' + rows.length + '칸 기준)';
      L.push(t4);
    } else {
      L.push('자주 하는 실수 — 틀렸던 이유(원인 5단계) 체크가 아직 없어 정오표 기준으로만 작성했습니다. 아래 ‘틀린 문제 원인 체크’를 마치면 실수 유형이 더해집니다.');
    }

    /* ⑤ 마무리 한 줄 */
    L.push(Xn ? '다음 회차에는 남은 ✕ ' + Xn + '문제를 해설 없이 혼자 다시 풀어 ○로 바꾸는 것이 목표입니다.' : '이 흐름을 이어 가며 다음 회차에서는 해결률 ' + (pct >= 100 ? '100%를 유지' : '100%에 도전') + '해 봅시다.');
    return L;
  }

  /* ───── 화면 ───── */
  var st = document.createElement('style');
  st.textContent = '.mbcs{border:1px solid #e3d9bd;background:#fffdf6;border-radius:12px;padding:12px 14px;margin:10px 0}.mbcs .hd{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:6px}' +
    '.mbcs p{margin:5px 0;font-size:14px;line-height:1.85;word-break:keep-all}.mbcs p:first-of-type{font-weight:700}.mbcs .cp{margin-left:auto}' +
    '.mbcs.no{background:#f6f7fa;border-color:#e3e6ee;color:#7a8093}';
  document.head.appendChild(st);

  function boxHtml() {
    if (!S || !S.G || !isNote()) return '';
    if (!X.loaded) return '<div class="muted sm">문제 출처를 불러오는 중…</div>';
    var rs = gRows(); if (S.gmode === 'one' && S.gwho) rs = rs.filter(function (r) { return r.k === S.gwho; });
    var h = X.err ? '<div class="muted sm" style="margin-bottom:6px">⚠ ' + esc(X.err) + ' — 단원·난이도 없이 정오표 기준으로만 써요.</div>' : '';
    rs.forEach(function (r) {
      var L = compose(r);
      if (!L) { h += '<div class="mbcs no"><div class="hd">' + badge(r.cls) + ' <b>' + esc(r.name) + '</b> <span class="sm">채점 전이에요 — ○ ✕ △ 를 입력하면 멘트가 만들어져요.</span></div></div>'; return; }
      h += '<div class="mbcs" data-mbc="' + esc(r.k) + '"><div class="hd">' + badge(r.cls) + ' <b>' + esc(r.name) + '</b><button class="btn sec sm3 cp" data-mbcopy="' + esc(r.k) + '">복사</button></div>' + L.map(function (t) { return '<p>' + esc(t) + '</p>'; }).join('') + '</div>';
    });
    return h || '<div class="muted sm">이 반에는 학생이 없어요.</div>';
  }
  function paint() { var b = document.getElementById('mbcbox'); if (b) b.innerHTML = boxHtml(); }
  window.mbcPaint = function () { if (document.getElementById('mbcbox')) paint(); };
  /* tbmission vInput 이 부르는 곳 — 오답노트(MEN BOOK) 채점 + 선생님일 때만 */
  window.mbcCard = function () {
    if (!S || !isNote() || !isStaff()) return '';
    load();
    return '<div class="card" id="mbccard"><h3 style="margin-top:0">✍ MEN BOOK 표지 첨삭 멘트 <span class="tag">선생님 전용</span></h3>' +
      '<div class="muted sm" style="margin-bottom:6px">채점 결과로 자동으로 써 드려요. 아이들 화면에는 보이지 않고 서버에도 저장되지 않아요. 표지에 손으로 옮겨 적거나 [복사]로 가져가세요. ○ ✕ △ 를 바꾸면 바로 다시 써져요.</div>' +
      '<div id="mbcbox">' + boxHtml() + '</div></div>';
  };
  document.addEventListener('click', function (ev) {
    var b = ev.target && ev.target.closest ? ev.target.closest('[data-mbcopy]') : null; if (!b) return;
    var k = b.getAttribute('data-mbcopy'), r = gRows().filter(function (x) { return x.k === k; })[0]; if (!r) return;
    var L = compose(r); if (!L) return;
    var txt = L.join('\n'), ok = function () { b.textContent = '복사됨 ✓'; setTimeout(function () { b.textContent = '복사'; }, 1500); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(ok, function () { window.prompt('복사해 가세요 (Ctrl+C)', txt); });
    else window.prompt('복사해 가세요 (Ctrl+C)', txt);
  });
  window.mbcCompose = compose;   /* 시험용 */
  window.mbcX = X;
})();
