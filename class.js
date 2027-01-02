/* 공수내모 3D 오답 교실의 흐름 — solve.html 과 함께 써요 (화면 도구 S·api·app·esc·fixStem·mathIn 등은 solve.html 것)
   복도(친구들·순위) → 교실 입장 → 내 책상에 앉기(시간 시작) → 미션 고르기 → 한 문제씩 → 나가기(시간 끝)
   서버: ac_room(164) · ac_clear(165) */
var CLS = { timer: null, poll: null, tick: 0 };
function cl(a, args) { return api(a, args, 'ac_clear'); }
function has3D() { return !!(window.Room3D && Room3D.supported()); }
function dropStage() { if (S.r3) { try { S.r3.dispose(); } catch (e) {} S.r3 = null; } }
function av(a, name, size, stamps) { return window.RoomKit ? RoomKit.avatar(a, name, size, stamps) : ''; }
function hms(sec) { sec = Math.max(0, Math.floor(sec)); var h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60, p = function (n) { return (n < 10 ? '0' : '') + n; }; return (h ? h + ':' : '') + p(m) + ':' + p(s); }
function minText(sec) { var m = Math.floor(sec / 60); return m >= 60 ? Math.floor(m / 60) + '시간 ' + (m % 60) + '분' : m ? m + '분 ' + (sec % 60) + '초' : sec + '초'; }

(function () {
 var css = '.stage3d{width:100%;height:min(62vh,560px);min-height:340px;border-radius:18px;overflow:hidden;border:1px solid #e0d2b0;background:#f3ead6;margin-bottom:10px;box-shadow:0 6px 22px rgba(60,40,10,.14)}'
  + '.stage3d.low{height:min(36vh,330px);min-height:220px}'
  + '.big{width:100%;font-size:17px;padding:14px;border-radius:14px}'
  + '.vbar{position:sticky;top:0;z-index:30;display:flex;align-items:center;gap:10px;background:#17284d;color:#fff;border-radius:14px;padding:9px 14px;margin-bottom:10px;box-shadow:0 4px 14px rgba(10,20,50,.25)}.vbar b{font-size:20px;font-variant-numeric:tabular-nums}.vbar .sp{flex:1}.vbar small{opacity:.8}'
  + '.ms{display:flex;align-items:center;gap:12px;width:100%;text-align:left;border:1.5px solid #e6d8b8;background:#fff;border-radius:14px;padding:12px 14px;margin:8px 0}.ms b{font-size:14.5px}.ms .n{min-width:58px;text-align:center;background:#f9e6e6;color:#9a2f2f;border-radius:12px;padding:6px 4px;font-size:22px;font-weight:700;line-height:1.1}.ms .n small{display:block;font-size:10px;font-weight:500}.ms .go{margin-left:auto;font-size:20px;color:#1f3a6e}'
  + '.nav{display:flex;align-items:center;gap:8px;margin-bottom:10px;flex-wrap:wrap}.nav .sp{flex:1}.dots{display:flex;gap:5px;flex-wrap:wrap}.dots button{width:30px;height:30px;border-radius:50%;border:1.5px solid #cfd5e4;background:#fff;font-size:11.5px;padding:0}.dots button.on{border:3px solid #1f3a6e;font-weight:700}.dots button.sent{background:#fbefcf;border-color:#d9b450}.dots button.again{background:#f9e6e6;border-color:#c66}'
  + '.rank{display:grid;grid-template-columns:1fr 1fr;gap:10px}@media(max-width:560px){.rank{grid-template-columns:1fr}}.rk{display:flex;align-items:center;gap:7px;padding:4px 2px;border-bottom:1px solid #eee3cb;font-size:13px}.rk .no{width:22px;text-align:center;font-weight:700}.rk .nm{flex:1;min-width:0}.rk b{font-size:16px}.rk.me{background:#fff3cd;border-radius:8px}'
  + '.gd ol{margin:6px 0 8px 18px;padding:0;line-height:1.9;font-size:13.5px}.gd .tip{background:#eef3ff;border:1px solid #cdd9f3;border-radius:10px;padding:8px 12px;font-size:13.5px;line-height:1.9}'
  + '.solc{border:2px solid #c9a55d;background:#fffdf4}.rank .lv{font-style:normal;font-size:10.5px;color:#7a5a12;font-weight:700}.solc .q{line-height:2.1}.need{height:10px;border-radius:6px;background:#eee3cb;overflow:hidden;margin-top:8px}.need i{display:block;height:100%;background:#2f7d5b;width:0;transition:width .2s}'
  + '@media(min-width:900px){.two.copy{align-items:start}.two.copy>.lft{position:sticky;top:64px;max-height:calc(100vh - 76px);overflow:auto}}'
  + '.nt img.pic{width:100%;border:1px solid #e3e6ee;border-radius:10px}';
 var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
})();

