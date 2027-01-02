/* 공수내모 3D 교실 — 복도(친구들·순위) · 교실(책상·칠판·친구들) · 내 자리. three.js(r149) 를 써요.
   Room3D.hall(상자, {students:[{name,av,left,clear,me}], onDoor, onPick}) · Room3D.room(상자, {seats:[{name,av,me,here}], onDesk})
   돌려주는 것: {dispose(), openDoor(끝나면), sit(끝나면), setSeats(list), seatNow()} */
(function () {
'use strict';
var BG = [0xf6d5d9, 0xfbe3b5, 0xd9ecd3, 0xd3e6f6, 0xe5dcf5, 0xf7dcc4, 0xd4efec, 0xece9dd];
var SHIRT = [0xc9566a, 0xe09a3e, 0x4f9a64, 0x3f6fb5, 0x7d63b8, 0xd0764a, 0x2f9c94, 0x8a8470];
var T;
function supported() { try { var c = document.createElement('canvas'); return !!window.THREE && !!(window.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl'))); } catch (e) { return false; } }

/* ───── 도우미 ───── */
var MATS = {};
function mat(col, rough) { var k = col + ':' + (rough || .85); if (!MATS[k]) MATS[k] = new T.MeshStandardMaterial({ color: col, roughness: rough || .85, metalness: .02 }); return MATS[k]; }
function mesh(geo, m, x, y, z, parent, shadow) { var o = new T.Mesh(geo, typeof m === 'number' ? mat(m) : m); o.position.set(x || 0, y || 0, z || 0); if (shadow !== false) { o.castShadow = true; o.receiveShadow = true; } if (parent) parent.add(o); return o; }
function box(w, h, d, m, x, y, z, p, s) { return mesh(new T.BoxGeometry(w, h, d), m, x, y, z, p, s); }
function ball(r, m, x, y, z, p, sx, sy, sz) { var o = mesh(new T.SphereGeometry(r, 22, 18), m, x, y, z, p); if (sx) o.scale.set(sx, sy, sz); return o; }
function cyl(rt, rb, h, m, x, y, z, p, seg) { return mesh(new T.CylinderGeometry(rt, rb, h, seg || 18), m, x, y, z, p); }
function cone(r, h, m, x, y, z, p, seg) { return mesh(new T.ConeGeometry(r, h, seg || 18), m, x, y, z, p); }
function canvasTex(w, h, draw) { var c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); var t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; }
function plane(w, h, tex, x, y, z, p, basic) { var m = basic ? new T.MeshBasicMaterial({ map: tex, transparent: true }) : new T.MeshStandardMaterial({ map: tex, roughness: .9 }); var o = new T.Mesh(new T.PlaneGeometry(w, h), m); o.position.set(x, y, z); o.receiveShadow = !basic; if (p) p.add(o); return o; }
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
var FONT = '"Noto Sans KR",sans-serif';

/* ───── 사람 머리 + 레벨 왕관 ───── */
var HAIR = ['hshort', 'hside', 'hcurly', 'hbob', 'hlong', 'hpony', 'htwin', 'hbun'];
var HAIRC = [0x3b2a20, 0x2b2b31, 0x5a3a24, 0x6b4630];
var SKIN = 0xf7d3ae;
function hash(s) { var h = 0; s = String(s || ''); for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }
function norm(av, name) { if (av && HAIR.indexOf(av.k) >= 0) return { k: av.k, c: (+av.c || 0) % 8, x: (+av.x || 0) % 2 }; var h = hash(name); return { k: HAIR[h % HAIR.length], c: (h >> 4) % 8, x: 0 }; }
function level(st) { return window.RoomKit ? window.RoomKit.level(st) : { lv: 1 }; }
/* 구의 일부(머리카락) */
function dome(r, from, len, m, p, y, z) { var o = mesh(new T.SphereGeometry(r, 28, 16, 0, Math.PI * 2, from, len), m, 0, y || 0, z || 0, p); return o; }
function head(a, name, stamps) {
 var g = new T.Group(), dark = 0x3a2e28, col = HAIRC[hash(name) % HAIRC.length], R = .31;
 var hm = new T.MeshStandardMaterial({ color: col, roughness: .75, side: T.DoubleSide });
 ball(R, SKIN, 0, 0, 0, g);
 [-1, 1].forEach(function (d) { ball(.065, SKIN, d * .305, -.01, 0, g, .6, 1, .8); });
 var top = dome(R + .01, 0, Math.PI * .34, hm, g, .004, -.004);
 var back = mesh(new T.SphereGeometry(R + .012, 24, 18, Math.PI, Math.PI, 0, Math.PI * (a.k === 'hshort' || a.k === 'hside' ? .66 : .74)), hm, 0, .005, -.012, g);
 if (a.k === 'hside') { var sw = ball(.16, col, -.09, .2, .21, g, 1.5, .55, .7); sw.rotation.z = -.35; }
 else if (a.k === 'hcurly') { for (var i = 0; i < 22; i++) { var an = i / 22 * Math.PI * 2, up = i % 2 ? .2 : .11, rr0 = .29; ball(.085, col, Math.sin(an) * rr0, up, Math.cos(an) * rr0 * (Math.cos(an) > .6 ? .82 : 1) - .01, g); } }
 else { [-.11, 0, .11].forEach(function (x) { ball(.085, col, x, .228 - Math.abs(x) * .22, .17, g, 1.2, .62, .72); }); }
 if (a.k === 'hbob') [-1, 1].forEach(function (d) { ball(.13, col, d * .27, -.09, -.04, g, .65, 1.5, 1); });
 if (a.k === 'hlong') { var lg = ball(.24, col, 0, -.2, -.17, g, 1.2, 1.5, .6); [-1, 1].forEach(function (d) { ball(.1, col, d * .27, -.17, -.03, g, .65, 2.2, .9); }); }
 if (a.k === 'hpony') { var t1 = ball(.12, col, .27, -.04, -.25, g, .8, 1.8, .8); t1.rotation.z = .35; ball(.055, 0xe4636f, .24, .14, -.24, g); }
 if (a.k === 'htwin') [-1, 1].forEach(function (d) { var t2 = ball(.11, col, d * .38, -.14, -.07, g, .75, 1.7, .75); t2.rotation.z = d * .3; ball(.05, 0xe4636f, d * .32, .03, -.06, g); });
 if (a.k === 'hbun') [-1, 1].forEach(function (d) { ball(.11, col, d * .24, -.19, -.19, g); });
 [-1, 1].forEach(function (d) { ball(.034, dark, d * .11, .005, .293, g); ball(.011, 0xffffff, d * .11 + .012, .018, .322, g); ball(.045, 0xf29c9c, d * .19, -.085, .235, g, 1, .65, .35); });
 ball(.02, 0xe9b98f, 0, -.05, .31, g);
 var sm = mesh(new T.TorusGeometry(.046, .01, 6, 14, Math.PI), dark, 0, -.105, .288, g, false); sm.rotation.z = Math.PI;
 if (a.x === 1) { [-1, 1].forEach(function (d) { mesh(new T.TorusGeometry(.07, .01, 8, 24), 0x2d2a33, d * .11, .005, .325, g, false); }); box(.06, .01, .01, 0x2d2a33, 0, .02, .325, g, false); }
 crown(g, level(stamps).lv);
 return g;
}
function gem(g, col, r, x, y, z) {
 var m = new T.MeshStandardMaterial({ color: col, roughness: .18, metalness: .25, emissive: col, emissiveIntensity: .28, flatShading: true });
 var o = mesh(new T.OctahedronGeometry(r, 0), m, x, y, z, g); o.scale.set(1, 1.25, .7); return o;
}
function shiny(col, metal) { return new T.MeshStandardMaterial({ color: col, roughness: metal ? .32 : .8, metalness: metal || 0, side: T.DoubleSide, emissive: col, emissiveIntensity: metal ? .12 : 0 }); }
/* 왕관: 레벨이 오를수록 높아져요 (짚 → 나무 → 청동 → 은 → 금 → 황제관) */
var CH = [0, .075, .115, .165, .215, .27, .33, .41, .5, .6];
var CC = [null, [0xe3c27a, 0], [0xb07a4e, 0], [0xc98443, .45], [0xdde4ec, .5], [0xe8eef5, .5], [0xeeac1c, .5], [0xeeac1c, .5], [0xf0b420, .5], [0xf5bc25, .5]];
function crown(g, lv) {
 var H = CH[lv - 1]; if (!H) return;
 var m = shiny(CC[lv - 1][0], CC[lv - 1][1]), y0 = .25, R = .19, bh = Math.min(.085, H * .6), n = lv < 4 ? 5 : 7, i, a;
 var pointTop = lv >= 10 ? H * .62 : H;
 mesh(new T.CylinderGeometry(R * 1.04, R, bh, 28, 1, true), m, 0, y0 + bh / 2, 0, g);
 var rim = mesh(new T.TorusGeometry(R * 1.01, .014, 8, 36), m, 0, y0 + .012, 0, g, false); rim.rotation.x = Math.PI / 2;
 for (i = 0; i < n; i++) {
  a = i / n * Math.PI * 2; var sh = pointTop - bh + .015;
  cone(.062, sh, m, Math.sin(a) * R, y0 + bh + sh / 2 - .012, Math.cos(a) * R, g, 8);
  if (lv >= 9) ball(.027, 0xffffff, Math.sin(a) * R, y0 + pointTop + .012, Math.cos(a) * R, g);
 }
 if (lv >= 8) { var cap = mesh(new T.SphereGeometry(R * .92, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), shiny(0xb3122d, 0), 0, y0 + .02, 0, g); cap.scale.y = (H * (lv >= 10 ? .78 : .6)) / (R * .92); }
 if (lv >= 10) {
  [0, Math.PI / 2].forEach(function (ry) { var arch = mesh(new T.TorusGeometry(R, .018, 8, 40, Math.PI), m, 0, y0 + pointTop * .72, 0, g, false); arch.scale.y = (H - pointTop * .72) / R; arch.rotation.y = ry; });
  ball(.05, m, 0, y0 + H + .025, 0, g); box(.02, .09, .02, m, 0, y0 + H + .105, 0, g, false); box(.06, .02, .02, m, 0, y0 + H + .11, 0, g, false);
 }
 var gy = y0 + bh * .52;
 if (lv >= 5) gem(g, lv >= 9 ? 0xb9f2ff : lv >= 7 ? 0xe0233f : 0x2f6fe0, lv >= 9 ? .052 : .036, 0, gy, R + .014);
 if (lv >= 7) [-1, 1].forEach(function (d) { gem(g, d < 0 ? 0x17a566 : 0x2f6fe0, .027, d * .115, gy, Math.sqrt(R * R - .115 * .115) + .016); });
}
/* ───── 옷: 누더기 → 황제 ───── */
var TOP = [0x8d7a66, 0xa29074, null, null, 0xaeb9c6, 0x5b3a8e, 0x1f6b4f, 0x23408e, 0xa3172e, 0xe6ab1c];
var LEG = [0x6d5f50, 0x6e5a42, 0x44506e, 0x44506e, 0x7f8b9a, 0x3a2e55, 0x1d3b30, 0x17264f, 0x5c0f1c, 0x8a5a12];
function ring(r, tube, col, y, g, sz) { var o = mesh(new T.TorusGeometry(r, tube, 8, 36), typeof col === 'number' ? mat(col) : col, 0, y, 0, g, false); o.rotation.x = Math.PI / 2; o.scale.y = sz || .84; return o; }
function ermine(g, y, r, n) {
 ring(r, .052, 0xfffdf6, y, g, .86);
 for (var i = 0; i < n; i++) { var a = i / n * Math.PI * 2 + .2; ball(.017, 0x2b2b31, Math.sin(a) * (r + .038), y + .02, Math.cos(a) * (r + .038) * .86, g, .8, 1.3, .8); }
}
/* 서 있는(sit=false) 또는 앉은 아이 */
function kid(av, name, sit, stamps) {
 var a = norm(av, name), g = new T.Group(), lv = level(stamps).lv, top = TOP[lv - 1] || SHIRT[a.c], pants = LEG[lv - 1], skin = SKIN, i;
 var base = sit ? .5 : .52, gold = shiny(0xeeac1c, .5), silver = shiny(0xd5dde6, .55);
 var shoe = lv === 1 ? SKIN : lv === 2 ? 0x6b4a2f : lv === 5 ? 0xaeb9c6 : lv === 10 ? 0xf6c84c : 0x2b2f3a;
 var torso = mesh(new T.CapsuleGeometry(.23, .26, 6, 16), lv === 5 ? silver : mat(top), 0, base + .34, 0, g); torso.scale.z = .82;
 if (lv >= 3 && lv <= 7) box(.16, .055, .05, 0xffffff, 0, base + .56, .17, g, false);
 cyl(.075, .08, .14, skin, 0, base + .63, .01, g);
 [-1, 1].forEach(function (d) {
  var arm = mesh(new T.CapsuleGeometry(.065, .24, 4, 10), mat(top), d * .27, base + .33, sit ? .08 : 0, g); arm.rotation.z = d * .22; if (sit) arm.rotation.x = -.75;
  ball(.065, skin, d * .31, base + (sit ? .24 : .13), sit ? .27 : 0, g);
  if (sit) { var th = mesh(new T.CapsuleGeometry(.085, .22, 4, 10), mat(pants), d * .12, base + .06, .17, g); th.rotation.x = Math.PI / 2; mesh(new T.CapsuleGeometry(.075, .28, 4, 10), mat(lv === 1 ? SKIN : pants), d * .12, base - .22, .36, g); ball(.09, shoe, d * .12, .07, .41, g, 1, .65, 1.4); }
  else { if (lv === 1) { cyl(.09, .075, .17, pants, d * .12, .38, 0, g); mesh(new T.CapsuleGeometry(.065, .18, 4, 10), mat(SKIN), d * .12, .22, 0, g); } else mesh(new T.CapsuleGeometry(.085, .3, 4, 10), mat(pants), d * .12, .27, 0, g); ball(.095, shoe, d * .12, .06, .05, g, 1, .65, 1.4); }
 });
 var front = .192;
 if (lv <= 2) {   /* 기운 조각 */
  var patches = lv === 1 ? [[-.09, .42, 0xd8c398, .3], [.1, .24, 0x6f8090, -.25], [.08, .5, 0xa8735a, .15], [-.07, .2, 0x7d8a5a, -.1]] : [[.09, .26, 0xd8c398, -.2]];
  patches.forEach(function (q) { var pt = box(.11, .1, .022, q[2], q[0], base + q[1], front - Math.abs(q[0]) * .18, g, false); pt.rotation.z = q[3]; pt.rotation.y = q[0] * 1.6; });
 }
 if (lv === 1) for (i = 0; i < 11; i++) { var an = i / 11 * Math.PI * 2; var rag = cone(.062, .1 + (i % 3) * .045, top, Math.sin(an) * .19, base + .08 - (i % 3) * .018, Math.cos(an) * .16, g, 4); rag.rotation.x = Math.PI; }
 if (lv === 2 || lv === 3) ring(.222, .022, 0xd9c38e, base + .2, g);
 if (lv === 4) { [-1, 1].forEach(function (d) { var v = box(.1, .4, .03, 0x6b4a2f, d * .115, base + .36, front - .012, g, false); v.rotation.y = d * .45; }); ring(.226, .028, 0x3f2a18, base + .2, g); box(.07, .065, .03, gold, 0, base + .2, .21, g, false); }
 if (lv === 5) { [-1, 1].forEach(function (d) { ball(.108, silver, d * .25, base + .52, 0, g, 1.1, .8, 1.1); }); ring(.224, .024, 0x6f7b8c, base + .19, g); gem(g, 0x2f6fe0, .045, 0, base + .42, .205); var tb = mesh(new T.CylinderGeometry(.232, .28, sit ? .09 : .2, 24, 1, true), shiny(0x23408e, 0), 0, base + (sit ? .15 : .1), 0, g); tb.scale.z = .84; }
 if (lv === 6 || lv === 7) {   /* 귀족·영주의 긴 겉옷 */
  var coat = mesh(new T.CylinderGeometry(.23, lv === 6 ? .28 : .3, sit ? .1 : lv === 6 ? .22 : .32, 24, 1, true), shiny(top, 0), 0, base + (sit ? .15 : lv === 6 ? .1 : .05), 0, g); coat.scale.z = .84;
  ring(.228, .024, gold, base + .2, g);
  [.31, .4, .49].forEach(function (y) { ball(.021, gold, 0, base + y, .193, g); });
  if (lv === 7) gem(g, 0xe0233f, .045, 0, base + .55, .205);
 }
 if (lv >= 8) {   /* 발끝까지 오는 예복 */
  if (!sit) { var robe = mesh(new T.CylinderGeometry(.22, lv === 10 ? .38 : .34, .56, 28, 1, true), shiny(top, lv === 10 ? .35 : 0), 0, .36, 0, g); robe.scale.z = .84; ring(lv === 10 ? .372 : .333, .024, lv === 9 ? 0xfffdf6 : gold, .095, g);
   box(lv === 10 ? .13 : .04, .5, .02, lv === 10 ? 0xc01f38 : gold, 0, .37, (lv === 10 ? .3 : .27) * .86, g, false).rotation.x = -.17; }
  else { var lap = box(.46, .13, .4, shiny(top, lv === 10 ? .35 : 0), 0, base + .08, .13, g); }
  ring(.228, .03, gold, base + .2, g);
  if (lv === 10) { box(.1, .34, .02, 0xc01f38, 0, base + .38, .192, g, false); gem(g, 0xe0233f, .055, 0, base + .2, .23); }
  if (lv === 8) { [-1, 1].forEach(function (d) { ball(.1, gold, d * .24, base + .54, 0, g, 1.15, .45, 1.15); }); var sash = box(.07, .52, .02, gold, 0, base + .37, .197, g, false); sash.rotation.z = .6; gem(g, 0xb9f2ff, .045, .06, base + .45, .215); }
 }
 if (lv >= 9) { ermine(g, base + .56, .165, 11); gem(g, lv === 10 ? 0xb9f2ff : 0xf6c84c, .045, 0, base + .5, .22); }
 if (lv >= 6) {   /* 망토: 레벨이 오를수록 길고 넓어져요 */
  var wr = [0, 0, 0, 0, 0, .33, .4, .45, .52, .6][lv - 1], ch = [0, 0, 0, 0, 0, .46, .74, .86, .98, 1.0][lv - 1], cc = [0, 0, 0, 0, 0, 0x3f2768, 0x124030, 0x14285c, 0xc01f38, 0xc01f38][lv - 1];
  if (sit) ch = Math.min(ch, .54);
  var cy0 = base + .57, cape = mesh(new T.CylinderGeometry(.2, sit ? Math.min(wr, .4) : wr, ch, 28, 1, true, Math.PI * .42, Math.PI * 1.16), shiny(cc, 0), 0, cy0 - ch / 2, -.035, g); cape.scale.z = .74;
  if (lv >= 9 && !sit) { var hem = mesh(new T.TorusGeometry(wr, .035, 8, 40, Math.PI * 1.16), mat(0xfffdf6), 0, cy0 - ch + .02, -.035, g, false); hem.rotation.x = Math.PI / 2; hem.rotation.z = Math.PI * .92; hem.scale.y = .74; }
 }
 if (lv === 10 && !sit) {   /* 황제의 홀 */
  cyl(.017, .017, .66, gold, .36, base + .22, .06, g, 10); ball(.055, shiny(0xe0233f, .3), .36, base + .59, .06, g); ring(.06, .012, gold, base + .545, g, 1).position.set(.36, base + .545, .06);
 }
 var h = head(a, name, stamps); h.position.set(0, base + .92, .02); g.add(h); g.userData.head = h; g.userData.phase = hash(name) % 100 / 16; g.userData.crown = CH[lv - 1];
 return g;
}
/* 머리 위 이름표 */
function tag(lines, o) {
 o = o || {};
 var W = o.cw || 360, H = 70 + (lines.length - 1) * 44;
 var tex = canvasTex(W, H, function (g) {
  rr(g, 4, 4, W - 8, H - 8, 22); g.fillStyle = o.me ? 'rgba(255,240,190,.97)' : 'rgba(255,253,248,.95)'; g.fill(); g.lineWidth = o.me ? 7 : 4; g.strokeStyle = o.me ? '#c99517' : '#c9b48a'; g.stroke();
  g.textAlign = 'center'; g.textBaseline = 'middle';
  lines.forEach(function (l, i) { g.font = (i ? '700 31px ' : '900 38px ') + FONT; g.fillStyle = l.c || '#232733'; g.fillText(l.t, W / 2, 37 + i * 44, W - 24); });
 });
 var s = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, depthTest: !o.top }));
 var w = o.w || 1.1; s.scale.set(w, w * H / W, 1); s.renderOrder = o.top ? 5 : 0; return s;
}
function noticeBoard(scene, x, y, z, i) {
 var tex = canvasTex(360, 260, function (g, w, h) { g.fillStyle = '#b9966a'; g.fillRect(0, 0, w, h); g.fillStyle = '#d9b98c'; g.fillRect(14, 14, w - 28, h - 28); [[34, 40, 90, 120, '#fffdf6'], [140, 52, 96, 74, '#fff1b8'], [252, 36, 74, 110, '#fffdf6'], [60, 172, 110, 60, '#dbeafe'], [196, 148, 104, 84, '#fde2e4']].forEach(function (p, k) { g.save(); g.translate(p[0] + p[2] / 2, p[1] + p[3] / 2); g.rotate(((k + i) % 3 - 1) * .05); g.fillStyle = p[4]; g.fillRect(-p[2] / 2, -p[3] / 2, p[2], p[3]); g.fillStyle = 'rgba(60,70,90,.35)'; for (var l = 0; l < 4; l++) g.fillRect(-p[2] / 2 + 10, -p[3] / 2 + 16 + l * 13, p[2] - 20 - (l % 2) * 16, 3); g.fillStyle = '#c9566a'; g.beginPath(); g.arc(0, -p[3] / 2 + 6, 4, 0, 7); g.fill(); g.restore(); }); });
 plane(1.45, 1.05, tex, x, y, z, scene);
}
function plant(scene, x, z) { cyl(.22, .17, .36, 0xc97b4a, x, .18, z, scene); [[0, .62, 0, .28], [-.18, .5, .05, .18], [.17, .52, -.06, .2], [.02, .86, 0, .19]].forEach(function (p) { ball(p[3], 0x5f9e55, x + p[0], p[1], z + p[2], scene); }); }

/* ───── 공통 무대 ───── */
function stage(el, bg, lt) {
 lt = lt || { sky: 0xfff7e8, ground: 0x7d7f86, hemi: .8, sun: .5, from: [3.5, 6.5, 3] };
 T = window.THREE; MATS = {};
 var renderer = new T.WebGLRenderer({ antialias: true }); renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); renderer.outputEncoding = T.sRGBEncoding; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
 el.innerHTML = ''; el.appendChild(renderer.domElement); renderer.domElement.style.cssText = 'display:block;width:100%;height:100%;touch-action:pan-y;cursor:grab';
 var scene = new T.Scene(); scene.background = new T.Color(bg);
 var camera = new T.PerspectiveCamera(50, 1, .1, 60);
 scene.add(new T.HemisphereLight(lt.sky, lt.ground, lt.hemi));
 var sun = new T.DirectionalLight(0xffffff, lt.sun); sun.position.set(lt.from[0], lt.from[1], lt.from[2]); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 4; sun.shadow.camera.left = -9; sun.shadow.camera.right = 9; sun.shadow.camera.top = 9; sun.shadow.camera.bottom = -9; sun.shadow.bias = -.0008; scene.add(sun);
 var S = { el: el, renderer: renderer, scene: scene, camera: camera, picks: [], ticks: [], yaw: 0, look: new T.Vector3(), pos: new T.Vector3(), tween: null, dead: false, fit: null };
 function size() { var w = el.clientWidth || 360, h = el.clientHeight || 420; renderer.setSize(w, h, false); camera.aspect = w / h; if (S.fit) S.fit(w / h); camera.updateProjectionMatrix(); }
 S.size = size;
 var ro = window.ResizeObserver ? new ResizeObserver(size) : null; if (ro) ro.observe(el);
 var down = null;
 renderer.domElement.addEventListener('pointerdown', function (e) { down = { x: e.clientX, y: e.clientY, yaw: S.yaw, moved: false }; });
 renderer.domElement.addEventListener('pointermove', function (e) { if (!down) return; var dx = e.clientX - down.x; if (Math.abs(dx) + Math.abs(e.clientY - down.y) > 9) down.moved = true; if (down.moved && !S.locked) S.yaw = Math.max(-.6, Math.min(.6, down.yaw - dx / 380)); });
 renderer.domElement.addEventListener('pointercancel', function () { down = null; });
 renderer.domElement.addEventListener('pointerup', function (e) {
  var d = down; down = null; if (!d || d.moved || S.tween) return;
  var r = renderer.domElement.getBoundingClientRect(), v = new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1), rc = new T.Raycaster(); rc.setFromCamera(v, camera);
  var hit = rc.intersectObjects(S.picks, true)[0]; if (!hit) return; var o = hit.object; while (o && !o.userData.pick) o = o.parent; if (o) o.userData.pick();
 });
 var t0 = performance.now();
 (function loop() {
  if (S.dead) return; S.raf = requestAnimationFrame(loop);
  if (!el.isConnected) return;
  var t = (performance.now() - t0) / 1000;
  if (S.tween) { var tw = S.tween, k = Math.min(1, (performance.now() - tw.at) / tw.ms), q = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; if (tw.p0) { S.pos.lerpVectors(tw.p0, tw.p1, q); S.look.lerpVectors(tw.l0, tw.l1, q); } if (tw.step) tw.step(q); if (k >= 1) { S.tween = null; if (tw.done) tw.done(); if (S.dead) return; } }
  var off = S.pos.clone().sub(S.look); off.applyAxisAngle(new T.Vector3(0, 1, 0), S.yaw); camera.position.copy(S.look).add(off); camera.lookAt(S.look);
  S.ticks.forEach(function (f) { f(t); });
  renderer.render(scene, camera);
 })();
 S.move = function (p, l, ms, done) { S.yaw = 0; S.tween = { at: performance.now(), ms: ms, p0: S.pos.clone(), p1: p, l0: S.look.clone(), l1: l, done: done }; };
 S.dispose = function () {
  if (S.dead) return; S.dead = true; cancelAnimationFrame(S.raf); if (ro) ro.disconnect();
  scene.traverse(function (o) { if (o.geometry) o.geometry.dispose(); var m = o.material; if (m) { if (m.map) m.map.dispose(); m.dispose(); } });
  renderer.dispose(); if (renderer.forceContextLoss) renderer.forceContextLoss(); if (renderer.domElement.parentNode) renderer.domElement.remove();
 };
 return S;
}

