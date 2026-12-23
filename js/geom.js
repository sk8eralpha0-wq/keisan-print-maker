'use strict';
/* =========================================================
 *  図形の計算（小学校：角度・面積・円・体積 / 中1：おうぎ形・立体 / 中2：平行線と角 / 中3：相似・円周角・三平方）
 *  図は js/geomfig.js で、実際の数どおりにかく。
 *    q：問題文 / k：図の中の数（同じ問題かどうかの見分けに使う） / fig：図 / a：答え / u：単位
 *    tip：考え方 / st：解き方 [言葉, 式, くわしい解説だけなら1]
 *  式は '60*3.14=188.4' のような文字列。{a/b}＝分数、√12＝根号、^2＝2乗
 *  図形の問題は p.geo（しるし）と p.gk（図の中の数）を持つ
 * ========================================================= */
function me(s) {
  return String(s).replace(/\{([^/}]+)\/([^}]+)\}|\^(\d)|√(\d+)|[xy+\-*÷=:]/g, (m, a, b, e, n) => (a ? H.frac(me(a), me(b)) : e ? H.sup(e) : n ? H.sqrt(n) : m === 'x' || m === 'y' ? H.v(m) : op({ '-': MINUS, '*': '×', ':': '：' }[m] || m)));
}
const mSay = (s) => `<span class="gja">${s.replace(/[xy]/g, m => H.v(m))}</span>`;
const nm = (v) => String(+(+v).toFixed(6)); // 3.14 の計算の誤差をなくす
/** 係数 c（分数でもよい）と π */
const piS = (c) => { c = Q.of(c); const n = c.n === 1 ? 'π' : c.n + 'π'; return c.d === 1 ? n : `{${n}/${c.d}}`; };
/** c√n を簡単にした形 */
const rtS = (c, n) => { const [s, t] = sqf(n), k = c * s; return t === 1 ? String(k) : (k === 1 ? '' : k) + '√' + t; };
const CM2 = 'cm²', CM3 = 'cm³';

function mProb(o) {
  const text = o.q.replace(/[xy]/g, m => H.v(m));
  return {
    ins: '', q: `<span class="wq" data-k="${o.k.join(',')}">${text}</span>`, gk: o.k.join(','), gr: true, geo: true, wf: TXT || !o.fig ? '' : o.fig(),
    a: TXT ? me(o.a) : `<span class="nw">${me(o.a)}<span class="gja">${o.u || ''}</span></span>`, form: 'm-' + (o.form || 'num'),
    steps: [dh(o.tip), ...o.st.map(([l, e, d]) => (d ? dt(l, me(e)) : lbl(l) + (/[ぁ-ん]/.test(e) ? mSay(e) : me(e))))],
  };
}
const mGen = (table) => (r, lv, o) => mProb(table[lv][o.t || 0](r));
const DEG = '°';

/* ======================= 小学校：角度 ======================= */
/** 三角形の図。ls＝[A, B, C の角の書き方] */
const triFig = (B, C, ls, f) => { const p = triBC(B, C), g = geo().poly(p); ls.forEach((s, i) => { if (s) g.ang(p[i], p[(i + 1) % 3], p[(i + 2) % 3], s); }); if (f) f(g, p); return g.fig(); };
function gTri(X) { return (r) => {
  const a = r.int(35, 95), b = r.int(35, 95), c = 180 - a - b, i = r.int(0, 2); if (c < 30) retry();
  const v = [c, c, c]; v[(i + 1) % 3] = a; v[(i + 2) % 3] = b; // i 番目の角をきく
  return { q: `${X} の角度は何度ですか。`, k: [i, a, b], fig: () => triFig(v[1], v[2], v.map((d, j) => (j === i ? X.replace('∠', '') : d + DEG))), a: c, u: DEG, tip: '三角形の3つの角の大きさの和は 180° です', st: [['わかっている角の和', `${a}+${b}=${a + b}`, 1], ['180°からひいて', `180-(${a}+${b})=${c}`]] };
}; }
function gIso(X) { return (r) => {
  const b = r.int(28, 76), t = 180 - 2 * b, top = r.chance(0.5), x = X.replace('∠', '');
  const mark = (g, p) => g.tick(p[0], p[1]).tick(p[0], p[2]);
  return top ? { q: `二等辺三角形です。${X} の角度は何度ですか。`, k: ['t', b], fig: () => triFig(b, b, [x, b + DEG, ''], mark), a: t, u: DEG, tip: '二等辺三角形では、等しい辺の下にある2つの角の大きさが等しくなります', st: [['等しい2つの角の和', `${b}*2=${2 * b}`], ['180°からひいて', `180-${2 * b}=${t}`]] }
    : { q: `二等辺三角形です。${X} の角度は何度ですか。`, k: ['b', t], fig: () => triFig(b, b, [t + DEG, x, ''], mark), a: b, u: DEG, tip: '二等辺三角形では、等しい辺の下にある2つの角の大きさが等しくなります', st: [['等しい2つの角の和', `180-${t}=${2 * b}`], ['2つに分けて', `${2 * b}÷2=${b}`]] };
}; }
function eLine(r) {
  const n = r.pick([1, 2]), a = r.int(35, n === 1 ? 145 : 90), b = n === 1 ? 0 : r.int(30, 80), c = 180 - a - b; if (c < 30 || a === 90 || a + b === 90) retry();
  return { q: '一直線の角です。あ の角度は何度ですか。', k: [a, b], fig: () => { const o = [0, 0], g = geo().seg([-10, 0], [10, 0]).seg(o, pol(o, 9, a)); if (b) g.seg(o, pol(o, 9, a + b)).ang(o, pol(o, 9, a), pol(o, 9, a + b), b + DEG, { r: 15 }); return g.ang(o, [9, 0], pol(o, 9, a), a + DEG).ang(o, pol(o, 9, a + b), [-9, 0], 'あ').fig(); }, a: c, u: DEG, tip: '一直線の角の大きさは 180° です', st: b ? [['わかっている角の和', `${a}+${b}=${a + b}`], ['180°からひいて', `180-${a + b}=${c}`]] : [['180°からひいて', `180-${a}=${c}`]] };
}
/** 三角形の外側の角。kind 0：外側の角 / 1：内側の角 */
function gExt(X, mid) { return (r) => {
  const a = r.int(35, 85), b = r.int(35, 85), e = a + b, k = r.chance(0.5) ? 0 : 1, x = X.replace('∠', ''); if (e > 145 || e < 80 || e === 90) retry();
  const fig = () => { const p = triBC(b, 180 - e), D = [15, 0]; return geo().poly(p).seg(p[2], D).ang(p[0], p[1], p[2], k ? x : a + DEG).ang(p[1], p[0], p[2], b + DEG).ang(p[2], p[0], D, k ? e + DEG : x).fig(); };
  if (k) return { q: `${X} の角度は何度ですか。`, k: ['i', e, b], fig, a, u: DEG, tip: '三角形の外側の角（外角）は、それととなり合わない2つの内側の角（内角）の和に等しくなります', st: mid ? [['外角の性質から', `x+${b}=${e}`], ['', `x=${e}-${b}=${a}`]] : [['外側の角からひいて', `${e}-${b}=${a}`]] };
  return { q: `${X} の角度は何度ですか。`, k: ['e', a, b], fig, a: e, u: DEG, tip: '三角形の外側の角（外角）は、それととなり合わない2つの内側の角（内角）の和に等しくなります', st: mid ? [['外角の性質から', `x=${a}+${b}=${e}`]] : [['となりの内側の角', `180-(${a}+${b})=${180 - e}`], ['一直線の角は180°だから', `180-${180 - e}=${e}`]] };
}; }
/** n角形の1つの角（ほかの角がわかっている） */
function gPoly(X, ns) { return (r) => {
  const n = r.pick(ns), T = 180 * (n - 2), v = []; let rest = T;
  for (let i = 0; i < n - 1; i++) { v.push(r.int(T / n - 28, T / n + 28)); rest -= v[i]; }
  if (rest < 55 || rest > 155 || rest === 90) retry();
  const at = r.int(0, n - 1), all = [...v]; all.splice(at, 0, rest);
  const p = polyAng(all, Array.from({ length: n - 2 }, () => r.int(6, 9))), name = '三四五六七八'[n - 3] + '角形', S = v.reduce((s, x) => s + x, 0);
  return { q: `${X} の角度は何度ですか。`, k: [at, ...v], fig: () => { const g = geo().poly(p); all.forEach((d, i) => g.ang(p[i], p[(i + 1) % n], p[(i + n - 1) % n], i === at ? X.replace('∠', '') : d + DEG)); return g.fig(); }, a: rest, u: DEG, tip: `${name}は、対角線で ${n - 2}つの三角形に分けられます。角の大きさの和は 180°×${n - 2} です`, st: [[`${name}の角の和`, `180*${n - 2}=${T}`], ['わかっている角の和', `${v.join('+')}=${S}`], ['ひいて', `${T}-${S}=${rest}`]] };
}; }
function gPara(X) { return (r) => {
  const a = r.int(48, 132), k = r.pick([0, 1]), x = X.replace('∠', ''), l = r.int(8, 11), w = r.int(5, 7); if (Math.abs(a - 90) < 8) retry();
  return { q: `平行四辺形です。${X} の角度は何度ですか。`, k: [k, a, l, w], fig: () => { const B = [0, 0], C = [l, 0], A = pol(B, w, a), D = [A[0] + l, A[1]], g = geo().poly([A, B, C, D]).ang(B, C, A, a + DEG); return (k ? g.ang(C, D, B, x) : g.ang(D, A, C, x)).fig(); }, a: k ? 180 - a : a, u: DEG, tip: k ? '平行四辺形では、となり合う2つの角の大きさの和が 180° になります' : '平行四辺形では、向かい合う角の大きさが等しくなります', st: k ? [['180°からひいて', `180-${a}=${180 - a}`]] : [['向かい合う角だから', `${x === 'x' ? 'x=' : ''}${a}`]] };
}; }
/** 二等辺三角形の外側の角 */
function eIsoExt(r) {
  const b = r.int(35, 72), e = 180 - b, k = r.chance(0.5), t = 180 - 2 * b;
  const fig = () => { const p = triBC(b, b), g = geo().poly(p).seg(p[2], [15, 0]).tick(p[0], p[1]).tick(p[0], p[2]).ang(p[2], p[0], [15, 0], k ? e + DEG : 'あ'); return g.ang(p[0], p[1], p[2], k ? 'あ' : t + DEG).fig(); };
  return k ? { q: '二等辺三角形の1つの辺をのばしました。あ の角度は何度ですか。', k: ['i', e], fig, a: t, u: DEG, tip: '一直線の角は 180°。二等辺三角形の下の2つの角は等しくなります', st: [['三角形の下の角', `180-${e}=${b}`], ['下の2つの角の和', `${b}*2=${2 * b}`], ['180°からひいて', `180-${2 * b}=${t}`]] }
    : { q: '二等辺三角形の1つの辺をのばしました。あ の角度は何度ですか。', k: ['e', t], fig, a: e, u: DEG, tip: '二等辺三角形の下の2つの角は等しくなります。一直線の角は 180° です', st: [['下の2つの角の和', `180-${t}=${2 * b}`], ['三角形の下の角', `${2 * b}÷2=${b}`], ['180°からひいて', `180-${b}=${e}`]] };
}