/* ───────── 시간 ───────── */
function stopClock() { clearInterval(CLS.timer); CLS.timer = null; }
async function ping() {
 if (!S.visit) return;
 CLS.pinged = Date.now();
 var j = await cl('ping', { visit: S.visit.id });
 if (S.visit && j && j.ok && j.ended) { S.visit = null; S.seq = null; stopClock(); toast('오래 자리를 비워서 시간이 끝났어요. 다시 앉아 주세요'); backToList(); }
}
function startClock() {
 stopClock(); CLS.pinged = Date.now();
 CLS.timer = setInterval(function () {
  if (!S.visit) { stopClock(); return; }
  var el = document.getElementById('tm'); if (el) el.textContent = hms((Date.now() - S.visit.start) / 1000);
  /* 30초마다 "아직 앉아 있어요" 신호 (창이 뒤로 가 타이머가 느려져도 시간으로 계산) */
  if (Date.now() - CLS.pinged >= 30000) ping();
 }, 1000);
}
document.addEventListener('visibilitychange', function () { if (!document.hidden && S.visit && Date.now() - CLS.pinged >= 5000) ping(); });
function vbar() {
 if (!S.visit) return '';
 return '<div class="vbar"><span>⏱ <b id="tm">' + hms((Date.now() - S.visit.start) / 1000) + '</b></span><small>낸 풀이 ' + (S.visit.n || 0) + '개</small><span class="sp"></span><button class="btn rose sm3" id="leave" type="button">🚪 미션 끝내고 나가기</button></div>';
}
function bindVbar() { var b = document.getElementById('leave'); if (b) b.onclick = leaveClass; }
async function leaveClass() {
 if (!S.visit) return;
 if (!confirm('미션을 끝내고 나갈까요? 시간이 여기서 멈춰요.')) return;
 var j = await cl('leave', { visit: S.visit.id });
 if (!j || !j.ok) { toast((j && j.error) || '나가지 못했어요. 다시 눌러 주세요'); return; }
 S.visit = null; S.seq = null; stopClock(); S.view = 'bye';
 var l = await api('list'); if (l && l.ok) S.list = l; await loadRoom();
 app('<div class="card" style="text-align:center"><div style="font-size:44px">🎒</div><h3>수고했어요!</h3><div class="rm-nums" style="margin:12px 0"><div class="rm-num gold"><b style="font-size:19px">' + minText(j.sec) + '</b><span>미션 시간</span></div><div class="rm-num ok"><b>' + j.n + '</b><span>낸 풀이</span></div><div class="rm-num bad"><b>' + (S.room ? S.room.me.left : '-') + '</b><span>남은 오답</span></div></div><button class="btn big" type="button" id="toHall">교실 밖으로</button></div>');
 window.scrollTo(0, 0); $('#toHall').onclick = vHall;
}

/* ───────── 복도 ───────── */
function classmates() {
 var me = S.room.me;
 return [{ name: me.name, av: me.av, left: me.left, clear: me.clear, stamps: me.stamps, me: true }].concat(S.room.friends.map(function (f) { return { name: f.name, av: f.av, left: f.left, clear: f.clear, stamps: f.stamps }; }));
}
function rankCard(list) {
 if (list.length < 2 || list.some(function (s) { return s.left == null; })) return '';
 function row(s, i, val, col) { return '<div class="rk' + (s.me ? ' me' : '') + '"><span class="no">' + (i < 3 && val > -1 ? ['🥇', '🥈', '🥉'][i] : i + 1) + '</span>' + av(s.av, s.name, 30, s.stamps) + '<span class="nm">' + esc(s.name) + (s.stamps != null ? ' <i class="lv">Lv.' + RoomKit.level(s.stamps).lv + '</i>' : '') + '</span><b style="color:' + col + '">' + val + '</b></div>'; }
 var a = list.slice().sort(function (x, y) { return (y.clear - x.clear) || (x.left - y.left) || x.name.localeCompare(y.name, 'ko'); });
 var b = list.slice().sort(function (x, y) { return (x.left - y.left) || (y.clear - x.clear) || x.name.localeCompare(y.name, 'ko'); });
 return '<div class="card"><h3>우리 반 순위</h3><div class="rank"><div><div class="rm-h">🏆 클리어한 오답 많은 순</div>' + a.map(function (s, i) { return row(s, i, s.clear, '#1d6a47'); }).join('') + '</div><div><div class="rm-h">🔥 남은 오답 적은 순</div>' + b.map(function (s, i) { return row(s, i, s.left, '#9a2f2f'); }).join('') + '</div></div></div>';
}
function vHall() {
 if (!S.room) { vList(); return; }
 S.view = 'hall'; S.pad = null; S.seq = null; S.hs = null;
 var me = S.room.me, list = classmates(), fresh = S.list.done.filter(function (d) { return d.unseen; }), d3 = has3D();
 var h = '';
 if (fresh.length) h += '<div class="card" style="border-left:4px solid #c9a55d;background:#fbf5e4"><div class="row"><b>📮 새 첨삭 ' + fresh.length + '개가 도착했어요</b><span class="sp"></span><button class="btn sm3" type="button" id="seeNew">보러 가기</button></div></div>';
 h += '<div class="rm-nums" style="margin-bottom:10px"><div class="rm-num bad"><b>' + me.left + '</b><span>남은 오답</span></div><div class="rm-num ok"><b>' + (me.clear || 0) + '</b><span>클리어한 오답</span></div><div class="rm-num gold"><b>' + me.wait + '</b><span>채점 기다림</span></div></div>';
 if (d3) h += '<div class="stage3d" id="stage"></div>';
 h += '<button class="btn rose big" type="button" id="enter">🚪 교실 들어가기</button>';
 h += '<div class="row" style="margin:10px 0"><button class="btn gh sm3" type="button" id="notes">📚 첨삭 모아 보기</button><span class="sp"></span><button class="btn gh sm3 rm-avbtn" type="button" id="rmPick" style="flex-direction:row;align-items:center;gap:6px">' + av(me.av, me.name, 30, me.stamps) + ' 내 모습 바꾸기</button></div><div id="rmPicker" hidden></div>';
 h += RoomKit.levelCard(me);
 h += rankCard(list);
 app(h);
 if (d3) S.r3 = Room3D.hall($('#stage'), { students: list, onDoor: enterClass, onPick: function (s) { if (s.me) $('#rmPick').click(); else toast(s.name + (s.left == null ? '' : ' · 남은 오답 ' + s.left + ' · 클리어 ' + s.clear)); } });
 RoomKit.bindStudent(S.room, async function (v) { var j = await api('avatar', v, 'ac_room'); if (!j || !j.ok) { toast((j && j.error) || '저장하지 못했어요'); return false; } toast('아바타를 바꿨어요'); return true; }, vHall);
 $('#enter').onclick = enterClass;
 $('#notes').onclick = function () { openNotes(); };
 var n = $('#seeNew'); if (n) n.onclick = function () { openNotes(); };
 window.scrollTo(0, 0);
}
function enterClass() { if (S.entering) return; S.entering = true; var go = function () { S.entering = false; vClass(); }; if (S.r3 && S.r3.openDoor) S.r3.openDoor(go); else go(); }

