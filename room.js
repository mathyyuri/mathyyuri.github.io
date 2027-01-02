/* 공수내모 오답 교실 — 아바타 · 교실 화면 · 선생님 현황판 (solve.html 이 써요. 서버는 164번 SQL 의 ac_room) */
(function () {
'use strict';
/* 아바타 = 사람. k = 머리 모양, c = 옷 색, x = 안경(1) */
var HAIR = [['hshort', '짧은 머리'], ['hside', '가르마'], ['hcurly', '곱슬'], ['hbob', '단발'], ['hlong', '긴 머리'], ['hpony', '묶은 머리'], ['htwin', '양 갈래'], ['hbun', '낮은 똥머리']];
var SHIRT = ['#c9566a', '#e09a3e', '#4f9a64', '#3f6fb5', '#7d63b8', '#d0764a', '#2f9c94', '#8a8470'];
var BG = ['#f6d5d9', '#fbe3b5', '#d9ecd3', '#d3e6f6', '#e5dcf5', '#f7dcc4', '#d4efec', '#ece9dd'];
var HAIRC = ['#3b2a20', '#2b2b31', '#5a3a24', '#6b4630'];
/* 레벨: 클리어 도장이 need 개가 되면 왕관이 높아지고, 옷이 누더기에서 황제 옷으로 바뀌어요 */
var LEVELS = [
 { need: 0, name: '누더기' }, { need: 2, name: '기운 옷' }, { need: 5, name: '평민' }, { need: 9, name: '상인' }, { need: 15, name: '기사' },
 { need: 22, name: '귀족' }, { need: 31, name: '영주' }, { need: 42, name: '대공' }, { need: 55, name: '왕' }, { need: 68, name: '황제' }
];
function level(stamps) {
 var n = +stamps || 0, i = 0; while (i + 1 < LEVELS.length && n >= LEVELS[i + 1].need) i++;
 var L = LEVELS[i], N = LEVELS[i + 1];
 return { lv: i + 1, name: L.name, stamps: n, next: N ? N.need - n : 0, nextName: N ? N.name : '', from: L.need, to: N ? N.need : L.need };
}

function c(x, y, r, f, more) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + f + '"' + (more || '') + '/>'; }
function e(x, y, rx, ry, f, more) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '" fill="' + f + '"' + (more || '') + '/>'; }
function p(d, f, more) { return '<path d="' + d + '" fill="' + f + '"' + (more || '') + '/>'; }
function r(x, y, w, h, f, more) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + f + '"' + (more || '') + '/>'; }
function line(d, col, w, more) { return '<path d="' + d + '" fill="none" stroke="' + col + '" stroke-width="' + (w || 1.6) + '" stroke-linecap="round" stroke-linejoin="round"' + (more || '') + '/>'; }
var INK = '#3a2e28', SKIN = '#f7d3ae';
function hairBack(k, h) {
 if (k === 'hbob') return p('M15 36 C14 18 50 18 49 36 L50 49 Q42 52 40 46 L24 46 Q22 52 14 49 Z', h);
 if (k === 'hlong') return p('M15 36 C14 18 50 18 49 36 L52 60 Q42 63 39 52 L25 52 Q22 63 12 60 Z', h);
 if (k === 'hpony') return e(50, 38, 5.5, 11, h, ' transform="rotate(-24 50 38)"') + c(46.5, 29, 3, '#e4636f');
 if (k === 'htwin') return e(13, 44, 5.5, 10, h, ' transform="rotate(14 13 44)"') + e(51, 44, 5.5, 10, h, ' transform="rotate(-14 51 44)"') + c(15.5, 35, 2.8, '#e4636f') + c(48.5, 35, 2.8, '#e4636f');
 if (k === 'hbun') return c(47, 46, 6.5, h) + c(17, 46, 6.5, h);
 return '';
}
function hairFront(k, h) {
 var base = p('M17.5 38 C15 20 49 20 46.5 38 C44 30 40 28 32 28 C24 28 20 30 17.5 38 Z', h);
 if (k === 'hside') return p('M17 39 C14 19 50 19 47 37 C43 31 33 31 27 27 C25 32 20 33 17 39 Z', h);
 if (k === 'hcurly') return [[19, 33], [23, 28], [29, 26], [35, 26], [41, 28], [45, 33]].map(function (q) { return c(q[0], q[1], 5.2, h); }).join('');
 return base;
}

