/* 공수내모 오답 교실 — 아바타 · 교실 화면 · 선생님 현황판 (solve.html 이 써요. 서버는 164번 SQL 의 ac_room) */
(function () {
'use strict';
var ANI = [['bear', '곰'], ['rabbit', '토끼'], ['cat', '고양이'], ['dog', '강아지'], ['fox', '여우'], ['panda', '판다'], ['penguin', '펭귄'], ['chick', '병아리'], ['frog', '개구리'], ['koala', '코알라'], ['tiger', '호랑이'], ['hamster', '햄스터']];
var BG = ['#f6d5d9', '#fbe3b5', '#d9ecd3', '#d3e6f6', '#e5dcf5', '#f7dcc4', '#d4efec', '#ece9dd'];
var ACC = ['없음', '안경', '왕관', '리본', '헤드폰', '새싹', '학사모', '별'];

function c(x, y, r, f, more) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + f + '"' + (more || '') + '/>'; }
function e(x, y, rx, ry, f, more) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '" fill="' + f + '"' + (more || '') + '/>'; }
function p(d, f, more) { return '<path d="' + d + '" fill="' + f + '"' + (more || '') + '/>'; }
function line(d, col, w) { return '<path d="' + d + '" fill="none" stroke="' + col + '" stroke-width="' + (w || 1.6) + '" stroke-linecap="round" stroke-linejoin="round"/>'; }
var INK = '#3a2e28';
function eyes(y) { y = y || 34; return c(25, y, 2.4, INK) + c(39, y, 2.4, INK) + c(25.8, y - .8, .8, '#fff') + c(39.8, y - .8, .8, '#fff'); }
function cheeks() { return c(19.5, 41, 3, '#f29c9c', ' opacity=".55"') + c(44.5, 41, 3, '#f29c9c', ' opacity=".55"'); }
function mouth(y) { y = y || 43; return line('M28.5 ' + y + ' q1.7 2.4 3.5 0 q1.8 2.4 3.5 0', INK, 1.4); }
function nose(y, col) { return e(32, y || 40, 2.6, 1.9, col || INK); }

