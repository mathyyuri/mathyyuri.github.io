/* 해설집 빈칸 채우기 — 동형 오답은 원장님 해설집의 그 문제 쪽을 그대로 띄우고, 네모를 눌러 써 넣어요.
   해설집 내용은 로그인 서버에서만 받아요(공개 저장소에는 없어요).
   BookFill.mount(상자, {round, css, html, fills, readonly, onChange}) → {total(), filled(), fills, toJpeg()}
   BookFill.parse(해설집 html 글, 파일 이름) → {round, css, qs:[{q, html}]}  (선생님이 올릴 때) */
(function () {
'use strict';
var SCOPED = {};

/* 해설집 CSS 를 '.hsbook' 안에서만 먹게 바꿔요 (교실 화면 모양이 흐트러지지 않게) */
function scopeCss(css) {
 css = String(css || '').replace(/\/\*[\s\S]*?\*\//g, '');
 var i = 0, n = css.length;
 function block() {              /* 지금 위치의 '{' 부터 짝 '}' 까지 */
  var d = 0, s = i, q = '';
  for (; i < n; i++) { var c = css[i]; if (q) { if (c === q && css[i - 1] !== '\\') q = ''; continue; } if (c === '"' || c === "'") q = c; else if (c === '{') d++; else if (c === '}') { d--; if (!d) { i++; break; } } }
  return css.slice(s, i);
 }
 function head() { var s = i, q = ''; for (; i < n; i++) { var c = css[i]; if (q) { if (c === q && css[i - 1] !== '\\') q = ''; continue; } if (c === '"' || c === "'") q = c; else if (c === '{' || c === ';' || c === '}') break; } return css.slice(s, i).trim(); }
 function sel(h) {
  return h.split(/,(?![^(]*\))/).map(function (x) {
   x = x.trim();
   if (/\[data-mode|body\.|\.cap\b|\.editing|\.edit-|toolbar/.test(x)) return '';
   if (x === ':root' || x === 'html' || x === 'body') return '.hsbook';
   x = x.replace(/^(html|body|:root)(?=[\s>])/, '');
   if (x === '*') return '.hsbook *';
   return '.hsbook ' + x.trim();
  }).filter(Boolean).join(',');
 }
 function rules(end) {
  var out = '';
  while (i < end) {
   var h = head();
   if (css[i] === ';') { i++; continue; }
   if (css[i] === '}') { i++; continue; }
   if (css[i] !== '{') break;
   var b = block();
   if (h[0] === '@') { if (/^@(font-face|keyframes|-webkit-keyframes)/.test(h)) out += h + b; continue; }   /* @media(인쇄·좁은 화면)·@page 는 뺌 */
   var s = sel(h); if (s) out += s + b + '\n';
  }
  return out;
 }
 return rules(n);
}

/* 화면용으로 덧입히는 모양 */
/* 해설집의 색·글꼴은 해설집 안의 스크립트가 정하므로, 기본 테마(네이비·골드·레드) 값을 여기에 적어 둬요 */
var CSS = '.hsbook{--navy:#1f3a6b;--navy2:#364e7b;--gold:#c79b63;--goldd:#7f633f;--gold1:#e3cdb1;--gold-t:#f8f3ec;--gold-l:#e9d7c1;--acc:#c4423a;--paper:#fff;--ink:#152849;--sub:#7e8aa6;--fh:"Noto Sans KR",sans-serif;--fb:"Noto Sans KR",sans-serif}'
 + '.hsbook{background:#fff;color:#1d1d1d;border-radius:12px;overflow:hidden;text-align:left;font-size:13.5px;-webkit-text-size-adjust:100%}'
 + '.hsbook .qb{margin:0 0 10px;width:auto;height:auto;page-break-inside:auto}.hsbook .qbody{display:flex;flex-direction:column;gap:2.2mm;padding:3mm}'
 + '.hsbook .qtop{flex-wrap:wrap}.hsbook .qleft{min-width:min(100%,260px)}.hsbook .fig{max-width:100%;margin:0 auto}'
 + '.hsbook .tr{flex-wrap:wrap}.hsbook .tc{flex:1 1 150px}.hsbook .tt{flex:2 1 190px}.hsbook .qh{flex-wrap:wrap}.hsbook .qd{margin-left:auto}'
 + '.hsbook .katex{font-size:1.04em}.hsbook .ln,.hsbook .tr,.hsbook .nt{overflow-wrap:anywhere}'
 + '.hsbook .flip{font-size:9px;margin-top:6px}'
 + '.hsbook .bl{cursor:pointer;line-height:1.7;margin:0 .18em;padding:0 .3em;min-width:var(--bw,3em);vertical-align:middle;-webkit-tap-highlight-color:transparent}'
 + '.hsbook .bl .bv{visibility:visible}'
 + '.hsbook .bl.empty{border:1.6px dashed #c9566a;background:#fff4d9;border-radius:6px;height:2em;display:inline-block}'
 + '.hsbook .bl.done{background:#eef4ff;border-bottom:1.6px solid #1d4ed8}'
 + '.hsbook .bl img.ink{display:inline-block;vertical-align:middle;max-width:100%;border:0;margin:0}'
 + '.hsbook .bl .tx{color:#1d4ed8;font-family:var(--hand,inherit);font-size:1.08em}'
 + '.hsbook.ro .bl{cursor:default}'
 + '.hsbook .chk label{cursor:pointer;padding:3px 2px}.hsbook .chk label.on{font-weight:700;color:#c4423a}.hsbook .chk label.on i{background:#c4423a;border-color:#c4423a}'
 + '.bk-need{height:10px;border-radius:6px;background:#eee3cb;overflow:hidden;margin-top:8px}.bk-need i{display:block;height:100%;width:0;background:#2f7d5b;transition:width .2s}'
 /* 빈칸 쓰기 창 */
 + '.bk-sheet{position:fixed;inset:0;z-index:90;background:rgba(20,26,45,.55);display:flex;align-items:flex-end;justify-content:center}'
 + '.bk-box{background:#fffdf8;width:100%;max-width:760px;max-height:96vh;overflow:auto;border-radius:18px 18px 0 0;padding:10px 12px calc(12px + env(safe-area-inset-bottom));box-shadow:0 -6px 24px rgba(0,0,0,.25)}'
 + '.bk-top{display:flex;align-items:center;gap:8px;margin-bottom:6px}.bk-top b{font-size:15px}.bk-top .sp{flex:1}'
 + '.bk-ctx{max-height:24vh;overflow:auto;border:1px solid #e6d8b8;border-radius:10px;padding:6px 10px;margin-bottom:8px;font-size:14px}.bk-ctx .ln,.bk-ctx .tr{margin:0}'
 + '.bk-ctx .bl.now{outline:3px solid #e4636f;outline-offset:1px;background:#ffe9ef}'
 + '.bk-box .pad{margin-top:6px}.bk-type{margin-top:8px}.bk-type input{width:100%;font-size:18px;padding:10px 12px;border:1.5px solid #c9a55d;border-radius:10px;font-family:inherit}'
 + '.bk-btns{display:flex;gap:8px;margin-top:10px;align-items:center}.bk-btns .sp{flex:1}';
var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);

function addCss(round, css) {
 var old = document.getElementById('bk-css');
 if (old && old.dataset.round === String(round)) return;
 if (old) old.remove();
 if (!SCOPED[round]) SCOPED[round] = scopeCss(css);
 var s = document.createElement('style'); s.id = 'bk-css'; s.dataset.round = String(round); s.textContent = SCOPED[round];
 /* 화면용 덧입히기(CSS)보다 앞에 둬야 화면용이 이겨요 */
 document.head.insertBefore(s, st);
}
function math(el) {
 if (window.renderMathInElement) renderMathInElement(el, { delimiters: [{ left: '$$', right: '$$', display: true }, { left: '$', right: '$', display: false }, { left: '\\(', right: '\\)', display: false }], throwOnError: false });
}
function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

/* 써 넣은 획 → 글씨 부분만 잘라낸 그림 */
function crop(strokes) {
 var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
 strokes.forEach(function (s) { s.p.forEach(function (p) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }); });
 x0 -= 8; y0 -= 8; x1 += 8; y1 += 8;
 var w = Math.max(40, x1 - x0), h = Math.max(90, y1 - y0), k = Math.min(1, 220 / h), c = document.createElement('canvas');
 c.width = Math.ceil(w * k); c.height = Math.ceil(h * k);
 var g = c.getContext('2d'); g.scale(k, k); g.translate(-x0, -(y0 - (h - (y1 - y0)) / 2));
 strokes.forEach(function (s) { window.strokeOne(g, s); });
 return { src: c.toDataURL('image/png'), em: Math.max(1.55, Math.min(3.6, h / 78)) };
}

function mount(el, o) {
 var ro = !!o.readonly, fills = o.fills || {};
 addCss(o.round, o.css);
 var book = document.createElement('div'); book.className = 'hsbook' + (ro ? ' ro' : '');
 book.innerHTML = o.html;
 book.querySelectorAll('.free,.more,.memo,script,style,link,iframe').forEach(function (x) { x.remove(); });
 book.querySelectorAll('*').forEach(function (x) { x.removeAttribute('contenteditable'); x.removeAttribute('id'); [].slice.call(x.attributes).forEach(function (a) { if (/^on/i.test(a.name)) x.removeAttribute(a.name); }); });
 var blanks = [].slice.call(book.querySelectorAll('.bl'));
 blanks.forEach(function (b, i) {
  b.classList.remove('rv'); if (!b.dataset.n) b.dataset.n = i + 1;
  var len = String(b.dataset.a || '').replace(/\\[a-zA-Z]+|[{}$^_\\ ]/g, '').length;
  b.style.setProperty('--bw', Math.max(3, Math.min(9, len * .6 + 1.6)) + 'em');
  b.innerHTML = '<span class="bv"></span>';
 });
 el.innerHTML = ''; el.appendChild(book);
 math(book);
 function key(b) { return b.dataset.n; }
 function paint(b) {
  var f = fills[key(b)], v = b.querySelector('.bv');
  b.classList.toggle('empty', !f); b.classList.toggle('done', !!f);
  if (!f) v.innerHTML = '';
  else if (f.t) v.innerHTML = '<span class="tx">' + esc(f.t) + '</span>';
  else { var c = crop(f.s); v.innerHTML = '<img class="ink" alt="쓴 글씨" src="' + c.src + '" style="height:' + c.em.toFixed(2) + 'em">'; }
 }
 blanks.forEach(paint);
 /* '틀렸다면 이유는?' 도 눌러서 하나 고를 수 있어요 (낸 그림에 함께 남아요) */
 var whys = [].slice.call(book.querySelectorAll('.chk label'));
 function paintWhy() { whys.forEach(function (l, i) { l.classList.toggle('on', fills.why === i); }); }
 paintWhy();
 if (!ro) whys.forEach(function (l, i) { l.onclick = function (e) { e.preventDefault(); if (fills.why === i) delete fills.why; else fills.why = i; paintWhy(); if (o.onChange) o.onChange(); }; });
 var api = {
  fills: fills,
  total: function () { return blanks.length; },
  filled: function () { return blanks.filter(function (b) { return fills[key(b)]; }).length; },
  toJpeg: toJpeg
 };
 if (!ro) blanks.forEach(function (b) { b.onclick = function (e) { e.preventDefault(); sheet(b); }; });

 function nextEmpty(from) {
  var i = blanks.indexOf(from);
  for (var k = 1; k <= blanks.length; k++) { var b = blanks[(i + k) % blanks.length]; if (!fills[key(b)] && b !== from) return b; }
  return null;
 }
 /* 빈칸 하나 쓰는 창 */
 function sheet(b) {
  var old = document.querySelector('.bk-sheet'); if (old) old.remove();
  var f = fills[key(b)] || {}, line = b.closest('.ln,.tr,.nt,.brief,.kc') || b.parentNode, typing = !!f.t;
  var w = document.createElement('div'); w.className = 'bk-sheet';
  w.innerHTML = '<div class="bk-box"><div class="bk-top"><b>빈칸 ' + esc(key(b)) + '</b><span class="muted sm">' + api.filled() + ' / ' + api.total() + ' 채움</span><span class="sp"></span><button class="btn gh sm3" type="button" id="bkType"></button><button class="btn gh sm3" type="button" id="bkX">닫기</button></div>'
   + '<div class="bk-ctx hsbook"></div>'
   + '<div id="bkPen">' + window.toolbar([['#1d4ed8', '파랑'], ['#1b2233', '검정']]) + '<div class="pad"><canvas id="bkCv"></canvas></div></div>'
   + '<div class="bk-type" id="bkText" hidden><input type="text" id="bkInput" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="여기에 글자·숫자로 써도 돼요"></div>'
   + '<div class="bk-btns"><button class="btn gh sm3" type="button" id="bkDel">이 칸 비우기</button><span class="sp"></span><button class="btn gh" type="button" id="bkOk">넣기</button><button class="btn rose" type="button" id="bkNext">넣고 다음 칸 ▶</button></div></div>';
  document.body.appendChild(w);
  var ctx = w.querySelector('.bk-ctx'), copy = line.cloneNode(true);
  ctx.appendChild(copy);
  var me = [].filter.call(copy.querySelectorAll('.bl'), function (x) { return x.dataset.n === b.dataset.n; })[0];
  if (me) me.classList.add('now');
  var pad = window.Pad(w.querySelector('#bkCv'), { W: 1000, H: 340, strokes: f.s ? JSON.parse(JSON.stringify(f.s)) : [], color: '#1d4ed8', width: 7, onChange: function () {} });
  window.bindTools(pad, 7);
  var input = w.querySelector('#bkInput'); input.value = f.t || '';
  function mode() {
   w.querySelector('#bkPen').hidden = typing; w.querySelector('#bkText').hidden = !typing;
   w.querySelector('#bkType').textContent = typing ? '✍️ 손으로 쓰기' : '⌨ 글자로 입력';
   if (typing) input.focus();
  }
  mode();
  w.querySelector('#bkType').onclick = function () { typing = !typing; mode(); };
  function save() {
   var t = input.value.trim();
   if (typing) { if (t) fills[key(b)] = { t: t.slice(0, 60) }; else delete fills[key(b)]; }
   else if (pad.strokes.length) fills[key(b)] = { s: pad.strokes.map(function (s) { return { c: s.c, w: s.w, p: s.p }; }) };
   else delete fills[key(b)];
   paint(b); if (o.onChange) o.onChange();
  }
  function close() { w.remove(); }
  w.querySelector('#bkX').onclick = function () { if (typing ? input.value.trim() !== (f.t || '') : pad.strokes.length !== (f.s || []).length) save(); close(); };
  w.querySelector('#bkDel').onclick = function () { delete fills[key(b)]; paint(b); if (o.onChange) o.onChange(); close(); };
  w.querySelector('#bkOk').onclick = function () { save(); close(); };
  w.querySelector('#bkNext').onclick = function () { save(); var nx = nextEmpty(b); close(); if (nx) { nx.scrollIntoView({ block: 'center' }); sheet(nx); } else if (window.toast) window.toast('빈칸을 모두 채웠어요!'); };
  input.onkeydown = function (e) { if (e.key === 'Enter') w.querySelector('#bkNext').click(); };
 }
 /* 채운 해설을 그림 한 장으로 (선생님이 이 위에 첨삭해요) */
 async function toJpeg() {
  if (!window.html2canvas) throw new Error('그림을 만드는 도구를 불러오지 못했어요. 새로 고침 해 주세요');
  if (document.fonts && document.fonts.ready) await document.fonts.ready;
  book.setAttribute('data-cap', '1');
  try {
   var cv = await window.html2canvas(book, {
    scale: 1.5, backgroundColor: '#ffffff', logging: false, windowWidth: 820,
    onclone: function (doc) { var x = doc.querySelector('[data-cap]'); if (x) { x.style.width = '700px'; x.style.maxWidth = 'none'; } }
   });
   return window.jpegUnder(cv, 2300000);
  } finally { book.removeAttribute('data-cap'); }
 }
 return api;
}

/* ── 선생님: 해설집 파일에서 문제별 쪽 뽑기 ── */
function parse(text, fileName) {
 var m = /공수내모\s*_?(\d+)회/.exec(String(fileName || '').normalize('NFC'));
 if (!m) throw new Error('파일 이름에서 회차(공수내모 N회)를 찾지 못했어요');
 var doc = new DOMParser().parseFromString(text, 'text/html');
 var css = [].map.call(doc.querySelectorAll('style'), function (s) { return s.textContent; }).join('\n');
 var by = {};
 doc.querySelectorAll('section.qb[data-q]').forEach(function (sec) {
  var c = sec.cloneNode(true);
  c.querySelectorAll('.free,.more,.memo,script,style').forEach(function (x) { x.remove(); });
  c.querySelectorAll('*').forEach(function (x) { x.removeAttribute('contenteditable'); x.removeAttribute('id'); });
  c.removeAttribute('id');
  var q = +sec.dataset.q; if (q > 0) by[q] = (by[q] || '') + c.outerHTML;
 });
 var qs = Object.keys(by).map(Number).sort(function (a, b) { return a - b; }).map(function (q) { return { q: q, html: by[q] }; });
 if (!qs.length) throw new Error('해설집에서 문제를 찾지 못했어요');
 return { round: +m[1], css: css, qs: qs };
}

window.BookFill = { mount: mount, parse: parse, scopeCss: scopeCss };
})();
