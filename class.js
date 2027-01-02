/* 공수내모 3D 오답 교실의 흐름 — solve.html 과 함께 써요 (화면 도구 S·api·app·esc·fixStem·mathIn 등은 solve.html 것)
   걸어 다니는 3D(world3d.js): 복도 → 교실 → 빈자리에 앉기(시간 시작) → 책상의 MEN BOOK → 미션 → 한 문제씩 → 나가기(시간 끝)
   서버: ac_room(164) · ac_clear(165) · ac_live(166, 없으면 말 걸기만 빠져요) */
var CLS = { timer: null, poll: null, tick: 0 };
function cl(a, args) { return api(a, args, 'ac_clear'); }
function has3D() { return !!(window.Room3D && Room3D.supported()); }
function dropStage() { if (S.r3) { try { if (S.r3.state) S.wpos = S.r3.state(); S.r3.dispose(); } catch (e) {} S.r3 = null; } }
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
  + '.nt img.pic{width:100%;border:1px solid #e3e6ee;border-radius:10px}'
  + '.w3d{position:relative;margin-bottom:6px}.stage3d.w3{position:relative;height:min(72vh,640px);min-height:430px;margin:0}'
  + '.w3top{position:absolute;left:10px;right:10px;top:10px;pointer-events:none}.w3chip{display:inline-block;background:rgba(23,40,77,.86);color:#fff;border-radius:20px;padding:5px 12px;font-size:12.5px}'
  + '.w3log{display:flex;flex-direction:column;align-items:flex-start;gap:3px;margin-top:6px}.w3log div{background:rgba(255,255,255,.92);border-radius:10px;padding:3px 9px;font-size:12.5px;max-width:78%;box-shadow:0 1px 4px rgba(0,0,0,.15)}.w3log i{font-style:normal;color:#6a7392}'
  + '.w3acts{position:absolute;right:10px;bottom:10px;display:flex;flex-direction:column;align-items:flex-end;gap:7px}.w3acts .btn{box-shadow:0 3px 10px rgba(0,0,0,.28)}.w3z{display:flex;gap:6px}.w3z button{width:38px;height:38px;border-radius:50%;border:1px solid #cfd5e4;background:rgba(255,255,255,.94);font-size:18px;padding:0}'
  + '.joy{position:absolute;left:12px;bottom:12px;width:104px;height:104px;border-radius:50%;background:rgba(23,40,77,.24);border:2px solid rgba(255,255,255,.8);touch-action:none;cursor:pointer}.joy i{position:absolute;left:50%;top:50%;width:46px;height:46px;margin:-23px 0 0 -23px;border-radius:50%;background:rgba(255,255,255,.94);box-shadow:0 2px 8px rgba(0,0,0,.3);pointer-events:none}'
  + '.w3panel{position:absolute;left:8px;right:8px;bottom:8px;max-height:82%;overflow:auto;background:rgba(255,253,248,.98);border:2px solid #c9a55d;border-radius:16px;padding:12px 14px;box-shadow:0 10px 30px rgba(0,0,0,.32);z-index:5;max-width:520px;margin:0 auto}.w3x{position:sticky;top:0;float:right;border:0;background:#eee6d2;border-radius:50%;width:30px;height:30px;padding:0}'
  + '.w3say{display:flex;gap:6px;align-items:center}.w3say input{flex:1;min-width:0;margin:0}.w3to{border:1px solid #c9a55d;background:#fff3cd;border-radius:14px;padding:5px 9px;font-size:12.5px;white-space:nowrap}.w3quick{display:flex;gap:5px;flex-wrap:wrap;margin-top:5px}.w3quick button{border:1px solid #d9d2bd;background:#fff;border-radius:14px;padding:4px 10px;font-size:12.5px}';
 var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
})();

