'use strict';
/* =========================================================
 *  図形問題の図をかく道具
 *  点は数学の座標（上が正）で置き、最後に 幅160 × 高さ120（4 が 1mm）に収まる倍率を決める。
 *  平面図形は、角度も長さの比も実際の数どおりにかく（tests と確認用に me.chk へ記録する）。立体は見やすい形にかく
 * ========================================================= */
const MFS = 11.5;
const rad = (d) => d * Math.PI / 180;
/** 点 o から角度 d の向きに r 進んだ点 */
const pol = (o, r, d) => [o[0] + r * Math.cos(rad(d)), o[1] + r * Math.sin(rad(d))];
const midP = (a, b, t = 0.5) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const dirOf = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI;
const meanP = (l) => [l.reduce((s, p) => s + p[0], 0) / l.length, l.reduce((s, p) => s + p[1], 0) / l.length];
const mWid = (s, fs = MFS) => [...String(s)].reduce((n, c) => n + (c === ' ' ? 0.3 : c === 'm' ? 0.94 : /[A-Z]/.test(c) ? 0.76 : /[\x21-\x7e°²³√]/.test(c) ? 0.62 : 1), 0) * fs;
const f1 = (v) => +v.toFixed(1);

/** 線分 p→q が長方形 b の中を通る長さ */
function hitLen(b, p, q) {
  if ((p[0] < b[0] && q[0] < b[0]) || (p[0] > b[2] && q[0] > b[2]) || (p[1] < b[1] && q[1] < b[1]) || (p[1] > b[3] && q[1] > b[3])) return 0;
  let a0 = 0, a1 = 1; const d = [q[0] - p[0], q[1] - p[1]];
  for (const i of [0, 1]) { if (Math.abs(d[i]) < 1e-9) { if (p[i] < b[i] || p[i] > b[i + 2]) return 0; continue; } const u = (b[i] - p[i]) / d[i], v = (b[i + 2] - p[i]) / d[i]; a0 = Math.max(a0, Math.min(u, v)); a1 = Math.min(a1, Math.max(u, v)); }
  return a1 > a0 ? (a1 - a0) * Math.hypot(d[0], d[1]) : 0;
}
/** 線分 p-q と r-s が交わるか */
const crossSeg = (p, q, r, s) => { const c = (a, b, o) => (b[0] - a[0]) * (o[1] - a[1]) - (b[1] - a[1]) * (o[0] - a[0]); return c(p, q, r) * c(p, q, s) < -1e-9 && c(r, s, p) * c(r, s, q) < -1e-9; };
const txBox = (o, x = o.x, y = o.y) => [x - o.w / 2 - 1, y - 6, x + o.w / 2 + 1, y + 5.6];
const lapA = (b, e) => { const ox = Math.min(b[2], e[2]) - Math.max(b[0], e[0]) - 0.6, oy = Math.min(b[3], e[3]) - Math.max(b[1], e[1]) - 1.6; return ox > 0 && oy > 0 ? ox * oy : 0; };
/** 文字を、線やほかの文字と重ならない所に置く（候補の少ない文字から順に）。
 *  どこに置いても線にかかるときは、少し離れた所に書いて引き出し線でつなぐ */