var DRAW = {
 bear: function () { return c(18, 21, 7.5, '#b98255') + c(46, 21, 7.5, '#b98255') + c(18, 21, 3.6, '#e8c3a0') + c(46, 21, 3.6, '#e8c3a0') + c(32, 37, 19, '#b98255') + e(32, 43, 10, 7.5, '#ecd2b4') + eyes() + nose(40) + mouth(43.5) + cheeks(); },
 rabbit: function () { return e(24, 15, 5.5, 13, '#fff') + e(40, 15, 5.5, 13, '#fff') + e(24, 15, 2.6, 9, '#f3b9c2') + e(40, 15, 2.6, 9, '#f3b9c2') + c(32, 39, 17.5, '#fff') + eyes(36) + nose(41.5, '#e88a9a') + mouth(44.5) + cheeks(); },
 cat: function () { return p('M14 32 L16 13 L31 21 Z', '#f2b35b') + p('M50 32 L48 13 L33 21 Z', '#f2b35b') + p('M18 24 L18.5 18 L25 21 Z', '#f8d3c4') + p('M46 24 L45.5 18 L39 21 Z', '#f8d3c4') + c(32, 37, 18.5, '#f2b35b') + e(32, 43.5, 9.5, 6.5, '#fdf0dc') + eyes() + nose(40.5, '#d9727f') + mouth(43.5) + line('M12 39 h7 M12.5 44 l7 -1.5 M52 39 h-7 M51.5 44 l-7 -1.5', '#a8702c', 1.1); },
 dog: function () { return c(32, 36, 18, '#ecd9bd') + e(14.5, 33, 6.5, 12, '#9c6b45', ' transform="rotate(14 14.5 33)"') + e(49.5, 33, 6.5, 12, '#9c6b45', ' transform="rotate(-14 49.5 33)"') + e(32, 43, 10, 7.5, '#fbf1e2') + eyes() + nose(40) + mouth(43.5) + p('M30.5 46.5 q1.5 5 3 0 Z', '#ee8f8f') + cheeks(); },
 fox: function () { return p('M13 31 L14 10 L30 21 Z', '#e9803f') + p('M51 31 L50 10 L34 21 Z', '#e9803f') + p('M14.6 17 L14 10 L19.5 13.8 Z', INK) + p('M49.4 17 L50 10 L44.5 13.8 Z', INK) + p('M32 56 C14 52 12 36 14 30 C20 18 44 18 50 30 C52 36 50 52 32 56 Z', '#e9803f') + p('M32 56 C22 53 17 46 16 40 C24 36 29 42 32 46 C35 42 40 36 48 40 C47 46 42 53 32 56 Z', '#fff6ea') + eyes() + nose(46) + mouth(49) ; },
 panda: function () { return c(17, 21, 7.5, '#33333a') + c(47, 21, 7.5, '#33333a') + c(32, 37, 19, '#fff') + e(24.5, 35, 6, 7, '#33333a', ' transform="rotate(35 24.5 35)"') + e(39.5, 35, 6, 7, '#33333a', ' transform="rotate(-35 39.5 35)"') + c(25.5, 34.5, 2.4, '#fff') + c(38.5, 34.5, 2.4, '#fff') + c(25.8, 35, 1.4, INK) + c(38.2, 35, 1.4, INK) + nose(42) + mouth(45) + cheeks(); },
 penguin: function () { return c(32, 36, 20, '#2f3e5c') + p('M32 55 C19 54 16 43 17 35 C18 25 28 24 32 31 C36 24 46 25 47 35 C48 43 45 54 32 55 Z', '#fff') + eyes(36) + p('M27 41 h10 l-5 6 Z', '#f0a430') + cheeks(); },
 chick: function () { return line('M32 18 q-1 -8 -6 -9 M32 18 q2 -9 8 -9', '#e0a72b', 2.4) + c(32, 37, 19, '#ffd84f') + eyes(34) + p('M26.5 40 L32 37.5 L37.5 40 L32 45 Z', '#f29030') + cheeks(); },
 frog: function () { return c(22, 22, 8.5, '#7cbf5a') + c(42, 22, 8.5, '#7cbf5a') + e(32, 39, 21, 16.5, '#7cbf5a') + c(22, 22, 5, '#fff') + c(42, 22, 5, '#fff') + c(22.5, 22.5, 2.6, INK) + c(41.5, 22.5, 2.6, INK) + line('M21 42 q11 9 22 0', INK, 1.8) + cheeks(); },
 koala: function () { return c(15, 27, 10, '#9aa2ad') + c(49, 27, 10, '#9aa2ad') + c(15, 27, 5.5, '#e7e3ea') + c(49, 27, 5.5, '#e7e3ea') + c(32, 38, 17.5, '#aeb5bf') + eyes(34) + e(32, 41.5, 4.6, 6, '#3d3f47') + mouth(49) + cheeks(); },
 tiger: function () { return c(17, 21, 7, '#f0a03c') + c(47, 21, 7, '#f0a03c') + c(17, 21, 3.2, '#fbe3c4') + c(47, 21, 3.2, '#fbe3c4') + c(32, 37, 19, '#f0a03c') + line('M32 19 v8 M26 20.5 l2 6 M38 20.5 l-2 6 M14 35 h7 M50 35 h-7 M15 42 l6 -1 M49 42 l-6 -1', '#5a3a1e', 2.4) + e(32, 44, 9.5, 7, '#fff4e2') + eyes() + nose(41) + mouth(44.5); },
 hamster: function () { return c(18, 22, 6, '#d9a066') + c(46, 22, 6, '#d9a066') + c(18, 22, 3, '#f3b9c2') + c(46, 22, 3, '#f3b9c2') + e(32, 38, 20, 18, '#e8b87e') + p('M32 56 C17 55 13 47 14 42 C22 36 28 40 32 30 C36 40 42 36 50 42 C51 47 47 55 32 56 Z', '#fff6e8') + eyes() + nose(40.5, '#d9727f') + mouth(43.5) + cheeks(); }
};
var WEAR = ['',
 function () { return '<g fill="none" stroke="#2d2a33" stroke-width="1.5">' + '<circle cx="25" cy="34.5" r="5.6"/><circle cx="39" cy="34.5" r="5.6"/><path d="M30.6 34 q1.4 -1.4 2.8 0 M19.4 33.5 L14 31 M44.6 33.5 L50 31"/></g>'; },
 function () { return p('M21 20 L20 7 L26.5 13 L32 4 L37.5 13 L44 7 L43 20 Z', '#f2c14e', ' stroke="#b8862a" stroke-width="1.2" stroke-linejoin="round"') + c(32, 14.5, 2, '#d9534f'); },
 function () { return p('M45 19 L35.5 13 L37 25 Z', '#e4636f') + p('M45 19 L55 12 L54 25 Z', '#e4636f') + c(45, 19, 3.2, '#c94453'); },
 function () { return line('M13 37 C12 7 52 7 51 37', '#3b4a6b', 3.6) + '<rect x="8" y="32" width="9" height="15" rx="4.5" fill="#c9566a"/><rect x="47" y="32" width="9" height="15" rx="4.5" fill="#c9566a"/>'; },
 function () { return line('M32 20 v-9', '#4f8a3c', 2.2) + e(26.5, 9.5, 6, 3.4, '#7cbf5a', ' transform="rotate(25 26.5 9.5)"') + e(37.5, 9.5, 6, 3.4, '#8fd06a', ' transform="rotate(-25 37.5 9.5)"'); },
 function () { return p('M22 15 h20 v8 q-10 4 -20 0 Z', '#2f3650') + p('M32 5 L53 13.5 L32 22 L11 13.5 Z', '#3a4262') + line('M50 14.7 v11', '#f2c14e', 1.6) + c(50, 27, 2.4, '#f2c14e'); },
 function () { return p('M49 6 l3 6.6 7.2 .8 -5.4 4.8 1.6 7.1 -6.4 -3.8 -6.4 3.8 1.6 -7.1 -5.4 -4.8 7.2 -.8 Z', '#f5c542', ' stroke="#c7921f" stroke-width="1"'); }
];