/* ───────── 시간 ───────── */
function stopClock() { clearInterval(CLS.timer); CLS.timer = null; }
async function ping() {
 if (!S.visit) return;
 CLS.pinged = Date.now();
 var j = await cl('ping', { visit: S.visit.id });
 if (S.visit && j && j.ok && j.ended) { S.visit = null; S.seq = null; stopClock(); S.seat = null; toast('오래 자리를 비워서 시간이 끝났어요. 다시 앉아 주세요'); backToList(); }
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
 S.visit = null; S.seq = null; S.seat = null; S.wpos = null; stopClock(); S.view = 'bye'; liveStop();
 var l = await api('list'); if (l && l.ok) S.list = l; await loadRoom();
 app('<div class="card" style="text-align:center"><div style="font-size:44px">🎒</div><h3>수고했어요!</h3><div class="rm-nums" style="margin:12px 0"><div class="rm-num gold"><b style="font-size:19px">' + minText(j.sec) + '</b><span>미션 시간</span></div><div class="rm-num ok"><b>' + j.n + '</b><span>낸 풀이</span></div><div class="rm-num bad"><b>' + (S.room ? S.room.me.left : '-') + '</b><span>남은 오답</span></div></div><button class="btn big" type="button" id="toHall">교실 밖으로</button></div>');
 window.scrollTo(0, 0); $('#toHall').onclick = vHall;
}

/* ───────── 걸어 다니는 3D 공간: 복도 → 깜빡이는 문 → 교실 → 빈자리 → 책상의 MEN BOOK ───────── */
var LIVE = { timer: null, at: 0, after: 0, peers: [], log: [], chat: true, off: false, busy: false, to: null };
function live(a, args) { return api(a, args, 'ac_live'); }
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
function vHall() { vWorld({ spawn: S.visit ? (S.seat != null ? 'seat' : 'inside') : 'hall' }); }
function vClass() { vWorld({ spawn: 'inside' }); }
function vDesk(openIt) { if (!S.visit) { vHall(); return; } vWorld({ spawn: S.seat != null ? 'seat' : 'inside', openBook: openIt === true }); }