function place(out, lines) {
  const HIT = 40, tx = out.filter(o => o.t && o.s !== ''), mv = [...tx.filter(o => o.cd && o.c === 'mn'), ...tx.filter(o => o.cd && o.c !== 'mn')];
  tx.forEach(o => { o.b = o.cd ? null : txBox(o); o.ld = null; });
  for (let n = 0, go = true; n < 4 && go; n++) { go = false; for (const o of mv) { // 1回目は順に置き、2回目からは全部を見て直す（動かなくなったら終わり）
    let best = null; const x0 = o.x, y0 = o.y;
    const test = (x, y, w, far, own) => {
      const b = txBox(o, x, y); let c = w || 0;
      for (const e of tx) { if (e === o || !e.b) continue; const a = lapA(b, e.b); if (a) c += HIT + a; if (e.ld && hitLen(b, ...e.ld)) c += HIT; }
      if (best && c >= best[0]) return;
      const ld = far ? [[x, y], o.an] : null, wd = own && [b[0] - 3, b[1] - 3, b[2] + 3, b[3] + 3], to = own ? midP(own, [x, y], 0.1) : o.reach && o.an;
      if (ld) for (const e of tx) if (e !== o && e.b && hitLen(e.b, ...ld)) c += HIT;
      for (const [l, z] of lines) for (let i = 1; i < l.length; i++) {
        const h = hitLen(b, l[i - 1], l[i]); if (h > 0) c += HIT + z * h / 9;
        if (ld && crossSeg(ld[0], ld[1], l[i - 1], l[i])) c += 5; // 引き出し線は、なるべく線をまたがない
        if (!far && to && crossSeg([x, y], to, l[i - 1], l[i])) c += HIT; // 角の大きさはその角の中に、長さはその辺のすぐそばに書く
        if (!far && own && z > 2 && hitLen(wd, l[i - 1], l[i]) && !hitLen([own[0] - 1, own[1] - 1, own[0] + 1, own[1] + 1], l[i - 1], l[i])) c += 7; // ほかの辺の長さに見えないように
      }
      if (!best || c < best[0]) best = [c, x, y, ld];
    };
    for (const [x, y, w, m] of o.cd) test(x, y, w, 0, m);
    if (best[0] >= HIT && o.an) for (let r = 12; r <= 48; r += 4) for (let a = 0; a < 360; a += 15) test(o.an[0] + r * Math.cos(rad(a)) + Math.cos(rad(a)) * o.w / 2, o.an[1] + r * Math.sin(rad(a)), 12 + r * 0.5, 1);
    o.x = best[1]; o.y = best[2]; o.b = txBox(o); o.ld = null;
    if (best[3]) { // 引き出し線は、文字のふちから
      const [c, q] = best[3], d = [q[0] - c[0], q[1] - c[1]], L = Math.hypot(...d), t = hitLen(o.b, c, q) / L + 0.6 / L;
      if (t < 0.95) o.ld = [[c[0] + d[0] * t, c[1] + d[1] * t], q];
    }
    if (!n || o.x !== x0 || o.y !== y0) go = true;
  }  }
}

