'use strict';
/* =========================================================
 *  中1 作図（1J）と投影図（1K）
 *  作図：コンパスの跡（弧）と直線を実際に計算してかく。答えは図の上に赤で重ねる（<g class="gans">）
 *  p.cx（しるし）のあるプリントは、コンパスを使う場所がいるので1枚6問にする
 * ========================================================= */
const vS = (a, b) => [a[0] - b[0], a[1] - b[1]], vA = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k], vL = (a) => Math.hypot(a[0], a[1]);
const vU = (a) => { const l = vL(a); if (l < 1e-6) retry(); return [a[0] / l, a[1] / l]; }, vN = (a) => [-a[1], a[0]], vD = (a, b) => vL(vS(a, b)), vMid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
const vDot = (a, b) => a[0] * b[0] + a[1] * b[1], n2 = (v) => +v.toFixed(2);
/** 直線 a–b と直線 c–d の交点 */
function crossPDw(a, b, c, d) { const u = vS(b, a), v = vS(d, c), k = u[0] * v[1] - u[1] * v[0]; if (Math.abs(k) < 1e-6) retry(); const w = vS(c, a); return vA(a, u, (w[0] * v[1] - w[1] * v[0]) / k); }
const footP = (p, a, b) => { const u = vU(vS(b, a)); return vA(a, u, vDot(vS(p, a), u)); };
const CW = 200, CH = 118;