function vWorld(opt) {
 var staff = !!S.staff;
 if (!S.room) { if (staff) backToInbox(); else vList(); return; }
 var me = staff ? { name: 'MATHY YURI', staff: true, admin: !!S.room.admin } : S.room.me;
 var list = staff ? S.room.students.map(function (s) { return { id: s.id, name: s.name, av: s.av, left: s.left, clear: s.clear || 0, stamps: s.stamps }; }) : classmates();
 var d3 = has3D() && !!Room3D.world, h = '<div id="vb">' + vbar() + '</div>';
 S.view = 'world'; S.pad = null; S.seq = null; S.hs = null;
 if (staff) h += '<div class="nav"><button class="btn gh sm3" id="back" type="button">← 제출함</button><b>🏫 3D 교실</b><span class="sp"></span><button class="btn gh sm3" id="chatlog" type="button">📝 말한 기록</button></div>';
 var fresh = staff ? [] : S.list.done.filter(function (d) { return d.unseen; });
 if (fresh.length && !S.visit) h += '<div class="card" style="border-left:4px solid #c9a55d;background:#fbf5e4"><div class="row"><b>📮 새 첨삭 ' + fresh.length + '개가 도착했어요</b><span class="sp"></span><button class="btn sm3" type="button" id="seeNew">보러 가기</button></div></div>';
 if (d3) h += '<div class="w3d"><div class="stage3d w3" id="stage"></div><div class="w3top"><span class="w3chip" id="wchip"></span><div class="w3log" id="wlog"></div></div><div class="w3acts" id="wacts"></div><div class="w3panel" id="wpanel" hidden></div></div>'
  + '<div id="wsay"></div><div class="muted sm" style="margin:4px 0 12px">바닥을 누르면 걸어가요 · 화면을 끌면 둘러보고 · 왼쪽 아래 동그라미(컴퓨터는 방향키)로도 움직여요' + (staff ? ' · 아이를 누르면 말 걸기와 책상 보기' : ' · 친구를 누르면 말 걸기') + '</div>';
 else h += '<div class="card">이 기기에서는 3D 화면을 열 수 없어요. 아래에서 바로 풀 수 있어요.</div><div id="wplain"></div>';
 if (!staff) {
  h += '<div id="wbelow">';
  if (!S.visit) h += '<div class="rm-nums" style="margin-bottom:10px"><div class="rm-num bad"><b>' + me.left + '</b><span>남은 오답</span></div><div class="rm-num ok"><b>' + (me.clear || 0) + '</b><span>클리어한 오답</span></div><div class="rm-num gold"><b>' + me.wait + '</b><span>채점 기다림</span></div></div>'
   + '<div class="row" style="margin:10px 0"><button class="btn gh sm3" type="button" id="notes">📚 첨삭 모아 보기</button><span class="sp"></span><button class="btn gh sm3 rm-avbtn" type="button" id="rmPick" style="flex-direction:row;align-items:center;gap:6px">' + av(me.av, me.name, 30, me.stamps) + ' 내 모습 바꾸기</button></div><div id="rmPicker" hidden></div>'
   + RoomKit.levelCard(me) + rankCard(list);
  else h += '<div class="row" style="margin-bottom:10px"><button class="btn gh sm3" type="button" id="notes">📚 첨삭 모아 보기</button></div>' + handCard();
  h += '</div>';
 }
 app(h, staff); bindVbar(); if (!staff && S.visit) bindHand();
 if (staff) { $('#back').onclick = backToInbox; $('#chatlog').onclick = vChatLog; }
 else {
  var nb = $('#notes'); if (nb) nb.onclick = function () { openNotes(); };
  var sn = $('#seeNew'); if (sn) sn.onclick = function () { openNotes(); };
  if (!S.visit) RoomKit.bindStudent(S.room, async function (v) { var j = await api('avatar', v, 'ac_room'); if (!j || !j.ok) { toast((j && j.error) || '저장하지 못했어요'); return false; } toast('아바타를 바꿨어요'); return true; }, vHall);
 }
 window.scrollTo(0, 0);
 if (!d3) { vPlain(); return; }
 var pos = opt.spawn === 'hall' ? null : S.wpos;
 S.r3 = Room3D.world($('#stage'), {
  me: me, classmates: list, spawn: opt.spawn, seat: S.seat, pos: pos, board: staff ? '선생님이 함께 있어요' : undefined,
  onState: paintHud, onSeat: seatMe, onBook: openBook, onPeer: peerPanel, onDisplay: displayPanel
 });
 if (LIVE.peers.length) S.r3.setPeers(LIVE.peers);
 paintHud(S.r3.state()); paintSay(); paintLog(); liveStart(); liveTick();
 if (opt.openBook) openBook();
}
/* 3D 를 못 여는 기기 */
function vPlain() {
 var box = $('#wplain'); if (!box) return;
 if (S.staff) { box.innerHTML = ''; return; }
 if (!S.visit) { box.innerHTML = '<button class="btn rose big" type="button" id="sit">🪑 앉아서 시작하기</button>'; $('#sit').onclick = async function () { if (await seatMe(0)) vDesk(); }; return; }
 box.innerHTML = '<div class="card">' + bookHtml() + '</div>'; bindBook(box);
}

/* ── 화면 위 단추 ── */
function paintHud(st) {
 if (!st) return;
 if (S.view === 'world' && !S.staff) S.seat = st.seat;
 S.wst = st;
 var chip = $('#wchip'), acts = $('#wacts'); if (!chip || !acts) return;
 var n = LIVE.peers.length;
 chip.textContent = (st.seat != null ? '📚 내 자리' : st.inside ? '🏫 교실' : '🚪 복도') + (n ? ' · 함께 ' + n + '명' : '');
 var b = [];
 if (!S.staff && st.seat != null) b.push(['book', '📕 MEN BOOK 펼치기', 'rose'], ['stand', '🧍 일어나기', 'gh']);
 else if (st.inside) { if (!S.staff) b.push(['near', '🪑 가까운 빈자리 앉기', 'rose']); b.push(['hall', '🚪 복도로', 'gh']); }
 else b.push(['in', '🚪 교실로 들어가기', 'rose']);
 var key = b.map(function (x) { return x[0]; }).join();
 if (acts.dataset.k !== key) {
  acts.dataset.k = key;
  acts.innerHTML = '<div class="w3z"><button type="button" data-w="zin" title="가까이">＋</button><button type="button" data-w="zout" title="멀리">－</button><button type="button" data-w="cam" title="시점 바로잡기">🎥</button></div>' + b.map(function (x) { return '<button type="button" class="btn ' + x[2] + ' sm3" data-w="' + x[0] + '">' + x[1] + '</button>'; }).join('');
  [].forEach.call(acts.querySelectorAll('[data-w]'), function (el) {
   el.onclick = function () {
    var w = el.dataset.w, r = S.r3; if (!r) return;
    if (w === 'zin') r.zoom(1 / 1.25); else if (w === 'zout') r.zoom(1.25); else if (w === 'cam') r.recenter();
    else if (w === 'book') openBook(); else if (w === 'stand') { closePanel(); r.stand(); liveTick(); }
    else if (w === 'near') r.sitNearest(); else if (w === 'hall') r.goHall(); else if (w === 'in') r.goInside();
   };
  });
 }
}

