function solOf(so) {                                      /* 정답 칸에 보일 풀이: 그림은 빼고 문단째 420자 안팎까지 */
 var s = String(so || '').replace(/<img[^>]*>/g, ' '), ps = s.match(/<p[^>]*>[\s\S]*?<\/p>/g) || [], out = '', len = 0;
 if (!ps.length && s.replace(/<[^>]+>/g, '').trim()) ps = ['<p>' + s + '</p>'];
 for (var i = 0; i < ps.length; i++) {
  var pl = ps[i].replace(/<[^>]+>/g, '').replace(/\\[a-zA-Z]+/g, 'x').replace(/\s+/g, '').length; if (!pl || /^(풀이|해설)참[조고]\.?$/.test(ps[i].replace(/<[^>]+>/g, '').replace(/\s+/g, ''))) continue;
  if (len && len + pl > 420) { out += '<p><span class="see">… 이하는 상세 해설 참고</span></p>'; break; }
  out += ps[i]; len += pl;
 }
 return out || '<span class="see">상세 해설 참고</span>';
}
function isRefAn(a) { return /(풀이|해설)\s*참[조고]/.test(String(a == null ? '' : a)); }
/* 개인별 오답노트 — 편집 가능한 노트 (교재 엔진 복사본, notemaker.html 이 자료를 넣어 줌)
   · 자료(문제 풀·이론·처음 배치)는 HTML 안의 JSON, 고친 내용(S)은 이 컴퓨터(localStorage) + 파일 + 서버에 저장
   · 문제 상자(.pb)는 한 번 만들어 EL 에 보관하고, 쪽 나누기(layout)는 상자를 새 쪽으로 옮기기만 한다 */
