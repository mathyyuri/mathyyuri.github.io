/* 동형모의고사 탭 (미션 화면의 칩) — index.html 이 gsmcmp.js 다음에 불러 써요. 서버 변경 없음.
   · 대치에스플러스 S+반·S반 학생(학부모)과, 학원을 '대치'로 고른 선생님 화면(반: 전체·S+반·S반)에만 보여요.
   · 분류 = 미션의 분류(cat)가 '동형모의고사' 인 것 (예: 보라고 25 1-2 기말 동형 N회). 점수는 미션을 채점해 쌓인 기록(MS.items 의 roster)을 그대로 써요.
   · 학생: 내 점수 추이(반 평균과 비교) · 회차별 내 점수·반 순위.  선생님: 회차별 S+반·S반 평균 추이 · 학생×회차 점수표 · 회차별 요약.
   · 회차를 누르면 기존 미션과 똑같이 정오표·분석(msDetail)이 펼쳐져요.
   index.html 의 전역(S, MS, me, isStaff, curAc, stuOf, esc, pn, msStat, msDetail, msDay, MSC)을 가져다 써요. */
(function () {
  var CAT = '동형모의고사', COL = {'S+': '#1f3a6e', 'S': '#b76e79'};
  var base = function (c) { return String(c || '').replace(/반$/, ''); };
  var r1 = function (v) { return Math.round(v * 10) / 10; };
  var inMock = function (c) { var b = base(c); return b === 'S+' || b === 'S'; };

  /* 이 칩을 보여 줄 사람인가 */
  window.mockOk = function () {
    try {
      if (isStaff()) { if (curAc() !== 'ds') return false; return S.cls === 'all' || inMock(S.cls); }
      var st = stuOf(me()); return !!st && inMock(st.cls);
    } catch (e) { return false; }
  };
  window.mockIs = function (it) { try { return msCatOf(it) === CAT; } catch (e) { return false; } };

  /* 회차 하나의 정보: 점수 줄(반 구분 포함) */
  function meta(it) {
    var nm = String(it.ex.name || ''), m = /(\d+)\s*회/.exec(nm), tot = 0;
    it.ex.items.forEach(function (x) { tot += (+x.pts || 1); });
    tot = r1(tot) || 100;
    var stf = isStaff(), want = stf && S.cls !== 'all' ? base(S.cls) : null, mine = null;
    if (!stf) { try { var ms = stuOf(me()); mine = ms ? base(ms.cls) : null; } catch (e) {} }   /* 학생: 반 평균·순위는 우리 반끼리 (전체 대상 미션이라도) */
    var rows = it.roster.filter(function (r) {
      if (r.score == null || isNaN(+r.score)) return false;
      var b = base(r.cls);
      if (stf) return want ? b === want : (b === 'S+' || b === 'S');
      return !mine || b === mine;
    });
    return {it: it, n: m ? +m[1] : 0, name: nm, short: m ? m[1] + '회' : nm.slice(0, 6), date: String(it.ex.date || '').slice(0, 10), tot: tot, rows: rows,
      pct: function (v) { return v * 100 / tot; }};
  }
  var avg = function (a) { return a.length ? a.reduce(function (s, v) { return s + v; }, 0) / a.length : null; };
  function stat(mt, cls) {
    var sc = mt.rows.filter(function (r) { return !cls || base(r.cls) === cls; }).map(function (r) { return +r.score; });
    return {n: sc.length, avg: avg(sc), max: sc.length ? Math.max.apply(null, sc) : null, min: sc.length ? Math.min.apply(null, sc) : null};
  }
  var sc1 = function (v) { return v == null ? '-' : r1(v); };

  /* 꺾은선 그림 — series: [{name,color,dash,pts:[값|null …]}], labels: x 이름들 (값은 0~100 으로 바꾼 점수) */
  function lines(series, labels) {
    var W = 560, H = 190, pl = 32, pr = 14, pt = 14, pb = 24, n = labels.length, X = function (i) { return n < 2 ? (pl + W - pr) / 2 : pl + (W - pl - pr) * i / (n - 1); }, Y = function (v) { return pt + (H - pt - pb) * (1 - v / 100); };
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" style="width:100%;max-width:640px;height:auto;display:block">';
    [0, 25, 50, 75, 100].forEach(function (v) { s += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + Y(v) + '" y2="' + Y(v) + '" stroke="#e6e9f1"/><text x="' + (pl - 5) + '" y="' + (Y(v) + 4) + '" text-anchor="end" font-size="10" fill="#8a8f9e">' + v + '</text>'; });
    labels.forEach(function (l, i) { s += '<text x="' + X(i) + '" y="' + (H - 7) + '" text-anchor="middle" font-size="10" fill="#8a8f9e">' + esc(l) + '</text>'; });
    series.forEach(function (se, k) {
      var P = []; se.pts.forEach(function (v, i) { if (v != null) P.push([X(i), Y(v), v]); });
      if (!P.length) return;
      s += '<polyline fill="none" stroke="' + se.color + '" stroke-width="2"' + (se.dash ? ' stroke-dasharray="5 4"' : '') + ' points="' + P.map(function (p) { return p[0] + ',' + p[1]; }).join(' ') + '"/>';
      P.forEach(function (p) { s += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="3.4" fill="' + se.color + '"><title>' + esc(se.name) + ' ' + r1(p[2]) + '점</title></circle>' + (se.nolab ? '' : '<text x="' + p[0] + '" y="' + (p[1] - 7 + (k % 2 ? 15 : 0)) + '" text-anchor="middle" font-size="9.5" fill="' + se.color + '">' + r1(p[2]) + '</text>'); });
    });
    s += '</svg><div class="sm muted" style="margin-top:2px">' + series.map(function (se) { return '<b style="color:' + se.color + '">' + (se.dash ? '┅' : '━') + ' ' + esc(se.name) + '</b>'; }).join(' &nbsp; ') + '</div>';
    return s;
  }
  var kpi = function (a) { return '<div class="kpi k4">' + a.map(function (x) { return '<div><b>' + x[0] + '</b><span>' + x[1] + '</span></div>'; }).join('') + '</div>'; };

  /* 회차 표 — 학생/선생님 공통 틀. cells(mt) 가 [점수칸, 칸…] 을 돌려줘요. 누르면 정오표·분석이 펼쳐져요. */
  function table(M, head, cells) {
    var span = head.length + 1, h = '<div class="card" style="padding:8px 4px"><table class="tbl"><tr><th style="text-align:left">회차</th>' + head.map(function (t) { return '<th>' + t + '</th>'; }).join('') + '</tr>';
    M.slice().sort(function (a, b) { return String(b.date).localeCompare(String(a.date)) || b.n - a.n; }).forEach(function (mt) {
      var it = mt.it, id = it.m.id, op = !!S.open['ms' + id], st = msStat(it);
      h += '<tr style="cursor:pointer" data-a="open" data-id="ms' + id + '"><td style="text-align:left"><b>' + esc(mt.name) + '</b> <span class="muted">' + (op ? '▲' : '▼') + '</span><div class="muted sm">' + esc(mt.date.slice(5).replace('-', '/')) + '</div></td>' + cells(mt, st).map(function (c) { return '<td>' + c + '</td>'; }).join('') + '</tr>';
      if (op) h += '<tr><td colspan="' + span + '" style="text-align:left;padding:12px 14px;background:#fbf8f1;max-width:0;width:100%;overflow:hidden">' + (st.n ? msDetail(it, st) : '<div class="muted">아직 채점 전이에요.</div>') + '</td></tr>';
    });
    return h + '</table></div>';
  }

  /* ───── 학생·학부모 화면 ───── */
  function stuView(M) {
    var done = M.filter(function (mt) { return mt.rows.length; }).sort(function (a, b) { return String(a.date).localeCompare(String(b.date)) || a.n - b.n; });
    var mine = function (mt) { var r = mt.rows.filter(function (q) { return q.me; })[0]; return r ? +r.score : null; };
    var my = done.map(mine), got = my.filter(function (v) { return v != null; });
    var cl = done.map(function (mt) { return avg(mt.rows.map(function (r) { return +r.score; })); });
    var h = '';
    if (got.length) {
      var last = my.slice().reverse().filter(function (v) { return v != null; })[0], prev = got.length > 1 ? got[got.length - 2] : null;
      h += '<div class="card" style="padding:12px 16px;margin-bottom:10px"><b>내 동형모의고사 성적</b> <span class="muted sm">회차별 점수와 우리 반 평균</span>' +
        kpi([[got.length + '회', '응시'], [sc1(avg(got)), '내 평균'], [sc1(Math.max.apply(null, got)), '최고 점수'], [sc1(last) + (prev != null ? ' <small style="color:' + (last >= prev ? '#2f7d5b' : '#b84a4a') + '">' + (last >= prev ? '▲' : '▼') + r1(Math.abs(last - prev)) + '</small>' : ''), '최근 점수']]) +
        (done.length > 1 ? lines([{name: '내 점수', color: '#d4486a', pts: done.map(function (mt, i) { return my[i] == null ? null : mt.pct(my[i]); })}, {name: '우리 반 평균', color: '#8a8f9e', dash: 1, nolab: 1, pts: done.map(function (mt, i) { return cl[i] == null ? null : mt.pct(cl[i]); })}], done.map(function (mt) { return mt.short; })) : '<div class="muted sm" style="margin-top:6px">2회 이상 보면 점수 추이 그래프가 나와요.</div>') + '</div>';
    } else h += '<div class="card"><div class="empty">아직 채점된 내 동형모의고사 기록이 없어요.</div></div>';
    return h + '<div class="note">회차를 누르면 <b>정오표</b>와 <b>분석</b>이 펼쳐져요. 클리어 = 틀린 문제를 모두 고친 상태(남은 오답 0개)예요.</div>' +
      table(M, ['내 점수', '반 평균', '클리어'], function (mt, st) {
        var r = mt.rows.filter(function (q) { return q.me; })[0], a = avg(mt.rows.map(function (q) { return +q.score; }));
        if (!st.n) return ['<span class="muted sm">채점 전</span>', '-', '-'];
        if (!r) return ['<span class="muted sm">기록 없음</span>', sc1(a), '-'];
        var s = mt.rows.slice().sort(function (x, y) { return y.score - x.score; }), rk = 1, my = 0;
        s.forEach(function (q, i) { if (i && +q.score !== +s[i - 1].score) rk = i + 1; if (q.me) my = rk; });
        return ['<b style="font-size:16px">' + r1(+r.score) + '</b><div class="sm muted">반 ' + my + '위/' + mt.rows.length + '명</div>', sc1(a), st.me ? (st.me.clear ? '<span class="badge" style="background:#2f7d5b;color:#fff">클리어 ✓</span>' : '<b style="color:#b84a4a">남은 오답 ' + st.me.c.x + '개</b>') : '-'];
      });
  }

  /* ───── 선생님 화면 ───── */
  function staffView(M) {
    var done = M.filter(function (mt) { return mt.rows.length; }).sort(function (a, b) { return String(a.date).localeCompare(String(b.date)) || a.n - b.n; });
    var h = '';
    if (!done.length) return '<div class="card"><div class="empty">아직 채점된 동형모의고사가 없어요.</div></div>' + table(M, ['응시', '평균', '최고'], function (mt) { return ['-', '-', '-']; });
    var cls = ['S+', 'S'].filter(function (c) { return S.cls === 'all' || base(S.cls) === c; });
    var all = []; done.forEach(function (mt) { mt.rows.forEach(function (r) { all.push(+r.score); }); });
    var lastMt = done[done.length - 1], ls = stat(lastMt);
    h += '<div class="card" style="padding:12px 16px;margin-bottom:10px"><b>동형모의고사 성적 추이</b> <span class="muted sm">회차별 반 평균 (' + (S.cls === 'all' ? 'S+반·S반' : esc(S.cls)) + ')</span>' +
      kpi([[done.length + '회', '채점된 회차'], [all.length + '건', '누적 응시'], [sc1(avg(all)), '전체 평균'], [sc1(ls.avg), lastMt.short + ' 평균']]) +
      (done.length > 1 ? lines(cls.map(function (c) { return {name: c + '반 평균', color: COL[c], pts: done.map(function (mt) { var s = stat(mt, c); return s.avg == null ? null : mt.pct(s.avg); })}; }).concat(cls.length > 1 ? [{name: '전체 평균', color: '#8a8f9e', dash: 1, nolab: 1, pts: done.map(function (mt) { var s = stat(mt); return s.avg == null ? null : mt.pct(s.avg); })}] : []), done.map(function (mt) { return mt.short; })) : '<div class="muted sm" style="margin-top:6px">2회 이상 채점되면 추이 그래프가 나와요.</div>') + '</div>';
    /* 학생 × 회차 점수표 */
    var stu = {}, order = [];
    done.forEach(function (mt) { mt.rows.forEach(function (r) { var k = r.k || r.name; if (!stu[k]) { stu[k] = {k: k, r: r, sc: {}}; order.push(k); } stu[k].sc[mt.it.m.id] = +r.score; stu[k].r = r; }); });
    var ord = {'S+': 0, 'S': 1}, list = order.map(function (k) { var o = stu[k], v = []; done.forEach(function (mt) { if (o.sc[mt.it.m.id] != null) v.push(o.sc[mt.it.m.id]); }); o.n = v.length; o.avg = avg(v); return o; })
      .sort(function (a, b) { return (ord[base(a.r.cls)] || 0) - (ord[base(b.r.cls)] || 0) || (b.avg - a.avg); });
    var hd = '<tr><th class="nm">이름</th><th class="sm2">반</th>' + done.map(function (mt) { return '<th title="' + esc(mt.name) + '">' + esc(mt.short) + '</th>'; }).join('') + '<th class="sm2">평균</th><th class="sm2">응시</th></tr>';
    var body = list.map(function (o) {
      var c = base(o.r.cls);
      return '<tr><td class="nm">' + esc(pn(o.r)) + '</td><td style="color:' + (COL[c] || '#555') + ';font-weight:700">' + esc(c) + '</td>' + done.map(function (mt) { var v = o.sc[mt.it.m.id]; return '<td' + (v != null && mt.pct(v) < 60 ? ' class="no"' : '') + '>' + (v == null ? '<span class="muted">·</span>' : r1(v)) + '</td>'; }).join('') + '<td class="sm2">' + sc1(o.avg) + '</td><td class="sm2">' + o.n + '/' + done.length + '</td></tr>';
    }).join('');
    var ft = cls.concat(cls.length > 1 ? [''] : []).map(function (c) {
      return '<tr class="ft"><td class="nm">' + (c ? c + '반 평균' : '전체 평균') + '</td><td></td>' + done.map(function (mt) { var s = stat(mt, c); return '<td>' + sc1(s.avg) + '<i>' + s.n + '명</i></td>'; }).join('') + '<td class="sm2">' + sc1(avg(list.filter(function (o) { return !c || base(o.r.cls) === c; }).map(function (o) { return o.avg; }).filter(function (v) { return v != null; }))) + '</td><td></td></tr>';
    }).join('');
    h += '<div class="card" style="padding:10px 8px"><div style="padding:2px 10px 8px"><b>학생별 점수표</b> <span class="muted sm">· 60점 미만은 빨간색 · ·은 불참</span></div><div style="overflow-x:auto"><table class="msx">' + hd + body + ft + '</table></div></div>';
    h += '<div class="note">회차를 누르면 <b>정오표</b>와 <b>분석</b>이 펼쳐져요. 클리어 = 틀린 문제를 모두 고친 상태(남은 오답 0개)예요.</div>';
    /* 클리어·남은 오답은 이 화면에 나온 학생들(S+·S) 기준으로 다시 세요 (전체 대상 미션에는 다른 반 학생도 들어 있어서) */
    var clr = function (mt) {
      var len = mt.it.ex.items.length, sk = skipIdx(mt.it.ex.items), cl = 0, xs = 0;
      mt.rows.forEach(function (r) { var c = msCnt(r.ox, r._len || len, sk, null); xs += c.x; if (c.x === 0 && c.b === 0 && c.o + c.t > 0) cl++; });
      return {cl: cl, xs: xs, n: mt.rows.length};
    };
    h += table(M, cls.map(function (c) { return c + '반 평균'; }).concat(['응시', '최고', '클리어', '남은 오답']), function (mt, st) {
      var a = stat(mt);
      if (!a.n) return cls.map(function () { return '-'; }).concat(['-', '-', '-', '-']);
      var q = clr(mt);
      return cls.map(function (c) { var s = stat(mt, c); return s.n ? '<b>' + sc1(s.avg) + '</b><div class="sm muted">' + s.n + '명</div>' : '-'; })
        .concat([a.n + '명', sc1(a.max), '<div class="bar"><i style="width:' + Math.round(q.cl * 100 / q.n) + '%"></i></div><span class="sm">' + q.cl + ' / ' + q.n + '</span>', '<b>' + q.xs + '개</b>']);
    });
    return h;
  }

  /* index.html vMission 이 부르는 곳: L = 이 칩에 해당하는 미션 목록 */
  window.mockView = function (L) {
    var M = L.filter(window.mockIs).map(meta);
    if (!M.length) return '<div class="card"><div class="empty">아직 동형모의고사 기록이 없어요.</div></div>';
    return isStaff() ? staffView(M) : stuView(M);
  };
})();