/* ── 앉기: 시간 시작 + 자리 잡기 ── */
async function seatMe(i) {
 if (S.sitting) return false;
 if (S.r3 && S.r3.taken && S.r3.taken().indexOf(i) >= 0) { toast('그 자리에는 친구가 앉아 있어요'); return false; }
 S.sitting = true; var j = await cl('sit'); S.sitting = false;
 if (!j || !j.ok) { toast((j && j.error) || '앉지 못했어요. 다시 눌러 주세요'); return false; }
 var again = S.visit && S.visit.id === j.visit;
 S.visit = { id: j.visit, start: Date.now() - j.elapsed * 1000, n: again ? S.visit.n : 0 }; startClock();
 S.seat = i;
 var vb = $('#vb'); if (vb) { vb.innerHTML = vbar(); bindVbar(); }
 var below = $('#wbelow'); if (below) below.style.display = 'none';
 if (!again) toast('⏱ 시작! 책상 위 MEN BOOK 을 눌러요');
 setTimeout(liveTick, 150);
 return true;
}

/* ── 겹쳐 뜨는 창 ── */
function openPanel(html) {
 var p = $('#wpanel'); if (!p) return null;
 p.innerHTML = '<button type="button" class="w3x" aria-label="닫기">✕</button>' + html; p.hidden = false; p.scrollTop = 0;
 p.querySelector('.w3x').onclick = closePanel; return p;
}
function closePanel() { var p = $('#wpanel'); if (p) { p.hidden = true; p.innerHTML = ''; } }
function bookHtml() {
 var G = missions(), total = S.list.items.length;
 var h = '<h3 style="margin:0 0 4px">📕 ' + esc(S.room.me.name) + ' 의 MEN BOOK</h3><div class="muted sm">아직 클리어 못 한 오답 <b>' + total + '개</b> · 미션을 누르면 다시 풀어서 낼 수 있어요</div>';
 if (!G.length) h += '<div class="muted" style="margin-top:10px">남은 오답이 하나도 없어요. 👏</div>';
 G.forEach(function (g) {
  var k = mKind(g.name), sent = g.items.filter(function (x) { return x.state === 'sent'; }).length;
  h += '<button type="button" class="ms" data-ms="' + g.id + '"><span class="n">' + g.items.length + '<small>남은 오답</small></span><span><b>' + esc(g.name) + '</b><br><span class="muted sm">' + k[0] + ' · ' + k[1] + (sent ? ' · 낸 것 ' + sent + '개 채점 대기' : '') + '</span></span><span class="go">›</span></button>';
 });
 return h + '<div class="row" style="margin-top:8px"><button class="btn gh sm3" type="button" data-notes>📚 첨삭 모아 보기</button></div>';
}
function bindBook(root) {
 [].forEach.call(root.querySelectorAll('[data-ms]'), function (b) { b.onclick = function () { startMission(b.dataset.ms); }; });
 var n = root.querySelector('[data-notes]'); if (n) n.onclick = function () { openNotes(); };
}
function openBook() { if (S.staff || !S.visit) return; var p = openPanel(bookHtml()); if (p) bindBook(p); }
function talkTo(peer) {
 closePanel();
 if (LIVE.off) { toast('지금은 말 걸기를 쓸 수 없어요'); return; }
 LIVE.to = peer ? { id: peer.id, name: peer.staff ? (peer.admin ? 'MATHY YURI' : '선생님') : peer.name } : null;
 paintSay(); var i = $('#wmsg'); if (i) i.focus();
}
function peerPanel(d) {
 var name = d.staff ? (d.admin ? 'MATHY YURI' : '선생님') : d.name;
 var f = !S.staff && !d.staff ? classmates().filter(function (x) { return x.name === d.name; })[0] : null;
 var p = openPanel('<div class="row" style="flex-wrap:nowrap;align-items:center">' + (d.staff ? '<img src="profile.png" alt="" style="width:54px;height:54px;border-radius:50%;object-fit:cover;object-position:50% 30%;border:2px solid #c9a55d;background:#fff">' : av(d.av, d.name, 54, d.stamps))
  + '<div><b>' + esc(name) + '</b><div class="muted sm">' + (f && f.left != null ? '남은 오답 ' + f.left + ' · 클리어 ' + (f.clear || 0) : '지금 함께 있어요') + '</div></div></div>'
  + '<div class="row" style="margin-top:10px"><button class="btn rose sm3" type="button" data-talk>🗨️ 말 걸기</button>' + (S.staff && d.sid ? '<button class="btn gh sm3" type="button" data-peek>👀 이 학생 책상 보기</button>' : '') + '</div>');
 if (!p) return;
 p.querySelector('[data-talk]').onclick = function () { talkTo(d); };
 var k = p.querySelector('[data-peek]'); if (k) k.onclick = function () { peek(d.sid); };
}
function displayPanel(d) {
 if (S.staff) { if (d.id) peek(d.id); return; }
 toast(d.name + ' · 지금은 접속하지 않았어요' + (d.left != null ? ' · 남은 오답 ' + d.left + ' · 클리어 ' + (d.clear || 0) : ''));
}

