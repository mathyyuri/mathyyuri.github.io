/* 공수내모 3D 교실의 인물·가구 — 아이(왕관·옷 10단계), 선생님, 책상·의자·칠판. three.js(r149) 를 써요.
   걸어 다니는 공간은 world3d.js 에 있어요. */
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
function ball(r, m, x, y, z, p, sx, sy, sz) { var o = mesh(new T.SphereGeometry(r, r < .03 ? 8 : r < .07 ? 10 : r < .14 ? 14 : 22, r < .03 ? 6 : r < .07 ? 8 : r < .14 ? 11 : 16), m, x, y, z, p); if (sx) o.scale.set(sx, sy, sz); return o; }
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
 var limbs = { arms: [], legs: [] };
 [-1, 1].forEach(function (d) {
  if (sit) {
   var arm = mesh(new T.CapsuleGeometry(.065, .24, 4, 10), mat(top), d * .27, base + .33, .08, g); arm.rotation.z = d * .22; arm.rotation.x = -.75;
   ball(.065, skin, d * .31, base + .24, .27, g);
   var th = mesh(new T.CapsuleGeometry(.085, .22, 4, 10), mat(pants), d * .12, base + .06, .17, g); th.rotation.x = Math.PI / 2;
   mesh(new T.CapsuleGeometry(.075, .28, 4, 10), mat(lv === 1 ? SKIN : pants), d * .12, base - .22, .36, g); ball(.09, shoe, d * .12, .07, .41, g, 1, .65, 1.4);
   return;
  }
  var ap = new T.Group(); ap.position.set(d * .24, base + .5, 0); g.add(ap); limbs.arms.push(ap);
  var ar = mesh(new T.CapsuleGeometry(.065, .24, 4, 10), mat(top), d * .03, -.17, 0, ap); ar.rotation.z = d * .22;
  ball(.065, skin, d * .07, -.37, 0, ap);
  var lp = new T.Group(); lp.position.set(d * .12, .5, 0); g.add(lp); limbs.legs.push(lp);
  if (lv === 1) { cyl(.09, .075, .17, pants, 0, -.12, 0, lp); mesh(new T.CapsuleGeometry(.065, .18, 4, 10), mat(SKIN), 0, -.28, 0, lp); }
  else mesh(new T.CapsuleGeometry(.085, .3, 4, 10), mat(pants), 0, -.23, 0, lp);
  ball(.095, shoe, 0, -.44, .05, lp, 1, .65, 1.4);
 });
 g.userData.limbs = limbs;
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
 var h = head(a, name, stamps); h.position.set(0, base + .92, .02); g.add(h); g.userData.head = h; g.userData.headY = base + .92; g.userData.phase = hash(name) % 100 / 16; g.userData.crown = CH[lv - 1];
 return g;
}
/* ───── 선생님: 어른 모습 (원장님은 긴 웨이브 머리 · 진주 핀 · 아이보리 재킷) ───── */
function grown(admin) {
 var g = new T.Group(), skin = 0xf6cfae, hairC = admin ? 0x2e1a14 : 0x2b2622, jacket = admin ? 0xf0e6d4 : 0x2b3a67, inner = admin ? 0xfffaf0 : 0xf2f2f2, skirt = admin ? 0x22232a : 0x3b3f4a;
 var gold = shiny(0xe7b84a, .55), limbs = { arms: [], legs: [] };
 [-1, 1].forEach(function (d) {
  var lp = new T.Group(); lp.position.set(d * .095, .68, 0); g.add(lp); limbs.legs.push(lp);
  mesh(new T.CapsuleGeometry(.068, .5, 4, 10), mat(admin ? skin : skirt), 0, -.31, 0, lp);
  ball(.085, admin ? 0xe9dcc4 : 0x2b2f3a, 0, -.63, .045, lp, .9, .55, 1.45); if (admin) cyl(.016, .012, .07, 0xd9c9ab, 0, -.645, -.055, lp, 8);
  var ap = new T.Group(); ap.position.set(d * .235, 1.27, 0); g.add(ap); limbs.arms.push(ap);
  var ar = mesh(new T.CapsuleGeometry(.062, .36, 4, 10), mat(jacket), d * .035, -.23, 0, ap); ar.rotation.z = d * .15;
  ball(.056, skin, d * .075, -.49, 0, ap);
 });
 if (admin) { var sk = cyl(.17, .205, .32, skirt, 0, .69, 0, g, 24); sk.scale.z = .8; }
 var torso = mesh(new T.CapsuleGeometry(.19, .3, 6, 18), mat(jacket), 0, 1.07, 0, g); torso.scale.z = .78;
 var waist = cyl(.178, .19, .13, jacket, 0, .88, 0, g, 24); waist.scale.z = .8;
 var vee = mesh(new T.ConeGeometry(.085, .27, 4), mat(inner), 0, 1.19, .123, g, false); vee.rotation.x = Math.PI; vee.rotation.y = Math.PI / 4; vee.scale.z = .3;
 [-1, 1].forEach(function (d) { var lap = box(.045, .29, .02, mat(admin ? 0xfbf4e6 : 0x35467c, .8), d * .075, 1.2, .148, g, false); lap.rotation.z = -d * .32; lap.rotation.x = -.1; });
 ball(.022, gold, 0, 1.02, .155, g);
 if (admin) { ring(.062, .006, gold, 1.335, g, 1).position.z = .02; ball(.017, gold, 0, 1.30, .095, g); }
 cyl(.06, .07, .14, skin, 0, 1.39, .005, g);
 /* 얼굴 */
 var h = new T.Group(); h.position.set(0, 1.66, .01); g.add(h);
 var R = .265, hm = new T.MeshStandardMaterial({ color: hairC, roughness: .55, side: T.DoubleSide });
 ball(R, skin, 0, 0, 0, h, .94, 1.03, .96);
 [-1, 1].forEach(function (d) {
  ball(.046, skin, d * .25, -.015, 0, h, .6, 1, .8);
  ball(.043, 0xffffff, d * .09, .006, .228, h, 1.15, .62, .5); ball(.024, 0x4a2a1c, d * .087, .005, .247, h, 1, 1, .55); ball(.008, 0xffffff, d * .087 + .009, .014, .262, h);
  var lid = box(.095, .012, .012, 0x2a1710, d * .092, .033, .25, h, false); lid.rotation.z = -d * .1;
  var brow = box(.095, .013, .012, mat(0x4a2e22, .8), d * .095, .082, .243, h, false); brow.rotation.z = -d * .09;
  ball(.04, 0xf0a097, d * .15, -.07, .2, h, 1, .6, .3);
  if (admin) { ball(.022, gold, d * .247, -.07, .02, h); ball(.017, 0xfffaf2, d * .25, -.105, .022, h); }
 });
 ball(.019, 0xedb994, 0, -.045, .253, h, .8, 1.2, 1);
 ball(.045, admin ? 0xc93a33 : 0xc46a63, 0, -.108, .228, h, 1.25, .34, .45); ball(.04, admin ? 0xd8473d : 0xd27d74, 0, -.128, .224, h, 1.15, .4, .45);
 /* 머리카락: 옆 가르마 + 어깨 아래까지 웨이브 */
 var top = dome(R + .014, 0, Math.PI * .33, hm, h, .01, -.008); top.scale.set(.96, 1.06, 1);
 var bk = mesh(new T.SphereGeometry(R + .018, 26, 20, Math.PI, Math.PI, 0, Math.PI * .72), hm, 0, .008, -.012, h); bk.scale.set(.98, 1.04, 1);
 var sweep = ball(.15, hm, -.085, .185, .15, h, 1.35, .52, .72); sweep.rotation.z = .42;
 var sweep2 = ball(.11, hm, .11, .2, .14, h, 1.2, .5, .7); sweep2.rotation.z = -.38;
 if (admin) {
  [-1, 1].forEach(function (d) {
   for (var i = 0; i < 9; i++) { var k = i / 8, w = ball(.098 - k * .036, hm, d * (.235 + Math.sin(i * 1.7) * .038 + k * .025), .07 - i * .078, -.055 - k * .035 + Math.cos(i * 1.7) * .02, h, .72, 1.18, .8); w.rotation.z = d * Math.sin(i * 1.7) * .4; }
  });
  var bl = ball(.2, hm, 0, -.24, -.17, h, 1.25, 1.75, .55); bl.castShadow = true;
  for (var j = 0; j < 5; j++) ball(.085, hm, (j - 2) * .1, -.55 - (j % 2) * .045, -.15, h, .85, 1.15, .65);
  /* 진주 머리핀 */
  [[.232, .11, .12], [.246, .072, .128], [.254, .03, .124]].forEach(function (q, n) { ball(.024 - n * .002, new T.MeshStandardMaterial({ color: 0xfffaf0, roughness: .2, emissive: 0x887766, emissiveIntensity: .25 }), q[0], q[1], q[2], h); ball(.011, gold, q[0] + .018, q[1] + .016, q[2] - .004, h); });
 } else {
  [-1, 1].forEach(function (d) { ball(.12, hm, d * .23, -.09, -.05, h, .68, 1.5, 1); });
 }
 g.userData.head = h; g.userData.headY = 1.66; g.userData.limbs = limbs; g.userData.phase = 1.3; g.userData.crown = .1;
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

/* ───── 교실 (학원 실제 교실 사진을 본떴어요: 하늘색 벽 · 회색 바닥 · 초록 칠판 · 칸막이 책상 · 검정 의자 · 가운데 통로) ───── */
var TEX = {};
function makeTex() {
 var tex = function (t, rx, ry) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx || 1, ry || 1); return new T.MeshStandardMaterial({ map: t, roughness: .52, metalness: 0 }); };
 TEX = { wood: tex(grainTex('#a87a52', '66,38,18', 11)), side: tex(grainTex('#9b704b', '58,34,16', 29)), mine: tex(grainTex('#c9975f', '96,58,24', 11)),
  trim: mat(0x454850, .45), leg: mat(0x1d1f23, .45), plastic: mat(0x18191d, .5), chrome: new T.MeshStandardMaterial({ color: 0xc4c8cf, roughness: .32, metalness: .55 }) };
 return TEX;
}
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
window.Room3D = { supported: supported, lib: { init: function () { T = window.THREE; MATS = {}; return T; }, mat: mat, mesh: mesh, box: box, ball: ball, cyl: cyl, canvasTex: canvasTex, plane: plane, rr: rr, FONT: FONT, hash: hash, kid: kid, grown: grown, tag: tag, noticeBoard: noticeBoard, plant: plant, grainTex: grainTex, floorTex: floorTex, chalkBoard: chalkBoard, makeTex: makeTex, deskPair: deskPair, chair: chair, DW: DW, DD: DD } };
})();
