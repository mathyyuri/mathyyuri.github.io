/* 공수내모: 동형(수업) → 과제 비교 분석 · 과제 피드백 (서버 변경 없음 · 화면에서 계산)
   · 학생: 내 동형 ↔ 과제 비교 카드(틀렸던 문제를 과제에서 얼마나 맞혔나) + 피드백 글
   · 선생님: 반 전체 변화 분석(평균·회복률·문항/단원 변화·학생별 표)
   · 같은 회차의 동형과 과제는 번호가 같은 문제끼리 짝이에요 (과제 = 동형의 또 동형)
   전역: gsmCmpCard(key, n, o) / gsmCmpAll(key) / gsmCmpClass(n)   (key = 선생님이 볼 학생 key, 학생 본인은 비움) */
(function () {
  'use strict';
  var BR = '#9a8450', NV = '#1f3a6e', GR = '#2f7d5b', RD = '#b84a4a', OR = '#c47a1a';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function r1(v) { return Math.round(v * 10) / 10; }
  function pct(a, b) { return b ? Math.round(a / b * 100) : null; }
  function items() { return (typeof MS !== 'undefined' && MS && MS.items) ? MS.items : []; }
  function gsmIts() { return items().filter(function (it) { return it.ex && it.roster && it.roster.length && ['내모미션', '과제미션'].indexOf(msCatOf(it)) >= 0 && (typeof gsmShown !== 'function' || gsmShown(it)) && (typeof msVis !== 'function' || msVis(it)); }); }
  function infoOf(it) { return typeof gsmInfo === 'function' ? gsmInfo(it) : { n: 0, school: '' }; }
  function isHw(it) { return msCatOf(it) === '과제미션'; }
  function staff() { return typeof isStaff === 'function' && isStaff(); }
  function rowOf(it, key) {
    var rs = it.roster || [];
    for (var i = 0; i < rs.length; i++) { var r = rs[i]; if (r.ox && r.score != null && (staff() ? r.k === key : r.me)) return r; }
    return null;
  }
  /* 회차 n 의 동형·과제 */
  function pairOf(n) {
    var p = { n: n, dh: null, hw: null };
    gsmIts().forEach(function (it) { var i = infoOf(it); if (i.n !== n) return; if (isHw(it)) p.hw = it; else p.dh = it; });
    return p;
  }
  function allSetNos() {
    var o = {}; gsmIts().forEach(function (it) { var i = infoOf(it); if (i.n) o[i.n] = 1; });
    return Object.keys(o).map(Number).sort(function (a, b) { return a - b; });
  }
  function esOf(it, key) {   /* 서술형 칸별 비율(0~1) · 채점 전이면 null */
    if (!window.gsmEssPeek) return null; var eo = window.gsmEssPeek(it.m.id); if (!eo) return null;
    var row = key ? (eo.rows[key] || null) : (function () { var ks = Object.keys(eo.rows); return ks.length ? eo.rows[ks[0]] : null; })();
    if (!row || row.es_total == null) return null;
    return eo.max.map(function (m, j) { var v = row.es && row.es[j] != null && row.es[j] !== '' ? +row.es[j] : null; return v == null ? null : { v: v, m: m }; });
  }
  function ensureEss(its, cb) {   /* 서술형 점수를 한 번 불러와요 (없으면 객관식만 비교) */
    if (!window.gsmEssLoad || !window.gsmEssPeek) return;
    its.forEach(function (it) { if (!it || window.gsmEssPeek(it.m.id) !== undefined) return; window.__cmpBusy = window.__cmpBusy || {}; if (window.__cmpBusy[it.m.id]) return; window.__cmpBusy[it.m.id] = 1; window.gsmEssLoad(it).then(function () { try { if (cb) cb(); } catch (e) { } }); });
  }
  function unitOf(it, i) { var x = (it.ex.items || [])[i] || {}; return { unit: x.unit || '', sub: x.sub || '', no: x.no || (i + 1), pts: +x.pts || 0 }; }

  /* ── 한 학생의 동형 ↔ 과제 비교 ── */
  function compare(n, key) {
    var p = pairOf(n); if (!p.dh || !p.hw) return null;
    var a = rowOf(p.dh, key), b = rowOf(p.hw, key); if (!a || !b) return null;
    var len = Math.min((p.dh.ex.items || []).length, (p.hw.ex.items || []).length), ox1 = String(a.ox || ''), ox2 = String(b.ox || '');
    var c = { n: n, key: key, p: p, sc1: r1(+a.score), sc2: r1(+b.score), rec: [], late: [], stuck: [], held: [], slip: [], slipLate: [], units: {}, essay: [], len: len };
    for (var i = 0; i < len; i++) {
      var x = ox1.charAt(i), y = ox2.charAt(i); if (!x || !y) continue;
      var u = unitOf(p.hw, i), q = { i: i, no: u.no, unit: u.unit || unitOf(p.dh, i).unit, sub: u.sub || unitOf(p.dh, i).sub };
      var wrong0 = x !== 'O';
      if (q.unit) { var o = c.units[q.unit] = c.units[q.unit] || { u: q.unit, w: 0, rec: 0, late: 0, stuck: 0, held: 0, slip: 0 }; if (wrong0) { o.w++; if (y === 'O') o.rec++; else if (y === 'T') o.late++; else o.stuck++; } else { if (y === 'O') o.held++; else o.slip++; } }
      if (wrong0) { if (y === 'O') c.rec.push(q); else if (y === 'T') c.late.push(q); else c.stuck.push(q); }
      else { if (y === 'O') c.held.push(q); else if (y === 'T') c.slipLate.push(q); else c.slip.push(q); }
    }
    var e1 = esOf(p.dh, key), e2 = esOf(p.hw, key);
    if (e1 && e2) e1.forEach(function (x1, j) { var x2 = e2[j]; if (x1 && x2) c.essay.push({ no: j + 1, a: pct(x1.v, x1.m), b: pct(x2.v, x2.m), av: x1.v, bv: x2.v, m: x2.m }); });
    c.w = c.rec.length + c.late.length + c.stuck.length;
    c.recPct = c.w ? pct(c.rec.length, c.w) : null;
    return c;
  }
  function nos(a) { return a.map(function (q) { return q.no + '번'; }).join('·'); }
  function unitsOf(a) { var o = {}; a.forEach(function (q) { if (q.unit) o[q.unit] = 1; }); return Object.keys(o); }
  function subOf(a) { var o = []; a.forEach(function (q) { if (q.sub && o.indexOf(q.sub) < 0) o.push(q.sub); }); return o; }

  /* ── 피드백 글 (규칙으로 쓴 글 — 따뜻하고 구체적으로) ── */
  function genFeed(c) {
    var L = [], d = r1(c.sc2 - c.sc1), nm = c.n + '회';
    L.push('동형 ' + nm + ' ' + c.sc1 + '점 → 과제 ' + nm + ' ' + c.sc2 + '점으로 ' + (Math.abs(d) < 0.05 ? '점수가 같아요.' : (d > 0 ? d + '점 올랐어요.' : Math.abs(d) + '점 내려갔어요.')) + ' (과제는 처음 낸 답 기준이에요)');
    if (c.w) {
      var s = '동형에서 틀렸던 ' + c.w + '문제 중 ' + c.rec.length + '문제(' + c.recPct + '%)를 과제에서는 <처음부터 맞혔어요>.';
      if (c.rec.length) { var us = unitsOf(c.rec); s += ' ' + nos(c.rec) + (us.length ? '(' + us.slice(0, 3).join('·') + ')' : '') + ' 유형을 잡은 거예요.'; }
      L.push(s);
      if (c.late.length) L.push(nos(c.late) + '은 처음에는 틀렸지만 다시 풀어서 고쳤어요. 개념은 알고 있으니 처음 풀 때 조건을 한 번 더 읽고 계산을 검산하는 습관을 붙이면 점수로 바로 이어져요.');
      if (c.stuck.length) { var sb = subOf(c.stuck); L.push(nos(c.stuck) + '은 동형에서도 과제에서도 틀렸어요' + (sb.length ? ' (' + sb.slice(0, 3).join(' · ') + ')' : (unitsOf(c.stuck).length ? ' (' + unitsOf(c.stuck).slice(0, 3).join(' · ') + ')' : '')) + '. 아직 이 유형이 약점이니 해설을 보고 같은 유형을 한 번 더 풀어서 확실히 정리해요.'); }
    } else L.push('동형에서 틀린 문제가 없었어요. 과제에서도 실력을 그대로 이어 갔는지 아래에서 확인해요.');
    if (c.slip.length || c.slipLate.length) { var sl = c.slip.concat(c.slipLate); L.push('동형에서 맞혔던 ' + nos(sl) + '이 과제에서는 틀렸어요. 개념 부족보다는 실수나 확신 부족일 가능성이 커서, 풀이를 끝까지 쓰고 검산하는 연습이 필요해요.'); }
    if (c.essay.length) {
      var es = c.essay.map(function (e) { return '서술형 ' + e.no + '번 ' + (e.a == null ? '-' : e.a) + '% → ' + (e.b == null ? '-' : e.b) + '%'; }).join(' · ');
      var up = c.essay.filter(function (e) { return e.a != null && e.b != null && e.b - e.a >= 15; }).length, dn = c.essay.filter(function (e) { return e.a != null && e.b != null && e.a - e.b >= 15; }).length;
      L.push(es + (up ? ' — 풀이 과정을 쓰는 힘이 늘었어요.' : dn ? ' — 서술형에서 과정이 빠지는 부분을 다시 점검해요.' : ''));
    }
    var rr = c.recPct;
    L.push(c.w && rr >= 70 && d >= 0 ? '동형에서 약했던 부분을 과제로 잘 메웠어요. 이 방식(오답 정리 → 같은 유형 반복)을 계속 유지해요!' : c.w && rr != null && rr < 40 ? '동형의 오답이 과제에서 아직 많이 남아 있어요. 다음 과제 전에 동형 오답노트를 먼저 정리하고, 해설 영상을 다시 보면서 같은 유형을 풀어 봐요.' : '조금씩 나아지고 있어요. 아직 남은 문제 유형을 오답노트로 정리하면서 다음 회차를 준비해요.');
    return L.join(' ').replace(/[<>]/g, '');
  }

  /* 선생님이 고쳐 저장한 글이 있으면 그 글(없으면 자동 문구) */
  function savedFeed(c) { var hw = c.p && c.p.hw; if (!hw || !window.gsmNoteText) return null; var s = window.gsmNoteText(hw.m.id, c.key, 'hwd'); return s == null ? null : s; }
  function feedText(c) { var s = savedFeed(c); return s != null ? s : genFeed(c); }
  function ensureNotes(its, cb) {
    if (!window.gsmNoteLoad || !window.gsmNoteText) return;
    its.forEach(function (it) { if (!it) return; window.__cmpNt = window.__cmpNt || {}; if (window.__cmpNt[it.m.id]) return; window.__cmpNt[it.m.id] = 1; window.gsmNoteLoad(it.m.id).then(function () { try { if (cb) cb(); } catch (e) { } }); });
  }
  /* ── 학생 카드 ── */
  function chip(txt, col, bg) { return '<span style="display:inline-block;margin:2px 3px 2px 0;padding:2px 9px;border-radius:999px;font-size:12px;font-weight:700;color:' + col + ';background:' + bg + '">' + txt + '</span>'; }
  function dots(c) {
    var h = '', sets = [['rec', '✓ 과제에서 맞힘', GR, '#e3f3ea'], ['late', '△ 다시 풀어 고침', OR, '#fbefcf'], ['stuck', '✕ 아직 틀려요', RD, '#f7dede'], ['slip', '! 새로 틀림', '#7a4a8a', '#efe4f4']];
    sets.forEach(function (s) { var a = s[0] === 'slip' ? c.slip.concat(c.slipLate) : c[s[0]]; if (!a.length) return; h += '<div style="margin-top:6px">' + chip(s[1] + ' ' + a.length + '개', s[2], s[3]) + ' <span class="sm" style="font-size:12.5px">· ' + nos(a) + (unitsOf(a).length ? ' · ' + unitsOf(a).slice(0, 3).join(', ') : '') + '</span></div>'; });
    return h;
  }
  function cardHtml(c, o) {
    o = o || {};
    var d = r1(c.sc2 - c.sc1), col = d > 0 ? GR : d < 0 ? RD : '#777', ar = d > 0 ? '▲ ' : d < 0 ? '▼ ' : '– ';
    var bar = c.w ? '<div style="margin:8px 0 2px"><div style="display:flex;height:12px;border-radius:7px;overflow:hidden;background:#eee"><i style="width:' + pct(c.rec.length, c.w) + '%;background:' + GR + '"></i><i style="width:' + pct(c.late.length, c.w) + '%;background:#e6c35c"></i><i style="width:' + pct(c.stuck.length, c.w) + '%;background:' + RD + '"></i></div><div class="sm muted" style="font-size:12px;margin-top:3px">동형에서 틀린 ' + c.w + '문제가 과제에서 — <b style="color:' + GR + '">맞힘 ' + c.rec.length + '</b> · <b style="color:' + OR + '">고침 ' + c.late.length + '</b> · <b style="color:' + RD + '">아직 틀림 ' + c.stuck.length + '</b></div></div>' : '';
    var un = Object.keys(c.units).map(function (k) { return c.units[k]; }).filter(function (u) { return u.w; });
    var ut = un.length ? '<div style="margin-top:8px"><b style="font-size:13px">단원별 회복</b><div style="margin-top:3px">' + un.map(function (u) { var p = pct(u.rec, u.w); return '<div style="display:flex;align-items:center;gap:8px;font-size:12.5px;margin:2px 0"><span style="flex:0 0 108px">' + esc(u.u) + '</span><span style="flex:1;height:8px;background:#eee;border-radius:4px;overflow:hidden"><i style="display:block;height:100%;width:' + p + '%;background:' + (p >= 70 ? GR : p >= 40 ? '#e6c35c' : RD) + '"></i></span><span style="flex:0 0 74px;text-align:right">' + u.rec + '/' + u.w + ' (' + p + '%)</span></div>'; }).join('') + '</div></div>' : '';
    var es = c.essay.length ? '<div style="margin-top:8px;font-size:12.5px"><b>서술형</b> ' + c.essay.map(function (e) { return e.no + '번 ' + (e.a == null ? '-' : e.a + '%') + ' → ' + (e.b == null ? '-' : e.b + '%'); }).join(' · ') + '</div>' : '';
    return '<div class="card" style="border-left:4px solid ' + BR + ';background:#fbf8ef;margin-bottom:10px;padding:12px 16px">' +
      '<div class="row"><b>' + c.n + '회 동형 → 과제 변화' + (o.name ? ' · ' + esc(o.name) : '') + '</b><span class="sp"></span><span style="font-size:13px"><span class="muted">' + c.sc1 + '점 → ' + c.sc2 + '점</span> <b style="color:' + col + '">' + ar + Math.abs(d) + '점</b></span></div>' +
      bar + dots(c) + ut + es +
      '<div style="margin-top:10px;padding:10px 12px;border-radius:10px;background:#fff;border:1px solid #eadfbf;font-size:13.5px;line-height:1.75"><b style="color:' + BR + '">과제 피드백</b><br>' + esc(feedText(c)) + '</div></div>';
  }
  window.gsmCmpCard = function (key, n, o) {
    var p = pairOf(n); if (p.dh && p.hw) { ensureEss([p.dh, p.hw], o && o.redraw); ensureNotes([p.hw], o && o.redraw); }
    var c = compare(n, key);
    if (!c) return (o && o.quiet) ? '' : '<div class="card muted sm" style="margin-bottom:10px">' + n + '회 동형과 과제가 모두 채점돼야 비교가 나와요.</div>';
    return cardHtml(c, o);
  };
  window.gsmCmpFeed = function (key, n) { var c = compare(n, key); return c ? feedText(c) : ''; };
  /* 학생 본인(또는 key 학생)의 모든 회차 비교 */
  window.gsmCmpAll = function (key, o) {
    var ns = allSetNos(), cs = [], its = [];
    ns.forEach(function (n) { var p = pairOf(n); if (p.dh && p.hw) { its.push(p.dh, p.hw); var c = compare(n, key); if (c) cs.push(c); } });
    ensureEss(its, o && o.redraw); ensureNotes(its.filter(function (it, i) { return i % 2 === 1; }), o && o.redraw);
    if (!cs.length) return '';
    var tw = cs.reduce(function (a, c) { return a + c.w; }, 0), tr = cs.reduce(function (a, c) { return a + c.rec.length; }, 0), tl = cs.reduce(function (a, c) { return a + c.late.length; }, 0);
    var h = '<div class="card" style="border-left:4px solid ' + BR + ';background:#fbf5e4;margin-bottom:10px;padding:12px 16px"><b>동형 → 과제 변화</b> <span class="muted sm">틀렸던 문제를 과제에서 얼마나 맞혔나</span>' +
      (tw ? '<div style="margin-top:6px;font-size:13.5px">지금까지 동형에서 틀린 <b>' + tw + '문제</b> 중 <b style="color:' + GR + '">' + tr + '문제(' + pct(tr, tw) + '%)</b>를 과제에서 처음부터 맞혔고' + (tl ? ', ' + tl + '문제는 다시 풀어 고쳤어요' : '') + '.</div>' : '') +
      '<div style="margin-top:6px">' + cs.map(function (c) { var d = r1(c.sc2 - c.sc1); return chip(c.n + '회 ' + c.sc1 + ' → ' + c.sc2 + (d ? ' (' + (d > 0 ? '+' : '') + d + ')' : ''), d >= 0 ? GR : RD, d >= 0 ? '#e3f3ea' : '#f7dede'); }).join('') + '</div></div>';
    return h + cs.slice().reverse().map(function (c) { return cardHtml(c, o); }).join('');
  };

  /* ── 선생님: 반 전체 변화 분석 ── */
  function classRows(n) {
    var p = pairOf(n); if (!p.dh || !p.hw) return null;
    var rows = [];
    (p.hw.roster || []).forEach(function (r) { if (!r.k || !r.ox || r.score == null) return; var c = compare(n, r.k); if (c) { c.name = r.name || r.nick || r.k; rows.push(c); } });
    return rows.length ? { p: p, rows: rows } : null;
  }
  function genClass(n, cr) {
    var rows = cr.rows, N = rows.length, a1 = r1(rows.reduce(function (s, c) { return s + c.sc1; }, 0) / N), a2 = r1(rows.reduce(function (s, c) { return s + c.sc2; }, 0) / N), d = r1(a2 - a1);
    var tw = rows.reduce(function (s, c) { return s + c.w; }, 0), tr = rows.reduce(function (s, c) { return s + c.rec.length; }, 0), tl = rows.reduce(function (s, c) { return s + c.late.length; }, 0), ts = rows.reduce(function (s, c) { return s + c.stuck.length; }, 0);
    var L = [n + '회: 동형 평균 ' + a1 + '점 → 과제 평균 ' + a2 + '점으로 ' + (Math.abs(d) < 0.05 ? '변화가 없어요' : (d > 0 ? d + '점 올랐어요' : Math.abs(d) + '점 내려갔어요')) + ' (' + N + '명 비교 · 과제는 처음 낸 답 기준).'];
    if (tw) L.push('동형에서 틀린 ' + tw + '문항 중 ' + tr + '문항(' + pct(tr, tw) + '%)을 과제에서 처음부터 맞혔고 ' + tl + '문항은 다시 풀어 고쳤어요. ' + ts + '문항은 아직 틀려요.');
    var um = {}; rows.forEach(function (c) { Object.keys(c.units).forEach(function (k) { var u = c.units[k], x = um[k] = um[k] || { u: k, w: 0, rec: 0 }; x.w += u.w; x.rec += u.rec; }); });
    var ul = Object.keys(um).map(function (k) { return um[k]; }).filter(function (u) { return u.w >= 2; }).map(function (u) { u.p = pct(u.rec, u.w); return u; }).sort(function (x, y) { return y.p - x.p; });
    if (ul.length) { var best = ul[0], worst = ul[ul.length - 1]; if (ul.length > 1 && best.p - worst.p >= 15) L.push('가장 잘 메운 단원은 ' + best.u + '(' + best.p + '%), 가장 더 보강이 필요한 단원은 ' + worst.u + '(' + worst.p + '%)예요.'); }
    var stuck = {}; rows.forEach(function (c) { c.stuck.forEach(function (q) { stuck[q.no] = (stuck[q.no] || 0) + 1; }); });
    var sl = Object.keys(stuck).map(function (k) { return { no: +k, n: stuck[k] }; }).sort(function (x, y) { return y.n - x.n; }).slice(0, 3).filter(function (x) { return x.n >= 2; });
    if (sl.length) L.push('동형에서도 과제에서도 여러 명이 틀린 문항: ' + sl.map(function (x) { return x.no + '번(' + x.n + '명)'; }).join(', ') + ' — 수업에서 한 번 더 다뤄 주세요.');
    var up = rows.filter(function (c) { return c.sc2 - c.sc1 >= 5; }).length, dn = rows.filter(function (c) { return c.sc1 - c.sc2 >= 5; }).length;
    L.push('학생별로는 ' + up + '명이 5점 이상 올랐고 ' + dn + '명이 5점 이상 내려갔어요.' + (dn ? ' 내려간 학생은 아래 표에서 새로 틀린 문항을 확인해 상담해 주세요.' : ''));
    return L.join(' ');
  }
  function classHtml(n, cr) {
    var rows = cr.rows.slice().sort(function (a, b) { return (b.sc2 - b.sc1) - (a.sc2 - a.sc1); });
    var N = rows.length, h = '<div class="card" style="border-left:4px solid ' + BR + ';background:#fbf8ef;margin-bottom:10px;padding:12px 16px"><b>' + n + '회 동형 → 과제 · 전체 변화 분석</b> <span class="muted sm">' + N + '명 · 같은 학생의 동형과 과제를 비교해요</span>';
    var len = Math.min((cr.p.dh.ex.items || []).length, (cr.p.hw.ex.items || []).length), qrows = [];
    for (var i = 0; i < len; i++) { var g1 = 0, t1 = 0, g2 = 0, t2 = 0; cr.rows.forEach(function (c) { var a = rowOf(cr.p.dh, c.key), b = rowOf(cr.p.hw, c.key); var x = String(a.ox || '').charAt(i), y = String(b.ox || '').charAt(i); if (x) { t1++; if (x === 'O') g1++; } if (y) { t2++; if (y === 'O') g2++; } }); qrows.push({ no: unitOf(cr.p.hw, i).no, a: pct(g1, t1), b: pct(g2, t2), u: unitOf(cr.p.hw, i).unit }); }
    var strip = qrows.map(function (q) { var d = q.a != null && q.b != null ? q.b - q.a : 0; var col = d >= 15 ? GR : d <= -15 ? RD : '#c9c3b0'; return '<i title="' + q.no + '번 ' + q.a + '% → ' + q.b + '% ' + esc(q.u) + '" style="display:inline-block;width:' + Math.max(18, Math.floor(560 / qrows.length) - 3) + 'px;margin:1px;padding:3px 0;text-align:center;font-style:normal;font-size:11px;border-radius:4px;background:' + col + ';color:' + (col === '#c9c3b0' ? '#444' : '#fff') + '">' + q.no + '</i>'; }).join('');
    h += '<div style="margin-top:8px;padding:10px 12px;border-radius:10px;background:#fff;border:1px solid #eadfbf;font-size:13.5px;line-height:1.75"><b style="color:' + BR + '">전체 분석</b><br>' + esc(genClass(n, cr)) + '</div>' +
      '<div style="margin-top:10px"><b style="font-size:13px">문항별 정답률 변화</b> <span class="muted sm">초록 = 15%p 이상 오름 · 빨강 = 15%p 이상 내림 · 번호에 마우스를 올리면 수치가 보여요</span><div style="margin-top:4px">' + strip + '</div></div>' +
      '<div class="sc" style="overflow-x:auto;margin-top:10px"><table class="tbl" style="width:100%;font-size:13px"><tr><th>학생</th><th>동형</th><th>과제</th><th>변화</th><th>틀린 문제 회복</th><th>아직 틀림</th><th>새로 틀림</th></tr>' +
      rows.map(function (c) { var d = r1(c.sc2 - c.sc1); return '<tr><td><b>' + esc(c.name) + '</b></td><td>' + c.sc1 + '</td><td>' + c.sc2 + '</td><td><b style="color:' + (d > 0 ? GR : d < 0 ? RD : '#777') + '">' + (d > 0 ? '▲' : d < 0 ? '▼' : '–') + ' ' + Math.abs(d) + '</b></td><td>' + (c.w ? (c.rec.length + c.late.length) + '/' + c.w + ' (' + pct(c.rec.length + c.late.length, c.w) + '%)' : '-') + '</td><td class="sm">' + (c.stuck.length ? nos(c.stuck) : '-') + '</td><td class="sm">' + (c.slip.length || c.slipLate.length ? nos(c.slip.concat(c.slipLate)) : '-') + '</td></tr>'; }).join('') + '</table></div>' +
      '<div class="muted sm" style="margin-top:6px">회복 = 동형에서 틀린 문제를 과제에서 처음부터 맞힘 + 다시 풀어 고침. 아직 틀림 = 두 번 다 틀림.</div></div>';
    return h;
  }
  window.gsmCmpClass = function (n, o) {
    var p = pairOf(n); if (p.dh && p.hw) ensureEss([p.dh, p.hw], o && o.redraw);
    var cr = classRows(n); if (!cr) return (o && o.quiet) ? '' : '<div class="card muted sm" style="margin-bottom:10px">' + n + '회 동형과 과제가 모두 채점돼야 변화 분석이 나와요.</div>';
    return classHtml(n, cr);
  };
  /* 성적표(A4) 쪽 안에 들어가는 본문 — 성적표 글꼴·상자 모양(rp-) 사용 */
  window.gsmCmpRpt = function (key, n, fb) {
    var c = compare(n, key); if (!c) return '';
    var d = r1(c.sc2 - c.sc1), arr = d > 0 ? '▲' : d < 0 ? '▼' : '–', col = d > 0 ? '#6b7a5e' : d < 0 ? '#a63d40' : '#5d604f';
    var kpi = '<div class="rp-kpi" style="grid-template-columns:1fr 1fr 1fr 1fr"><div><small>동형 ' + c.n + '회</small><b>' + c.sc1 + '</b></div><div><small>과제 ' + c.n + '회 (처음 답)</small><b>' + c.sc2 + '</b></div><div><small>점수 변화</small><b style="color:' + col + '">' + arr + ' ' + Math.abs(d) + '</b></div><div><small>틀린 문제 회복</small><b>' + (c.w ? pct(c.rec.length + c.late.length, c.w) + '%' : '-') + '</b></div></div>';
    var rows = [];
    function add(a, label, bg) { a.forEach(function (q) { rows.push('<tr style="background:' + bg + '"><td><b>' + q.no + '번</b></td><td class="l">' + esc(q.unit) + (q.sub ? '<div class="sb">' + esc(q.sub) + '</div>' : '') + '</td><td>' + label[0] + '</td><td>' + label[1] + '</td><td><b>' + label[2] + '</b></td></tr>'); }); }
    add(c.rec, ['✕ 틀림', '○ 맞음', '회복'], '#eef3e6'); add(c.late, ['✕ 틀림', '△ 고침', '다시 풀어 고침'], '#faf1d6'); add(c.stuck, ['✕ 틀림', '✕ 틀림', '아직 약점'], '#f4dddb'); add(c.slip.concat(c.slipLate), ['○ 맞음', '✕ 틀림', '새로 흔들림'], '#efe6f3');
    var tb = rows.length ? '<table class="rp-wt" style="margin-top:1.4mm"><tr><th>번호</th><th class="l">단원 · 세부 개념</th><th>동형</th><th>과제</th><th>결과</th></tr>' + rows.join('') + '</table>' : '<div class="rp-note" style="text-align:center">비교할 오답이 없어요!</div>';
    var un = Object.keys(c.units).map(function (k) { return c.units[k]; }).filter(function (u) { return u.w; });
    var ut = un.length ? '<div class="rp-sec"><h4>단원별 회복<small>동형에서 틀린 문제를 과제에서 맞힌 비율</small></h4>' + un.map(function (u) { var p = pct(u.rec + u.late, u.w); return '<div class="rp-ub2 sm"><div class="un"><b>' + esc(u.u) + '</b></div><div><div class="bb"><i style="width:' + p + '%;background:' + (p >= 70 ? '#6b7a5e' : p >= 40 ? '#c9a55d' : '#a63d40') + '"></i></div></div><div class="ln">' + (u.rec + u.late) + '/' + u.w + ' <small>' + p + '%</small></div></div>'; }).join('') + '</div>' : '';
    var es = c.essay.length ? '<div class="rp-sec"><h4>서술형 변화</h4><div class="rp-note">' + c.essay.map(function (e) { return '서술형 ' + e.no + '번 ' + (e.av) + '점(' + (e.a == null ? '-' : e.a) + '%) → ' + e.bv + '점(' + (e.b == null ? '-' : e.b) + '%)'; }).join(' · ') + '</div></div>' : '';
    return '<div class="rp-sec"><h4>동형 → 과제 한눈에<small>같은 번호 문제끼리 비교 · 과제는 처음 낸 답 기준</small></h4>' + kpi + '</div>' +
      '<div class="rp-sec"><h4>틀렸던 문제, 과제에서는?</h4>' + tb + '</div>' + ut + es +
      '<div class="rp-sec rp-fin"><h4>과제 피드백' + (fb && staff() ? '<small class="nocap ed">✎ 글을 눌러 수정 → 위쪽 [코멘트 저장]</small>' : '') + '</h4><div class="rp-note fin" style="white-space:pre-wrap">' + (fb ? fb(genFeed(c)) : esc(feedText(c))) + '</div><div class="rp-sig"><span class="sk">수학 강사</span><span class="sn">전유리</span><span class="sg">Mathy Yuri</span></div></div>';
  };
  /* 선생님 과제미션 첫머리: 비교가 가능한 모든 회차 */
  window.gsmCmpClassAll = function (o) {
    var h = '', ns = allSetNos().filter(function (n) { var p = pairOf(n); return p.dh && p.hw; });
    ns.slice().reverse().forEach(function (n) { h += window.gsmCmpClass(n, { quiet: true, redraw: o && o.redraw }); });
    return h;
  };
})();