/* ── 말 걸기 ── */
function paintSay() {
 var box = $('#wsay'); if (!box) return;
 var mode = LIVE.off ? 'off' : (!LIVE.chat && !S.staff ? 'mute' : 'on'), key = mode + ':' + (LIVE.to ? LIVE.to.id : '');
 if (box.dataset.k === key) return;
 var old = $('#wmsg'), text = old ? old.value : '';
 box.dataset.k = key;
 if (mode === 'off') { box.innerHTML = S.staff ? '<div class="muted sm" style="margin-top:4px">💬 <b>166번 SQL</b> 을 Run 하면 친구들이 걸어 다니는 모습과 말 걸기가 켜져요.</div>' : ''; return; }
 if (mode === 'mute') { box.innerHTML = '<div class="muted sm" style="margin-top:4px">🔇 지금은 말하기가 꺼져 있어요.</div>'; return; }
 box.innerHTML = '<div class="w3say">' + (LIVE.to ? '<button type="button" class="w3to" title="받는 사람 지우기">@' + esc(LIVE.to.name) + ' ✕</button>' : '') + '<input id="wmsg" maxlength="80" autocomplete="off" placeholder="' + (LIVE.to ? '말을 걸어 보세요' : '교실에서 말하기 (같은 반이 모두 들어요)') + '"><button class="btn sm3" type="button" id="wsend">말하기</button></div>'
  + '<div class="w3quick">' + (S.staff ? ['잘하고 있어!', '조금만 더 힘내자', '질문 있으면 말해', '10분 남았어요'] : ['안녕!', '같이 힘내자 💪', '이거 풀었어?', '화이팅!']).map(function (q) { return '<button type="button">' + q + '</button>'; }).join('') + '</div>';
 var i = $('#wmsg'); i.value = text;
 i.onkeydown = function (e) { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); say(i.value); } };
 $('#wsend').onclick = function () { say(i.value); };
 [].forEach.call(box.querySelectorAll('.w3quick button'), function (b) { b.onclick = function () { say(b.textContent, true); }; });
 var t = box.querySelector('.w3to'); if (t) t.onclick = function () { LIVE.to = null; paintSay(); };
}
async function say(text, quick) {
 text = String(text || '').trim(); if (!text) return;
 var to = LIVE.to, j = await live('say', { body: text, to: to ? to.id : '' });
 if (!j || !j.ok) { toast((j && j.error) || '전하지 못했어요'); return; }
 var i = $('#wmsg'); if (i && !quick) i.value = '';
 if (S.r3 && S.r3.bubble) S.r3.bubble('me', (to ? '@' + to.name + ' ' : '') + text);
 liveTick();
}
function paintLog() {
 var box = $('#wlog'); if (!box) return;
 box.innerHTML = LIVE.log.filter(function (m) { return Date.now() - m.t < 90000; }).slice(-4).map(function (m) { return '<div><b>' + esc(m.mine ? '나' : m.name) + '</b>' + (m.to ? ' <i>→ ' + esc(m.to) + '</i>' : '') + ' ' + esc(m.body) + '</div>'; }).join('');
}

