/* 로그인 이어쓰기 (2026-12-21)
   홈페이지(index.html)에서 로그인했으면, 채점(교과서미션)·OMR 접수·과제·서술형 첨삭 화면에서 또 로그인하지 않게 해요.
   - 홈페이지는 로그인 열쇠를 localStorage 와 IndexedDB('mathy_auth') 두 곳에 둬요. 이 파일은 두 곳을 같이 봐요.
   - 한쪽이 비어 있어도(폰이 한쪽만 지웠을 때) 남은 쪽에서 되살려요.
   - 서버가 "다시 로그인"이라고 답했을 때, 홈페이지가 열쇠를 새것으로 바꿔 두었으면 그 열쇠로 한 번 더 시도해요.
   - 이 화면들에서 직접 로그인했을 때도 두 곳에 저장해서, 홈페이지도 같은 로그인을 써요.
   ※ 비밀번호나 열쇠를 주소(URL)에 싣지 않아요. 같은 기기·같은 브라우저 안에서만 이어져요. */
(function () {
  var K = 'acadapp_tok_v1';
  function lsGet() { try { return localStorage.getItem(K); } catch (e) { return null; } }
  function lsSet(v) { try { if (v == null) localStorage.removeItem(K); else localStorage.setItem(K, v); } catch (e) { } }
  function idb() {
    return new Promise(function (res, rej) {
      try {
        var q = indexedDB.open('mathy_auth', 1);
        q.onupgradeneeded = function () { q.result.createObjectStore('kv'); };
        q.onsuccess = function () { res(q.result); };
        q.onerror = function () { rej(q.error); };
      } catch (e) { rej(e); }
    });
  }
  function idbGet() {
    return idb().then(function (d) {
      return new Promise(function (r) {
        var g = d.transaction('kv').objectStore('kv').get('tok');
        g.onsuccess = function () { r(g.result == null ? null : g.result); };
        g.onerror = function () { r(null); };
      });
    }).catch(function () { return null; });
  }
  function idbSet(v) {
    return idb().then(function (d) {
      return new Promise(function (r) {
        var tx = d.transaction('kv', 'readwrite');
        if (v == null) tx.objectStore('kv').delete('tok'); else tx.objectStore('kv').put(v, 'tok');
        tx.oncomplete = tx.onerror = tx.onabort = function () { r(); };
      });
    }).catch(function () { });
  }
  window.SSO = {
    key: K,
    /* 지금 저장된 열쇠(localStorage) */
    get: lsGet,
    /* 시작할 때: localStorage 에 있으면 그대로, 없으면 IndexedDB 에서 되살려 와요 (없으면 null) */
    pull: function () {
      var t = lsGet(); if (t) return Promise.resolve(t);
      return idbGet().then(function (x) { if (x) lsSet(x); return x || null; });
    },
    /* "다시 로그인" 답을 받았을 때: 지금 쓰던 것과 다른(더 새로운) 열쇠가 저장돼 있으면 돌려줘요 (없으면 null) */
    newer: function (cur) {
      var t = lsGet(); if (t && t !== cur) return Promise.resolve(t);
      return idbGet().then(function (x) { if (x && x !== cur) { lsSet(x); return x; } return null; });
    },
    /* 이 화면에서 로그인했을 때 두 곳에 저장 */
    save: function (t) { lsSet(t); return idbSet(t); },
    /* 로그아웃: 두 곳 모두 지워요 (안 그러면 지운 열쇠가 되살아나요) */
    clear: function () { lsSet(null); return idbSet(null); },
    /* 다른 창(홈페이지)이 열쇠를 새것으로 바꾸면 알려 줘요 */
    watch: function (cb) { window.addEventListener('storage', function (e) { if (e.key === K && e.newValue) cb(e.newValue); }); }
  };
})();