/** 図は、使うときに1回だけかく（作り直しや採点だけのときは、かかないので速い）。p.wf として読む */
function lazyFig(p, fig) {
  if (TXT || !fig) return { ...p, wf: '' };
  let s = null;
  Object.defineProperty(p, 'wf', { get: () => (s === null ? (s = fig() || '') : s), enumerable: true });
  return p;
}
/** o.W・o.H：図のわくの大きさ（小さくすると、文字が大きく見える） */
function geo(o_ = {}) {
  const MW = o_.W || 160, MH = o_.H || 120;
  const pts = [], ops = [], chk = [], lns = []; // lns：文字をよける線 [点の列, 重さ]
  const T = (p, dx, dy, s, c = '') => ({ x: p[0] + dx, y: p[1] + dy, s: String(s), c, w: mWid(s), t: 1 });
  /** 置ける場所の候補 [dx, dy, 減点] から、すいている所を選ぶ文字 */
  const C = (p, l, s, c = '') => ({ ...T(p, l[0][0], l[0][1], s, c), cd: l.map(([dx, dy, w, m]) => [p[0] + dx, p[1] + dy, w, m]) });
  const wt = (c) => (/m[ht]/.test(c) ? 2 : 5), arcP = (o, rx, ry, a0, a1) => Array.from({ length: 25 }, (_, i) => { const a = rad(a0 + (a1 - a0) * i / 24); return [o[0] + rx * Math.cos(a), o[1] + ry * Math.sin(a)]; });
  /** 印の線（画面の座標で決まるもの）をかき、文字がよける線にも入れる */
  const mark = (f) => { lns.push([f, 2]); ops.push(t => P('M' + at(f(t)), 'mt')); };
  const P = (d, c) => `<path class="ml ${c}" d="${d}"/>`;
  const at = (l) => l.map(p => `${f1(p[0])} ${f1(p[1])}`).join('L');
  /** a→b の線分に対して、ref の反対がわ（in なら同じがわ）の向き（画面の座標） */
  const nor = (a, b, ref, inn) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; let n = [-(b[1] - a[1]) / L, (b[0] - a[0]) / L]; const m = midP(a, b), s = n[0] * (ref[0] - m[0]) + n[1] * (ref[1] - m[1]); if ((s > 0) !== !!inn) n = [-n[0], -n[1]]; return n; };
  const me = {
    chk,
    seg(a, b, c = '') { pts.push(a, b); lns.push([[a, b], wt(c)]); ops.push(t => P('M' + at([t(a), t(b)]), c)); return me; },
    poly(l, c = '') { pts.push(...l); lns.push([[...l, l[0]], wt(c)]); ops.push(t => P('M' + at(l.map(t)) + 'Z', c)); return me; },
    ell(o, rx, ry, c = '') { lns.push([Array.from({ length: 33 }, (_, i) => [o[0] + rx * Math.cos(rad(i * 11.25)), o[1] + ry * Math.sin(rad(i * 11.25))]), wt(c)]); pts.push([o[0] - rx, o[1] - ry], [o[0] + rx, o[1] + ry]); ops.push((t, k) => { const [x, y] = t(o); return `<ellipse class="ml ${c}" cx="${f1(x)}" cy="${f1(y)}" rx="${f1(rx * k)}" ry="${f1(ry * k)}"/>`; }); return me; },
    circ(o, r, c = '') { return me.ell(o, r, r, c); },
    /** だ円の弧（a0→a1 度、反時計回り） */
    earc(o, rx, ry, a0, a1, c = '') { const q = (a) => [o[0] + rx * Math.cos(rad(a)), o[1] + ry * Math.sin(rad(a))]; for (let i = 0; i <= 12; i++) pts.push(q(a0 + (a1 - a0) * i / 12)); lns.push([arcP(o, rx, ry, a0, a1), wt(c)]); ops.push((t, k) => P(`M${at([t(q(a0))])}A${f1(rx * k)} ${f1(ry * k)} 0 ${a1 - a0 > 180 ? 1 : 0} 0 ${at([t(q(a1))])}`, c)); return me; },
    /** おうぎ形 */
    sect(o, r, a0, a1, c = '') { pts.push(o); for (let i = 0; i <= 24; i++) pts.push(pol(o, r, a0 + (a1 - a0) * i / 24)); lns.push([[o, ...arcP(o, r, r, a0, a1), o], wt(c)]); ops.push((t, k) => P(`M${at([t(o), t(pol(o, r, a0))])}A${f1(r * k)} ${f1(r * k)} 0 ${a1 - a0 > 180 ? 1 : 0} 0 ${at([t(pol(o, r, a1))])}Z`, c)); return me; },
    dot(p) { pts.push(p); lns.push([(t) => { const [x, y] = t(p); return [[x - 1.6, y], [x + 1.6, y]]; }, 5]); ops.push(t => { const [x, y] = t(p); return `<circle class="md" cx="${f1(x)}" cy="${f1(y)}" r="1.6"/>`; }); return me; },
    /** 点の名前。from の反対がわに置く */
    name(p, from, s, d = 8.5) { ops.push(t => { const a = t(p), b = t(from), h = Math.atan2(a[1] - b[1], a[0] - b[0]); return C(a, [0, 25, -25, 50, -50, 75, -75].map((q, i) => [Math.cos(h + rad(q)) * d, Math.sin(h + rad(q)) * d, i * 0.5]), s, 'mn'); }); return me; },
    /** 図の中の点の名前（まわりのすいている所に置く） */
    near(p, s, d = 8.5) { ops.push(t => C(t(p), [90, -90, 0, 180, 45, 135, -45, -135, 22, 68, 112, 158, -22, -68, -112, -158].flatMap((q, i) => [[Math.cos(rad(q)) * d, Math.sin(rad(q)) * d, i * 0.2], [Math.cos(rad(q)) * (d + 4), Math.sin(rad(q)) * (d + 4), 1.5 + i * 0.2], [Math.cos(rad(q)) * (d + 8), Math.sin(rad(q)) * (d + 8), 6 + i * 0.2]]), s, 'mn')); return me; },
    text(p, s, dx = 0, dy = 0, c = '') { ops.push(t => T(t(p), dx, dy, s, c)); return me; },
    /** 辺の長さ。ref の反対がわに書く（o.in＝同じがわ、o.t＝位置、o.no＝長さを照合しない） */
    side(a, b, s, ref, o = {}) {
      if (!o.no) chk.push({ k: 'len', v: dist(a, b), s: String(s) });
      ops.push(t => {
        const A = t(a), B = t(b), n = nor(A, B, t(ref), o.in), t0 = o.t ?? 0.5, d = 3 + Math.abs(n[0]) * mWid(s) / 2 + Math.abs(n[1]) * 5.5, l = [];
        for (const g of [1, -1]) [0, -0.08, 0.08, -0.16, 0.16, -0.24, 0.24, -0.32, 0.32].forEach((q, i) => { const m = midP(A, B, t0 + q); if (t0 + q > 0.1 && t0 + q < 0.9) for (const e of [0, 3, 6]) l.push([m[0] + n[0] * (d + e) * g, m[1] + n[1] * (d + e) * g, i * 0.5 + e * 0.3 + (g < 0 ? 6 : 0), m]); });
        return { ...C([0, 0], l, s), an: midP(A, B, t0) };
      });
      return me;
    },
    /** 辺にそえる弧つきの長さ（線分の一部でなく全体を示すとき） */
    span(a, b, s, ref, gap = 9) {
      chk.push({ k: 'len', v: dist(a, b), s: String(s) });
      lns.push([(t) => { const A = t(a), B = t(b), n = nor(A, B, t(ref)); return [A, B].map(p => [p[0] + n[0] * gap, p[1] + n[1] * gap]); }, 2]);
      ops.push(t => { const A = t(a), B = t(b), n = nor(A, B, t(ref)), c = (p, d) => [p[0] + n[0] * d, p[1] + n[1] * d]; return P(`M${at([c(A, 2)])}Q${at([c(A, gap)]).replace('L', ' ')} ${at([c(midP(A, B, 0.16), gap)])}L${at([c(midP(A, B, 0.84), gap)])}Q${at([c(B, gap)])} ${at([c(B, 2)])}`, 'mt'); });
      ops.push(t => { const A = t(a), B = t(b), n = nor(A, B, t(ref)), m = midP(A, B), d = gap + 2 + Math.abs(n[0]) * mWid(s) / 2 + Math.abs(n[1]) * 5; return T(m, n[0] * d, n[1] * d, s); });
      return me;
    },
    /** 角 a-v-b（180°より小さいがわ。o.big＝大きいがわ） */
    ang(v, a, b, s, o = {}) {
      let d0 = dirOf(v, a), w = ((dirOf(v, b) - d0) % 360 + 360) % 360;
      if ((w > 180) !== !!o.big) { d0 = dirOf(v, b); w = 360 - w; }
      if (s !== '') chk.push({ k: 'ang', v: w, s: String(s) });
      const R = o.r || (w < 32 ? 17 : w > 110 ? 9 : 12);
      ops.push(t => { const c = t(v), q = (d) => [c[0] + R * Math.cos(rad(d)), c[1] - R * Math.sin(rad(d))]; return P(`M${at([q(d0)])}A${R} ${R} 0 ${w > 180 ? 1 : 0} 0 ${at([q(d0 + w)])}`, 'mt'); });
      lns.push([(t) => Array.from({ length: 7 }, (_, i) => { const c = t(v), h = rad(d0 + w * i / 6); return [c[0] + R * Math.cos(h), c[1] - R * Math.sin(h)]; }), 2]);
      if (s === '') return me;
      const m = d0 + w / 2, tw = mWid(s) / 2, th = 5, ex = Math.abs(Math.cos(rad(m))) * tw + Math.abs(Math.sin(rad(m))) * th;
      // 角がせまいときは、辺に重ならない所まで離す
      const need = w >= 180 ? 0 : (Math.abs(Math.sin(rad(m))) * tw + Math.abs(Math.cos(rad(m))) * th) / Math.tan(rad(w / 2)) + ex * 0.55;
      const c = Math.cos(rad(m)), q = Math.sin(rad(m)), D = o.d || Math.min(Math.max(R + 1.5 + ex, need), 40), l = [];
      if (!o.out) for (let e = -15; e <= 18; e += 1.5) if (D + e > R + 3) for (const f of [0, 2, -2, 4, -4, 7, -7]) l.push([(D + e) * c + f * q, -(D + e) * q + f * c, Math.abs(e) * 0.3 + Math.max(0, e - 6) * 1.3 + Math.max(0, D + e - 27) * 1.5 + Math.abs(f) * 0.4]);
      if (o.out) for (const e of [4, 7, 13, 16]) l.push([-(e + ex) * c, (e + ex) * q, e * 0.1]); // 角の外がわ
      ops.push(t => { const p = t(v), z = R + 1; return { ...C(p, l, s), an: [p[0] + z * c, p[1] - z * q], reach: !o.out }; });
      return me;
    },
    /** 直角の印 */
    right(v, a, b, z = 6) { mark(t => { const c = t(v), u = (p) => { const q = t(p), L = Math.hypot(q[0] - c[0], q[1] - c[1]) || 1; return [(q[0] - c[0]) / L * z, (q[1] - c[1]) / L * z]; }, A = u(a), B = u(b); return [[c[0] + A[0], c[1] + A[1]], [c[0] + A[0] + B[0], c[1] + A[1] + B[1]], [c[0] + B[0], c[1] + B[1]]]; }); return me; },
    /** 等しい長さの印 */
    tick(a, b, n = 1, at0 = 0.5) { for (let i = 0; i < n; i++) mark(t => { const A = t(a), B = t(b), L = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, u = [(B[0] - A[0]) / L, (B[1] - A[1]) / L], m = midP(A, B, at0), c = [m[0] + u[0] * (i - (n - 1) / 2) * 3, m[1] + u[1] * (i - (n - 1) / 2) * 3]; return [[c[0] - u[1] * 3.6, c[1] + u[0] * 3.6], [c[0] + u[1] * 3.6, c[1] - u[0] * 3.6]]; }); return me; },
    /** 平行の印（a→b の向きの矢印） */
    para(a, b, at0 = 0.5) { mark(t => { const A = t(a), B = t(b), L = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, u = [(B[0] - A[0]) / L, (B[1] - A[1]) / L], m = midP(A, B, at0), q = (s) => [m[0] - u[0] * 5 - u[1] * 3.4 * s, m[1] - u[1] * 5 + u[0] * 3.4 * s]; return [q(1), m, q(-1)]; }); return me; },
    fig() {
      const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), x0 = Math.min(...xs), y1 = Math.max(...ys), w = Math.max(...xs) - x0, h = y1 - Math.min(...ys);
      let k = Math.min(MW / (w || 1), MH / (h || 1)), out, e, L;
      for (let i = 0; i < 60; i++) {
        const t = (p) => [(p[0] - x0) * k, (y1 - p[1]) * k];
        out = ops.map(f => f(t, k)); L = lns.map(([l, w]) => [typeof l === 'function' ? l(t) : l.map(t), w]); place(out, L); e = [0, 0, w * k, h * k];
        for (const o of out) if (o.t) { e[0] = Math.min(e[0], o.x - o.w / 2); e[2] = Math.max(e[2], o.x + o.w / 2); e[1] = Math.min(e[1], o.y - 5.5); e[3] = Math.max(e[3], o.y + 5.5); }
        if (e[2] - e[0] <= MW - 3 && e[3] - e[1] <= MH - 3) break;
        k *= 0.96;
      }
      if (geo.log) geo.log.push({ chk, out, e, lines: L }); // 確認用
      const H0 = f1(e[3] - e[1] + 3), txt = (o) => `<text class="${o.c}" x="${f1(o.x)}" y="${f1(o.y + 4)}" text-anchor="middle">${o.s.replace(/[xy]/g, m => `<tspan class="wi">${m}</tspan>`)}</text>`;
      return `<svg class="msvg" viewBox="${f1(e[2] + 1.5 - MW)} ${f1(e[1] - 1.5)} ${MW} ${H0}" preserveAspectRatio="xMaxYMax meet" aria-hidden="true">${out.filter(o => !o.t).join('')}${out.filter(o => o.t && o.ld).map(o => P('M' + at(o.ld), 'mt mg')).join('')}${out.filter(o => o.t).map(txt).join('')}</svg>`;
    },
  };
  return me;
}