/* ───────── 교실 ───────── */
function seatList(here) {
 var h = {}; (here || []).forEach(function (x) { h[x.name] = x; });
 return classmates().sort(function (a, b) { return a.name.localeCompare(b.name, 'ko'); }).map(function (s) { return { name: s.name, av: s.av, stamps: s.stamps, me: !!s.me, here: !!h[s.name] && !s.me }; });
}
function watchSeats() {
 clearInterval(CLS.poll);
 CLS.poll = setInterval(async function () {
  if ((S.view !== 'class' && S.view !== 'desk') || !S.r3 || !S.r3.setSeats) return;
  var p = await cl('present'); if (p && p.ok && S.r3 && S.r3.setSeats) { S.r3.setSeats(p.seats); var e = $('#here'); if (e) e.textContent = hereText(p.seats); }
 }, 20000);
}
function hereText(seats) { var n = (seats || []).filter(function (x) { return !x.me; }).length; return n ? '지금 ' + n + '명이 앉아서 풀고 있어요' : '아직 앉아 있는 친구가 없어요'; }
async function vClass() {
 S.view = 'class'; S.pad = null;
 var p = await cl('present'), seats = p && p.ok ? p.seats : [], d3 = has3D();
 if (S.view !== 'class') return;
 var h = '<div class="nav"><button class="btn gh sm3" id="out2" type="button">← 교실 밖</button><b>교실</b><span class="sp"></span><span class="muted sm" id="here">' + hereText(seats) + '</span></div>';
 if (d3) h += '<div class="stage3d" id="stage"></div>';
 else h += '<div class="card"><div class="rm-seats">' + seatList(seats).map(function (s) { return '<div class="rm-seat" style="opacity:' + (s.here || s.me ? 1 : .35) + '">' + av(s.av, s.name, 54, s.stamps) + '<div class="n">' + esc(s.name) + '</div><div class="desk"></div></div>'; }).join('') + '</div></div>';
 h += '<button class="btn rose big" type="button" id="sit">🪑 내 자리에 앉기 (시간 시작)</button>';
 app(h);
 if (d3) { S.r3 = Room3D.room($('#stage'), { seats: seatList(seats), onDesk: sitDown }); S.r3.setSeats(seats); }
 $('#sit').onclick = sitDown; $('#out2').onclick = vHall; watchSeats(); window.scrollTo(0, 0);
}
async function sitDown() {
 if (S.sitting) return; S.sitting = true;
 var j = await cl('sit');
 S.sitting = false;
 if (!j || !j.ok) { toast((j && j.error) || '앉지 못했어요. 다시 눌러 주세요'); return; }
 S.visit = { id: j.visit, start: Date.now() - j.elapsed * 1000, n: 0 }; startClock();
 var b = $('#sit'); if (b) b.disabled = true;
 if (S.r3 && S.r3.sit) S.r3.sit(function () { vDesk(); }); else vDesk();
}