/* ── 왕관: 레벨이 오를수록 높아지고 재료가 좋아져요 (짚 → 나무 → 청동 → 은 → 금) ── */
var CH = [0, 4, 6.5, 9, 11.5, 14, 17, 20.5, 24, 28];
var CM = [null, ['#e3c27a', '#9c7b3a'], ['#b07a4e', '#6d4526'], ['#c98443', '#86521f'], ['#dde4ec', '#7f8b9a'], ['#e8eef5', '#7f8b9a'], ['#f6c84c', '#a8780a'], ['#f6c84c', '#a8780a'], ['#f8cd52', '#9d6d05'], ['#ffd65c', '#9d6d05']];
function gemAt(x, y, s, col) { return p('M' + x + ' ' + (y - s) + ' L' + (x + s * .85) + ' ' + y + ' L' + x + ' ' + (y + s) + ' L' + (x - s * .85) + ' ' + y + ' Z', col, ' stroke="#fff" stroke-width=".6" stroke-linejoin="round"'); }
function crown(lv, b) {
 var H = CH[lv - 1]; if (!H) return '';
 var m = CM[lv - 1], top = b - H, st = ' stroke="' + m[1] + '" stroke-width="1" stroke-linejoin="round"', s = '';
 var peak = lv >= 10 ? b - H * .55 : top, valley = b - (b - peak) * .45;
 if (lv >= 8) s += p('M23 ' + b + ' Q22 ' + (top + (lv >= 10 ? 5 : 3)) + ' 32 ' + (top + (lv >= 10 ? 4 : 2)) + ' Q42 ' + (top + (lv >= 10 ? 5 : 3)) + ' 41 ' + b + ' Z', '#b3122d');   /* 안쪽 붉은 천 */
 var xs = lv < 4 ? [21.5, 32, 42.5] : [21, 26.5, 32, 37.5, 43], d = 'M23 ' + b + ' L' + xs[0] + ' ' + peak;
 for (var i = 1; i < xs.length; i++) d += ' L' + ((xs[i - 1] + xs[i]) / 2) + ' ' + valley + ' L' + xs[i] + ' ' + (peak + (i === (xs.length - 1) / 2 ? -1 : 0));
 s += p(d + ' L41 ' + b + ' Z', m[0], st);
 s += r(22.5, b - Math.min(4, H * .6), 19, Math.min(4, H * .6), m[0], st);
 if (lv >= 10) s += line('M21.5 ' + peak + ' Q24 ' + (top + 2) + ' 32 ' + (top + 3) + ' Q40 ' + (top + 2) + ' 42.5 ' + peak, m[1], 3.4) + line('M21.5 ' + peak + ' Q24 ' + (top + 2) + ' 32 ' + (top + 3) + ' Q40 ' + (top + 2) + ' 42.5 ' + peak, m[0], 2) + c(32, top + 1.5, 2.6, m[0], st) + line('M32 ' + (top - 3) + ' v3.6 M30.3 ' + (top - 1.6) + ' h3.4', m[1], 1.2);
 if (lv >= 9) xs.forEach(function (x) { s += c(x, peak, 1.7, '#fff', ' stroke="#c9b27a" stroke-width=".6"'); });
 if (lv >= 5) s += gemAt(32, b - 3, lv >= 9 ? 3.4 : 2.4, lv >= 9 ? '#b9f2ff' : lv >= 7 ? '#e0233f' : '#2f6fe0');
 if (lv >= 7) s += c(25.5, b - 2.2, 1.5, '#17a566') + c(38.5, b - 2.2, 1.5, '#2f6fe0');
 if (lv >= 10) s += line('M47 ' + (top + 4) + ' v6 M44 ' + (top + 7) + ' h6', '#fff', 1.3) + line('M17 ' + (top + 10) + ' v5 M14.5 ' + (top + 12.5) + ' h5', '#fff', 1.1);
 return s;
}