/* ---------- 形を作る ---------- */
/** 角 B、C から三角形 [A, B, C]（BC＝a） */
function triBC(B, C, a = 10) { return [pol([0, 0], a * Math.sin(rad(C)) / Math.sin(rad(B + C)), B), [0, 0], [a, 0]]; }
/** 内角がちょうど angs になる多角形。はじめの n−2 本の辺の長さを決めて、残り2本は計算で合わせる */
function polyAng(angs, lens) {
  const n = angs.length, p = [[0, 0]]; let d = 0;
  for (let i = 0; i < n - 2; i++) { p.push(pol(p[i], lens[i], d)); d += 180 - angs[(i + 1) % n]; }
  const q = p[n - 2], d2 = d + 180 - angs[n - 1], a = [Math.cos(rad(d)), Math.sin(rad(d))], b = [Math.cos(rad(d2)), Math.sin(rad(d2))], D = a[0] * b[1] - a[1] * b[0];
  const s = (-q[0] * b[1] + q[1] * b[0]) / D, u = (-a[0] * q[1] + a[1] * q[0]) / D;
  if (!(s > 4.8 && s < 13 && u > 4.8 && u < 13)) retry();
  p.push([q[0] + a[0] * s, q[1] + a[1] * s]);
  return p;
}
const regP = (n, r = 10) => Array.from({ length: n }, (_, i) => pol([0, 0], r, -90 - 180 / n + 360 / n * i));
/** 立体の辺の長さを、見やすい範囲の長さに直す */
const vis = (v, m, lo = 0.45) => Math.max(lo, Math.min(1, v / m)) * 10;