/** 作図の図。base＝はじめからある線、red＝答え。smp＝線の上の点（名前を線からはなすため） */
function board() {
  const smp = [], names = []; let base = '', red = '';
  const put = (s, r) => { if (r) red += s; else base += s; };
  const see = (p) => { if (p[0] < 2 || p[0] > CW - 2 || p[1] < 2 || p[1] > CH - 2) retry(); smp.push(p); };
  const line = (a, b) => { see(a); see(b); const n = Math.ceil(vD(a, b) / 1.5), v = vS(b, a); for (let i = 1; i < n; i++) smp.push([a[0] + v[0] * i / n, a[1] + v[1] * i / n]); };
  const arcD = (c, r, t0, t1) => { const { cos, sin } = Math, n = Math.max(2, Math.ceil(Math.abs(t1 - t0) * r / 1.5)); for (let i = 0; i <= n; i++) { const t = t0 + (t1 - t0) * i / n; see([c[0] + r * cos(t), c[1] + r * sin(t)]); } const P = (t) => `${n2(c[0] + r * Math.cos(t))} ${n2(c[1] + r * Math.sin(t))}`; return `M${P(t0)}A${n2(r)} ${n2(r)} 0 ${Math.abs(t1 - t0) > Math.PI ? 1 : 0} ${t1 > t0 ? 1 : 0} ${P(t1)}`; };
  const g = {
    seg(a, b, r = 0) { line(a, b); put(`<path class="${r ? 'cl' : 'nx'}" d="M${n2(a[0])} ${n2(a[1])}L${n2(b[0])} ${n2(b[1])}"/>`, r); return g; },
    circ(c, r, red_ = 0) { arcD(c, r, 0, Math.PI * 1.999); put(`<circle class="${red_ ? 'ca' : 'nx'}" cx="${n2(c[0])}" cy="${n2(c[1])}" r="${n2(r)}"/>`, red_); return g; },
    /** 中心 c、点 p のあたりだけの弧（赤） */
    near(c, p, half = 9) { const r = vD(c, p), t = Math.atan2(p[1] - c[1], p[0] - c[0]), h = half / r; put(`<path class="ca" d="${arcD(c, r, t - h, t + h)}"/>`, 1); return g; },
    /** 中心 c、p から q まで（少し長め）の弧（赤） */
    sweep(c, p, q) { const r = vD(c, p), t0 = Math.atan2(p[1] - c[1], p[0] - c[0]); let d = Math.atan2(q[1] - c[1], q[0] - c[0]) - t0; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; const e = Math.sign(d) * 5 / r; put(`<path class="ca" d="${arcD(c, r, t0 - e, t0 + d + e)}"/>`, 1); return g; },
    pt(p, n, r = 0, dot = 1) { see(p); names.push([p, n, r]); if (dot) put(`<circle class="np" cx="${n2(p[0])}" cy="${n2(p[1])}" r="1.8"/>`, r); return g; },
    /** 垂直二等分線 */
    bis(a, b, k = 0.64, ext = 9) { const m = vMid(a, b), u = vU(vN(vS(b, a))), R = vD(a, b) * k, h = Math.sqrt(R * R - (vD(a, b) / 2) ** 2), p = vA(m, u, h), q = vA(m, u, -h); for (const z of [p, q]) g.near(a, z).near(b, z); g.seg(vA(p, u, ext), vA(q, u, -ext), 1); return [p, q]; },
    /** ∠aob の二等分線（o から長さ len まで） */
    half(o, a, b, r1, r2, len) { const d = vA(o, vU(vS(a, o)), r1), e = vA(o, vU(vS(b, o)), r1), m = vMid(d, e), w = vA(vU(vS(a, o)), vU(vS(b, o))), u = vU(w), hh = r2 * r2 - (vD(d, e) / 2) ** 2; if (hh < 60) retry(); const f = vA(m, u, Math.sqrt(hh)); g.sweep(o, d, e).near(d, f).near(e, f); if (len < vD(o, f) + 3) retry(); g.seg(o, vA(o, u, len), 1); return f; },
    /** 直線（向き u）の上の点 p を通る垂線。side＝弧をかく側 */
    perpOn(p, u, r1, r2, side, up = 8, dn = 14) { const d = vA(p, u, r1), e = vA(p, u, -r1), n = vA([0, 0], vN(u), side), f = vA(p, n, Math.sqrt(r2 * r2 - r1 * r1)); g.near(p, d, 6).near(p, e, 6).near(d, f).near(e, f).seg(vA(f, n, up), vA(p, n, -dn), 1); return f; },
    /** 点 p から直線 a–b への垂線。弧の半径をそろえるので、交点 f は p と対称な点になる */
    perpFrom(p, a, b, w, ext = 7, draw = 1) { const h = footP(p, a, b), u = vU(vS(b, a)), d = vA(h, u, w), e = vA(h, u, -w), f = vA(h, vS(h, p)); g.sweep(p, d, e).near(d, f).near(e, f); if (draw) g.seg(p, vA(f, vU(vS(h, p)), ext), 1); return [h, f]; },
    svg() {
      let t = '', tr = ''; const used = [], { abs, max, min, cos, sin, PI } = Math, DIR = Array.from({ length: 24 }, (_, k) => [cos(k * PI / 12), sin(k * PI / 12)]);
      for (const [p, n, r] of names) {
        let best = null; const close = smp.filter(s => abs(s[0] - p[0]) < 20 && abs(s[1] - p[1]) < 20); // 近くの線だけを調べる
        for (const R of [8, 9.5, 11]) for (let k = 0; k < 24; k++) {
          const c = [p[0] + R * DIR[k][0], p[1] + R * DIR[k][1]]; if (c[0] < 5 || c[0] > CW - 5 || c[1] < 6 || c[1] > CH - 6) continue;
          let d = 99; for (const s of close) { const z = max(abs(s[0] - c[0]) - 0.6, abs(s[1] - c[1])); if (z < d) d = z; } for (const q of used) d = min(d, vD(q, c) - 5);
          d = min(d, 7) - R * 0.05; if (!best || d > best.d) best = { d, c };
        }
        if (!best || best.d < 4.7) retry(); used.push(best.c);
        const s = `<text class="nn" data-p="${n2(p[0])},${n2(p[1])}" x="${n2(best.c[0])}" y="${n2(best.c[1] + 3.5)}" text-anchor="middle">${n}</text>`; if (r) tr += s; else t += s;
      }
      return `<svg class="nline cfig" viewBox="0 0 ${CW} ${CH}" role="img" aria-label="作図の図">${base}${t}<g class="gans">${red}${tr}</g></svg>`;
    },
  };
  return g;
}
/** 図の数字をまとめた短いしるし（同じ問題かどうかの見分けに使う） */
function figKey(s) { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h.toString(36); }
const STEP_NO = '①②③④⑤⑥';
/** 作図の問題。steps＝手順の文 */
function cxProb(text, g, steps, tip) {
  const fig = g.svg(); // 名前を置く場所がなければ作り直すので、採点用（TXT）でも同じように計算する
  return dP(text + '作図しなさい。', TXT ? '' : fig, TXT ? '図' : `${ja('図のとおり')}<span class="gfa bxa cxa">${fig}</span>`, [dh(tip), ...steps.map((s, i) => lbl(STEP_NO[i]) + ja(s))], 'str', { nl: true, cx: true, gk: figKey(fig) });
}
const rp = (r, x0, x1, y0, y1) => [r.int(x0, x1), r.int(y0, y1)];
const rot = (d) => [Math.cos(d * Math.PI / 180), Math.sin(d * Math.PI / 180)];
const TIPS = {
  bis: '垂直二等分線の上の点は、線分の両はしから等しい距離にあります',
  half: '角の二等分線の上の点は、角の2辺から等しい距離にあります',
  perp: '垂線は、直線と 90°に交わる直線です',
};
const S_BIS = (a, b) => [`点${a}、${b}を中心に、等しい半径の円をかく（半径は${a}${b}の半分より長く）`, '2つの円の交点どうしを通る直線をひく'];
const S_HALF = (o) => [`点${o}を中心に円をかき、角の2辺との交点をとる`, '2つの交点を中心に、等しい半径の円をかく', `その交点と点${o}を通る直線をひく`];
function genDraw(r, lv, o) {
  const t = o.t, g = board();
  if (lv === 1) {
    if (t === 0) { const a = rp(r, 35, 80, 35, 85), b = rp(r, 115, 170, 35, 85); if (vD(a, b) < 60 || vD(a, b) > 105) retry(); g.seg(a, b).pt(a, 'A', 0, 0).pt(b, 'B', 0, 0); g.bis(a, b); return cxProb('線分AB の垂直二等分線を', g, S_BIS('A', 'B'), TIPS.bis); }
    if (t === 1) { const O = rp(r, 22, 60, 70, 104), d1 = -r.int(0, 25), d2 = d1 - r.int(35, 95), a = vA(O, rot(d1), r.int(85, 110)), b = vA(O, rot(d2), r.int(65, 85)); g.seg(O, a).seg(O, b).pt(O, 'O', 0, 0).pt(a, 'A', 0, 0).pt(b, 'B', 0, 0); g.half(O, a, b, 34, 32, 84); return cxProb('∠AOB の二等分線を', g, S_HALF('O'), TIPS.half); }
    const d = r.int(-14, 14), u = rot(d), m = [100, t === 2 ? r.int(66, 86) : r.int(68, 80)], a = vA(m, u, -82), b = vA(m, u, 82), L = vA(m, u, 86); g.seg(a, b); smp1(g, L);
    if (t === 2) { const p = vA(m, u, r.int(-35, 35)); g.pt(p, 'P'); g.perpOn(p, u, r.int(24, 30), r.int(42, 48), -1); return cxProb('直線 ℓ 上の点P を通る、ℓ の垂線を', g, ['点P を中心に円をかき、ℓ との交点を2つとる', '2つの交点を中心に、等しい半径の円をかく', 'その交点と点P を通る直線をひく'], TIPS.perp); }
    const h = vA(m, u, r.int(-35, 35)), p = vA(h, vN(u), -r.int(26, 42)); g.pt(p, 'P'); g.perpFrom(p, a, b, r.int(20, 30), 4); return cxProb('点P を通る、直線 ℓ の垂線を', g, ['点P を中心に円をかき、ℓ との交点を2つとる', '2つの交点を中心に、等しい半径の円をかく', 'その交点と点P を通る直線をひく'], TIPS.perp);
  }
  if (lv === 2) {
    if (t === 0) { const a = rp(r, 35, 80, 35, 85), b = rp(r, 115, 170, 35, 85); if (vD(a, b) < 60 || vD(a, b) > 105) retry(); g.seg(a, b).pt(a, 'A', 0, 0).pt(b, 'B', 0, 0); g.bis(a, b); g.pt(vMid(a, b), 'M', 1); return cxProb('線分AB の中点M を', g, [...S_BIS('A', 'B'), '線分AB との交点が、中点M'], '中点は、垂直二等分線と線分の交点です'); }
    if (t === 1) { const d = r.int(-8, 8), u = rot(d), m = [100, r.int(84, 98)], l0 = vA(m, u, -84), l1 = vA(m, u, 84), a = rp(r, 40, 85, 18, 64), b = rp(r, 110, 165, 18, 64); if (vD(a, b) < 45 || vD(a, b) > 90) retry(); g.seg(l0, l1); smp1(g, vA(m, u, 88)); g.pt(a, 'A').pt(b, 'B'); const [p, q] = g.bis(a, b, 0.62, 5), P_ = crossPDw(p, q, l0, l1); if (P_[0] < 25 || P_[0] > 175) retry(); const lo = p[1] > q[1] ? p : q; if (P_[1] > lo[1]) g.seg(lo, vA(P_, vU(vS(P_, lo)), 6), 1); g.pt(P_, 'P', 1); return cxProb('直線 ℓ 上にあって、2点A、B から等しい距離にある点P を', g, [...S_BIS('A', 'B').map(s => s.replace('2つの円の交点', 'その交点')), 'ℓ との交点が、点P'], TIPS.bis); }
    if (t === 2 || t === 3) {
      const B = rp(r, 20, 45, 84, 100), C = rp(r, 145, 178, 84, 100), A = rp(r, 60, 140, 14, 30); g.seg(A, B).seg(B, C).seg(C, A).pt(A, 'A', 0, 0).pt(B, 'B', 0, 0).pt(C, 'C', 0, 0);
      if (t === 2) { const w = vA(vU(vS(B, A)), vU(vS(C, A))), P_ = crossPDw(A, vA(A, w), B, C); g.half(A, B, C, 28, 30, vD(A, P_) + 8); g.pt(P_, 'P', 1); return cxProb('△ABC の辺BC 上にあって、辺AB と辺AC から等しい距離にある点P を', g, ['点A を中心に円をかき、辺AB、AC との交点をとる', '2つの交点を中心に、等しい半径の円をかく', 'その交点と点A を通る直線をひく', '辺BC との交点が、点P'], TIPS.half); }
      const h = footP(A, B, C), w = Math.min(vD(h, B), vD(h, C)) - 7; if (w < 16) retry(); const u = vU(vS(C, B)), w2 = Math.min(w, 34), D = vA(h, u, w2), E = vA(h, u, -w2), dn = vU(vS(h, A)); // 下に場所がないので、小さい半径で交わらせる
      const f = vA(h, dn, r.int(9, 12)); g.sweep(A, D, E).near(D, f, 6).near(E, f, 6).seg(A, vA(f, dn, 3), 1); g.pt(h, 'H', 1); return cxProb('△ABC で、辺BC を底辺とするときの高さ AH を', g, ['点A を中心に円をかき、辺BC との交点を2つとる', '2つの交点を中心に、等しい半径の円をかく', 'その交点と点A を通る直線をひく', '辺BC との交点が、点H'], '高さは、頂点から底辺にひいた垂線の長さです');
    }
    const R = r.int(28, 34), O = rp(r, 50, 90, 52, 68), th = r.int(-50, 50), u = rot(th), A = vA(O, u, R); g.circ(O, R).pt(O, 'O').pt(A, 'A'); g.seg(O, vA(A, u, 30), 1); { const n = vN(u); const d = vA(A, u, 22), e = vA(A, u, -22), sd = n[1] > 0 ? -1 : 1, f = vA(A, n, sd * 28); g.near(A, d, 6).near(A, e, 6).near(d, f).near(e, f).seg(vA(f, n, sd * 7), vA(A, n, -sd * 26), 1); }
    return cxProb('円O の周上の点A を通る、円O の接線を', g, ['半直線OA をひく', '点A を中心に円をかき、直線OA との交点を2つとる', '2つの交点を中心に、等しい半径の円をかく', 'その交点と点A を通る直線をひく'], '円の接線は、接点を通る半径に垂直です');
  }
  if (t === 0) {
    const O = rp(r, 85, 115, 54, 64), R = r.int(38, 46), a0 = r.int(200, 250), a1 = a0 + r.int(70, 100), a2 = a1 + r.int(70, 110), [A, B, C] = [a0, a1, a2].map(z => vA(O, rot(z), R)); if (vD(A, B) < 44 || vD(B, C) < 44) retry();
    g.pt(A, 'A').pt(B, 'B').pt(C, 'C'); const cut = (a, b) => { const [p, q] = [1, -1].map(s => { const m = vMid(a, b), n = vU(vN(vS(b, a))), H_ = Math.sqrt((vD(a, b) * 0.6) ** 2 - (vD(a, b) / 2) ** 2); return vA(m, n, s * H_); }); for (const z of [p, q]) g.near(a, z, 6).near(b, z, 6); const far = vD(p, O) > vD(q, O) ? p : q, u = vU(vS(O, far)); g.seg(vA(far, u, -4), vA(O, u, 12), 1); }; cut(A, B); cut(B, C); g.pt(O, 'O', 1);
    return cxProb('3点A、B、C を通る円の中心O を', g, ['点A、B を中心に等しい半径の円をかき、線分AB の垂直二等分線をひく', '同じように、線分BC の垂直二等分線をひく', '2つの直線の交点が、中心O'], '円の中心は、円周上のどの点からも等しい距離（半径）にあります');
  }
  if (t === 1) {
    const w = r.int(95, 125), h = r.int(56, 68), x = r.int(32, 48), y = r.int(20, 26), [A, B, C, D] = [[x, y], [x, y + h], [x + w, y + h], [x + w, y]], k = r.int(0, 1), P_ = k ? [x + r.int(35, w - 15), y + h] : [x + w, y + r.int(18, h - 14)]; g.seg(A, B).seg(B, C).seg(C, D).seg(D, A); for (const [p, n] of [[A, 'A'], [B, 'B'], [C, 'C'], [D, 'D']]) g.pt(p, n, 0, 0); g.pt(P_, 'P'); g.bis(A, P_, 0.56, 4);
    return cxProb(`長方形ABCD の紙を、頂点A が辺${k ? 'BC' : 'CD'} 上の点P に重なるように折ります。折り目の線を`, g, ['折り目は、線分AP の垂直二等分線になる', '点A、P を中心に、等しい半径の円をかく', '2つの円の交点どうしを通る直線をひく'], '折ると重なる2点は、折り目の線について対称です');
  }
  if (t === 2) {
    const O = rp(r, 18, 34, 88, 104), d1 = -r.int(0, 10), d2 = d1 - r.int(48, 70), a = vA(O, rot(d1), 150), b = vA(O, rot(d2), r.int(86, 96)), C = rp(r, 80, 125, 24, 60), D = rp(r, 110, 170, 40, 84); if (vD(C, D) < 34 || vD(C, D) > 64) retry();
    const w = rot((d1 + d2) / 2), m = vMid(C, D), n = vU(vN(vS(D, C))), P_ = crossPDw(O, vA(O, w), m, vA(m, n)), L = vD(O, P_); if (vDot(vS(P_, O), w) < 60 || L > 150 || Math.abs(vDot(w, n)) > 0.85 || vD(P_, C) < 18) retry();
    g.seg(O, a).seg(O, b).pt(O, 'O', 0, 0).pt(a, 'A', 0, 0).pt(b, 'B', 0, 0).pt(C, 'C').pt(D, 'D'); g.half(O, a, b, 28, 26, L + 8); const [p, q] = g.bis(C, D, 0.66, 4); const e = vD(p, P_) < vD(q, P_) ? p : q; if (vD(e, P_) < 8) retry(); if (vD(m, P_) > vD(m, e)) g.seg(e, vA(P_, vU(vS(P_, m)), 5), 1); g.pt(P_, 'P', 1);
    return cxProb('∠AOB の2辺から等しい距離にあって、2点C、D からも等しい距離にある点P を', g, ['∠AOB の二等分線をひく（2辺から等しい距離）', '線分CD の垂直二等分線をひく（2点から等しい距離）', '2つの直線の交点が、点P'], '条件を1つずつ線にして、その交わるところをさがします');
  }
  if (t === 3) {
    const k = r.pick([60, 30, 45]), len = r.int(88, 105), A = rp(r, 48, 62, 86, 98), u = rot(-r.int(0, 8)), B = vA(A, u, len), T = (z) => { const c = Math.cos(z * Math.PI / 180), s = Math.sin(z * Math.PI / 180); return [u[0] * c + u[1] * s, -u[0] * s + u[1] * c]; }; g.seg(A, B).pt(A, 'A', 0, 0).pt(B, 'B', 0, 0);
    if (k === 45) { const v = T(90), r1 = 26, f = vA(A, v, Math.sqrt(42 * 42 - r1 * r1)); g.seg(A, vA(A, u, -36), 1).near(A, vA(A, u, -r1), 6); for (const s of [1, -1]) g.near(vA(A, u, s * r1), f); g.seg(A, vA(f, v, 12), 1); g.half(A, B, vA(A, v, 50), r1, 26, 82); g.pt(vA(A, T(45), 78), 'P', 1); return cxProb('線分AB を使って、∠PAB＝45°となる半直線AP を1つ', g, ['BA を延長して、点A を通る AB の垂線をひく（90°）', '点A を中心に円をかき、90°の角の2辺との交点をとる', '2つの交点を中心に、等しい半径の円をかく', 'その交点と点A を通る半直線が AP'], '45°は 90°の半分です'); }
    const s = k === 60 ? r.int(54, 64) : r.int(44, 54), D = vA(A, u, s), E = vA(A, T(60), s); g.sweep(A, D, E).near(D, E); g.seg(A, vA(E, T(60), k === 60 ? 14 : 8), 1);
    if (k === 60) { g.pt(vA(E, T(60), 10), 'P', 1); return cxProb('線分AB を使って、∠PAB＝60°となる半直線AP を1つ', g, ['点A を中心に円をかき、AB との交点をとる', 'その交点を中心に、同じ半径の円をかく', '2つの円の交点と点A を通る半直線が AP（正三角形ができる）'], '正三角形の1つの角は 60°です'); }
    const f = vA(A, T(30), 2 * s * Math.cos(Math.PI / 6)); g.near(D, f).near(E, f).seg(A, vA(f, T(30), 12), 1); g.pt(vA(f, T(30), 9), 'P', 1); return cxProb('線分AB を使って、∠PAB＝30°となる半直線AP を1つ', g, ['点A を中心に円をかき、AB との交点をとる', 'その交点を中心に同じ半径の円をかき、60°の角をつくる', '60°の角の二等分線をひく。それが AP'], '30°は 60°の半分です');
  }
  const y = r.int(58, 64), l0 = [12, y], l1 = [184, y], A = [r.int(36, 66), y - r.int(24, 42)], B = [r.int(120, 165), y - r.int(18, 46)]; g.seg(l0, l1); smp1(g, [189, y]); g.pt(A, 'A').pt(B, 'B');
  const [, f] = g.perpFrom(A, l0, l1, r.int(16, 22), 0), P_ = crossPDw(f, B, l0, l1); g.seg(f, B, 1).pt(f, 'A′', 1).pt(P_, 'P', 1);
  return cxProb('直線 ℓ 上にあって、AP＋PB がいちばん短くなる点P を', g, ['点A から ℓ に垂線をひき、ℓ について点A と対称な点A′をとる', '点A′と点B を結ぶ', 'ℓ との交点が、点P'], 'AP＝A′P なので、A′、P、B が一直線にならぶとき、いちばん短くなります');
}
/** 直線の名前 ℓ（直線のはしの先に書く） */
function smp1(g, p) { if (p[0] > CW - 5 || p[1] < 6 || p[1] > CH - 6) retry(); g.lname = p; const f = g.svg; g.svg = () => f().replace('<g class="gans">', `<text class="nn nl" x="${n2(p[0] + 4)}" y="${n2(p[1] + 3.5)}" text-anchor="middle">ℓ</text><g class="gans">`); }