/* ── 옷 ── */
var CLOTH = ['#8d7a66', '#a29074', null, null, '#aeb9c6', '#5b3a8e', '#1f6b4f', '#23408e', '#a3172e', '#e6ab1c'];
function cloth(lv, col) { return CLOTH[lv - 1] || col; }
function ermine(x0, x1, y) {
 var w = x1 - x0, s = line('M' + x0 + ' ' + y + ' Q' + (x0 + w / 2) + ' ' + (y + 6) + ' ' + x1 + ' ' + y, '#fffdf6', 4.6);
 for (var i = 0; i < 5; i++) { var t = .1 + i * .2, x = x0 + w * t, yy = y + 12 * t * (1 - t); s += e(x, yy, .7, 1.2, '#2b2b31'); }
 return s;
}
/* 가슴 위(목록·단추에 쓰는 동그란 그림)의 옷 */
function bustCloth(lv, col) {
 var f = cloth(lv, col), s = '';
 if (lv >= 7) s += p('M7 64 Q10 50 24 50 L40 50 Q54 50 57 64 Z', lv >= 9 ? '#c01f38' : lv === 8 ? '#14285c' : '#124030');
 s += p('M13 63 Q15 51 32 51 Q49 51 51 63 Q42 67 32 67 Q22 67 13 63 Z', f);
 if (lv === 1) s += p('M25 51 L28 56 L30 53 L32 58 L35 53 L37 56 L39 51 Z', SKIN) + r(17, 55, 8, 7, '#c3ac82', ' transform="rotate(-12 21 58)"') + r(39, 56, 7, 6, '#6f8090', ' transform="rotate(10 42 59)"') + line('M17 55 l8 -1.5 M39 55.5 l7 1.5', '#4a3d30', .8, ' stroke-dasharray="1.5 1.5"');
 else if (lv === 2) s += p('M27 51 L32 57 L37 51 Z', SKIN) + r(39, 56, 7, 6, '#c3ac82') + line('M39 56 h7 M39 62 h7', '#4a3d30', .8, ' stroke-dasharray="1.5 1.5"');
 else if (lv === 3) s += p('M27 51 L32 57 L37 51 Z', SKIN) + line('M27 51 L32 57 L37 51', '#fff', 1.4);
 else if (lv === 4) s += p('M18 54 L26 51 L31 66 L19 65 Z M46 54 L38 51 L33 66 L45 65 Z', '#6b4a2f') + p('M27 51 L32 57 L37 51 Z', '#fff');
 else if (lv === 5) s += c(17, 56, 5.5, '#d5dde6', ' stroke="#7f8b9a" stroke-width="1"') + c(47, 56, 5.5, '#d5dde6', ' stroke="#7f8b9a" stroke-width="1"') + line('M32 52 V66 M24 54 Q32 60 40 54', '#6f7b8c', 1.2) + gemAt(32, 61, 2.6, '#2f6fe0');
 else if (lv === 6) s += p('M26 51 L32 60 L38 51 Q32 54 26 51 Z', '#fff') + c(32, 62, 1.6, '#f6c84c') + line('M20 55 l6 10 M44 55 l-6 10', '#f6c84c', 1.4);
 else if (lv === 7 || lv === 8) s += line('M23 52 Q32 62 41 52', '#f6c84c', 2.4) + gemAt(32, 60, 2.8, lv === 8 ? '#b9f2ff' : '#e0233f') + (lv === 8 ? e(17, 55, 5, 2.6, '#f6c84c') + e(47, 55, 5, 2.6, '#f6c84c') : '');
 else s += ermine(19, 45, 53) + (lv === 10 ? line('M27 61 L32 66 L37 61', '#c01f38', 3) : '') + gemAt(32, 61.5, 2.8, lv === 10 ? '#e0233f' : '#f6c84c');
 return s;
}