(async function () {
 'use strict';
 var BS = String.fromCharCode(92);
 function $(i) { return document.getElementById(i); }
 function qa(root, sel) { return [].slice.call(root.querySelectorAll(sel)); }
 function rm(n) { if (n && n.parentNode) n.parentNode.removeChild(n); }
 function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
 /* 정답 글자 다듬기: 서버 정답이 \( \) 없이 수식 그대로('1 \leq k&lt; {\dfrac{5}{4}}')거나 &lt; 같은 HTML 글자가 섞여 있으면 수식 조각으로 감싸 준다 */
 function cleanCh(h) {                                  // 보기 칸의 군더더기(문단 껍데기 <p>·앞뒤 빈 줄)를 걷어 내요 — 문단 여백 때문에 보기 줄 사이가 벌어져요
  h = String(h == null ? '' : h); if (h.indexOf('<') < 0 || /<(table|ul|ol)\b|pe-bogi|cbox/.test(h)) return h;
  return h.replace(/<(p|div)\b[^>]*>/gi, '<br>').replace(/<\/(p|div)>/gi, '').replace(/&nbsp;/g, ' ').replace(/^(?:\s|<br\s*\/?>)+|(?:\s|<br\s*\/?>)+$/gi, '');
 }
 function normAns(a) {
  a = String(a == null ? '' : a);
  if (/&lt;\/?span\b/.test(a)) a = a.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');   /* 서버 정답에 수식 조각이 글자(&lt;span…)로 들어 있으면 되돌림 */
  a = a.replace(/<span\s+class=["']eq["'][^>]*>/g, '<span class="eq">');   /* 속성·따옴표가 달라도 같은 수식 조각으로 */
  if (/<span class="eq">/.test(a)) return a;
  a = a.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  if (/\\\(/.test(a) || !/\\[a-zA-Z]+|[\^_]\{|\{\\/.test(a)) return a;
  return a.split(/([가-힣ㄱ-ㅎ][가-힣ㄱ-ㅎ\s,.]*)/).map(function (x, i) { return (i % 2 || !/\S/.test(x)) ? x : (/^\s*/.exec(x)[0] + '\\(' + x.trim() + '\\)' + /\s*$/.exec(x)[0]); }).join('');
 }
 function J(id) { return JSON.parse($(id).textContent); }
 var POOL = J('pool'), FIGS = J('figs'), TH = J('theory'), INIT = J('init'), TYPES = J('types');
 var BY = {}, THBY = {};
 POOL.forEach(function (p) { BY[p.u] = p; });
 TH.forEach(function (b) { THBY[b.id] = b; });
 var KEY = window.NOTE_KEY || 'note_v1', st = document.querySelector('.stage'), CIRC = '①②③④⑤';
 var PN = { 1: '함수', 2: '합성함수', 3: '역함수' };
 var EL = {}, TEL = {}, EDIT = true, pages = [], cur = null, busy = false;

 /* ───────── 상태 ───────── */
 function fresh() { return { v: 1, tb: INIT.tb.slice(), mk: JSON.parse(JSON.stringify(INIT.mk)), ed: {}, th: {}, thDel: [], custom: {}, seq: 1, gseq: 200 }; }
 function loadLocal() { try { var t = localStorage.getItem(KEY); if (t) { var o = JSON.parse(t); if (o && o.v === 1) return o; } } catch (e) { } return null; }
 var S = loadLocal() || fresh();
 function item(u) { return BY[u] || S.custom[u]; }
 var saveT = null;
 function stat(m) { var e = $('stat'); if (e) e.textContent = m; }
 function save() {
  clearTimeout(saveT);
  saveT = setTimeout(function () {
   harvest();
   try { localStorage.setItem(KEY, JSON.stringify(S)); stat('이 컴퓨터에 자동 저장됨 · ' + new Date().toLocaleTimeString('ko-KR')); }
   catch (e) { stat('저장 공간이 부족해요 — [파일로 내려받기]를 해 주세요'); }
   dbSync();
  }, 600);
 }
 /* 노트에서 고친 문제 글·보기를 서버 문제 DB(원본)에도 자동 반영 — 원장 로그인이 이 컴퓨터에 남아 있을 때만, 처음 글은 서버가 따로 보관 */
 var dbSent = {}, dbBusy = false, dbAgain = false;
 function dbItems() {
  var out = [];
  Object.keys(S.ed).forEach(function (u) {
   var p = BY[u], e = S.ed[u]; if (!p || !p.h || e.stem == null) return;
   var ch = e.ch || [], key = JSON.stringify([e.stem, ch]);
   if (e.stem === p.st && JSON.stringify(ch) === JSON.stringify(p.ch || [])) return;     // 안 고친 문제는 건드리지 않아요
   if (dbSent[p.h] === key) return;
   out.push({ h: p.h, stem: e.stem, ch: ch, _k: key });
  });
  return out;
 }
 async function dbSync() {
  var ck = $('dbAuto'); if (ck && !ck.checked) return;
  if (dbBusy) { dbAgain = true; return; }
  var items = dbItems(); if (!items.length) return;
  var t = null; try { t = sessionStorage.getItem('pe_tok') || sessionStorage.getItem('book_tok') || localStorage.getItem('acadapp_tok_v1'); } catch (e) { }
  var note = ' · 서버 문제 DB에는 아직 반영 안 됨 (원장 로그인이 필요해요: [서버 저장·불러오기]에서 연결)';
  if (!t) { stat($('stat').textContent + note); return; }
  dbBusy = true;
  try {
   var j = await rpc('ac_problem', { p_action: 'save', p_token: t, p_args: { items: items.map(function (x) { return { h: x.h, stem: x.stem, ch: x.ch }; }) } });
   if (j && j.ok) { items.forEach(function (x) { dbSent[x.h] = x._k; }); stat('이 컴퓨터에 자동 저장됨 · 서버 문제 DB에도 반영 ' + j.updated + '개 · ' + new Date().toLocaleTimeString('ko-KR')); }
   else stat($('stat').textContent + ' · 서버 문제 DB 반영 실패: ' + ((j && j.error) || '') + (j && /로그인/.test(j.error || '') ? ' ([서버 저장·불러오기]에서 다시 연결해 주세요)' : ''));
  } catch (e) { }
  dbBusy = false;
  if (dbAgain) { dbAgain = false; dbSync(); }
 }

 /* ───────── 되돌리기 · 다시하기 (바꾸기 직전 상태를 통째로 기억) ───────── */
 var undoS = [], redoS = [], lastTypeSnap = 0;
 function btns() { var u = $('bUndo'), r = $('bRedo'); if (u) u.disabled = !undoS.length; if (r) r.disabled = !redoS.length; }
 function snap() { harvest(); undoS.push(JSON.stringify(S)); if (undoS.length > 60) undoS.shift(); redoS = []; btns(); }
 function restore(json) {
  var old = S; S = JSON.parse(json);
  Object.keys(EL).forEach(function (u) { if (JSON.stringify(old.ed[u]) !== JSON.stringify(S.ed[u])) delete EL[u]; });
  Object.keys(TEL).forEach(function (id) { if (old.th[id] !== S.th[id]) delete TEL[id]; });
  save(); return layout();
 }
 function undo() { if (!undoS.length || busy) return; harvest(); redoS.push(JSON.stringify(S)); restore(undoS.pop()); btns(); stat('되돌렸어요'); }
 function redo() { if (!redoS.length || busy) return; harvest(); undoS.push(JSON.stringify(S)); restore(redoS.pop()); btns(); stat('다시 적용했어요'); }

 /* ───────── 글·수식·그림 다듬기 ───────── */
 function plen(s) { s = String(s).replace(/<[^>]+>/g, ''); s = s.replace(/\\[a-zA-Z]+/g, 'x'); return s.replace(/[{}\\()\s]/g, '').length; }
 function emp(td) { return td.textContent.replace(/\s/g, '') === '' && !td.querySelector('img,table,.katex,.eq'); }
 function fixTables(root) {
  qa(root, 'table.hwpTbl').reverse().forEach(function (t) {
   if (!t.isConnected && !root.contains(t)) return;
   var rows = [].slice.call(t.rows), nested = !!t.querySelector('table');
   var syn = !nested && rows.length === 3 && rows[0].cells.length >= 4 && rows.every(function (r) { return r.cells.length === rows[0].cells.length; }) && emp(rows[1].cells[0]) && emp(rows[2].cells[0]);
   if (syn) { t.classList.add('syn'); return; }
   var tds = qa(t, 'td').filter(function (td) { return td.closest('table') === t; });
   var ne = tds.filter(function (td) { return !emp(td); });
   if (!ne.length && !nested) { rm(t); return; }
   if (!nested && ne.length > 2 && !t.querySelector('.hwpBogi')) { t.classList.add('grid'); return; }
   var box = document.createElement('div'); box.className = 'cbox';
   ne.forEach(function (td) { var d = document.createElement('div'); d.className = 'cc'; if (/^<\s*보기\s*>$/.test(td.textContent.trim())) d.className += ' tt'; d.innerHTML = td.innerHTML; box.appendChild(d); });
   t.parentNode.replaceChild(box, t);
  });
 }
 var RX_ALL = new RegExp(BS + BS + '\\((.*?)' + BS + BS + '\\)', 'gs');
 function texify(root) {
  qa(root, 'span.eq').forEach(function (s) {
   if (s.dataset.tex == null) { s.dataset.tex = s.textContent.replace(/^\s*\\\(/, '').replace(/\\\)\s*$/, ''); s.textContent = ''; }
  });
  var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), list = [], n;
  while ((n = w.nextNode())) { if (n.nodeValue.indexOf(BS + '(') >= 0 && !(n.parentNode.closest && n.parentNode.closest('.eq'))) list.push(n); }
  list.forEach(function (n) {
   var f = document.createDocumentFragment(), t = n.nodeValue, last = 0, m;
   RX_ALL.lastIndex = 0;
   while ((m = RX_ALL.exec(t))) {
    if (m.index > last) f.appendChild(document.createTextNode(t.slice(last, m.index)));
    var s = document.createElement('span'); s.className = 'eq'; s.dataset.tex = m[1]; f.appendChild(s); last = m.index + m[0].length;
   }
   if (last < t.length) f.appendChild(document.createTextNode(t.slice(last)));
   n.parentNode.replaceChild(f, n);
  });
 }
 function renderEq(s) {
  s.textContent = '';
  try { katex.render(s.dataset.tex || '', s, { throwOnError: false }); } catch (e) { s.textContent = s.dataset.tex; }
  s.setAttribute('contenteditable', 'false');
  if (!s.dataset.tex) { s.textContent = '[수식]'; }
 }
 function figLayout(root) {
  qa(root, 'img.fig').forEach(function (im) {
   im.classList.remove('wide');
   var p = im.parentNode;
   if (p === root) { var np = document.createElement('p'); np.className = 'figp'; root.insertBefore(np, im); np.appendChild(im); return; }
   if (p.tagName === 'P' && p.textContent.replace(/\s/g, '') === '' && !p.querySelector('.eq')) p.classList.add('figp');
  });
  qa(root, 'p.figp').forEach(function (p) {
   var pv = p.previousElementSibling;
   if (pv && pv.classList && pv.classList.contains('figp')) { while (p.firstChild) pv.appendChild(p.firstChild); rm(p); }
  });
 }
 function prepare(root) {
  fixTables(root); texify(root);
  qa(root, 'img[data-fig]').forEach(function (im) { var s = FIGS[im.getAttribute('data-fig')]; if (s) im.src = s; im.draggable = false; });
  figLayout(root);
  qa(root, 'span.eq').forEach(renderEq);
 }
 function ser(node) {
  var c = node.cloneNode(true);
  qa(c, '.ui').forEach(rm);
  qa(c, 'span.eq').forEach(function (s) { var t = s.dataset.tex || ''; s.removeAttribute('data-tex'); s.removeAttribute('contenteditable'); s.textContent = BS + '(' + t + BS + ')'; });
  qa(c, 'img[data-fig]').forEach(function (i) { i.removeAttribute('src'); i.removeAttribute('draggable'); i.classList.remove('sel'); });
  qa(c, '[contenteditable]').forEach(function (x) { x.removeAttribute('contenteditable'); });
  return c.innerHTML;
 }
 /* 보기가 칸 밖으로 잘리면(5칸 → 3칸 → 2칸 → 1칸) 칸 수를 줄여요: 글자 수로 어림한 칸 수는 분수·루트가 들어가면 모자라서 */
 function chFit(root) {
  var order = ['c5', 'c3', 'c2', 'c1'];
  qa(root || document, '.ch').forEach(function (ch) {
   if (ch.classList.contains('cf') || ch.classList.contains('cfix')) return;
   qa(ch, '.katex-html').forEach(function (k) { k.classList.remove('wrapok'); });
   for (var g = 0; g < 4; g++) {
    var cur = order.filter(function (c) { return ch.classList.contains(c); })[0];
    if (!cur || cur === 'c1') break;
    var bad = ch.scrollWidth > ch.clientWidth + 1 || qa(ch, '.cv').some(function (cv) { var k = cv.querySelector('.katex-html'); return (k && k.scrollWidth > cv.clientWidth + 1) || cv.scrollWidth > cv.clientWidth + 1; });
    if (!bad) break;
    ch.classList.remove(cur); ch.classList.add(order[order.indexOf(cur) + 1]);
   }
  });
 }
 function wrapFix(root) {
  chFit(root && root.closest ? root : document);
  qa(root || document, '.katex-html').forEach(function (k) {
   var host = k.closest('.ch .cv,.q,.tb2,.eq1,.es'); k.classList.remove('wrapok');
   var kt = k.parentNode; if (kt && kt.classList && kt.classList.contains('katex') && kt.style.fontSize) kt.style.fontSize = '';
   if (host && k.scrollWidth > host.clientWidth + 1) k.classList.add('wrapok');
   if (host && kt && kt.classList && kt.classList.contains('katex')) {     /* 칸보다 넓은 긴 수식(경우 나눔 등)은 칸에 맞게 글자를 줄여서 잘리지 않게 (끊어 쓰지 않음) */
    var z = host.offsetWidth ? host.getBoundingClientRect().width / host.offsetWidth : 1;      /* 화면 배율(zoom)이 있어도 같은 단위로 비교 */
    var kw = k.getBoundingClientRect().width, hw = (host.clientWidth - 2) * z;
    if (hw > 40 && kw > hw) { var r = hw / kw; if (r < 0.55) r = 0.55; kt.style.fontSize = (1.21 * r).toFixed(3) + 'em'; }
   }
  });
 }

 /* ───────── 상자 만들기 ───────── */
 /* ── 문제마다: 풀이 칸 바로 위 '틀린 이유'(필수) + 아래 '선생님 첨삭'. 화면에서 눌러 표시·적으면 S.fb 에 남아 인쇄에도 그대로 나와요 ── */
 var WHYT = ['조건 읽기', '개념 부족', '계산 실수', '시간 부족', '못 풀었음'];
 function fbOf(uid) { return (S.fb || {})[uid] || {}; }
 function fbSet(uid, k, v) { if (!S.fb) S.fb = {}; var o = S.fb[uid] || (S.fb[uid] = {}); o[k] = v; save(); }
 function whyHtml(fb) {
  var bx = function (k, v, label) { return '<span class="wk' + (fb[k] === v ? ' on' : '') + '" data-k="' + k + '" data-v="' + v + '"><i></i>' + label + '</span>'; };
  return '<div class="why5"><div class="wh"><b>틀린<br>이유</b></div><div class="wr"><div class="wo">'
   + WHYT.map(function (t, i) { return bx('why', i + 1, t); }).join('')
   + '</div><div class="ws"><em>못 풀었다면</em>' + bx('sub', 'u', '해설 보면 이해') + bx('sub', 'n', '봐도 모름')
   + '<span class="wl">막힌 곳</span><div class="fbt" data-f="stuck" contenteditable="true"></div></div></div></div>';
 }
 function tfbHtml(fb) {
  var bx = function (v, label) { return '<span class="wk' + (fb.mark === v ? ' on' : '') + '" data-k="mark" data-v="' + v + '"><i></i>' + label + '</span>'; };
  return '<div class="tfb"><div class="tth"><b>선생님 첨삭</b>' + bx('O', '○ 통과') + bx('T', '△ 보완') + bx('X', '✕ 다시') + '<em>확인</em></div><div class="fbt" data-f="memo" contenteditable="true"></div></div>';
 }
 document.addEventListener('click', function (e) {
  var b = e.target.closest && e.target.closest('.pb .wk'); if (!b) return;
  var pb = b.closest('.pb'), k = b.dataset.k, v = k === 'why' ? +b.dataset.v : b.dataset.v, on = !b.classList.contains('on');
  qa(pb, '.wk[data-k="' + k + '"]').forEach(function (x) { x.classList.remove('on'); }); if (on) b.classList.add('on');
  fbSet(pb.dataset.uid, k, on ? v : null);
 });
 document.addEventListener('input', function (e) {
  var t = e.target; if (!t.classList || !t.classList.contains('fbt')) return;
  var pb = t.closest('.pb'); if (pb) fbSet(pb.dataset.uid, t.dataset.f, t.innerText);
 });
 var TOOLS_P = '<span class="ui tools"><button data-a="up" title="앞으로">↑</button><button data-a="dn" title="뒤로">↓</button><button data-a="add" title="이 문제 뒤에 문제 추가">추가</button><button data-a="split" title="(1)(2)… 소문항으로 쪼개서 따로 문제로 만들기">쪼개기</button><button data-a="bogi" title="(1)(2)… 줄을 ㄱ. ㄴ. ㄷ. 보기 상자로 바꾸고, 줄이 없으면 빈 보기 상자를 넣어요">보기 상자</button><button data-a="merge" title="쪼개기로 만든 소문항을 원래 한 문제로 되돌리기">합치기</button><button data-a="meta" title="종류·정답·단원·난이도·해설 고치기, 고친 문제를 서버 문제 DB에 등록">정보·DB</button><button data-a="rst" title="고친 내용을 원래대로">원래대로</button><button data-a="del" class="red" title="이 문제를 교재에서 빼기">빼기</button></span>';
 var TOOLS_T = '<span class="ui tools"><button data-a="tdel" class="red" title="이 덩어리를 교재에서 빼기">빼기</button></span>';
 function mkProblem(uid) {
  var p = item(uid), e = S.ed[uid] || {}, t = p.k === 't';
  var el = document.createElement('div'); el.className = 'pb ' + (t ? 'tb' : 'mk'); el.dataset.uid = uid; if (p.es) el.className += ' es';
  var chs = ((e.ch && e.ch.length) ? e.ch : (p.ch || [])).map(cleanCh);
  if (!chs.length && /choiceRow/.test(e.stem != null ? e.stem : p.st)) el.className += ' inch';      // 교과서 문제: 보기(①~⑤)가 문제 글 안에 들어 있어요 → 숨기지 않고 보여요
  var rt =p.rt != null ? '<span class="rt ' + (p.rt < 50 ? 'lo' : p.rt >= 80 ? 'hi' : '') + '" title="처음 푼 결과만 센 정답률 · ' + p.rn + '명 중 ' + p.rk + '명 정답 (노트를 만든 때의 채점 기록)">정답률 ' + p.rt + '%</span>' : '';
  var hcTag = chs.length ? '<span class="ui hchTag' + (p.hh ? '' : ' off') + '" title="누르면 이 문제의 객관식 보기를 가렸다 보였다 해요(이 노트에서만, 자리는 그대로). 가린 채로 PDF·PNG 를 저장하면 보기가 빠져요">' + (p.hh ? '보기 숨김' : '보기 보임') + '</span>' : '';
  if (p.hh && chs.length) el.className += ' hch';
  var G = !!window.NOTE_GSM;
  var tg = (p.pl ? '<span class="ptag ' + (p.pl === '원본 문제' ? 'o' : (p.pl === '동형' || p.pl === '과제') ? 'd' : 'k') + '">' + p.pl + '</span>' : '') + (p.es ? '<span class="ptag s">서술형</span>' : '') + (G && p.lv ? '<span class="ptag l" data-l="' + p.lv + '">' + (p.lv === '킬러' ? 'KILLER' : '난이도 ' + p.lv) + '</span>' : '') + (G && p.un ? '<span class="ptag u">' + p.un + '</span>' : '');
  var hst = (p.hist && p.hist !== '-') ? '<span class="hstc" title="이 문제를 푼 기록 (날짜별 ○ 맞음 · X 틀림 · T 고쳐서 맞힘)">기록 ' + String(p.hist).replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</span>' : '';
  var fb = fbOf(uid);
  var h = '<div class="ph2"><i class="no"></i>' + tg + rt + hst + hcTag + '<span class="srcl ed"></span></div><div class="q ed"></div>';
  if (chs.length) {
   var L = 0, fg = false; chs.forEach(function (c) { L = Math.max(L, plen(c)); if (/<img/.test(c)) fg = true; });
   var cols = e.cc || (fg ? 3 : L <= 7 ? 5 : L <= 14 ? 3 : L <= 30 ? 2 : 1);       // 보기가 그림(그래프 개형)이면 3칸 · e.cc = [보기 배열]로 직접 고른 칸 수
   h += '<div class="ui colrow"><span class="colTag" title="누를 때마다 보기를 한 줄에 5칸 → 3칸 → 2칸 → 1칸 → 자동 으로 바꿔요">보기 배열: ' + (e.cc ? '한 줄 ' + e.cc + '칸' : '자동') + ' ▾</span></div>';
   h += '<div class="ch c' + cols + (fg ? ' cf' : '') + (e.cc ? ' cfix' : '') + '">' + chs.map(function (c, i) { return '<span><b title="고치기를 켠 상태에서 Shift+번호 = 이 보기 상자를 가로로 한 줄 가득 늘리기(다시 누르면 되돌아와요)">' + CIRC[i] + '</b><span class="cv ed"></span></span>'; }).join('') + '</div>';
  } else if (!t) h += '<div class="ans">답 <u></u></div>';
  h += whyHtml(fb) + '<div class="sol"><span>다시 풀기</span><div class="ui rz" title="끌어서 풀이 칸 크기 조절 · 두 번 누르면 자동 크기"></div></div>' + tfbHtml(fb) + TOOLS_P;
  el.innerHTML = h;
  qa(el, '.fbt').forEach(function (d) { if (fb[d.dataset.f]) d.innerText = fb[d.dataset.f]; });
  var q = el.querySelector('.q'); q.innerHTML = e.stem != null ? e.stem : p.st; prepare(q);
  qa(el, '.ch .cv').forEach(function (cv, i) { cv.innerHTML = chs[i]; prepare(cv); });
  (e.cw || []).forEach(function (i) { var c = qa(el, '.ch>span')[i]; if (c) c.classList.add('wide'); });           /* 가로로 늘린 보기 상자 */
  el.querySelector('.srcl').textContent = e.src != null ? e.src : p.src;
  return el;
 }
 function mkTheory(b) {
  var el;
  if (b.kind === 'pg') { el = document.createElement('div'); el.className = b.cls; el.innerHTML = S.th[b.id] != null ? S.th[b.id] : b.html; }
  else { el = document.createElement('div'); el.className = 'blk tblk ' + b.kind; el.innerHTML = (S.th[b.id] != null ? S.th[b.id] : b.html) + (b.kind === 'card' || b.kind === 'ex' ? TOOLS_T : ''); }
  el.dataset.id = b.id; prepare(el);
  return el;
 }
 function needAll() {
  S.tb.forEach(function (u) { if (item(u) && !EL[u]) EL[u] = mkProblem(u); });
  S.mk.forEach(function (g) { g.uids.forEach(function (u) { if (item(u) && !EL[u]) EL[u] = mkProblem(u); }); });
  TH.forEach(function (b) { if (!TEL[b.id]) TEL[b.id] = mkTheory(b); });
 }
 function harvest() {
  Object.keys(EL).forEach(function (u) {
   var el = EL[u]; if (!el._d) return;
   var o = { stem: ser(el.querySelector('.q')), src: el.querySelector('.srcl').textContent.trim() };
   var cv = qa(el, '.ch .cv'); if (cv.length) o.ch = cv.map(ser);
   var cw = []; qa(el, '.ch>span').forEach(function (c, i) { if (c.classList.contains('wide')) cw.push(i); }); if (cw.length) o.cw = cw;
   if (S.ed[u] && S.ed[u].sh) o.sh = S.ed[u].sh;
   if (S.ed[u] && S.ed[u].cc) o.cc = S.ed[u].cc;
   S.ed[u] = o; el._d = 0;
  });
  Object.keys(TEL).forEach(function (id) { var el = TEL[id]; if (!el._d) return; S.th[id] = ser(el); el._d = 0; });
 }

 /* ───────── 쪽 나누기 ───────── */
 function over(c) { return c.scrollHeight > c.clientHeight + 1; }
 function pageShell(sec, ncol, kind) {
  var pg = document.createElement('div'); pg.className = 'pg ' + (ncol === 1 ? 'one' : '') + ' ' + kind + 'p';
  var cs = ''; for (var i = 0; i < ncol; i++) cs += '<div class="col"></div>';
  pg.innerHTML = '<div class="pgh"><b>MATHY YURI</b><span>' + esc(sec) + '</span></div><div class="cols">' + cs + '</div><div class="pgf"><em>Wrong-answer note</em><span class="pn"></span><em>' + esc(window.NOTE_NAME || '') + '</em></div>';
  return pg;
 }
 function section(sec, ncol, kind, per) { closeSection(); cur = { sec: sec, ncol: ncol, kind: kind, per: per || 0, pg: null, ci: 0, cnt: 0 }; }
 function newPg() { cur.pg = pageShell(cur.sec, cur.ncol, cur.kind); cur.ci = 0; cur.cnt = 0; st.appendChild(cur.pg); pages.push(cur.pg); }
 function col() { return cur.pg.querySelectorAll('.col')[cur.ci]; }
 function memoFill(c) {
  if (!c || c.querySelector('.memo')) return; var last = c.lastElementChild; var top = last ? last.offsetTop + last.offsetHeight : 0;
  var free = c.clientHeight - top - 36;
  if (free >= 120) { var m = document.createElement('div'); m.className = 'memo fixed'; m.style.height = free + 'px'; m.innerHTML = '<span>MEMO</span>'; c.appendChild(m); }
 }
 function fillCol(c) {
  var pbs = qa(c, '.pb').filter(function (p) { return !p.querySelector('.sol').dataset.fixed; }); if (!pbs.length) return;
  var last = c.lastElementChild, free = c.clientHeight - (last.offsetTop + last.offsetHeight) - 14;
  if (free <= 6) return;
  var add = free / pbs.length, cap = 900;
  pbs.forEach(function (p) { var s = p.querySelector('.sol'); s.style.height = Math.min(s.offsetHeight + add, cap) + 'px'; });
 }
 function endCol() { if (!cur || !cur.pg) return; var c = col(); if (cur.kind === 'one') memoFill(c); else fillCol(c); }
 function nextCol() { endCol(); cur.ci++; cur.cnt = 0; if (cur.ci >= cur.ncol) newPg(); }
 function put(el, np) {
  if (!cur.pg) newPg();
  if (np && cur.per && cur.cnt >= cur.per) nextCol();
  var c = col(); c.appendChild(el); wrapFix(el);
  if (over(c) && c.children.length > 1) { c.removeChild(el); nextCol(); col().appendChild(el); }
  cur.cnt += np;
 }
 function padRight() {                                  /* 지금 쪽의 오른쪽 칸을 MEMO 칸으로 채우고 새 쪽 왼쪽부터 시작 */
  if (cur.ci === 0 && cur.cnt >= 1) nextCol();
  var c = col(); if (c && !c.children.length) { var m = document.createElement('div'); m.className = 'memo fixed'; m.style.height = (c.clientHeight - 4) + 'px'; m.innerHTML = '<span>MEMO</span>'; c.appendChild(m); }
  nextCol();
 }
 function breakCol() { if (cur.pg && cur.cnt > 0) nextCol(); }
 function closeSection() {
  if (!cur || !cur.pg) { cur = null; return; }
  endCol();
  if (cur.ncol === 2 && cur.ci === 0) { var c2 = cur.pg.querySelectorAll('.col')[1]; if (c2 && !c2.children.length) { var m = document.createElement('div'); m.className = 'memo fixed'; m.style.height = (c2.clientHeight - 4) + 'px'; m.innerHTML = '<span>MEMO</span>'; c2.appendChild(m); } }
  cur = null;
 }
 function baseSol(el) {
  var s = el.querySelector('.sol'); if (!s) return; var sh = (S.ed[el.dataset.uid] || {}).sh;
  if (sh) { s.style.height = sh + 'px'; s.dataset.fixed = '1'; } else { s.style.height = (el.classList.contains('tb') ? 22 : el.classList.contains('es') ? 52 : 18) + 'mm'; delete s.dataset.fixed; }
 }
 function resetPb(el) { baseSol(el); }
 function blk(html) { var d = document.createElement('div'); d.className = 'blk'; d.innerHTML = html; return d; }

 async function decodeAll() {
  var all = [];
  Object.keys(EL).forEach(function (u) { qa(EL[u], 'img').forEach(function (i) { all.push(i); }); });
  Object.keys(TEL).forEach(function (u) { qa(TEL[u], 'img').forEach(function (i) { all.push(i); }); });
  await Promise.all(all.map(function (i) { return i.decode ? i.decode().catch(function () { }) : Promise.resolve(); }));
 }

 async function layout() {
  if (busy) return; busy = true; var refit = false;
  try {
   harvest(); deselect();
   needAll(); await decodeAll();
   var sy = window.scrollY;
   document.documentElement.style.setProperty('--s', '1');
   st.innerHTML = ''; pages = []; cur = null;
   var nT = S.tb.filter(item).length, nM = 0;
   S.mk.forEach(function (g) { nM += g.uids.filter(item).length; });
   qa(document, '.n-tb').forEach(function (e) { e.textContent = nT; }); qa(document, '.n-mk').forEach(function (e) { e.textContent = nM; });
   function fullPg(id) { var e = TEL[id]; if (!e) return; st.appendChild(e); pages.push(e); }
   ['cover'].concat(TH.filter(function (b) { return /^sum[0-9]*$/.test(b.id); }).map(function (b) { return b.id; }), ['stat'], TH.filter(function (b) { return b.id === 'gstat'; }).map(function (b) { return b.id; })).forEach(fullPg);
   [1, 2, 3].forEach(function (pn) {
    fullPg('gj-p' + pn);
    var bl = TH.filter(function (b) { return b.part === pn && S.thDel.indexOf(b.id) < 0; });
    section('이론 · PART 0' + pn + ' · ' + PN[pn], 1, 'one');
    bl.filter(function (b) { return b.kind === 'head' || b.kind === 'card'; }).forEach(function (b) { put(TEL[b.id], 0); });
    closeSection();
    section('예제 · PART 0' + pn + ' · ' + PN[pn], 1, 'one');
    bl.filter(function (b) { return b.kind === 'exhd' || b.kind === 'ex'; }).forEach(function (b) { put(TEL[b.id], 0); });
    closeSection();
   });
   if (S.tb.filter(item).length) { fullPg('gj-tb'); section('교과서편', 2, 'tb', 2); put(TEL['tb-intro'], 0); }
   S.tb.forEach(function (u, i) { if (!item(u)) return; var el = EL[u]; el.querySelector('.no').textContent = i + 1; resetPb(el); put(el, 1); });
   closeSection();
   fullPg('gj-mk');
   section('오답', 2, 'mk', 1);
   if (TEL['mk-intro']) put(TEL['mk-intro'], 0);
   var j = 0, lastSub = null, subs = [], subCnt = {}, jmap = {};
   S.mk.forEach(function (g) { subCnt[g.sub] = (subCnt[g.sub] || 0) + g.uids.filter(item).length; });
   S.mk.forEach(function (g, gi) {
    var us = g.uids.filter(item); if (!us.length) return;
    if (cur.cnt > 0 && g.sub !== lastSub) breakCol();
    var w = document.createElement('div'); w.className = 'blk';
    if (g.sub !== lastSub) {
     if (subs.indexOf(g.sub) < 0) subs.push(g.sub);
     w.innerHTML += '<div class="subhd"><span>' + 'ABCDEF'[subs.indexOf(g.sub)] + '</span><b>' + esc(g.sub) + '</b><em>' + subCnt[g.sub] + '문항</em></div>'; lastSub = g.sub;
    }
    var gh = document.createElement('div'); gh.className = 'gh'; gh.dataset.gid = g.id;
    gh.innerHTML = '<i>' + ('0' + (gi + 1)).slice(-2) + '</i><b class="ed gt"></b><em>' + us.length + '문항</em><span class="ui tools"><button data-a="gup">↑</button><button data-a="gdn">↓</button><button data-a="gadd">문제 추가</button><button data-a="gdel" class="red">유형 지우기</button></span>';
    gh.querySelector('.gt').textContent = g.title; w.appendChild(gh);
    us.forEach(function (u, k) {
     var el = EL[u]; j++; el.querySelector('.no').textContent = j; resetPb(el);
     jmap[u] = j;
     if (k === 0) { w.appendChild(el); put(w, 1); } else put(el, 1);
    });
   });
   closeSection();
   qa(document, '.sumTbl tbody tr[data-u]').forEach(function (tr) {      /* 오답현황 순번 = 실제 문제 번호 (문제를 지우거나 옮겨도 항상 일치) */
    var n = jmap[tr.dataset.u]; if (n) { tr.cells[0].textContent = n; tr.style.display = ''; } else tr.style.display = 'none';
   });
   qa(document, '.ckc[data-u]').forEach(function (c) {      /* 표지 첨삭 체크표 번호도 실제 문제 번호와 일치 (문제를 지우면 그 칸은 숨김) */
    var n = jmap[c.dataset.u]; if (n) { c.querySelector('.ckn').textContent = n; c.style.display = ''; } else c.style.display = 'none';
   });
   ckTally();
   while ((pages.length + 1) % 4 !== 0) {
    var m = document.createElement('div'); m.className = 'pg mempg';
    m.innerHTML = '<div class="pgh"><b>MATHY YURI</b><span>MEMO</span></div><div class="cols" style="grid-template-columns:1fr"><div class="col" style="gap:0"></div></div><div class="pgf"><em>Wrong-answer note</em><span class="pn"></span><em>' + esc(window.NOTE_NAME || '') + '</em></div>';
    var c = m.querySelector('.col'); for (var k = 0; k < 24; k++) { var d = document.createElement('div'); d.className = 'ml'; c.appendChild(d); }
    pages.push(m); st.appendChild(m);
   }
   fullPg('back');
   if (window.NOTE_QA) {                                   /* 빠른 정답 (이 학생 노트에 들어간 문제만) */
    section('빠른 정답 · ' + (window.NOTE_NAME || '') + ' ' + (window.NOTE_ROUND || '') + '회차 오답노트', 1, 'sol', 0);
    var qn = 0;
    var ansHtml = function (a) {                           /* 정답 칸: 서버 정답이 수식 조각(<span class="eq">)이면 그대로, 아니면 글자로 */
     a = cleanCh(normAns(a)).replace(/<br\s*\/?>/gi, ' ');
     if (/<span class="eq">/.test(a)) a = a.replace(/<(?!\/?span\b)[^>]*>/g, ''); else if (/\\\(/.test(a)) a = String(a).split(/(\\\(.*?\\\))/).map(function (x, i) { return i % 2 ? '<span class="eq">' + esc(x) + '</span>' : esc(x); }).join(''); else a = esc(a);   /* 글 사이에 \( \) 수식이 여러 개 섞인 정답은 수식마다 따로 */
     return a.replace(/\\?bold\s*(?:\{([^{}]*)\})?/g, function (m, b) { return b == null ? ' ' : b; });
    };
    S.mk.forEach(function (g) {
     var us = g.uids.filter(item); if (!us.length) return;
     var q = document.createElement('div'); q.className = 'blk qablk';
     var h = '<div class="qa-gt"><b>' + esc(g.title) + '</b><em>' + us.length + '문항</em></div><div class="qa-grid">', rows = '';
     us.forEach(function (u) {
      qn++; var p = item(u), c = chsOf(u), has = p.an != null && String(p.an).replace(/\s/g, '') !== '' && !isRefAn(p.an);
      if (has) {
       var a = (c.length && /^[1-5]$/.test(String(p.an))) ? CIRC[+p.an - 1] : p.an;
       var hid = c.length && /^[1-5]$/.test(String(p.an)) && c[+p.an - 1] != null && String(c[+p.an - 1]).replace(/<[^>]*>|\s/g, '') !== '';
       if (hid) a = CIRC[+p.an - 1] + ' ' + String(c[+p.an - 1]);        /* 객관식은 항상 번호 옆에 그 보기의 내용도 같이(보기를 가린 문제도 채점할 수 있게) */
       var ah = ansHtml(a);
       var apl = ah.replace(/<[^>]+>/g, '').replace(/\\[a-zA-Z]+/g, 'x').replace(/[{}\\()\s]/g, '').length;
       if (apl > 6) rows += '<div class="qa-row"><i>' + qn + '</i><span class="qs">' + esc(srcOf(u).replace(/^.*? — /, '').replace(/\s*\(\d+번 틀림[^)]*\)\s*$/, '')) + '</span><span class="qv ss tb2">' + ah + '</span></div>';   /* 긴 정답(정의역·치역 등)은 작은 칸에 안 들어가니 줄로 */
       else h += '<div class="qa-cell"><i>' + qn + '</i><b' + (apl > 2 ? ' class="sm"' : '') + '>' + ah + '</b></div>';
      } else {                                           /* 교과서 문제처럼 정답이 풀이 안에 있는 것: 풀이의 첫 줄만 */
       var t = solOf(p.so);
       rows += '<div class="qa-row"><i>' + qn + '</i><span class="qs">' + esc(srcOf(u).replace(/^.*? — /, '').replace(/\s*\(\d+번 틀림[^)]*\)\s*$/, '')) + '</span><span class="qv ss tb2">' + t + '</span></div>';
      }
     });
     q.innerHTML = h + '</div>' + (rows ? '<div class="qa-rows">' + rows + '</div>' : ''); prepare(q); put(q, 0);
    });
    closeSection();
   }
   if (window.NOTE_SOL) {                                  /* 상세 해설 */
    section('상세 해설 · ' + (window.NOTE_NAME || '') + ' ' + (window.NOTE_ROUND || '') + '회차 오답노트', 2, 'sol', 0);
    var jj = 0;
    S.mk.forEach(function (g) {
     g.uids.filter(item).forEach(function (u) {
      var p = item(u); jj++;
      var cc = chsOf(u), hasAn = p.an != null && String(p.an).replace(/\s/g, '') !== '', an = (cc.length && /^[1-5]$/.test(String(p.an))) ? CIRC[+p.an - 1] : (p.an || '');
      var b = document.createElement('div'); b.className = 'blk solblk';
      b.innerHTML = '<div class="sh2"><i>' + jj + '</i><span>' + esc(srcOf(u)) + '</span></div>' + (hasAn ? '<div class="sa">정답 <b class="sansv"></b></div>' : '') + '<div class="ss tb2">' + (p.so || '<p class="sm">해설이 없어요</p>') + '</div>';
      if (hasAn) b.querySelector('.sansv').textContent = String(an);
      prepare(b); put(b, 0);
     });
    });
    closeSection();
   }
   pages.forEach(function (p) { qa(p, '.col').forEach(function (c) { var g = 0; while (over(c) && g++ < 60) { var ss = qa(c, '.sol').filter(function (s) { return s.offsetHeight > 60 && !s.dataset.fixed; }); if (!ss.length) break; ss.forEach(function (s) { s.style.height = (s.offsetHeight - 4) + 'px'; }); } }); });
   pages.forEach(function (p, i) { var n = p.querySelector('.pn'); if (n) n.textContent = (i + 1) + ' / ' + pages.length; });
   $('info').textContent = '총 ' + pages.length + '쪽 (A4) · 오답 ' + (nM + nT) + '문항';
   refit = fitChoices();                                   /* 확대 비율이 1일 때 재야 정확해요 */
   setEditable(EDIT); scale(); window.scrollTo(0, sy);
  } finally { busy = false; }
  if (refit) layout();
 }
 /* 보기 칸 수 맞추기: 한 줄에 안 들어가 줄바꿈되는 보기가 있으면 칸을 줄여요 (5칸→3칸→2칸→1칸). 바뀌면 쪽 나누기를 한 번 더 해요 */
 function fitChoices() {
  var changed = false, nxt = { 5: 3, 3: 2, 2: 1 };
  qa(document, '.pb .ch').forEach(function (c) {
   if (c.classList.contains('cf') || c.classList.contains('cfix')) return;
   var m = c.className.match(/\bc([1235])\b/); if (!m) return;
   var n = +m[1], cvs = qa(c, '.cv'); if (!cvs.length || !c.offsetWidth) return;
   var nat = cvs.map(function (v) {                         /* 줄바꿈 없이 쓰면 필요한 가로 길이 */
    var t = v.cloneNode(true); t.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;display:inline-block;width:auto;flex:none'; v.parentNode.appendChild(t);
    var w = t.getBoundingClientRect().width; v.parentNode.removeChild(t); return w;
   });
   var lab = c.querySelector('b').getBoundingClientRect().width + 6, gp = parseFloat(getComputedStyle(c).columnGap) || 0;
   function wraps() { var cell = (c.clientWidth - gp * (n - 1)) / n - lab; return nat.some(function (w, i) { if (cvs[i].parentNode.classList.contains('wide')) return false; return w > cell + 1; }); }
   while (n > 1 && wraps()) { n = nxt[n]; c.className = c.className.replace(/\bc[1235]\b/, 'c' + n); changed = true; }
  });
  return changed;
 }
 function scale() { var w = Math.min(window.innerWidth - 16, 794); document.documentElement.style.setProperty('--s', Math.min(1, w / 794)); }
 window.addEventListener('resize', scale);
 /* ───────── 표지 첨삭 체크표: 칸을 누르면 ○ → ✕ → △ → 빈칸 (선생님이 번호별로 체크, 합계는 자동) ───────── */
 function ckTally() {
  var c = { o: 0, x: 0, t: 0, n: 0 };
  qa(document, '.ckc').forEach(function (e) { if (e.style.display === 'none') return; c.n++; var m = e.querySelector('.ckm'), d = m && m.dataset.m; if (d === 'o') c.o++; else if (d === 'x') c.x++; else if (d === 't') c.t++; });
  qa(document, '.ckTally').forEach(function (t) { t.innerHTML = '<span>○ 맞힘 <b>' + c.o + '</b></span><span>✕ 틀림 <b>' + c.x + '</b></span><span>△ 고침 <b>' + c.t + '</b></span><span>체크 전 <b>' + (c.n - c.o - c.x - c.t) + '</b> / 전체 <b>' + c.n + '</b></span>'; });
 }
 document.addEventListener('click', function (e) {
  var cell = e.target.closest && e.target.closest('.ckc'); if (!cell || cell.closest('.cap')) return;
  var m = cell.querySelector('.ckm'), seq = ['', '○', '✕', '△'], key = ['', 'o', 'x', 't'], i = (seq.indexOf(m.textContent.trim()) + 1) % 4;
  m.textContent = seq[i]; m.dataset.m = key[i]; ckTally(); markDirty(m);
 });
 var relayT = null;
 function relayLater() { clearTimeout(relayT); relayT = setTimeout(function () { layout(); }, 350); }
 function overflowAny() { return pages.some(function (p) { return qa(p, '.col').some(over); }); }

 function setEditable(on) {
  EDIT = on; document.body.classList.toggle('view', !on);
  $('bEdit').textContent = on ? '고치기 켬' : '고치기 끔'; $('bEdit').classList.toggle('on', on);
  qa(st, '.ed').forEach(function (e) { e.setAttribute('contenteditable', on ? 'true' : 'false'); });
  qa(st, '.es>.lb,.exm .et,.gh .gt i').forEach(function (e) { e.setAttribute('contenteditable', 'false'); });
  qa(st, '.eq').forEach(function (e) { e.setAttribute('contenteditable', 'false'); });
 }

 /* ───────── 구조 바꾸기 (빼기·추가·옮기기) ───────── */
 function findPlace(uid) {
  var i = S.tb.indexOf(uid); if (i >= 0) return { t: 'tb', i: i };
  for (var g = 0; g < S.mk.length; g++) { var k = S.mk[g].uids.indexOf(uid); if (k >= 0) return { t: 'mk', g: g, i: k }; }
  return null;
 }
 function movePb(uid, dir) {
  var pl = findPlace(uid); if (!pl) return;
  if (pl.t === 'tb') { var j = pl.i + dir; if (j < 0 || j >= S.tb.length) return; var x = S.tb[pl.i]; S.tb[pl.i] = S.tb[j]; S.tb[j] = x; return; }
  var g = S.mk[pl.g], j2 = pl.i + dir;
  if (j2 >= 0 && j2 < g.uids.length) { var y = g.uids[pl.i]; g.uids[pl.i] = g.uids[j2]; g.uids[j2] = y; return; }
  var ng = pl.g + dir; while (ng >= 0 && ng < S.mk.length && false) ng += dir;
  if (ng < 0 || ng >= S.mk.length) return;
  g.uids.splice(pl.i, 1);
  if (dir < 0) S.mk[ng].uids.push(uid); else S.mk[ng].uids.unshift(uid);
 }
 function removePb(uid) {
  var pl = findPlace(uid); if (!pl) return;
  if (pl.t === 'tb') S.tb.splice(pl.i, 1); else S.mk[pl.g].uids.splice(pl.i, 1);
 }
 function insertPb(uid, target, afterUid) {
  if (target === 'tb') {
   var i = afterUid ? S.tb.indexOf(afterUid) : -1; if (i >= 0) S.tb.splice(i + 1, 0, uid); else S.tb.push(uid);
  } else {
   var g = S.mk.filter(function (x) { return x.id === target; })[0]; if (!g) return;
   var k = afterUid ? g.uids.indexOf(afterUid) : -1; if (k >= 0) g.uids.splice(k + 1, 0, uid); else g.uids.push(uid);
  }
 }
 function usedSet() { var o = {}; S.tb.forEach(function (u) { o[u] = 1; }); S.mk.forEach(function (g) { g.uids.forEach(function (u) { o[u] = 1; }); }); return o; }

 /* ───────── 그림 편집 ───────── */
 var selImg = null, dragSt = null;
 function sc() { return parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--s')) || 1; }
 function selectImg(im) {
  if (selImg && selImg !== im) selImg.classList.remove('sel');
  selImg = im; im.classList.add('sel'); placeImgTools();
 }
 function deselect() { if (selImg) selImg.classList.remove('sel'); selImg = null; $('it').hidden = true; $('ih').hidden = true; }
 function placeImgTools() {
  if (!selImg || !selImg.isConnected) { deselect(); return; }
  var r = selImg.getBoundingClientRect(), it = $('it'), ih = $('ih');
  it.hidden = false; ih.hidden = false;
  var q = selImg.closest('.q'); var qw = q ? q.getBoundingClientRect().width : 1;
  $('itPct').textContent = Math.round(r.width / qw * 100) + '%';
  var top = r.top - it.offsetHeight - 8; if (top < 56) top = Math.min(window.innerHeight - it.offsetHeight - 8, r.bottom + 8);
  it.style.top = top + 'px'; it.style.left = Math.max(6, Math.min(window.innerWidth - it.offsetWidth - 6, r.left + r.width / 2 - it.offsetWidth / 2)) + 'px';
  ih.style.left = (r.right - 7) + 'px'; ih.style.top = (r.bottom - 7) + 'px';
 }
 function markDirty(el) { var h = el.closest('.pb,.tblk,.pg.full'); if (h) { h._d = 1; save(); } }
 function setPct(im, pct) {
  pct = Math.max(8, Math.min(100, pct)); im.style.width = pct.toFixed(1) + '%'; im.style.maxWidth = 'none'; im.style.maxHeight = 'none'; im.style.height = 'auto';
 }
 function curPct(im) { var q = im.closest('.q'); return im.getBoundingClientRect().width / q.getBoundingClientRect().width * 100; }
 function setOff(im, dx, dy) { im.dataset.dx = Math.round(dx); im.dataset.dy = Math.round(dy); im.style.transform = (dx || dy) ? 'translate(' + Math.round(dx) + 'px,' + Math.round(dy) + 'px)' : ''; }
 function imgAction(a) {
  var im = selImg; if (!im) return; snap();
  var dx = +im.dataset.dx || 0, dy = +im.dataset.dy || 0, p = im.parentNode;
  if (a === 'sm') setPct(im, curPct(im) * 0.9);
  else if (a === 'lg') setPct(im, curPct(im) * 1.1);
  else if (a === 'l') setOff(im, dx - 6, dy); else if (a === 'r') setOff(im, dx + 6, dy);
  else if (a === 'u') setOff(im, dx, dy - 6); else if (a === 'd') setOff(im, dx, dy + 6);
  else if (a === 'ctr') { setOff(im, 0, 0); if (p && p.classList.contains('figp')) p.style.textAlign = ''; }
  else if (a === 'al' && p) p.style.textAlign = 'left'; else if (a === 'ar' && p) p.style.textAlign = 'right';
  else if (a === 'del') { var pp = im.parentNode; var host = im; markDirty(im); deselect(); rm(im); if (pp && pp.classList.contains('figp') && !pp.querySelector('img') && !pp.textContent.trim()) rm(pp); relayLater(); return; }
  markDirty(im); placeImgTools();
 }
 $('it').addEventListener('mousedown', function (e) { e.preventDefault(); });
 $('it').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) imgAction(b.dataset.i); });
 st.addEventListener('pointerdown', function (e) {
  var im = e.target.closest && e.target.closest('img.fig');
  if (!im || !EDIT || !im.closest('.q')) return;
  e.preventDefault(); snap(); selectImg(im);
  dragSt = { x: e.clientX, y: e.clientY, dx: +im.dataset.dx || 0, dy: +im.dataset.dy || 0, im: im, mode: 'move' };
  im.setPointerCapture && im.setPointerCapture(e.pointerId);
 });
 $('ih').addEventListener('pointerdown', function (e) {
  if (!selImg) return; e.preventDefault(); snap();
  var q = selImg.closest('.q');
  dragSt = { x: e.clientX, w: selImg.getBoundingClientRect().width, qw: q.getBoundingClientRect().width, im: selImg, mode: 'size' };
  $('ih').setPointerCapture(e.pointerId);
 });
 window.addEventListener('pointermove', function (e) {
  if (rzSt) { var hh = Math.max(30, Math.min(1200, rzSt.h + (e.clientY - rzSt.y) / sc())); rzSt.sol.style.height = hh + 'px'; rzSt.sol.dataset.fixed = '1'; rzSt.now = hh; return; }
  if (!dragSt) return; var im = dragSt.im;
  if (dragSt.mode === 'move') setOff(im, dragSt.dx + (e.clientX - dragSt.x) / sc(), dragSt.dy + (e.clientY - dragSt.y) / sc());
  else setPct(im, (dragSt.w + (e.clientX - dragSt.x)) / dragSt.qw * 100);
  placeImgTools();
 });
 window.addEventListener('pointerup', function () {
  if (rzSt) { var u = rzSt.pb.dataset.uid; S.ed[u] = S.ed[u] || {}; S.ed[u].sh = Math.round(rzSt.now); rzSt.rz.classList.remove('on'); rzSt = null; save(); relayLater(); return; }
  if (dragSt) { markDirty(dragSt.im); dragSt = null; } });
 document.addEventListener('pointerdown', function (e) {
  if (!selImg) return;
  if (e.target.closest('#it,#ih') || (e.target.closest && e.target.closest('img.fig') === selImg)) return;
  deselect();
 }, true);
 window.addEventListener('scroll', function () { if (selImg) placeImgTools(); }, true);

 /* ───────── 수식 편집 ───────── */
 var feEq = null, feNew = false, lastRange = null;
 var SYM = [['분수', BS + 'dfrac{}{}'], ['제곱', '^{2}'], ['위첨자', '^{}'], ['아래첨자', '_{}'], ['루트', BS + 'sqrt{}'], ['합성 ∘', BS + 'circ '], ['역함수 ⁻¹', '^{-1}'], ['≤', BS + 'leq '], ['≥', BS + 'geq '], ['≠', BS + 'neq '], ['×', BS + 'times '], ['±', BS + 'pm '], ['→', BS + 'rightarrow '], ['∈', BS + 'in '], ['∪', BS + 'cup '], ['∩', BS + 'cap '], ['⊂', BS + 'subset '], ['{ }', BS + '{ ' + BS + '}'], ['절댓값', BS + 'left| ' + BS + 'right|'], ['괄호', BS + 'left( ' + BS + 'right)'], ['경우 나눔', BS + 'begin{cases} & (x<0) ' + BS + BS + ' & (x' + BS + 'geq 0) ' + BS + 'end{cases}'], ['세로선', BS + 'mid ']];
 $('feSym').innerHTML = SYM.map(function (s, i) { return '<button data-s="' + i + '">' + esc(s[0]) + '</button>'; }).join('');
 function fePrev() { var p = $('fePrev'); p.textContent = ''; try { katex.render($('feTex').value || BS + 'ldots', p, { throwOnError: false }); } catch (e) { p.textContent = $('feTex').value; } }
 function openFormula(eq, isNew) {
  feEq = eq; feNew = !!isNew; $('feTex').value = eq.dataset.tex || ''; $('fe').hidden = false; fePrev(); setTimeout(function () { $('feTex').focus(); }, 30);
 }
 function closeFormula() { $('fe').hidden = true; if (feNew && feEq && !feEq.dataset.tex) rm(feEq); feEq = null; feNew = false; }
 $('feTex').addEventListener('input', fePrev);
 $('feTex').addEventListener('keydown', function (e) { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); $('feOk').click(); } });
 $('feSym').addEventListener('click', function (e) {
  var b = e.target.closest('button'); if (!b) return; var s = SYM[+b.dataset.s][1], t = $('feTex'), a = t.selectionStart, z = t.selectionEnd;
  t.value = t.value.slice(0, a) + s + t.value.slice(z); var k = s.indexOf('{}'); var pos = k >= 0 ? a + k + 1 : a + s.length; t.focus(); t.setSelectionRange(pos, pos); fePrev();
 });
 $('feOk').addEventListener('click', function () {
  if (!feEq) return; snap(); var v = $('feTex').value.trim();
  if (!v) { if (feNew) rm(feEq); else rm(feEq); } else { feEq.dataset.tex = v; renderEq(feEq); wrapFix(feEq.closest('.pb,.tblk') || document); }
  var host = feEq; $('fe').hidden = true; feNew = false; markDirty(host); feEq = null; if (overflowAny()) relayLater();
 });
 $('feDel').addEventListener('click', function () { if (!feEq) return; snap(); var h = feEq; rm(feEq); markDirty(h); feEq = null; feNew = false; $('fe').hidden = true; });
 st.addEventListener('dblclick', function (e) { var q = e.target.closest && e.target.closest('.eq'); if (q && EDIT && !q.closest('.cap')) { e.preventDefault(); openFormula(q, false); } });
 document.addEventListener('selectionchange', function () {
  var s = window.getSelection(); if (!s.rangeCount) return; var r = s.getRangeAt(0), n = r.startContainer; var el = n.nodeType === 1 ? n : n.parentNode;
  if (el && el.closest && el.closest('.ed') && el.closest('.stage')) lastRange = r.cloneRange();
 });
 $('bFormula').addEventListener('mousedown', function (e) { e.preventDefault(); });
 $('bFormula').addEventListener('click', function () {
  if (!lastRange || !EDIT) { stat('먼저 글 안에서 수식을 넣을 자리를 한 번 클릭해 주세요'); return; }
  var s = document.createElement('span'); s.className = 'eq'; s.dataset.tex = ''; s.setAttribute('contenteditable', 'false');
  lastRange.collapse(false); lastRange.insertNode(s); openFormula(s, true);
 });
 /* 보기 숨기기: 객관식 보기를 잠깐 가려요 (자리는 그대로, 저장되지 않는 일시 기능 — 이 상태로 PDF·PNG 를 만들면 보기가 빠진 채로 나와요) */
 document.addEventListener('click', function (e) {                /* 문제마다 '보기 숨김' 표시: 누르면 그 문제 보기만 보였다 가렸다 */
  var t = e.target; if (!t.classList || !t.classList.contains('hchTag')) return;
  var pb = t.closest('.pb'); if (!pb) return; var on = pb.classList.toggle('hch'); t.textContent = on ? '보기 숨김' : '보기 보임';
  t.classList.toggle('off', !on);
  relayLater();                                           /* 빠른 정답 쪽의 보기 내용 표시를 갱신 */
 });
 document.addEventListener('click', function (e) {                /* 보기 번호(①②…)를 Shift+클릭 = 그 보기 상자를 가로로 한 줄 가득 늘리기 / 되돌리기 (고치기를 켠 상태) */
  if (!(e.shiftKey || e.ctrlKey || e.altKey)) return;
  var nb = e.target.closest && e.target.closest('.pb .ch>span>b'); if (!nb) return;
  var cell = nb.parentNode, cv = cell.querySelector('.cv'); if (!cv || cv.getAttribute('contenteditable') !== 'true') return;
  e.preventDefault(); cell.classList.toggle('wide'); markDirty(cv); relayLater();
 });
 document.addEventListener('click', function (e) {                /* [보기 배열] = 이 문제의 보기를 한 줄에 몇 칸씩 놓을지 */
  var t = e.target; if (!t.classList || !t.classList.contains('colTag')) return;
  var pb = t.closest('.pb'); if (!pb || busy) return; var u = pb.dataset.uid;
  snap(); var o = S.ed[u] || (S.ed[u] = {}); o.cc = { 0: 5, 5: 3, 3: 2, 2: 1, 1: 0 }[o.cc || 0]; if (!o.cc) delete o.cc;
  delete EL[u]; save(); layout();
 });
 document.addEventListener('keydown', function (e) {              /* 보기 칸에서 Enter 는 빈 줄을 만들지 않아요 (줄을 바꾸려면 Shift+Enter) */
  if (e.key !== 'Enter' || e.shiftKey || e.ctrlKey || e.metaKey) return;
  var t = e.target && e.target.nodeType === 1 ? e.target : null; if (t && t.closest('.pb .ch .cv')) e.preventDefault();
 }, true);
 $('bHideCh').addEventListener('click', function () {
  var on = document.body.classList.toggle('hideCh'); this.classList.toggle('on', on);
  this.textContent = on ? '보기 숨김 중 · 다시 보이기' : '보기 숨기기';
  relayLater();
  stat(on ? '객관식 보기를 가렸어요. 다시 누르면 보여요 (이 상태로 PDF·PNG 를 저장하면 보기가 빠져요)' : '객관식 보기를 다시 보여요');
 });
 /* 네모 넣기 · 상자 넣기 (교과서 전체 모음 교재 엔진에서 가져옴) */
 function bogiBoxHtml(lines) { return '<div class="cbox"><div class="cc tt">&lt;보기&gt;</div>' + lines.map(function (l) { return '<div class="cc">' + l + '</div>'; }).join('') + '</div>'; }
 /* ───────── 문제 쪼개기: 한 문제를 (1)(2)(3) 소문항 여러 개로 나누어 따로 문제로 만들고, 문제 DB 에 새 문제로 등록 ───────── */
 function splitStemHtml(html) {                       /* 문제 글: (1) (2) … 가 줄(문단)마다 시작하는 곳에서 나눈다 */
  var d = document.createElement('div'); d.innerHTML = html || '';
  var kids = Array.prototype.slice.call(d.children), head = [], subs = [], cur = null;
  kids.forEach(function (k) {
   var m = /^\s*\((\d+)\)/.exec(k.textContent || '');
   if (m) { cur = { label: '(' + m[1] + ')', html: [k.outerHTML] }; subs.push(cur); }
   else if (cur) cur.html.push(k.outerHTML); else head.push(k.outerHTML);
  });
  return { head: head.join(''), subs: subs };
 }
 function splitSolHtml(html, labels) {                /* 풀이: 한 문단 안에 (1) … (2) … 가 이어진 것도 나눈다 (수식 안의 (1) 은 건드리지 않음). 못 나누면 null */
  var keep = [], t = String(html || '').replace(/<span class="eq"[^>]*>[\s\S]*?<\/span>/g, function (m) { keep.push(m); return '\u0001' + (keep.length - 1) + '\u0002'; });
  var re = /\((\d+)\)/g, pos = [], m;
  while ((m = re.exec(t))) pos.push({ i: m.index, l: m[0] });
  var at = -1, idx = [];
  labels.forEach(function (lb) { for (var j = at + 1; j < pos.length; j++) if (pos[j].l === lb) { idx.push(pos[j].i); at = j; return; } });
  if (idx.length !== labels.length) return null;
  var out = {};
  labels.forEach(function (lb, n) {
   var piece = t.slice(idx[n], n + 1 < idx.length ? idx[n + 1] : t.length).replace(/\u0001(\d+)\u0002/g, function (x, k) { return keep[+k]; });
   var d = document.createElement('div'); d.innerHTML = piece;
   var h = d.innerHTML.trim(); if (!/^<(p|div|table)/i.test(h)) h = '<p>' + h + '</p>';
   out[lb] = h;
  });
  return out;
 }
 function splitProblem(u) {
  harvest(); var p = item(u), e = S.ed[u] || {}; if (!p) return;
  var st = e.stem != null ? e.stem : p.st, r = splitStemHtml(st);
  if (r.subs.length < 2) { alert('이 문제에는 (1) (2) … 처럼 줄이 나뉜 소문항이 2개 이상 보이지 않아요.\n문제 글을 (1) (2) 모양으로 줄을 나눈 뒤 다시 눌러 주세요.'); return; }
  var labels = r.subs.map(function (s) { return s.label; });
  if (!confirm((looksChoice(st) ? '※ 보기를 고르는 선택형 문제처럼 보여요. (1)(2)가 소문항이 아니라 보기라면 [취소]하고, 문제 위의 [보기 상자]로 ㄱ. ㄴ. ㄷ. 상자로 바꾸세요.\n\n' : '') + '이 문제를 소문항 ' + labels.length + '개로 쪼갤까요?  ' + labels.join(' ') + '\n· 앞의 공통 글(그림 포함)은 소문항마다 붙여요\n· 풀이는 (1)(2)…로 나눠 붙이고, 나눌 수 없으면 같은 풀이를 복사해요\n· 원래 문제는 교재에서 빠지고(서버의 원래 문제는 그대로), 쪼갠 문제는 \'직접 만든 문제\'로 들어가요\n· 서버 문제 DB에는 [서버 저장·불러오기]의 [쪼갠 문제 DB 등록]을 눌러야 올라가요')) return;
  snap(); splitOne(u); save(); layout();
 }
 function shortAns(so) {                              /* 풀이 조각이 짧은 값(숫자·집합·식·낱말)이면 그것을 정답으로. 문장 풀이면 빈 칸(빠른 정답에 풀이 첫 줄이 보임) */
  var t = String(so || '').replace(/<span class="eq"[^>]*>([\s\S]*?)<\/span>/g, '$1').replace(/<img[^>]*>/g, '').replace(/<[^>]+>/g, ' ')
   .replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  t = t.replace(/^\s*\(\d+\)\s*/, '').replace(/\s+/g, ' ').trim();
  var plain = t.replace(/\\\(|\\\)/g, '');
  if (!t || plain.length > 30 || /[가-힣]{6,}/.test(plain)) return '';
  return t;
 }
 function splitOne(u) {                               /* 확인 없이 한 문제를 쪼갠다 (처리했으면 true) */
  var p = item(u), e = S.ed[u] || {}; if (!p) return false;
  var st = e.stem != null ? e.stem : p.st, r = splitStemHtml(st);
  if (r.subs.length < 2) return false;
  var labels = r.subs.map(function (s) { return s.label; });
  var sols = splitSolHtml(p.so, labels), ids = [], base = e.src != null ? e.src : p.src;
  r.subs.forEach(function (s, i) {
   var c = 'C' + (S.seq++), so = sols ? sols[labels[i]] : (p.so || '');
   S.custom[c] = { u: c, k: p.k || 't', n: 0, src: base + ' ' + s.label, sub: p.sub, ty: p.ty, pt: 0, st: r.head + s.html.join(''), ch: [], an: sols ? shortAns(so) : '', so: so, h: '', parent: p.h || '', part: s.label };
   ids.push(c);
  });
  var pl = findPlace(u);
  if (pl && pl.t === 'mk') Array.prototype.splice.apply(S.mk[pl.g].uids, [pl.i, 1].concat(ids));
  else if (pl && pl.t === 'tb') Array.prototype.splice.apply(S.tb, [pl.i, 1].concat(ids));
  delete S.ed[u]; delete EL[u]; return true;
 }
 function looksChoice(html) {                         /* (1)(2)… 앞의 글이 '…고르시오 / …찾으시오 / …인 것은?' 이면 소문항이 아니라 보기를 고르는 선택형으로 본다 */
  var d = document.createElement('div'); d.innerHTML = html || ''; var head = '';
  for (var i = 0; i < d.children.length; i++) { var k = d.children[i]; if (/^\s*\(\d+\)/.test(k.textContent || '')) break; head += ' ' + k.textContent; }
  return /(고르시오|고르세요|찾으시오|찾고|찾아|것은\?|인 것|아닌 것|옳은 것|하나는\?)/.test(head.replace(/\s+/g, ' '));
 }
 /* ───────── 보기 상자: (1)(2)(3) 줄을 ㄱ. ㄴ. ㄷ. 상자로 바꾸거나, 빈 상자를 넣는다 ───────── */
 var KOR = ['ㄱ', 'ㄴ', 'ㄷ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅅ', 'ㅇ', 'ㅈ', 'ㅊ'];
 function bogiBoxHtml(lines) { return '<div class="cbox"><div class="cc tt">&lt;보기&gt;</div>' + lines.map(function (l) { return '<div class="cc">' + l + '</div>'; }).join('') + '</div>'; }
 function toBogiHtml(html) {
  var d = document.createElement('div'); d.innerHTML = html || '';
  var kids = Array.prototype.slice.call(d.children), head = [], groups = [], cur = null;
  kids.forEach(function (k) {
   var m = /^\s*\((\d+)\)\s*/.exec(k.textContent || '');
   if (m) { k.innerHTML = k.innerHTML.replace(/^\s*\(\d+\)\s*/, ''); cur = { first: k.innerHTML, rest: [] }; groups.push(cur); }
   else if (cur) { if ((k.textContent || '').replace(/\s/g, '') || k.querySelector('img,.eq')) cur.rest.push(k.outerHTML); }
   else head.push(k.outerHTML);
  });
  if (groups.length < 2) return html + bogiBoxHtml(['ㄱ. ', 'ㄴ. ', 'ㄷ. ']);       /* (1)(2) 줄이 없으면 빈 상자를 맨 끝에 */
  return head.join('') + bogiBoxHtml(groups.map(function (g, i) { return (KOR[i] || '·') + '. ' + g.first + g.rest.join(''); }));
 }
 function bogiProblem(u) {
  harvest(); var p = item(u), e = S.ed[u] || {}; if (!p) return;
  snap(); var st = e.stem != null ? e.stem : p.st, had = splitStemHtml(st).subs.length >= 2;
  S.ed[u] = { stem: toBogiHtml(st), src: e.src != null ? e.src : p.src }; if (e.ch) S.ed[u].ch = e.ch; if (e.sh) S.ed[u].sh = e.sh;
  delete EL[u]; save(); layout(); stat(had ? '(1)(2)… 줄을 ㄱ. ㄴ. ㄷ. 보기 상자로 바꿨어요' : '빈 보기 상자를 넣었어요 — 상자 안에 ㄱ. ㄴ. ㄷ. 내용을 적어 주세요');
 }
 function mergeSplit(u) {                              /* 쪼갠 문제를 원래 한 문제로 되돌린다 (아직 DB에 등록하지 않은 것만) */
  var c = S.custom[u]; if (!c || !c.part) { alert('쪼개기로 만든 소문항에서만 쓸 수 있어요.'); return; }
  var sibs = Object.keys(S.custom).filter(function (k) { return S.custom[k].part && S.custom[k].parent === c.parent; });
  var par = null; Object.keys(BY).forEach(function (k) { if (c.parent && BY[k].h === c.parent) par = k; });
  if (!par) { alert('원래 문제를 찾지 못했어요 (서버에서 불러온 문제는 합칠 수 없어요). Ctrl+Z 로 되돌려 보세요.'); return; }
  if (sibs.some(function (k) { return S.custom[k].h; })) { alert('이미 문제 DB에 등록한 소문항이 있어 합칠 수 없어요. (DB 에서 지우는 건 따로 부탁해 주세요)'); return; }
  if (!confirm('이 문제의 소문항 ' + sibs.length + '개를 합쳐서 원래 한 문제로 되돌릴까요?\n(소문항에서 고친 글은 사라져요)')) return;
  snap(); var pl = findPlace(sibs[0]);
  if (pl && pl.t === 'mk') S.mk[pl.g].uids.splice(pl.i, 1, par); else if (pl && pl.t === 'tb') S.tb.splice(pl.i, 1, par);
  sibs.forEach(function (k) { removePb(k); delete S.custom[k]; delete S.ed[k]; delete EL[k]; });
  delete S.ed[par]; delete EL[par]; save(); layout(); stat('원래 한 문제로 합쳤어요');
 }
 $('bBlank').addEventListener('mousedown', function (e) { e.preventDefault(); });
 $('bBlank').addEventListener('click', function () {                /* 네모 넣기: 빈칸 □ (수식 \boxed 빈 상자, 더블클릭하면 크기·모양을 고칠 수 있어요) */
  if (!lastRange || !EDIT) { stat('먼저 글 안에서 네모를 넣을 자리를 한 번 클릭해 주세요'); return; }
  snap(); var s = document.createElement('span'); s.className = 'eq'; s.dataset.tex = BS + 'boxed{' + BS + 'phantom{XX}}'; s.setAttribute('contenteditable', 'false');
  lastRange.collapse(false); lastRange.insertNode(s); renderEq(s); markDirty(s); if (overflowAny()) relayLater(); stat('네모를 넣었어요');
 });
 /* <LINEBOX> 박스 넣기 · 박스 빼기 (원장님 2027-01-02: 교재처럼 줄을 드래그하고 누르면 바로 박스)
    원본: 공통디자인\line_box.js — 오답노트(note_app.js)와 교재 엔진(split_tool.js)에 같은 내용이 들어 있어요. 여기를 고치면 _line_box_넣기.py 실행 */
 (function () {
  var addBtn = $('bBox'); if (!addBtn) return;
  var BOXES = '.cbox,.hwpRectBox';
  var css = document.createElement('style');
  css.textContent = '.stage .cbox.le-bx{border:1px solid #222;background:#fffdf7;padding:6px 13px;margin:7px 0;min-height:1.9em;text-align:left;display:flow-root}.stage .cbox.le-bx>p{margin:0 0 1mm}.stage .cbox.le-bx>p:last-child{margin-bottom:0}';
  document.head.appendChild(css);
  var delBtn = document.createElement('button'); delBtn.type = 'button'; delBtn.id = 'bBoxDel'; delBtn.className = 'g'; delBtn.textContent = '박스 빼기';
  delBtn.title = '박스 안의 글을 누른 뒤 누르면, 글은 남기고 박스만 없애요';
  addBtn.textContent = '박스 넣기';
  addBtn.title = '묶을 줄들을 드래그하고 누르면 바로 박스가 돼요. 드래그 없이 누르면 그 줄 아래에 빈 박스';
  addBtn.parentNode.insertBefore(delBtn, addBtn.nextSibling);

  function elOf(n) { return n && (n.nodeType === 1 ? n : n.parentNode); }
  function isBr(n) { return !!n && n.nodeName === 'BR'; }
  function isBlock(n) { return !!n && /^(DIV|P|TABLE|UL|OL|H[1-6])$/.test(n.nodeName); }
  /* 줄을 담을 수 있는 글 칸(문제 글·이론 글). 객관식 보기·출처·제목처럼 한 줄짜리 칸은 빼요 */
  function hostOf(el) {
   var h = el && el.closest('.stage [contenteditable="true"]'); if (!h || h.closest('.cv,.fbt,.srcl,.gt')) return null;
   var c = getComputedStyle(h), d = c.display;
   if (d === 'inline' || d === 'inline-block' || d === 'table-row' || (d.indexOf('flex') >= 0 && c.flexDirection.indexOf('row') === 0)) return null;
   return h;
  }
  function picked() {
   var r = lastRange;
   if (!r || !EDIT || !document.contains(r.startContainer) || !document.contains(r.endContainer)) { alert('박스로 묶을 줄들을 먼저 드래그해 주세요. (글 안을 한 번 누른 뒤 누르면 빈 박스를 넣어요)'); return null; }
   var host = hostOf(elOf(r.startContainer));
   if (!host) { alert('문제 글 안의 줄만 박스로 묶을 수 있어요.'); return null; }
   if (!host.contains(r.endContainer)) { alert('한 문제 안의 줄만 드래그해 주세요.'); return null; }
   return { r: r, host: host };
  }
  function nothing(a, ao, b, bo) {                          /* 두 지점 사이에 보이는 것이 없는가 */
   var t = document.createRange(); t.setStart(a, ao); t.setEnd(b, bo); var f = t.cloneContents();
   return !f.textContent.replace(/\s/g, '') && !f.querySelector('img,br,.eq,.katex,.j-m,table');
  }
  /* host 의 자식 가운데 고른 범위가 걸친 '줄' 전체: i ~ j */
  function lines(host, r) {
   var c = [].slice.call(host.childNodes);
   function at(node, off, end) { if (node === host) return Math.max(0, Math.min(c.length - 1, end ? off - 1 : off)); while (node && node.parentNode !== host) node = node.parentNode; return c.indexOf(node); }
   var i = at(r.startContainer, r.startOffset, false), j = r.collapsed ? i : at(r.endContainer, r.endOffset, true);
   if (!r.collapsed) {                                      /* 드래그 끝이 다음 줄 맨 앞(또는 시작이 앞 줄 맨 끝)에 걸친 것은 빼요 */
    if (j > i && r.endContainer !== host && nothing(c[j], 0, r.endContainer, r.endOffset)) j--;
    if (i < j && r.startContainer !== host && nothing(r.startContainer, r.startOffset, c[i], c[i].nodeType === 3 ? c[i].length : c[i].childNodes.length)) i++;
   }
   j = Math.max(i, j); while (j > i && isBr(c[j])) j--; while (i < j && isBr(c[i])) i++;
   if (!isBr(c[i])) while (i > 0 && !isBr(c[i - 1]) && !isBlock(c[i - 1]) && !isBlock(c[i])) i--;
   if (!isBr(c[j])) while (j < c.length - 1 && !isBr(c[j + 1]) && !isBlock(c[j + 1]) && !isBlock(c[j])) j++;
   return { c: c, i: i, j: j };
  }
  /* 한 문단(<p>) 안에 줄바꿈으로 여러 줄이 있으면, 고른 줄만 따로 문단으로 떼어요 (문단 안에는 박스를 둘 수 없어서) */
  function splitPara(host, s, r) {
   var p = s.c[s.i];
   if (s.i !== s.j || !p || p.nodeName !== 'P' || ![].some.call(p.childNodes, isBr)) return s;
   var rr = r.cloneRange();
   if (!p.contains(rr.startContainer)) rr.setStart(p, 0);
   if (!p.contains(rr.endContainer)) rr.setEnd(p, p.childNodes.length);
   var t = lines(p, rr);
   if (t.i === 0 && t.j === t.c.length - 1) return s;
   function part(list) {
    while (list.length && isBr(list[0])) list.shift(); while (list.length && isBr(list[list.length - 1])) list.pop();
    if (!list.length) return null; var q = p.cloneNode(false); q.removeAttribute('id'); list.forEach(function (n) { q.appendChild(n); }); return q;
   }
   var before = part(t.c.slice(0, t.i)), mid = part(t.c.slice(t.i, t.j + 1)) || p.cloneNode(false), after = part(t.c.slice(t.j + 1));
   [before, mid, after].forEach(function (q) { if (q) host.insertBefore(q, p); });
   host.removeChild(p);
   var c = [].slice.call(host.childNodes), k = c.indexOf(mid);
   return { c: c, i: k, j: k };
  }
  function done(host, msg) { markDirty(host); lastRange = null; if (overflowAny()) relayLater(); stat(msg); }
  function caretIn(host, box) { host.focus({ preventScroll: true }); var r = document.createRange(); r.setStart(box, 0); r.collapse(true); var s = window.getSelection(); s.removeAllRanges(); s.addRange(r); lastRange = r.cloneRange(); }
  function addBox() {
   var h = picked(); if (!h) return;
   var r = h.r, host = h.host;
   if (elOf(r.startContainer).closest(BOXES) || elOf(r.endContainer).closest(BOXES)) { alert('이미 박스 안이에요. 없애려면 [박스 빼기]를 누르세요.'); return; }
   var s = host.childNodes.length ? lines(host, r) : null;
   if (s) for (var k = s.i; k <= s.j; k++) if (s.c[k].nodeType === 1 && (s.c[k].matches(BOXES) || s.c[k].querySelector(BOXES))) { alert('고른 줄에 이미 박스가 있어요. [박스 빼기]를 한 뒤 다시 묶어 주세요.'); return; }
   snap();
   var box = document.createElement('div'); box.className = 'cbox le-bx';
   if (!s) { box.appendChild(document.createElement('br')); host.appendChild(box); caretIn(host, box); done(host, '빈 박스를 넣었어요'); return; }
   var only = r.collapsed;                                  /* 문단을 나누면 선택이 풀리므로 미리 기억 */
   s = splitPara(host, s, r);
   var c = s.c, i = s.i, j = s.j;
   if (only) {
    box.appendChild(document.createElement('br')); host.insertBefore(box, isBr(c[j]) ? c[j] : c[j].nextSibling); if (isBr(box.nextSibling)) host.removeChild(box.nextSibling);
    caretIn(host, box); done(host, '빈 박스를 넣었어요. 안에 글을 적어 주세요'); return;
   }
   host.insertBefore(box, c[i]); for (var m = i; m <= j; m++) box.appendChild(c[m]);
   if (isBr(box.previousSibling)) host.removeChild(box.previousSibling); if (isBr(box.nextSibling)) host.removeChild(box.nextSibling);
   window.getSelection().removeAllRanges(); done(host, '박스로 묶었어요 (되돌리려면 [되돌리기])');
  }
  function delBox() {
   var r = lastRange, box = r && document.contains(r.startContainer) ? elOf(r.startContainer).closest(BOXES) : null;
   var host = box && box.parentNode.closest('.stage [contenteditable="true"]');
   if (!host || !EDIT) { alert('없앨 박스 안의 글을 먼저 눌러 주세요.'); return; }
   snap();
   var p = box.parentNode, prev = box.previousSibling, next = box.nextSibling, empty = !box.textContent.trim() && !box.querySelector('img,table,.katex,.eq,.j-m');
   if (!empty) {
    if (prev && !isBr(prev) && !isBlock(prev) && prev.textContent.trim()) p.insertBefore(document.createElement('br'), box);
    var last = null; while (box.firstChild) { last = box.firstChild; p.insertBefore(last, box); }
    if (next && !isBr(next) && !isBlock(next) && next.textContent.trim() && !isBr(last) && !isBlock(last)) p.insertBefore(document.createElement('br'), box);
   }
   p.removeChild(box); done(host, '박스를 없앴어요');
  }
  /* 수식에서 시작하는 드래그: 수식은 통째 한 덩어리라 브라우저가 거기서부터는 끌기를 안 해 줘서 직접 골라요 */
  window.addEventListener('mousedown', function (e) {
   if (e.button !== 0 || e.shiftKey || e.detail > 1 || !EDIT) return;
   var m = e.target.closest && e.target.closest('.stage .eq'), host = m && hostOf(m); if (!host) return;
   var x0 = e.clientX, y0 = e.clientY, moved = false, k = [].indexOf.call(m.parentNode.childNodes, m);
   e.preventDefault();
   function point(x, y) {                                   /* 마우스 아래의 글자 위치(수식 위면 수식 앞뒤, 글 칸 밖이면 처음·끝) */
    var b = host.getBoundingClientRect(); if (y < b.top) return [host, 0]; if (y > b.bottom) return [host, host.childNodes.length];
    var r = document.caretRangeFromPoint(Math.max(b.left + 1, Math.min(b.right - 1, x)), y);
    if (!r || !host.contains(r.startContainer)) return [host, x < b.left + b.width / 2 ? 0 : host.childNodes.length];
    var q = elOf(r.startContainer).closest('.eq'); if (!q) return [r.startContainer, r.startOffset];
    var c = q.getBoundingClientRect(); return [q.parentNode, [].indexOf.call(q.parentNode.childNodes, q) + (x > c.left + c.width / 2 ? 1 : 0)];
   }
   function move(ev) {
    if (!(ev.buttons & 1)) { up(ev); return; }
    if (!moved) { if (Math.abs(ev.clientX - x0) + Math.abs(ev.clientY - y0) < 5) return; moved = true; host.focus({ preventScroll: true }); }
    ev.preventDefault();
    var f = point(ev.clientX, ev.clientY), all = document.createRange(); all.selectNode(m);
    var back = all.comparePoint(f[0], f[1]) < 0;
    var inM = all.comparePoint(f[0], f[1]) === 0;
    window.getSelection().setBaseAndExtent(m.parentNode, back ? k + 1 : k, inM ? m.parentNode : f[0], inM ? k + 1 : f[1]);
   }
   function up(ev) {
    window.removeEventListener('mousemove', move, true); window.removeEventListener('mouseup', up, true);
    if (moved) return;
    var c = m.getBoundingClientRect(); host.focus({ preventScroll: true });          /* 그냥 누른 것이면 커서를 수식 앞·뒤에 */
    window.getSelection().collapse(m.parentNode, ev.clientX > c.left + c.width / 2 ? k + 1 : k);
   }
   window.addEventListener('mousemove', move, true); window.addEventListener('mouseup', up, true);
  }, true);

  [[addBtn, addBox], [delBtn, delBox]].forEach(function (a) { a[0].addEventListener('mousedown', function (e) { e.preventDefault(); }); a[0].addEventListener('click', a[1]); });
 })();
 /* </LINEBOX> */
/* 복사·잘라내기: 글 안에서 고른 부분의 수식을 \( … \) 표시로 바꿔 담는다 (붙일 때 다시 수식으로 바뀜 · 다른 곳에 붙여도 수식 원문이 보임) */
 function selEdText() {
  var s = window.getSelection(); if (!s || !s.rangeCount || s.isCollapsed) return null;
  var r = s.getRangeAt(0), a = r.commonAncestorContainer; a = a.nodeType === 1 ? a : a.parentNode;
  if (!a || !a.closest || !a.closest('.ed')) return null;
  var d = document.createElement('div');
  var one = a.closest('.eq');
  if (one) { d.appendChild(one.cloneNode(true)); } else { d.appendChild(r.cloneContents()); }
  qa(d, 'span.eq').forEach(function (q) { q.parentNode.replaceChild(document.createTextNode(BS + '(' + (q.dataset.tex || '') + BS + ')'), q); });
  qa(d, 'br').forEach(function (b) { b.parentNode.replaceChild(document.createTextNode('\n'), b); });
  qa(d, 'p,div,li,tr').forEach(function (b) { b.appendChild(document.createTextNode('\n')); });
  qa(d, '.ui').forEach(rm);
  return d.textContent.replace(/\n{3,}/g, '\n\n').replace(/\n+$/, '');
 }
 function onCopyCut(e) {
  var tx = selEdText(); if (tx == null) return;
  e.clipboardData.setData('text/plain', tx); e.preventDefault();
  if (e.type === 'cut') { snap(); document.execCommand('delete'); }
 }
 document.addEventListener('copy', onCopyCut);
 document.addEventListener('cut', onCopyCut);
 document.addEventListener('paste', function (e) {
  var t = e.target; if (!t.closest || !t.closest('.ed')) return; e.preventDefault();
  var tx = (e.clipboardData || window.clipboardData).getData('text/plain');
  /* 다른 곳에서 가져온 $식$ 도 수식으로 (\( \) 가 이미 있으면 그대로) */
  if (/\$[^$\n]+\$/.test(tx)) tx = tx.replace(/\\\([\s\S]*?\\\)|\$([^$\n]+)\$/g, function (m, x) { return x != null ? BS + '(' + x + BS + ')' : m; });
  snap();
  document.execCommand('insertText', false, tx);
  if (tx.indexOf(BS + '(') >= 0) {
   var ed = t.closest('.ed'); texify(ed);
   var fresh = qa(ed, 'span.eq').filter(function (q) { return !q.querySelector('.katex') && q.dataset.tex; });
   fresh.forEach(renderEq); wrapFix(ed);
   if (fresh.length) { var z = fresh[fresh.length - 1], rg = document.createRange(); rg.setStartAfter(z); rg.collapse(true); var sl = window.getSelection(); sl.removeAllRanges(); sl.addRange(rg); }
   markDirty(ed); if (overflowAny()) relayLater();
  }
 });

 /* ───────── 문제 추가 창 ───────── */
 var pkTarget = 'tb', pkAfter = null, pkShown = 0, pkRows = [];
 function stemPlain(h) { return String(h || '').replace(/<img[^>]*>/g, ' ').replace(/<table[\s\S]*?<\/table>/g, ' '); }
 function pkTargets() {
  var o = '<option value="tb">교과서편 (맨 끝)</option>';
  S.mk.forEach(function (g) { o += '<option value="' + g.id + '">기출 · ' + esc(g.sub) + ' · ' + esc(g.title) + '</option>'; });
  $('pkTo').innerHTML = o; $('pkTo').value = pkTarget;
  var tv = pkTarget === 'tb'; var subs = tv ? ['교과서'] : ['오답'];
  $('pkSub').innerHTML = '<option value="">전체</option>' + subs.map(function (s) { return '<option>' + s + '</option>'; }).join('');
  $('pkPt').parentNode.style.display = tv ? 'none' : '';
 }
 function pkFilter() {
  var tv = pkTarget === 'tb', q = $('pkQ').value.trim().toLowerCase(), sb = $('pkSub').value, pt = $('pkPt').value, used = usedSet();
  var list = POOL.concat(Object.keys(S.custom).map(function (k) { return S.custom[k]; })).filter(function (p) {
   if (used[p.u]) return false; if ((p.k === 't') !== tv) return false;
   if (sb && p.sub !== sb) return false; if (pt && String(p.pt) !== pt) return false;
   if (q) { var hay = (p.src + ' ' + p.ty + ' ' + p.sub + ' ' + p.u + ' ' + stemPlain(p.st).replace(/<[^>]+>/g, ' ')).toLowerCase(); if (hay.indexOf(q) < 0) return false; }
   return true;
  });
  pkRows = list; pkShown = 0; $('pkList').innerHTML = ''; pkMore();
  $('pkInfo').textContent = '아직 교재에 없는 문제 ' + list.length + '개' + (list.length ? '' : ' — 조건을 바꿔 보세요');
 }
 function pkMore() {
  var box = $('pkList'), end = Math.min(pkRows.length, pkShown + 30);
  var old = box.querySelector('.more'); if (old) rm(old);
  for (var i = pkShown; i < end; i++) {
   var p = pkRows[i], r = document.createElement('div'); r.className = 'pkit';
   r.innerHTML = '<div class="m"><b>' + esc(p.u[0] === 'C' ? '직접 입력' : p.src) + '</b><br>' + (p.k === 'm' ? esc(p.sub + (p.ty ? ' · ' + p.ty : '') + ' · ' + (p.pt || '?') + '점') : esc(p.sub)) + '</div><div class="t"></div><button data-u="' + p.u + '">추가</button>';
   var t = r.querySelector('.t'); t.innerHTML = stemPlain(p.st); texify(t); qa(t, 'span.eq').forEach(renderEq); box.appendChild(r);
  }
  pkShown = end;
  if (end < pkRows.length) { var b = document.createElement('button'); b.className = 'g more'; b.textContent = '더 보기 (' + (pkRows.length - end) + '개 남음)'; b.onclick = pkMore; box.appendChild(b); }
 }
 function openPicker(target, after) { pkTarget = target || 'tb'; pkAfter = after || null; pkTargets(); $('pkQ').value = ''; $('pk').hidden = false; pkFilter(); }
 function closePicker() { $('pk').hidden = true; layout(); save(); }
 $('pkTo').addEventListener('change', function () { pkTarget = $('pkTo').value === 'tb' ? 'tb' : $('pkTo').value; pkAfter = null; var v = pkTarget; pkTargets(); $('pkTo').value = v; pkFilter(); });
 ['pkQ'].forEach(function (i) { $(i).addEventListener('input', pkFilter); }); ['pkSub', 'pkPt'].forEach(function (i) { $(i).addEventListener('change', pkFilter); });
 $('pkList').addEventListener('click', function (e) {
  var b = e.target.closest('button[data-u]'); if (!b) return; snap();
  insertPb(b.dataset.u, pkTarget, pkAfter); pkAfter = b.dataset.u; rm(b.closest('.pkit')); save();
  $('pkInfo').textContent = '추가했어요 (' + b.dataset.u + '). 닫으면 쪽이 다시 나뉩니다.';
 });
 $('pkNew').addEventListener('click', function () {
  snap(); var u = 'C' + (S.seq++), tv = pkTarget === 'tb';
  S.custom[u] = { u: u, k: tv ? 't' : 'm', n: 0, src: '직접 입력', sub: tv ? '직접 입력' : (S.mk.filter(function (g) { return g.id === pkTarget; })[0] || {}).sub || '', ty: '', pt: 0, st: '<p>여기에 문제를 입력하세요. 수식은 위쪽 [수식 넣기]로 넣어요.</p>', ch: [], an: '', so: '', h: '' };
  insertPb(u, pkTarget, pkAfter); pkAfter = u; save(); $('pk').hidden = true; layout();
 });

 /* ───────── 정보 수정 · 서버 문제 DB 등록 (problem_edit.js) ───────── */
 function openMeta(u) {
  var p = item(u);
  if (!window.ProblemEdit) { alert('문제 수정 도구(problem_edit.js)를 불러오지 못했어요'); return; }
  if (!p || !p.h) { alert('서버 문제 DB와 연결되지 않은 문제(직접 입력한 문제)라서 등록할 수 없어요'); return; }
  ProblemEdit.openMeta(p.h, function () { var el = EL[u], q = el && el.querySelector('.q'); if (!q) return null; return { stem: ser(q), ch: qa(el, '.ch .cv').map(ser) }; }, null, (S.ed[u] && S.ed[u].src != null ? S.ed[u].src : p.src));
 }

 /* ───────── 클릭 처리 ───────── */
 st.addEventListener('click', function (e) {
  var b = e.target.closest && e.target.closest('.tools button'); if (!b) return;
  var a = b.dataset.a, pb = b.closest('.pb'), gh = b.closest('.gh'), tb = b.closest('.tblk');
  if (pb) {
   var u = pb.dataset.uid;
   if (a === 'meta') { openMeta(u); return; }
   if (a === 'split') { splitProblem(u); return; }
   if (a === 'bogi') { bogiProblem(u); return; }
   if (a === 'merge') { mergeSplit(u); return; }
   if (a === 'up') { snap(); movePb(u, -1); } else if (a === 'dn') { snap(); movePb(u, 1); }
   else if (a === 'del') { snap(); removePb(u); }
   else if (a === 'rst') { if (!confirm('이 문제에서 고친 글·수식·그림을 모두 원래대로 되돌릴까요?')) return; snap(); delete S.ed[u]; delete EL[u]; }
   else if (a === 'add') { var pl = findPlace(u); openPicker(pl && pl.t === 'mk' ? S.mk[pl.g].id : 'tb', u); return; }
   save(); layout();
  } else if (gh) {
   var gi = -1; S.mk.forEach(function (g, i) { if (g.id === gh.dataset.gid) gi = i; }); if (gi < 0) return;
   if (a !== 'gadd') snap();
   if (a === 'gup' && gi > 0) { var t = S.mk[gi]; S.mk[gi] = S.mk[gi - 1]; S.mk[gi - 1] = t; }
   else if (a === 'gdn' && gi < S.mk.length - 1) { var t2 = S.mk[gi]; S.mk[gi] = S.mk[gi + 1]; S.mk[gi + 1] = t2; }
   else if (a === 'gadd') { openPicker(S.mk[gi].id, null); return; }
   else if (a === 'gdel') { if (!confirm('이 유형 제목을 지울까요? (안의 문제 ' + S.mk[gi].uids.length + '개는 교재에서 빠지고, [기출 문제 추가]에서 다시 넣을 수 있어요)')) return; S.mk.splice(gi, 1); }
   save(); layout();
  } else if (tb && a === 'tdel') {
   var id = tb.dataset.id; if (!confirm('이 덩어리를 교재에서 뺄까요?')) return; snap(); if (S.thDel.indexOf(id) < 0) S.thDel.push(id); save(); layout();
  }
 });
 st.addEventListener('beforeinput', function () { if (Date.now() - lastTypeSnap > 2500) { snap(); lastTypeSnap = Date.now(); } });
 var rzSt = null;
 st.addEventListener('pointerdown', function (e) {
  var rz = e.target.closest && e.target.closest('.rz'); if (!rz) return;
  e.preventDefault(); snap();
  var sol = rz.closest('.sol'); rzSt = { y: e.clientY, h: sol.offsetHeight, sol: sol, pb: rz.closest('.pb'), rz: rz, now: sol.offsetHeight };
  rz.classList.add('on'); if (rz.setPointerCapture) rz.setPointerCapture(e.pointerId);
 });
 st.addEventListener('dblclick', function (e) {
  var rz = e.target.closest && e.target.closest('.rz'); if (!rz) return;
  var u = rz.closest('.pb').dataset.uid; if (S.ed[u]) delete S.ed[u].sh; save(); layout();
 });
 $('bUndo').onclick = undo; $('bRedo').onclick = redo;
 document.addEventListener('keydown', function (e) {
  if (!(e.ctrlKey || e.metaKey) || (e.target.closest && e.target.closest('.ed,input,textarea,select'))) return;
  var k = e.key.toLowerCase();
  if (k === 'z' && !e.shiftKey) { e.preventDefault(); undo(); } else if (k === 'y' || (k === 'z' && e.shiftKey)) { e.preventDefault(); redo(); }
 });
 st.addEventListener('input', function (e) {
  var gt = e.target.closest && e.target.closest('.gt');
  if (gt) { var gid = gt.closest('.gh').dataset.gid; S.mk.forEach(function (g) { if (g.id === gid) g.title = gt.textContent.trim(); }); save(); return; }
  markDirty(e.target.nodeType === 1 ? e.target : e.target.parentNode);
 });
 st.addEventListener('focusout', function () { setTimeout(function () { if (overflowAny() && !document.activeElement.closest('.ed')) relayLater(); }, 200); });

 /* ───────── 위쪽 도구 ───────── */
 $('bEdit').onclick = function () { setEditable(!EDIT); deselect(); };
 var SOLBG = ['grid', 'line', 'none'], solbg = 'grid'; try { solbg = localStorage.getItem('note_solbg') || 'grid'; } catch (e) { }
 function applySolBg() { document.body.classList.toggle('sol-line', solbg === 'line'); document.body.classList.toggle('sol-none', solbg === 'none'); var bb = $('bSolBg'); if (bb) bb.textContent = '풀이칸 ' + { grid: '모눈', line: '줄', none: '없음' }[solbg]; }
 if ($('bSolBg')) $('bSolBg').onclick = function () { solbg = SOLBG[(SOLBG.indexOf(solbg) + 1) % 3]; try { localStorage.setItem('note_solbg', solbg); } catch (e) { } applySolBg(); };
 applySolBg();
 $('bAddTb').onclick = function () { openPicker('tb'); };
 $('bAddMk').onclick = function () { openPicker(S.mk.length ? S.mk[0].id : 'tb'); };
 $('bAddGrp').onclick = function () {
  var t = prompt('새 유형 제목을 적어 주세요 (예: 그래프로 푸는 문제)'); if (!t) return;
  var s = prompt('어느 단원에 넣을까요? (함수 / 합성함수 / 역함수)', '함수'); if (!s) return; if (!PN[1] || ['함수', '합성함수', '역함수'].indexOf(s.trim()) < 0) { alert('함수, 합성함수, 역함수 중에서 적어 주세요'); return; }
  s = s.trim(); snap(); var at = -1; S.mk.forEach(function (g, i) { if (g.sub === s) at = i; });
  S.mk.splice(at + 1, 0, { id: 'g' + (S.gseq++), sub: s, title: t.trim(), uids: [] });
  save(); openPicker(S.mk[at + 1].id);
 };
 $('bRelay').onclick = function () { layout(); };
 $('bReset').onclick = function () {
  if (!confirm('고친 내용과 문제 구성을 모두 처음 상태로 되돌릴까요?\n(되돌리기 전에 [파일로 내려받기]를 해 두면 안전해요)')) return;
  snap(); try { localStorage.removeItem(KEY); } catch (e) { }
  S = fresh(); EL = {}; TEL = {}; layout(); stat('처음 상태로 되돌렸어요');
 };
 function download(name, text) { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); }
 $('bExport').onclick = function () { harvest(); download('오늘의진도_교재_수정본_' + new Date().toISOString().slice(0, 10) + '.json', JSON.stringify(S)); };
 $('bImport').onclick = function () { $('fImport').click(); };
 $('fImport').onchange = function () {
  var f = this.files[0]; if (!f) return; var r = new FileReader();
  r.onload = function () { try { var o = JSON.parse(r.result); if (!o || o.v !== 1 || !o.tb) throw 0; snap(); S = o; EL = {}; TEL = {}; save(); layout(); stat('파일에서 불러왔어요'); } catch (e) { alert('이 교재 파일이 아니에요'); } };
  r.readAsText(f); this.value = '';
 };
 document.addEventListener('click', function (e) { var c = e.target.closest && e.target.closest('[data-close]'); if (!c) return; var id = c.dataset.close; if (id === 'pk') closePicker(); else if (id === 'fe') closeFormula(); else $(id).hidden = true; });

 /* ───────── 정답표 ───────── */
 $('bAns').onclick = function () {
  harvest();
  var tbr = '', mkr = '', n = 0;
  function figs(h) { return String(h || '').replace(/<img[^>]*data-fig="([^"]+)"[^>]*>/g, function (m, f) { return '<img class="fig" src="' + (FIGS[f] || '') + '">'; }); }
  S.tb.forEach(function (u, i) { var p = item(u); if (!p) return; tbr += '<tr><td class="n">교' + (i + 1) + '</td><td class="s">' + esc(p.src) + '</td><td class="a">' + (figs(p.so) || '<span style="color:#aaa">풀이 없음</span>') + '</td></tr>'; });
  S.mk.forEach(function (g) {
   var us = g.uids.filter(item); if (!us.length) return; mkr += '<tr><td colspan="3" class="gt">' + esc(g.sub) + ' · ' + esc(g.title) + '</td></tr>';
   us.forEach(function (u) { var p = item(u); n++; var a = p.ch && p.ch.length && /^[1-5]$/.test(p.an) ? CIRC[+p.an - 1] : esc(p.an); mkr += '<tr><td class="n">' + n + '</td><td class="s">' + esc(p.src) + '</td><td class="a big">' + (a || '-') + '</td></tr>'; });
  });
  var h = '<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>정답표</title><link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/katex.min.css"><script src="https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/katex.min.js"><' + '/script><script src="https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/contrib/auto-render.min.js"><' + '/script><style>body{font:14px "Noto Sans KR","Malgun Gothic",sans-serif;margin:24px;color:#2a2118;background:#fffdf8}h1{font-family:"Gowun Batang",serif}table{border-collapse:collapse;width:100%;margin-bottom:26px}td,th{border:1px solid #e0d6bf;padding:6px 10px;vertical-align:top}th{background:#f4ecdb;text-align:left}.n{width:60px;font-weight:700}.s{width:260px;color:#7d7364;font-size:12px}.big{font-size:20px;font-weight:900;color:#9c5530}.a .fig{max-width:240px}.a p{margin:2px 0}.gt{background:#f7f1e3;font-weight:700;color:#9c5530}</style></head><body><h1>공통수학2 · 함수 — 정답표 (교사용, 지금 교재 기준)</h1><h2>교과서편</h2><table><tr><th>번호</th><th>출처</th><th>정답 · 풀이</th></tr>' + tbr + '</table><h2>모의기출편</h2><table><tr><th>번호</th><th>출처</th><th>정답</th></tr>' + mkr + '</table><script>renderMathInElement(document.body,{delimiters:[{left:"' + BS + BS + '(",right:"' + BS + BS + ')",display:false}],throwOnError:false})<' + '/script></body></html>';
  var w = window.open(URL.createObjectURL(new Blob([h], { type: 'text/html;charset=utf-8' })), '_blank'); if (!w) alert('팝업이 막혔어요. 주소창 옆에서 팝업을 허용해 주세요.');
 };

 /* ───────── 강의 PPT : 지금 교재 상태(빼고·더하고·고친 것) 그대로 ───────── */
 function emb(h) { return String(h || '').replace(/<img([^>]*?)data-fig="([^"]+)"([^>]*)>/g, function (m, a, f, b) { return '<img' + a + 'src="' + (FIGS[f] || '') + '"' + b + '>'; }); }
 function stemOf(u) { var e = S.ed[u] || {}, p = item(u); return e.stem != null ? e.stem : p.st; }
 function chsOf(u) { var e = S.ed[u] || {}, p = item(u); return ((e.ch && e.ch.length) ? e.ch : (p.ch || [])).map(cleanCh); }
 function srcOf(u) { var e = S.ed[u] || {}, p = item(u); return e.src != null ? e.src : p.src; }
 function chHtml(c) {
  if (!c.length) return ''; var L = 0; c.forEach(function (x) { L = Math.max(L, plen(x)); });
  var n = L <= 7 ? 5 : L <= 14 ? 3 : L <= 30 ? 2 : 1;
  return '<div class="ch c' + n + '">' + c.map(function (x, i) { return '<span><b>' + CIRC[i] + '</b>' + x + '</span>'; }).join('') + '</div>';
 }
 function thNode(id) { var d = document.createElement('div'); d.innerHTML = S.th[id] != null ? S.th[id] : THBY[id].html; return d; }
 function thHtmlOf(id, sel, dropLb) { var e = thNode(id).querySelector(sel); if (!e) return ''; if (dropLb) qa(e, '.lb').forEach(rm); return e.innerHTML; }
 function thTextOf(id, sel) { var e = thNode(id).querySelector(sel); return e ? e.textContent.replace(/\s+/g, ' ').trim() : ''; }
 function slideBody() {
  harvest();
  var sl = [], nT = S.tb.filter(item).length, nM = 0;
  S.mk.forEach(function (g) { nM += g.uids.filter(item).length; });
  function add(kind, sec, inner) { sl.push('<div class="pg sl ' + kind + '" data-sec="' + esc(sec) + '"><div class="sh"><b>MATHY YURI</b><span>' + esc(sec) + '</span></div>' + inner + '<div class="sf"><em>Functions · 함수 · 합성함수 · 역함수</em><span class="sn"></span></div></div>'); }
  var d = new Date(), ds = d.getFullYear() + '. ' + ('0' + (d.getMonth() + 1)).slice(-2) + '. ' + ('0' + d.getDate()).slice(-2);
  sl.push('<div class="pg sl cover"><div class="cvf"></div><div class="cv-top">MATHY YURI<i></i>공통수학 2</div><div class="cv-en">FUNCTIONS</div><div class="cv-ko">함수</div><div class="cv-sub">함수 &nbsp;·&nbsp; 합성함수 &nbsp;·&nbsp; 역함수</div><div class="cv-rule"></div><div class="cv-date">LECTURE NOTE &nbsp;·&nbsp; ' + ds + '</div></div>');
  add('road', '오늘의 흐름', '<div class="body"><h1>오늘의 흐름</h1><div class="flow"><div><i>01</i><b>이론</b><p>함수 · 합성함수 · 역함수<br>핵심 개념과 예제</p></div><div><i>02</i><b>교과서편</b><p>교과서 「함수」 단원<br>' + nT + '문항 · 출처 표시</p></div><div><i>03</i><b>모의기출편</b><p>교육청·평가원 3점 기출<br>' + nM + '문항 · 단원 · 유형별</p></div></div><p class="tip">발표 화면에서 <b>Space · →</b> = 정답·풀이 보기 → 다음 슬라이드 &nbsp;|&nbsp; <b>←</b> 이전 &nbsp;|&nbsp; <b>A</b> 정답 켜고 끄기 &nbsp;|&nbsp; <b>Esc</b> 닫기</p></div>');
  [1, 2, 3].forEach(function (pn) {
   var ids = TH.filter(function (b) { return b.part === pn && S.thDel.indexOf(b.id) < 0; });
   var hd = ids.filter(function (b) { return b.kind === 'head'; })[0], sec = 'PART 0' + pn + ' · ' + PN[pn];
   if (hd) { var en = thTextOf(hd.id, '.en').split('·'); add('part', sec, '<div class="body"><div class="pn">' + (en[0] || '').trim() + '</div><div class="en">' + esc((en[1] || '').trim()) + '</div><div class="ko">' + esc(thTextOf(hd.id, 'b')) + '</div><p>' + esc(thTextOf(hd.id, 'p')) + '</p></div>'); }
   var ci = 0, ei = 0;
   ids.forEach(function (b) {
    if (b.kind === 'card') { ci++; add('card', sec, '<div class="body"><div class="ct"><i>' + ci + '</i><h2>' + esc(thTextOf(b.id, '.th>b')) + '</h2></div><div class="cb tb2">' + thHtmlOf(b.id, '.tb2') + '</div></div>'); }
    else if (b.kind === 'ex') { ei++; add('ex', sec, '<div class="body split"><div class="pl"><div class="et">예제 ' + ei + '</div><div class="eq1">' + thHtmlOf(b.id, '.eq1') + '</div></div><div class="pr ans"><div class="ah">풀이</div><div class="as">' + thHtmlOf(b.id, '.es', true).replace(/&nbsp;·&nbsp;/g, '<br>') + '</div></div></div>'); }
   });
  });
  add('part', '교과서편', '<div class="body"><div class="pn">PART 04</div><div class="en">TEXTBOOK</div><div class="ko">교과서편</div><p>교과서 「함수」 단원의 문제 ' + nT + '문항. 문제마다 교과서의 소단원·활동 이름을 달았습니다.</p></div>');
  var no = 0;
  S.tb.forEach(function (u) {
   var p = item(u); if (!p) return; no++;
   add('prob', '교과서편 · ' + (p.sub || ''), '<div class="body split"><div class="pl"><div class="ph"><i class="no">' + no + '</i><span class="src">' + esc(srcOf(u)) + '</span></div><div class="q">' + emb(stemOf(u)) + '</div></div><div class="pr ans"><div class="ah">정답 · 풀이</div><div class="as">' + (emb(p.so) || '<p>풀이 참고</p>') + '</div></div></div>');
  });
  add('part', '모의기출편 · 3점', '<div class="body"><div class="pn">PART 05</div><div class="en">PAST EXAMS</div><div class="ko">모의기출편</div><p>교육청·평가원 기출 ' + nM + '문항을 단원 · 유형별로 모았습니다.</p></div>');
  var j = 0, lastSub = null, subs = [], subCnt = {};
  S.mk.forEach(function (g) { subCnt[g.sub] = (subCnt[g.sub] || 0) + g.uids.filter(item).length; });
  S.mk.forEach(function (g, gi) {
   var us = g.uids.filter(item); if (!us.length) return;
   if (g.sub !== lastSub) { if (subs.indexOf(g.sub) < 0) subs.push(g.sub); add('part sub', '모의기출편 · ' + g.sub, '<div class="body"><div class="pn">' + 'ABCDEF'[subs.indexOf(g.sub)] + '</div><div class="ko">' + esc(g.sub) + '</div><p>' + subCnt[g.sub] + '문항</p></div>'); lastSub = g.sub; }
   var sec = '모의기출편 · ' + g.sub + ' · ' + g.title;
   add('part sub typ', sec, '<div class="body"><div class="pn">TYPE ' + ('0' + (gi + 1)).slice(-2) + '</div><div class="ko">' + esc(g.title) + '</div><p>' + us.length + '문항</p></div>');
   us.forEach(function (u) {
    var p = item(u); j++; var c = chsOf(u);
    var ans = (c.length && /^[1-5]$/.test(p.an)) ? CIRC[+p.an - 1] : esc(p.an || '-');
    var exp = emb(p.so), longExp = exp.replace(/<[^>]+>/g, '').length > 1500, next = '';
    if (longExp) { next = exp; exp = '<p>해설이 길어 다음 슬라이드에 이어서 보여줍니다.</p>'; }
    add('prob', sec, '<div class="body split"><div class="pl"><div class="ph"><i class="no">' + j + '</i><span class="src">' + esc(srcOf(u)) + '</span></div><div class="q">' + emb(stemOf(u)) + '</div>' + chHtml(c) + '</div><div class="pr ans"><div class="ah">정답 · 해설</div><div class="ac">정답 &nbsp;<b>' + ans + '</b></div><div class="as">' + exp + '</div></div></div>');
    if (next) add('solslide', sec, '<div class="body"><div class="ct"><i>' + j + '</i><h2>해설</h2><span class="src" style="margin-left:14px">' + esc(srcOf(u)) + '</span></div><div class="cb">' + next + '</div></div>');
   });
  });
  add('road', '마무리', '<div class="body end"><div class="pn">TODAY</div><h1>오늘의 정리</h1><p>이론 3파트 · 교과서 ' + nT + '문항 · 기출 ' + nM + '문항<br>틀린 문제는 오답 체크표에 적고, 다음 수업 전에 다시 풀어 오세요.</p></div>');
  return sl.join('');
 }
 function slideDoc() {
  var T = function (id) { return JSON.parse($(id).textContent); }, SC = '<' + '/script>';
  var bar = '<div class="bar"><b>오답노트 · 강의 노트 (16:9)</b><span id="info"></span><button id="prBtn">▶ 발표 화면</button><button id="ansBtn" class="g">정답·풀이 보이기</button><input id="rng" type="text" placeholder="쪽 지정(비우면 전체) 예: 1-10"><button id="pdfBtn">PDF 저장 (PPT 비율)</button><button id="pngBtn" class="g">쪽별 이미지(PNG)</button><span class="hint">교재의 현재 구성이 그대로 반영된 강의 노트예요.</span></div>';
  return '<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>오답노트 · 강의 노트 (PPT)</title>'
   + '<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/katex.min.css"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;1,500;1,600&family=Gowun+Batang:wght@400;700&family=Noto+Serif+KR:wght@400;600;700&family=Noto+Sans+KR:wght@300;400;500;700&family=Playfair+Display:ital,wght@0,500;0,700;0,900;1,500&display=swap">'
   + '<script src="https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/katex.min.js">' + SC + '<script src="https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/contrib/auto-render.min.js">' + SC
   + '<script src="https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js">' + SC + '<script src="https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js">' + SC + '<style>' + T('slidecss') + '</style></head><body>' + bar
   + '<div class="stage"><div class="loading">슬라이드를 만드는 중이에요… 잠시만 기다려 주세요 (처음 한 번, 30초~1분)</div></div><div id="src">' + slideBody() + '</div><div id="pres"><div class="box" id="presBox"></div><div class="hint2">Space · → = 정답 보기 / 다음 · ← 이전 · A = 정답 켜고 끄기 · Esc = 닫기</div></div>'
   + '<script>window.PDF_W=338.67;window.PDF_H=190.5;window.PDFBASE="오답노트_강의노트";' + SC + '<script>' + T('pdfjs') + SC + '<script>' + T('slidejs') + SC + '</body></html>';
 }
 /* ───────── 빠른 정답 (A4, PDF 저장 가능) ───────── */
 function quickDoc() {
  harvest();
  var SC = '<' + '/script>', blocks = '', nT = 0, nM = 0;
  S.mk.forEach(function (g) { nM += g.uids.filter(item).length; }); nT = S.tb.filter(item).length;
  var j = 0, lastSub = null, first = true;
  S.mk.forEach(function (g) {
   var us = g.uids.filter(item); if (!us.length) return;
   var h = '<div class="blk">';
   if (g.sub !== lastSub) { h += '<div class="sbar"><b>' + (first ? '오답 · ' : '') + esc(g.sub) + '</b></div>'; lastSub = g.sub; first = false; }
   h += '<div class="gt"><b>' + esc(g.title) + '</b><em>' + us.length + '문항</em></div><div class="grid">';
   var lg = [];
   us.forEach(function (u) {
    var p = item(u); j++; var c = chsOf(u); if (isRefAn(p.an) || String(p.an == null ? '' : p.an).replace(/\s/g, '') === '') { lg.push('<div class="tr"><span class="n">' + j + '</span><span class="a">' + solOf(p.so) + '</span></div>'); return; } var a = (c.length && /^[1-5]$/.test(p.an)) ? CIRC[+p.an - 1] : esc(normAns(p.an || '-'));
    var alen = String(p.an || '').replace(/<[^>]+>/g, '').replace(/\\[a-zA-Z]+/g, 'x').replace(/[{}\\()\s]/g, '').length;
    if (alen > 6 && !(c.length && /^[1-5]$/.test(p.an))) lg.push('<div class="tr"><span class="n">' + j + '</span><span class="a">' + a + '</span></div>');   /* 긴 정답은 작은 칸 대신 아래 줄로 */
    else h += '<div class="cell"><i>' + j + '</i><b' + (String(p.an || '').length > 4 && !(c.length && /^[1-5]$/.test(p.an)) ? ' class="sm"' : '') + '>' + a + '</b></div>';
   });
   blocks += h + '</div></div>'; for (var q = 0; q < lg.length; q += 6) blocks += '<div class="blk"><div class="tl">' + lg.slice(q, q + 6).join('') + '</div></div>';   /* 풀이는 길 수 있어 6줄씩 */
  });
  var rows = S.tb.filter(item).map(function (u, i) {
   var p = item(u), raw = String(p.so || ''), m = raw.match(/<p[^>]*>[\s\S]*?<\/p>/), so = (m ? m[0] : raw).replace(/<img[^>]*>/g, ' '), plain = so.replace(/<[^>]+>/g, '').trim();
   if (!plain) so = '<span class="see">정답표 참고</span>'; else if (plain.replace(/\\[a-zA-Z]+/g, '').length > 110) so = '<span class="see">풀이는 정답표 참고</span>';
   return '<div class="tr"><span class="n">교' + (i + 1) + '</span><span class="s">' + esc(srcOf(u).replace(/^교과서 · /, '')) + '</span><span class="a">' + so + '</span></div>';
  });
  for (var k = 0; k < rows.length; k += 6) blocks += '<div class="blk">' + (k === 0 ? '<div class="sbar"><b>교과서편 · ' + nT + '문항</b></div>' : '') + '<div class="tl">' + rows.slice(k, k + 6).join('') + '</div></div>';
  var css = 'html,body{margin:0;background:#d9d2c3;font-family:"Noto Sans KR","Malgun Gothic",sans-serif;color:#2a2118}.bar{position:sticky;top:0;z-index:30;background:#2a2118;color:#f3ead7;padding:8px 14px;display:flex;gap:8px;align-items:center;flex-wrap:wrap;font-size:13px}.bar b{font-family:"Gowun Batang",serif}.bar button,.bar input{border:0;border-radius:18px;padding:6px 14px;font-size:13px;font-weight:700;font-family:inherit}.bar button{background:#c9a55d;color:#2a2118;cursor:pointer}.bar button.g{background:#5b4d3b;color:#f3ead7}.bar input{font-weight:400;width:210px}.bar .hint{color:#cdbf9f;font-size:12px}'
   + '.stage{display:flex;flex-direction:column;align-items:center;gap:14px;padding:14px 0 40px}.stage .pg{zoom:var(--s,1)}.pg{width:210mm;height:297mm;background:#fffdf8;padding:12mm 13mm 9mm;box-shadow:0 8px 28px rgba(60,40,10,.28);position:relative;overflow:hidden;display:flex;flex-direction:column;box-sizing:border-box}.cap{box-shadow:none!important;zoom:1!important}#src{position:absolute;left:-30000px;top:0;width:184mm;visibility:hidden}'
   + '.hd{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:.3mm solid #a8853f;padding-bottom:1.6mm;margin-bottom:4mm}.hd b{font-family:"Playfair Display",serif;font-style:italic;font-weight:500;font-size:10pt;color:#a8853f;letter-spacing:.08em}.hd span{font-family:"Gowun Batang",serif;font-size:9pt;color:#7d7364}.bd{flex:1;min-height:0;overflow:hidden}.ft{text-align:center;font-size:8pt;color:#9c5530;border-top:.2mm solid #e4d9c2;padding-top:1.6mm;margin-top:2mm}'
   + '.blk{margin-bottom:2.6mm}.bd .blk:last-child{margin-bottom:0}.sbar{background:#2a2118;color:#f3ead7;padding:1.6mm 3mm;border-radius:1mm;margin-bottom:2.4mm}.sbar b{font-family:"Gowun Batang",serif;font-size:11pt}.gt{display:flex;align-items:baseline;gap:3mm;border-bottom:.2mm solid #e4d9c2;padding-bottom:.6mm;margin-bottom:1.2mm}.gt b{font-family:"Gowun Batang",serif;font-size:10pt;color:#9c5530}.gt em{margin-left:auto;font-style:normal;font-size:7.6pt;color:#7d7364}'
   + '.grid{display:grid;grid-template-columns:repeat(12,1fr);gap:1mm}.cell{border:.25mm solid #e0d6bf;border-radius:1mm;padding:.5mm .6mm .7mm;text-align:center;line-height:1.2;background:#fff}.cell i{display:block;font-style:normal;font-size:6pt;color:#9a8f7c}.cell b{font-size:10pt;color:#9c5530;font-weight:700}.cell b.sm{font-size:7.4pt}.cell b{word-break:keep-all}.tl{columns:2;column-gap:7mm}'
   + '.tr{display:flex;gap:2mm;align-items:baseline;border-bottom:.2mm solid #eee3cc;padding:.9mm 0;font-size:8.6pt;line-height:1.45;break-inside:avoid}.tr .n{flex:none;width:8mm;font-weight:700;color:#9c5530}.tr .s{flex:none;width:23mm;font-size:6.2pt;color:#9a8f7c;line-height:1.25}.tr .a{flex:1;min-width:0}.tr .a p{margin:0}.tr .see{color:#aaa;font-size:7.6pt}';
  return '<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>오답노트 · 빠른 정답 (A4)</title>'
   + '<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/katex.min.css"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Gowun+Batang:wght@400;700&family=Noto+Sans+KR:wght@400;500;700&family=Playfair+Display:ital,wght@0,500;1,500&display=swap">'
   + '<script src="https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/katex.min.js">' + SC + '<script src="https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/contrib/auto-render.min.js">' + SC
   + '<script src="https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js">' + SC + '<script src="https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js">' + SC + '<style>' + css + '</style></head><body>'
   + '<div class="bar"><b>오답노트 · 빠른 정답 (A4)</b><span id="info"></span><input id="rng" type="text" placeholder="쪽 지정(비우면 전체) 예: 1-2"><button id="pdfBtn">PDF 저장 (A4)</button><button id="pngBtn" class="g">쪽별 이미지(PNG)</button><span class="hint">교사용 · 지금 교재의 문제 구성 그대로예요</span></div>'
   + '<div class="stage"></div><div id="src">' + blocks + '</div>'
   + '<script>window.PDF_W=210;window.PDF_H=297;window.PDFBASE="오답노트_빠른정답";' + SC + '<script>' + JSON.parse($('pdfjs').textContent) + SC + '<script>' + JSON.parse($('quickjs').textContent) + SC + '</body></html>';
 }
 $('bQuick').onclick = function () {
  var w = window.open(URL.createObjectURL(new Blob([quickDoc()], { type: 'text/html;charset=utf-8' })), '_blank');
  if (!w) alert('팝업이 막혔어요. 주소창 옆에서 팝업을 허용해 주세요.');
 };
 window.__quickDoc = quickDoc;

 $('bPpt').onclick = function () {
  var h = slideDoc(), w = window.open(URL.createObjectURL(new Blob([h], { type: 'text/html;charset=utf-8' })), '_blank');
  if (!w) alert('팝업이 막혔어요. 주소창 옆에서 팝업을 허용해 주세요.'); else stat('강의 PPT를 새 창으로 열었어요 (처음 열 때 30초~1분 걸려요)');
 };
 $('bPptSave').onclick = function () {
  var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([slideDoc()], { type: 'text/html;charset=utf-8' })); a.download = '오답노트_강의노트_PPT_' + new Date().toISOString().slice(0, 10) + '.html';
  document.body.appendChild(a); a.click(); a.remove(); stat('강의 PPT 파일을 내려받았어요');
 };

 /* ───────── 서버 ───────── */
 var SB = 'https://eqllmvfbcdtzercliicy.supabase.co/rest/v1/rpc/', SK = 'sb_publishable_OcoOR7ERpt8BFBLuQ2CoWw_lELDDCEV', tok = null, BOOKKEY = 'func_today_v1';
 try { tok = sessionStorage.getItem('book_tok'); } catch (e) { }
 function svlog(m) { $('svLog').textContent += m + '\n'; }
 async function rpc(fn, args) {
  var r; try { r = await fetch((window.BOOK_SB || SB) + fn, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: SK, Authorization: 'Bearer ' + SK }, body: JSON.stringify(args) }); } catch (e) { return { ok: false, error: '인터넷 연결을 확인해 주세요' }; }
  if (!r.ok) { var tx = ''; try { tx = await r.text(); } catch (e) { } return { ok: false, error: '서버 오류 ' + r.status + (r.status === 404 ? ' — 3_교재_서버저장.sql 을 아직 실행하지 않았어요' : ''), raw: tx.slice(0, 200) }; }
  try { return await r.json(); } catch (e) { return { ok: false, error: '서버 응답을 읽지 못했어요' }; }
 }
 function bookApi(action, args) { return rpc('ac_book', { p_action: action, p_token: tok, p_args: args || {} }); }
 function svState() { $('svSt').textContent = tok ? '연결됨' : '연결 안 됨'; }
 $('bSave').onclick = function () { $('sv').hidden = false; svState(); $('svLog').textContent = ''; };
 $('svLogin').onclick = async function () {
  var pw = $('svPw').value; if (!pw) { svlog('비밀번호를 입력해 주세요'); return; }
  var j = await rpc('ac_api', { p_action: 'login', p_token: null, p_args: { academy: 'ds', role: 'admin', password: pw } });
  $('svPw').value = '';
  if (j && j.ok) { tok = j.token; try { sessionStorage.setItem('book_tok', tok); } catch (e) { } svlog('연결됐어요'); } else svlog((j && j.error) || '연결하지 못했어요');
  svState();
 };
 function editedItems() {
  var out = [];
  Object.keys(S.ed).forEach(function (u) { var p = BY[u]; var e = S.ed[u]; if (!p || !p.h || e.stem == null) return; out.push({ h: p.h, stem: e.stem, ch: e.ch || null, k: p.k }); });
  return out;
 }
 $('svSave').onclick = async function () {
  if (!tok) { svlog('먼저 비밀번호로 [연결]을 눌러 주세요'); return; }
  harvest(); svlog('교재 배치 저장 중…');
  var j = await bookApi('book_save', { key: BOOKKEY, data: S });
  if (!j.ok) { svlog('저장 실패: ' + (j.error || '')); if (j.error && j.error.indexOf('다시 로그인') >= 0) { tok = null; svState(); } return; }
  svlog('교재 배치를 저장했어요 (' + (j.at || '') + ')');
  if ($('svProb').checked) {
   var items = editedItems(); if (!items.length) { svlog('고친 문제가 없어서 문제 원본은 그대로예요'); return; }
   var j2 = await bookApi('problem_update', { items: items });
   svlog(j2.ok ? ('고친 문제 ' + j2.updated + '개를 서버 원본에 반영했어요' + (j2.missing ? ' (서버에 없는 문제 ' + j2.missing + '개는 건너뜀 — db 폴더 SQL 실행 필요)' : '')) : ('문제 반영 실패: ' + (j2.error || '')));
  }
 };
 async function pushMission(kind) {
  if (!tok) { svlog('먼저 비밀번호로 [연결]을 눌러 주세요'); return; }
  harvest(); var items = [], noH = 0, name, short;
  if (kind === 'tb') {
   S.tb.filter(item).forEach(function (u) { var p = item(u); if (!p.h) noH++; items.push({ unit: p.sub || '교과서', sub: '함수', typ: '', src: srcOf(u), h: p.h || '', pts: 1 }); });
   name = '교과서 미션 : 함수'; short = '교과서';
  } else {
   S.mk.forEach(function (g) { g.uids.filter(item).forEach(function (u) { var p = item(u); if (!p.h) noH++; items.push({ unit: g.title, sub: g.sub, typ: g.title, src: srcOf(u), h: p.h || '', pts: p.pt || 3 }); }); });
   name = '모의 기출 : 함수 3점'; short = '기출';
  }
  if (!items.length) { svlog('올릴 문제가 없어요'); return; }
  var nm = prompt('미션 이름을 확인해 주세요 (' + items.length + '문항)', name); if (!nm) return;
  var ac = prompt('어느 학원 학생들이 볼까요?  ds = 대치에스플러스 / bd = 분당미래탐구', 'ds'); if (!ac) return; ac = ac.trim().toLowerCase();
  if (ac !== 'ds' && ac !== 'bd') { svlog('ds 또는 bd 로 적어 주세요'); return; }
  var args = { ac: ac, name: nm.trim(), short: short, date: new Date().toISOString().slice(0, 10), items: items };
  S.mid = S.mid || {}; if (S.mid[kind]) { if (!confirm('이미 올린 미션이 있어요. 이 미션을 지금 문제 구성으로 갱신할까요?\n(이미 채점했다면 문제 번호 순서가 바뀌면 정오표가 어긋나요)')) return; args.id = S.mid[kind]; }
  svlog('미션 올리는 중…');
  var j = await rpc('ac_mission', { p_action: 'create', p_token: tok, p_args: args });
  if (!j || !j.ok) { svlog('실패: ' + ((j && j.error) || '') + (j && j.error && j.error.indexOf('서버 오류') === 0 ? '\n(4_교과서미션_서버.sql 을 실행했는지 확인해 주세요)' : '')); return; }
  S.mid[kind] = j.id; save();
  svlog('"' + nm + '" 미션을 올렸어요 (' + items.length + '문항).' + (noH ? '\n※ 서버 문제 DB에 없는 문제 ' + noH + '개는 정오표만 되고 문제 내용은 안 보여요(직접 입력한 문제 등).' : '') + '\n이제 교과서미션.html 에서 ○✕를 입력하세요.');
 }
 $('msTb').onclick = function () { pushMission('tb'); };
 $('msMk').onclick = function () { pushMission('mk'); };
 $('svLoad').onclick = async function () {
  if (!tok) { svlog('먼저 비밀번호로 [연결]을 눌러 주세요'); return; }
  svlog('불러오는 중…'); var j = await bookApi('book_load', { key: BOOKKEY });
  if (!j.ok) { svlog('불러오기 실패: ' + (j.error || '')); return; }
  if (!j.data) { svlog('서버에 저장된 교재가 아직 없어요'); return; }
  if (!confirm('서버에 저장된 교재(' + (j.at || '') + ')로 바꿀까요? 지금 화면의 고침은 사라져요.')) return;
  snap(); S = j.data; EL = {}; TEL = {};
  var hs = {}; Object.keys(BY).forEach(function (u) { if (BY[u].h) hs[BY[u].h] = u; });
  var j2 = await bookApi('problems_get', { hashes: Object.keys(hs) });
  if (j2.ok && j2.items) {
   var n = 0; j2.items.forEach(function (it) { var u = hs[it.h]; if (!u || S.ed[u]) return; S.ed[u] = { stem: it.stem, src: BY[u].src }; if (it.ch) S.ed[u].ch = it.ch; n++; });
   if (n) svlog('서버에서 고쳐 둔 문제 ' + n + '개도 가져왔어요');
  }
  save(); await layout(); svlog('완료');
 };

 /* ───────── 시작 ───────── */
 document.execCommand('defaultParagraphSeparator', false, 'p');
 try { await document.fonts.ready; await Promise.all(['KaTeX_Main', 'KaTeX_Math', 'KaTeX_Size1', 'KaTeX_Size2', 'KaTeX_AMS'].map(function (f) { return document.fonts.load('16px ' + f); })); await document.fonts.load('italic 16px KaTeX_Math'); await document.fonts.load('italic 16px KaTeX_Main'); await document.fonts.ready; } catch (e) { }
 await new Promise(function (r) { setTimeout(r, 250); });
 await layout();
 await new Promise(function (r) { setTimeout(r, 400); });
 await layout();
 window.__done = true; window.__S = function () { return S; }; window.__layout = layout; window.__slideBody = slideBody; window.__slideDoc = slideDoc;
})();