/* ======================= 投影図 ======================= */
/** 立体の投影図の形。w＝立面図の横、d＝平面図のたて、h＝高さ（図の大きさ）。左上を原点に、立面図・平面図の線を返す
 *  line＝中の線 [x0, y0, x1, y1, 破線か]。f：立面図 / p：平面図 */
const PJ = {
  円柱: (w, h) => ({ f: [[0, 0], [w, 0], [w, h], [0, h]], c: w / 2, fl: [], pl: [] }),
  円錐: (w, h) => ({ f: [[w / 2, 0], [w, h], [0, h]], c: w / 2, fl: [], pl: [], ctr: 1 }),
  四角柱: (w, h, d) => ({ f: [[0, 0], [w, 0], [w, h], [0, h]], p: [[0, 0], [w, 0], [w, d], [0, d]], fl: [], pl: [] }),
  四角錐: (w, h, d) => ({ f: [[w / 2, 0], [w, h], [0, h]], p: [[0, 0], [w, 0], [w, d], [0, d]], fl: [], pl: [[0, 0, w, d], [w, 0, 0, d]] }),
  三角柱: (w, h, d, bk) => ({ f: [[0, 0], [w, 0], [w, h], [0, h]], p: bk ? [[w / 2, 0], [w, d], [0, d]] : [[0, 0], [w, 0], [w / 2, d]], fl: [[w / 2, 0, w / 2, h, bk]], pl: [] }),
  三角錐: (w, h, d, bk) => { const y = bk ? d * 2 / 3 : d / 3; return { f: [[w / 2, 0], [w, h], [0, h]], p: bk ? [[w / 2, 0], [w, d], [0, d]] : [[0, 0], [w, 0], [w / 2, d]], fl: [[w / 2, 0, w / 2, h, bk]], pl: bk ? [[w / 2, 0, w / 2, y], [w, d, w / 2, y], [0, d, w / 2, y]] : [[0, 0, w / 2, y], [w, 0, w / 2, y], [w / 2, d, w / 2, y]] }; },
  六角柱: (w, h) => { const d = w * Math.sqrt(3) / 2; return { f: [[0, 0], [w, 0], [w, h], [0, h]], p: [[w / 4, 0], [w * 3 / 4, 0], [w, d / 2], [w * 3 / 4, d], [w / 4, d], [0, d / 2]], fl: [[w / 4, 0, w / 4, h], [w * 3 / 4, 0, w * 3 / 4, h]], pl: [], d }; },
  六角錐: (w, h) => { const d = w * Math.sqrt(3) / 2; return { f: [[w / 2, 0], [w, h], [0, h]], p: [[w / 4, 0], [w * 3 / 4, 0], [w, d / 2], [w * 3 / 4, d], [w / 4, d], [0, d / 2]], fl: [[w / 2, 0, w / 4, h], [w / 2, 0, w * 3 / 4, h]], pl: [[w / 4, 0, w * 3 / 4, d], [w * 3 / 4, 0, w / 4, d], [0, d / 2, w, d / 2]], d }; },
  球: (w) => ({ fc: w / 2, c: w / 2, fl: [], pl: [] }),
  半球: (w) => ({ fh: w / 2, c: w / 2, fl: [], pl: [] }),
  横三角柱: (w, h, d) => ({ f: [[w / 2, 0], [w, h], [0, h]], p: [[0, 0], [w, 0], [w, d], [0, d]], fl: [], pl: [[w / 2, 0, w / 2, d]] }),
};
/** 投影図の SVG の中身。x, y＝左上、gap＝立面図と平面図の間。miss＝赤で出す（足りない）線の側 'f' / 'p' */
function pjDraw(name, w, h, d, x, y, o = {}) {
  const s = PJ[name](w, h, d, o.bk), H_ = name === '球' ? w : name === '半球' ? w / 2 : h, D_ = s.c ? w : s.d || d, gap = o.gap || 10, py = y + H_ + gap, P = (l, oy) => `M${l.map(q => `${n2(x + q[0])} ${n2(oy + q[1])}`).join('L')}Z`;
  const ln = (l, oy) => l.map(q => `<path class="nx${q[4] ? ' hd' : ''}" d="M${n2(x + q[0])} ${n2(oy + q[1])}L${n2(x + q[2])} ${n2(oy + q[3])}"/>`).join('');
  const F = s.fc ? `<circle class="nx vf" cx="${n2(x + w / 2)}" cy="${n2(y + w / 2)}" r="${n2(w / 2)}"/>` : s.fh ? `<path class="nx vf" d="M${n2(x)} ${n2(y + w / 2)}A${n2(w / 2)} ${n2(w / 2)} 0 0 1 ${n2(x + w)} ${n2(y + w / 2)}Z"/>` : `<path class="nx vf" d="${P(s.f, y)}"/>`;
  const B = s.c ? `<circle class="nx vp" cx="${n2(x + w / 2)}" cy="${n2(py + w / 2)}" r="${n2(w / 2)}"/>${s.ctr ? `<circle class="np" cx="${n2(x + w / 2)}" cy="${n2(py + w / 2)}" r="1.2"/>` : ''}` : `<path class="nx vp" d="${P(s.p, py)}"/>`;
  const fl = ln(s.fl, y), pl = ln(s.pl, py);
  return { base: F + B + (o.miss === 'f' ? '' : fl) + (o.miss === 'p' ? '' : pl), red: (o.miss === 'f' ? fl : '') + (o.miss === 'p' ? pl : ''), H_, D_, py, bottom: py + D_, mid: y + H_ + gap / 2 };
}
const pjSvg = (W, H_, s, red = '') => (TXT ? '' : `<svg class="nline pjf" viewBox="0 0 ${n2(W)} ${n2(H_)}" style="--ar:${n2(W / H_)}" role="img" aria-label="投影図">${s}${red ? `<g class="gans">${red}</g>` : ''}</svg>`);
const xyL = (x0, x1, y) => `<path class="xy" d="M${n2(x0)} ${n2(y)}H${n2(x1)}"/>`;
const capt = (y1, y2) => `<text class="nc" x="0" y="${n2(y1)}">立面図</text><text class="nc" x="0" y="${n2(y2)}">平面図</text>`;
/** 1つの投影図（名前や寸法つき）。dim＝{ h: 高さ, w: 横, d: 平面図のたて, l: 母線 }（書く数字） */
function pjFig(name, w, h, d, o = {}) {
  const x = 40, y = o.dim && o.dim.l ? 6 : 4, g = pjDraw(name, w, h, d, x, y, o), dm = o.dim || {}; let s = g.base + xyL(x - 6, x + w + 6, g.mid) + capt(y + g.H_ / 2 + 3, g.py + g.D_ / 2 + 3), W = x + w + 8, b = g.bottom + 3;
  const vl = (X, y0, y1, v) => { s += `<path class="dm" d="M${n2(X)} ${n2(y0)}V${n2(y1)}M${n2(X - 2)} ${n2(y0)}h4M${n2(X - 2)} ${n2(y1)}h4"/><text class="nt" data-v="${n2(y1 - y0)}" x="${n2(X + 4)}" y="${n2((y0 + y1) / 2 + 3)}">${v}cm</text>`; W = X + 30; };
  if (dm.h) vl(x + w + 7, y, y + g.H_, dm.h);
  if (dm.d) vl(x + w + 7, g.py, g.py + g.D_, dm.d);
  if (dm.w) { const Y = g.bottom + 5; s += `<path class="dm" d="M${n2(x)} ${n2(Y)}H${n2(x + w)}M${n2(x)} ${n2(Y - 2)}v4M${n2(x + w)} ${n2(Y - 2)}v4"/><text class="nt" data-v="${n2(w)}" x="${n2(x + w / 2)}" y="${n2(Y + 11)}" text-anchor="middle">${dm.w}cm</text>`; b = Y + 14; }
  if (dm.l) { s += `<text class="nt" data-l="${n2(Math.hypot(w / 2, h))}" x="${n2(x + w * 0.75 + 5)}" y="${n2(y + h / 2 - 1)}">${dm.l}cm</text>`; W = Math.max(W, x + w * 0.75 + 34); }
  return pjSvg(W, b, s, g.red);
}
/** 寸法を、図の高さが合うように縮める */
const fitS = (h, d, T = 62) => T / (h + d);
const cm3 = (a) => uA(me(a), 'cm³'), cm2 = (a) => uA(me(a), 'cm²'), piF = (a) => (/π/.test(a) ? 'm-poly' : 'm-num'), mS = (l, e) => lbl(l) + (/[ぁ-ん]/.test(e) ? mSay(e) : me(e));
const PNAME = ['円柱', '円錐', '四角柱', '四角錐', '三角柱', '三角錐', '六角柱', '六角錐', '球'];
const pjWhy = { 円柱: ['長方形', '円'], 円錐: ['三角形', '円'], 四角柱: ['長方形', '四角形'], 四角錐: ['三角形', '四角形'], 三角柱: ['長方形', '三角形'], 三角錐: ['三角形', '三角形'], 六角柱: ['長方形', '六角形'], 六角錐: ['三角形', '六角形'], 球: ['円', '円'] };
const rndSz = (r, n) => { const w = r.int(26, 40), h = r.int(24, 34), d = r.int(18, 28); return n === '四角錐' ? [r.int(24, 30), h, 0] : [w, h, d]; };
function genProj(r, lv, o) {
  const t = o.t, prj = (n, m, dim, ex = {}) => pjFig(n, m[0], m[1], m[2], { dim, ...ex });
  if (lv === 1) {
    if (t === 0) { const n = r.pick(PNAME), z = rndSz(r, n); if (n === '四角錐') z[2] = z[0]; const [f, p] = pjWhy[n]; return dP('次の投影図が表す立体の名前を答えなさい。', pjFig(n, ...z, { bk: r.chance(0.4) }), TXT ? n : ja(n + (n === '四角柱' ? '（直方体）' : '')), [lbl('立面図（正面から見た図）') + ja(`${f} → ${f === '長方形' ? '柱体' : f === '三角形' ? '錐体' : '球'}`), lbl('平面図（真上から見た図）') + ja(n === '球' ? '円' : `${p} → 底面の形`)], 'str'); }
    if (t === 1) {
      const l = r.shuffle(PNAME.slice()).slice(0, 3), i = r.int(0, 2), [f, p] = pjWhy[l[i]]; let s = '', x = 6, H_ = 0; for (const [k, n] of l.entries()) { const w = r.int(26, 32), z = n === '四角錐' ? [w, 24, w] : [w, r.int(22, 27), r.int(18, 24)], g = pjDraw(n, ...z, x, 13, { gap: 8 }); s += g.base + xyL(x - 3, x + z[0] + 3, g.mid) + `<text class="nn" x="${n2(x + z[0] / 2)}" y="8" text-anchor="middle">${KANA[k]}</text>`; x += z[0] + 18; H_ = Math.max(H_, g.bottom + 2); }
      return dP(`${l[i]}の投影図を選びなさい。`, pjSvg(x - 10, H_, s), KANA[i], [lbl('立面図は') + ja(f), lbl('平面図は') + ja(p)], 'sel', { gk: l.join() });
    }
    const Q_ = r.pick([['平面図が円', n => pjWhy[n][1] === '円'], ['立面図が三角形', n => pjWhy[n][0] === '三角形'], ['立面図が長方形', n => pjWhy[n][0] === '長方形'], ['平面図が三角形', n => pjWhy[n][1] === '三角形'], ['平面図が四角形', n => pjWhy[n][1] === '四角形']]), l = r.shuffle(PNAME.slice()).slice(0, 4), a = l.map((n, i) => (Q_[1](n) ? KANA[i] : '')).filter(Boolean); if (!a.length || a.length === 4) retry();
    return dP(`底面を下にして置いたとき、${Q_[0].replace('が', 'の外側の形が')}になる立体をすべて選びなさい。`, opts(l), a.join('，'), [lbl('立面図') + ja('正面から見た図。柱体は長方形、錐体は三角形、球は円'), lbl('平面図') + ja('真上から見た図。底面の形になる')], 'sel');
  }
  if (lv === 2) {
    if (t < 2) {
      const n = r.pick(t ? ['円柱', '円錐', '四角柱', '四角錐'] : ['円柱', '円錐', '四角柱', '四角錐', '三角柱']), R = r.int(1, 6), h = r.int(3, 12), a = r.int(2, 10), b = r.int(2, 10), ok = (x, y) => { if (x / y > 2.2 || y / x > 2.2) retry(); };
      const ask = t ? '次の投影図が表す立体の表面積を求めなさい。' : '次の投影図が表す立体の体積を求めなさい。', nm_ = lbl('立体は') + ja(n), T = (fig, v, st) => dP(ask, fig, t ? cm2(v) : cm3(v), [nm_, ...st.map(z => mS(...z))], piF(String(v)));
      if (n === '円柱') { ok(2 * R, h); const k = fitS(h, 2 * R), f = prj(n, [2 * R * k, h * k, 0], { h, w: 2 * R }); return t ? T(f, piS(2 * R * R + 2 * R * h), [['底面の半径', `${2 * R}÷2=${R}`], ['底面積', `π*${R}^2=${piS(R * R)}`], ['側面積', `${h}*2π*${R}=${piS(2 * R * h)}`], ['底面積×2＋側面積', `${piS(R * R)}*2+${piS(2 * R * h)}`]]) : T(f, piS(R * R * h), [['底面の半径', `${2 * R}÷2=${R}`], ['底面積', `π*${R}^2=${piS(R * R)}`], ['底面積×高さ', `${piS(R * R)}*${h}`]]); }
      if (n === '円錐') {
        if (t) { const l = r.int(R + 1, 13), H_ = Math.sqrt(l * l - R * R); ok(2 * R, H_); const k = fitS(H_, 2 * R); return T(prj(n, [2 * R * k, H_ * k, 0], { l, w: 2 * R }), piS(R * R + R * l), [['底面の半径', `${2 * R}÷2=${R}`], ['底面積', `π*${R}^2=${piS(R * R)}`], ['側面積＝1/2×弧の長さ×母線', `{1/2}*${piS(2 * R)}*${l}=${piS(R * l)}`], ['底面積＋側面積', `${piS(R * R)}+${piS(R * l)}`]]); }
        ok(2 * R, h); if (R * R * h % 3) retry(); const k = fitS(h, 2 * R); return T(prj(n, [2 * R * k, h * k, 0], { h, w: 2 * R }), piS(R * R * h / 3), [['底面の半径', `${2 * R}÷2=${R}`], ['底面積', `π*${R}^2=${piS(R * R)}`], ['1/3×底面積×高さ', `{1/3}*${piS(R * R)}*${h}`]]);
      }
      if (n === '四角柱') { ok(a, h); ok(b, h); ok(a, b); const k = fitS(h, b), f = prj(n, [a * k, h * k, b * k], { h, w: a, d: b }); if (a * k > 70) retry(); return t ? T(f, 2 * (a * b + b * h + a * h), [['底面積', `${b}*${a}=${a * b}`], ['側面積', `${h}*(${a}+${b})*2=${2 * h * (a + b)}`], ['底面積×2＋側面積', `${a * b}*2+${2 * h * (a + b)}`]]) : T(f, a * b * h, [['底面積', `${b}*${a}=${a * b}`], ['底面積×高さ', `${a * b}*${h}`]]); }
      if (n === '四角錐') {
        if (t) { const l = r.int(Math.floor(a / 2) + 1, 13), H_ = Math.sqrt(l * l - a * a / 4); ok(a, H_); const k = fitS(H_, a); return dP('次の投影図が表す正四角錐の表面積を求めなさい。', prj(n, [a * k, H_ * k, a * k], { l, w: a }), cm2(a * a + 2 * a * l), [lbl('立面図の斜めの辺') + ja('側面の三角形の高さを表す'), mS('底面積', `${a}*${a}=${a * a}`), mS('側面積', `{1/2}*${a}*${l}*4=${2 * a * l}`), mS('底面積＋側面積', `${a * a}+${2 * a * l}`)], 'm-num'); }
        ok(a, h); if (a * a * h % 3) retry(); const k = fitS(h, a); return T(prj(n, [a * k, h * k, a * k], { h, w: a, d: a }), a * a * h / 3, [['底面積', `${a}*${a}=${a * a}`], ['1/3×底面積×高さ', `{1/3}*${a * a}*${h}`]]);
      }
      ok(a, h); ok(b, h); ok(a, b); if (a * b % 2) retry(); const k = fitS(h, b); if (a * k > 70) retry(); return T(prj(n, [a * k, h * k, b * k], { h, w: a, d: b }, { bk: r.chance(0.5) }), a * b * h / 2, [['底面積（三角形）', `{1/2}*${a}*${b}=${a * b / 2}`], ['底面積×高さ', `${a * b / 2}*${h}`]]);
    }
    if (t === 2) {
      const [n, m, why, nm_] = r.pick([['四角錐', 'p', '真上から見ると、頂点と底面の4つの角を結ぶ辺が見える', '四角錐'], ['三角柱', 'f', '', '三角柱'], ['三角錐', 'p', '真上から見ると、頂点と底面の3つの角を結ぶ辺が見える', '三角錐'], ['三角錐', 'f', '', '三角錐'], ['六角柱', 'f', '正面から見ると、手前の2本の側面の辺が見える', '六角柱'], ['六角錐', 'p', '真上から見ると、頂点と底面の6つの角を結ぶ辺が見える', '六角錐'], ['横三角柱', 'p', '真上から見ると、いちばん高い辺がまん中に見える', '三角柱']]), z = rndSz(r, n), bk = r.chance(0.5); if (n === '四角錐') z[2] = z[0];
      const side = m === 'f' ? '立面図' : '平面図', w = why || (bk ? 'うしろ側の辺は、正面からは見えないので破線でかく' : '手前の側面の辺が、正面から見える'), fig = pjFig(n, ...z, { miss: m, bk });
      return dP(`${nm_}の投影図です。${side}に足りない線をかき入れなさい。見えない線は破線（- - -）でかきます。`, fig, TXT ? '図' : `${ja('図のとおり')}<span class="gfa bxa pja">${fig}</span>`, [lbl('考え方') + ja(w)], 'str');
    }
    const n = r.pick(['円柱', '円錐', '四角柱', '四角柱', '四角錐']), a = r.int(1, 4), b = r.int(1, 4), h = r.int(2, 4), R = r.int(1, 2), s = r.pick([2, 4]), u = 7, C = 12, w = n === '四角柱' ? a : n === '四角錐' ? s : 2 * R, d = n === '四角柱' ? b : w, x0 = 4 + Math.floor((C - w) / 2) * u, yb = 3 + 4 * u;
    let grid = ''; for (let i = 0; i <= C; i++) grid += `<path class="hg" d="M${4 + i * u} 3V${3 + 9 * u}"/>`; for (let i = 0; i <= 9; i++) grid += `<path class="hg" d="M4 ${3 + i * u}H${4 + C * u}"/>`;
    const g = pjDraw(n, w * u, h * u, d * u, x0, yb - h * u, { gap: u }), fig = pjSvg(8 + C * u, 6 + 9 * u, `${grid}<path class="nx" d="M4 ${yb}H${4 + C * u}"/>`, g.base + g.red), say = { 円柱: `底面の半径が ${R}cm、高さが ${h}cm の円柱`, 円錐: `底面の半径が ${R}cm、高さが ${h}cm の円錐`, 四角柱: `たて ${b}cm、横 ${a}cm、高さ ${h}cm の直方体`, 四角錐: `底面の1辺が ${s}cm、高さが ${h}cm の正四角錐` }[n], [f, p] = pjWhy[n];
    return dP(`${say}の投影図をかきなさい。1目もりは 1cm とします。`, fig, TXT ? '図' : `${ja('図のとおり')}<span class="gfa bxa pja">${fig}</span>`, [lbl('立面図（線の上）') + ja(`横 ${w}cm、高さ ${h}cm の${f === '三角形' ? '二等辺三角形' : f}`), lbl('平面図（線の下）') + ja(n === '四角柱' ? `たて ${d}cm、横 ${w}cm の長方形` : n === '四角錐' ? `1辺 ${s}cm の正方形と、その対角線` : `半径 ${R}cm の円`)], 'str');
  }
  if (t === 0) {
    const k = r.int(0, 2), R = r.int(2, 9), h = r.int(3, 12); if (k < 2 && (R / h > 2 || h / R > 3)) retry();
    if (k === 2) { const s = 58 / (2 * R), q = 28, fig = pjSvg(80, 74, `<path class="ax" d="M40 2V72"/><text class="nn" x="48" y="9">ℓ</text><path class="nx ff2 rs" d="M40 ${37 - q}A${q} ${q} 0 0 1 40 ${37 + q}Z"/>`), sf = r.chance(0.4); return sf ? dP(`半径 ${R}cm の半円を、直線 ℓ を軸として1回転させてできる立体の表面積を求めなさい。`, fig, cm2(piS(4 * R * R)), [lbl('できる立体は') + ja(`半径 ${R}cm の球`), mS('4π×（半径）²', `4π*${R}^2`)], 'm-poly') : dP(`半径 ${R}cm の半円を、直線 ℓ を軸として1回転させてできる立体の体積を求めなさい。`, fig, cm3(piS(new Q(4 * R ** 3, 3))), [lbl('できる立体は') + ja(`半径 ${R}cm の球`), mS('4/3×π×（半径）³', `{4/3}π*${R}^3`)], 'm-poly'); }
    if (k && R * R * h % 3) retry(); const s = Math.min(50 / h, 60 / R), w = R * s, H_ = h * s, x = 40, y = 10, B = y + H_, sh = k ? `M${x} ${y}L${n2(x + w)} ${n2(B)}H${x}Z` : `M${x} ${y}H${n2(x + w)}V${n2(B)}H${x}Z`;
    const fig = pjSvg(x + w + 34, B + 20, `<path class="ax" d="M${x} 1V${n2(B + 8)}"/><text class="nn" x="${x - 9}" y="8">ℓ</text><path class="nx ff2 rs" d="${sh}"/><path class="dm" d="M${n2(x + w + 7)} ${y}V${n2(B)}M${n2(x + w + 5)} ${y}h4M${n2(x + w + 5)} ${n2(B)}h4"/><text class="nt" data-v="${n2(H_)}" x="${n2(x + w + 11)}" y="${n2(y + H_ / 2 + 3)}">${h}cm</text><path class="dm" d="M${x} ${n2(B + 5)}H${n2(x + w)}M${n2(x + w)} ${n2(B + 3)}v4"/><text class="nt" data-v="${n2(w)}" x="${n2(x + w / 2)}" y="${n2(B + 16)}" text-anchor="middle">${R}cm</text>`);
    return dP(`図の${k ? '直角三角形' : '長方形'}を、直線 ℓ を軸として1回転させてできる立体の体積を求めなさい。`, fig, cm3(piS(k ? R * R * h / 3 : R * R * h)), [lbl('できる立体は') + ja(`底面の半径 ${R}cm、高さ ${h}cm の${k ? '円錐' : '円柱'}`), mS('底面積', `π*${R}^2=${piS(R * R)}`), k ? mS('1/3×底面積×高さ', `{1/3}*${piS(R * R)}*${h}`) : mS('底面積×高さ', `${piS(R * R)}*${h}`)], 'm-poly');
  }
  if (t === 1) {
    const cir = r.chance(0.6), R = r.int(2, 6), a = cir ? 2 * R : r.int(3, 9), h1 = r.int(2, 9), h2 = r.int(2, 9), S = cir ? R * R : a * a; if (S * h2 % 3 || (h1 + h2) / a > 2 || (h1 + h2) / a < 0.7 || h1 === h2) retry();
    const k = fitS(h1 + h2, a, 64), x = 40, y = 4, w = a * k, H1 = h1 * k, H2 = h2 * k, B = y + H1 + H2, py = B + 9, X = x + w + 7, v = (y0, y1, n) => `<path class="dm" d="M${n2(X)} ${n2(y0)}V${n2(y1)}M${n2(X - 2)} ${n2(y0)}h4M${n2(X - 2)} ${n2(y1)}h4"/><text class="nt" data-v="${n2(y1 - y0)}" x="${n2(X + 4)}" y="${n2((y0 + y1) / 2 + 3)}">${n}cm</text>`; if (H1 < 10 || H2 < 10) retry();
    const plan = cir ? `<circle class="nx vp" cx="${n2(x + w / 2)}" cy="${n2(py + w / 2)}" r="${n2(w / 2)}"/><circle class="np" cx="${n2(x + w / 2)}" cy="${n2(py + w / 2)}" r="1.2"/>` : `<path class="nx vp" d="M${x} ${n2(py)}H${n2(x + w)}V${n2(py + w)}H${x}ZM${x} ${n2(py)}L${n2(x + w)} ${n2(py + w)}M${n2(x + w)} ${n2(py)}L${x} ${n2(py + w)}"/>`;
    const fig = pjSvg(X + 30, py + w + 19, `<path class="nx" d="M${x} ${n2(B)}V${n2(y + H2)}L${n2(x + w / 2)} ${y}L${n2(x + w)} ${n2(y + H2)}V${n2(B)}ZM${x} ${n2(y + H2)}H${n2(x + w)}"/>${plan}${xyL(x - 6, x + w + 6, B + 4.5)}${capt(y + (H1 + H2) / 2 + 3, py + w / 2 + 3)}${v(y, y + H2, h2)}${v(y + H2, B, h1)}<path class="dm" d="M${x} ${n2(py + w + 5)}H${n2(x + w)}M${x} ${n2(py + w + 3)}v4M${n2(x + w)} ${n2(py + w + 3)}v4"/><text class="nt" data-v="${n2(w)}" x="${n2(x + w / 2)}" y="${n2(py + w + 16)}" text-anchor="middle">${a}cm</text>`), f = (c) => (cir ? piS(c) : String(c)), V = S * h1 + S * h2 / 3;
    return dP('次の投影図が表す立体の体積を求めなさい。', fig, cm3(f(V)), [lbl('立体は') + ja(cir ? '円柱の上に円錐をのせた形' : '四角柱の上に四角錐をのせた形'), mS('底面積', cir ? `π*${R}^2=${f(S)}` : `${a}*${a}=${S}`), mS('下の柱', `${f(S)}*${h1}=${f(S * h1)}`), mS('上の錐', `{1/3}*${f(S)}*${h2}=${f(S * h2 / 3)}`), mS('合わせて', `${f(S * h1)}+${f(S * h2 / 3)}`)], cir ? 'm-poly' : 'm-num');
  }
  if (t === 2) { const R = r.int(1, 8), l = r.int(R + 1, 18), a = 360 * R / l, H_ = Math.sqrt(l * l - R * R); if (!Number.isInteger(a) || 2 * R / H_ > 2.4 || H_ / (2 * R) > 2.4) retry(); const k = fitS(H_, 2 * R); return dP('投影図が表す円錐の、側面の展開図になるおうぎ形の中心角を求めなさい。', prj('円錐', [2 * R * k, H_ * k, 0], { l, w: 2 * R }), TXT ? String(a) : a + '°', [mS('底面の半径', `${2 * R}÷2=${R}`), lbl('立面図の斜めの辺') + ja(`母線の長さ ${l}cm`), mS('360°×半径÷母線', `360*{${R}/${l}}`)], 'm-num'); }
  const R = r.int(1, 12), hf = r.chance(0.6), sf = r.chance(0.5), w = hf ? 40 : 30, fig = pjFig(hf ? '半球' : '球', w, 0, 0, { dim: { w: 2 * R } });
  return dP(`次の投影図が表す立体の${sf ? '表面積' : '体積'}を求めなさい。`, fig, sf ? cm2(piS((hf ? 3 : 4) * R * R)) : cm3(piS(new Q((hf ? 2 : 4) * R ** 3, 3))), [lbl('立体は') + ja(`半径 ${R}cm の${hf ? '半球' : '球'}`), ...(sf ? (hf ? [mS('球の表面積の半分', `4π*${R}^2÷2=${piS(2 * R * R)}`), mS('平らな面（円）', `π*${R}^2=${piS(R * R)}`), mS('合わせて', `${piS(2 * R * R)}+${piS(R * R)}`)] : [mS('4π×（半径）²', `4π*${R}^2`)]) : [mS('球の体積', `{4/3}π*${R}^3=${piS(new Q(4 * R ** 3, 3))}`), ...(hf ? [mS('その半分', `${piS(new Q(4 * R ** 3, 3))}÷2`)] : [])])], 'm-poly');
}

const DRAW_UNITS = [
  { id: '1J', g: 1, name: '作図', gen: genDraw, form: 'str',
    types: { 1: ['垂直二等分線', '角の二等分線', '垂線（直線上の点から）', '垂線（直線外の点から）'], 2: ['線分の中点', '2点から等しい距離の点', '2辺から等しい距離の点', '三角形の高さ', '円の接線'], 3: ['円の中心', '折り目の線', '2つの条件に合う点', '60°・30°・45°の角', 'いちばん短い道すじ'] } },
  { id: '1K', g: 1, name: '投影図・回転体', gen: (r, lv, o) => { const p = genProj(r, lv, o); if (p.gk === undefined) p.gk = figKey(p.q); return p; }, form: 'num',
    types: { 1: ['立体の名前', '投影図を選ぶ', '立面図・平面図の形'], 2: ['投影図から体積', '投影図から表面積', '足りない線をかく', '投影図をかく（方眼）'], 3: ['回転体の体積・表面積', '組み合わせた立体', '円錐の側面の中心角', '球・半球'] } },
];
for (const u of DRAW_UNITS) { u.idx = UNITS.length; UNITS.push(u); UNIT_BY_ID[u.id] = u; }