/* ───────── 내 책상: 미션 고르기 ───────── */
function missions() {
 var G = [], m = {};
 S.list.items.forEach(function (x) { if (!m[x.exam_id]) { m[x.exam_id] = { id: x.exam_id, name: x.exam, items: [] }; G.push(m[x.exam_id]); } m[x.exam_id].items.push(x); });
 return G;
}
function mKind(name) { return /^공수내모 [0-9]+회/.test(name) ? ['동형 모의고사', '해설 따라 쓰기'] : /^공수내모 과제/.test(name) ? ['과제', '풀이 쓰기'] : /^공수내모 원본/.test(name) ? ['원본', '풀이 쓰기'] : ['미션', '풀이 쓰기']; }
async function vDesk() {
 if (!S.visit) { vHall(); return; }
 S.view = 'desk'; S.pad = null; S.seq = null;
 var G = missions(), d3 = has3D(), total = S.list.items.length;
 var h = vbar();
 if (d3) h += '<div class="stage3d low" id="stage"></div>';
 h += '<div class="card"><h3>📋 내 책상 — 남은 오답 ' + total + '개</h3>';
 if (!G.length) h += '<div class="muted">남은 오답이 하나도 없어요. 👏 나가기를 눌러 주세요.</div>';
 G.forEach(function (g) {
  var k = mKind(g.name), sent = g.items.filter(function (x) { return x.state === 'sent'; }).length;
  h += '<button type="button" class="ms" data-ms="' + g.id + '"><span class="n">' + g.items.length + '<small>남은 오답</small></span><span><b>' + esc(g.name) + '</b><br><span class="muted sm">' + k[0] + ' · ' + k[1] + (sent ? ' · 낸 것 ' + sent + '개 채점 대기' : '') + '</span></span><span class="go">›</span></button>';
 });
 h += '</div><div class="row" style="margin-bottom:10px"><button class="btn gh sm3" type="button" id="notes">📚 첨삭 모아 보기</button></div>' + handCard();
 app(h); bindVbar(); bindHand();
 if (d3) {
  var p = await cl('present'); if (S.view !== 'desk' || !$('#stage')) return;
  S.r3 = Room3D.room($('#stage'), { seats: seatList(p && p.ok ? p.seats : []) }); S.r3.setSeats(p && p.ok ? p.seats : []); S.r3.seatNow(); watchSeats();
 }
 document.querySelectorAll('[data-ms]').forEach(function (b) { b.onclick = function () { startMission(b.dataset.ms); }; });
 $('#notes').onclick = function () { openNotes(); };
 window.scrollTo(0, 0);
}
function startMission(id) {
 var g = missions().filter(function (x) { return x.id === id; })[0]; if (!g) { vDesk(); return; }
 S.seq = { id: id, name: g.name, list: g.items };
 var first = g.items.filter(function (x) { return x.state !== 'sent'; })[0] || g.items[0];
 openQ(id, first.no);
}
/* 문제 화면 위: 문제 번호 이동 */
function seqBar(no) {
 if (!S.seq || S.seq.id !== S.cur.exam_id) return '';
 var L = S.seq.list, i = L.map(function (x) { return x.no; }).indexOf(no);
 return '<div class="nav"><div class="dots">' + L.map(function (x) { return '<button type="button" data-q="' + x.no + '" class="' + x.state + (x.no === no ? ' on' : '') + '">' + (x.no > 1000 ? '서' + (x.no - 1000) : x.no) + '</button>'; }).join('') + '</div><span class="sp"></span><button class="btn gh sm3" type="button" data-step="-1"' + (i > 0 ? '' : ' disabled') + '>← 이전</button><span class="muted sm">' + (i + 1) + ' / ' + L.length + '</span><button class="btn gh sm3" type="button" data-step="1"' + (i >= 0 && i < L.length - 1 ? '' : ' disabled') + '>다음 →</button></div>';
}
function bindSeq(no) {
 if (!S.seq) return;
 var L = S.seq.list, i = L.map(function (x) { return x.no; }).indexOf(no);
 document.querySelectorAll('[data-q]').forEach(function (b) { b.onclick = function () { openQ(S.seq.id, +b.dataset.q); }; });
 document.querySelectorAll('[data-step]').forEach(function (b) { b.onclick = function () { var x = L[i + (+b.dataset.step)]; if (x) openQ(S.seq.id, x.no); }; });
}
/* 하나 낸 뒤: 아직 안 낸 다음 문제로 */
async function afterSubmit(eid, no) {
 if (S.visit) S.visit.n++;
 var l = await api('list'); if (l && l.ok) S.list = l;
 var g = missions().filter(function (x) { return x.id === eid; })[0];
 if (!S.seq || !g) { backToList(); return; }
 S.seq.list = g.items;
 var todo = g.items.filter(function (x) { return x.state === 'new' || x.state === 'again' || x.state === 'checked'; });
 var next = todo.filter(function (x) { return x.no > no; })[0] || todo[0];
 if (next) openQ(eid, next.no);
 else { toast('이 미션의 풀이를 모두 냈어요! 👏'); vDesk(); }
}

