/* MATHY ZONE 탭 (분당미래탐구) — 화상 수업 입장.
   방 주소와 '수업 열림'은 서버(ac_zone)에 두고, 로그인한 분당 학생·원장만 받는다. (이 파일에는 주소가 없다)
   원장 화면에 '수업 열림 알리기' → 학생 홈 맨 위에 입장 배너 (3시간 뒤 저절로 닫힘). */
(function () {
  var Z = null, ERR = '', busy = false, last = 0, owner = '';
  var ICON = '<svg viewBox="0 0 24 24"><rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10l5-3v10l-5-3"/></svg>';
  function ok() {
    try { var u = me(); return !!u && (u.role === 'student' || u.role === 'admin') && curAc() === 'bd' && !inMc(); }
    catch (e) { return false; }
  }
  function call(action, args) {
    return fetch(API_URL.replace('ac_api', 'ac_zone'), {
      method: 'POST', headers: { 'Content-Type': 'application/json', apikey: API_KEY, Authorization: 'Bearer ' + API_KEY },
      body: JSON.stringify({ p_action: action, p_token: TOKEN, p_args: args || {} })
    }).then(function (r) { return r.status === 404 ? { ok: false, nofn: true } : r.json(); })
      .catch(function () { return { ok: false, error: '인터넷 연결을 확인해 주세요' }; });
  }
  function redraw() {
    var a = document.activeElement;
    if (a && /INPUT|TEXTAREA|SELECT/.test(a.tagName)) return;   // 쓰는 중이면 다음 화면 바꿈 때 반영
    render();
  }
  function take(j) {
    var before = JSON.stringify([Z, ERR]);
    if (j && j.ok) { Z = j.zone || null; ERR = ''; }
    else { Z = null; ERR = j && j.nofn ? 'nofn' : ((j && j.error) || '불러오지 못했어요'); }
    return before !== JSON.stringify([Z, ERR]);
  }
  function load(force) {
    if (!ok() || busy) return;
    if (owner !== S.uid) { owner = S.uid; Z = null; ERR = ''; last = 0; }
    if (!force && Date.now() - last < 45000) return;
    busy = true; last = Date.now();
    call('get').then(function (j) { busy = false; if (take(j)) redraw(); });
  }
  setInterval(function () { if (!document.hidden) load(); }, 60000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) load(); });

  var isAdmin = function () { return me().role === 'admin'; };
  var hasRoom = function () { return ok() && owner === S.uid && !!(Z && Z.room); };

  window.zoneTab = function (L) {
    if (!ok()) return L;
    load();
    if (!isAdmin() && !hasRoom()) return L;                       // 준비 전에는 학생에게 안 보인다
    var label = '<span><span class="zl">MATHY </span>ZONE' + (hasRoom() && Z.open ? '<i class="zdot"></i>' : '') + '</span>';
    var out = L.slice(), i = out.findIndex(function (t) { return t[0] === 'lesson'; });
    out.splice(i < 0 ? out.length : i + 1, 0, ['zone', ICON, label]);
    return out;
  };
  window.zoneBanner = function () {
    if (!hasRoom() || !Z.open) return '';
    return '<div class="card" style="border-left:4px solid #21493F;background:#eef5f0;margin-bottom:12px"><div class="row"><div><b>🟢 MATHY ZONE 수업이 열렸어요</b>' +
      '<div class="muted sm">선생님 얼굴을 보며 칠판을 함께 써요.</div></div><span class="sp"></span><button class="btn" type="button" data-zone="enter" style="white-space:nowrap;flex:none">입장하기</button></div></div>';
  };
  window.vZone = function () {
    load();
    if (!ok()) return '<div class="card">분당미래탐구 학생만 들어올 수 있어요.</div>';
    var adm = isAdmin(), h = '';
    if (ERR === 'nofn') return '<div class="card"><b>서버 준비가 필요해요</b><div class="muted sm">' +
      (adm ? 'Supabase → SQL Editor 에 <b>157_MATHY_ZONE_서버.sql</b> 을 붙여넣고 Run 해 주세요.' : '선생님이 준비 중이에요.') + '</div></div>';
    if (ERR) h += '<div class="card"><div class="muted sm">' + esc(ERR) + '</div></div>';
    var room = Z && Z.room, open = Z && Z.open;
    h += '<div class="card" style="text-align:center;padding:28px 18px">' +
      '<div style="font-family:\'Playfair Display\',serif;font-weight:900;font-size:30px">MATHY <i style="color:#A8853F">ZONE</i></div>' +
      '<div class="muted" style="margin:6px 0 16px">' + (open ? '🟢 지금 수업이 열려 있어요' : '지금은 수업 시간이 아니에요. 선생님이 열면 홈에도 알려 드려요.') + '</div>' +
      (room ? '<button class="btn' + (open ? '' : ' sec') + '" type="button" data-zone="enter" style="min-width:220px;font-size:17px">🎥 입장하기</button>'
        : '<div class="muted sm">아직 교실 주소가 없어요.</div>') +
      '<div class="muted sm" style="margin-top:14px">패드나 노트북을 추천해요. 크롬·사파리에서 열고 카메라·마이크를 허용해 주세요.<br>선생님이 허락하면 들어갑니다.</div></div>';
    if (adm) {
      h += '<div class="card"><b>원장님 전용</b><div class="muted sm">얼굴과 칠판은 컴퓨터의 <b>교실_열기</b> 화면에서 켜 주세요. 여기서는 학생에게 알리기만 해요.</div>';
      if (room) h += '<div class="row wrap" style="margin-top:10px;gap:8px"><button class="btn" type="button" data-zone="open">🔔 수업 열림 알리기 (3시간)</button>' +
        '<button class="btn sec" type="button" data-zone="close">수업 끝 알리기</button></div>';
      h += '<div class="fld" style="margin-top:12px"><label>Daily 교실 주소' + (room ? ' (저장됨: ' + esc(room) + ')' : '') + '</label>' +
        '<input id="zoneRoom" placeholder="https://이름.daily.co/방이름" autocomplete="off"></div>' +
        '<button class="btn sm3 sec" type="button" data-zone="save">주소 저장</button></div>';
    }
    return h;
  };
  function set(args, done) {
    call('set', args).then(function (j) {
      take(j); redraw();
      toast(j && j.ok ? done : (j && j.nofn ? '157_MATHY_ZONE_서버.sql 을 먼저 Run 해 주세요' : (j && j.error) || '저장하지 못했어요'));
    });
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-zone]');
    if (!b || !ok()) return;
    var act = b.getAttribute('data-zone');
    if (act === 'enter' && Z && Z.room) {
      if (me().role === 'student') lsSet('mathy_zone_name', me().name);   // 이름 칸 자동 채움 (주소에는 안 넣는다)
      location.href = 'zone.html#r=' + Z.room;
    }
    if (act === 'open') set({ open: true }, '학생 홈에 알렸어요');
    if (act === 'close') set({ open: false }, '수업 끝으로 바꿨어요');
    if (act === 'save') {
      var m = (document.getElementById('zoneRoom').value || '').trim().match(/^https:\/\/([a-z0-9-]+)\.daily\.co\/([A-Za-z0-9_-]+)\/?$/);
      if (!m) { toast('https://이름.daily.co/방이름 모양으로 넣어 주세요'); return; }
      document.activeElement.blur();
      set({ room: m[1] + '/' + m[2] }, '교실 주소를 저장했어요');
    }
  });
  var st = document.createElement('style');
  st.textContent = '.zdot{display:inline-block;width:8px;height:8px;border-radius:50%;background:#2e9e63;margin-left:6px;vertical-align:middle}.bnav .zl{display:none}.bnav .zdot{margin-left:2px}';
  document.head.appendChild(st);
})();
