/* 클리어 도장 2단계 — index.html · tbmission.html 이 같이 써요 (서버는 165번 SQL 의 ac_clear)
   빨간 도장: 틀린 문제를 고쳐서(△) 남은 오답이 없는 클리어
   금색 도장: 모든 문제를 ○ 로 맞혀 본 클리어 — △ 였던 칸을 MEN BOOK(오답노트)에서 다시 ○ 받았거나, 처음부터 틀린 문제가 없는 경우 */
(function () {
'use strict';
var M = {}, BUSY = null, KEY = 'sb_publishable_OcoOR7ERpt8BFBLuQ2CoWw_lELDDCEV', URL0 = 'https://eqllmvfbcdtzercliicy.supabase.co/';
(function () { var q = new URLSearchParams(location.search).get('sb'); if (q && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/$/.test(q)) URL0 = q; })();   /* 시험용: 내 컴퓨터 주소만 */

/* 로그인 열쇠로 'MEN BOOK 에서 다시 맞힌 칸'을 받아 와요. 서버 준비 전이거나 실패하면 빈 값(모두 빨간 도장) */
function load(tok) {
 if (!tok) { try { tok = localStorage.getItem('acadapp_tok_v1'); } catch (e) {} }
 if (!tok) return Promise.resolve();
 if (BUSY && BUSY.tok === tok && Date.now() - BUSY.at < 60000) return BUSY.p;
 var p = fetch(URL0 + 'rest/v1/rpc/ac_clear', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: KEY, Authorization: 'Bearer ' + KEY }, body: JSON.stringify({ p_action: 'stamp', p_token: tok, p_args: {} }) })
  .then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { if (j && j.ok) M = j.mb || {}; }).catch(function () {});
 BUSY = { tok: tok, at: Date.now(), p: p };
 return p;
}
/* 이 칸(△)을 MEN BOOK 에서 다시 맞혔는지 */
function has(exam, k, i) {
 var m = M[exam]; if (!m) return false;
 if (k == null || k === '') { var ks = Object.keys(m); if (ks.length !== 1) return false; k = ks[0]; }   /* 학생 화면은 자기 것 하나만 와요 */
 var a = m[k]; return !!a && a.indexOf(i) >= 0;
}
/* 금색인지: 남아 있는 △ 가 모두 MEN BOOK 에서 다시 맞힌 칸이면(△ 가 하나도 없어도) 금색.  ess = 서술형 칸 [{c:'O'|'T'|'X'}] , len = 객관식 문항 수 */
function up(exam, k, ox, skip, ess, len) {
 var s = String(ox || '');
 for (var i = 0; i < s.length; i++) if (s[i] === 'T' && !(skip && skip.indexOf(i) >= 0) && !has(exam, k, i)) return false;
 if (ess) for (var j = 0; j < ess.length; j++) if (ess[j] && ess[j].c === 'T' && !has(exam, k, len + j)) return false;
 return true;
}
function html(isUp, size) {
 return '<span class="stamp' + (size ? ' ' + size : '') + (isUp ? ' up' : '') + '" title="' + (isUp ? '금색 클리어 — 모든 문제를 ○ 로 맞혔어요' : '클리어 — 틀린 문제를 모두 고쳤어요') + '">CLEAR</span>';
}
var CSS = '.stamp{position:relative;border-color:#d9363e!important;color:#d9363e!important;box-shadow:inset 0 0 0 2px #fff,inset 0 0 0 3.5px #d9363e!important;background:rgba(217,54,62,.06)!important}'
 + '.stamp.xs{box-shadow:inset 0 0 0 1.5px #fff,inset 0 0 0 2.5px #d9363e!important}'
 + '.stamp.up{border-color:#a8780a!important;color:#6d4a00!important;background:radial-gradient(circle at 35% 30%,#fff7d1,#ffd75e 62%,#eab22f)!important;box-shadow:inset 0 0 0 2px #fff8de,inset 0 0 0 3.5px #a8780a,0 0 0 2px rgba(255,205,70,.5),0 2px 6px rgba(150,105,0,.35)!important}'
 + '.stamp.up.xs{box-shadow:inset 0 0 0 1.5px #fff8de,inset 0 0 0 2.5px #a8780a,0 0 0 1.5px rgba(255,205,70,.5)!important}'
 + '.stamp.up::after{content:"★";position:absolute;top:-.75em;right:-.5em;font-size:13px;line-height:1;color:#f0a500;text-shadow:0 0 2px #fff,0 0 2px #fff}'
 + '.stamp.up.xs::after{font-size:10px}'
 + '.mxg td.mbk{position:relative}.mxg td.mbk::after{content:"★";position:absolute;top:-1px;right:1px;font-size:8px;line-height:1;color:#d98200}';
var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);

window.Stamp = { load: load, has: has, up: up, html: html };
})();