/* ───────── 해설 따라 쓰기 · 풀이 가이드 ───────── */
function unitTip(u) {
 u = String(u || '');
 var B = String.fromCharCode(92), m = function (t) { return B + '(' + t.split('~').join(B) + B + ')'; };
 var T = [
  ['무리', m('y=~sqrt{a(x-p)}+q') + ' 꼴로 고쳐 시작점과 뻗는 방향을 먼저 그리기. 근호 안 ' + m('~ge 0') + ' 확인'],
  ['유리', m('y=~dfrac{k}{x-p}+q') + ' 꼴로 고쳐 점근선 두 개부터 그리기'],
  ['이동', '평행이동은 ' + m('x') + ' 대신 ' + m('x-a') + ', ' + m('y') + ' 대신 ' + m('y-b') + '. 대칭이동은 무엇에 대한 대칭인지 먼저 쓰기'],
  ['집합', '원소를 직접 나열하거나 벤다이어그램 그리기. ' + m('n(A~cup B)=n(A)+n(B)-n(A~cap B)')],
  ['명제', '가정 ' + m('p') + ' 와 결론 ' + m('q') + ' 를 나눠 쓰고 진리집합으로 바꾸기 (' + m('p~to q') + ' 가 참이면 ' + m('P~subset Q') + ')'],
  ['부등식', '산술평균·기하평균은 <b>양수 조건</b>과 <b>등호가 되는 조건</b>을 꼭 쓰기'],
  ['함수', '정의역·치역을 먼저 쓰고, 합성함수는 안쪽부터. 역함수는 ' + m('f(a)=b ~Leftrightarrow f^{-1}(b)=a')],
  ['원의', m('(x-a)^2+(y-b)^2=r^2') + ' 꼴로 고쳐 중심·반지름부터. 직선과의 관계는 중심에서 직선까지 거리 ' + m('d') + ' 와 ' + m('r') + ' 비교'],
  ['직선', '기울기와 지나는 점부터 찾기: ' + m('y-y_1=m(x-x_1)') + '. 수직이면 기울기의 곱이 ' + m('-1')],
  ['좌표', '점을 좌표평면에 먼저 찍고, 거리 공식과 내분점 공식 중 무엇을 쓸지 적기']
 ];
 for (var i = 0; i < T.length; i++) if (u.indexOf(T[i][0]) >= 0) return T[i][1];
 return '문제에서 <b>구하라는 것</b>에 밑줄을 긋고, 주어진 조건을 식으로 바꿔 쓰기부터';
}
function guideCard(unit, essay) {
 return '<div class="card gd"><h3>✏️ 이렇게 써 보세요</h3><ol><li><b>구하는 것</b> — 한 줄로</li><li><b>주어진 조건</b> — 식이나 그림으로</li><li><b>쓸 개념·공식</b></li><li><b>풀이</b> — 한 줄에 식 하나씩, 이유도 짧게</li><li><b>답과 확인</b> — 조건에 맞는지 다시 보기' + (essay ? ' (서술형은 과정이 점수예요)' : '') + '</li></ol><div class="tip">💡 ' + (unit && unit !== '서술형' ? '<b>' + esc(unit) + '</b> · ' : '') + unitTip(unit) + '</div></div>';
}
/* 풀이 칸에 옅게 찍어 두는 칸 이름 (낸 그림에도 같이 들어가요) */
var GUIDE_H = 1480;
function guideBg(g) {
 [['① 구하는 것', 34], ['② 주어진 조건', 190], ['③ 쓸 개념·공식', 390], ['④ 풀이', 560], ['⑤ 답과 확인', 1310]].forEach(function (x, i) {
  g.save(); g.font = '700 26px "Noto Sans KR",sans-serif'; g.fillStyle = '#9aa7c4'; g.fillText(x[0], 16, x[1]);
  if (i) { g.strokeStyle = '#cbd3e6'; g.lineWidth = 1.5; g.setLineDash([9, 9]); g.beginPath(); g.moveTo(8, x[1] - 30); g.lineTo(992, x[1] - 30); g.stroke(); }
  g.restore();
 });
}
/* 해설 쓰기: 어느 정도는 써야 낼 수 있어요 (노트 사진을 붙여도 돼요) */
var NEED = { n: 25, len: 3500 };
function inkRatio() {
 var n = 0, len = 0; ((S.pad && S.pad.strokes) || []).forEach(function (s) { n++; for (var i = 1; i < s.p.length; i++) len += Math.hypot(s.p[i][0] - s.p[i - 1][0], s.p[i][1] - s.p[i - 1][1]); });
 return Math.min(1, n / NEED.n, len / NEED.len);
}
function needPaint() {
 if (!S.copy) return;
 var b = $('#send'), bar = $('#need i'), msg = $('#needMsg'); if (!b) return;
 if (S.bk) {
  var t = S.bk.total(), f = S.bk.filled(), full = S.shot || f >= t;
  b.disabled = !full; if (bar) bar.style.width = (S.shot || !t ? 100 : Math.round(f / t * 100)) + '%';
  if (msg) msg.textContent = full ? '이제 낼 수 있어요. 빈칸을 한 번 더 읽어 보세요.' : '빈칸 ' + f + ' / ' + t + ' · ' + (t - f) + '개 남았어요';
  return;
 }
 var r = S.shot ? 1 : inkRatio();
 b.disabled = r < 1; if (bar) bar.style.width = Math.round(r * 100) + '%';
 if (msg) msg.textContent = r >= 1 ? '이제 낼 수 있어요. 빠뜨린 줄이 없는지 한 번 더 보세요.' : '해설을 따라 쓰면 막대가 차요 (' + Math.round(r * 100) + '%). 노트에 썼다면 사진을 붙여 주세요.';
}
function solCard(pr) {
 var an = pr.an || '';
 return '<div class="card solc"><h3>📖 해설 — 보면서 손으로 따라 써 보세요</h3>' + (an ? '<div class="ans"><b>정답</b> <span class="q">' + (/^[1-5]$/.test(an) ? CIRC[an - 1] : fixStem(an)) + '</span></div>' : '') + '<div class="q">' + fixStem(pr.so) + '</div></div>';
}

