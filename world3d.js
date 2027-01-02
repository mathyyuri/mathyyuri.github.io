/* 공수내모 걸어 다니는 3D 공간 — 복도 → 깜빡이는 교실 문 → 교실 → 빈자리 아무 데나 → 책상의 MEN BOOK.
   Room3D.world(상자, {me:{name,av,stamps,staff,admin}, classmates:[…], spawn:'hall'|'inside'|'seat', seat, pos, board,
                       onState(s), onSeat(번호)→Promise<bool>, onBook(), onPeer(사람), onDisplay(사람)})
   돌려주는 것: {dispose, state, setPeers, setClassmates, sit, stand, sitNearest, goInside, goHall, bubble, zoom} */
(function () {
'use strict';
if (!window.Room3D) return;
var L = window.Room3D.lib;
var PX = 1.5, DZ = 1.75, Z0 = -1.55, ROWS = 6, ZB = -4.15, HW = 2.95, ZW = Z0 + ROWS * DZ + .55, CW = 4.5, CZ = ZW + 5.8, WH = 3.4, NSEAT = ROWS * 4, RAD = .17, SPEED = 2.5;

function seatAt(i) {
 var DW = L.DW, r = Math.floor(i / 4), c = i % 4, x = [-PX - DW / 2, -PX + DW / 2, PX - DW / 2, PX + DW / 2][c], z = Z0 + r * DZ;
 return { x: x, z: z, sx: x, sz: z + .68, ax: x, az: z + 1.08 };
}

function world(el, o) {
 var T = L.init(), TEX = L.makeTex(), mat = L.mat, mesh = L.mesh, box = L.box, FONT = L.FONT, DW = L.DW;
 var dead = false, raf = 0, me = o.me || {}, staff = !!me.staff;

 /* ───── 화면 · 빛 ───── */
 var renderer = new T.WebGLRenderer({ antialias: true }); renderer.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1)); renderer.outputEncoding = T.sRGBEncoding; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
 el.innerHTML = ''; el.appendChild(renderer.domElement); renderer.domElement.style.cssText = 'display:block;width:100%;height:100%;touch-action:none;cursor:grab';
 var scene = new T.Scene(); scene.background = new T.Color(0xcfdcef);
 var camera = new T.PerspectiveCamera(52, 1, .1, 60);
 scene.add(new T.HemisphereLight(0xffffff, 0x8b8e96, .95));
 var sun = new T.DirectionalLight(0xffffff, .42); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.camera.left = -6; sun.shadow.camera.right = 6; sun.shadow.camera.top = 6; sun.shadow.camera.bottom = -6; sun.shadow.bias = -.0008; scene.add(sun); scene.add(sun.target);

 /* ───── 가볍게: 작은 조각 수백 개를 색만 점에 적어 한 덩어리로 합쳐요 ───── */
 var VM = [new T.MeshStandardMaterial({ vertexColors: true, roughness: .84, side: T.DoubleSide }), new T.MeshStandardMaterial({ vertexColors: true, roughness: .36, metalness: .38, side: T.DoubleSide, emissive: 0x241a08 })];
 function merge(list, parent, space) {
  var pos = [], nor = [], col = [], inv = space ? new T.Matrix4().copy(space.matrixWorld).invert() : null, mx = new T.Matrix4();
  list.forEach(function (m) {
   var g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
   if (space) mx.multiplyMatrices(inv, m.matrixWorld); else { m.updateMatrix(); mx.copy(m.matrix); }
   g.applyMatrix4(mx);
   var a = g.attributes.position.array, b = g.attributes.normal.array, c = m.material.color;
   for (var i = 0; i < a.length; i += 3) { pos.push(a[i], a[i + 1], a[i + 2]); nor.push(b[i], b[i + 1], b[i + 2]); col.push(c.r, c.g, c.b); }
   g.dispose();
  });
  var out = new T.BufferGeometry(); out.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); out.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  var mm = new T.Mesh(out, VM[list[0].material.metalness > .2 ? 1 : 0]); mm.castShadow = true; mm.receiveShadow = true; parent.add(mm);
  list.forEach(function (m) { m.parent.remove(m); m.geometry.dispose(); });
 }
 function plain(m) { return m.isMesh && m.visible && m.material && m.material.isMeshStandardMaterial && !m.material.map && !m.material.transparent && !m.material.vertexColors && !m.children.length && !m.userData.wall; }
 /* 사람: 관절(묶음)마다 합쳐서 팔다리·고개는 계속 움직여요 */
 function bakeBody(node) {
  var shiny = [], dull = [];
  node.children.slice().forEach(function (c) { if (plain(c)) (c.material.metalness > .2 ? shiny : dull).push(c); else if (!c.isSprite && c.children.length) bakeBody(c); });
  [shiny, dull].forEach(function (l) { if (l.length) merge(l, node); });
 }
 /* 움직이지 않는 가구: 통째로 합쳐요 */
 function bakeStatic(root, skip) {
  root.updateMatrixWorld(true); var shiny = [], dull = [];
  root.traverse(function (c) { if (plain(c) && skip.indexOf(c) < 0) (c.material.metalness > .2 ? shiny : dull).push(c); });
  [shiny, dull].forEach(function (l) { if (l.length) merge(l, root, root); });
 }

 /* ───── 벽: 안쪽에서만 보이는 얇은 면이라, 카메라가 밖으로 나가도 안이 보여요 ───── */
 function face(w, h, m, x, y, z, ry, parent) { var p = new T.Mesh(new T.PlaneGeometry(w, h), m); p.position.set(x, y, z); p.rotation.y = ry || 0; p.receiveShadow = true; p.userData.wall = true; (parent || scene).add(p); return p; }
 var wallM = mat(0xd4e3f6, .95), hallM = mat(0xc3d3e6, .95), woodM = mat(0xd8c6a2, .6), baseM = mat(0x8c8f96, .7);
 var classG = new T.Group(), hallG = new T.Group(), doorWallOut = new T.Group(), doorWallIn = new T.Group(); scene.add(classG, hallG, doorWallOut, doorWallIn);

 var ft = L.floorTex(); ft.repeat.set(3.2, (ZW - ZB) / 1.85);
 var floor = L.plane(HW * 2, ZW - ZB, ft, 0, 0, (ZB + ZW) / 2, scene); floor.rotation.x = -Math.PI / 2;
 var ht = L.floorTex(); ht.repeat.set(5, 3.2);
 var floor2 = L.plane(CW * 2, CZ - ZW, ht, 0, 0, (ZW + CZ) / 2, scene); floor2.rotation.x = -Math.PI / 2;

 /* 교실 벽 */
 face(HW * 2, WH, wallM, 0, WH / 2, ZB, 0, classG);
 [-1, 1].forEach(function (d) {
  var ry = -d * Math.PI / 2, mid = (ZB + ZW) / 2, len = ZW - ZB;
  face(len, WH, wallM, d * HW, WH / 2, mid, ry, classG); face(len, .11, woodM, d * (HW - .006), .93, mid, ry, classG); face(len, .09, baseM, d * (HW - .006), .045, mid, ry, classG);
  for (var k = 0; k < 4; k++) { var wz = ZB + 2.2 + k * 2.8; face(1.5, 1.0, mat(0xbfd9f2, .35), d * (HW - .008), 2.15, wz, ry, classG); face(1.5, .05, woodM, d * (HW - .012), 2.15, wz, ry, classG); face(.05, 1.0, woodM, d * (HW - .014), 2.15, wz, ry, classG); }
 });
 face(HW * 2, .09, baseM, 0, .045, ZB + .006, 0, classG);
 /* 복도 벽 */
 face(CW * 2, WH, hallM, 0, WH / 2, CZ, Math.PI, hallG);
 [-1, 1].forEach(function (d) {
  var ry = -d * Math.PI / 2, mid = (ZW + CZ) / 2, len = CZ - ZW;
  face(len, WH, hallM, d * CW, WH / 2, mid, ry, hallG); face(len, .11, woodM, d * (CW - .006), .93, mid, ry, hallG);
 });
 L.noticeBoard(hallG, -CW + .02, 2.2, ZW + 2.9, 1); hallG.children[hallG.children.length - 1].rotation.y = Math.PI / 2;
 L.noticeBoard(hallG, CW - .02, 2.2, ZW + 2.9, 2); hallG.children[hallG.children.length - 1].rotation.y = -Math.PI / 2;
 L.plant(hallG, -CW + .35, CZ - .35); L.plant(hallG, CW - .35, CZ - .35);

 /* 문이 있는 벽: 앞뒤 두 면 */
 var DOORW = 1.3, DOORH = 2.5;
 [[doorWallOut, 0, CW, ZW + .06, hallM], [doorWallIn, Math.PI, HW, ZW - .06, wallM]].forEach(function (w) {
  var g = w[0], half = w[2], seg = half - DOORW / 2;
  [-1, 1].forEach(function (d) { face(seg, WH, w[4], d * (DOORW / 2 + seg / 2), WH / 2, w[3], w[1], g); face(seg, .11, woodM, d * (DOORW / 2 + seg / 2), .93, w[3] + (w[1] ? -.006 : .006), w[1], g); });
  face(DOORW, WH - DOORH, w[4], 0, DOORH + (WH - DOORH) / 2, w[3], w[1], g);
 });
 /* 문 */
 var frame = new T.Group(); frame.position.set(0, 0, ZW); scene.add(frame);
 [-1, 1].forEach(function (d) { box(.1, DOORH + .1, .2, 0x7a4f2a, d * (DOORW / 2 + .04), DOORH / 2, 0, frame); }); box(DOORW + .18, .1, .2, 0x7a4f2a, 0, DOORH + .05, 0, frame);
 var pivot = new T.Group(); pivot.position.set(-DOORW / 2, 0, 0); frame.add(pivot);
 box(DOORW - .02, DOORH - .02, .07, 0x9c6a3c, DOORW / 2, DOORH / 2, 0, pivot);
 var glass = L.canvasTex(180, 140, function (g, w, h) { var gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#eef5fb'); gr.addColorStop(1, '#c4d6e6'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 10; g.beginPath(); g.moveTo(30, 130); g.lineTo(100, 10); g.stroke(); });
 L.plane(.7, .55, glass, DOORW / 2, 1.8, .041, pivot, true); var gl2 = L.plane(.7, .55, glass, DOORW / 2, 1.8, -.041, pivot, true); gl2.rotation.y = Math.PI;
 L.ball(.055, mat(0xf2c14e, .3), DOORW - .16, 1.15, .07, pivot); L.ball(.055, mat(0xf2c14e, .3), DOORW - .16, 1.15, -.07, pivot);
 /* 깜빡이는 빛 테두리 + 안내 */
 var glowM = new T.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: .9 }), glow = new T.Group(); glow.position.set(0, 0, ZW + .13); scene.add(glow);
 [[0, DOORH + .15, DOORW + .42, .09], [-DOORW / 2 - .16, DOORH / 2 + .07, .09, DOORH + .15], [DOORW / 2 + .16, DOORH / 2 + .07, .09, DOORH + .15]].forEach(function (p) { var b = new T.Mesh(new T.BoxGeometry(p[2], p[3], .03), glowM); b.position.set(p[0], p[1], 0); glow.add(b); });
 var haloM = new T.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: .45, depthWrite: false }), halo = new T.Mesh(new T.CircleGeometry(.85, 40), haloM); halo.rotation.x = -Math.PI / 2; halo.position.set(0, .012, ZW + .8); scene.add(halo);
 var sign = L.plane(2.3, .7, L.canvasTex(750, 228, function (g, w, h) { L.rr(g, 4, 4, w - 8, h - 8, 26); g.fillStyle = '#17284d'; g.fill(); g.lineWidth = 8; g.strokeStyle = '#e8cd9c'; g.stroke(); g.fillStyle = '#fff'; g.font = '900 68px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('공수내모 오답 교실', w / 2, h / 2 + 4); }), 0, DOORH + .56, ZW + .12, scene, true);
 var enterTag = L.tag([{ t: '👆 눌러서 들어가기', c: '#17284d' }], { w: 1.35, top: true }); enterTag.position.set(0, 2.08, ZW + .3); scene.add(enterTag);
 var doorHit = new T.Mesh(new T.BoxGeometry(DOORW + .5, DOORH + .4, .5), new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); doorHit.position.set(0, DOORH / 2, ZW); scene.add(doorHit);

 /* ───── 칠판 · 시계 · 선생님 책상 ───── */
 var BW = 5.45, BH = 1.92, BY = 2.1, frameW = L.grainTex('#b9966a', '90,62,30', 5);
 [[0, BH / 2 + .045, BW + .18, .09], [0, -BH / 2 - .045, BW + .18, .09], [-BW / 2 - .045, 0, .09, BH], [BW / 2 + .045, 0, .09, BH]].forEach(function (f) { box(f[2], f[3], .08, new T.MeshStandardMaterial({ map: frameW, roughness: .55 }), f[0], BY + f[1], ZB + .05, classG, false); });
 var cv = document.createElement('canvas'); cv.width = 1650; cv.height = 600; var board = new T.CanvasTexture(cv); board.encoding = T.sRGBEncoding; board.anisotropy = 8;
 var paint = function () { L.chalkBoard(cv.getContext('2d'), cv.width, cv.height, o.board); board.needsUpdate = true; };
 paint(); if (document.fonts && document.fonts.load) document.fonts.load('60px "Nanum Pen Script"', '공수내모 오답 교실').then(function () { if (!dead) paint(); });
 face(BW, BH, new T.MeshStandardMaterial({ map: board, roughness: .93 }), 0, BY, ZB + .02, 0, classG);
 box(BW, .045, .13, mat(0x9d7a4e, .6), 0, BY - BH / 2 - .1, ZB + .1, classG);
 var ck = document.createElement('canvas'); ck.width = ck.height = 128; var ctex = new T.CanvasTexture(ck), drawn = -1; ctex.encoding = T.sRGBEncoding;
 function clock() { var n = new Date(); if (n.getSeconds() === drawn) return; drawn = n.getSeconds(); var g = ck.getContext('2d'); g.clearRect(0, 0, 128, 128); g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 64, 60, 0, 7); g.fill(); g.lineWidth = 7; g.strokeStyle = '#2b2d33'; g.stroke(); g.lineCap = 'round'; function hand(a, len, w, col) { g.strokeStyle = col || '#222'; g.lineWidth = w; g.beginPath(); g.moveTo(64, 64); g.lineTo(64 + Math.sin(a) * len, 64 - Math.cos(a) * len); g.stroke(); } hand((n.getHours() % 12 + n.getMinutes() / 60) / 12 * Math.PI * 2, 28, 6); hand(n.getMinutes() / 60 * Math.PI * 2, 42, 4); hand(n.getSeconds() / 60 * Math.PI * 2, 46, 2, '#c0392b'); ctex.needsUpdate = true; }
 face(.38, .38, new T.MeshBasicMaterial({ map: ctex, transparent: true }), HW - .02, 2.75, Z0 - 1.5, -Math.PI / 2, classG);
 var tx = -1.55, tz = ZB + .72, white = mat(0xd9dadd, .6);
 box(1.25, .05, .6, white, tx, .82, tz, classG); box(1.2, .5, .03, white, tx, .55, tz + .26, classG); [-.6, .6].forEach(function (dx) { box(.04, .82, .55, white, tx + dx, .41, tz, classG); });
 box(.42, .02, .28, TEX.chrome, tx + .12, .856, tz, classG); var lid = box(.42, .28, .016, TEX.chrome, tx + .12, 1.0, tz - .14, classG); lid.rotation.x = -.16;
 var rx = 2.15, rz = ZB + .55;
 box(1.0, .05, .55, TEX.side, rx, .86, rz, classG); box(1.0, .84, .03, TEX.side, rx, .43, rz - .26, classG); [-.48, .48].forEach(function (dx) { box(.04, .86, .55, TEX.side, rx + dx, .43, rz, classG); });
 L.ball(.17, mat(0x1b1c20, .85), rx - .2, 1.02, rz, classG, 1.15, .9, .85);

 /* ───── 책상 24자리 ───── */
 var seats = [], seatM = new T.MeshBasicMaterial({ color: 0xffc93c, transparent: true, opacity: .8 }), ghost = new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
 for (var r = 0; r < ROWS; r++) [-1, 1].forEach(function (side) { L.deskPair(classG, side * PX, Z0 + r * DZ, 0); });
 for (var i = 0; i < NSEAT; i++) {
  var p = seatAt(i);
  var ch = L.chair(classG, p.x, p.z + .64, 0);
  var rg = new T.Mesh(new T.TorusGeometry(.3, .025, 8, 36), seatM); rg.rotation.x = Math.PI / 2; rg.position.set(p.x, .025, p.z + .68); rg.visible = false; classG.add(rg);
  var hit = new T.Mesh(new T.BoxGeometry(DW - .06, 1.0, 1.15), ghost); hit.position.set(p.x, .55, p.z + .35); hit.userData.seat = i; classG.add(hit);
  seats.push({ p: p, chair: ch, ring: rg, hit: hit });
 }

 bakeStatic(classG, []); bakeStatic(doorWallIn, []); bakeStatic(doorWallOut, []); bakeBody(frame);

 /* ───── 걸을 수 있는 곳 ───── */
 var rects = [];
 for (var rr0 = 0; rr0 < ROWS; rr0++) [-1, 1].forEach(function (side) { rects.push({ x0: side * PX - DW, x1: side * PX + DW, z0: Z0 + rr0 * DZ - .4, z1: Z0 + rr0 * DZ + .4, fixed: true }); });
 rects.push({ x0: -2.25, x1: -.9, z0: ZB, z1: ZB + 1.05, fixed: true }, { x0: 1.6, x1: 2.7, z0: ZB, z1: ZB + .85, fixed: true });
 function walkable(x, z) {
  var inA = Math.abs(x) <= HW - RAD && z >= ZB + RAD && z <= ZW - RAD - .05;
  var inC = Math.abs(x) <= DOORW / 2 - .16 && z > ZW - RAD - .12 && z < ZW + RAD + .12;
  var inB = Math.abs(x) <= CW - RAD && z >= ZW + RAD + .05 && z <= CZ - RAD;
  if (!inA && !inB && !inC) return false;
  for (var i = 0; i < rects.length; i++) { var q = rects[i]; if (x > q.x0 - RAD && x < q.x1 + RAD && z > q.z0 - RAD && z < q.z1 + RAD) return false; }
  return true;
 }
 /* 길 찾기(A*) */
 var CELL = .2, GX = Math.ceil(CW * 2 / CELL), GZ = Math.ceil((CZ - ZB) / CELL), free = null;
 function cellXZ(c) { return [-CW + (c % GX + .5) * CELL, ZB + (Math.floor(c / GX) + .5) * CELL]; }
 function cellOf(x, z) { return Math.max(0, Math.min(GZ - 1, Math.floor((z - ZB) / CELL))) * GX + Math.max(0, Math.min(GX - 1, Math.floor((x + CW) / CELL))); }
 function grid() { if (free) return free; free = new Uint8Array(GX * GZ); for (var c = 0; c < GX * GZ; c++) { var q = cellXZ(c); free[c] = walkable(q[0], q[1]) ? 1 : 0; } return free; }
 function nearestFree(c) {
  var f = grid(); if (f[c]) return c;
  var x = c % GX, z = Math.floor(c / GX);
  for (var d = 1; d < 14; d++) { var best = -1, bd = 1e9; for (var dz = -d; dz <= d; dz++) for (var dx = -d; dx <= d; dx++) { var nx = x + dx, nz = z + dz; if (nx < 0 || nz < 0 || nx >= GX || nz >= GZ) continue; var n = nz * GX + nx, dd = dx * dx + dz * dz; if (f[n] && dd < bd) { bd = dd; best = n; } } if (best >= 0) return best; }
  return -1;
 }
 function clearLine(ax, az, bx, bz) { var d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / .07); for (var i = 1; i <= n; i++) if (!walkable(ax + (bx - ax) * i / n, az + (bz - az) * i / n)) return false; return true; }
 function findPath(ax, az, bx, bz) {
  var f = grid(), s = nearestFree(cellOf(ax, az)), g = nearestFree(cellOf(bx, bz)); if (s < 0 || g < 0) return [];
  var gs = new Float32Array(GX * GZ), from = new Int32Array(GX * GZ), seen = new Uint8Array(GX * GZ), open = [s], score = {};
  gs.fill(1e9); gs[s] = 0; from[s] = -1; score[s] = 0;
  var goal = cellXZ(g);
  while (open.length) {
   var bi = 0; for (var i = 1; i < open.length; i++) if (score[open[i]] < score[open[bi]]) bi = i;
   var c = open[bi]; open[bi] = open[open.length - 1]; open.pop(); if (seen[c]) continue; seen[c] = 1; if (c === g) break;
   var cx = c % GX, cz = Math.floor(c / GX);
   for (var dz = -1; dz <= 1; dz++) for (var dx = -1; dx <= 1; dx++) {
    if (!dx && !dz) continue; var nx = cx + dx, nz = cz + dz; if (nx < 0 || nz < 0 || nx >= GX || nz >= GZ) continue;
    var n = nz * GX + nx; if (!f[n] || seen[n]) continue; if (dx && dz && (!f[cz * GX + nx] || !f[nz * GX + cx])) continue;
    var ng = gs[c] + (dx && dz ? 1.414 : 1); if (ng < gs[n]) { gs[n] = ng; from[n] = c; var q = cellXZ(n); score[n] = ng + Math.hypot(q[0] - goal[0], q[1] - goal[1]) / CELL; open.push(n); }
   }
  }
  if (!seen[g]) return [];
  var raw = []; for (var k = g; k !== -1; k = from[k]) raw.push(cellXZ(k)); raw.reverse();
  if (walkable(bx, bz)) raw.push([bx, bz]);
  var out = [], cur = [ax, az], j = 0;
  while (j < raw.length) { var far = j; for (var m = raw.length - 1; m > j; m--) if (clearLine(cur[0], cur[1], raw[m][0], raw[m][1])) { far = m; break; } out.push(raw[far]); cur = raw[far]; j = far + 1; }
  return out;
 }

 /* ───── 사람 ───── */
 function faceTag(text, sub) {   /* 선생님 이름표: 얼굴 사진이 들어가요 */
  var cvs = document.createElement('canvas'); cvs.width = 440; cvs.height = 120; var tex = new T.CanvasTexture(cvs); tex.encoding = T.sRGBEncoding;
  function draw(img) {
   var g = cvs.getContext('2d'); g.clearRect(0, 0, 440, 120); L.rr(g, 4, 4, 432, 112, 56); g.fillStyle = 'rgba(23,40,77,.96)'; g.fill(); g.lineWidth = 6; g.strokeStyle = '#e8cd9c'; g.stroke();
   g.save(); g.beginPath(); g.arc(62, 60, 47, 0, 7); g.clip(); g.fillStyle = '#fff'; g.fillRect(15, 13, 94, 94); if (img) { var s = img.width / 415; g.drawImage(img, 75 * s, 62 * s, 232 * s, 232 * s, 15, 13, 94, 94); } g.restore();
   g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.textAlign = 'center'; g.font = '900 40px ' + FONT; g.fillText(text, 270, sub ? 44 : 62, 300);
   if (sub) { g.fillStyle = '#ffe08a'; g.font = '700 28px ' + FONT; g.fillText(sub, 270, 87, 300); }
   tex.needsUpdate = true;
  }
  draw(null); var im = new Image(); im.onload = function () { if (!dead) draw(im); }; im.src = 'profile.png';
  var s = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true })); s.scale.set(1.25, 1.25 * 120 / 440, 1); return s;
 }
 function bin(obj) { obj.traverse(function (x) { if (x.geometry) x.geometry.dispose(); var m = x.material; if (m && x.isSprite) { if (m.map) m.map.dispose(); m.dispose(); } }); if (obj.parent) obj.parent.remove(obj); }
 function makeBody(d, sit, extra) {
  var g = d.staff ? (d.admin ? L.grown(true) : L.grown(false)) : L.kid(d.av, d.name, sit, d.stamps);
  bakeBody(g);
  var tg;
  if (d.staff && d.admin) { tg = faceTag('MATHY YURI', extra); tg.position.set(0, 2.24, 0); }
  else {
   var lv = window.RoomKit && d.stamps != null ? ' Lv.' + window.RoomKit.level(d.stamps).lv : '';
   var lines = [{ t: d.name + (d.staff ? '' : lv) }]; if (extra) lines.push({ t: extra.t || extra, c: extra.c || '#1d6a47' });
   tg = L.tag(lines, { w: .95, cw: 340, me: d.me }); tg.position.set(0, (d.staff ? 2.15 : sit ? 1.97 : 1.99) + (g.userData.crown || 0), 0);
  }
  g.add(tg); g.userData.tag = tg; return g;
 }
 function bubble(ent, text) {
  var lines = [], s = String(text); while (s && lines.length < 4) { lines.push(s.slice(0, 16)); s = s.slice(16); }
  var H = 40 + lines.length * 48, tex = L.canvasTex(520, H, function (g) { L.rr(g, 4, 4, 512, H - 8, 30); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 6; g.strokeStyle = '#1f3a6e'; g.stroke(); g.fillStyle = '#17202e'; g.font = '700 34px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle'; lines.forEach(function (l, i) { g.fillText(l, 260, 44 + i * 48, 480); }); });
  var sp = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, depthTest: false })); sp.renderOrder = 9; sp.scale.set(1.5, 1.5 * H / 520, 1);
  if (ent.bub) bin(ent.bub);
  sp.position.set(0, (ent.g.userData.tag ? ent.g.userData.tag.position.y : 2) + .28 + sp.scale.y / 2, 0); ent.g.add(sp); ent.bub = sp; ent.bubEnd = performance.now() + 7000;
 }

 var mine = { d: { name: me.name, av: me.av, stamps: me.stamps, staff: staff, admin: me.admin, me: true }, x: 0, z: CZ - 1.6, ry: Math.PI, seat: null, g: null, walk: 0 };
 function rebuildMine() {
  var old = mine.g, sit = mine.seat != null;
  mine.g = makeBody(mine.d, sit); scene.add(mine.g);
  if (!sit) { var ring = new T.Mesh(new T.TorusGeometry(.36, .03, 8, 36), new T.MeshBasicMaterial({ color: 0xffc93c })); ring.rotation.x = Math.PI / 2; ring.position.y = .03; mine.g.add(ring); }
  if (sit && mine.g.userData.tag) mine.g.userData.tag.visible = false;
  if (old) { if (mine.bub) mine.bub = null; bin(old); }
  mine.g.position.set(mine.x, 0, mine.z); mine.g.rotation.y = mine.ry;
 }

 /* 지금 접속한 사람들 */
 var peers = {};
 function setPeers(list) {
  var seen = {};
  (list || []).forEach(function (d) {
   seen[d.id] = 1;
   var p = peers[d.id], sit = d.seat != null && d.seat >= 0 && d.seat < NSEAT && !d.staff;
   var tx0 = sit ? seats[d.seat].p.sx : +d.x || 0, tz0 = sit ? seats[d.seat].p.sz : +d.z || 0, try0 = sit ? Math.PI : +d.ry || 0;
   var key = [sit ? 1 : 0, d.name, d.stamps, JSON.stringify(d.av || null)].join('|');
   if (!p) { p = peers[d.id] = { key: '', x: tx0, z: tz0, ry: try0, walk: 0 }; }
   p.d = d; p.seat = sit ? d.seat : null; p.tx = tx0; p.tz = tz0; p.try = try0;
   if (sit || Math.hypot(p.tx - p.x, p.tz - p.z) > 4) { p.x = p.tx; p.z = p.tz; p.ry = p.try; }
   if (p.key !== key) { if (p.g) bin(p.g); p.bub = null; p.key = key; p.g = makeBody(d, sit, '● 접속 중'); scene.add(p.g); p.g.position.set(p.x, 0, p.z); p.g.rotation.y = p.ry; }
  });
  Object.keys(peers).forEach(function (id) { if (!seen[id]) { bin(peers[id].g); delete peers[id]; } });
  showDisplays();
 }

 /* 복도에 서 있는 반 친구들(지금 접속하지 않은 아이): 클리어가 많은 아이가 문 가까이 */
 var displays = [], classmates = [];
 function spot(i) {
  if (i < 8) return { x: (i % 2 ? 1 : -1) * (1.35 + Math.floor(i / 2) * .82), z: ZW + .5, ry: 0 };
  if (i < 18) { var k = i - 8; return { x: (k % 2 ? 1 : -1) * (CW - .45), z: ZW + 1.35 + Math.floor(k / 2) * .86, ry: (k % 2 ? -1 : 1) * Math.PI / 2 }; }
  var m = i - 18; return { x: (m % 2 ? 1 : -1) * (1.75 + Math.floor(m / 2) % 4 * .82), z: ZW + 1.35 + Math.floor(m / 8) * .9, ry: 0 };
 }
 function setClassmates(list) {
  classmates = (list || []).filter(function (s) { return !s.me; }).sort(function (a, b) { return (b.clear - a.clear) || (a.left - b.left) || String(a.name).localeCompare(String(b.name)); }).slice(0, 34);
  displays.forEach(function (d) { bin(d.g); }); displays = [];
  classmates.forEach(function (s, i) {
   var q = spot(i), ex = s.left != null ? { t: '남은 ' + s.left + ' · 클리어 ' + (s.clear || 0), c: s.left ? '#9a2f2f' : '#1d6a47' } : null;
   var g = makeBody({ name: s.name, av: s.av, stamps: s.stamps }, false, ex); g.position.set(q.x, 0, q.z); g.rotation.y = q.ry; hallG.add(g);
   displays.push({ d: s, g: g, q: q });
  });
  showDisplays();
 }
 function showDisplays() {
  var on = {}; Object.keys(peers).forEach(function (id) { on[peers[id].d.name] = 1; });
  rects = rects.filter(function (r) { return r.fixed; }); free = null;
  displays.forEach(function (d) { d.g.visible = !on[d.d.name]; if (d.g.visible) rects.push({ x0: d.q.x - .18, x1: d.q.x + .18, z0: d.q.z - .18, z1: d.q.z + .18 }); });
 }

 /* ───── 내 책상의 MEN BOOK ───── */
 var bookG = new T.Group(); bookG.visible = false; scene.add(bookG);
 var cover = L.canvasTex(340, 260, function (g, w, h) { g.fillStyle = '#17284d'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e8cd9c'; g.lineWidth = 8; g.strokeRect(16, 16, w - 32, h - 32); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 56px ' + FONT; g.fillText('MEN BOOK', w / 2, 100); g.fillStyle = '#ffe08a'; g.font = '700 38px ' + FONT; g.fillText(me.name || '', w / 2, 180, w - 60); });
 box(.42, .055, .32, 0x17284d, 0, .813, 0, bookG); var cv2 = L.plane(.42, .32, cover, 0, .843, 0, bookG, true); cv2.rotation.x = -Math.PI / 2;
 var bglow = new T.Mesh(new T.PlaneGeometry(.56, .46), new T.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: .7, depthWrite: false })); bglow.rotation.x = -Math.PI / 2; bglow.position.y = .788; bookG.add(bglow);
 var bookTag = L.tag([{ t: '📕 MEN BOOK 눌러요', c: '#9a2f2f' }], { w: 1.0, top: true }); bookTag.position.set(0, 1.2, 0); bookG.add(bookTag);
 var bookHit = new T.Mesh(new T.BoxGeometry(.65, .55, .5), ghost); bookHit.position.set(0, .98, 0); bookG.add(bookHit);

 /* ───── 카메라 ───── */
 var cam = { yaw: 0, pitch: .42, dist: 4.6 }, goal = { yaw: 0, pitch: .42, dist: 4.6 }, look = new T.Vector3(0, 1.1, CZ - 1.6), lookGoal = new T.Vector3(), narrow = false;
 function preset(kind) {
  if (kind === 'seat') { goal.yaw = .62; goal.pitch = .88; goal.dist = narrow ? 2.7 : 2.4; }
  else if (kind === 'hall') { goal.yaw = 0; goal.pitch = .36; goal.dist = narrow ? 5.4 : 4.6; }
  else { goal.yaw = 0; goal.pitch = .6; goal.dist = narrow ? 5.6 : 4.8; }
 }
 function size() { var w = el.clientWidth || 360, h = el.clientHeight || 520; renderer.setSize(w, h, false); camera.aspect = w / h; narrow = w / h < .9; camera.fov = narrow ? 64 : 52; camera.updateProjectionMatrix(); }
 var ro = window.ResizeObserver ? new ResizeObserver(size) : null; if (ro) ro.observe(el);

 /* ───── 앉기 · 일어서기 ───── */
 var path = [], onArrive = null, asking = false;
 function go(x, z, then) { if (mine.seat != null) return; path = findPath(mine.x, mine.z, x, z); onArrive = then || null; if (!path.length && then && Math.hypot(x - mine.x, z - mine.z) < .4) { onArrive = null; then(); } }
 function sit(i, instant) {
  var s = seats[i]; if (!s || staff) return false;
  path = []; onArrive = null; mine.seat = i; mine.x = s.p.sx; mine.z = s.p.sz; mine.ry = Math.PI; rebuildMine();
  bookG.position.set(s.p.x, 0, s.p.z + .04); bookG.visible = true; preset('seat');
  if (instant) { cam.yaw = goal.yaw; cam.pitch = goal.pitch; cam.dist = goal.dist; look.set(s.p.x, .9, s.p.z + .12); }
  joy.style.display = 'none'; report(true); return true;
 }
 function stand() {
  if (mine.seat == null) return;
  var s = seats[mine.seat]; mine.seat = null; mine.x = s.p.ax; mine.z = s.p.az; rebuildMine(); bookG.visible = false; preset('inside'); joy.style.display = ''; report(true);
 }
 function occupant(i) { var id = Object.keys(peers).filter(function (k) { return peers[k].seat === i; })[0]; return id ? peers[id] : null; }
 function askSeat(i) {
  if (asking || mine.seat != null) return;
  var occ = occupant(i); if (occ) { if (o.onPeer) o.onPeer(occ.d); return; }
  var p = seats[i].p;
  go(p.ax, p.az, function () {
   if (staff || occupant(i)) return;
   asking = true; Promise.resolve(o.onSeat ? o.onSeat(i) : true).then(function (ok) { asking = false; if (ok && !dead) sit(i); }, function () { asking = false; });
  });
 }
 function sitNearest() {
  var best = -1, bd = 1e9; seats.forEach(function (s, i) { if (occupant(i)) return; var d = Math.hypot(s.p.ax - mine.x, s.p.az - mine.z); if (d < bd) { bd = d; best = i; } });
  if (best >= 0) askSeat(best);
 }

 /* ───── 누르기 · 돌리기 · 확대 ───── */
 var pts = {}, moved = false, startX = 0, startY = 0, pinch = 0, dom = renderer.domElement;
 function ptList() { return Object.keys(pts).map(function (k) { return pts[k]; }); }
 dom.addEventListener('pointerdown', function (e) { pts[e.pointerId] = { x: e.clientX, y: e.clientY }; try { dom.setPointerCapture(e.pointerId); } catch (er) {} var a = ptList(); if (a.length === 1) { moved = false; startX = e.clientX; startY = e.clientY; } else { moved = true; pinch = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); } });
 dom.addEventListener('pointermove', function (e) {
  var q = pts[e.pointerId]; if (!q) return; var dx = e.clientX - q.x, dy = e.clientY - q.y; q.x = e.clientX; q.y = e.clientY;
  var a = ptList();
  if (a.length >= 2) { var d = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); if (pinch && d) zoom(pinch / d); pinch = d; return; }
  if (Math.hypot(e.clientX - startX, e.clientY - startY) > 9) moved = true;
  if (moved) { goal.yaw -= dx / 170; goal.pitch = Math.max(.16, Math.min(1.35, goal.pitch + dy / 260)); }
 });
 dom.addEventListener('pointercancel', function (e) { delete pts[e.pointerId]; });
 dom.addEventListener('pointerup', function (e) { var had = !!pts[e.pointerId]; delete pts[e.pointerId]; if (had && !moved && !ptList().length) tap(e.clientX, e.clientY); });
 dom.addEventListener('wheel', function (e) { e.preventDefault(); zoom(e.deltaY > 0 ? 1.1 : 1 / 1.1); }, { passive: false });
 function zoom(k) { goal.dist = Math.max(1.8, Math.min(9, goal.dist * k)); }
 function shown(obj) { for (var x = obj; x; x = x.parent) if (!x.visible) return false; return true; }
 var rc = new T.Raycaster();
 function tap(cx, cy) {
  var r = dom.getBoundingClientRect(); rc.setFromCamera(new T.Vector2((cx - r.left) / r.width * 2 - 1, -(cy - r.top) / r.height * 2 + 1), camera);
  var one = function (obj) { return shown(obj) && rc.intersectObject(obj, true).filter(function (h) { return shown(h.object); })[0]; };
  if (bookG.visible && (one(bookHit) || one(bookTag))) { if (o.onBook) o.onBook(); return; }
  var best = null, bd = 1e9;
  Object.keys(peers).forEach(function (id) { var h = one(peers[id].g); if (h && h.distance < bd) { bd = h.distance; best = { peer: peers[id].d }; } });
  displays.forEach(function (d) { var h = one(d.g); if (h && h.distance < bd) { bd = h.distance; best = { display: d.d }; } });
  if (best) { if (best.peer) { if (o.onPeer) o.onPeer(best.peer); } else if (o.onDisplay) o.onDisplay(best.display); return; }
  if (mine.seat != null) return;
  var inside = mine.z < ZW;
  if (!inside && (one(doorHit) || one(enterTag))) { goInside(); return; }
  if (inside) { var hs = rc.intersectObjects(seats.map(function (s) { return s.hit; }), false)[0]; if (hs) { askSeat(hs.object.userData.seat); return; } }
  var o0 = rc.ray.origin, dir = rc.ray.direction; if (dir.y >= -.02) return;
  var t = -o0.y / dir.y, x = o0.x + dir.x * t, z = o0.z + dir.z * t;
  go(x, z); if (path.length) { mark.position.set(path[path.length - 1][0], .02, path[path.length - 1][1]); mark.visible = true; }
 }
 var mark = new T.Mesh(new T.TorusGeometry(.2, .03, 8, 30), new T.MeshBasicMaterial({ color: 0x2f7d5b })); mark.rotation.x = Math.PI / 2; mark.visible = false; scene.add(mark);
 function goInside() { if (mine.seat != null) return; go(0, ZW - 1.3); if (goal.pitch < .5) { goal.pitch = .58; } goal.yaw = 0; }
 function goHall() { if (mine.seat != null) stand(); go(0, ZW + 3.4); preset('hall'); }

 /* ───── 조이스틱 · 키보드 ───── */
 var stick = { x: 0, y: 0 }, keys = {};
 var joy = document.createElement('div'); joy.className = 'joy'; joy.innerHTML = '<i></i>'; el.appendChild(joy);
 var knob = joy.firstChild, jid = null;
 function jmove(e) { var r = joy.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2), m = Math.hypot(dx, dy), max = r.width / 2 - 14; if (m > max) { dx *= max / m; dy *= max / m; } knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)'; stick.x = dx / max; stick.y = dy / max; }
 joy.addEventListener('pointerdown', function (e) { e.preventDefault(); jid = e.pointerId; try { joy.setPointerCapture(jid); } catch (er) {} jmove(e); });
 joy.addEventListener('pointermove', function (e) { if (e.pointerId === jid) jmove(e); });
 function jend(e) { if (e.pointerId !== jid) return; jid = null; stick.x = stick.y = 0; knob.style.transform = ''; }
 joy.addEventListener('pointerup', jend); joy.addEventListener('pointercancel', jend);
 var KEYMAP = { KeyW: 'u', ArrowUp: 'u', KeyS: 'd', ArrowDown: 'd', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r' };
 function typing(e) { var t = e.target; return t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)); }
 function kd(e) { var k = KEYMAP[e.code]; if (!k || typing(e) || e.ctrlKey || e.metaKey || e.altKey) return; e.preventDefault(); keys[k] = 1; }
 function ku(e) { var k = KEYMAP[e.code]; if (k) delete keys[k]; }
 function blur() { keys = {}; stick.x = stick.y = 0; }
 window.addEventListener('keydown', kd); window.addEventListener('keyup', ku); window.addEventListener('blur', blur);

 /* ───── 매 순간 ───── */
 var lastState = '', lastT = performance.now(), t0 = lastT, openA = 0, frames = 0, eco = false;
 function state() { return { x: Math.round(mine.x * 100) / 100, z: Math.round(mine.z * 100) / 100, ry: Math.round(mine.ry * 100) / 100, seat: mine.seat, inside: mine.z < ZW }; }
 function report(force) { var s = (mine.z < ZW ? 1 : 0) + ':' + mine.seat; if (force || s !== lastState) { lastState = s; if (o.onState) o.onState(state()); } }
 function turn(a, b, k) { var d = Math.atan2(Math.sin(b - a), Math.cos(b - a)); return a + d * Math.min(1, k); }
 function swing(g, walk, t) {
  var lb = g.userData.limbs, s = walk > 0 ? Math.sin(t * 11) * .6 * walk : 0;
  if (lb && lb.legs.length) { lb.legs[0].rotation.x = s; lb.legs[1].rotation.x = -s; lb.arms[0].rotation.x = -s * .8; lb.arms[1].rotation.x = s * .8; }
  g.position.y = walk > 0 ? Math.abs(Math.sin(t * 11)) * .035 * walk : 0;
 }
 function step() {
  if (dead) return; raf = requestAnimationFrame(step);
  var now = performance.now(), dt = Math.min(.25, (now - lastT) / 1000), t = (now - t0) / 1000; lastT = now;
  if (!el.isConnected) return;
  /* 내 이동 */
  var ix = (keys.r ? 1 : 0) - (keys.l ? 1 : 0) + stick.x, iy = (keys.d ? 1 : 0) - (keys.u ? 1 : 0) + stick.y, vx = 0, vz = 0, want = 0;
  if (mine.seat == null) {
   var m = Math.hypot(ix, iy);
   if (m > .15) {
    path = []; onArrive = null; mark.visible = false; want = Math.min(1, m);
    var sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw); vx = (ix * cy + iy * sy) / m; vz = (-ix * sy + iy * cy) / m;
    var dist = SPEED * want * dt, n = Math.ceil(dist / .08) || 1;
    for (var k = 0; k < n; k++) { var nx = mine.x + vx * dist / n, nz = mine.z + vz * dist / n; if (walkable(nx, nz)) { mine.x = nx; mine.z = nz; } else if (walkable(nx, mine.z)) mine.x = nx; else if (walkable(mine.x, nz)) mine.z = nz; else break; }
   } else if (path.length) {
    var left = SPEED * dt; want = 1;
    while (left > 0 && path.length) { var dx = path[0][0] - mine.x, dz = path[0][1] - mine.z, d = Math.hypot(dx, dz); if (d <= left) { mine.x = path[0][0]; mine.z = path[0][1]; path.shift(); left -= d; } else { mine.x += dx / d * left; mine.z += dz / d * left; left = 0; } if (d > .001) { vx = dx / d; vz = dz / d; } }
    if (!path.length) { mark.visible = false; if (onArrive) { var f = onArrive; onArrive = null; f(); } }
   }
   if (vx || vz) mine.ry = turn(mine.ry, Math.atan2(vx, vz), dt * 14);
  }
  mine.walk += (want - mine.walk) * Math.min(1, dt * 12); if (mine.walk < .03) mine.walk = 0;
  mine.g.position.x = mine.x; mine.g.position.z = mine.z; mine.g.rotation.y = mine.ry;
  if (mine.seat == null) swing(mine.g, mine.walk, t);
  /* 다른 사람 */
  Object.keys(peers).forEach(function (id) {
   var p = peers[id], dx = p.tx - p.x, dz = p.tz - p.z, d = Math.hypot(dx, dz), walking = p.seat == null && d > .04;
   if (walking) { var s = Math.min(d, SPEED * 1.1 * dt); p.x += dx / d * s; p.z += dz / d * s; p.ry = turn(p.ry, Math.atan2(dx, dz), dt * 12); } else p.ry = turn(p.ry, p.try, dt * 6);
   p.walk += ((walking ? 1 : 0) - p.walk) * Math.min(1, dt * 10); if (p.walk < .03) p.walk = 0;
   p.g.position.x = p.x; p.g.position.z = p.z; p.g.rotation.y = p.ry; if (p.seat == null) swing(p.g, p.walk, t);
   var h = p.g.userData.head; if (h) { h.position.y = (p.g.userData.headY || 1.44) + Math.sin(t * 1.8 + (p.g.userData.phase || 0)) * .01; }
   if (p.bub && now > p.bubEnd) { bin(p.bub); p.bub = null; }
  });
  if (mine.bub && now > mine.bubEnd) { bin(mine.bub); mine.bub = null; }
  displays.forEach(function (d) { var h = d.g.userData.head; if (h) h.rotation.y = Math.sin(t * .7 + d.g.userData.phase) * .18; });
  /* 문 · 반짝임 */
  var inside = mine.z < ZW, near = Math.hypot(mine.x, mine.z - ZW) < 1.6;
  Object.keys(peers).forEach(function (id) { var p = peers[id]; if (Math.hypot(p.x, p.z - ZW) < 1.0) near = true; });
  openA += ((near ? 1.75 : 0) - openA) * Math.min(1, dt * 6); pivot.rotation.y = openA;
  var blink = .5 + .5 * Math.sin(t * 5);
  glow.visible = halo.visible = enterTag.visible = !inside; sign.visible = !inside;
  glowM.opacity = .15 + .85 * blink; haloM.opacity = .1 + .4 * blink; enterTag.position.y = 2.08 + Math.sin(t * 3) * .06; var hs = 1 + blink * .12; halo.scale.set(hs, hs, 1);
  seatM.opacity = .25 + .65 * blink;
  seats.forEach(function (s, i) { s.ring.visible = !staff && inside && mine.seat == null && !occupant(i); });
  if (bookG.visible) { bglow.material.opacity = .2 + .6 * blink; bookTag.position.y = 1.2 + Math.sin(t * 3) * .04; }
  if (mark.visible) { var ms = 1 + Math.sin(t * 8) * .1; mark.scale.set(ms, ms, 1); }
  clock();
  /* 카메라 */
  cam.yaw = turn(cam.yaw, goal.yaw, dt * 10); cam.pitch += (goal.pitch - cam.pitch) * Math.min(1, dt * 8); cam.dist += (goal.dist - cam.dist) * Math.min(1, dt * 8);
  if (mine.seat != null) lookGoal.set(seats[mine.seat].p.x, .9, seats[mine.seat].p.z + .12); else lookGoal.set(mine.x, 1.15, mine.z - (inside ? .3 : .7));
  look.lerp(lookGoal, Math.min(1, dt * 7));
  var hz = Math.cos(cam.pitch) * cam.dist;
  camera.position.set(look.x + Math.sin(cam.yaw) * hz, look.y + Math.sin(cam.pitch) * cam.dist, look.z + Math.cos(cam.yaw) * hz); camera.lookAt(look);
  /* 카메라를 가리는 문 벽과 복도는 잠깐 감춰요 */
  doorWallOut.visible = !(inside && camera.position.z > ZW - .1);
  doorWallIn.visible = !(!inside && camera.position.z < ZW + .1);
  hallG.visible = !(inside && mine.z < ZW - .5);
  frame.visible = !(inside && mine.z < ZW - .3 && camera.position.z > ZW - .3);
  sun.position.set(look.x + 2, 7, look.z + 2.5); sun.target.position.set(look.x, 0, look.z);
  report(false);
  renderer.render(scene, camera);
  frames++; if (!eco && now - t0 > 6000) { if (frames / ((now - t0) / 1000) < 22) { eco = true; sun.castShadow = false; renderer.setPixelRatio(1); size(); } else eco = null; }
 }

 /* ───── 시작 ───── */
 size();
 setClassmates(o.classmates);
 if (o.spawn === 'seat' && o.seat != null && !staff) { rebuildMine(); sit(o.seat, true); }
 else {
  if (o.pos) { mine.x = o.pos.x; mine.z = o.pos.z; mine.ry = o.pos.ry; }
  else if (o.spawn === 'inside') { mine.x = 0; mine.z = ZW - 1.3; }
  if (!walkable(mine.x, mine.z)) { var c0 = nearestFree(cellOf(mine.x, mine.z)); if (c0 >= 0) { var q0 = cellXZ(c0); mine.x = q0[0]; mine.z = q0[1]; } }
  rebuildMine(); preset(mine.z < ZW ? 'inside' : 'hall'); cam.yaw = goal.yaw; cam.pitch = goal.pitch; cam.dist = goal.dist;
  look.set(mine.x, 1.15, mine.z - (mine.z < ZW ? .3 : .7));
 }
 report(true); step();

 return {
  state: state, setPeers: setPeers, setClassmates: setClassmates, sit: sit, stand: stand, sitNearest: sitNearest, askSeat: askSeat, goInside: goInside, goHall: goHall, zoom: zoom,
  recenter: function () { preset(mine.seat != null ? 'seat' : mine.z < ZW ? 'inside' : 'hall'); },
  bubble: function (id, text) { if (id === 'me') bubble(mine, text); else if (peers[id]) bubble(peers[id], text); },
  info: function () { return { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, frames: frames }; },
  taken: function () { return Object.keys(peers).map(function (k) { return peers[k].seat; }).filter(function (x) { return x != null; }); },
  dispose: function () {
   if (dead) return; dead = true; cancelAnimationFrame(raf); if (ro) ro.disconnect();
   window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); window.removeEventListener('blur', blur);
   scene.traverse(function (x) { if (x.geometry) x.geometry.dispose(); var m = x.material; if (m) { if (m.map) m.map.dispose(); m.dispose(); } });
   renderer.dispose(); if (renderer.forceContextLoss) renderer.forceContextLoss(); if (dom.parentNode) dom.remove(); if (joy.parentNode) joy.remove();
  }
 };
}
window.Room3D.world = world;
window.Room3D.NSEAT = NSEAT;
})();
