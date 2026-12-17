/* 학습 신호등 — 과제에서 아이가 누른 '확신(확실·긴가민가·모름)'과 실제 결과(○·✕)를 겹쳐서 정오표에 보여 줘요 (2026-12-18)
   · 확실 + 틀림  = 🔴 착각 (맞다고 믿었는데 틀림 — 가장 위험)    · 긴가민가 + 맞음 = 🟡 불안 정답 (운일 수 있음 — 굳히기 필요)
   · 확실 + 맞음  = 🟢 아는 문제                                 · 긴가민가 + 틀림 = 🟠 예상된 오답 (약한 곳)
   · 모름 + 맞음  = ⚪ 찍어서 맞음                                · 모름 + 틀림     = ⚫ 아직 모르는 문제
   정오표 칸 모서리에는 🔴(!)과 🟡(?)만 표시하고, 아래 '학습 신호등 결과표'에 6가지 조합을 다 보여 줘요.
   확신 자료는 서버에 이미 있어요(ac.omr_subs.conf) — 선생님은 ac_hw 'rows', 학생·학부모는 ac_hw 'open' 으로 읽기만 해요(서버 변경 없음).
   tbmission.html 이 render 끝에 sigAfter() 를 불러 줘요. */
(function () {
  var S, esc, call, isStaff, whoRow, gRows;
  window.sigInit = function (c) { S = c.S; esc = c.esc; call = c.call; isStaff = c.isStaff; whoRow = c.whoRow; gRows = c.gRows; };

  var K = {
    sX: { ic: '🔴', nm: '확실했는데 틀림', tag: '착각', col: '#d9334f', bg: '#fdecef', tip: '가장 위험해요! 맞다고 믿었는데 틀렸어요. 개념을 잘못 알고 있거나 조건을 놓쳤을 수 있어요 → 풀이를 꼭 다시 확인해요.' },
    uO: { ic: '🟡', nm: '긴가민가했는데 맞음', tag: '불안 정답', col: '#d89200', bg: '#fff6dc', tip: '맞았지만 확신이 없었어요. 운일 수 있어요 → 왜 맞는지 설명할 수 있을 때까지 한 번 더 풀어요.' },
    sO: { ic: '🟢', nm: '확실했고 맞음', tag: '아는 문제', col: '#2d8a55', bg: '#eaf6ee', tip: '정확히 알고 있는 문제예요.' },
    uX: { ic: '🟠', nm: '긴가민가했고 틀림', tag: '약한 곳', col: '#d9691f', bg: '#fff0e6', tip: '불안했던 대로 틀렸어요. 약한 부분이니 해설을 보고 다시 풀어요.' },
    nO: { ic: '⚪', nm: '모르는데 맞음', tag: '찍어서 맞음', col: '#7a8093', bg: '#f1f3f8', tip: '모른다고 했는데 맞았어요. 실력이 아니니 다시 풀어 봐요.' },
    nX: { ic: '⚫', nm: '모르고 틀림', tag: '아직 모름', col: '#4a5064', bg: '#e8eaf0', tip: '아직 모르는 문제예요. 해설과 개념을 먼저 봐요.' }
  };
  var ORDER = ['sO', 'sX', 'uO', 'uX', 'nO', 'nX'];

  var st = document.createElement('style');
  st.textContent =
    '.ox[data-sg],td[data-sg]{position:relative}' +
    '[data-sg="sX"]::after,[data-sg="uO"]::after{position:absolute;top:-6px;right:-6px;width:17px;height:17px;border-radius:50%;color:#fff;font:700 12px/17px sans-serif;text-align:center;box-shadow:0 0 0 1.5px #fff;pointer-events:none;z-index:2}' +
    'td[data-sg="sX"]::after,td[data-sg="uO"]::after{top:-3px;right:-3px;width:14px;height:14px;font-size:10px;line-height:14px}' +
    '[data-sg="sX"]::after{content:"!";background:#d9334f}[data-sg="uO"]::after{content:"?";background:#e0a100}' +
    '.sgc .sgt{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;margin:8px 0}' +
    '.sgc .sgk{border-radius:10px;padding:8px 10px;border:1px solid #e3e6ee}.sgc .sgk b{display:block;font-size:13px}.sgc .sgk .n{font-size:20px;font-weight:800;line-height:1.3}.sgc .sgk small{display:block;color:#666;font-size:11.5px;line-height:1.45}' +
    '.sgc table.sgm{width:100%;border-collapse:collapse;font-size:12.5px}.sgc table.sgm th{background:#f1f3f8;padding:5px 4px;font-weight:600;white-space:nowrap}.sgc table.sgm td{padding:5px 4px;border-bottom:1px solid #eef0f5;text-align:center}.sgc table.sgm td.l{text-align:left}' +
    '.sgc .sgh{margin:6px 0;font-size:12.5px;color:#555;line-height:1.7}.sgc .sgn{display:inline-block;margin:1px 2px;padding:0 6px;border-radius:9px;font-weight:700;font-size:12px}';
  document.head.appendChild(st);

  /* ───── 자료 불러오기 (한 미션당 한 번) ───── */
  function load(id) {
    if (S.SG && S.SG.id === id) return Promise.resolve(S.SG);
    var rec = S.SG = { id: id, rows: {}, none: false, loading: true };
    var staff = typeof isStaff === 'function' && isStaff();
    return call('ac_hw', { p_action: staff ? 'rows' : 'open', p_token: S.tok, p_args: { exam_id: id } }).then(function (j) {
      if (S.SG !== rec) return rec;
      rec.loading = false;
      if (!j || !j.ok) { rec.none = true; return rec; }
      if (staff) (j.rows || []).forEach(function (r) { if (r.conf && r.conf.length) rec.rows[r.sid] = { conf: r.conf, first: r.first_ox || '' }; });
      else if (j.mine && j.mine.conf && j.mine.conf.length) rec.rows['__me'] = { conf: j.mine.conf, first: '' };
      if (!Object.keys(rec.rows).length) rec.none = true;
      return rec;
    }).catch(function () { rec.loading = false; rec.none = true; return rec; });
  }

  function recOf(sid) { var R = S.SG && S.SG.rows; return R ? (R[sid] || R['__me'] || null) : null; }
  function oxOf(sid) {
    if (S.view === 'input' && S.G && S.G[sid]) return S.G[sid].join('');
    var r = (S.R || []).filter(function (x) { return x.k === sid; })[0];
    return (r && r.ox) || '';
  }
  /* 한 문항의 조합 키: 확신(s·u·n) + 처음 결과(O 맞음 / X·T 틀림) */
  function keyAt(rec, ox, i) {
    var c = rec.conf[i], v = ox[i];
    if (c !== 's' && c !== 'u' && c !== 'n') return null;
    if (v === 'O') return c + 'O';
    if (v === 'X' || v === 'T') return c + 'X';
    return null;
  }
  function tally(rec, ox) {
    var t = { sO: [], sX: [], uO: [], uX: [], nO: [], nX: [] };
    for (var i = 0; i < rec.conf.length; i++) { var k = keyAt(rec, ox, i); if (k) t[k].push(i + 1); }
    return t;
  }

  /* ───── 정오표 칸 표시 ───── */
  function markCell(el, k, sid) {
    if (k === 'sX' || k === 'uO') el.setAttribute('data-sg', k); else el.removeAttribute('data-sg');
    var base = (el.getAttribute('title') || '').replace(/ ?· ?신호등.*$/, '');
    if (k) el.setAttribute('title', base + (base ? ' ' : '') + '· 신호등 ' + K[k].ic + ' ' + K[k].nm); else el.setAttribute('title', base);
  }
  function paintGrid() {
    if (!S.SG || S.SG.none || S.view !== 'input') return;
    [].forEach.call(document.querySelectorAll('[data-a="cell"][data-k][data-i]'), function (el) {
      var sid = el.getAttribute('data-k'), rec = recOf(sid); if (!rec) { el.removeAttribute('data-sg'); return; }
      markCell(el, keyAt(rec, oxOf(sid), +el.getAttribute('data-i')), sid);
    });
  }
  function paintMy(sid) {
    var rec = recOf(sid); if (!rec) return;
    var ox = oxOf(sid);
    [].forEach.call(document.querySelectorAll('.ox[data-a="prob"][data-no]'), function (el) { markCell(el, keyAt(rec, ox, +el.getAttribute('data-no') - 1), sid); });
  }

  /* ───── 결과표 카드 ───── */
  function legendHtml() {
    return '<div class="sgt">' + ORDER.map(function (k) {
      var d = K[k]; return '<div class="sgk" style="background:' + d.bg + '"><b>' + d.ic + ' ' + d.tag + '</b><small>' + esc(d.nm) + '</small></div>';
    }).join('') + '</div>';
  }
  function sumTbl(rows) {
    var h = '<div style="overflow-x:auto"><table class="sgm"><tr><th>이름</th>' + ORDER.map(function (k) { return '<th title="' + esc(K[k].nm) + '">' + K[k].ic + ' ' + K[k].tag + '</th>'; }).join('') + '<th title="확신과 결과가 맞아떨어진 비율 (확실○ · 긴가민가✕ · 모름✕)">메타인지 일치</th></tr>';
    rows.forEach(function (x) {
      var n = 0; ORDER.forEach(function (k) { n += x.t[k].length; });
      var m = x.t.sO.length + x.t.uX.length + x.t.nX.length;
      h += '<tr><td class="l"><b>' + esc(x.name) + '</b></td>' + ORDER.map(function (k) {
        var c = x.t[k].length; return '<td' + (c && (k === 'sX' || k === 'uO') ? ' style="background:' + K[k].bg + ';font-weight:800;color:' + K[k].col + '"' : '') + '>' + (c || '<span style="color:#ccc">0</span>') + '</td>';
      }).join('') + '<td>' + (n ? Math.round(m * 100 / n) + '%' : '-') + '</td></tr>';
    });
    return h + '</table></div>';
  }
  function inputCard() {
    var rows = [];
    (typeof gRows === 'function' ? gRows() : (S.R || [])).forEach(function (r) {
      var rec = recOf(r.k); if (!rec) return;
      rows.push({ name: r.name, t: tally(rec, oxOf(r.k)) });
    });
    if (!rows.length) return '';
    return '<div class="card sgc" id="sigcard"><h3 style="margin-top:0">학습 신호등 결과표 <span class="muted sm" style="font-weight:400">아이가 누른 확신 × 실제 결과 · 칸 모서리 <b style="color:#d9334f">!</b>=확실했는데 틀림, <b style="color:#e0a100">?</b>=긴가민가했는데 맞음</span></h3>' +
      '<div class="sgh">정오표 칸 모서리의 <b style="color:#d9334f">!</b>(확실했는데 틀림)과 <b style="color:#e0a100">?</b>(긴가민가했는데 맞음)가 상담 포인트예요. 채점 입력을 바꾸면 칸 표시는 바로 따라 바뀌어요.</div>' + legendHtml() + sumTbl(rows) + '</div>';
  }
  function myCard(sid) {
    var rec = recOf(sid); if (!rec) return '';
    var t = tally(rec, oxOf(sid)), n = 0; ORDER.forEach(function (k) { n += t[k].length; });
    if (!n) return '';
    var m = t.sO.length + t.uX.length + t.nX.length;
    var h = '<div class="card sgc" id="sigcard"><h3 style="margin-top:0">나의 학습 신호등 <span class="muted sm" style="font-weight:400">내가 누른 확신 × 실제 결과 · 메타인지 일치 ' + Math.round(m * 100 / n) + '% (' + m + '/' + n + ')</span></h3><div class="sgt">';
    ORDER.forEach(function (k) {
      var d = K[k], a = t[k];
      h += '<div class="sgk" style="background:' + d.bg + ';border-color:' + (a.length && (k === 'sX' || k === 'uO') ? d.col : '#e3e6ee') + '"><b>' + d.ic + ' ' + d.tag + '</b><span class="n" style="color:' + d.col + '">' + a.length + '<small style="display:inline;font-size:12px;color:#777"> 문제</small></span>' +
        '<small>' + esc(d.nm) + '</small>' + (a.length ? '<div style="margin-top:4px">' + a.map(function (no) { return '<span class="sgn" style="background:#fff;color:' + d.col + ';border:1px solid ' + d.col + '">' + no + '번</span>'; }).join('') + '</div>' : '') + '</div>';
    });
    h += '</div>';
    var tips = [];
    if (t.sX.length) tips.push('<b style="color:' + K.sX.col + '">' + K.sX.ic + ' 확실했는데 틀린 ' + t.sX.length + '문제</b> — ' + esc(K.sX.tip));
    if (t.uO.length) tips.push('<b style="color:' + K.uO.col + '">' + K.uO.ic + ' 긴가민가했는데 맞은 ' + t.uO.length + '문제</b> — ' + esc(K.uO.tip));
    if (tips.length) h += '<div class="sgh">' + tips.join('<br>') + '</div>';
    return h + '</div>';
  }

  /* ───── tbmission.html 이 render 끝에 불러요 ───── */
  window.sigAfter = function () {
    if (!S || !S.ex || (S.view !== 'input' && S.view !== 'my')) return;
    var id = S.ex.id;
    load(id).then(function (rec) {
      if (!rec || rec.none || !S.ex || S.ex.id !== id) return;
      var old = document.getElementById('sigcard'); if (old) old.remove();
      if (S.view === 'input') {
        var html = inputCard(), anchor = document.getElementById('whycard');
        if (html && anchor) anchor.insertAdjacentHTML('beforebegin', html);
        paintGrid();
      } else {
        var r = typeof whoRow === 'function' ? whoRow() : null; if (!r) return;
        var html2 = myCard(r.k), anchor2 = document.getElementById('whymy');
        if (html2) { if (anchor2) anchor2.insertAdjacentHTML('beforebegin', html2); else { var g = document.querySelector('.oxg'); if (g && g.parentNode) g.parentNode.insertAdjacentHTML('afterend', html2); } }
        paintMy(r.k);
      }
    });
  };
  /* 정오표 칸을 눌러 ○✕ 를 바꾸면 모서리 표시도 따라가게 */
  document.addEventListener('click', function (ev) {
    if (S && S.view === 'input' && ev.target.closest && ev.target.closest('[data-a="cell"],[data-a="gall"],[data-a="gfill"],[data-a="gns"]')) setTimeout(paintGrid, 0);
  });
})();