const SOLID = {
  /** 直方体。a＝横、b＝奥行き、c＝高さ */
  box(a, b, c, la, lb, lc, o = {}) {
    const m = Math.max(a, b, c), A = vis(a, m), B = vis(b, m) * 0.5, C = vis(c, m), v = [B * 0.86, B * 0.6], g = geo(), up = (p) => [p[0], p[1] + C], ba = (p) => [p[0] + v[0], p[1] + v[1]];
    const p = [0, 0], q = [A, 0];
    g.seg(p, ba(p), 'mh').seg(ba(p), ba(q), 'mh').seg(ba(p), up(ba(p)), 'mh').poly([p, q, up(q), up(p)]).poly([up(p), up(q), up(ba(q)), up(ba(p))]).poly([q, ba(q), up(ba(q)), up(q)]);
    if (o.diag) g.seg(p, up(ba(q)), 'mb');
    g.side(p, q, la, up(p), { no: 1 }).side(q, ba(q), lb, p, { no: 1 }).side(p, up(p), lc, q, { no: 1 });
    return g.fig();
  },
  /** 三角柱（横にたおした形）。直角三角形の底面 a×b、高さ h。lc＝斜辺 */
  tri(a, b, h, la, lb, lh, lc) {
    const m = Math.max(a, b), A = vis(a, m) * 0.8, B = vis(b, m) * 0.8, L = vis(h, m) * 0.7, v = [L * 0.85, L * 0.45], ba = (p) => [p[0] + v[0], p[1] + v[1]], p = [0, 0], q = [A, 0], r = [0, B], g = geo();
    g.seg(p, ba(p), 'mh').seg(ba(p), ba(q), 'mh').seg(ba(p), ba(r), 'mh').poly([p, q, r], 'mf').poly([q, ba(q), ba(r), r]).right(p, q, r);
    g.side(p, q, la, r, { no: 1 }).side(p, r, lb, q, { no: 1 }).side(q, ba(q), lh, p, { no: 1 });
    if (lc) g.side(q, r, lc, p, { no: 1 });
    return g.fig();
  },
  /** 円柱 */
  cyl(r, h, lr, lh, dia) {
    const m = Math.max(2 * r, h), R = vis(2 * r, m) / 2, Hh = vis(h, m), g = geo(), e = R * 0.3;
    g.earc([0, 0], R, e, 0, 180, 'mh').earc([0, 0], R, e, 180, 360).seg([-R, 0], [-R, Hh]).seg([R, 0], [R, Hh]).ell([0, Hh], R, e);
    if (dia) g.seg([-R, Hh], [R, Hh], 'mt').text([0, Hh + e], lr, 0, -7); else g.dot([0, Hh]).seg([0, Hh], [R, Hh], 'mt').text([R / 2, Hh + e], lr, 0, -7);
    return g.side([R, 0], [R, Hh], lh, [0, 0], { no: 1 }).fig();
  },
  /** 円錐。lh＝高さ、ll＝母線（どちらかは空でもよい） */
  cone(r, h, lr, lh, ll) {
    const m = Math.max(2 * r, h), R = vis(2 * r, m, 0.6) / 2, Hh = vis(h, m, 0.6), g = geo(), e = R * 0.28;
    g.earc([0, 0], R, e, 0, 180, 'mh').earc([0, 0], R, e, 180, 360).seg([-R, 0], [0, Hh]).seg([R, 0], [0, Hh]).seg([0, 0], [R, 0], 'mh').dot([0, 0]);
    if (lh) g.seg([0, 0], [0, Hh], 'mh').right([0, 0], [R, 0], [0, Hh], 5).side([0, 0], [0, Hh], lh, [R, 0], { no: 1, t: 0.36 });
    if (ll) g.side([R, 0], [0, Hh], ll, [0, 0], { no: 1 });
    return g.text([R / 2, -e], lr, 0, 7).fig();
  },
  /** 正四角錐。la＝底面の1辺、lh＝高さ、ls＝側面の三角形の高さ */
  pyr(a, h, la, lh, ls) {
    const A = 8, Hh = vis(h, Math.max(a, h), 0.75) * 0.95, v = [3.6, 2.4], p = [0, 0], q = [A, 0], s = [A + v[0], v[1]], t = v, c = midP(p, s), o = [c[0], c[1] + Hh], g = geo();
    g.seg(p, t, 'mh').seg(t, s, 'mh').seg(t, o, 'mh').poly([p, q, o]).seg(q, s).seg(s, o).side(p, q, la, o, { no: 1 }).side(q, s, la, p, { no: 1 });
    if (lh) g.seg(c, o, 'mh').dot(c).side(c, o, lh, [99, 0], { no: 1, t: 0.4 });
    if (ls) { const f = midP(p, q); g.seg(f, o, 'mh').right(f, q, o, 5).side(f, o, ls, [99, 0], { no: 1, t: 0.3, in: 1 }); }
    return g.fig();
  },
  ball(lr, half) {
    const g = geo(), R = 5;
    if (half) g.earc([0, 0], R, R, 180, 360).ell([0, 0], R, R * 0.28).dot([0, 0]).seg([0, 0], [R, 0], 'mt').text([R / 2, R * 0.28], lr, 0, -7);
    else g.circ([0, 0], R).earc([0, 0], R, R * 0.28, 0, 180, 'mh').earc([0, 0], R, R * 0.28, 180, 360).dot([0, 0]).seg([0, 0], pol([0, 0], R, 50), 'mt').side([0, 0], pol([0, 0], R, 50), lr, [9, 0], { no: 1 });
    return g.fig();
  },
};