/* ======================= 小学校：面積 ======================= */
const cm = (v) => v + 'cm';
const rectP = (a, b) => [[0, b], [0, 0], [a, 0], [a, b]];
const flat = (a, b, m = 2.6) => { if (a / b > m || b / a > m) retry(); }; // 細長すぎる図にしない
function eRect(r) {
  const s = r.chance(0.25), b = r.int(3, 15), a = s ? b : r.int(3, 20); if (!s && a === b) retry(); flat(a, b);
  return { q: `${s ? '正方形' : '長方形'}の面積は何${CM2}ですか。`, k: [a, b], fig: () => { const p = rectP(a, b), g = geo().poly(p, 'mf'); p.forEach((v, i) => g.right(v, p[(i + 1) % 4], p[(i + 3) % 4])); return g.side(p[0], p[1], cm(b), p[2]).side(p[1], p[2], cm(a), p[0]).fig(); }, a: a * b, u: CM2, tip: s ? '正方形の面積＝1辺×1辺' : '長方形の面積＝縦×横', st: [[s ? '1辺×1辺' : '縦×横', `${b}*${a}=${a * b}`]] };
}
function eRectRev(r) {
  const b = r.int(4, 12), a = r.int(4, 18), k = r.chance(0.5); flat(a, b);
  return { q: `長方形の面積は ${a * b}${CM2} です。□ の長さは何cmですか。`, k: [k, a, b], fig: () => { const p = rectP(a, b); return geo().poly(p, 'mf').side(p[0], p[1], k ? '□cm' : cm(b), p[2]).side(p[1], p[2], k ? cm(a) : '□cm', p[0]).text(meanP(p), `${a * b}cm²`).fig(); }, a: k ? b : a, u: 'cm', tip: '長方形の面積＝縦×横 にあてはめて、わからない辺をわり算で求めます', st: [['面積÷わかっている辺', `${a * b}÷${k ? a : b}=${k ? b : a}`]] };
}
/** 底辺 b、高さ h の図。kind：'para' 平行四辺形 / 'tri' 三角形。s＝上の頂点のずれ */
function baseFig(kind, b, h, s, lb, lh) {
  const B = [0, 0], C = [b, 0], A = [s, h], D = [s + b, h], F = [s, 0], g = geo();
  g.poly(kind === 'para' ? [A, B, C, D] : [A, B, C], 'mf');
  if (s < 0 || s > b) g.seg(s < 0 ? F : C, s < 0 ? B : F, 'mh');
  return g.seg(A, F, 'mh').right(F, A, s > b ? B : s < 0 ? C : (s < b / 2 ? C : B)).side(A, F, lh, [s < b / 2 ? 99 : -99, 0], { in: s >= 0 && s <= b ? 1 : 0, t: kind === 'tri' && s >= 0 && s <= b ? 0.68 : 0.5 }).side(B, C, lb, A).fig();
}
function ePara(r) {
  const b = r.int(5, 18), h = r.int(4, 14), s = r.int(2, Math.min(5, b - 2)); flat(b, h, 2.4);
  return { q: `平行四辺形の面積は何${CM2}ですか。`, k: [b, h, s], fig: () => baseFig('para', b, h, s, cm(b), cm(h)), a: b * h, u: CM2, tip: '平行四辺形の面積＝底辺×高さ。高さは、底辺に垂直な長さです', st: [['底辺×高さ', `${b}*${h}=${b * h}`]] };
}
function eTriA(r) {
  const b = r.int(4, 20), h = r.int(4, 15), out = r.chance(0.2), s = out ? b + r.int(1, 3) : r.int(1, b - 1); if (b * h % 2 || h > b * 1.25) retry(); flat(b, h, 2.4);
  return { q: `三角形の面積は何${CM2}ですか。`, k: [b, h, s], fig: () => baseFig('tri', b, h, s, cm(b), cm(h)), a: b * h / 2, u: CM2, tip: '三角形の面積＝底辺×高さ÷2。同じ三角形を2つ合わせると平行四辺形になるので、2でわります', st: [['底辺×高さ÷2', `${b}*${h}÷2=${b * h / 2}`]] };
}
function eTriRev(r) {
  const b = r.int(4, 18), h = r.int(4, 14), s = r.int(1, b - 1), S = b * h / 2; if (b * h % 2 || h > b * 1.25) retry(); flat(b, h, 2.4);
  return { q: `三角形の面積は ${S}${CM2} です。高さは何cmですか。`, k: [b, h, s], fig: () => baseFig('tri', b, h, s, cm(b), '□cm'), a: h, u: 'cm', tip: '底辺×高さ÷2＝面積 なので、面積を2倍すると「底辺×高さ」になります', st: [['底辺×高さ', `${S}*2=${2 * S}`], ['底辺でわって', `${2 * S}÷${b}=${h}`]] };
}
function eTrap(r) {
  const a = r.int(3, 10), b = a + r.int(2, 8), h = r.int(4, 11), s = r.int(0, b - a), S = (a + b) * h / 2; if ((a + b) * h % 2 || h > a * 1.5) retry(); flat(b, h, 2.4);
  return { q: `台形の面積は何${CM2}ですか。`, k: [a, b, h, s], fig: () => { const A = [s, h], D = [s + a, h], f = s + a / 2, F = [f, 0], E = [f, h]; return geo().poly([A, [0, 0], [b, 0], D], 'mf').seg(E, F, 'mh').right(F, E, [b, 0]).side(E, F, cm(h), [99, 0], { in: 1 }).side(A, D, cm(a), [f, 0]).side([0, 0], [b, 0], cm(b), E).fig(); }, a: S, u: CM2, tip: '台形の面積＝（上底＋下底）×高さ÷2', st: [['上底＋下底', `${a}+${b}=${a + b}`, 1], ['（上底＋下底）×高さ÷2', `(${a}+${b})*${h}÷2=${S}`]] };
}
function eRhom(r) {
  const p = r.int(3, 10) * 2, q = r.int(3, 9) * 2, S = p * q / 2; if (p === q) retry(); flat(p, q, 2.2);
  return { q: `ひし形の面積は何${CM2}ですか。`, k: [p, q], fig: () => { const L = [0, q / 2], R = [p, q / 2], U = [p / 2, q], D = [p / 2, 0]; return geo().poly([U, L, D, R], 'mf').seg(L, R, 'mh').seg(U, D, 'mh').span([0, 0], [p, 0], cm(p), [p / 2, 99]).span([p, 0], [p, q], cm(q), [-99, q / 2]).fig(); }, a: S, u: CM2, tip: 'ひし形の面積＝一方の対角線×もう一方の対角線÷2', st: [['対角線×対角線÷2', `${p}*${q}÷2=${S}`]] };
}
/** L字の形 */
function eL(r) {
  const a = r.int(6, 14), b = r.int(6, 12), c = r.int(3, a - 3), d = r.int(3, b - 3), S = a * b - c * d; flat(a, b, 1.8);
  return { q: `色のついた図形の面積は何${CM2}ですか。（角はすべて直角）`, k: [a, b, c, d], fig: () => { const p = [[0, 0], [a, 0], [a, b - d], [a - c, b - d], [a - c, b], [0, b]], i = [a / 3, b / 3]; return geo().poly(p, 'mf').side(p[0], p[1], cm(a), i).side(p[5], p[0], cm(b), i).side(p[2], p[3], cm(c), [a - c / 2, 0], { t: 0.35 }).side(p[3], p[4], cm(d), [0, b - d / 2], { t: 0.7 }).fig(); }, a: S, u: CM2, tip: '大きい長方形から、欠けている長方形をひきます（2つの長方形に分けてもよい）', st: [['大きい長方形', `${b}*${a}=${a * b}`], ['欠けている長方形', `${d}*${c}=${c * d}`], ['ひいて', `${a * b}-${c * d}=${S}`]] };
}

/* ======================= 小学校：円 ======================= */
const cirFig = (r0, s, dia) => { const g = geo().circ([0, 0], r0, 'mf').dot([0, 0]); return (dia ? g.seg([-r0, 0], [r0, 0]).side([-r0, 0], [r0, 0], s, [0, -9]) : g.seg([0, 0], [r0, 0]).side([0, 0], [r0, 0], s, [0, -9])).fig(); };
const PI_ = 3.14, PQ = '（円周率は 3.14）';
function eCir(r) {
  const dia = r.chance(0.5), d = dia ? r.int(2, 20) : r.int(2, 12) * 2, c = nm(d * PI_);
  return { q: `円周の長さは何cmですか。${PQ}`, k: [dia, d], fig: () => cirFig(d / 2, cm(dia ? d : d / 2), dia), a: c, u: 'cm', tip: '円周＝直径×3.14。直径は半径の2倍です', st: [...(dia ? [] : [['直径', `${d / 2}*2=${d}`]]), ['直径×3.14', `${d}*3.14=${c}`]] };
}
function eCirRev(r) {
  const d = r.int(2, 25), c = nm(d * PI_), rad2 = d % 2 === 0 && r.chance(0.4);
  return { q: `円周の長さが ${c}cm の円の${rad2 ? '半径' : '直径'}は何cmですか。${PQ}`, k: [d, rad2], fig: () => cirFig(d / 2, '□cm', !rad2), a: rad2 ? d / 2 : d, u: 'cm', tip: '円周＝直径×3.14 なので、直径＝円周÷3.14 です', st: [['円周÷3.14', `${c}÷3.14=${d}`], ...(rad2 ? [['半径は直径の半分', `${d}÷2=${d / 2}`]] : [])] };
}
function eCirA(r) {
  const dia = r.chance(0.4), R = r.int(1, dia ? 10 : 12), S = nm(R * R * PI_);
  return { q: `円の面積は何${CM2}ですか。${PQ}`, k: [dia, R], fig: () => cirFig(R, cm(dia ? 2 * R : R), dia), a: S, u: CM2, tip: '円の面積＝半径×半径×3.14', st: [...(dia ? [['半径', `${2 * R}÷2=${R}`]] : []), ['半径×半径×3.14', `${R}*${R}*3.14=${S}`]] };
}
function eHalf(r) {
  const n = r.pick([2, 4]), R = r.int(2, 12), S = nm(R * R * PI_ / n); if (n === 4 && R % 2) retry();
  return { q: `${n === 2 ? '円を半分にした形' : '円を4等分した形'}の面積は何${CM2}ですか。${PQ}`, k: [n, R], fig: () => { const g = geo().sect([0, 0], R, 0, 360 / n, 'mf').dot([0, 0]); if (n === 4) g.right([0, 0], [R, 0], [0, R]); return g.side([0, 0], [R, 0], cm(R), [0, 9]).fig(); }, a: S, u: CM2, tip: `円の面積を求めて、${n}でわります`, st: [['円全体の面積', `${R}*${R}*3.14=${nm(R * R * PI_)}`], [`${n}等分して`, `${nm(R * R * PI_)}÷${n}=${S}`]] };
}
function eShade(r) {
  if (r.chance(0.5)) {
    const R = r.int(1, 10), S = nm(4 * R * R - R * R * PI_), a = 2 * R;
    return { q: `正方形の中に円がぴったり入っています。色のついた部分の面積は何${CM2}ですか。${PQ}`, k: ['s', R], fig: () => { const p = rectP(a, a); return geo().poly(p, 'mf').circ([R, R], R, 'mw').side(p[1], p[2], cm(a), p[0]).fig(); }, a: S, u: CM2, tip: '正方形の面積から円の面積をひきます。円の半径は、正方形の1辺の半分です', st: [['正方形の面積', `${a}*${a}=${a * a}`], ['円の面積', `${R}*${R}*3.14=${nm(R * R * PI_)}`], ['ひいて', `${a * a}-${nm(R * R * PI_)}=${S}`]] };
  }
  const q = r.int(1, 7), R = q + r.int(2, 5), S = nm((R * R - q * q) * PI_); if (q / R < 0.35) retry();
  return { q: `色のついた部分の面積は何${CM2}ですか。${PQ}`, k: ['r', R, q], fig: () => geo().circ([0, 0], R, 'mf').circ([0, 0], q, 'mw').dot([0, 0]).seg([0, 0], pol([0, 0], q, 40), 'mt').seg([0, 0], pol([0, 0], R, -90), 'mt').side([0, 0], pol([0, 0], q, 40), cm(q), [9, 0]).side([0, 0], [0, -R], cm(R), [-9, 0]).fig(), a: S, u: CM2, tip: '大きい円の面積から、小さい円の面積をひきます', st: [['大きい円', `${R}*${R}*3.14=${nm(R * R * PI_)}`], ['小さい円', `${q}*${q}*3.14=${nm(q * q * PI_)}`], ['ひいて', `${nm(R * R * PI_)}-${nm(q * q * PI_)}=${S}`]] };
}