/* ───────── 선생님: 해설집 올리기 (동형 오답의 빈칸 해설) ───────── */
function bookUpCard() {
 return '<div class="card"><div class="row"><h3 style="margin:0">📘 해설집 올리기</h3><span class="muted sm" id="bkHave">확인하는 중...</span><span class="sp"></span><label class="btn sm3" style="cursor:pointer">해설집 파일 고르기<input type="file" id="bkUp" multiple accept=".html,text/html" hidden></label></div>'
  + '<div class="muted sm" style="margin-top:6px">「공수내모 교재 ▸ 해설집」 폴더의 <b>…동형_해설집.html</b> 을 한꺼번에 골라 주세요. 고친 해설집은 다시 올리면 바뀌어요.</div><div id="bkLog" class="sm" style="margin-top:6px"></div></div>';
}
async function bookHave() {
 var j = await cl('book_list'), e = $('#bkHave'); if (!e) return;
 if (!j || !j.ok) { e.textContent = (j && j.error) || '서버 준비 전이에요'; return; }
 var r = j.items.map(function (x) { return x.round; });
 e.textContent = r.length ? '올린 해설집 ' + r.length + '권 (' + r.join(', ') + '회)' : '아직 올린 해설집이 없어요';
}
function bindBookUp() {
 var inp = $('#bkUp'); if (!inp) return;
 bookHave();
 inp.onchange = async function () {
  var files = [].slice.call(this.files || []), log = $('#bkLog'), ok = 0, bad = [], done = 0; this.value = ''; if (!files.length) return;
  for (var i = 0; i < files.length; i++) {
   var f = files[i];
   if (log) log.textContent = (i + 1) + ' / ' + files.length + ' 올리는 중 — ' + f.name;
   try {
    var b = BookFill.parse(await f.text(), f.name), j = await cl('book_put', b);
    if (!j || !j.ok) throw new Error((j && j.error) || '서버에 올리지 못했어요');
    ok++;
   } catch (e) { bad.push(f.name + ' — ' + e.message); }
   done++;
  }
  if (log) log.innerHTML = '<b>' + ok + '권 올렸어요.</b>' + (bad.length ? '<br><span style="color:#9a2f2f">' + bad.map(esc).join('<br>') + '</span>' : '');
  bookHave();
 };
}

/* ───────── 첨삭 모아 보기 ───────── */
async function openNotes(sid) {
 var j = await cl('notes', sid ? { sid: sid } : {});
 if (!j || !j.ok) { toast((j && j.error) || '불러오지 못했어요'); return; }
 S.view = 'notes'; S.pad = null;
 var h = (S.visit ? vbar() : '') + '<div class="nav"><button class="btn gh sm3" id="back" type="button">← 돌아가기</button><b>📚 ' + (j.staff ? esc(j.name || '') + ' 학생의 ' : '') + '오답 첨삭 ' + j.items.length + '개</b></div>';
 h += j.items.length ? j.items.map(function (x) { return '<div class="card nt" data-nid="' + x.id + '"><div class="row"><b>' + esc(x.label) + '</b><span class="muted sm">' + esc(x.exam) + '</span><span class="sp"></span>' + verdictBadge(x.verdict) + (x.unseen && !j.staff ? '<span class="badge gold">새 첨삭</span>' : '') + '<span class="muted sm">' + md(x.at) + '</span></div><div class="nb muted sm" style="margin-top:8px">불러오는 중...</div></div>'; }).join('')
  : '<div class="card"><div class="muted">아직 받은 첨삭이 없어요. 풀이를 숙제함에 내면 선생님이 첨삭해 줘요.</div></div>';
 app(h); bindVbar(); window.scrollTo(0, 0);
 $('#back').onclick = function () { if (S.staff) backToInbox(); else backToList(); };
 async function load(card) {
  var r = await cl('note', { id: +card.dataset.nid }), box = card.querySelector('.nb');
  if (!r || !r.ok) { box.textContent = (r && r.error) || '불러오지 못했어요'; return; }
  var pr = r.problem || {}; Object.assign(S.figs, pr.figs || {});
  var t = pr.stem ? '<div class="q">' + fixStem(pr.stem) + '</div>' : '';
  if (!r.essay && pr.ch && pr.ch.length) t += '<div class="q">' + pr.ch.slice(0, 5).map(function (c, i) { return '<div class="row" style="flex-wrap:nowrap"><b>' + CIRC[i] + '</b><div>' + fixStem(typeof c === 'string' ? c : (c && c.html) || '') + '</div></div>'; }).join('') + '</div>';
  t += '<div class="rm-h" style="margin-top:10px">' + (r.marked ? '✍️ 선생님이 첨삭한 내 풀이' : '내가 낸 풀이') + '</div><img class="pic" alt="첨삭한 풀이" src="' + r.img + '">';
  if (r.comment) t += '<div class="cm">' + esc(r.comment) + '</div>';
  if (r.copy && pr.so) t += '<details style="margin-top:8px"><summary><b>해설 다시 보기</b></summary><div class="q">' + fixStem(pr.so) + '</div></details>';
  box.className = 'nb'; box.innerHTML = t; mathIn(box);
 }
 var cards = [].slice.call(document.querySelectorAll('[data-nid]'));
 if (window.IntersectionObserver) { var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); load(e.target); } }); }, { rootMargin: '300px' }); cards.forEach(function (c) { io.observe(c); }); }
 else cards.forEach(load);
}