/* ── 함께 있기: 내 위치를 알리고 다른 사람을 받아 와요 ── */
function liveStart() { if (!LIVE.timer) LIVE.timer = setInterval(liveLoop, 1000); }
function liveStop() {
 if (!LIVE.timer) return; clearInterval(LIVE.timer); LIVE.timer = null; LIVE.peers = []; LIVE.to = null;
 if (!LIVE.off && S.tok) live('bye');
}
function liveLoop() {
 if (document.hidden) return;
 var here = S.view === 'world';
 if (!S.tok || (!here && !S.visit)) { liveStop(); return; }
 if (here) paintLog();
 if (Date.now() - LIVE.at >= (LIVE.off ? 20000 : here ? 2200 : 8000)) liveTick();
}
async function liveTick() {
 if (LIVE.busy) return; LIVE.busy = true; LIVE.at = Date.now();
 try {
  if (LIVE.off) { await livePlain(); return; }
  var here = S.view === 'world', st = (here && S.r3 && S.r3.state) ? S.r3.state() : (S.wpos || {});
  var seat = S.visit ? (here ? st.seat : S.seat) : null;
  var j = await live('tick', { x: st.x, z: st.z, ry: st.ry, seat: seat == null ? '' : seat, after: LIVE.after });
  if (!j || !j.ok) { if (j && j.nosrv) { LIVE.off = true; paintSay(); await livePlain(); } return; }
  var first = LIVE.after === 0, myName = S.staff ? (S.room.admin ? 'MATHY YURI' : '선생님') : S.room.me.name;
  LIVE.peers = j.peers; LIVE.chat = j.chat !== false;
  if (S.view === 'world' && S.r3 && S.r3.setPeers) S.r3.setPeers(j.peers);
  (j.msgs || []).forEach(function (m) {
   if (m.id <= LIVE.after) return; LIVE.after = m.id;
   if (first && m.age > 90) return;
   m.t = Date.now() - (m.age || 0) * 1000; LIVE.log.push(m);
   if (!m.mine && m.age < 30) { if (S.r3 && S.r3.bubble) S.r3.bubble(m.from, (m.to ? '@' + m.to + ' ' : '') + m.body); if (m.to === myName || S.view !== 'world') toast('🗨️ ' + m.name + ': ' + m.body); }
  });
  LIVE.log = LIVE.log.slice(-30);
  if (j.taken && S.view === 'world' && S.r3 && S.r3.stand) { S.r3.stand(); S.seat = null; toast('그 자리에는 친구가 먼저 앉았어요. 다른 자리를 골라요'); }
  paintSay(); paintLog(); if (S.r3 && S.r3.state) paintHud(S.r3.state());
 } finally { LIVE.busy = false; }
}
/* 166번 SQL 전: 앉아 있는 친구만 보여 줘요 */
async function livePlain() {
 var p = await cl('present'); if (!p || !p.ok) return;
 var known = {}; (S.staff ? S.room.students : classmates()).forEach(function (s) { known[s.name] = s; });
 var seat = 0;
 LIVE.peers = p.seats.filter(function (x) { return !x.me; }).map(function (x) { if (seat === S.seat) seat++; var k = known[x.name] || {}; return { id: 's:' + x.name, name: x.name, av: x.av, stamps: k.stamps, sid: S.staff ? k.id : null, seat: seat++ }; });
 if (S.view === 'world' && S.r3 && S.r3.setPeers) { S.r3.setPeers(LIVE.peers); paintHud(S.r3.state()); }
}
window.addEventListener('pagehide', function () { liveStop(); });