/* ======================= 小学校：体積 ======================= */
function eBox(r) {
  const a = r.int(3, 12), b = r.int(2, 10), c = r.int(2, 10); if (a === b && b === c) retry();
  return { q: `直方体の体積は何${CM3}ですか。`, k: [a, b, c], fig: () => SOLID.box(a, b, c, cm(a), cm(b), cm(c)), a: a * b * c, u: CM3, tip: '直方体の体積＝縦×横×高さ', st: [['縦×横×高さ', `${b}*${a}*${c}=${a * b * c}`]] };
}
function eCube(r) {
  const a = r.int(2, 12);
  return { q: `立方体の体積は何${CM3}ですか。`, k: [a], fig: () => SOLID.box(a, a, a, cm(a), cm(a), cm(a)), a: a ** 3, u: CM3, tip: '立方体の体積＝1辺×1辺×1辺', st: [['1辺×1辺×1辺', `${a}*${a}*${a}=${a ** 3}`]] };
}
function eTriP(r) {
  const a = r.int(3, 10), b = r.int(3, 10), h = r.int(4, 12), S = a * b / 2; if (a * b % 2) retry();
  return { q: `三角柱の体積は何${CM3}ですか。`, k: [a, b, h], fig: () => SOLID.tri(a, b, h, cm(a), cm(b), cm(h)), a: S * h, u: CM3, tip: '角柱の体積＝底面積×高さ。底面は手前の直角三角形です', st: [['底面積', `${a}*${b}÷2=${S}`], ['底面積×高さ', `${S}*${h}=${S * h}`]] };
}
function eCylV(r) {
  const R = r.int(1, 10), h = r.int(2, 12), B = nm(R * R * PI_), V = nm(R * R * h * PI_);
  return { q: `円柱の体積は何${CM3}ですか。${PQ}`, k: [R, h], fig: () => SOLID.cyl(R, h, cm(R), cm(h)), a: V, u: CM3, tip: '円柱の体積＝底面積×高さ。底面は円です', st: [['底面積', `${R}*${R}*3.14=${B}`], ['底面積×高さ', `${B}*${h}=${V}`]] };
}
function eBoxRev(r) {
  const a = r.int(3, 10), b = r.int(3, 9), c = r.int(2, 12);
  return { q: `直方体の体積は ${a * b * c}${CM3} です。高さは何cmですか。`, k: [a, b, c], fig: () => SOLID.box(a, b, c, cm(a), cm(b), '□cm'), a: c, u: 'cm', tip: '縦×横×高さ＝体積 なので、高さ＝体積÷（縦×横）です', st: [['縦×横', `${b}*${a}=${a * b}`], ['体積をわって', `${a * b * c}÷${a * b}=${c}`]] };
}
/** L字形の立体 */
function eLbox(r) {
  const a = r.int(6, 12), c = r.int(5, 10), b = r.int(3, 8), d = r.int(3, a - 3), e = r.int(2, c - 3), S = a * c - d * e;
  return { q: `図の立体の体積は何${CM3}ですか。（角はすべて直角）`, k: [a, b, c, d, e], fig: () => { const p = [[0, 0], [a, 0], [a, c - e], [a - d, c - e], [a - d, c], [0, c]], k = Math.max(a, c) * 0.28, v = [k, k * 0.6], t = (q) => [q[0] + v[0], q[1] + v[1]], i = [1, 1], N = { no: 1 }; return geo().poly([p[5], p[4], t(p[4]), t(p[5])]).poly([p[4], p[3], t(p[3]), t(p[4])]).poly([p[3], p[2], t(p[2]), t(p[3])]).poly([p[2], p[1], t(p[1]), t(p[2])]).poly(p, 'mf').side(p[0], p[1], cm(a), i, N).side(p[5], p[0], cm(c), i, N).side(p[1], t(p[1]), cm(b), [0, c], N).side(p[3], p[2], cm(d), [a, 0], { no: 1, in: 1 }).side(p[4], p[3], cm(e), [0, c - e / 2], { no: 1, in: 1 }).fig(); }, a: S * b, u: CM3, tip: '手前の面を底面とみると、体積＝（手前の面の面積）×（奥行き）です。大きい直方体から小さい直方体をひいてもよい', st: [['手前の面の面積', `${c}*${a}-${e}*${d}=${S}`], ['奥行きをかけて', `${S}*${b}=${S * b}`]] };
}

/* ======================= 中1：おうぎ形 ======================= */
const SECA = [30, 36, 40, 45, 60, 72, 80, 90, 100, 108, 120, 135, 144, 150, 160, 200, 210, 216, 225, 240, 270, 300];
const secFig = (R, a, la, lr, f) => { const o = [0, 0], a0 = a > 180 ? 90 - a / 2 : 90 - a / 2, g = geo().sect(o, R, a0, a0 + a, 'mf').side(o, pol(o, R, a0), lr, pol(o, R, 90)); g.ang(o, pol(o, R, a0), pol(o, R, a0 + a), la, { big: a > 180 ? 1 : 0 }); if (f) f(g, o, a0); return g.fig(); };
const secL = (R, a) => new Q(2 * R * a, 360), secS = (R, a) => new Q(R * R * a, 360);
const TL = '弧の長さ＝2π×半径×（中心角÷360）', TS = 'おうぎ形の面積＝π×半径×半径×（中心角÷360）';
function mCir(r) {
  const R = r.int(2, 15), k = r.chance(0.5), dia = r.chance(0.3);
  return { q: `円の${k ? '面積' : '周の長さ'}を求めなさい。`, k: [k, R, dia], fig: () => cirFig(R, cm(dia ? 2 * R : R), dia), form: 'poly', a: piS(k ? R * R : 2 * R), u: k ? CM2 : 'cm', tip: k ? '円の面積＝π×半径×半径。3.14 のかわりに π を使います' : '円の周の長さ＝2π×半径。3.14 のかわりに π を使います', st: [...(dia ? [['半径', `${2 * R}÷2=${R}`]] : []), k ? ['π×半径×半径', `π*${R}^2=${piS(R * R)}`] : ['2π×半径', `2π*${R}=${piS(2 * R)}`]] };
}
function mArc(r) {
  const R = r.int(2, 18), a = r.pick(SECA), L = secL(R, a); if (L.d > 1) retry();
  return { q: 'おうぎ形の弧の長さを求めなさい。', k: [R, a], fig: () => secFig(R, a, a + DEG, cm(R)), form: 'poly', a: piS(L), u: 'cm', tip: TL, st: [['中心角÷360 を約分すると', `{${a}/360}={${new Q(a, 360).n}/${new Q(a, 360).d}}`, 1], ['公式にあてはめて', `2π*${R}*{${a}/360}=${piS(L)}`]] };
}
function mSec(r) {
  const R = r.int(2, 12), a = r.pick(SECA), S = secS(R, a); if (S.d > 2) retry();
  return { q: 'おうぎ形の面積を求めなさい。', k: [R, a], fig: () => secFig(R, a, a + DEG, cm(R)), form: 'poly', a: piS(S), u: CM2, tip: TS, st: [['中心角÷360 を約分すると', `{${a}/360}={${new Q(a, 360).n}/${new Q(a, 360).d}}`, 1], ['公式にあてはめて', `π*${R}^2*{${a}/360}=${piS(S)}`]] };
}
function mAngL(r) {
  const R = r.int(2, 18), a = r.pick(SECA), L = secL(R, a); if (L.d > 1) retry();
  return { q: `弧の長さが ${piS(L)}cm のおうぎ形です。中心角の大きさを求めなさい。`, k: [R, a], fig: () => secFig(R, a, 'x', cm(R)), a, u: DEG, tip: '中心角を x° として、弧の長さの公式にあてはめます。弧の長さが円周の何倍かを考えてもよい'.replace('x', H.v('x')), st: [['円の周の長さ', `2π*${R}=${piS(2 * R)}`], ['弧は円周の何倍か', `${piS(L)}÷${piS(2 * R)}={${new Q(a, 360).n}/${new Q(a, 360).d}}`], ['360°にかけて', `360*{${new Q(a, 360).n}/${new Q(a, 360).d}}=${a}`]] };
}
function mAngS(r) {
  const R = r.int(2, 12), a = r.pick(SECA), S = secS(R, a), f = new Q(a, 360); if (S.d > 1) retry();
  return { q: `面積が ${piS(S)}${CM2} のおうぎ形です。中心角の大きさを求めなさい。`, k: [R, a], fig: () => secFig(R, a, 'x', cm(R)), a, u: DEG, tip: '面積が、円全体の面積の何倍かを考えます。中心角も 360° の同じ倍になります', st: [['円の面積', `π*${R}^2=${piS(R * R)}`], ['おうぎ形は円の何倍か', `${piS(S)}÷${piS(R * R)}={${f.n}/${f.d}}`], ['360°にかけて', `360*{${f.n}/${f.d}}=${a}`]] };
}
const plusPi = (c, n) => `${piS(c)}+${n}`;
function mPeri(r) {
  const R = r.int(2, 15), a = r.pick(SECA), L = secL(R, a); if (L.d > 1) retry();
  return { q: 'おうぎ形のまわりの長さを求めなさい。', k: [R, a], fig: () => secFig(R, a, a + DEG, cm(R)), form: 'poly', a: plusPi(L, 2 * R), u: 'cm', tip: 'まわりの長さ＝弧の長さ＋半径2つ分。半径をたし忘れないようにします', st: [['弧の長さ', `2π*${R}*{${a}/360}=${piS(L)}`], ['半径2つ分', `${R}*2=${2 * R}`], ['たして', plusPi(L, 2 * R)]] };
}
function mSecL(r) {
  const R = r.int(3, 15), a = r.pick(SECA), L = secL(R, a), S = secS(R, a); if (L.d > 1 || S.d > 1) retry();
  return { q: `弧の長さが ${piS(L)}cm のおうぎ形です。面積を求めなさい。`, k: [R, a], fig: () => secFig(R, a, '', cm(R), (g, o) => g.text(pol(o, R, 90), piS(L) + 'cm', 0, -8)), form: 'poly', a: piS(S), u: CM2, tip: '中心角がわからなくても、おうぎ形の面積＝1/2×弧の長さ×半径 で求められます', st: [['1/2×弧の長さ×半径', `{1/2}*${piS(L)}*${R}=${piS(S)}`]] };
}
function mShade(r) {
  const k = r.pick([0, 1, 2]);
  if (k === 0) { const R = r.int(1, 8) * 2; // 正方形−四分円
    return { q: '正方形とおうぎ形を組み合わせた図です。色のついた部分の面積を求めなさい。', k: [k, R], fig: () => { const p = rectP(R, R); return geo().poly(p, 'mf').sect([0, 0], R, 0, 90, 'mw').side(p[1], p[2], cm(R), p[0]).fig(); }, form: 'poly', a: `${R * R}-${piS(R * R / 4)}`, u: CM2, tip: '正方形の面積から、中心角 90° のおうぎ形の面積をひきます', st: [['正方形', `${R}^2=${R * R}`], ['おうぎ形', `π*${R}^2*{90/360}=${piS(R * R / 4)}`], ['ひいて', `${R * R}-${piS(R * R / 4)}`]] }; }
  if (k === 1) { const R = r.int(1, 6) * 2, S = R * R / 2, h = R / 2; // 半円−中の円…大きい半円から、半径半分の円をひく
    return { q: '半円の中に円がぴったり入っています。色のついた部分の面積を求めなさい。', k: [k, R], fig: () => geo().sect([0, 0], R, 0, 180, 'mf').circ([0, h], h, 'mw').side([-R, 0], [R, 0], cm(2 * R), [0, 9]).fig(), form: 'poly', a: piS(S - h * h), u: CM2, tip: '半円の面積から円の面積をひきます。円の直径は、半円の半径と同じ長さです', st: [['半円', `π*${R}^2*{1/2}=${piS(S)}`], ['円の半径', `${R}÷2=${h}`, 1], ['円', `π*${h}^2=${piS(h * h)}`], ['ひいて', `${piS(S)}-${piS(h * h)}=${piS(S - h * h)}`]] }; }
  const q = r.int(2, 8), R = q + r.int(2, 7), a = r.pick([60, 72, 90, 120, 135, 144, 150]), A = secS(R, a), B = secS(q, a); if (A.d > 1 || B.d > 1 || q / R < 0.35) retry();
  return { q: '大小2つのおうぎ形を組み合わせた図です。色のついた部分の面積を求めなさい。', k: [k, q, R, a], fig: () => { const o = [0, 0], a0 = 90 - a / 2; return geo().sect(o, R, a0, a0 + a, 'mf').sect(o, q, a0, a0 + a, 'mw').ang(o, pol(o, q, a0), pol(o, q, a0 + a), a + DEG).side(o, pol(o, q, a0 + a), cm(q), pol(o, R, 90)).side(pol(o, q, a0), pol(o, R, a0), cm(R - q), pol(o, R, 90)).fig(); }, form: 'poly', a: piS(A.sub(B)), u: CM2, tip: '大きいおうぎ形から小さいおうぎ形をひきます。大きいおうぎ形の半径は、2つの長さの和です', st: [['大きい半径', `${q}+${R - q}=${R}`], ['大きいおうぎ形', `π*${R}^2*{${a}/360}=${piS(A)}`], ['小さいおうぎ形', `π*${q}^2*{${a}/360}=${piS(B)}`], ['ひいて', `${piS(A)}-${piS(B)}=${piS(A.sub(B))}`]] };
}