/* ───────── 선생님: 3D 교실 · 시간 기록 · 학생 화면 미리보기 ───────── */
async function vStaffHall() {
 await loadRoom(); if (!S.room) { toast('교실 서버 준비 전이에요'); return; }
 var p = await cl('present'), seats = p && p.ok ? p.seats : [], d3 = has3D();
 S.view = 'shall'; S.pad = null;
 var list = S.room.students.map(function (s) { return { id: s.id, name: s.name, av: s.av, left: s.left, clear: s.clear || 0, stamps: s.stamps }; });
 var h = '<div class="nav"><button class="btn gh sm3" id="back" type="button">← 제출함</button><b>🏫 교실 밖</b><span class="sp"></span><span class="muted sm">지금 앉아 있는 학생 ' + seats.length + '명' + (seats.length ? ' — ' + seats.map(function (s) { return esc(s.name) + ' ' + Math.floor(s.sec / 60) + '분'; }).join(', ') : '') + '</span></div>';
 if (d3) h += '<div class="stage3d" id="stage"></div><div class="muted sm" style="margin:-4px 0 10px">아이를 누르면 그 학생이 보는 화면을 볼 수 있어요.</div>';
 h += '<div class="row" style="margin-bottom:10px"><button class="btn sm3" type="button" id="inRoom">🚪 교실 안 보기</button></div>';
 app(h, true);
 if (d3) S.r3 = Room3D.hall($('#stage'), { students: list, onDoor: function () { S.r3.openDoor(staffRoom); }, onPick: function (s) { peek(s.id); } });
 $('#back').onclick = backToInbox; $('#inRoom').onclick = staffRoom; window.scrollTo(0, 0);
}
async function staffRoom() {
 var p = await cl('present'), seats = p && p.ok ? p.seats : [];
 S.view = 'sroom'; S.pad = null;
 var all = S.room.students.slice().sort(function (a, b) { return a.name.localeCompare(b.name, 'ko'); }), here = {}; seats.forEach(function (s) { here[s.name] = s; });
 var h = '<div class="nav"><button class="btn gh sm3" id="back" type="button">← 교실 밖</button><b>교실 안</b><span class="sp"></span><span class="muted sm">' + seats.length + '명이 앉아 있어요</span></div>' + (has3D() ? '<div class="stage3d" id="stage"></div>' : '');
 app(h, true);
 if (has3D()) { S.r3 = Room3D.room($('#stage'), { seats: all.map(function (s) { return { name: s.name, av: s.av, stamps: s.stamps, here: !!here[s.name] }; }), board: '선생님 화면' }); S.r3.setSeats(seats); }
 $('#back').onclick = vStaffHall; window.scrollTo(0, 0);
}
async function vVisits() {
 var j = await cl('visits'); if (!j || !j.ok) { toast((j && j.error) || '불러오지 못했어요'); return; }
 S.view = 'visits'; S.pad = null;
 var h = '<div class="nav"><button class="btn gh sm3" id="back" type="button">← 제출함</button><b>⏱ 교실 시간 기록</b></div>';
 h += '<div class="card"><h3>최근 7일 합계</h3>' + (j.week.length ? '<table class="tw">' + j.week.map(function (w) { return '<tr><td><b>' + esc(w.name) + '</b></td><td>' + minText(w.sec) + '</td><td class="muted sm">' + w.times + '번 앉음</td></tr>'; }).join('') + '</table>' : '<div class="muted">아직 기록이 없어요.</div>') + '</div>';
 h += '<div class="card"><h3>앉은 기록</h3>' + (j.items.length ? '<div class="rm-tblw"><table class="rm-tbl"><thead><tr><th class="nm">학생</th><th>앉은 때</th><th>나간 때</th><th>걸린 시간</th><th>낸 풀이</th></tr></thead><tbody>' + j.items.map(function (r) { return '<tr><td class="nm"><span>' + esc(r.name) + '<small>' + esc(r.school || '') + '</small></span></td><td>' + md(r.in) + '</td><td>' + (r.live ? '<span class="badge ok">앉아 있음</span>' : r.out ? md(r.out) : '<span class="muted sm">나가기 안 누름</span>') + '</td><td><b>' + minText(r.sec) + '</b></td><td>' + r.n + '</td></tr>'; }).join('') + '</tbody></table></div>' : '<div class="muted">아직 기록이 없어요.</div>') + '<div class="muted sm" style="margin-top:6px">나가기를 안 누르고 닫으면, 화면이 켜져 있던 마지막 때까지로 계산해요.</div></div>';
 app(h, true); $('#back').onclick = backToInbox; window.scrollTo(0, 0);
}
async function peek(sid) {
 var j = await cl('peek', { sid: sid }); if (!j || !j.ok) { toast((j && j.error) || '불러오지 못했어요'); return; }
 S.view = 'peek'; S.pad = null;
 var me = j.me, G = [], m = {};
 j.items.forEach(function (x) { if (!m[x.exam_id]) { m[x.exam_id] = { name: x.exam, items: [] }; G.push(m[x.exam_id]); } m[x.exam_id].items.push(x); });
 var h = '<div class="nav"><button class="btn gh sm3" id="back" type="button">← 제출함</button><b>👀 ' + esc(me.name) + ' 학생이 보는 책상</b><span class="sp"></span><button class="btn gh sm3" id="pn" type="button">📚 받은 첨삭</button></div>';
 h += '<div class="card"><div class="rm-me">' + av(me.av, me.name, 70) + '<div class="rm-mebox"><div class="rm-nums"><div class="rm-num bad"><b>' + me.left + '</b><span>남은 오답</span></div><div class="rm-num ok"><b>' + (me.clear || 0) + '</b><span>클리어한 오답</span></div><div class="rm-num gold"><b>' + me.wait + '</b><span>채점 기다림</span></div></div></div></div></div>';
 h += '<div class="card"><h3>📋 남은 오답</h3>' + (G.length ? G.map(function (g) { var k = mKind(g.name); return '<div class="rm-h" style="margin-top:10px">' + esc(g.name) + ' <span>' + g.items.length + '개 · ' + k[1] + '</span></div><div class="chips">' + g.items.map(function (x) { return '<button type="button" class="chip ' + x.state + '" data-pq="' + x.exam_id + '|' + x.no + '">' + esc(x.label) + '<small>' + esc(x.state === 'sent' ? '채점 대기' : x.state === 'again' ? '다시 풀기' : x.unit || '') + '</small></button>'; }).join('') + '</div>'; }).join('') : '<div class="muted">남은 오답이 없어요.</div>') + '</div>';
 app(h); window.scrollTo(0, 0);
 $('#back').onclick = backToInbox; $('#pn').onclick = function () { openNotes(sid); };
 document.querySelectorAll('[data-pq]').forEach(function (b) { b.onclick = function () { var q = b.dataset.pq.split('|'); peekQ(sid, q[0], +q[1], me.name); }; });
}
async function peekQ(sid, eid, no, name) {
 var j = await cl('peek_q', { sid: sid, exam_id: eid, no: no }); if (!j || !j.ok) { toast((j && j.error) || '열지 못했어요'); return; }
 S.view = 'peekq'; var pr = j.problem || {}; S.figs = pr.figs || {};
 var h = '<div class="nav"><button class="btn gh sm3" id="back" type="button">← ' + esc(name) + ' 책상</button><b>' + esc(j.label) + '</b><span class="muted sm">' + esc(j.exam) + '</span></div>';
 h += '<div class="card">' + (pr.stem ? '<div class="q">' + fixStem(pr.stem) + '</div>' : '<div class="muted sm">문제 DB 에서 본문을 찾지 못했어요.</div>');
 if (!j.essay && pr.ch && pr.ch.length) h += '<div class="q">' + pr.ch.slice(0, 5).map(function (c, i) { return '<div class="row" style="flex-wrap:nowrap"><b>' + CIRC[i] + '</b><div>' + fixStem(typeof c === 'string' ? c : (c && c.html) || '') + '</div></div>'; }).join('') + '</div>';
 h += '</div>';
 if (j.copy && j.book) h += '<div class="muted sm" style="margin-bottom:6px">학생 화면에는 아래 해설집 쪽이 빈칸 상태로 떠요.</div><div class="card solc"><div id="bookBox"></div></div>';
 else if (j.copy && pr.so) h += '<div class="muted sm" style="margin-bottom:6px">해설집을 아직 올리지 않은 회차라, 학생 화면에는 아래 정답·해설이 보여요.</div>' + solCard(pr);
 else h += guideCard(j.unit, j.essay) + '<div class="card"><h3>정답·해설 <span class="badge">선생님만</span></h3>' + (pr.an ? '<div class="ans"><b>정답</b> <span class="q">' + (/^[1-5]$/.test(pr.an) && !j.essay ? CIRC[pr.an - 1] : fixStem(pr.an)) + '</span></div>' : '') + (pr.so ? '<div class="q">' + fixStem(pr.so) + '</div>' : '<div class="muted sm">등록된 해설이 없어요.</div>') + '</div>';
 if (j.subs.length) h += '<div class="card"><h3>낸 풀이</h3>' + j.subs.map(function (s) { return '<div class="li" data-sv="' + s.id + '"><b>' + md(s.at) + '</b><span class="sp"></span>' + (s.status === 'done' ? verdictBadge(s.verdict) : '<span class="badge gold">채점 대기</span>') + '</div>'; }).join('') + '<div class="muted sm">누르면 첨삭 화면이 열려요.</div></div>';
 var a = app(h); mathIn(a); window.scrollTo(0, 0);
 if (j.copy && j.book && window.BookFill) BookFill.mount($('#bookBox'), { round: j.book.round, css: j.book.css, html: j.book.html, readonly: true });
 $('#back').onclick = function () { peek(sid); };
 document.querySelectorAll('[data-sv]').forEach(function (b) { b.onclick = function () { openSub(+b.dataset.sv); }; });
}