function hash(s) { var h = 0; s = String(s || ''); for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }
/* 아직 안 고른 아이는 이름으로 정해지는 아바타를 보여 줘요 */
function norm(av, name) { if (av && DRAW[av.k]) return { k: av.k, c: (+av.c || 0) % BG.length, x: (+av.x || 0) % ACC.length }; var h = hash(name); return { k: ANI[h % ANI.length][0], c: (h >> 4) % BG.length, x: 0 }; }
function avatar(av, name, size) {
 var a = norm(av, name), w = WEAR[a.x];
 return '<svg class="av" viewBox="0 0 64 64" width="' + size + '" height="' + size + '" role="img" aria-label="' + esc(name) + '">' + c(32, 32, 31, BG[a.c]) + '<g transform="translate(32 34) scale(.9) translate(-32 -34)">' + DRAW[a.k]() + (w ? w() : '') + '</g></svg>';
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
 h += '<div class="rm-me"><button type="button" class="rm-avbtn" id="rmPick" title="아바타 바꾸기">' + avatar(me.av, me.name, 84) + '<i>' + (me.av ? '바꾸기' : '골라 보세요') + '</i></button>'
  + '<div class="rm-mebox"><div class="rm-name">' + esc(me.name) + ' <span>내 자리</span></div><div class="rm-nums">' + num(me.left, '남은 오답', 'bad') + num(me.wait, '채점 기다림', 'gold') + num(me.today, '오늘 낸 것', 'ok') + '</div>'
  + (me.again ? '<div class="rm-note">✕ 를 받아 다시 풀 문제가 <b>' + me.again + '개</b> 있어요.</div>' : '') + '</div></div>';
 h += '<div id="rmPicker" hidden></div>';
 h += '<div class="rm-box"><span class="rm-ic">📮</span><div><b>숙제함</b><div>' + (me.wait ? '내 풀이 <b>' + me.wait + '개</b>가 선생님 채점을 기다려요.' : '지금 기다리는 풀이는 없어요.') + '</div></div></div>';
 h += '<div class="rm-days"><div class="rm-h">날짜별로 낸 오답 <span>최근 7일</span></div><div class="rm-bars">' + wk.map(function (x) { var n = m[x] || 0; return '<div class="rm-bar" title="' + dayLabel(x) + ' ' + n + '개"><b>' + (n || '') + '</b><i style="height:' + (n ? Math.max(6, Math.round(n / max * 46)) : 2) + 'px"' + (n ? '' : ' class="z"') + '></i><span>' + dayLabel(x) + '</span></div>'; }).join('') + '</div></div>';
 if (d.friends.length) h += '<div class="rm-h" style="margin-top:12px">우리 반 친구들 <span>' + d.friends.length + '명</span></div><div class="rm-seats">' + d.friends.map(function (f) {
  return '<div class="rm-seat">' + avatar(f.av, f.name, 54) + '<div class="n">' + esc(f.name) + '</div>' + (d.peer && f.left != null ? '<div class="s">남음 ' + f.left + ' · 대기 ' + f.wait + '<br>오늘 ' + f.today + '</div>' : '') + '<div class="desk"></div></div>'; }).join('') + '</div>';
 return h + '</div>';
}
function picker(av, name) {
 var a = norm(av, name);
 return '<div class="rm-pick"><div class="rm-h">내 아바타 고르기</div><div class="rm-prev">' + avatar(a, name, 96) + '</div>'
  + '<div class="rm-opts">' + ANI.map(function (x) { return '<button type="button" data-k="' + x[0] + '" class="' + (a.k === x[0] ? 'on' : '') + '">' + avatar({ k: x[0], c: a.c, x: 0 }, x[1], 46) + '<i>' + x[1] + '</i></button>'; }).join('') + '</div>'
  + '<div class="rm-cols">' + BG.map(function (col, i) { return '<button type="button" data-c="' + i + '" class="' + (a.c === i ? 'on' : '') + '" style="background:' + col + '" aria-label="바탕색 ' + (i + 1) + '"></button>'; }).join('') + '</div>'
  + '<div class="rm-accs">' + ACC.map(function (t, i) { return '<button type="button" data-x="' + i + '" class="' + (a.x === i ? 'on' : '') + '">' + t + '</button>'; }).join('') + '</div>'
  + '<div class="row" style="margin-top:10px"><span class="sp"></span><button type="button" class="btn gh sm3" id="rmNo">닫기</button><button type="button" class="btn sm3" id="rmOk">이 모습으로</button></div></div>';
}
/* 교실 화면의 단추들. save(av) 는 서버에 저장하고 성공하면 true */
function bindStudent(d, save, redraw) {
 var open = document.getElementById('rmPick'), box = document.getElementById('rmPicker'); if (!open || !box) return;
 var pick = norm(d.me.av, d.me.name);
 function paint() {
  box.innerHTML = picker(pick, d.me.name); box.hidden = false;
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
  + d.students.map(function (s) { var m = dayMap(s.days); return '<tr><td class="nm">' + avatar(s.av, s.name, 30) + '<span>' + esc(s.name) + '<small>' + esc(s.school || '') + '</small></span></td><td><b>' + s.left + '</b>' + (s.again ? '<small>✕' + s.again + '</small>' : '') + '</td><td>' + (s.wait ? '<span class="badge gold">' + s.wait + '</span>' : '<span class="muted">0</span>') + '</td>' + wk.map(function (x, i) { return '<td class="d' + (i === 6 ? ' td' : '') + '">' + (m[x] ? m[x] : '<span class="muted">·</span>') + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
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
 + '.rm-sw{display:flex;gap:5px;align-items:center}.rm-tblw{overflow-x:auto}.rm-tbl{width:100%;border-collapse:collapse;font-size:13px;white-space:nowrap}.rm-tbl th,.rm-tbl td{border-bottom:1px solid #eadfca;padding:5px 6px;text-align:center}.rm-tbl th{font-size:11px;color:var(--mute,#6b7080);font-weight:700}.rm-tbl .nm{text-align:left;position:sticky;left:0;background:var(--card,#fffdf8)}.rm-tbl td.nm svg{vertical-align:middle;margin-right:6px}.rm-tbl td.nm span{display:inline-block;vertical-align:middle;font-weight:700}.rm-tbl small{display:block;font-size:10.5px;font-weight:500;color:var(--mute,#6b7080)}.rm-tbl .d.td{background:#f1f4fb;font-weight:700}';
var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);

window.RoomKit = { student: student, teacher: teacher, bindStudent: bindStudent, avatar: avatar };
})();