/* ======================= 中1：立体 ======================= */
const TRIP = [[3, 4, 5], [6, 8, 10], [5, 12, 13], [9, 12, 15], [8, 15, 17], [12, 16, 20], [15, 20, 25], [7, 24, 25], [10, 24, 26], [20, 21, 29]];
const legs = (r, l) => { const t = r.pick(l); return r.chance(0.5) ? t : [t[1], t[0], t[2]]; };
const TV3 = '錐体の体積＝1/3×底面積×高さ';
function mPriV(r) {
  if (r.chance(0.5)) return eBoxLike(r);
  return eTriP(r);
}
function eBoxLike(r) { const a = r.int(3, 9), h = r.int(4, 12); if (a === h) retry(); return { q: `底面が1辺 ${a}cm の正方形の正四角柱です。体積を求めなさい。`, k: ['q', a, h], fig: () => SOLID.box(a, a, h, cm(a), cm(a), cm(h)), a: a * a * h, u: CM3, tip: '角柱の体積＝底面積×高さ', st: [['底面積', `${a}^2=${a * a}`], ['底面積×高さ', `${a * a}*${h}=${a * a * h}`]] }; }
function mCylV(r) {
  const R = r.int(2, 10), h = r.int(3, 12);
  return { q: '円柱の体積を求めなさい。', k: [R, h], fig: () => SOLID.cyl(R, h, cm(R), cm(h)), form: 'poly', a: piS(R * R * h), u: CM3, tip: '円柱の体積＝底面積×高さ＝π×半径×半径×高さ', st: [['底面積', `π*${R}^2=${piS(R * R)}`], ['底面積×高さ', `${piS(R * R)}*${h}=${piS(R * R * h)}`]] };
}
function mPyrV(r) {
  const a = r.int(3, 12), h = r.int(3, 15), V = a * a * h / 3; if (!Number.isInteger(V)) retry();
  return { q: `高さが ${h}cm の正四角錐の体積を求めなさい。`, k: [a, h], fig: () => SOLID.pyr(a, h, cm(a), cm(h)), a: V, u: CM3, tip: TV3 + '。底面は正方形です', st: [['底面積', `${a}^2=${a * a}`], ['1/3×底面積×高さ', `{1/3}*${a * a}*${h}=${V}`]] };
}
function mConeV(r) {
  const R = r.int(2, 9), h = r.int(3, 15), V = R * R * h / 3; if (!Number.isInteger(V)) retry();
  return { q: '円錐の体積を求めなさい。', k: [R, h], fig: () => SOLID.cone(R, h, cm(R), cm(h)), form: 'poly', a: piS(V), u: CM3, tip: TV3 + '。底面は円です', st: [['底面積', `π*${R}^2=${piS(R * R)}`], ['1/3×底面積×高さ', `{1/3}*${piS(R * R)}*${h}=${piS(V)}`]] };
}
function mPriS(r) {
  if (r.chance(0.4)) { const a = r.int(3, 9), h = r.int(4, 12), S = 2 * a * a + 4 * a * h; if (a === h) retry();
    return { q: `底面が1辺 ${a}cm の正方形の正四角柱です。表面積を求めなさい。`, k: ['q', a, h], fig: () => SOLID.box(a, a, h, cm(a), cm(a), cm(h)), a: S, u: CM2, tip: '表面積＝底面積×2＋側面積。側面を広げると、横が底面のまわりの長さの長方形になります', st: [['底面積', `${a}^2=${a * a}`], ['側面積', `${h}*(${a}*4)=${4 * a * h}`], ['表面積', `${a * a}*2+${4 * a * h}=${S}`]] }; }
  const [a, b, c] = legs(r, TRIP.slice(0, 3)), h = r.int(4, 12), B = a * b / 2, L = h * (a + b + c);
  return { q: '三角柱の表面積を求めなさい。', k: [a, b, h], fig: () => SOLID.tri(a, b, h, cm(a), cm(b), cm(h), cm(c)), a: 2 * B + L, u: CM2, tip: '表面積＝底面積×2＋側面積。側面を広げると、横が底面のまわりの長さの長方形になります', st: [['底面積', `{1/2}*${a}*${b}=${B}`], ['側面積', `${h}*(${a}+${b}+${c})=${L}`], ['表面積', `${B}*2+${L}=${2 * B + L}`]] };
}
function mCylS(r) {
  const R = r.int(2, 9), h = r.int(3, 14), B = R * R, L = 2 * R * h;
  return { q: '円柱の表面積を求めなさい。', k: [R, h], fig: () => SOLID.cyl(R, h, cm(R), cm(h)), form: 'poly', a: piS(2 * B + L), u: CM2, tip: '表面積＝底面積×2＋側面積。側面を広げると、横が底面の円周の長さの長方形になります', st: [['底面積', `π*${R}^2=${piS(B)}`], ['側面積', `${h}*2π*${R}=${piS(L)}`], ['表面積', `${piS(B)}*2+${piS(L)}=${piS(2 * B + L)}`]] };
}
function mPyrS(r) {
  const a = r.int(3, 12), s = r.int(4, 14), S = a * a + 2 * a * s; if (s <= a / 2 + 1) retry();
  return { q: `側面の三角形の高さが ${s}cm の正四角錐の表面積を求めなさい。`, k: [a, s], fig: () => SOLID.pyr(a, s, cm(a), '', cm(s)), a: S, u: CM2, tip: '角錐の表面積＝底面積＋側面積。側面は、同じ三角形が4つです（底面は1つだけ）', st: [['底面積', `${a}^2=${a * a}`], ['側面積', `{1/2}*${a}*${s}*4=${2 * a * s}`], ['表面積', `${a * a}+${2 * a * s}=${S}`]] };
}
function mConeS(r) {
  const R = r.int(2, 8), l = R + r.int(1, 9);
  return { q: '円錐の表面積を求めなさい。', k: [R, l], fig: () => SOLID.cone(R, Math.sqrt(l * l - R * R), cm(R), '', cm(l)), form: 'poly', a: piS(R * R + R * l), u: CM2, tip: '側面はおうぎ形です。側面積＝1/2×弧の長さ×半径 で、弧の長さは底面の円周、半径は母線の長さです', st: [['底面積', `π*${R}^2=${piS(R * R)}`], ['側面の弧の長さ', `2π*${R}=${piS(2 * R)}`, 1], ['側面積', `{1/2}*${piS(2 * R)}*${l}=${piS(R * l)}`], ['表面積', `${piS(R * R)}+${piS(R * l)}=${piS(R * R + R * l)}`]] };
}
function mConeA(r) {
  const R = r.int(1, 9), l = R + r.int(1, 12), a = 360 * R / l; if (!Number.isInteger(a)) retry();
  return { q: '円錐の側面の展開図は、おうぎ形になります。その中心角を求めなさい。', k: [R, l], fig: () => SOLID.cone(R, Math.sqrt(l * l - R * R), cm(R), '', cm(l)), a, u: DEG, tip: 'おうぎ形の弧の長さは、底面の円周と等しくなります。中心角＝360°×（底面の半径÷母線）', st: [['底面の円周', `2π*${R}=${piS(2 * R)}`], ['母線を半径とする円の円周', `2π*${l}=${piS(2 * l)}`], ['中心角', `360*{${2 * R}π/${2 * l}π}=${a}`]] };
}
function mBall(r) {
  const R = r.int(1, 9), v = r.chance(0.5), V = new Q(4 * R ** 3, 3);
  return { q: `球の${v ? '体積' : '表面積'}を求めなさい。`, k: [v, R], fig: () => SOLID.ball(cm(R)), form: 'poly', a: v ? piS(V) : piS(4 * R * R), u: v ? CM3 : CM2, tip: v ? '球の体積＝4/3×π×（半径の3乗）' : '球の表面積＝4×π×（半径の2乗）', st: [v ? ['公式にあてはめて', `{4/3}*π*${R}^3=${piS(V)}`] : ['公式にあてはめて', `4π*${R}^2=${piS(4 * R * R)}`]] };
}
function mHalfB(r) {
  const R = r.int(1, 9), v = r.chance(0.5), V = new Q(2 * R ** 3, 3);
  return { q: `半球の${v ? '体積' : '表面積'}を求めなさい。`, k: [v, R], fig: () => SOLID.ball(cm(R), 1), form: 'poly', a: v ? piS(V) : piS(3 * R * R), u: v ? CM3 : CM2, tip: v ? '球の体積の半分です。球の体積＝4/3×π×（半径の3乗）' : '球の表面積の半分に、切り口の円の面積をたします', st: v ? [['球の体積の半分', `{4/3}*π*${R}^3*{1/2}=${piS(V)}`]] : [['曲面の部分', `4π*${R}^2*{1/2}=${piS(2 * R * R)}`], ['切り口の円', `π*${R}^2=${piS(R * R)}`], ['たして', `${piS(2 * R * R)}+${piS(R * R)}=${piS(3 * R * R)}`]] };
}

