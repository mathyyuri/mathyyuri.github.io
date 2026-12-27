/* 정립미션 강점·약점 분석 — 미션 탭 '정립미션'에서 index.html 이 불러 씀
   · 재료: 정립미션 문항의 대단원(sub)·소단원(unit)·유형(typ)·난이도(note '난이도 하/중/상') 와 학생별 정오표(○✕△)
   · △(틀렸다가 고침)는 '처음에는 틀린 것'으로 셉니다. 채점 안 한 문항은 세지 않아요.
   · 서버에 새로 저장하는 것은 없어요(채점 기록을 화면에서 다시 모아 보여 줄 뿐). */
(function () {
  'use strict';
  var SID = '';
  var LV = ['하', '중', '상'];
  var MIN = 2, WEAK = 60, STRONG = 80;   // 판정: 2문항 이상 풀었을 때, 60% 미만 약점 · 80% 이상 강점

  function level(it) { var m = /난이도\s*(하|중|상)/.exec((it && it.note) || ''); return m ? m[1] : ''; }
  function pct(o, n) { return n ? Math.round(o * 100 / n) : null; }

  /* 학생 한 명(key)의 기록과 반 전체 기록을 문항 단위로 모은다 */
  function collect(L) {
    var stu = {}, rows = [];
    L.forEach(function (x) {
      (x.roster || []).forEach(function (r) {
        if (!r.ox) return;
        if (!stu[r.k]) stu[r.k] = r;
        (x.ex.items || []).forEach(function (it, i) {
          var c = r.ox.charAt(i);
          if ('OXT'.indexOf(c) < 0 || !c) return;
          var nm = String(x.ex.name || ''), book = [(/(개념편\s*\d*|연습편\s*\d*)/.exec(nm) || [''])[0], (/\d+단원/.exec(nm) || [''])[0]].join(' ').trim();   // 번호는 그 미션 안의 번호라 단원까지 함께 적어요
          rows.push({ k: r.k, c: c, ok: c === 'O', no: i + 1, big: it.sub || '', small: it.unit || '기타', typ: it.typ || it.unit || '기타', lv: level(it),
            sim: /\(동형\)/.test(nm), book: book, mid: x.ex.id });
        });
      });
    });
    return { stu: stu, rows: rows };
  }
  function group(rows, key) {
    var o = {}, ord = [];
    rows.forEach(function (r) {
      var k = r[key]; if (!k) return;
      if (!o[k]) { o[k] = { k: k, n: 0, o: 0, t: 0, rows: [] }; ord.push(k); }
      var g = o[k]; g.n++; if (r.ok) g.o++; else if (r.c === 'T') g.t++; g.rows.push(r);
    });
    return ord.map(function (k) { var g = o[k]; g.p = pct(g.o, g.n); return g; });
  }
  function byKey(G) { var m = {}; G.forEach(function (g) { m[g.k] = g; }); return m; }
  function judge(g) { return g.n < MIN ? 'few' : g.p < WEAK ? 'weak' : g.p >= STRONG ? 'strong' : 'mid'; }
  var TAG = { weak: ['약점', '#b84a4a'], strong: ['강점', '#2f7d5b'], mid: ['보통', '#8a7a4a'], few: ['문항 적음', '#a0a6b5'] };
  function tag(g) { var t = TAG[judge(g)]; return '<span class="badge" style="background:' + t[1] + ';color:#fff;white-space:nowrap">' + t[0] + '</span>'; }

  /* 내 막대(색) + 반 평균 막대(회색) */
  function bar(label, g, c) {
    var col = g ? TAG[judge(g)][1] : '#ccc';
    return '<div class="jrb"><div class="n">' + esc(label) + '</div>' +
      '<div class="t"><div style="height:11px;background:#eef0f5;border-radius:6px;overflow:hidden"><i style="display:block;height:100%;width:' + (g ? g.p : 0) + '%;background:' + col + '"></i></div>' +
      (c ? '<div style="height:5px;background:#f5f6f9;border-radius:3px;overflow:hidden;margin-top:2px"><i style="display:block;height:100%;width:' + c.p + '%;background:#b9bfcd"></i></div>' : '') + '</div>' +
      '<div class="v"><b>' + (g ? g.p + '%' : '-') + '</b> <span class="muted sm">' + (g ? g.o + '/' + g.n : '') + (c ? ' · 반 ' + c.p + '%' : '') + '</span></div></div>';
  }
  var CSS = '<style>.jrb{display:grid;grid-template-columns:132px minmax(0,1fr) 124px;gap:10px;align-items:center;margin:7px 0}.jrb .n{font-size:13.5px;font-weight:700;line-height:1.3;word-break:keep-all}.jrb .v{text-align:right;font-size:13px;white-space:nowrap}' +
    '@media(max-width:600px){.jrb{grid-template-columns:minmax(0,1fr) auto;grid-template-areas:"n v" "t t";gap:3px 10px}.jrb .n{grid-area:n}.jrb .v{grid-area:v}.jrb .t{grid-area:t}}</style>';
  /* 틀린 번호를 '개념편1 정석 3·5번' 꼴로 */
  function wrongNos(rows) {
    var o = {}, ord = [];
    rows.filter(function (r) { return !r.ok; }).forEach(function (r) {
      var k = (r.book ? r.book + ' ' : '') + (r.sim ? '동형' : '정석');
      if (!o[k]) { o[k] = []; ord.push(k); }
      if (o[k].indexOf(r.no) < 0) o[k].push(r.no);
    });
    return ord.map(function (k) { return k + ' ' + o[k].sort(function (a, b) { return a - b; }).join(', ') + '번'; }).join(' / ');
  }

  window.jrPick = function (v) { SID = v; render(); };
  window.jrCard = function (L) {
    var D = collect(L.filter(function (x) { return x.ex && x.ex.items; }));
    var keys = Object.keys(D.stu);
    if (!D.rows.length) return '<div class="card" style="margin-bottom:12px"><b>강점·약점 분석</b><div class="muted sm">정립미션을 채점하면 대단원·소단원·유형·난이도별로 여기에 모여요.</div></div>';
    var staff = isStaff(), key;
    if (staff) {
      keys.sort(function (a, b) { return String(pn(D.stu[a])).localeCompare(String(pn(D.stu[b])), 'ko'); });
      if (keys.indexOf(SID) < 0) SID = keys[0];
      key = SID;
    } else {
      key = keys.filter(function (k) { return D.stu[k].me; })[0];
      if (!key) return '';
    }
    var mine = D.rows.filter(function (r) { return r.k === key; });
    var o = mine.filter(function (r) { return r.ok; }).length, fixed = mine.filter(function (r) { return r.c === 'T'; }).length;
    var many = keys.length > 1;
    var h = CSS + '<div class="card" style="margin-bottom:12px"><div class="row" style="align-items:center;flex-wrap:wrap"><b style="font-size:16px;white-space:nowrap">강점·약점 분석</b>';
    if (staff) h += '<select onchange="jrPick(this.value)" style="max-width:240px">' + keys.map(function (k) { var r = D.stu[k]; return '<option value="' + esc(k) + '"' + (k === key ? ' selected' : '') + '>' + esc((r.cls || '') + ' · ' + pn(r)) + '</option>'; }).join('') + '</select>';
    h += '<span class="sp"></span>';
    if (staff) h += '<a class="btn" style="text-decoration:none;white-space:nowrap" target="_blank" rel="noopener" href="notemaker.html?sid=' + encodeURIComponent(key) + '&only=' + encodeURIComponent('정립') + '">이 학생 정립 오답노트 만들기</a>';
    h += '</div><div class="muted sm" style="margin-top:6px">푼 문항 ' + mine.length + '개 · 처음에 맞힌 것 ' + o + '개 (' + pct(o, mine.length) + '%)' + (fixed ? ' · 고친 것(△) ' + fixed + '개' : '') + '</div>';

    /* 한눈 요약 */
    var T = group(mine, 'typ'), weak = T.filter(function (g) { return judge(g) === 'weak'; }).sort(function (a, b) { return a.p - b.p || b.n - a.n; }), strong = T.filter(function (g) { return judge(g) === 'strong'; }).sort(function (a, b) { return b.p - a.p || b.n - a.n; });
    h += '<div style="margin:10px 0 2px;font-size:14px;line-height:1.75">';
    h += '<div><span class="badge" style="background:#2f7d5b;color:#fff">강점</span> ' + (strong.length ? strong.slice(0, 4).map(function (g) { return esc(g.k) + ' <span class="muted sm">(' + g.o + '/' + g.n + ')</span>'; }).join(', ') : '<span class="muted">아직 ' + STRONG + '% 이상인 유형이 없어요</span>') + '</div>';
    h += '<div><span class="badge" style="background:#b84a4a;color:#fff">약점</span> ' + (weak.length ? weak.slice(0, 4).map(function (g) { return esc(g.k) + ' <span class="muted sm">(' + g.o + '/' + g.n + ')</span>'; }).join(', ') : '<span class="muted">' + WEAK + '% 미만인 유형이 없어요</span>') + '</div>';
    var oS = mine.filter(function (r) { return !r.sim; }), oD = mine.filter(function (r) { return r.sim; });
    if (oS.length && oD.length) {
      var ps = pct(oS.filter(function (r) { return r.ok; }).length, oS.length), pd = pct(oD.filter(function (r) { return r.ok; }).length, oD.length);
      h += '<div class="muted sm">정석 ' + ps + '% → 동형 ' + pd + '%' + (ps - pd >= 15 ? ' · 풀이를 외운 것은 아닌지 다시 확인해 주세요' : pd >= ps ? ' · 배운 방법을 새 문제에도 잘 쓰고 있어요' : '') + '</div>';
    }
    h += '</div>';

    /* 난이도 · 소단원 */
    var cl = D.rows;
    var mlv = byKey(group(mine, 'lv')), clv = byKey(group(cl, 'lv')), ms = group(mine, 'small'), cs = byKey(group(cl, 'small'));
    h += '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:6px 28px;margin-top:8px">';
    h += '<div><h3 style="font-size:14px;margin:8px 0 2px">난이도별 <span class="muted sm" style="font-weight:400">(정석 기준)</span></h3>' + LV.map(function (l) { return mlv[l] ? bar('난이도 ' + l, mlv[l], many ? clv[l] : null) : ''; }).join('') + '</div>';
    var big = {}; mine.forEach(function (r) { big[r.small] = r.big; });
    var bigs = []; ms.forEach(function (g) { if (bigs.indexOf(big[g.k]) < 0) bigs.push(big[g.k]); });
    h += '<div>' + bigs.map(function (b) {
      return '<h3 style="font-size:14px;margin:8px 0 2px">' + esc(b || '단원') + ' <span class="muted sm" style="font-weight:400">소단원별</span></h3>' +
        ms.filter(function (g) { return big[g.k] === b; }).map(function (g) { return bar(g.k, g, many ? cs[g.k] : null); }).join('');
    }).join('') + '</div></div>';

    /* 유형별 표 */
    var small = {}; mine.forEach(function (r) { small[r.typ] = r.small; });
    T.sort(function (a, b) { return (a.n < MIN) - (b.n < MIN) || a.p - b.p || b.n - a.n; });
    h += '<h3 style="font-size:14px;margin:14px 0 4px">유형별 <span class="muted sm" style="font-weight:400">(약한 것부터)</span></h3><div style="overflow-x:auto"><table class="tbl" style="min-width:560px;word-break:keep-all"><tr><th style="text-align:left">유형</th><th>소단원</th><th>맞음</th><th>정답률</th><th>판정</th><th style="text-align:left">틀린 번호</th></tr>' +
      T.map(function (g) { return '<tr><td style="text-align:left"><b>' + esc(g.k) + '</b></td><td class="sm">' + esc(small[g.k]) + '</td><td>' + g.o + '/' + g.n + '</td><td>' + g.p + '%</td><td>' + tag(g) + '</td><td style="text-align:left" class="sm">' + (esc(wrongNos(g.rows)) || '-') + '</td></tr>'; }).join('') + '</table></div>';
    return h + '<div class="muted sm" style="margin-top:6px">판정은 ' + MIN + '문항 이상 푼 것만: ' + WEAK + '% 미만 약점 · ' + STRONG + '% 이상 강점. △(고친 것)는 처음에 틀린 것으로 세요.' + (many ? ' 회색 가는 막대는 반 전체.' : '') + '</div></div>';
  };
})();