function hash(s) { var h = 0; s = String(s || ''); for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }
function isHair(k) { return HAIR.some(function (x) { return x[0] === k; }); }
/* 아직 안 고른 아이는 이름으로 정해지는 아바타를 보여 줘요 */
function norm(av, name) { if (av && isHair(av.k)) return { k: av.k, c: (+av.c || 0) % 8, x: (+av.x || 0) % 2 }; var h = hash(name); return { k: HAIR[h % HAIR.length][0], c: (h >> 4) % 8, x: 0 }; }
/* 머리·얼굴 (32,38 을 중심으로 그린 것을 (32,cy) 로 옮겨요) */
function face(a, name, cy) {
 var h = HAIRC[hash(name) % HAIRC.length];
 return '<g transform="translate(32 ' + cy + ') scale(.89) translate(-32 -38)">' + c(18, 39, 3, SKIN) + c(46, 39, 3, SKIN) + c(32, 38, 14, SKIN) + hairFront(a.k, h)
  + c(26.5, 39, 1.9, INK) + c(37.5, 39, 1.9, INK) + c(27.2, 38.3, .6, '#fff') + c(38.2, 38.3, .6, '#fff')
  + c(22.8, 44, 2.6, '#f29c9c', ' opacity=".55"') + c(41.2, 44, 2.6, '#f29c9c', ' opacity=".55"') + line('M28.8 45.2 q3.2 3 6.4 0', INK, 1.4)
  + (a.x ? '<g fill="none" stroke="#2d2a33" stroke-width="1.3"><circle cx="26.5" cy="39" r="4.8"/><circle cx="37.5" cy="39" r="4.8"/><path d="M31.3 38.5 q.7 -.9 1.4 0"/></g>' : '')
  + '</g>';
}
function back(a, name, cy) { return '<g transform="translate(32 ' + cy + ') scale(.89) translate(-32 -38)">' + hairBack(a.k, HAIRC[hash(name) % HAIRC.length]) + '</g>'; }
function avatar(av, name, size, stamps) {
 var a = norm(av, name), L = level(stamps);
 var s = c(32, 32, 31, BG[a.c], L.lv >= 9 ? ' stroke="#f6c84c" stroke-width="' + (L.lv >= 10 ? 2.6 : 1.6) + '"' : '') + back(a, name, 41) + bustCloth(L.lv, SHIRT[a.c]) + face(a, name, 41) + crown(L.lv, 31);
 return '<svg class="av" viewBox="0 0 64 64" width="' + size + '" height="' + size + '" role="img" aria-label="' + esc(name) + ' 레벨 ' + L.lv + '">' + s + '</svg>';
}
/* 온몸 그림 (레벨 안내·모습 고르기) — width 만 정하면 높이는 따라와요 */
function figure(av, name, lv, width) {
 var a = norm(av, name), col = SHIRT[a.c], f = cloth(lv, col), s = '';
 if (lv >= 6) {   /* 망토: 레벨이 오를수록 길고 넓어요 */
  var end = [0, 0, 0, 0, 0, 80, 93, 97, 100, 101][lv - 1], wd = [0, 0, 0, 0, 0, 15, 18, 20, 24, 28][lv - 1], cc = ['', '', '', '', '', '#3f2768', '#124030', '#14285c', '#c01f38', '#c01f38'][lv - 1];
  s += p('M23 58 Q' + (32 - wd) + ' 72 ' + (32 - wd) + ' ' + end + ' Q32 ' + (end + 3) + ' ' + (32 + wd) + ' ' + end + ' Q' + (32 + wd) + ' 72 41 58 Z', cc);
  if (lv >= 9) s += line('M' + (32 - wd) + ' ' + end + ' Q32 ' + (end + 3) + ' ' + (32 + wd) + ' ' + end, '#fffdf6', 3.4) + line('M' + (32 - wd + 3) + ' ' + (end + .6) + ' h.1 M' + (32 - wd / 2) + ' ' + (end + 1.4) + ' h.1 M32 ' + (end + 1.6) + ' h.1 M' + (32 + wd / 2) + ' ' + (end + 1.4) + ' h.1 M' + (32 + wd - 3) + ' ' + (end + .6) + ' h.1', '#2b2b31', 1.4);
 }
 s += back(a, name, 44);
 /* 다리·발 */
 var pants = ['#6d5f50', '#6e5a42', '#44506e', '#44506e', '#7f8b9a', '#3a2e55', '#1d3b30', '#17264f', '#5c0f1c', '#8a5a12'][lv - 1];
 var shoe = lv === 1 ? SKIN : lv === 2 ? '#6b4a2f' : lv === 5 ? '#aeb9c6' : lv === 10 ? '#f6c84c' : '#2b2f3a';
 if (lv === 1) s += r(25.5, 76, 5.5, 22, SKIN) + r(33, 76, 5.5, 22, SKIN) + p('M25 76 h6.5 v11 l-2 -3 l-2 4 l-2.5 -3 Z M32.5 76 h6.5 v8 l-2 3 l-2.5 -4 l-2 2 Z', pants);
 else s += r(25.5, 76, 5.5, 22, pants) + r(33, 76, 5.5, 22, pants);
 s += e(27.5, 99, 4.6, 2.8, shoe) + e(36.5, 99, 4.6, 2.8, shoe);
 /* 팔 */
 s += line('M24 61 L17 76 M40 61 L47 76', f, 6) + c(16.6, 78, 3, SKIN) + c(47.4, 78, 3, SKIN);
 /* 몸 */
 if (lv === 1) s += p('M23 56 H41 L45 80 L41 76 L38.5 83 L35 77 L32 82 L28 77 L24.5 83 L22 76 L19 81 Z', f) + r(24, 66, 7, 7, '#c3ac82', ' transform="rotate(-10 27 69)"') + r(34, 59, 6, 6, '#6f8090', ' transform="rotate(12 37 62)"') + r(33, 71, 6, 5, '#a8735a') + line('M23.5 66 l7 -1 M33.5 59 l6 1 M33 71 h6', '#4a3d30', .7, ' stroke-dasharray="1.4 1.4"') + p('M27 56 L30 61 L32 58 L34 63 L37 56 Z', SKIN);
 else if (lv <= 4) {
  s += p('M23 56 H41 L44 80 H20 Z', f) + p('M28 56 L32 61 L36 56 Z', lv === 4 ? '#fff' : SKIN);
  if (lv === 2) s += r(34, 66, 7, 7, '#c3ac82') + line('M34 66 h7 M34 73 h7', '#4a3d30', .7, ' stroke-dasharray="1.4 1.4"') + line('M21.5 71 Q32 74 42.5 71', '#d9c38e', 1.6);
  if (lv === 3) s += line('M21.5 71 Q32 74 42.5 71', '#d9c38e', 2);
  if (lv === 4) s += p('M23 56 L28 56 L30 80 L20 80 Z M41 56 L36 56 L34 80 L44 80 Z', '#6b4a2f') + r(21, 69, 22, 4, '#3f2a18') + r(29.5, 68.5, 5, 5, '#f6c84c');
 }
 else if (lv === 5) s += p('M23 56 H41 L43 74 H21 Z', f, ' stroke="#7f8b9a" stroke-width="1"') + p('M22 74 H42 L44 86 H20 Z', '#23408e') + c(22.5, 59, 5, '#d5dde6', ' stroke="#7f8b9a" stroke-width="1"') + c(41.5, 59, 5, '#d5dde6', ' stroke="#7f8b9a" stroke-width="1"') + line('M32 57 V74 M25 62 Q32 67 39 62', '#6f7b8c', 1) + gemAt(32, 68, 2.6, '#2f6fe0') + r(21, 73, 22, 2.6, '#6f7b8c');
 else if (lv <= 7) s += p('M23 56 H41 L45 ' + (lv === 6 ? 86 : 90) + ' H19 Z', f) + p('M27 56 L32 65 L37 56 Q32 59 27 56 Z', '#fff') + line('M32 66 V' + (lv === 6 ? 84 : 88), '#f6c84c', 1.4) + c(32, 70, 1.6, '#f6c84c') + c(32, 76, 1.6, '#f6c84c') + r(20.5, 73, 23, 3, '#f6c84c') + (lv === 7 ? line('M19.5 89 H44.5', '#f6c84c', 2.4) + gemAt(32, 61.5, 2.6, '#e0233f') : '');
 else {
  s += p('M23 56 H41 L48 97 Q32 101 16 97 Z', f);
  if (lv === 8) s += line('M32 57 V98 M17 96 Q32 100 47 96', '#f6c84c', 2) + e(23, 58, 5, 2.4, '#f6c84c') + e(41, 58, 5, 2.4, '#f6c84c') + line('M24 60 L40 78', '#f6c84c', 3) + gemAt(32, 62, 2.6, '#b9f2ff');
  if (lv === 9) s += line('M32 60 V98', '#f6c84c', 3) + line('M17 96 Q32 100 47 96', '#fffdf6', 3.6) + line('M20 97 h.1 M26 98.4 h.1 M32 98.8 h.1 M38 98.4 h.1 M44 97 h.1', '#2b2b31', 1.4) + r(21.5, 73, 21, 3, '#f6c84c') + ermine(22, 42, 57);
  if (lv === 10) s += p('M28 58 H36 L39 98 H25 Z', '#c01f38') + line('M28 58 L25 98 M36 58 L39 98', '#fff1b8', 1.8) + line('M17 96 Q32 100 47 96', '#fff1b8', 3.2) + r(21, 73, 22, 3.6, '#fff1b8') + gemAt(32, 74.8, 3.4, '#e0233f') + ermine(21, 43, 57) + gemAt(32, 65, 2.6, '#b9f2ff')
   + line('M50 60 V88', '#9d6d05', 3.4) + line('M50 60 V88', '#ffd65c', 2) + c(50, 57, 4, '#e0233f', ' stroke="#ffd65c" stroke-width="1.6"') + c(47.4, 78, 3, SKIN);
 }
 s += face(a, name, 44) + crown(lv, 34);
 return '<svg class="av" viewBox="0 0 64 104" width="' + width + '" height="' + Math.round(width * 104 / 64) + '" role="img" aria-label="레벨 ' + lv + ' ' + LEVELS[lv - 1].name + '">' + s + '</svg>';
}
/* 내 레벨과 다음 옷까지 남은 도장 */
function levelCard(me) {
 var L = level(me.stamps), pct = L.next ? Math.round((L.stamps - L.from) / (L.to - L.from) * 100) : 100;
 return '<div class="card rm-lv"><div class="row" style="flex-wrap:nowrap;align-items:center">' + figure(me.av, me.name, L.lv, 74) + '<div style="flex:1;min-width:0"><b>Lv.' + L.lv + ' ' + esc(L.name) + '</b>'
  + '<div class="muted sm">클리어 도장 ' + L.stamps + '개' + (L.next ? ' · ' + L.next + '개 더 모으면 <b>' + esc(L.nextName) + '</b> 옷' : ' · 최고 레벨이에요 👑') + '</div><div class="need"><i style="width:' + pct + '%"></i></div></div></div>'
  + '<details><summary class="muted sm">누더기에서 황제까지 10단계 보기</summary><div class="rm-lvs">' + LEVELS.map(function (x, i) { return '<div class="' + (i + 1 === L.lv ? 'on' : '') + '">' + figure(me.av, me.name, i + 1, 58) + '<b>Lv.' + (i + 1) + ' ' + x.name + '</b><span>도장 ' + x.need + '개</span></div>'; }).join('') + '</div></details></div>';
}
function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