/* ======================= 中2：角 ======================= */
const AX = '∠x の大きさを求めなさい。', LM = `${'ℓ'}∥m のとき、`;
const again = (f, q) => (r) => { const o = f(r); return { ...o, q: q || AX }; };
function aVert(r) {
  const a = r.int(32, 90), b = r.int(32, 90), c = 180 - a - b, O = [0, 0]; if (c < 30) retry();
  return { q: '3つの直線が1点で交わっています。' + AX, k: [a, b], fig: () => { const g = geo(); [0, a, a + b].forEach(d => g.seg(pol(O, 8, d), pol(O, 8, d + 180))); return g.ang(O, pol(O, 8, 0), pol(O, 8, a), a + DEG).ang(O, pol(O, 8, 180 + a), pol(O, 8, 180 + a + b), b + DEG).ang(O, pol(O, 8, a + b), pol(O, 8, 180), 'x').fig(); }, a: c, u: DEG, tip: '対頂角は等しいので、わかっている角を x のとなりに移します。一直線の角は 180° です'.replace('x', H.v('x')), st: [['対頂角を移すと、一直線だから', `x+${a}+${b}=180`], ['', `x=180-${a}-${b}=${c}`]] };
}
/** 平行線と1本の直線。上の交点 P、下の交点 R */
function aPar(r) {
  const d = r.int(40, 140), k = r.pick([0, 1, 2]); if (Math.abs(d - 90) < 8) retry();
  return { q: LM + AX, k: [k, d], fig: () => { const h = 5, R = [0, 0], P = [h / Math.tan(rad(d)), h], U = pol(P, 3.4, d), W = pol(R, 3.4, d + 180), c = P[0] / 2, L = [c - 8, h], Lr = [c + 8, h], M = [c - 8, 0], Mr = [c + 8, 0], g = geo().seg(L, Lr).seg(M, Mr).seg(U, W).para(L, Lr, 0.12).para(M, Mr, 0.12).text(Lr, 'ℓ', 7).text(Mr, 'm', 7); // 同位角・錯角・同じがわの内角
    if (k === 0) g.ang(P, Lr, U, d + DEG).ang(R, Mr, P, 'x'); else if (k === 1) g.ang(P, L, R, d + DEG).ang(R, Mr, P, 'x'); else g.ang(P, L, R, d + DEG).ang(R, M, P, 'x'); return g.fig(); }, a: k === 2 ? 180 - d : d, u: DEG, tip: ['平行な2直線に1つの直線が交わると、同位角は等しくなります', '平行な2直線に1つの直線が交わると、錯角は等しくなります', '錯角は等しいので、錯角を移して一直線（180°）を作ります'][k], st: k === 2 ? [['錯角を移すと、一直線だから', `x+${d}=180`], ['', `x=180-${d}=${180 - d}`]] : [[k ? '錯角は等しいから' : '同位角は等しいから', `x=${d}`]] };
}
function aZig(r) {
  const a = r.int(25, 70), b = r.int(25, 70), k = r.chance(0.5); if (a + b < 60) retry();
  return { q: LM + AX, k: [k, a, b], fig: () => { const q = [0, 0], h = 4, P = pol(q, h / Math.sin(rad(a)), 180 - a), R = pol(q, h / Math.sin(rad(b)), 180 + b), x0 = Math.min(P[0], R[0]) - 2, x1 = Math.max(4, x0 + 13), L = [x0, h], Lr = [x1, h], M = [x0, -h], Mr = [x1, -h]; return geo().seg(L, Lr).seg(M, Mr).seg(P, q).seg(q, R).para(L, Lr, 0.86).para(M, Mr, 0.86).text(Lr, 'ℓ', 7).text(Mr, 'm', 7).ang(P, Lr, q, a + DEG).ang(R, Mr, q, k ? 'x' : b + DEG).ang(q, P, R, k ? a + b + DEG : 'x').fig(); }, a: k ? b : a + b, u: DEG, tip: '折れ曲がった点を通って、2直線に平行な直線をひきます。錯角が等しいことを2回使います', st: k ? [['平行線をひいて、錯角は等しいから', `${a}+x=${a + b}`], ['', `x=${a + b}-${a}=${b}`]] : [['平行線をひいて、錯角は等しいから', `x=${a}+${b}=${a + b}`]] };
}
const PN = (n) => (n <= 10 ? '三四五六七八九十'[n - 3] : n) + '角形';
const regFig = (n, f) => (n > 12 ? '' : (() => { const p = regP(n), g = geo().poly(p); if (f) f(g, p); return g.fig(); })());
function aSum(r) {
  const n = r.int(5, 20);
  return { q: `${PN(n)}の内角の和を求めなさい。`, k: [n], fig: n > 12 ? null : () => regFig(n, (g, p) => { for (let i = 2; i < n - 1; i++) g.seg(p[0], p[i], 'mh'); }), a: 180 * (n - 2), u: DEG, tip: 'n角形は、1つの頂点からひいた対角線で（n−2）個の三角形に分けられます。内角の和＝180°×（n−2）', st: [['三角形の数', `${n}-2=${n - 2}`, 1], ['内角の和', `180*(${n}-2)=${180 * (n - 2)}`]] };
}
function aReg(r) {
  const n = r.pick([5, 6, 8, 9, 10, 12, 15, 18, 20, 24]), k = r.chance(0.5), e = 360 / n;
  return { q: `正${PN(n)}の1つの${k ? '外角' : '内角'}の大きさを求めなさい。`, k: [k, n], fig: n > 12 ? null : () => regFig(n, (g, p) => { const m = Math.floor(n / 2) - 1, D = midP(p[0], p[1], 1.45); if (k) g.seg(p[1], D, 'mh').ang(p[1], D, p[2], 'x'); else g.ang(p[1], p[0], p[2], 'x'); }), a: k ? e : 180 - e, u: DEG, tip: k ? '多角形の外角の和は、いつも 360° です。正多角形の外角はすべて等しくなります' : '1つの外角を求めて 180° からひくと、内角がかんたんに求められます', st: [['1つの外角', `360÷${n}=${e}`], ...(k ? [] : [['内角は', `180-${e}=${180 - e}`]])] };
}
function aHow(r) {
  const k = r.pick([0, 1, 2]);
  if (k === 0) { const n = r.int(5, 20), S = 180 * (n - 2); return { q: `内角の和が ${S}° の多角形は何角形ですか。`, k: [k, n], a: n, u: '角形', tip: 'n角形の内角の和は 180°×（n−2）です', st: [['方程式は', `180*(x-2)=${S}`], ['両辺を180でわって', `x-2=${S / 180}`], ['', `x=${n}`]] }; }
  const n = r.pick([5, 6, 8, 9, 10, 12, 15, 18, 20, 24, 30, 36]), e = 360 / n;
  return { q: `1つの${k === 1 ? '外角' : '内角'}が ${k === 1 ? e : 180 - e}° の正多角形は正何角形ですか。`, k: [k, n], a: n, u: '角形', tip: '多角形の外角の和は、いつも 360° です', st: [...(k === 1 ? [] : [['1つの外角', `180-${180 - e}=${e}`]]), ['外角の和は360°だから', `360÷${e}=${n}`]] };
}
/** ブーメラン形 */
function aBoom(r) {
  const a = r.int(28, 60), b = r.int(20, 45), c = r.int(20, 45), x = a + b + c, k = r.chance(0.6); if (x > 150 || x < 85) retry();
  return { q: AX, k: [k, a, b, c], fig: () => { const A = [0, 0], t = 90 + (b - c) / 2, B = pol(A, 10, -t - 0), dB = -t, dC = dB + a; const Bp = pol(A, 10, dB); // B から見た A の向きに b、C も同じように
      const eB = dB + 180 - b, eC0 = dC + 180 + c, C = (() => { // A から出る dC の半直線上で、D が A の内がわにくる長さ 10
        return pol(A, 10, dC); })(), u = [Math.cos(rad(eB)), Math.sin(rad(eB))], v = [Math.cos(rad(eC0)), Math.sin(rad(eC0))], D0 = u[0] * v[1] - u[1] * v[0], s = ((C[0] - Bp[0]) * v[1] - (C[1] - Bp[1]) * v[0]) / D0, D = [Bp[0] + u[0] * s, Bp[1] + u[1] * s];
      return geo().poly([A, Bp, D, C], 'mf').ang(A, Bp, C, k ? a + DEG : 'x').ang(Bp, A, D, b + DEG).ang(C, D, A, c + DEG).ang(D, Bp, C, k ? 'x' : x + DEG).fig(); }, a: k ? x : a, u: DEG, tip: 'へこんだ所の辺をのばして2つの三角形に分け、外角の性質を2回使います。∠x は、ほかの3つの角の和になります'.replace('∠x', k ? '∠x'.replace('x', H.v('x')) : 'へこんだ所の角'), st: k ? [['外角の性質を2回使って', `x=${a}+${b}+${c}=${x}`]] : [['外角の性質を2回使って', `x+${b}+${c}=${x}`], ['', `x=${x}-${b}-${c}=${a}`]] };
}
/** 平行四辺形 ABCD の中の二等辺三角形 ABE */
function aParIso(r) {
  const d = r.int(50, 78), k = r.chance(0.5);
  return { q: `平行四辺形 ABCD で、AB＝AE です。${AX}`, k: [k, d], fig: () => { const w = 7, B = [0, 0], A = pol(B, w, d), E = [2 * A[0], 0], l = Math.max(E[0] + 2.5, 10), C = [l, 0], D = [A[0] + l, A[1]], c = [l * 0.6, A[1] / 2]; return geo().poly([A, B, C, D]).seg(A, E).tick(A, B).tick(A, E).name(A, c, 'A').name(B, c, 'B').name(C, c, 'C').name(D, c, 'D').name(E, A, 'E').ang(D, A, C, d + DEG).ang(A, k ? B : E, k ? E : D, 'x').fig(); }, a: k ? 180 - 2 * d : d, u: DEG, tip: '平行四辺形の向かい合う角は等しく、二等辺三角形の底角も等しくなります', st: k ? [['向かい合う角だから ∠B', `${d}`], ['∠AEB＝∠B なので', `x=180-${d}*2=${180 - 2 * d}`]] : [['向かい合う角だから ∠B', `${d}`], ['二等辺三角形だから ∠AEB', `${d}`], ['AD∥BC で錯角は等しいから', `x=${d}`]] };
}
/** 星形（先の5つの角の和は180°）。円周上に点をとると、先の角は弧の半分になる */
function aStar(r) {
  const v = [0, 0, 0, 0].map(() => r.int(25, 46)), x = 180 - v.reduce((s, a) => s + a, 0); if (x < 24 || x > 50) retry();
  return { q: '星形の図形です。' + AX, k: v, fig: () => { const all = [...v, x], p = []; let d = 90; // 頂点 i の角は、弧 (i+2, i+3) の半分
      const arc = [0, 1, 2, 3, 4].map(i => 2 * all[(i + 3) % 5]); for (let i = 0; i < 5; i++) { p.push(pol([0, 0], 10, d)); d += arc[i]; } const g = geo(); for (let i = 0; i < 5; i++) g.seg(p[i], p[(i + 2) % 5]); all.forEach((a, i) => g.ang(p[i], p[(i + 2) % 5], p[(i + 3) % 5], i === 4 ? 'x' : a + DEG, { out: 1 })); return g.fig(); }, a: x, u: DEG, tip: '外角の性質で角を1つの三角形に集めると、星形の先の5つの角の和は 180° になります', st: [['5つの角の和は180°だから', `x+${v.join('+')}=180`], ['', `x=180-${v.reduce((s, a) => s + a, 0)}=${x}`]] };
}