/* ───── 복도 ───── */
function hall(el, o) {
 var S = stage(el, 0xc7d5e6), sc = S.scene, list = o.students || [], n = list.length;
 var ht = floorTex(); ht.repeat.set(12, 6.5);
 var floor = plane(22, 12, ht, 0, 0, 1.5, sc); floor.rotation.x = -Math.PI / 2;
 box(22, 5.2, .2, mat(0xc3d3e6, .95), 0, 2.6, -2.4, sc, false); box(22, .12, .05, mat(0xd8c6a2, .6), 0, .95, -2.28, sc, false); box(22, .1, .05, mat(0x8c8f96, .7), 0, .05, -2.28, sc, false);
 [-5.6, -3.3, 3.3, 5.6].forEach(function (x, i) { noticeBoard(sc, x, 2.25, -2.27, i); });
 /* 교실 문 (왼쪽 경첩) */
 var frame = new T.Group(); frame.position.set(0, 0, -2.26); sc.add(frame);
 plane(1.7, 2.75, canvasTex(64, 64, function (g) { g.fillStyle = '#3a2f22'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#ffe9a8'; g.fillRect(8, 8, 48, 56); }), 0, 1.38, .02, frame, true);
 var pivot = new T.Group(); pivot.position.set(-.82, 0, .09); frame.add(pivot);
 var door = box(1.64, 2.7, .09, 0x9c6a3c, .82, 1.35, 0, pivot);
 plane(.9, .7, canvasTex(180, 140, function (g, w, h) { var gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#eef5fb'); gr.addColorStop(1, '#c4d6e6'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 10; g.beginPath(); g.moveTo(30, 130); g.lineTo(100, 10); g.moveTo(75, 135); g.lineTo(125, 45); g.stroke(); }), .82, 1.95, .052, pivot, true); box(1.0, .06, .03, 0x7a4f2a, .82, 2.32, .055, pivot, false); box(1.0, .06, .03, 0x7a4f2a, .82, 1.58, .055, pivot, false);
 ball(.065, mat(0xf2c14e, .3), 1.46, 1.2, .09, pivot);
 box(1.9, .12, .2, 0x7a4f2a, 0, 2.81, .05, frame); box(.12, 2.8, .2, 0x7a4f2a, -.9, 1.4, .05, frame); box(.12, 2.8, .2, 0x7a4f2a, .9, 1.4, .05, frame);
 var sign = plane(2.5, .82, canvasTex(750, 246, function (g, w, h) { rr(g, 4, 4, w - 8, h - 8, 26); g.fillStyle = '#17284d'; g.fill(); g.lineWidth = 8; g.strokeStyle = '#e8cd9c'; g.stroke(); g.fillStyle = '#fff'; g.font = '900 66px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('공수내모 오답 교실', w / 2, 88); g.fillStyle = '#ffe08a'; g.font = '700 46px ' + FONT; g.fillText('👆 문을 누르면 들어가요', w / 2, 180); }), 0, 3.34, .1, frame, true);
 var enter = function () { if (o.onDoor) o.onDoor(); }; frame.userData.pick = enter; S.picks.push(frame);
 plant(sc, -2.05, -1.9); plant(sc, 2.05, -1.9);
 /* 친구들: 클리어가 많은 아이가 앞 가운데 */
 var rank = list.slice().sort(function (a, b) { return (b.clear - a.clear) || (a.left - b.left) || String(a.name).localeCompare(String(b.name)); });
 var medal = {}; rank.slice(0, 3).forEach(function (s, i) { if (s.clear > 0) medal[s.name] = ['🥇', '🥈', '🥉'][i]; });
 var kids = [];
 function layout(aspect) {
  var narrow = aspect < .9, per = narrow ? (n > 16 ? 6 : 4) : aspect < 1.4 ? (n > 18 ? 8 : 6) : (n > 16 ? 10 : 8), rows = Math.max(1, Math.ceil(n / per));
  var zs = Math.min(1.2, 3.4 / Math.max(1, rows - 1)), ys = Math.min(narrow ? .62 : .46, 2.4 / rows);
  var x0 = narrow ? .94 : 1.16, sx = narrow ? .86 : 1.14;
  kids.forEach(function (k) { sc.remove(k); }); kids = []; S.picks.length = 1; S.ticks.length = 0;
  rank.forEach(function (s, i) {
   var row = Math.floor(i / per), j = i % per, side = j % 2 ? 1 : -1, off = Math.floor(j / 2);
   var k = kid(s.av, s.name, false, s.stamps);
   /* 1등이 앞줄 문 옆, 뒷줄은 계단 위에 세워서 가려지지 않게 */
   k.position.set(side * (x0 + off * sx), row * ys, .35 + (rows - 1 - row) * zs - (rows - 1) * zs / 2);
   if (row) box(sx * .92, row * ys, Math.min(.8, zs), 0xc99d63, k.position.x, row * ys / 2, k.position.z, sc).userData.step = 1;
   var lines = [{ t: (medal[s.name] ? medal[s.name] + ' ' : '') + s.name + (s.stamps != null ? ' Lv.' + level(s.stamps).lv : '') }];
   if (s.left != null) lines.push({ t: narrow ? '남은' + s.left + '·클리어' + s.clear : '남은 ' + s.left + ' · 클리어 ' + s.clear, c: s.left ? '#9a2f2f' : '#1d6a47' });
   var tg = tag(lines, { w: narrow ? .84 : 1.08, cw: narrow ? 280 : 360, me: s.me });
   tg.position.set(0, 1.99 + (k.userData.crown || 0) + (off % 2) * .14, 0); k.add(tg);
   if (s.me) { var ring = mesh(new T.TorusGeometry(.42, .035, 8, 36), mat(0xffc93c, .4), 0, .03, 0, k, false); ring.rotation.x = Math.PI / 2; }
   k.userData.pick = function () { if (o.onPick) o.onPick(s); }; S.picks.push(k);
   sc.add(k); kids.push(k);
  });
  S.ticks.push(function (t) { kids.forEach(function (k) { var h = k.userData.head; if (h) { h.position.y = 1.44 + Math.sin(t * 2 + k.userData.phase) * .012; h.rotation.y = Math.sin(t * .7 + k.userData.phase) * .16; } }); });
  var side = Math.min(per / 2, Math.max(1, Math.ceil(n / 2))), need = Math.max(2 * (x0 + (side - 1) * sx) + (narrow ? .86 : 1.15), 3.4), half = Math.tan(S.camera.fov * Math.PI / 360), dist = Math.max(need / 2 / (half * aspect), 2.5 / half) + .85 + (rows - 1) * zs / 2 + (rows - 1) * .2;   /* 앞줄까지 거리로 계산해 양끝이 잘리지 않게 */
  S.look.set(0, 1.65 + (rows - 1) * (narrow ? .22 : .17), -.5); S.pos.set(0, 2.5 + (rows - 1) * (narrow ? .75 : .5), -.5 + dist);
 }
 S.fit = function (aspect) {
  sc.children.slice().forEach(function (c) { if (c.userData.step) { sc.remove(c); c.geometry.dispose(); } });
  layout(aspect);
 };
 S.size();
 return {
  dispose: S.dispose,
  openDoor: function (done) { S.locked = true; S.tween = { at: performance.now(), ms: 700, step: function (q) { pivot.rotation.y = -q * 1.75; }, done: function () { S.move(new T.Vector3(0, 1.6, -.6), new T.Vector3(0, 1.5, -3), 650, done); } }; }
 };
}

/* ───── 교실 (학원 실제 교실 사진을 본떴어요: 하늘색 벽 · 회색 바닥 · 초록 칠판 · 칸막이 책상 · 검정 의자 · 가운데 통로) ───── */
var TEX = {};
function grainTex(base, dark, n) {
 return canvasTex(512, 256, function (g, w, h) {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  var seed = n || 7; function r() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  for (var i = 0; i < 150; i++) { var y = r() * h, a = .04 + r() * .16; g.strokeStyle = r() < .72 ? 'rgba(' + dark + ',' + a + ')' : 'rgba(255,226,190,' + a * .7 + ')'; g.lineWidth = .6 + r() * 2.6; g.beginPath(); g.moveTo(-10, y); g.bezierCurveTo(w * .3, y + (r() - .5) * 18, w * .65, y + (r() - .5) * 18, w + 10, y + (r() - .5) * 10); g.stroke(); }
  for (var k = 0; k < 5; k++) { var x = r() * w, yy = r() * h; for (var j = 1; j < 5; j++) { g.strokeStyle = 'rgba(' + dark + ',.12)'; g.lineWidth = 1.2; g.beginPath(); g.ellipse(x, yy, j * 13, j * 2.6, 0, 0, 7); g.stroke(); } }
 });
}
function floorTex() {
 var t = canvasTex(512, 512, function (g) {
  g.fillStyle = '#75767a'; g.fillRect(0, 0, 512, 512);
  for (var i = 0; i < 70; i++) { var x = Math.random() * 512, y = Math.random() * 512, rad = 20 + Math.random() * 70, gr = g.createRadialGradient(x, y, 0, x, y, rad), c = Math.random() < .5 ? '40,42,48' : '170,172,176'; gr.addColorStop(0, 'rgba(' + c + ',.13)'); gr.addColorStop(1, 'rgba(' + c + ',0)'); g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2); }
  for (var k = 0; k < 2600; k++) { g.fillStyle = Math.random() < .5 ? 'rgba(30,30,34,.16)' : 'rgba(235,235,238,.13)'; g.fillRect(Math.random() * 512, Math.random() * 512, 1.6, 1.6); }
  g.strokeStyle = 'rgba(40,40,46,.28)'; g.lineWidth = 1.5; g.strokeRect(0, 0, 512, 512);
 });
 t.wrapS = t.wrapT = T.RepeatWrapping; return t;
}
/* 칠판: 분필 글씨 */
function chalkBoard(g, w, h, note) {
 var gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#3d6350'); gr.addColorStop(.55, '#466d59'); gr.addColorStop(1, '#3a5f4c'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
 for (var i = 0; i < 26; i++) { var x = Math.random() * w, y = Math.random() * h, rx = 60 + Math.random() * 190, s = g.createRadialGradient(x, y, 0, x, y, rx); s.addColorStop(0, 'rgba(235,240,232,.085)'); s.addColorStop(1, 'rgba(235,240,232,0)'); g.fillStyle = s; g.fillRect(x - rx, y - rx, rx * 2, rx * 2); }
 var hand = '"Nanum Pen Script","Gaegu","Noto Sans KR",cursive';
 function write(text, x, y, size, col, align) {
  g.font = size + 'px ' + hand; g.fillStyle = col || 'rgba(244,246,238,.93)'; g.textAlign = align || 'left'; g.textBaseline = 'middle'; g.fillText(text, x, y);
  var tw = g.measureText(text).width, x0 = align === 'center' ? x - tw / 2 : x; g.fillStyle = 'rgba(70,108,90,.55)'; for (var k = 0; k < tw * 1.6; k++) g.fillRect(x0 + Math.random() * tw, y - size * .36 + Math.random() * size * .72, 2, 2);   /* 분필 결 */
 }
 var d = new Date();
 write((d.getMonth() + 1) + '/' + d.getDate() + ' (' + '일월화수목금토'[d.getDay()] + ')', w - 40, 44, 46, 'rgba(255,224,130,.95)', 'right');
 write('공수내모 오답 교실', w / 2, 78, 116, null, 'center');
 write(note || '밀린 오답, 오늘 정복!', w / 2, 162, 68, 'rgba(255,224,130,.95)', 'center');
 write('① f(x) = (x−2)² + 3', 90, 240, 50); write('g(f(1)) = g(4) = 7', 132, 300, 46);
 write('② y = k/(x−p) + q', 90, 372, 50); write('점근선 x = p, y = q', 132, 428, 46);
 write('③ (x−a)² + (y−b)² = r²', w / 2 + 120, 240, 50); write('d < r  →  두 점에서 만난다', w / 2 + 164, 300, 46);
 write('④ a > 0, b > 0', w / 2 + 120, 372, 50); write('a + b ≥ 2√ab   (a = b)', w / 2 + 164, 428, 46);
 g.strokeStyle = 'rgba(244,246,238,.75)'; g.lineWidth = 3; g.beginPath(); g.moveTo(w / 2 - 300, 116); g.quadraticCurveTo(w / 2, 126, w / 2 + 300, 114); g.stroke();
}
function rounded(w, h, r) { var s = new T.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; }
/* 둘이 나란히 앉는 칸막이 책상 */
var DW = 1.06, DD = .74, PH = .25;
function deskPair(parent, x, z, mine) {
 var g = new T.Group(); g.position.set(x, 0, z); parent.add(g);
 var wood = TEX.wood, side = TEX.side, trim = TEX.trim, steel = TEX.leg;
 [-1, 1].forEach(function (d) {
  var top = box(DW, .05, DD, wood, d * DW / 2, .76, 0, g); if (mine === d) top.material = TEX.mine;
  box(DW, PH, .036, side, d * DW / 2, .785 + PH / 2, -DD / 2, g);                         /* 앞 칸막이 */
  box(DW, .028, .05, trim, d * DW / 2, .785 + PH + .006, -DD / 2, g);
 });
 /* 옆 칸막이(바깥 둘 + 가운데 하나): 학생 쪽으로 둥글게 내려와요 */
 var sh = new T.Shape(); sh.moveTo(-DD / 2, 0); sh.lineTo(-DD / 2, PH); sh.lineTo(.06, PH); sh.quadraticCurveTo(.31, PH, .33, 0); sh.lineTo(-DD / 2, 0);
 var geo = new T.ExtrudeGeometry(sh, { depth: .034, bevelEnabled: false });
 var path = new T.CurvePath(), V = function (zz, y) { return new T.Vector3(0, y, zz); };
 path.add(new T.LineCurve3(V(-DD / 2, PH), V(.06, PH))); path.add(new T.QuadraticBezierCurve3(V(.06, PH), V(.31, PH), V(.33, .005)));
 var tube = new T.TubeGeometry(path, 26, .022, 8, false);
 [-DW, 0, DW].forEach(function (sx) {
  var p = mesh(geo, side, sx + .017, .785, 0, g); p.rotation.y = -Math.PI / 2;
  mesh(tube, trim, sx, .785, 0, g);
 });
 /* 검정 철 다리 */
 [-DW + .06, DW - .06].forEach(function (lx) { [-.29, .29].forEach(function (lz) { box(.05, .73, .05, steel, lx, .365, lz, g); }); box(.04, .05, .58, steel, lx, .7, 0, g); box(.04, .04, .58, steel, lx, .14, 0, g); });
 box(DW * 2 - .12, .06, .035, steel, 0, .69, -.28, g);
 return g;
}
/* 구멍 뚫린 검정 의자 */
function chair(parent, x, z, turn) {
 var g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = turn || 0; parent.add(g);
 var pl = TEX.plastic, st = TEX.chrome;
 var seat = mesh(new T.ExtrudeGeometry(rounded(.48, .44, .11), { depth: .035, bevelEnabled: true, bevelSize: .012, bevelThickness: .012, bevelSegments: 2 }), pl, 0, .475, 0, g); seat.rotation.x = Math.PI / 2;
 var back = rounded(.47, .25, .09);
 [.052, -.048].forEach(function (yy) { var hole = new T.Path(); hole.absellipse(0, yy, .12, .022, 0, Math.PI * 2, true, 0); back.holes.push(hole); });
 var b = mesh(new T.ExtrudeGeometry(back, { depth: .026, bevelEnabled: true, bevelSize: .008, bevelThickness: .008, bevelSegments: 1 }), pl, 0, .86, .22, g); b.rotation.x = .09;
 [-.17, .17].forEach(function (px) { var post = box(.03, .32, .025, pl, px, .6, .225, g); post.rotation.x = .09; });
 [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (c) { var l = cyl(.018, .016, .47, st, c[0] * .2, .225, c[1] * .18, g, 8); l.rotation.z = c[0] * .07; l.rotation.x = -c[1] * .09; });
 return g;
}
function room(el, o) {
 var S = stage(el, 0xd4e0ef, { sky: 0xffffff, ground: 0x8b8e96, hemi: .96, sun: .42, from: [1.4, 7.5, 2.2] }), sc = S.scene;
 var tex = function (t, rx, ry) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx || 1, ry || 1); return new T.MeshStandardMaterial({ map: t, roughness: .52, metalness: 0 }); };
 TEX = { wood: tex(grainTex('#a87a52', '66,38,18', 11)), side: tex(grainTex('#9b704b', '58,34,16', 29)), mine: tex(grainTex('#c9975f', '96,58,24', 11)),
  trim: mat(0x454850, .45), leg: mat(0x1d1f23, .45), plastic: mat(0x18191d, .5), chrome: new T.MeshStandardMaterial({ color: 0xc4c8cf, roughness: .32, metalness: .55 }) };
 var seats = (o.seats || []).slice();
 var rows = Math.max(4, Math.ceil(seats.length / 4)), dz = 1.62, z0 = -1.55, zb = -4.15, zEnd = z0 + rows * dz + 2.6, HW = 2.95, WH = 3.5;
 var ft = floorTex(); ft.repeat.set(3.2, (zEnd - zb) / 1.85);
 var floor = plane(HW * 2, zEnd - zb, ft, 0, 0, (zb + zEnd) / 2, sc); floor.rotation.x = -Math.PI / 2;
 var wall = mat(0xd4e3f6, .95);
 box(HW * 2 + .4, WH, .2, wall, 0, WH / 2, zb - .1, sc, false);
 [-1, 1].forEach(function (d) {
  var w = box(.2, WH, zEnd - zb, wall, d * (HW + .1), WH / 2, (zb + zEnd) / 2, sc, false); w.receiveShadow = true;
  box(.03, .11, zEnd - zb, mat(0xd8c6a2, .6), d * (HW - .012), .93, (zb + zEnd) / 2, sc, false);   /* 나무 허리띠 */
  box(.03, .09, zEnd - zb, mat(0x8c8f96, .7), d * (HW - .012), .045, (zb + zEnd) / 2, sc, false);
 });
 box(HW * 2, .09, .03, mat(0x8c8f96, .7), 0, .045, zb + .015, sc, false);
 /* 천장 등 */
 [-1.35, 1.35].forEach(function (lx) { for (var lz = z0 - .8; lz < zEnd - 2.5; lz += 2.3) { var lamp = new T.Mesh(new T.PlaneGeometry(1.0, .28), new T.MeshBasicMaterial({ color: 0xffffff })); lamp.position.set(lx, WH - .02, lz); lamp.rotation.x = Math.PI / 2; sc.add(lamp); } });
 /* 칠판 · 분필받침 · 스피커 */
 var BW = 5.45, BH = 1.92, BY = 2.1;
 var frameW = grainTex('#b9966a', '90,62,30', 5);
 [[0, BH / 2 + .045, BW + .18, .09], [0, -BH / 2 - .045, BW + .18, .09], [-BW / 2 - .045, 0, .09, BH], [BW / 2 + .045, 0, .09, BH]].forEach(function (f) { box(f[2], f[3], .08, new T.MeshStandardMaterial({ map: frameW, roughness: .55 }), f[0], BY + f[1], zb + .05, sc, false); });
 var cv = document.createElement('canvas'); cv.width = 1650; cv.height = 600; var board = new T.CanvasTexture(cv); board.encoding = T.sRGBEncoding; board.anisotropy = 8;
 var paint = function () { chalkBoard(cv.getContext('2d'), cv.width, cv.height, o.board); board.needsUpdate = true; };
 paint(); if (document.fonts && document.fonts.load) document.fonts.load('60px "Nanum Pen Script"', '공수내모 오답 교실').then(function () { if (!S.dead) paint(); });
 var bm = new T.Mesh(new T.PlaneGeometry(BW, BH), new T.MeshStandardMaterial({ map: board, roughness: .93 })); bm.position.set(0, BY, zb + .02); sc.add(bm);
 box(BW, .045, .13, mat(0x9d7a4e, .6), 0, BY - BH / 2 - .1, zb + .1, sc);
 [[-1.9, 0xffffff], [-1.65, 0xffe08a], [-1.38, 0xf2a6a6], [1.5, 0xffffff]].forEach(function (c) { var k = cyl(.018, .018, .15, c[1], c[0], BY - BH / 2 - .055, zb + .12, sc, 8); k.rotation.z = Math.PI / 2; });
 box(.36, .06, .1, mat(0x3a4a8a, .7), 1.9, BY - BH / 2 - .045, zb + .12, sc);
 box(.4, .24, .18, TEX.plastic, -.75, BY + BH / 2 + .24, zb + .09, sc, false); box(.32, .14, .02, mat(0x2d2f35, .9), -.75, BY + BH / 2 + .24, zb + .19, sc, false);
 /* 시계 */
 var ck = document.createElement('canvas'); ck.width = ck.height = 128; var ctex = new T.CanvasTexture(ck), drawn = -1; ctex.encoding = T.sRGBEncoding;
 function clock() { var n = new Date(); if (n.getSeconds() === drawn) return; drawn = n.getSeconds(); var g = ck.getContext('2d'); g.clearRect(0, 0, 128, 128); g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 64, 60, 0, 7); g.fill(); g.lineWidth = 7; g.strokeStyle = '#2b2d33'; g.stroke(); g.lineCap = 'round'; function hand(a, len, w, col) { g.strokeStyle = col || '#222'; g.lineWidth = w; g.beginPath(); g.moveTo(64, 64); g.lineTo(64 + Math.sin(a) * len, 64 - Math.cos(a) * len); g.stroke(); } for (var i = 0; i < 12; i++) { var a = i / 12 * Math.PI * 2; g.fillStyle = '#2b2d33'; g.beginPath(); g.arc(64 + Math.sin(a) * 50, 64 - Math.cos(a) * 50, i % 3 ? 2 : 4, 0, 7); g.fill(); } hand((n.getHours() % 12 + n.getMinutes() / 60) / 12 * Math.PI * 2, 28, 6); hand(n.getMinutes() / 60 * Math.PI * 2, 42, 4); hand(n.getSeconds() / 60 * Math.PI * 2, 46, 2, '#c0392b'); ctex.needsUpdate = true; }
 clock(); S.ticks.push(clock);
 var cm = new T.Mesh(new T.CircleGeometry(.19, 32), new T.MeshBasicMaterial({ map: ctex, transparent: true })); cm.position.set(HW - .02, 2.45, z0 - 1.2); cm.rotation.y = -Math.PI / 2; sc.add(cm);
 /* 선생님 책상(왼쪽): 모니터 · 노트북 · 물병 · 의자 */
 var tx = -1.55, tz = zb + .72, white = mat(0xd9dadd, .6);
 box(1.25, .05, .6, white, tx, .82, tz, sc); box(1.2, .5, .03, white, tx, .55, tz + .26, sc); [-.6, .6].forEach(function (dx) { box(.04, .82, .55, white, tx + dx, .41, tz, sc); });
 var mon = new T.Group(); mon.position.set(tx - .82, 0, tz - .1); mon.rotation.y = .35; sc.add(mon);
 box(.44, .5, .045, TEX.plastic, 0, 1.22, 0, mon); box(.4, .45, .01, mat(0x10131a, .25), 0, 1.22, .028, mon); box(.05, .2, .04, TEX.plastic, 0, .93, -.02, mon); box(.24, .02, .18, TEX.plastic, 0, .85, 0, mon);
 box(.42, .02, .28, TEX.chrome, tx + .12, .856, tz, sc); var lid = box(.42, .28, .016, TEX.chrome, tx + .12, 1.0, tz - .14, sc); lid.rotation.x = -.16; ball(.022, 0xffffff, tx + .12, 1.0, tz - .128, sc, 1, 1, .2);
 cyl(.032, .032, .17, mat(0xe9e3b8, .3), tx - .3, .93, tz + .05, sc, 12); cyl(.018, .018, .035, mat(0x2f6fb5, .5), tx - .3, 1.03, tz + .05, sc, 10);
 chair(sc, tx + .85, tz - .15, Math.PI - .4);
 /* 오른쪽 앞 작은 책상: 가방 · 프린트 */
 var rx = 2.15, rz = zb + .55, dk = TEX.side;
 box(1.0, .05, .55, dk, rx, .86, rz, sc); box(1.0, .84, .03, dk, rx, .43, rz - .26, sc); [-.48, .48].forEach(function (dx) { box(.04, .86, .55, dk, rx + dx, .43, rz, sc); });
 ball(.17, mat(0x1b1c20, .85), rx - .2, 1.02, rz, sc, 1.15, .9, .85); box(.26, .035, .3, 0xffffff, rx + .22, .905, rz + .02, sc); box(.24, .03, .28, 0xf4f0e4, rx + .24, .94, rz, sc);
 /* 학생 책상: 통로를 사이에 두고 두 칸씩 */
 var PX = 1.5;
 function at(i) { var r = Math.floor(i / 4), c = i % 4; return { x: [-PX - DW / 2, -PX + DW / 2, PX - DW / 2, PX + DW / 2][c], z: z0 + r * dz, pair: c < 2 ? -1 : 1, d: c % 2 ? 1 : -1 }; }
 var meI = -1; seats.forEach(function (s, i) { if (s.me) meI = i; });
 if (meI >= 0) { var target = Math.min(seats.length - 1, 5); var tmp = seats[target]; seats[target] = seats[meI]; seats[meI] = tmp; meI = target; }   /* 내 자리는 둘째 줄 통로 옆 */
 var mp = meI >= 0 ? at(meI) : null;
 for (var r = 0; r < rows; r++) [-1, 1].forEach(function (side) { deskPair(sc, side * PX, z0 + r * dz, mp && mp.pair === side && z0 + r * dz === mp.z ? mp.d : 0); });
 var myDesk = null, myPlate = null, kids = {}, chairs = [];
 for (var i = 0; i < rows * 4; i++) {
  var p = at(i), s = seats[i];
  chairs[i] = chair(sc, p.x + (s ? 0 : ((i * 37) % 7 - 3) * .012), p.z + .64 + (s ? 0 : ((i * 13) % 5) * .025), s ? 0 : ((i * 23) % 9 - 4) * .035);
  if (!s && (i * 7) % 5 === 1) { var paper = box(.3, .006, .22, 0xfdfcf7, p.x + .1, .789, p.z + .06, sc); paper.rotation.y = ((i % 3) - 1) * .25; }
  if (!s) continue;
  box(.34, .02, .25, s.me ? 0x2f5c9e : 0xf7f5ee, p.x - .16, .796, p.z + .04, sc); var pen = cyl(.011, .011, .22, 0xe0a72b, p.x + .2, .8, p.z + .06, sc, 8); pen.rotation.set(0, .5, Math.PI / 2);
  var plate = tag([{ t: s.me ? '내 자리 · ' + s.name : s.name }], { w: s.me ? .88 : .6, me: s.me }); plate.position.set(p.x, 1.16, p.z - DD / 2); sc.add(plate);
  if (s.me) {
   myPlate = plate;
   myDesk = new T.Group(); myDesk.position.set(p.x, 0, p.z); sc.add(myDesk);
   var hit = new T.Mesh(new T.BoxGeometry(DW, 1.1, 1.45), new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); hit.position.set(0, .6, .3); myDesk.add(hit);   /* 누르기 쉬운 범위 */
  }
 }
 var ring = null, arrow = null;
 if (myDesk) {
  ring = mesh(new T.TorusGeometry(.5, .03, 8, 48), new T.MeshBasicMaterial({ color: 0xffc93c }), 0, .03, .66, myDesk, false); ring.rotation.x = Math.PI / 2;
  arrow = tag([{ t: '👇 눌러서 앉기', c: '#17284d' }], { w: 1.15, top: true }); arrow.position.set(0, 1.72, .15); myDesk.add(arrow);
  myDesk.userData.pick = function () { if (o.onDesk) o.onDesk(); }; S.picks.push(myDesk);
 }
 function setSeats(list) {
  var here = {}; list.forEach(function (x) { if (!x.me) here[x.name] = x; });
  Object.keys(kids).forEach(function (n) { if (!here[n]) { sc.remove(kids[n]); delete kids[n]; } });
  seats.forEach(function (s, i) { if (!s || s.me || !here[s.name] || kids[s.name]) return; var p = at(i), k = kid(here[s.name].av || s.av, s.name, true, s.stamps); k.position.set(p.x, 0, p.z + .68); k.rotation.y = Math.PI; sc.add(k); kids[s.name] = k; });
 }
 S.ticks.push(function (t) {
  Object.keys(kids).forEach(function (n) { var k = kids[n], h = k.userData.head; h.position.y = 1.42 + Math.sin(t * 1.8 + k.userData.phase) * .012; h.rotation.y = Math.sin(t * .6 + k.userData.phase) * .35; h.rotation.x = .12; });
  if (ring && !S.sat) { var q = 1 + Math.sin(t * 3) * .06; ring.scale.set(q, q, 1); arrow.position.y = 1.72 + Math.sin(t * 3) * .06; }
 });
 var mine = mp || { x: -PX + DW / 2, z: z0 + dz };
 S.fit = function (aspect) {
  if (S.sat) { seatView(0); return; }
  var narrow = aspect < 1;
  S.camera.fov = narrow ? 68 : 54;
  /* 교실 뒤에서 칠판을 바라보는 사진 같은 구도 */
  if (narrow) { S.look.set(mine.x * .35, .75, mine.z - .9); S.pos.set(mine.x * .35, 3.25, mine.z + 4.1); }
  else { S.look.set(0, .85, z0 - .2); S.pos.set(0, 2.55, z0 + 3 * dz + 1.35); }
 };
 function seatView(ms, done) {
  var p = new T.Vector3(mine.x * .8, 2.45, mine.z + 1.55), l = new T.Vector3(mine.x * .45, .95, mine.z - 1.5);   /* 내 책상 너머로 칠판 */
  if (arrow) arrow.visible = false; if (myPlate) myPlate.visible = false;
  if (ms) S.move(p, l, ms, done); else { S.pos.copy(p); S.look.copy(l); S.yaw = 0; }
 }
 S.size(); setSeats(seats.filter(function (s) { return s.here; }));
 return {
  dispose: S.dispose, setSeats: setSeats,
  sit: function (done) { S.sat = true; S.locked = true; if (ring) ring.visible = false; seatView(1100, done); },
  seatNow: function () { S.sat = true; S.locked = true; if (ring) ring.visible = false; seatView(0); }
 };
}

window.Room3D = { supported: supported, hall: hall, room: room };
})();