/* 한국 시각 기준 최근 7일 ['2027-01-02', …] (왼쪽이 오래된 날) */
function week() { var out = [], now = Date.now() + 9 * 3600e3; for (var i = 6; i >= 0; i--) out.push(new Date(now - i * 86400e3).toISOString().slice(0, 10)); return out; }
function dayLabel(d) { var t = new Date(d + 'T00:00:00Z'); return (t.getUTCMonth() + 1) + '/' + t.getUTCDate() + '(' + '일월화수목금토'[t.getUTCDay()] + ')'; }
function dayMap(days) { var m = {}; (days || []).forEach(function (x) { m[x.d] = x.n; }); return m; }

function num(n, label, cls) { return '<div class="rm-num ' + (cls || '') + '"><b>' + n + '</b><span>' + label + '</span></div>'; }

/* ── 학생 교실 ── */
function student(d) {
 var me = d.me, m = dayMap(me.days), wk = week(), max = Math.max(1, Math.max.apply(null, wk.map(function (x) { return m[x] || 0; })));
 var h = '<div class="rm-room"><div class="rm-board"><b>' + esc(me.cls) + ' 오답 교실</b><span>' + (me.left ? '밀린 오답, 오늘 하나만 더!' : '밀린 오답이 하나도 없어요 👏') + '</span></div>';
 h += '<div class="rm-me"><button type="button" class="rm-avbtn" id="rmPick" title="아바타 바꾸기">' + avatar(me.av, me.name, 84, me.stamps) + '<i>' + (me.av ? '바꾸기' : '골라 보세요') + '</i></button>'
  + '<div class="rm-mebox"><div class="rm-name">' + esc(me.name) + ' <span>내 자리</span></div><div class="rm-nums">' + num(me.left, '남은 오답', 'bad') + num(me.wait, '채점 기다림', 'gold') + num(me.today, '오늘 낸 것', 'ok') + '</div>'
  + (me.again ? '<div class="rm-note">✕ 를 받아 다시 풀 문제가 <b>' + me.again + '개</b> 있어요.</div>' : '') + '</div></div>';
 h += '<div id="rmPicker" hidden></div>';
 h += '<div class="rm-box"><span class="rm-ic">📮</span><div><b>숙제함</b><div>' + (me.wait ? '내 풀이 <b>' + me.wait + '개</b>가 선생님 채점을 기다려요.' : '지금 기다리는 풀이는 없어요.') + '</div></div></div>';
 h += '<div class="rm-days"><div class="rm-h">날짜별로 낸 오답 <span>최근 7일</span></div><div class="rm-bars">' + wk.map(function (x) { var n = m[x] || 0; return '<div class="rm-bar" title="' + dayLabel(x) + ' ' + n + '개"><b>' + (n || '') + '</b><i style="height:' + (n ? Math.max(6, Math.round(n / max * 46)) : 2) + 'px"' + (n ? '' : ' class="z"') + '></i><span>' + dayLabel(x) + '</span></div>'; }).join('') + '</div></div>';
 if (d.friends.length) h += '<div class="rm-h" style="margin-top:12px">우리 반 친구들 <span>' + d.friends.length + '명</span></div><div class="rm-seats">' + d.friends.map(function (f) {
  return '<div class="rm-seat">' + avatar(f.av, f.name, 54, f.stamps) + '<div class="n">' + esc(f.name) + '</div>' + (d.peer && f.left != null ? '<div class="s">남음 ' + f.left + ' · 대기 ' + f.wait + '<br>오늘 ' + f.today + '</div>' : '') + '<div class="desk"></div></div>'; }).join('') + '</div>';
 return h + '</div>';
}
function picker(av, name, stamps) {
 var a = norm(av, name);
 return '<div class="rm-pick"><div class="rm-h">내 모습 고르기 <span>왕관과 옷은 클리어 도장을 모으면 바뀌어요</span></div><div class="rm-prev">' + figure(a, name, level(stamps).lv, 92) + '</div>'
  + '<div class="rm-opts">' + HAIR.map(function (x) { return '<button type="button" data-k="' + x[0] + '" class="' + (a.k === x[0] ? 'on' : '') + '">' + avatar({ k: x[0], c: a.c, x: a.x }, name, 46, stamps) + '<span>' + x[1] + '</span></button>'; }).join('') + '</div>'
  + '<div class="muted sm" style="margin-top:10px">좋아하는 색 <span>(바탕과 평민·상인 옷에 써요)</span></div><div class="rm-cols" style="margin-top:4px">' + SHIRT.map(function (col, i) { return '<button type="button" data-c="' + i + '" class="' + (a.c === i ? 'on' : '') + '" style="background:' + col + '" aria-label="옷 색 ' + (i + 1) + '"></button>'; }).join('') + '</div>'
  + '<div class="rm-accs">' + ['안경 없음', '안경'].map(function (x, i) { return '<button type="button" data-x="' + i + '" class="' + (a.x === i ? 'on' : '') + '">' + x + '</button>'; }).join('') + '</div>'
  + '<div class="row" style="margin-top:10px"><span class="sp"></span><button type="button" class="btn gh sm3" id="rmNo">닫기</button><button type="button" class="btn sm3" id="rmOk">이 모습으로</button></div></div>';
}
/* 교실 화면의 단추들. save(av) 는 서버에 저장하고 성공하면 true */
function bindStudent(d, save, redraw) {
 var open = document.getElementById('rmPick'), box = document.getElementById('rmPicker'); if (!open || !box) return;
 var pick = norm(d.me.av, d.me.name);
 function paint() {
  box.innerHTML = picker(pick, d.me.name, d.me.stamps); box.hidden = false;
  [].forEach.call(box.querySelectorAll('[data-k],[data-c],[data-x]'), function (b) { b.onclick = function () { if (b.dataset.k) pick.k = b.dataset.k; if (b.dataset.c != null) pick.c = +b.dataset.c; if (b.dataset.x != null) pick.x = +b.dataset.x; paint(); }; });
  box.querySelector('#rmNo').onclick = function () { box.hidden = true; };
  box.querySelector('#rmOk').onclick = async function () { this.disabled = true; if (await save(pick)) { d.me.av = pick; redraw(); } else this.disabled = false; };
 }
 open.onclick = function () { if (box.hidden) paint(); else box.hidden = true; };
}