/* ======================= 中3：相似 ======================= */
const RAT = [[1, 2], [2, 3], [3, 4], [3, 5], [2, 5], [4, 5], [1, 3]];
const XL = 'x の値を求めなさい。';
/** 比例式 a:b＝c:x の解き方 */
const propX = (l, a, b, c, x) => [[l, `${a}:${b}=${c}:x`], ['内側どうし・外側どうしの積は等しいから', `${a === 1 ? '' : a}x=${b}*${c}`], ['', `x=${x}`]];
const twoTri = (P, Qq, B, ls, k) => { const p = triSAS(P[0], P[1], B), q = triSAS(Qq[0], Qq[1], B), dx = Math.max(p[2][0], p[0][0]) + Math.max(P[1], Qq[1]) * 0.5, m = q.map(t => [t[0] + dx, t[1]]), g = geo().poly(p).poly(m); [[p, 'ABC', 0], [m, 'DEF', 2]].forEach(([t, s, i]) => { const c = meanP(t); t.forEach((v, j) => g.name(v, c, s[j], 8)); g.side(t[0], t[1], ls[i], t[2]).side(t[1], t[2], ls[i + 1], t[0]); }); return g.fig(); };
/** 2辺 AB、BC とその間の角 B */
const triSAS = (ab, bc, B) => [pol([0, 0], ab, B), [0, 0], [bc, 0]];
function sTri(r) {
  const [m, n] = r.pick(RAT), p = r.int(2, 6), q = r.int(2, 6), sw = r.chance(0.5), B = r.int(50, 75); if (p === q || p / q > 1.8 || q / p > 1.8 || m * Math.min(p, q) < 2 || n / m > 2) retry();
  const [M, N] = sw ? [n, m] : [m, n];
  return { q: `△ABC∽△DEF のとき、${XL}`, k: [M * p, M * q, N * p, B], fig: () => twoTri([M * p, M * q], [N * p, N * q], B, [cm(M * p), cm(M * q), cm(N * p), 'xcm']), a: N * q, tip: '相似な図形では、対応する辺の長さの比がすべて等しくなります', st: propX('AB：DE＝BC：EF', M * p, N * p, M * q, N * q) };
}
/** DE∥BC。kind 0：DE か BC / 1：AD：DB＝AE：EC */
function sPar(r) {
  const [m, n] = r.pick(RAT), u = r.int(2, 5), v = r.int(2, 5), k = r.chance(0.5), B = r.int(50, 72); if (u / v > 1.7 || v / u > 1.7) retry();
  const AB = n * u, AD = m * u, BC = n * v, DE = m * v; if (AB > 22 || BC > 22 || Math.max(AB, BC) / Math.min(AD, AB - AD, DE) > 6) retry();
  if (!k) return { q: `DE∥BC のとき、${XL}`, k: [k, AD, AB - AD, DE, B], fig: () => { const [A, b, C] = triSAS(AB, BC, B), D = midP(A, b, m / n), E = midP(A, C, m / n), g = geo().poly([A, b, C]).seg(D, E), c = meanP([A, b, C]); return g.name(A, c, 'A').name(b, c, 'B').name(C, c, 'C').name(D, E, 'D').name(E, D, 'E').side(A, D, cm(AD), C).side(D, b, cm(AB - AD), C).side(D, E, cm(DE), A).side(b, C, 'xcm', A).fig(); }, a: BC, tip: 'DE∥BC なので △ADE∽△ABC です。AB の長さは AD＋DB です', st: [['ABの長さ', `${AD}+${AB - AD}=${AB}`], ...propX('AD：AB＝DE：BC', AD, AB, DE, BC)] };
  const AE = m * v, EC = (n - m) * v; if (Math.max(AE, EC) / Math.min(AE, EC) > 3) retry();
  return { q: `DE∥BC のとき、${XL}`, k: [k, AD, AB - AD, AE], fig: () => { const t = 58, A = [0, 0], b = pol(A, AB, 180 + 90 - t / 2), C = pol(A, AE + EC, 270 + t / 2), D = midP(A, b, m / n), E = midP(A, C, m / n), c = meanP([A, b, C]); return geo().poly([A, b, C]).seg(D, E).name(A, c, 'A').name(b, c, 'B').name(C, c, 'C').name(D, E, 'D').name(E, D, 'E').side(A, D, cm(AD), C, { t: 0.42 }).side(D, b, cm(AB - AD), C).side(A, E, cm(AE), b, { t: 0.42 }).side(E, C, 'xcm', b).fig(); }, a: EC, tip: 'DE∥BC のとき、AD：DB＝AE：EC です', st: propX('AD：DB＝AE：EC', AD, AB - AD, AE, EC) };
}
function sHour(r) {
  const [m, n] = r.pick(RAT), u = r.int(2, 5), v = r.int(2, 5), k = r.chance(0.5), AB = m * u, CD = n * u, AO = m * v, OD = n * v; if (u / v > 1.6 || v / u > 1.6 || n / m > 2 || Math.min(AB, CD) < 0.45 * (AO + OD)) retry();
  return { q: `AB∥CD のとき、${XL}`, k: [k, AB, CD, AO], fig: () => { const O = [0, 0], t = 52, A = pol(O, AO, 180 - t), D = pol(O, OD, -t), B = [A[0] + AB, A[1]], C = [D[0] - CD, D[1]]; return geo().poly([A, B, O]).poly([O, C, D]).name(A, O, 'A').name(B, O, 'B').name(C, O, 'C').name(D, O, 'D').near(O, 'O', 9).side(A, B, cm(AB), O).side(C, D, k ? cm(CD) : 'xcm', O).side(A, O, cm(AO), B).side(O, D, k ? 'xcm' : cm(OD), C).fig(); }, a: k ? OD : CD, tip: 'AB∥CD なので △OAB∽△ODC です。O をはさんで向かい合う辺が対応します', st: k ? propX('AB：DC＝OA：OD', AB, CD, AO, OD) : propX('OA：OD＝AB：DC', AO, OD, AB, CD) };
}
/** 平行な3直線と線分の比 */
function sThree(r) {
  const [m, n] = r.pick([[1, 2], [2, 3], [3, 4], [3, 5], [4, 5], [3, 2], [4, 3], [2, 1]]), u = r.int(2, 5), v = u + r.int(1, 3), a = m * u, b = n * u, c = m * v, x = n * v; if (Math.max(a + b, c + x) > 40 || (c + x) / (a + b) > 1.6) retry();
  return { q: `3つの直線 ℓ、m、n が平行のとき、${XL}`, k: [a, b, c], fig: () => { const H0 = (a + b) * 0.97, y = [H0, H0 * n / (m + n), 0], s1 = Math.sqrt((a + b) ** 2 - H0 * H0), s2 = Math.sqrt((c + x) ** 2 - H0 * H0), p = (yy) => [s1 * yy / H0, yy], w = H0 * 0.75, q = (yy) => [s1 + w + s2 * (H0 - yy) / H0, yy], xl = -H0 * 0.18, xr = s1 + w + s2 + H0 * 0.22, g = geo(); y.forEach((yy, i) => g.seg([xl, yy], [xr, yy]).text([xr, yy], 'ℓmn'[i], 6)); return g.seg(p(H0), p(0)).seg(q(H0), q(0)).side(p(y[0]), p(y[1]), cm(a), [99, 0]).side(p(y[1]), p(0), cm(b), [99, 0]).side(q(y[0]), q(y[1]), cm(c), [-99, 0]).side(q(y[1]), q(0), 'xcm', [-99, 0]).fig(); }, a: x, tip: '平行な3つの直線は、交わる直線をどれも同じ比に分けます', st: propX('上：下の比が等しいから', a, b, c, x) };
}
function sMid(r) {
  const h = r.int(3, 15), k = r.chance(0.5), B = r.int(48, 76), C = r.int(48, 76), a = 2 * h;
  return { q: `M、N が辺 AB、AC の中点のとき、${XL}`, k: [k, h, B, C], fig: () => { const [A, b, c] = triBC(B, C, a), M = midP(A, b), N = midP(A, c), o = meanP([A, b, c]); return geo().poly([A, b, c]).seg(M, N).tick(A, M).tick(M, b).tick(A, N, 2).tick(N, c, 2).name(A, o, 'A').name(b, o, 'B').name(c, o, 'C').name(M, N, 'M', 10).name(N, M, 'N', 10).side(M, N, k ? cm(h) : 'xcm', [0, -99]).side(b, c, k ? 'xcm' : cm(a), A).fig(); }, a: k ? a : h, tip: '中点連結定理：2つの辺の中点を結ぶ線分は、残りの辺に平行で、長さは半分になります', st: k ? [['BC＝2MN だから', `x=2*${h}=${a}`]] : [['MN＝1/2 BC だから', `x={1/2}*${a}=${h}`]] };
}
function sArea(r) {
  const [m, n] = r.pick(RAT.slice(0, 4)), t = r.int(2, 6), sw = r.chance(0.4), [M, N] = sw ? [n, m] : [m, n], w = r.pick([1, 2, 3]), p = M * w, q = N * w, S = M * M * t, x = N * N * t;
  return { q: `△ABC∽△DEF で、△ABC の面積は ${S}${CM2} です。△DEF の面積を求めなさい。`, k: [p, q, S], fig: () => twoTri([p * 0.9, p], [q * 0.9, q], 62, ['', cm(p), '', cm(q)]), a: x, u: CM2, tip: '相似比が a：b のとき、面積の比は a²：b² になります', st: [['相似比', w === 1 ? `${p}:${q}` : `${p}:${q}=${M}:${N}`], ['面積の比', `${M}^2:${N}^2=${M * M}:${N * N}`], ['比例式は', `${M * M}:${N * N}=${S}:x`], ['', `x=${S}*${N * N}÷${M * M}=${x}`]] };
}
function sVol(r) {
  const [m, n] = r.pick(RAT.slice(0, 5)), t = r.int(1, 5), sw = r.chance(0.4), [M, N] = sw ? [n, m] : [m, n], w = r.pick([1, 2, 3]), S = M ** 3 * t, x = N ** 3 * t;
  return { q: `2つの円柱 P、Q は相似で、P の体積は ${S}${CM3} です。Q の体積を求めなさい。`, k: [M * w, N * w, S], fig: () => { const g = geo(), k = 10 / (Math.max(M, N)); let x0 = 0; [[M, 'P'], [N, 'Q']].forEach(([z, s]) => { const R = z * k * 0.34, h = z * k * 0.75, c = x0 + R; g.earc([c, 0], R, R * 0.3, 0, 180, 'mh').earc([c, 0], R, R * 0.3, 180, 360).seg([c - R, 0], [c - R, h]).seg([c + R, 0], [c + R, h]).ell([c, h], R, R * 0.3).side([c + R, 0], [c + R, h], cm(z * w), [c, 0], { no: 1 }).text([c, h * 0.45], s, 0, 0, 'mn'); x0 += 2 * R + 6; }); return g.fig(); }, a: x, u: CM3, tip: '相似比が a：b のとき、体積の比は a³：b³ になります', st: [['相似比', w === 1 ? `${M}:${N}` : `${M * w}:${N * w}=${M}:${N}`], ['体積の比', `${M}^3:${N}^3=${M ** 3}:${N ** 3}`], ['比例式は', `${M ** 3}:${N ** 3}=${S}:x`], ['', `x=${S}*${N ** 3}÷${M ** 3}=${x}`]] };
}
/** 平行四辺形 ABCD の辺 AD 上の点 E。BE と AC の交点 F */
function sParE(r) {
  const [m, n] = r.pick([[1, 2], [2, 3], [3, 4], [3, 5], [4, 5], [2, 5], [1, 3]]), u = r.int(2, 7), t = r.int(2, 7), AE = m * u, BC = n * u, AF = m * t, x = n * t, h2 = (AF + x) ** 2 - (0.72 * BC) ** 2; if (h2 <= 0 || Math.sqrt(h2) / BC < 0.45 || Math.sqrt(h2) / BC > 0.95 || AE / Math.sqrt(h2) < 0.5) retry();
  return { q: `平行四辺形 ABCD で、${XL}`, k: [AE, BC, AF], fig: () => { const B = [0, 0], C = [BC, 0], A = [0.28 * BC, Math.sqrt(h2)], D = [A[0] + BC, A[1]], E = [A[0] + AE, A[1]], F = midP(A, C, m / (m + n)), c = [D[0] / 2, A[1] / 2]; return geo().poly([A, B, C, D]).seg(B, E).seg(A, C).name(A, c, 'A').name(B, c, 'B').name(C, c, 'C').name(D, c, 'D').name(E, B, 'E').near(F, 'F', 9).side(A, E, cm(AE), B).side(B, C, cm(BC), A).side(A, F, cm(AF), [99, 99], { in: 1 }).side(F, C, 'xcm', [99, 99], { in: 1 }).fig(); }, a: x, tip: 'AD∥BC なので △AEF∽△CBF です', st: propX('AE：CB＝AF：CF', AE, BC, AF, x) };
}

