/* MEN BOOK 표지 · 뒤표지 (studentnote.html 의 디자인을 그대로 옮김) — 반별 색, 왼쪽 띠 위쪽의 세로 이름, 뒤표지 그림을 반 색으로 다시 칠하기
   사용: MB.themeFor(academy, cls) → MB.css(theme) · MB.coverHtml(info) · await MB.backHtml(theme) */
(function () {
 'use strict';
 // 반(기수+반 이름)별 색 — S · S+ · 3기는 원래 값 그대로, A · A+ 는 새로 정했어요 (없는 반은 S 색)
 var CLASS_THEMES = {
  'S': { cream: '#FBF3E7', cream2: '#F4ECDD', navy: '#0F325D', teal: '#5FB5A3', tealDeep: '#3E8F79', orange: '#E6977D', citebar: '#CFE3E0' },
  'S+': { cream: '#FBF3E7', cream2: '#F5E8DC', navy: '#5C1F3D', teal: '#C9A15A', tealDeep: '#A67F3D', orange: '#B23A3A', citebar: '#F0DEC4' },
  'A+': { cream: '#F7F4E8', cream2: '#EFEBD9', navy: '#1F4D3A', teal: '#8DB36B', tealDeep: '#5E8A3F', orange: '#D9A441', citebar: '#DCE7CF' },
  'A': { cream: '#F8F1EA', cream2: '#F1E6DB', navy: '#5A3A24', teal: '#C98F5A', tealDeep: '#A06A38', orange: '#C9633F', citebar: '#EBD9C6' },
 // 공수내모(분당미래탐구 S-DAY): 성적표·해설집과 같은 짙은 숲 초록 + 금빛 올리브
 '공수내모': { cream: '#F6F2E4', cream2: '#EEE8D4', navy: '#2F4A3C', teal: '#9A8450', tealDeep: '#7C6B3A', orange: '#C4602A', citebar: '#E4DCC6', gsm: 1 }
 };
 var REF = CLASS_THEMES['S'];            // 뒤표지 원본 그림이 만들어진 기준 색(S반)
 function key(cls) { return String(cls || '').replace(/\s+/g, '').replace(/반$/, ''); }
 function themeFor(ac, cls) { return CLASS_THEMES[key(cls)] || CLASS_THEMES['S']; }

 var MB_STEP_ICONS = {
  analyze: '<svg viewBox="0 0 24 24" width="20" height="20"><circle cx="10" cy="10" r="7" fill="none" stroke="currentColor" stroke-width="1.6"/><line x1="15.2" y1="15.2" x2="21" y2="21" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
  understand: '<svg viewBox="0 0 24 24" width="20" height="20"><path d="M12 3l2.5 2.5L17 3l2 2-2.5 2.5L19 10l-2 2-2.5-2.5L12 12l-2.5-2.5L7 12l-2-2 2.5-2.5L5 5l2-2 2.5 2.5L12 3z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/></svg>',
  correct: '<svg viewBox="0 0 24 24" width="20" height="20"><rect x="5" y="4" width="14" height="17" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.6"/><line x1="8" y1="9" x2="16" y2="9" stroke="currentColor" stroke-width="1.4"/><line x1="8" y1="13" x2="16" y2="13" stroke="currentColor" stroke-width="1.4"/><line x1="8" y1="17" x2="13" y2="17" stroke="currentColor" stroke-width="1.4"/></svg>',
  grow: '<svg viewBox="0 0 24 24" width="20" height="20"><polyline points="4,18 10,11 14,15 21,6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><polyline points="15,6 21,6 21,12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'
};
 var COVER_CSS = `/* ---- 표지 ---- */
.coverSide{position:absolute;left:0;top:0;bottom:0;width:16mm;background:var(--mb-navy);display:flex;flex-direction:column;align-items:center;padding:14mm 0}
.coverSideText{writing-mode:vertical-rl;text-orientation:upright;letter-spacing:.2em;font-family:var(--kserif);font-weight:700;font-size:14px;color:#fff}
.coverSideDiv{width:6mm;height:1px;background:var(--mb-teal);margin:6mm 0}
.coverSideRound{font-family:var(--kserif);font-weight:900;font-size:16px;color:#fff}
.coverBadge{position:absolute;top:20mm;right:16mm;width:24mm;height:24mm;border:1.4px solid var(--mb-teal);border-radius:50%;display:flex;align-items:center;justify-content:center;text-align:center;font-family:var(--kserif);font-weight:800;font-size:11px;color:var(--mb-teal);line-height:1.3}
.coverMain{position:absolute;left:16mm;right:16mm;top:0;bottom:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}
/* "9월부터 중간고사 대비 시즌" 표시 — 원장님 요청으로 표지에 추가. 다른
   페이지들의 eyebrow 라벨(작게, 자간 넓게, 포인트색)과 같은 결. */
.coverEyebrow{font-size:11px;letter-spacing:.32em;font-weight:700;color:var(--mb-teal-deep);margin-bottom:6mm}
.coverWordmark{font-family:var(--kserif);font-weight:900;font-size:78px;line-height:1.05;letter-spacing:.02em}
.coverSub{font-family:var(--kserif);font-weight:700;font-size:15px;color:var(--mb-navy);margin-top:6mm}
.coverTagline{font-size:13px;color:rgba(26,26,26,.6);margin-top:4mm;font-style:italic}
.coverSteps{display:flex;align-items:center;gap:4mm;margin-top:16mm}
.cStep{display:flex;flex-direction:column;align-items:center;gap:2mm}
.cStepIcon{width:11mm;height:11mm;border-radius:50%;background:var(--mb-teal-deep);color:#fff;display:flex;align-items:center;justify-content:center}
.cStepLabel{font-size:9px;font-weight:700;letter-spacing:.06em;color:var(--mb-navy)}
.cStepLabel small{display:block;font-size:8px;font-weight:500;color:rgba(26,26,26,.55)}
.cArrow{color:var(--mb-teal);font-size:16px;font-weight:700}
.coverSign{position:absolute;right:0;bottom:16mm;text-align:right}
.signScript{display:block;font-family:'Noto Serif KR',serif;font-style:italic;font-size:18px;color:var(--mb-navy)}
.coverSign small{font-size:9px;letter-spacing:.1em;color:rgba(26,26,26,.55)}
.coverBar{position:absolute;left:0;right:0;bottom:0;height:5mm;background:linear-gradient(90deg,var(--mb-teal),var(--mb-navy))}

/* ---- 오답현황 ---- */
/* 32문항 기준 A4 한 장(297mm)에 반드시 들어가도록 여백/글자/행간을
   compact하게 조정 — 표 행 하나당 높이를 최대한 줄이는 게 핵심. */
.sumWrap{padding:12mm 14mm}
.sumBanner{display:flex;align-items:center;border:1px solid var(--mb-navy);padding:3mm 5mm;background:#fff}
.sumBannerIcon{font-size:17px;color:var(--mb-teal-deep);margin-right:3mm}
.sumBannerMid{flex:1;text-align:center}
.sumBannerTitle{font-family:var(--kserif);font-weight:900;font-size:18px}
.sumBannerSub{font-size:8.5px;letter-spacing:.08em;color:rgba(26,26,26,.55)}
.sumBannerYear{font-size:9.5px;font-weight:700;color:rgba(26,26,26,.5)}
.sumVol{position:absolute;top:12mm;right:14mm;background:var(--mb-orange);color:#fff;font-family:var(--kserif);font-weight:800;font-size:10px;padding:1.5mm 4mm;text-align:center}
.sumCredit{text-align:center;font-size:8.5px;letter-spacing:.06em;color:rgba(26,26,26,.5);margin:2mm 0 4mm}
.sumTitle{font-family:var(--kserif);font-weight:900;font-size:14px;margin:0 0 3mm}
table.sumTbl{width:100%;border-collapse:collapse;font-size:9px}
table.sumTbl th{background:var(--mb-navy);color:#fff;font-weight:700;padding:1.3mm;text-align:center}
table.sumTbl td{padding:0.9mm;text-align:center;border-bottom:1px solid var(--mb-line)}
table.sumTbl tr:nth-child(even) td{background:rgba(95,181,163,.08)}
.sumSubTitle{font-family:var(--kserif);font-weight:900;font-size:11px;color:var(--mb-navy);margin:5mm 0 2mm}
.sumSubTitle small{font-family:var(--sans);font-weight:500;font-size:8px;color:rgba(26,26,26,.5)}
.statChart{display:flex;flex-direction:column;gap:1.3mm}
.statBarRow{display:flex;align-items:center;gap:2mm}
.statBarLabel{flex:0 0 20mm;font-size:8px;text-align:right;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.statUnitLabel{flex-basis:26mm;text-align:left}
.statBarWrap{flex:1 1 auto;position:relative;background:rgba(26,26,26,.08);border-radius:2px;height:3.4mm}
.statBar{position:absolute;left:0;top:0;bottom:0;background:var(--mb-teal-deep);border-radius:2px}
.statBarUnit{background:var(--mb-orange)}
.statBarBatch{background:var(--mb-navy)}
.statBarNote{background:var(--mb-orange)}
.statBarPct{flex:0 0 34mm;font-size:8px;font-weight:700;white-space:nowrap}
.statBarPct small{font-weight:500;color:rgba(26,26,26,.55)}
.statEmpty{font-size:9px;color:rgba(26,26,26,.5)}
.lvb{display:inline-block;min-width:6mm;padding:0 1.4mm;border-radius:2mm;color:#fff;font-weight:700;font-size:8px;line-height:1.5}
table.sumTbl.g{table-layout:fixed}table.sumTbl.g td{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
tr.sumOrig td{background:rgba(154,132,80,.14)!important}.sumTagO{color:#fff;background:#7C6B3A;border-radius:1.4mm;padding:0 1.4mm;font-size:7.5px}.sumTagD{color:#fff;background:#2F4A3C;border-radius:1.4mm;padding:0 1.4mm;font-size:7.5px}
table.gsmMx{font-size:9px}table.gsmMx td,table.gsmMx th{padding:.9mm 1.4mm}
.gsmMine{font-size:9.5px;line-height:1.7;background:rgba(47,74,60,.07);border-left:1.2mm solid var(--mb-navy);padding:2mm 3.4mm;margin:0 0 2mm}

`;
 // 공수내모 새 표지: 앞표지에 번호별 첨삭 체크표(선생님이 ○ ✕ △ 표시)와 선생님 평가 칸
 var GCV_CSS = `
.gcv{position:absolute;left:16mm;right:0;top:0;bottom:5mm;padding:12mm 13mm 8mm 12mm;display:flex;flex-direction:column;box-sizing:border-box}
.gcvTop{display:flex;align-items:flex-end;justify-content:space-between;border-bottom:.5mm solid var(--mb-navy);padding-bottom:3mm}
.gcvEye{font-size:9.5px;letter-spacing:.28em;font-weight:700;color:var(--mb-teal-deep);margin-bottom:1.6mm}
.gcvWord{font-family:var(--kserif);font-weight:900;font-size:46px;line-height:1;letter-spacing:.02em}
.gcvSub{font-family:var(--kserif);font-weight:700;font-size:11px;color:var(--mb-navy);margin-top:1.6mm}
.gcvBadge{width:23mm;height:23mm;border:1.4px solid var(--mb-teal);border-radius:50%;display:flex;align-items:center;justify-content:center;text-align:center;font-family:var(--kserif);font-weight:800;font-size:10.5px;color:var(--mb-teal-deep);line-height:1.3}
.gcvName{font-family:var(--kserif);font-weight:900;font-size:19px;color:var(--mb-navy);margin:4mm 0 3mm}
.gcvName span{color:var(--mb-teal-deep)}
.gcvSec{display:flex;align-items:baseline;gap:3mm;margin:0 0 2mm}
.gcvSec b{font-family:var(--kserif);font-weight:900;font-size:12px;color:var(--mb-navy)}
.gcvSec em{font-style:normal;font-size:8px;letter-spacing:.18em;font-weight:700;color:var(--mb-teal-deep)}
.gcvLeg{margin-left:auto;font-size:8px;color:rgba(26,26,26,.62)}
.gcvLeg i{font-style:normal;font-weight:800;color:var(--mb-navy)}
.ckgrid{display:grid;gap:1.2mm}
.ckc{position:relative;border:.25mm solid var(--mb-navy);background:#fff;border-radius:1.2mm;cursor:pointer;display:flex;align-items:center;justify-content:center;overflow:hidden}
.ckc .ckn{position:absolute;left:1mm;top:.5mm;font-style:normal;font-weight:800;font-size:7.5px;color:var(--mb-navy)}
.ckc .ckt{position:absolute;right:1mm;top:.6mm;font-size:6.5px;font-weight:700;color:#fff;background:var(--mb-teal-deep);border-radius:.8mm;padding:0 .9mm;line-height:1.35}
.ckc .ckt.t1{background:#2F4A3C}.ckc .ckt.t2{background:#7C6B3A}.ckc .ckt.t3{background:#a63d40}.ckc .ckt.t4{background:#3a2a2a}
.ckc .ckm{font-size:20px;font-weight:900;line-height:1;margin-top:2mm;font-family:'Noto Sans KR',sans-serif}
.ckc .ckm[data-m=o]{color:#2e7d4f}.ckc .ckm[data-m=x]{color:#c0392b}.ckc .ckm[data-m=t]{color:#b8863a}
.ckTally{display:flex;gap:5mm;font-size:8.5px;color:rgba(26,26,26,.7);margin:2mm 0 0}
.ckTally b{color:var(--mb-navy);font-size:10px}
.gcvCm{margin-top:4mm;flex:1 1 auto;display:flex;flex-direction:column;min-height:62mm}
.gcvCmBox{border:.35mm solid var(--mb-navy);background:#fff;border-radius:1.5mm;padding:1mm 4mm 1mm;flex:1 1 auto;min-height:46mm;outline:none;font-size:10.5px;line-height:8mm;color:#222;background-image:repeating-linear-gradient(to bottom,transparent 0,transparent calc(8mm - .25mm),rgba(47,74,60,.28) calc(8mm - .25mm),rgba(47,74,60,.28) 8mm);background-position:0 .9mm;overflow:hidden}
.gcvSign{display:flex;justify-content:flex-end;gap:8mm;font-size:8.5px;color:rgba(26,26,26,.6);margin-top:2mm}
.gcvSign span{display:inline-block;min-width:34mm;border-bottom:.25mm solid rgba(26,26,26,.5);text-align:center;padding-bottom:.4mm}
`;
 // 안쪽 쪽 CSS(note_style.css)의 갈색·금색 포인트를 공수내모 색으로 (다른 반은 그대로)
 function recolor(cssText, t) {
  if (!t || !t.gsm) return cssText;
  var map = { '#9c5530': t.navy, '#c79b63': t.teal, '#c9a55d': t.teal, '#a8853f': t.teal, '#b8863a': t.teal, '#7a4a1c': t.tealDeep, '#f3e9d2': '#ece8d6', '#f7f1e3': t.cream };
  return String(cssText).replace(/#[0-9a-fA-F]{6}\b/g, function (m) { var k = m.toLowerCase(); return map[k] || m; });
 }
 function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
 function css(t) {
  return ':root{--mb-cream:' + t.cream + ';--mb-cream2:' + t.cream2 + ';--mb-navy:' + t.navy + ';--mb-teal:' + t.teal + ';--mb-teal-deep:' + t.tealDeep + ';--mb-orange:' + t.orange + ';--mb-citebar:' + t.citebar + ';--mb-ink:#1A1A1A;--mb-line:#E3D9C8;--kserif:"Noto Serif KR",serif;--sans:"Noto Sans KR",sans-serif}'
   + '.men{color:var(--mb-teal);font-weight:900}.book{color:var(--mb-navy);font-weight:900}'
   + '.pg.mbcover{padding:0!important;background:var(--mb-cream2)!important}.pg.mbback{padding:0!important;background:var(--mb-cream)!important}'
   + '.mbBackcoverImg{position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover}'
   + '.pg.mbsum{padding:0!important;background:var(--mb-cream)!important}.pg.mbsum.odd{background:var(--mb-cream2)!important}'
   + ".pg.mbsum.even::before{content:'';position:absolute;left:0;top:0;bottom:0;width:3mm;background:linear-gradient(180deg,var(--mb-teal),var(--mb-navy))}"
   + ".pg.mbsum.odd::before{content:'';position:absolute;right:0;top:0;bottom:0;width:3mm;background:linear-gradient(180deg,var(--mb-navy),var(--mb-teal))}"
   + COVER_CSS + GCV_CSS;
 }
 // info: { side: '대치수학2기 S반 이름', round: '01', eyebrow, sub }
 function ckTag(c) { return c === '서' ? 't3' : c === '원' ? 't2' : c === '킬' ? 't4' : 't1'; }
 function gsmCoverHtml(info) {
  var cells = info.cells || [], N = cells.length, cols = N <= 30 ? 6 : N <= 60 ? 8 : 10, rows = Math.max(1, Math.ceil(N / cols)), ckh = Math.max(9, Math.min(21, Math.floor(118 / rows)));
  var grid = cells.map(function (c) { return '<div class="ckc" data-u="' + esc(c.u) + '" title="누를 때마다 ○ → ✕ → △ → 빈칸"><i class="ckn">' + c.n + '</i>' + (c.t ? '<span class="ckt ' + ckTag(c.t) + '">' + esc(c.t) + '</span>' : '') + '<b class="ckm" data-m=""></b></div>'; }).join('');
  return '<div class="coverSide"><div class="coverSideText ed">' + esc(info.side) + '</div><div class="coverSideDiv"></div><div class="coverSideRound ed">' + esc(info.round) + '</div></div>'
   + '<div class="gcv"><div class="gcvTop"><div><div class="gcvEye ed">' + esc(info.eyebrow) + '</div><div class="gcvWord"><span class="men">MEN</span> <span class="book">BOOK</span></div><div class="gcvSub ed">' + esc(info.sub || '— Math Error Notebook —') + '</div></div><div class="gcvBadge">공수내모<br>MEN BOOK</div></div>'
   + '<div class="gcvName"><span class="ed">' + esc(info.name || '') + '</span> 의 <span class="ed">' + esc(String(parseInt(info.round, 10) || info.round)) + '</span>번째 오답노트</div>'
   + '<div class="gcvSec"><b>첨삭 체크표</b><em>TEACHER CHECK</em><span class="gcvLeg"><i>○</i> 맞힘 &nbsp;<i>✕</i> 틀림 &nbsp;<i>△</i> 틀렸다가 고쳐서 맞힘 &nbsp;<span class="ui">· 칸을 누르면 ○ → ✕ → △ → 빈칸</span></span></div>'
   + '<div class="ckgrid" style="grid-template-columns:repeat(' + cols + ',1fr);grid-auto-rows:' + ckh + 'mm">' + grid + '</div>'
   + '<div class="ckTally"></div>'
   + '<div class="gcvCm"><div class="gcvSec"><b>선생님 평가</b><em>TEACHER\'S COMMENT</em></div><div class="gcvCmBox ed"></div><div class="gcvSign"><div>확인 날짜 <span class="ed"></span></div><div>선생님 <span class="ed"></span></div></div></div></div><div class="coverBar"></div>';
 }
 function coverHtml(info) {
  if (info.gsm && info.cells) return gsmCoverHtml(info);
  return '<div class="coverSide"><div class="coverSideText ed">' + esc(info.side) + '</div><div class="coverSideDiv"></div><div class="coverSideRound ed">' + esc(info.round) + '</div></div>'
   + '<div class="coverBadge">MEN<br>BOOK</div>'
   + '<div class="coverMain"><div class="coverEyebrow ed">' + esc(info.eyebrow) + '</div>'
   + '<div class="coverWordmark"><span class="men">MEN</span><br><span class="book">BOOK</span></div>'
   + '<div class="coverSub ed">' + esc(info.sub || '— Math Error Notebook —') + '</div>'
   + '<div class="coverTagline">&ldquo;Mistakes Become Mastery.&rdquo;</div>'
   + '<div class="coverSteps">'
   + '<div class="cStep"><div class="cStepIcon">' + MB_STEP_ICONS.analyze + '</div><div class="cStepLabel">ANALYZE<small>분석</small></div></div><div class="cArrow">›</div>'
   + '<div class="cStep"><div class="cStepIcon">' + MB_STEP_ICONS.understand + '</div><div class="cStepLabel">UNDERSTAND<small>이해</small></div></div><div class="cArrow">›</div>'
   + '<div class="cStep"><div class="cStepIcon">' + MB_STEP_ICONS.correct + '</div><div class="cStepLabel">CORRECT<small>교정</small></div></div><div class="cArrow">›</div>'
   + '<div class="cStep"><div class="cStepIcon">' + MB_STEP_ICONS.grow + '</div><div class="cStepLabel">GROW<small>성장</small></div></div></div>'
   + '<div class="coverSign"><span class="signScript">Mathy Yuri</span><small>MATHY YURI</small></div></div><div class="coverBar"></div>';
 }
 function hex(h) { var m = h.replace('#', '').match(/.{2}/g).map(function (x) { return parseInt(x, 16); }); return { r: m[0], g: m[1], b: m[2] }; }
 // 뒤표지 그림의 크림색 배경을 반 색으로 맞바꿔서 새로 그린다 (픽셀마다 목표색/기준색 비율을 곱함)
 function tintBack(t, url, erase) {
  return new Promise(function (resolve) {
   var ref = hex(REF.cream), tg = hex(t.cream), ratio = { r: tg.r / ref.r, g: tg.g / ref.g, b: tg.b / ref.b };
   var img = new Image();
   img.onload = function () {
    var c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
    var x = c.getContext('2d'); x.drawImage(img, 0, 0);
    if (erase) {                                                     // 그림에 박혀 있던 아래쪽 학원 이름·주소 글씨를 배경색으로 지워요 (새 글씨는 HTML 로 얹어요)
     var sp = x.getImageData(30, Math.round(c.height * 0.86), 1, 1).data;
     x.fillStyle = 'rgb(' + sp[0] + ',' + sp[1] + ',' + sp[2] + ')'; x.fillRect(0, Math.round(c.height * 0.8), c.width, Math.round(c.height * 0.185));
    }
    var f = x.getImageData(0, 0, c.width, c.height), d = f.data;
    for (var i = 0; i < d.length; i += 4) { d[i] = Math.min(255, d[i] * ratio.r); d[i + 1] = Math.min(255, d[i + 1] * ratio.g); d[i + 2] = Math.min(255, d[i + 2] * ratio.b); }
    x.putImageData(f, 0, 0); resolve(c.toDataURL('image/jpeg', 0.92));
   };
   img.onerror = function () { resolve(url); };
   img.src = url;
  });
 }
 /* 뒤표지 아래 안내 — 주소가 바뀌면 여기만 고치면 돼요 (QR 은 mathyyuri.com 주소로 만든 그림이라, 사이트 주소가 바뀌면 QR 도 다시 만들어야 해요) */
 var BACK_INFO = { site: 'mathyyuri.com', ig: '@mathy.yuri', th: '@mathy.yuri' };
 var QR_SITE = '<svg viewBox="0 0 25 25" style="width:100%;height:100%;display:block;shape-rendering:crispEdges"><path stroke="currentColor" d="M0 0.5h7m2 0h3m1 0h4m1 0h7m-25 1h1m5 0h1m1 0h1m1 0h2m2 0h3m1 0h1m5 0h1m-25 1h1m1 0h3m1 0h1m4 0h2m1 0h1m1 0h1m1 0h1m1 0h3m1 0h1m-25 1h1m1 0h3m1 0h1m2 0h3m2 0h1m3 0h1m1 0h3m1 0h1m-25 1h1m1 0h3m1 0h1m1 0h2m1 0h2m1 0h2m2 0h1m1 0h3m1 0h1m-25 1h1m5 0h1m2 0h1m1 0h1m3 0h1m2 0h1m5 0h1m-25 1h7m1 0h1m1 0h1m1 0h1m1 0h1m1 0h1m1 0h7m-16 1h1m1 0h1m1 0h2m-15 1h1m1 0h1m1 0h1m1 0h1m2 0h1m3 0h1m6 0h1m2 0h1m-22 1h3m3 0h2m6 0h3m5 0h1m-24 1h2m2 0h3m1 0h2m1 0h2m4 0h3m1 0h3m-20 1h1m1 0h1m1 0h8m3 0h1m2 0h1m-24 1h3m3 0h1m6 0h1m3 0h2m2 0h1m1 0h2m-24 1h1m6 0h2m1 0h1m4 0h1m1 0h1m2 0h1m2 0h1m-25 1h1m3 0h3m1 0h1m8 0h3m2 0h3m-24 1h1m1 0h1m3 0h2m2 0h1m1 0h3m1 0h1m2 0h1m2 0h1m-24 1h1m3 0h3m3 0h1m1 0h1m1 0h8m-14 1h2m1 0h3m2 0h1m3 0h2m1 0h2m-25 1h7m4 0h2m1 0h3m1 0h1m1 0h2m1 0h2m-25 1h1m5 0h1m2 0h1m2 0h2m2 0h1m3 0h2m-22 1h1m1 0h3m1 0h1m1 0h1m2 0h1m2 0h1m1 0h6m1 0h2m-25 1h1m1 0h3m1 0h1m2 0h1m1 0h1m7 0h4m-23 1h1m1 0h3m1 0h1m1 0h2m3 0h1m6 0h1m3 0h1m-25 1h1m5 0h1m4 0h1m4 0h3m1 0h2m1 0h1m-24 1h7m1 0h2m2 0h1m2 0h2m1 0h2m3 0h2"/></svg>';
 /* o = { academy: '분당미래탐구' | 'DAECHI S+ ACADEMY' } 를 주면 아래쪽 학원 이름·인스타·스레드·QR 을 새로 써요. 안 주면 예전 그림 그대로 */
 async function backHtml(t, url, o) {
  var src = await tintBack(t, url || 'notemaker/menbook_back.jpg', !!o);
  var img = '<img class="mbBackcoverImg" src="' + src + '" alt="MEN BOOK">'; if (!o) return img;
  var F = 'font-family:\'Noto Sans KR\',\'Malgun Gothic\',sans-serif;', NV = t.navy, TL = t.tealDeep || t.teal, bd = /[가-힣]/.test(o.academy);
  var lab = function (a, b) { return '<div style="display:flex;gap:2.4mm;align-items:baseline;justify-content:flex-end"><span style="font-size:8pt;letter-spacing:.06em;color:' + TL + '">' + a + '</span><span style="font-size:10.5pt;font-weight:700;color:' + NV + '">' + b + '</span></div>'; };
  return img
   + '<div style="position:absolute;left:0;right:0;top:243mm;text-align:center;' + F + 'color:' + NV + '"><div style="font-weight:800;font-size:15pt;letter-spacing:.02em">MATHY YURI</div><div style="font-size:' + (bd ? '15pt' : '13pt') + ';margin-top:1.6mm;font-weight:500;letter-spacing:' + (bd ? '.12em' : '.03em') + '">' + o.academy + '</div></div>'
   + '<div style="position:absolute;left:16mm;right:16mm;top:263mm;border-top:.35mm solid ' + t.teal + '"></div>'
   + '<div style="position:absolute;left:16mm;right:16mm;top:267mm;height:24mm;display:flex;align-items:center;justify-content:space-between;' + F + '">'
   + '<div style="font-size:10pt;letter-spacing:.04em;color:' + TL + '">Learn. Correct. Conquer. &nbsp;✦</div>'
   + '<div style="display:flex;align-items:center;gap:5mm"><div style="display:flex;flex-direction:column;gap:1.4mm;align-items:flex-end">' + lab('Instagram', BACK_INFO.ig) + lab('Threads', BACK_INFO.th) + lab('Web', BACK_INFO.site) + '</div>'
   + '<div style="width:22mm;height:22mm;color:' + NV + '">' + QR_SITE + '</div></div></div>';
 }
 function banner(info) {
  var name = info.name, credit = info.gsm ? 'MATHY YURI &nbsp;|&nbsp; 분당미래탐구 · 공수내모' : 'MATHY YURI &nbsp;|&nbsp; DAECHI S+ ACADEMY';
  return '<div class="sumBanner"><div class="sumBannerIcon">◎</div><div class="sumBannerMid"><div class="sumBannerTitle"><span class="men">MEN</span> <span class="book">BOOK</span></div><div class="sumBannerSub">Math Error Note Book</div></div><div class="sumBannerYear">' + new Date().getFullYear() + '</div></div>'
   + '<div class="sumVol ed">VOL. ' + esc(name) + '</div><div class="sumCredit">' + credit + '</div>';
 }
 // 오답현황: rows = [{n, mission, num, round, hist}]  (예전 MEN BOOK 2쪽: 순번 · 미션 · 문제번호 · 차시도 · 정오기록)
 var LVCOL = { '하': '#6b7a5e', '중': '#a8904f', '상': '#a63d40', '킬러': '#3a2a2a' };
 function lvBadge(l) { return l ? '<span class="lvb" style="background:' + (LVCOL[l] || '#888') + '">' + esc(l) + '</span>' : '<span style="color:#aaa">–</span>'; }
 function summaryHtml(info, rows, part, parts) {
  var ttl = '<h1 class="sumTitle ed">' + esc(info.name) + '의 ' + info.round + '번째 오답노트 현황' + (parts > 1 ? ' <small style="font-weight:500;font-size:10px">(' + part + '/' + parts + ')</small>' : '') + '</h1>';
  var note = '<div class="sumCredit" style="margin-top:3mm;text-align:left">※ 차시도 = 이 문제를 몇 번째 푸는지 (예: 2차시도 = 처음 틀린 뒤 두 번째로 푸는 것) · 정오기록 O 맞음 · X 틀림 · T 고쳐서 맞힘' + (info.gsm ? ' · 난이도 하·중·상은 공수내모 시험 기준(원본·킬러는 반 정답률로 정함)' : '') + '</div>';
  if (info.gsm) {
   var trg = rows.map(function (r) { return '<tr' + (r.u ? ' data-u="' + r.u + '"' : '') + (r.pr === 'b' ? ' class="sumOrig"' : '') + '><td>' + r.n + '</td><td style="text-align:left">' + (r.pr === 'b' ? '<b class="sumTagO">원본</b> ' : r.pr === 'a' ? '<b class="sumTagD">' + esc(r.pl || '동형') + '</b> ' : '') + (r.es && r.pr !== 'b' ? '<b class="sumTagD" style="background:#a63d40">서술형</b> ' : '') + esc(r.mission) + '</td><td>' + esc(r.num) + (r.num ? '번' : '') + '</td><td style="text-align:left">' + esc(r.unit || '') + '</td><td>' + lvBadge(r.lv) + '</td><td>' + r.round + '차</td><td style="text-align:left">' + esc(r.hist) + '</td></tr>'; }).join('');
   return '<div class="sumWrap">' + banner(info) + ttl
    + '<table class="sumTbl g"><colgroup><col style="width:9mm"><col><col style="width:13mm"><col style="width:27mm"><col style="width:12mm"><col style="width:11mm"><col style="width:31mm"></colgroup><thead><tr><th>순번</th><th>교재(미션)</th><th>번호</th><th>단원</th><th>난이도</th><th>시도</th><th>정오기록</th></tr></thead><tbody>' + trg + '</tbody></table>' + note + '</div>';
  }
  var tr = rows.map(function (r) { return '<tr' + (r.u ? ' data-u="' + r.u + '"' : '') + '><td>' + r.n + '</td><td style="text-align:left">' + esc(r.mission) + '</td><td>' + (r.num ? esc(r.num) + '번' : '') + '</td><td>' + r.round + '차시도</td><td style="text-align:left">' + esc(r.hist) + '</td></tr>'; }).join('');
  return '<div class="sumWrap">' + banner(info) + ttl
   + '<table class="sumTbl"><thead><tr><th style="width:9mm">순번</th><th>교재(미션)</th><th style="width:16mm">문제번호</th><th style="width:18mm">차시도</th><th style="width:62mm">정오기록</th></tr></thead><tbody>' + tr + '</tbody></table>' + note + '</div>';
 }
 function bars(list, cls, labelCls) {
  return list.length ? list.map(function (b) {
   return '<div class="statBarRow"><span class="statBarLabel ' + (labelCls || '') + '">' + esc(b.label) + '</span><div class="statBarWrap"><div class="statBar ' + (cls || '') + '" style="width:' + (b.pct == null ? 0 : b.pct) + '%"></div></div><span class="statBarPct">' + esc(b.text) + '</span></div>';
  }).join('') : '<div class="statEmpty">기록이 아직 없어요.</div>';
 }
 // stats = { batch:[{label,pct,text}], round:[...], unit:[...] }
 function statsHtml(info, st) {
  return '<div class="sumWrap">' + banner(info) + '<h1 class="sumTitle ed">' + esc(info.name) + '의 학습 통계</h1>'
   + '<h2 class="sumSubTitle">미션 · 시험 회차별 정답률 <small>(처음 푼 것만 · 푼 순서대로)</small></h2><div class="statChart">' + bars(st.batch, 'statBarBatch') + '</div>'
   + '<h2 class="sumSubTitle">오답노트 회차별 · 틀렸던 문제를 얼마나 고쳤나 <small>(오답노트를 푼 순서대로)</small></h2><div class="statChart">' + bars(st.note, 'statBarNote') + '</div>'
   + '<h2 class="sumSubTitle">몇 번째 푸는지(회독)별 <small>(2번째부터는 직전에 틀렸던 문제만 · 처음 푼 정답률과 바로 비교하지 마세요 · 10문항 미만은 참고만)</small></h2><div class="statChart">' + bars(st.round) + '</div>'
   + '<h2 class="sumSubTitle">단원 · 유형별 정답률 <small>(처음 푼 시험 기준 · 틀린 문제가 많은 순)</small></h2><div class="statChart">' + bars(st.unit, 'statBarUnit', 'statUnitLabel') + '</div></div>';
 }
 // 공수내모 오답 분석 쪽: g = { lv:[{label,pct,text}], unit:[…], typ:[…], matrix:{rows:[{label,w,t,cells:[{w,t}×3]}]}, mine:'이번 노트 한 줄 요약' }
 function gsmStatsHtml(info, g, st) {
  var mx = g.matrix.rows.slice(0, 8).map(function (r) {
   return '<tr><td style="text-align:left">' + esc(r.label) + '</td>' + r.cells.map(function (c) { return '<td>' + (c.t ? '<b style="color:' + (c.w ? '#a63d40' : '#3E7A55') + '">' + c.w + '</b> / ' + c.t : '<span style="color:#bbb">–</span>') + '</td>'; }).join('') + '<td><b>' + r.w + '</b> / ' + r.t + '</td></tr>';
  }).join('');
  return '<div class="sumWrap">' + banner(info) + '<h1 class="sumTitle ed">' + esc(info.name) + '의 오답 분석 · 단원 · 난이도</h1>'
   + (g.mine ? '<div class="gsmMine">' + g.mine + '</div>' : '')
   + '<h2 class="sumSubTitle">난이도별 정답률 <small>(공수내모 시험·과제·원본 · 처음 푼 것만 · 이번 오답노트에 실린 문항 수 표시)</small></h2><div class="statChart">' + bars(g.lv, 'statBarBatch') + '</div>'
   + '<h2 class="sumSubTitle">단원별 오답 <small>(틀린 문제가 많은 순 · 이번 오답노트에 실린 문항 수 표시)</small></h2><div class="statChart">' + bars(g.unit.slice(0, 7), 'statBarUnit', 'statUnitLabel') + '</div>'
   + '<h2 class="sumSubTitle">단원 × 난이도 <small>(<b style="color:#a63d40">틀림</b> / 푼 문항 · 어느 난이도에서 무너지는지)</small></h2>'
   + (mx ? '<table class="sumTbl gsmMx"><thead><tr><th style="text-align:left">단원</th><th>하</th><th>중</th><th>상</th><th>합계</th></tr></thead><tbody>' + mx + '</tbody></table>' : '<div class="statEmpty">기록이 아직 없어요.</div>')
   + (g.typ && g.typ.length ? '<h2 class="sumSubTitle">자주 틀린 유형 <small>(같은 유형을 틀린 횟수)</small></h2><div class="statChart">' + bars(g.typ.slice(0, 6), 'statBarNote', 'statUnitLabel') + '</div>' : '')
   + (st && st.note && st.note.length ? '<h2 class="sumSubTitle">오답노트 회차별 · 틀렸던 문제를 얼마나 고쳤나 <small>(최근 5회)</small></h2><div class="statChart">' + bars(st.note.slice(-5), 'statBarNote') + '</div>' : '')
   + '</div>';
 }
 window.MB = { gsmStatsHtml: gsmStatsHtml, recolor: recolor, lvBadge: lvBadge, themes: CLASS_THEMES, themeFor: themeFor, css: css, coverHtml: coverHtml, backHtml: backHtml, summaryHtml: summaryHtml, statsHtml: statsHtml };
})();