/* ── 선생님 현황판 ── */
function teacher(d) {
 var wk = week(), sum = { left: 0, wait: 0, today: 0 };
 d.students.forEach(function (s) { sum.left += s.left; sum.wait += s.wait; sum.today += s.today; });
 var h = '<div class="card"><div class="row"><h3 style="margin:0">🏫 오답 교실 현황</h3><span class="muted sm">' + d.students.length + '명</span><span class="sp"></span>' + (d.admin ? '<label class="sm rm-sw"><input type="checkbox" id="rmPeer"' + (d.peer ? ' checked' : '') + '> 학생끼리도 숫자 보이기</label>' : '') + '</div>';
 if (!d.students.length) return h + '<div class="muted">교실에 학생이 없어요.</div></div>';
 h += '<div class="rm-nums" style="margin:10px 0">' + num(sum.left, '남은 오답 합계', 'bad') + num(sum.wait, '채점 기다림', 'gold') + num(sum.today, '오늘 낸 것', 'ok') + '</div>';
 h += '<div class="rm-tblw"><table class="rm-tbl"><thead><tr><th class="nm">학생</th><th>남은<br>오답</th><th>채점<br>대기</th>' + wk.map(function (x, i) { return '<th class="d' + (i === 6 ? ' td' : '') + '">' + dayLabel(x).replace('(', '<br>(') + '</th>'; }).join('') + '</tr></thead><tbody>'
  + d.students.map(function (s) { var m = dayMap(s.days); return '<tr><td class="nm">' + avatar(s.av, s.name, 30, s.stamps) + '<span>' + esc(s.name) + '<small>' + esc(s.school || '') + '</small></span></td><td><b>' + s.left + '</b>' + (s.again ? '<small>✕' + s.again + '</small>' : '') + '</td><td>' + (s.wait ? '<span class="badge gold">' + s.wait + '</span>' : '<span class="muted">0</span>') + '</td>' + wk.map(function (x, i) { return '<td class="d' + (i === 6 ? ' td' : '') + '">' + (m[x] ? m[x] : '<span class="muted">·</span>') + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
 return h + '<div class="muted sm" style="margin-top:6px">날짜 칸은 그날 낸 문제 수예요. ✕ 숫자는 첨삭에서 ✕ 를 받아 다시 풀어야 하는 문제예요.</div></div>';
}

var CSS = '.rm-room{background:linear-gradient(#fffaf0,#fbf3e2);border:1px solid #e6d8b8;border-radius:18px;padding:12px;margin-bottom:12px}'
 + '.rm-board{background:#2f5446;border:6px solid #b98d5a;border-radius:10px;color:#f4f1e4;text-align:center;padding:12px 8px;margin-bottom:12px;font-family:var(--fk,serif)}.rm-board b{display:block;font-size:18px}.rm-board span{font-size:13px;opacity:.85}'
 + '.rm-me{display:flex;gap:12px;align-items:flex-start;background:#fff;border:1px solid #eadfca;border-radius:14px;padding:10px}'
 + '.rm-avbtn{border:0;background:none;padding:0;display:flex;flex-direction:column;align-items:center;gap:2px}.rm-avbtn i{font-style:normal;font-size:11px;color:var(--mute,#6b7080)}'
 + '.rm-mebox{flex:1;min-width:0}.rm-name{font-weight:700;font-size:16px;margin-bottom:6px}.rm-name span{font-size:11px;font-weight:500;color:var(--mute,#6b7080)}'
 + '.rm-nums{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}.rm-num{border-radius:12px;padding:7px 4px;text-align:center;background:#eef1f8}.rm-num b{display:block;font-size:22px;line-height:1.2}.rm-num span{font-size:11px;color:#55586a}'
 + '.rm-num.bad{background:#f9e6e6}.rm-num.bad b{color:#9a2f2f}.rm-num.gold{background:#fbefcf}.rm-num.gold b{color:#7a5a12}.rm-num.ok{background:#dcefe5}.rm-num.ok b{color:#1d6a47}'
 + '.rm-note{font-size:12.5px;color:#9a2f2f;margin-top:6px}'
 + '.rm-box{display:flex;gap:10px;align-items:center;margin-top:10px;background:#f3e2c7;border:2px solid #c99d63;border-radius:12px;padding:9px 12px;font-size:13px}.rm-ic{font-size:28px}'
 + '.rm-h{font-weight:700;font-size:13.5px;margin-bottom:6px}.rm-h span{font-weight:500;color:var(--mute,#6b7080);font-size:12px}'
 + '.rm-days{margin-top:12px}.rm-bars{display:grid;grid-template-columns:repeat(7,1fr);gap:4px;background:#fff;border:1px solid #eadfca;border-radius:12px;padding:8px 6px 6px}'
 + '.rm-bar{display:flex;flex-direction:column;align-items:center;justify-content:flex-end;min-height:84px}.rm-bar b{font-size:12px;color:#1f3a6e;min-height:16px}.rm-bar i{display:block;width:60%;max-width:22px;background:#3f5f9e;border-radius:4px 4px 0 0}.rm-bar i.z{background:#d9d2c2}.rm-bar span{font-size:10px;color:var(--mute,#6b7080);margin-top:3px;white-space:nowrap}'
 + '.rm-seats{display:grid;grid-template-columns:repeat(auto-fill,minmax(82px,1fr));gap:8px}.rm-seat{text-align:center}.rm-seat .n{font-size:12.5px;font-weight:700}.rm-seat .s{font-size:10.5px;color:var(--mute,#6b7080);line-height:1.35}.rm-seat .desk{height:9px;margin:3px 6px 0;background:#c99d63;border-radius:4px}.rm-seat .av{display:block;margin:0 auto}'
 + '.rm-pick{background:#fff;border:1.5px solid #c9a55d;border-radius:14px;padding:10px;margin-top:10px}.rm-prev{text-align:center;margin-bottom:8px}'
 + '.rm-opts{display:grid;grid-template-columns:repeat(auto-fill,minmax(64px,1fr));gap:6px}.rm-opts button{border:2px solid #eadfca;background:#fffdf8;border-radius:12px;padding:5px 2px;display:flex;flex-direction:column;align-items:center}.rm-opts i{font-style:normal;font-size:11px}.rm-opts button.on,.rm-accs button.on{border-color:var(--navy,#1f3a6e);background:#eef1f8}'
 + '.rm-cols{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}.rm-cols button{width:32px;height:32px;border-radius:50%;border:2px solid #d9d2c2}.rm-cols button.on{border:3px solid var(--navy,#1f3a6e)}'
 + '.rm-accs{display:flex;gap:6px;flex-wrap:wrap;margin-top:10px}.rm-accs button{border:2px solid #eadfca;background:#fff;border-radius:10px;padding:6px 10px;font-size:12.5px}'
 + '.rm-opts span{font-size:11px}.rm-lv summary{cursor:pointer;margin-top:8px}.rm-lv .need{height:8px;border-radius:5px;background:#eee3cb;overflow:hidden;margin-top:6px}.rm-lv .need i{display:block;height:100%;background:#c9a55d}'
 + '.rm-lvs{display:grid;grid-template-columns:repeat(auto-fill,minmax(70px,1fr));gap:6px;margin-top:8px}.rm-lvs div{text-align:center;border:2px solid #eadfca;border-radius:12px;padding:5px 2px;display:flex;flex-direction:column;align-items:center}.rm-lvs div.on{border-color:var(--navy,#1f3a6e);background:#eef1f8}.rm-lvs b{font-size:11.5px}.rm-lvs span{font-size:10px;color:var(--mute,#6b7080);line-height:1.35}'
 + '.rm-sw{display:flex;gap:5px;align-items:center}.rm-tblw{overflow-x:auto}.rm-tbl{width:100%;border-collapse:collapse;font-size:13px;white-space:nowrap}.rm-tbl th,.rm-tbl td{border-bottom:1px solid #eadfca;padding:5px 6px;text-align:center}.rm-tbl th{font-size:11px;color:var(--mute,#6b7080);font-weight:700}.rm-tbl .nm{text-align:left;position:sticky;left:0;background:var(--card,#fffdf8)}.rm-tbl td.nm svg{vertical-align:middle;margin-right:6px}.rm-tbl td.nm span{display:inline-block;vertical-align:middle;font-weight:700}.rm-tbl small{display:block;font-size:10.5px;font-weight:500;color:var(--mute,#6b7080)}.rm-tbl .d.td{background:#f1f4fb;font-weight:700}';
var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);

window.RoomKit = { student: student, teacher: teacher, bindStudent: bindStudent, avatar: avatar, level: level, levelCard: levelCard, figure: figure, LEVELS: LEVELS };
})();