/* ======================= 中3：円周角 ======================= */
const O_ = [0, 0], cp = (d) => pol(O_, 10, d);
const TC = '1つの弧に対する円周角は、中心角の半分です';
const circ = (o) => { const g = geo().circ(O_, 10); if (o) g.dot(O_).near(O_, 'O'); return g; };
const nmC = (g, l) => { l.forEach(([d, s]) => g.name(cp(d), O_, s, 8)); return g; };
/** 中心角 c の弧 BC（下がわ）と、弧の上の点 A。big＝中心角が180°より大きい */
function cBase(r) {
  const x = r.int(25, 115), c = 2 * x, k = r.chance(0.5), d = r.int(-18, 18), big = c > 180; if (Math.abs(c - 180) < 14 || (big && Math.abs(d) > 8)) retry();
  return { q: AX, k: [k, x, d], fig: () => { const B = cp(270 - x), C = cp(270 + x), A = cp(90 + d), g = circ(1).poly([O_, B]).seg(O_, C).seg(A, B).seg(A, C); nmC(g, [[90 + d, 'A'], [270 - x, 'B'], [270 + x, 'C']]); return g.ang(A, B, C, k ? 'x' : x + DEG).ang(O_, B, C, k ? c + DEG : 'x', { big }).fig(); }, a: k ? x : c, u: DEG, tip: TC, st: k ? [['円周角は中心角の半分だから', `x=${c}÷2=${x}`]] : [['中心角は円周角の2倍だから', `x=${x}*2=${c}`]] };
}
const cCent = (r) => { for (;;) { const o = cBase(r); if (o.k[0]) return o; } };
const cInsc = (r) => { for (;;) { const o = cBase(r); if (!o.k[0]) return o; } };
function cSame(r) {
  const x = r.int(28, 65), a = r.int(105, 125), d = r.int(50, 72), y = r.int(20, 45), two2 = false; // A(a°)、D(d°) は上、B、C は下
  return { q: AX, k: [x, a, d], fig: () => { const A = cp(a), D = cp(d), B = cp(270 - x), C = cp(270 + x), g = circ().seg(A, B).seg(A, C).seg(D, B).seg(D, C); return nmC(g, [[a, 'A'], [d, 'D'], [270 - x, 'B'], [270 + x, 'C']]).ang(A, B, C, x + DEG).ang(D, B, C, 'x').fig(); }, a: x, u: DEG, tip: '同じ弧に対する円周角は、どこにとっても等しくなります', st: [['弧BCに対する円周角だから', `x=${x}`]] };
}
function cHalf(r) {
  const b = r.int(25, 65), x = 90 - b; if (b === 45) retry();
  return { q: `BC が円 O の直径のとき、${AX}`, k: [b], fig: () => { const A = cp(2 * b), B = cp(180), C = cp(0), g = circ(1).poly([A, B, C]); return nmC(g, [[2 * b, 'A'], [180, 'B'], [0, 'C']]).ang(B, C, A, b + DEG).ang(C, A, B, 'x').fig(); }, a: x, u: DEG, tip: '半円の弧（直径）に対する円周角は 90° です', st: [['直径に対する円周角 ∠BAC', '90'], ['三角形の内角の和は180°だから', `x=180-90-${b}=${x}`]] };
}
function cIso(r) {
  const t = r.int(18, 62), x = 90 - t, d = r.int(-15, 15), k = r.chance(0.5); if (t === 45) retry();
  return { q: AX, k: [k, t, d], fig: () => { const B = cp(270 - x), C = cp(270 + x), A = cp(90 + d), g = circ(1).poly([O_, B, C]).seg(A, B).seg(A, C); return nmC(g, [[90 + d, 'A'], [270 - x, 'B'], [270 + x, 'C']]).ang(B, O_, C, k ? t + DEG : 'x').ang(A, B, C, k ? 'x' : x + DEG).fig(); }, a: k ? x : t, u: DEG, tip: 'OB＝OC（半径）なので、△OBC は二等辺三角形です。中心角を求めてから円周角を考えます', st: k ? [['中心角 ∠BOC', `180-${t}*2=${2 * x}`], ['円周角は中心角の半分だから', `x=${2 * x}÷2=${x}`]] : [['中心角 ∠BOC', `${x}*2=${2 * x}`], ['二等辺三角形だから', `x=(180-${2 * x})÷2=${t}`]] };
}
/** 弧の長さと円周角 */
function cArc(r) {
  const n = r.pick([2, 3]), a = r.int(16, n === 2 ? 32 : 24), l = r.int(2, 5), k = r.chance(0.5), b = n * a;
  return { q: `弧AB＝${l}cm、弧CD＝${l * n}cm のとき、${AX}`, k: [k, a, n, l], fig: () => { const A = 190, B = A + 2 * a, C = B + 16, D = C + 2 * b, P = cp(118), Qq = cp(66), g = circ().seg(P, cp(A)).seg(P, cp(B)).seg(Qq, cp(C)).seg(Qq, cp(D)); return nmC(g, [[A, 'A'], [B, 'B'], [C, 'C'], [D, 'D']]).ang(P, cp(A), cp(B), k ? a + DEG : 'x').ang(Qq, cp(C), cp(D), k ? 'x' : b + DEG).fig(); }, a: k ? b : a, u: DEG, tip: '1つの円で、円周角の大きさは弧の長さに比例します', st: [['弧CDは弧ABの何倍か', `${l * n}÷${l}=${n}`], k ? ['円周角も同じ倍だから', `x=${a}*${n}=${b}`] : ['円周角は1/' + n + 'だから', `x=${b}÷${n}=${a}`]] };
}
/** 2本の弦の交点の角 */
function cCross(r) {
  const a = r.int(25, 55), b = r.int(22, 50), x = a + b, k = r.chance(0.6), g0 = 360 - 2 * a - 2 * b; if (x < 66 || x > 105 || x === 90 || a < 30 || b < 28) retry();
  return { q: AX, k: [k, a, b], fig: () => { // 弧BC＝2a、弧AD＝2b。A 上左、B 下左、C 下右、D 上右
      const B = 270 - a, C = 270 + a, A = 90 + b, D = 90 - b, p = [A, B, C, D].map(cp), cr = (() => { const [P, , R] = p, [, S, , T] = p, d1 = [R[0] - P[0], R[1] - P[1]], d2 = [T[0] - S[0], T[1] - S[1]], z = d1[0] * d2[1] - d1[1] * d2[0], s = ((S[0] - P[0]) * d2[1] - (S[1] - P[1]) * d2[0]) / z; return [P[0] + d1[0] * s, P[1] + d1[1] * s]; })();
      const g = circ().seg(p[0], p[2]).seg(p[1], p[3]).seg(p[0], p[1]).seg(p[3], p[2]); return nmC(g, [[A, 'A'], [B, 'B'], [C, 'C'], [D, 'D']]).near(cr, 'E', 9).ang(p[3], p[1], p[2], a + DEG).ang(p[1], p[0], p[3], k ? b + DEG : 'x').ang(cr, p[1], p[2], k ? 'x' : x + DEG).fig(); }, a: k ? x : b, u: DEG, tip: '弧BC に対する円周角 ∠BAC は ∠BDC と等しくなります。△ABE の外角の性質を使います', st: [['弧BCに対する円周角 ∠BAC', `${a}`], ...(k ? [['△ABEの外角だから', `x=${a}+${b}=${x}`]] : [['△ABEの外角だから', `${a}+x=${x}`], ['', `x=${x}-${a}=${b}`]])] };
}
/** 半径 OA をひいて考える */
function cOA(r) {
  const b = r.int(30, 50), c = r.int(30, 50), x = 2 * (b + c), k = r.chance(0.6); if (x > 164 || b === c) retry();
  return { q: AX, k: [k, b, c], fig: () => { const A = 90, B = 90 + 180 - 2 * b, C = 90 - 180 + 2 * c, g = circ(1).seg(cp(A), cp(B)).seg(cp(A), cp(C)).seg(O_, cp(B)).seg(O_, cp(C)); return nmC(g, [[A, 'A'], [B, 'B'], [C, 'C']]).ang(cp(B), cp(A), O_, b + DEG).ang(cp(C), cp(A), O_, c + DEG).ang(k ? O_ : cp(A), cp(B), cp(C), 'x').fig(); }, a: k ? x : b + c, u: DEG, tip: '半径 OA をひくと、△OAB と △OAC は二等辺三角形になります', st: [['∠OAB＝∠OBA', `${b}`], ['∠OAC＝∠OCA', `${c}`], [k ? '∠BAC' : '合わせて', `${k ? '' : 'x='}${b}+${c}=${b + c}`], ...(k ? [['中心角は円周角の2倍だから', `x=${b + c}*2=${x}`]] : [])] };
}
/** 円外の点 P からひいた2本の接線 */
function cTan(r) {
  const p = r.int(18, 42) * 2, c = 180 - p, x = c / 2, d = r.int(-14, 14);
  return { q: `PA、PB が円 O の接線のとき、${AX}`, k: [p, d], fig: () => { const A = 180 - x, B = 180 + x, P = [-10 / Math.cos(rad(x)), 0], C = d, g = circ(1).seg(P, cp(A)).seg(P, cp(B)).seg(O_, cp(A), 'mh').seg(O_, cp(B), 'mh').seg(cp(C), cp(A)).seg(cp(C), cp(B)); return nmC(g, [[A, 'A'], [B, 'B'], [C, 'C']]).name(P, O_, 'P', 8).right(cp(A), P, O_).right(cp(B), P, O_).ang(P, cp(A), cp(B), p + DEG).ang(cp(C), cp(A), cp(B), 'x').fig(); }, a: x, u: DEG, tip: '接線は、接点を通る半径に垂直です。四角形 PAOB の内角の和から、中心角を求めます', st: [['中心角 ∠AOB', `360-90-90-${p}=${c}`], ['円周角は中心角の半分だから', `x=${c}÷2=${x}`]] };
}