/* ── 선생님: 말한 기록 ── */
async function vChatLog() {
 var j = await live('log'); if (!j || !j.ok) { toast((j && j.nosrv) ? '166번 SQL 을 Run 하면 쓸 수 있어요' : ((j && j.error) || '불러오지 못했어요')); return; }
 S.view = 'chatlog'; S.pad = null;
 var h = '<div class="nav"><button class="btn gh sm3" id="back" type="button">← 교실</button><b>📝 말한 기록</b><span class="sp"></span>' + (j.admin ? '<button class="btn ' + (j.chat ? 'gh' : 'rose') + ' sm3" id="onoff" type="button">' + (j.chat ? '🔇 학생 말하기 끄기' : '💬 학생 말하기 켜기') + '</button>' : '') + '</div>';
 h += '<div class="card">' + (j.items.length ? j.items.map(function (m) { return '<div class="li" style="cursor:default;opacity:' + (m.hidden ? .45 : 1) + '"><b>' + esc(m.name) + '</b>' + (m.to ? '<span class="muted sm">→ ' + esc(m.to) + '</span>' : '') + '<span>' + esc(m.body) + '</span><span class="sp"></span><span class="muted sm">' + md(m.at) + (m.cls ? ' · ' + esc(m.cls) : '') + '</span>' + (m.hidden ? '<span class="badge">지움</span>' : '<button class="btn gh sm3" type="button" data-hide="' + m.id + '">지우기</button>') + '</div>'; }).join('') : '<div class="muted">아직 나눈 말이 없어요.</div>') + '</div>';
 app(h, true); window.scrollTo(0, 0);
 $('#back').onclick = vStaffHall;
 var o = $('#onoff'); if (o) o.onclick = async function () { var r = await live('chat', { on: !j.chat }); if (r && r.ok) { LIVE.chat = r.chat; vChatLog(); } };
 [].forEach.call(document.querySelectorAll('[data-hide]'), function (b) { b.onclick = async function () { var r = await live('hide', { id: +b.dataset.hide }); if (r && r.ok) vChatLog(); }; });
}

/* ───────── 미션 ───────── */
function missions() {
 var G = [], m = {};
 S.list.items.forEach(function (x) { if (!m[x.exam_id]) { m[x.exam_id] = { id: x.exam_id, name: x.exam, items: [] }; G.push(m[x.exam_id]); } m[x.exam_id].items.push(x); });
 return G;
}
function mKind(name) { return /^공수내모 [0-9]+회/.test(name) ? ['동형 모의고사', '해설 따라 쓰기'] : /^공수내모 과제/.test(name) ? ['과제', '풀이 쓰기'] : /^공수내모 원본/.test(name) ? ['원본', '풀이 쓰기'] : ['미션', '풀이 쓰기']; }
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
 else { toast('이 미션의 풀이를 모두 냈어요! 👏'); vDesk(true); }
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
 vWorld({ spawn: S.view === 'peek' || S.view === 'peekq' || S.view === 'chatlog' ? 'inside' : 'hall' });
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
 var h = '<div class="nav"><button class="btn gh sm3" id="back" type="button">← 교실</button><b>👀 ' + esc(me.name) + ' 학생이 보는 책상</b><span class="sp"></span><button class="btn gh sm3" id="pn" type="button">📚 받은 첨삭</button></div>';
 h += '<div class="card"><div class="rm-me">' + av(me.av, me.name, 70) + '<div class="rm-mebox"><div class="rm-nums"><div class="rm-num bad"><b>' + me.left + '</b><span>남은 오답</span></div><div class="rm-num ok"><b>' + (me.clear || 0) + '</b><span>클리어한 오답</span></div><div class="rm-num gold"><b>' + me.wait + '</b><span>채점 기다림</span></div></div></div></div></div>';
 h += '<div class="card"><h3>📋 남은 오답</h3>' + (G.length ? G.map(function (g) { var k = mKind(g.name); return '<div class="rm-h" style="margin-top:10px">' + esc(g.name) + ' <span>' + g.items.length + '개 · ' + k[1] + '</span></div><div class="chips">' + g.items.map(function (x) { return '<button type="button" class="chip ' + x.state + '" data-pq="' + x.exam_id + '|' + x.no + '">' + esc(x.label) + '<small>' + esc(x.state === 'sent' ? '채점 대기' : x.state === 'again' ? '다시 풀기' : x.unit || '') + '</small></button>'; }).join('') + '</div>'; }).join('') : '<div class="muted">남은 오답이 없어요.</div>') + '</div>';
 app(h); window.scrollTo(0, 0);
 $('#back').onclick = vStaffHall; $('#pn').onclick = function () { openNotes(sid); };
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