/* ======================= 中3：三平方の定理 ======================= */
const TP = '三平方の定理：直角三角形で、直角をはさむ2辺の2乗の和は、斜辺の2乗に等しい';
/** 直角三角形。底辺 a、高さ b。ls＝[底辺, 高さ, 斜辺] */
const rtFig = (a, b, ls, f) => { const p = [[0, b], [0, 0], [a, 0]], g = geo().poly(p).right(p[1], p[0], p[2]); if (ls[0]) g.side(p[1], p[2], ls[0], p[0]); if (ls[1]) g.side(p[0], p[1], ls[1], p[2]); if (ls[2]) g.side(p[0], p[2], ls[2], p[1]); if (f) f(g, p); return g.fig(); };
/** x²＝n から x を求める行 */
const sqEnd = (n) => { const [s, t] = sqf(n); return [...(t === 1 || s === 1 ? [] : [['', `x=√${n}`, 1]]), ['x＞0 だから', `x=${rtS(1, n)}`]]; };
function pHyp(r) {
  const root = r.chance(0.5), [a, b] = root ? [r.int(1, 9), r.int(1, 9)] : legs(r, TRIP), n = a * a + b * b; flat(a, b, 3.5); if (root && sqf(n)[1] === 1) retry();
  return { q: XL, k: [a, b], fig: () => rtFig(a, b, [cm(a), cm(b), 'xcm']), form: 'rad', a: rtS(1, n), tip: TP, st: [['斜辺が x だから', `x^2=${a}^2+${b}^2`], ['', `x^2=${n}`], ...sqEnd(n)] };
}
function pLeg(r) {
  const root = r.chance(0.5); let a, c, n;
  if (root) { a = r.int(1, 10); c = a + r.int(1, 6); n = c * c - a * a; if (sqf(n)[1] === 1) retry(); } else { const t = legs(r, TRIP); a = t[0]; c = t[2]; n = t[1] * t[1]; }
  flat(a, Math.sqrt(n), 3.5);
  return { q: XL, k: [a, c], fig: () => rtFig(a, Math.sqrt(n), [cm(a), 'xcm', cm(c)]), form: 'rad', a: rtS(1, n), tip: TP + '。斜辺は、直角の向かい側のいちばん長い辺です', st: [['斜辺が ' + c + 'cm だから', `x^2+${a}^2=${c}^2`], ['', `x^2=${c * c}-${a * a}=${n}`], ...sqEnd(n)] };
}
function p45(r) {
  const a = r.int(2, 12), k = r.chance(0.5);
  return { q: XL, k: [k, a], fig: () => rtFig(a, a, [k ? cm(a) : 'xcm', '', k ? 'xcm' : `${rtS(a, 2)}cm`], (g, p) => g.ang(p[2], p[0], p[1], '45°')), form: 'rad', a: k ? rtS(a, 2) : a, tip: '45°・45°・90° の直角三角形の3辺の比は 1：1：√2 です', st: k ? [['斜辺は、ほかの辺の√2倍だから', `x=${a}*√2=${rtS(a, 2)}`]] : [['1：√2＝x：斜辺 だから', `x=${rtS(a, 2)}÷√2=${a}`]] };
}
function p60(r) {
  const a = r.int(2, 10), k = r.pick([0, 1, 2, 3]), h = rtS(a, 3), up = [[cm(a), '', 'xcm', 2 * a], [cm(a), 'xcm', '', h], ['xcm', '', cm(2 * a), a], ['', 'xcm', cm(2 * a), h]][k];
  const st = [[['60°をはさむ短い辺の2倍だから', `x=${a}*2=${2 * a}`]], [['短い辺の√3倍だから', `x=${a}*√3=${h}`]], [['斜辺の半分だから', `x=${2 * a}÷2=${a}`]], [['短い辺は斜辺の半分', `${2 * a}÷2=${a}`], ['短い辺の√3倍だから', `x=${a}*√3=${h}`]]][k];
  return { q: XL, k: [k, a], fig: () => rtFig(a, a * Math.sqrt(3), up.slice(0, 3), (g, p) => g.ang(p[2], p[0], p[1], '60°')), form: 'rad', a: up[3], tip: '30°・60°・90° の直角三角形の3辺の比は 1：2：√3 です。いちばん短い辺が 1、斜辺が 2 にあたります', st };
}
function pDiag(r) {
  const sq = r.chance(0.25), root = r.chance(0.6), [a, b] = sq ? (() => { const t = r.int(2, 12); return [t, t]; })() : root ? [r.int(2, 12), r.int(2, 9)] : legs(r, TRIP), n = a * a + b * b; if (!sq && a === b) retry(); flat(a, b, 3);
  return { q: `${sq ? '正方形' : '長方形'}の対角線の長さを求めなさい。`, k: [a, b], fig: () => { const p = rectP(a, b); return geo().poly(p).seg(p[0], p[2]).right(p[1], p[0], p[2]).side(p[0], p[1], cm(b), p[2]).side(p[1], p[2], cm(a), p[0]).side(p[0], p[2], 'x', p[1]).fig(); }, form: 'rad', a: rtS(1, n), u: 'cm', tip: '対角線でできる直角三角形に、三平方の定理を使います', st: [['対角線を x cm とすると', `x^2=${a}^2+${b}^2`], ['', `x^2=${n}`], ...sqEnd(n)] };
}
/** 二等辺三角形・正三角形の面積 */
function pIsoA(r) {
  if (r.chance(0.35)) { const a = r.int(1, 8) * 2, h = a / 2;
    return { q: '正三角形の面積を求めなさい。', k: ['e', a], fig: () => { const [A, B, C] = triBC(60, 60, a), F = [h, 0]; return geo().poly([A, B, C], 'mf').seg(A, F, 'mh').right(F, A, C).tick(A, B, 1, 0.7).tick(A, C, 1, 0.7).tick(B, C, 1, 0.25).side(A, B, cm(a), C).fig(); }, form: 'rad', a: rtS(h * h, 3), u: CM2, tip: '頂点から垂線をひくと、30°・60°・90° の直角三角形が2つできます。高さを求めてから面積を計算します', st: [['底辺の半分', `${a}÷2=${h}`], ['高さ', `${h}*√3=${rtS(h, 3)}`], ['面積', `{1/2}*${a}*${rtS(h, 3)}=${rtS(h * h, 3)}`]] }; }
  const root = r.chance(0.5), h = r.int(2, 8), c = root ? h + r.int(1, 7) : 0, t = legs(r, TRIP.slice(0, 5)), H_ = root ? h : t[0], C_ = root ? c : t[2], n = C_ * C_ - H_ * H_, a = 2 * H_; if (root && sqf(n)[1] === 1) retry(); flat(a, Math.sqrt(n), 2.6);
  return { q: '二等辺三角形の面積を求めなさい。', k: ['i', a, C_], fig: () => { const A = [H_, Math.sqrt(n)], B = [0, 0], C = [a, 0], F = [H_, 0]; return geo().poly([A, B, C], 'mf').seg(A, F, 'mh').right(F, A, C).tick(A, B, 1, 0.72).tick(A, C, 1, 0.72).side(A, B, cm(C_), C).side(B, C, cm(a), A).fig(); }, form: 'rad', a: rtS(H_, n), u: CM2, tip: '頂点から底辺に垂線をひくと、底辺が2等分されます。三平方の定理で高さを求めます', st: [['底辺の半分', `${a}÷2=${H_}`], ['高さを x cm とすると', `x^2=${C_}^2-${H_}^2`], ['', `x^2=${n}`, 1], ['高さは', `x=${rtS(1, n)}`], ['面積', `{1/2}*${a}*${rtS(1, n)}=${rtS(H_, n)}`]] };
}
function pBox(r) {
  const cube = r.chance(0.15), a = r.int(2, 10), b = cube ? a : r.int(2, 8), c = cube ? a : r.int(2, 9), n = a * a + b * b + c * c; if (!cube && a === b && b === c) retry();
  return { q: `${cube ? '立方体' : '直方体'}の対角線（図の太い線）の長さを求めなさい。`, k: [a, b, c], fig: () => SOLID.box(a, b, c, cm(a), cm(b), cm(c), { diag: 1 }), form: 'rad', a: rtS(1, n), u: 'cm', tip: '底面の対角線を求めて、もう一度三平方の定理を使います。まとめると（縦の2乗）＋（横の2乗）＋（高さの2乗）になります', st: [['底面の対角線の2乗', `${a}^2+${b}^2=${a * a + b * b}`], ['対角線を x cm とすると', `x^2=${a * a + b * b}+${c}^2=${n}`], ...sqEnd(n)] };
}
function pChord(r) {
  const root = r.chance(0.5), t = legs(r, TRIP.slice(0, 5)), d = root ? r.int(1, 8) : t[0], R = root ? d + r.int(1, 6) : t[2], n = R * R - d * d, k = r.chance(0.65); if (root && sqf(n)[1] === 1) retry(); if (d / R < 0.25 || d / R > 0.85) retry();
  const w = Math.sqrt(n), ch = rtS(2, n), O = [0, 0], A = [-w, -d], B = [w, -d], F = [0, -d];
  return { q: k ? `半径 ${R}cm の円 O で、中心から弦 AB までの距離が ${d}cm です。弦 AB の長さを求めなさい。` : `半径 ${R}cm の円 O で、弦 AB の長さが ${ch}cm です。中心から弦 AB までの距離を求めなさい。`.replace(/√(\d+)/, (m, q) => H.sqrt(q)), k: [k, R, d], fig: () => { const g = geo().circ(O, R).dot(O).near(O, 'O').seg(A, B).seg(O, A).seg(O, F, 'mh').right(F, O, B).name(A, O, 'A').name(B, O, 'B').side(O, A, cm(R), [9 * R, -9 * R]); return (k ? g.side(O, F, cm(d), [-9, 0]) : g.side(O, F, 'x', [-9, 0]).side(A, B, ch + 'cm', O)).fig(); }, form: 'rad', a: k ? ch : d, u: 'cm', tip: '中心から弦にひいた垂線は、弦を2等分します。半径を斜辺とする直角三角形で考えます', st: k ? [['弦の半分を x cm とすると', `x^2=${R}^2-${d}^2`], ['', `x^2=${n}`, 1], ['弦の半分は', `x=${rtS(1, n)}`], ['弦の長さ', `${rtS(1, n)}*2=${ch}`]] : [['弦の半分', `${ch}÷2=${rtS(1, n)}`], ['距離を x cm とすると', `x^2=${R}^2-${n}=${d * d}`], ['x＞0 だから', `x=${d}`]] };
}
function pCone(r) {
  const root = r.chance(0.35), t = legs(r, TRIP.slice(0, 4)), R = root ? r.int(2, 6) : t[0], l = root ? R + r.int(1, 6) : t[2], n = l * l - R * R, [s, q] = sqf(n), V = new Q(R * R * s, 3); if (V.d > 1 || (root && q === 1) || R > 12) retry(); flat(2 * R, Math.sqrt(n), 3.2);
  const v = q === 1 ? piS(V) : `${V.n === 1 ? '' : V.n}√${q}π`;
  return { q: '円錐の体積を求めなさい。', k: [R, l], fig: () => SOLID.cone(R, Math.sqrt(n), cm(R), '', cm(l)), form: q === 1 ? 'poly' : 'rad', a: v, u: CM3, tip: '高さ・底面の半径・母線で直角三角形ができます。三平方の定理で高さを求めてから、体積を計算します', st: [['高さを x cm とすると', `x^2=${l}^2-${R}^2=${n}`], ['高さは', `x=${rtS(1, n)}`], ['体積', `{1/3}*π*${R}^2*${rtS(1, n)}=${v}`]] };
}
function pDist(r) {
  const x1 = r.int(-6, 6), y1 = r.int(-6, 6), x2 = r.int(-6, 6), y2 = r.int(-6, 6), a = Math.abs(x1 - x2), b = Math.abs(y1 - y2), n = a * a + b * b, s = (v) => String(v).replace('-', MINUS); if (a < 1 || b < 1 || n > 130 || a / b > 5 || b / a > 5) retry();
  const sub = (p, q) => `${p}-${q < 0 ? `(${q})` : q}=${p - q}`, [L, R_] = x1 < x2 ? [[x1, y1], [x2, y2]] : [[x2, y2], [x1, y1]], hi = Math.max(y1, y2), lo = Math.min(y1, y2);
  return { q: `2点 A(${s(x1)}, ${s(y1)})、B(${s(x2)}, ${s(y2)}) の間の距離を求めなさい。`, k: [x1, y1, x2, y2], fig: () => { const A = [x1, y1], B = [x2, y2], F = [x2, y1]; return geo().seg(A, B).seg(A, F, 'mh').seg(F, B, 'mh').right(F, A, B).dot(A).dot(B).name(A, B, 'A').name(B, A, 'B').fig(); }, form: 'rad', a: rtS(1, n), tip: 'x 座標の差と y 座標の差を2辺とする直角三角形を考えます'.replace(/[xy]/g, m => H.v(m)), st: [['x座標の差', `${Math.max(x1, x2)}-${Math.min(x1, x2) < 0 ? `(${Math.min(x1, x2)})` : Math.min(x1, x2)}=${a}`], ['y座標の差', `${hi}-${lo < 0 ? `(${lo})` : lo}=${b}`], ['距離の2乗', `${a}^2+${b}^2=${n}`], ['距離は正だから', `√${n}${sqf(n)[0] === 1 ? '' : '=' + rtS(1, n)}`]] };
}

/* ======================= 単元一覧（図形） ======================= */
const gu = (id, g, name, T) => ({ id, g, name, form: 'm-num', gen: mGen(Object.fromEntries([1, 2, 3].map(l => [l, T[l].map(x => x[1])]))), types: Object.fromEntries([1, 2, 3].map(l => [l, T[l].map(x => x[0])])) });
const GEOM_UNITS = [
  gu('0V', G_ELEM, '図形の角度', {
    1: [['一直線の角', eLine], ['三角形の角', gTri('あ')], ['二等辺三角形の角', gIso('あ')]],
    2: [['平行四辺形の角', gPara('あ')], ['四角形の角', gPoly('あ', [4])], ['三角形の外側の角', gExt('あ')]],
    3: [['五角形・六角形の角', gPoly('あ', [5, 6])], ['二等辺三角形の外側の角', eIsoExt]] }),
  gu('0W', G_ELEM, '面積（三角形・四角形）', {
    1: [['長方形・正方形', eRect], ['長方形の辺の長さ', eRectRev], ['平行四辺形', ePara]],
    2: [['三角形', eTriA], ['台形', eTrap], ['ひし形', eRhom]],
    3: [['L字の形', eL], ['三角形の高さ', eTriRev]] }),
  gu('0X', G_ELEM, '円の長さと面積', {
    1: [['円周の長さ', eCir], ['円の面積', eCirA]],
    2: [['円周から直径・半径', eCirRev], ['半円・4等分した円', eHalf]],
    3: [['色のついた部分の面積', eShade]] }),
  gu('0Y', G_ELEM, '立体の体積', {
    1: [['直方体', eBox], ['立方体', eCube]],
    2: [['三角柱', eTriP], ['円柱', eCylV], ['直方体の高さ', eBoxRev]],
    3: [['L字の立体', eLbox]] }),
  gu('1D', 1, '円とおうぎ形', {
    1: [['円の周と面積', mCir], ['弧の長さ', mArc], ['おうぎ形の面積', mSec]],
    2: [['中心角（弧の長さから）', mAngL], ['中心角（面積から）', mAngS], ['まわりの長さ', mPeri]],
    3: [['面積（弧の長さから）', mSecL], ['色のついた部分の面積', mShade]] }),
  gu('1E', 1, '立体の体積と表面積', {
    1: [['角柱の体積', mPriV], ['円柱の体積', mCylV], ['正四角錐の体積', mPyrV], ['円錐の体積', mConeV]],
    2: [['角柱の表面積', mPriS], ['円柱の表面積', mCylS], ['正四角錐の表面積', mPyrS]],
    3: [['円錐の表面積', mConeS], ['円錐の側面の中心角', mConeA], ['球', mBall], ['半球', mHalfB]] }),
  gu('2D', 2, '平行線と角・多角形', {
    1: [['対頂角', aVert], ['平行線と角', aPar], ['三角形の内角', again(gTri('∠x'))], ['三角形の外角', again(gExt('∠x', 1))]],
    2: [['平行線と折れ線', aZig], ['多角形の内角の和', aSum], ['正多角形の角', aReg], ['多角形の1つの角', again(gPoly('∠x', [4, 5, 6]))]],
    3: [['何角形か', aHow], ['くさび形', aBoom], ['平行四辺形と二等辺三角形', aParIso], ['星形', aStar]] }),
  gu('3C', 3, '相似な図形', {
    1: [['相似な三角形の辺', sTri], ['三角形と平行線', sPar], ['中点連結定理', sMid]],
    2: [['向かい合う三角形', sHour], ['平行線と線分の比', sThree]],
    3: [['平行四辺形の中の相似', sParE], ['面積の比', sArea], ['体積の比', sVol]] }),
  gu('3D', 3, '円周角の定理', {
    1: [['円周角（中心角から）', cCent], ['中心角（円周角から）', cInsc], ['同じ弧の円周角', cSame], ['半円の弧', cHalf]],
    2: [['半径と二等辺三角形', cIso], ['弧の長さと円周角', cArc]],
    3: [['弦の交点の角', cCross], ['補助線をひく', cOA], ['円の接線', cTan]] }),
  gu('3E', 3, '三平方の定理', {
    1: [['斜辺の長さ', pHyp], ['斜辺以外の辺', pLeg]],
    2: [['45°の直角三角形', p45], ['30°・60°の直角三角形', p60], ['長方形の対角線', pDiag], ['2点間の距離', pDist]],
    3: [['二等辺三角形・正三角形の面積', pIsoA], ['直方体の対角線', pBox], ['円の弦', pChord], ['円錐の体積', pCone]] }),
];
for (const u of GEOM_UNITS) { u.idx = UNITS.length; UNITS.push(u); UNIT_BY_ID[u.id] = u; }
