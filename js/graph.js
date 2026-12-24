'use strict';
/* =========================================================
 *  グラフの単元（中1 比例・反比例 / 中2 一次関数 / 中3 y＝ax²）
 *  図は SVG。答え（赤い線・点）は <g class="gans"> に入れ、赤字の答えを出すとき・解答・解説だけで見せる。
 *  グラフのある問題は p.fig（図）を持つ。p.draw は「かく」問題（解答にも図を出す）
 * ========================================================= */

/* ---------- 座標平面の図 ---------- */
const GU = 10; // 1目もりの大きさ（SVG の単位）
const GBOX = { x0: -6, x1: 6, y0: -6, y1: 6 };
const gN = (v) => String(v).replace('-', MINUS);
const gR = (v) => Math.round(v * 100) / 100;
/** 図を作る道具。B は目もりの範囲 */
function plane(B = GBOX) {
  const X = (x) => gR((x - B.x0) * GU), Y = (y) => gR((B.y1 - y) * GU), W = X(B.x1), Hh = Y(B.y0), Z = Math.max(1, (B.x1 - B.x0) / 12); // Z：広い図で、字と点が小さくなりすぎないようにする倍率
  const clip = (s) => `<svg x="0" y="0" width="${W}" height="${Hh}" viewBox="0 0 ${W} ${Hh}" overflow="hidden">${s}</svg>`;
  const path = (d, c = '') => `<path class="gc ${c}" d="${d}"/>`;
  const me = {
    B,
    /** 関数のグラフ f を x の範囲 [a, b] でかく */
    curve(f, c = '', a = B.x0, b = B.x1) {
      let d = '', on = false; const n = 240;
      for (let i = 0; i <= n; i++) {
        const x = a + (b - a) * i / n, y = f(x);
        if (!Number.isFinite(y) || y > B.y1 + 6 || y < B.y0 - 6) { on = false; continue; }
        d += `${on ? 'L' : 'M'}${X(x)} ${Y(y)}`; on = true;
      }
      return clip(path(d, c));
    },
    line(a, b, c = '') { const f = (x) => +a * x + +b; return clip(path(`M${X(B.x0)} ${Y(f(B.x0))}L${X(B.x1)} ${Y(f(B.x1))}`, c)); },
    seg(p, q, c = '') { return clip(path(`M${X(p[0])} ${Y(p[1])}L${X(q[0])} ${Y(q[1])}`, c)); },
    area(ps) { return clip(`<path class="gar" d="M${ps.map(p => `${X(p[0])} ${Y(p[1])}`).join('L')}Z"/>`); },
    dot(x, y) { return `<circle class="gd" cx="${X(+x)}" cy="${Y(+y)}" r="${gR(1.9 * Z)}"/>`; },
    /** 点の名前。図の外に出ず、軸に重なりにくい側に書く */
    name(x, y, t, dx = 0, dy = 0) {
      const px = Math.min(W - 5, Math.max(5, X(+x) + (dx || 6))), py = Math.min(Hh - 1.5, Math.max(7, Y(+y) + (dy || -3)));
      return `<text class="gn" x="${gR(px)}" y="${gR(py)}" text-anchor="middle">${t}</text>`;
    },
    /** 線の番号①②を、ほかの線・点・軸からいちばんはなれた場所に書く。others＝ほかの線、pts＝名前のついた点 */
    tag(f, t, others = [], pts = []) {
      let best = null;
      for (let k = -58; k <= 58; k++) for (const sd of [1, -1]) {
        const x = k / 10, y = f(x); if (!k || !(y < B.y1 - 0.3 && y > B.y0 + 0.3)) continue;
        const m = (f(x + 0.02) - f(x - 0.02)) / 0.04, L = Math.hypot(m, 1), lx = x - sd * m / L * 0.8, ly = y + sd / L * 0.8; // 線から垂直に0.8目もり
        if (lx < B.x0 + 0.5 || lx > B.x1 - 0.5 || ly < B.y0 + 0.5 || ly > B.y1 - 0.5) continue;
        let d = Math.min(2, Math.abs(lx) * 1.1, Math.abs(ly) * 1.1);
        for (const q of pts) d = Math.min(d, Math.hypot(lx - q[0], ly - q[1]) * 0.8);
        for (const g of [f, ...others]) for (let u = -60; u <= 60; u += 2) { if (u) d = Math.min(d, Math.hypot(lx - u / 10, ly - g(u / 10)) * (g === f ? 2 : 1)); }
        d += Math.abs(x) * 0.03; // 同じくらいなら、はしの方
        if (!best || d > best.d) best = { d, lx, ly };
      }
      return best ? `<text class="gn" x="${X(best.lx)}" y="${gR(Y(best.ly) + 3.2)}" text-anchor="middle">${t}</text>` : '';
    },
    /** 完成した図。base はいつも見える部分、ans は答え（赤） */
    svg(base = '', ans = '') {
      if (TXT) return '';
      let g = '', d5 = '';
      for (let x = B.x0; x <= B.x1; x++) { const s = `M${X(x)} 0V${Hh}`; if (x % 5) g += s; else d5 += s; }
      for (let y = B.y0; y <= B.y1; y++) { const s = `M0 ${Y(y)}H${W}`; if (y % 5) g += s; else d5 += s; }
      const ox = X(0), oy = Y(0), T = (x, y, s, a, c = 'gt') => `<text class="${c}" x="${gR(x)}" y="${gR(y)}" text-anchor="${a}">${s}</text>`;
      let lab = T(ox - 1.6 * Z, oy + 7.2 * Z, 'O', 'end', 'gt go');
      for (let k = -10; k <= 10; k += 5) {
        if (!k) continue;
        if (k >= B.x0 && k <= B.x1) lab += T(X(k), oy + 7.2 * Z, gN(k), 'middle');
        if (k >= B.y0 && k <= B.y1) lab += T(ox - 1.6 * Z, Y(k) + 2.4 * Z, gN(k), 'end');
      }
      const axes = `<path class="gx" d="M-2 ${oy}H${W + 5}M${ox} ${Hh + 2}V-5"/><path class="gh" d="M${W + 7} ${oy}l-4 -1.7v3.4zM${ox} -7l-1.7 4h3.4z"/>`;
      return `<svg class="gsvg"${Z > 1 ? ` style="--z:${gR(Z)}"` : ''} viewBox="-3 ${gR(-9 * Z)} ${gR(W + 3 + 14 * Z)} ${gR(Hh + 9 * Z + 3)}" role="img" aria-label="座標平面のグラフ">` +
        `<path class="g1" d="${g}"/><path class="g5" d="${d5}"/>${axes}${T(W + 5 + 5.5 * Z, oy + 2.4 * Z, 'x', 'middle', 'gt gv')}${T(ox + 5 * Z, -3 * Z, 'y', 'middle', 'gt gv')}${lab}${base}${ans ? `<g class="gans">${ans}</g>` : ''}</svg>`;
    },
  };
  return me;
}
const inBox = (x, y, B = GBOX) => +x >= B.x0 && +x <= B.x1 && +y >= B.y0 && +y <= B.y1;

/* ---------- 式と言葉の部品 ---------- */
const gx = () => H.v('x'), gy = () => H.v('y'), gEq = () => op('=');
const yIs = (p) => gy() + gEq() + fp(p);
const linP = (a, b = 0) => P.v('x', a).add(P.c(b));
const parP = (a) => P.v('x', a, 2);
const hypH = (a) => (a < 0 ? MINUS : '') + H.frac(String(Math.abs(a)), H.v('x'));
const yHyp = (a) => gy() + gEq() + hypH(a);
const ptH = (x, y) => `<span class="nw">(${fn(x, 'bare')}, ${fn(y, 'bare')})</span>`;
const ja = (s) => `<span class="gja">${s}</span>`;
const at2 = (v, x) => v + gEq() + fn(x, 'bare'); // x＝3
const xyAt = (x, y) => `${at2(gx(), x)} ${ja('のとき')} ${at2(gy(), y)}`;
/** 変域 −2≦x≦3 */
const rangeH = (v, lo, hi) => TXT ? `${v}=${fn(lo, 'bare')}，${fn(hi, 'bare')}` : `<span class="nw">${fn(lo, 'bare')}${op('≦')}${H.v(v)}${op('≦')}${fn(hi, 'bare')}</span>`;
/** 答え：画面用 h と採点用 t */
const gA = (h, t) => (TXT ? t : h);
const two = (a, b) => (TXT ? `${a}，${b}` : `<span class="gl">${a}</span><span class="gl">${b}</span>`);
/** 1つの問題にまとめる。o.fig＝図、o.draw＝かく問題 */
function gProb(ins, text, a, steps, o = {}) {
  const p = { ins, q: text || '', a, steps, gr: true, ...o };
  if (o.fig !== undefined) {
    p.qe = text || ja('図のグラフ');
    p.q = `${text || ''}<span class="gf">${o.fig}</span>`;
  }
  return p;
}
/** 整数でない分数の傾き（図の中に目もりの点が2つ以上あるもの） */
const fracA = (r, dmax = 5, nmax = 5) => { const d = r.int(2, dmax), n = r.nz(1, nmax); if (gcd(n, d) !== 1) retry(); return new Q(n, d); };
/** 直線 y＝ax＋b で、切片から a の分母だけ進んだ、図の中の点 */
function nextPt(a, b) {
  for (const s of [1, -1]) { const x = s * a.d, y = a.mul(x).add(b); if (inBox(x, y)) return [new Q(x), y]; }
  return retry();
}
const throughA = (...ps) => ps.map(p => ptH(...p)).join(' ') + ' ' + ja('を通る直線');
const smooth = (...ps) => ps.map(p => ptH(...p)).join(' ') + ' ' + ja('などを通る、なめらかな曲線');

/* ======================= 中1：座標と比例 ======================= */
const INS_DRAW = '次のグラフをかきなさい。', INS_READ = '図のグラフの式を求めなさい。';
function threePts(r) {
  const axis = r.chance(0.5), out = [];
  while (out.length < 3) {
    let x = r.nz(1, 5), y = r.nz(1, 5);
    if (axis && out.length === 2) { if (r.chance(0.5)) x = 0; else y = 0; }
    if (out.every(p => Math.abs(p[0] - x) + Math.abs(p[1] - y) > 2)) out.push([x, y]);
  }
  return out;
}
/** 比例のグラフをかく・読む */
function propDraw(a) {
  const G = plane(), p = [new Q(a.d), new Q(a.n)];
  return gProb(INS_DRAW, yIs(linP(a)), gA(throughA([0, 0], p), yIs(linP(a))), [
    dh('比例のグラフは、原点 O を通る直線です。もう1点とって、O と結びます'),
    lbl(`x に ${a.d} を代入して`) + gy() + gEq() + (a.isInt ? fn(a, 'bare') : fn(a, 'bare')) + op('×') + a.d + gEq() + fn(p[1], 'bare'),
    lbl('とる点') + ptH(0, 0) + ' ' + ptH(...p),
  ], { fig: G.svg('', G.line(a, 0) + G.dot(0, 0) + G.dot(...p)), draw: true });
}
/** y＝ax に点を入れて a を求める行 */
const propSolve = (x, y) => {
  const a = Q.of(y).div(x);
  return [lbl('y＝ax に代入して') + fn(y, 'bare') + gEq() + H.v('a') + op('×') + fn(x), dt('両辺を x の値でわって', H.v('a') + gEq() + fn(y, 'bare') + op('÷') + fn(x)), H.v('a') + gEq() + fn(a, 'bare')];
};
function propRead(a) {
  const G = plane();
  return gProb(INS_READ, '', yIs(linP(a)), [
    dh('原点を通る直線なので y＝ax。目もりがちょうど読める点を1つ見つけます'),
    lbl('通る点') + ptH(a.d, a.n), ...propSolve(a.d, new Q(a.n)),
  ], { fig: G.svg(G.line(a, 0), G.dot(a.d, a.n)) });
}
function genProp(r, lv, o) {
  const t = o.t, G = plane();
  const intA = () => new Q(r.nz(1, 6)), frA = () => fracA(r, 6, 6);
  if (lv === 1) {
    if (t <= 1) {
      const ps = threePts(r), N = ['A', 'B', 'C'];
      const dots = ps.map((p, i) => G.dot(...p) + G.name(p[0], p[1], N[i])).join('');
      const each = ps.map((p, i) => (TXT ? `${N[i]}=${fn(p[0], 'bare')}，${fn(p[1], 'bare')}` : N[i] + ptH(...p)));
      const st = ps.map((p, i) => lbl(`${N[i]}：x が ${gN(p[0])}、y が ${gN(p[1])}`) + ptH(...p));
      if (t === 0) return gProb('点 A, B, C の座標を答えなさい。', '', TXT ? each.join('，') : each.map(s => `<span class="gl">${s}</span>`).join(''),
        [dh('（x座標, y座標）の順に書きます。x は右が＋・左が −、y は上が＋・下が −'), ...st], { fig: G.svg(dots) });
      return gProb('次の点を、図にかき入れなさい。', each.map(s => `<span class="gl">${s}</span>`).join(''), gA(ja('図の赤い点'), each.join('，')),
        [dh('原点から、x座標のぶんだけ左右へ、次に y座標のぶんだけ上下へ進みます'), ...ps.map((p, i) => lbl(N[i]) + ja([p[0] ? `${p[0] > 0 ? '右' : '左'}へ${Math.abs(p[0])}` : '', p[1] ? `${p[1] > 0 ? '上' : '下'}へ${Math.abs(p[1])}` : ''].filter(Boolean).join('、')))],
        { fig: G.svg('', dots), draw: true });
    }
    return t === 2 ? propDraw(intA()) : propRead(intA());
  }
  if (lv === 2) {
    if (t === 0) return propDraw(frA());
    if (t === 1) return propRead(frA());
    const a = r.chance(0.6) ? new Q(r.nz(2, 9)) : fracA(r, 6, 7), x = r.nz(1, 4) * a.d, y = a.mul(x);
    if (Math.abs(y.n) > 60) retry();
    if (t === 2) return gProb('y は x に比例しています。y を x の式で表しなさい。', xyAt(x, y), yIs(linP(a)), [dh('比例の式は y＝ax。x と y の値を入れて、a を求めます'), ...propSolve(x, y)]);
    let x2 = r.nz(1, 6) * a.d; if (x2 === x) x2 = -x;
    return gProb('y は x に比例しています。y の値を求めなさい。', `<span class="gl">${xyAt(x, y)}</span><span class="gl">${at2(gx(), x2)} ${ja('のときの')} ${gy()} ${ja('は？')}</span>`, at2(gy(), a.mul(x2)),
      [dh('まず y＝ax の a を求めて式を作り、次に x の値を代入します'), ...propSolve(x, y), lbl('式は') + yIs(linP(a)), lbl(`x＝${gN(x2)} を代入して`) + gy() + gEq() + fn(a, 'bare') + op('×') + fn(x2)]);
  }
  if (t === 0) { // 2つのグラフ
    const a = r.chance(0.5) ? intA() : frA(), b = frA();
    if (Math.abs(Math.atan(+a) - Math.atan(+b)) < 0.35) retry();
    return gProb('図の①、②のグラフの式を求めなさい。', '', TXT ? `a=${fp(linP(a))}，b=${fp(linP(b))}` : two('① ' + yIs(linP(a)), '② ' + yIs(linP(b))), [
      dh('それぞれ、目もりがちょうど読める点を1つ見つけて、y＝ax に代入します'),
      lbl('①が通る点') + ptH(a.d, a.n), ...propSolve(a.d, new Q(a.n)).slice(-1), lbl('②が通る点') + ptH(b.d, b.n), ...propSolve(b.d, new Q(b.n)).slice(-1),
    ], { fig: G.svg(G.line(a, 0) + G.line(b, 0) + G.tag(x => +a * x, '①', [x => +b * x]) + G.tag(x => +b * x, '②', [x => +a * x]), G.dot(a.d, a.n) + G.dot(b.d, b.n)) });
  }
  if (t === 1) { // 変域のあるグラフ
    const a = r.chance(0.6) ? new Q(r.nz(1, 3)) : fracA(r, 3, 3), p = -a.d * r.int(1, 3), q = a.d * r.int(1, 4);
    const yp = a.mul(p), yq = a.mul(q); if (!inBox(p, yp) || !inBox(q, yq) || -p === q) retry();
    const [lo, hi] = a.n > 0 ? [yp, yq] : [yq, yp];
    return gProb('グラフをかき、y の変域を求めなさい。', `<span class="gl">${yIs(linP(a))}</span><span class="gl">(${rangeH('x', new Q(p), new Q(q))})</span>`, rangeH('y', lo, hi), [
      dh('x の変域の両はしの点をとり、その間だけを実線でかきます'),
      lbl(`x＝${gN(p)} のとき`) + at2(gy(), yp), lbl(`x＝${gN(q)} のとき`) + at2(gy(), yq),
    ], { fig: G.svg('', G.line(a, 0, 'gdash') + G.seg([p, +yp], [q, +yq]) + G.dot(p, yp) + G.dot(q, yq)), draw: true });
  }
  const a = r.chance(0.4) ? intA() : frA(), k = r.nz(3, 6) * a.d; if (Math.abs(k) <= 6) retry(); // 図の外の値
  return gProb('グラフの式を求めて、x が次の値のときの y の値を計算しなさい。（図の外の値です）', at2(gx(), k), at2(gy(), a.mul(k)), [
    dh('図の外の値は読めないので、グラフから式を作って計算します'), lbl('通る点') + ptH(a.d, a.n), ...propSolve(a.d, new Q(a.n)).slice(-1),
    lbl('式は') + yIs(linP(a)), lbl(`x＝${gN(k)} を代入して`) + gy() + gEq() + fn(a, 'bare') + op('×') + fn(k),
  ], { fig: G.svg(G.line(a, 0), G.dot(a.d, a.n)) });
}

/* ======================= 中1：反比例 ======================= */
const HYP = [2, 3, 4, 5, 6, 8, 10, 12, 15, 18, 20, 24];
/** 双曲線が通る、図の中の目もりの点（x＞0 の側） */
const hypPts = (a) => [1, 2, 3, 4, 5, 6].filter(x => a % x === 0 && Math.abs(a / x) <= 6).map(x => [x, a / x]);
/** 版10から：かく問題は、片側に目もりの点が3つ以上ある式だけ。点がなるべく多く入る、いちばんせまい範囲の図にする */
const HYP10 = [4, 6, 8, 9, 10, 12, 16, 18, 20, 24];
const hypIn = (a, n) => Array.from({ length: n }, (_, i) => i + 1).filter(x => a % x === 0 && Math.abs(a / x) <= n).map(x => [x, a / x]);
function hypBox(a) { let n = 6; for (let k = 7; k <= 10; k++) if (hypIn(a, n).length < 4 && hypIn(a, k).length > hypIn(a, n).length) n = k; return n; }
const hypCurve = (G, a, c = '') => G.curve(x => a / x, c, G.B.x0, -0.02) + G.curve(x => a / x, c, 0.02, G.B.x1);
const hypSolve = (x, y) => [lbl('a＝xy だから') + H.v('a') + gEq() + fn(x) + op('×') + fn(y), H.v('a') + gEq() + fn(Q.of(x).mul(y), 'bare')];
function hypDraw(a, ps, G) {
  const m = ps.map(p => [-p[0], -p[1]]), dots = [...ps, ...m].map(p => G.dot(...p)).join('');
  return gProb(INS_DRAW, yHyp(a), gA(smooth(...ps.slice(0, 2)), yHyp(a)), [
    dh('反比例のグラフは、2つのなめらかな曲線（双曲線）です。座標軸に近づきますが、交わりません'),
    lbl('x が正の点') + ps.map(p => ptH(...p)).join(' '), lbl('x が負の点') + m.map(p => ptH(...p)).join(' '),
  ], { fig: G.svg('', hypCurve(G, a) + dots), draw: true });
}
function genInv(r, lv, o) {
  const t = o.t, G = plane();
  if (lv === 1) {
    if (t === 0) { // 表
      const a = r.pick([4, 6, 8, 9, 10, 12, 15, 16, 18, 20, 24, 30]) * r.pick([1, -1]);
      const ds = [1, 2, 3, 4, 5, 6, 8, 9, 10].filter(x => a % x === 0); while (ds.length > 3) ds.splice(r.int(0, ds.length - 1), 1);
      const xs = [...ds].reverse().map(x => -x).concat(ds), ys = xs.map(x => a / x);
      const cell = (l, vs) => `<tr><th>${l}</th>${vs.map(v => `<td>${v}</td>`).join('')}</tr>`;
      return gProb('次の表を完成させなさい。', `<span class="gl">${yHyp(a)}</span><table class="gtb">${cell(gx(), xs.map(gN))}${cell(gy(), xs.map(() => ''))}</table>`,
        TXT ? 'y=' + ys.map(gN).join('，') : ja('左から') + ' ' + ys.map(gN).join(', '), [
          dh('反比例では、x と y の積がいつも同じ（＝a）になります'),
          ...ds.map(x => lbl(`x＝${x} のとき`) + gy() + gEq() + gN(a) + op('÷') + x + gEq() + gN(a / x)), lbl('x が負のとき') + ja('y の符号が逆になる'),
        ]);
    }
    const x = r.nz(1, 9), y = r.nz(1, 9), a = x * y; if (Math.abs(a) < 2) retry();
    if (t === 1) return gProb('y は x に反比例しています。y を x の式で表しなさい。', xyAt(x, y), yHyp(a), [dh('反比例の式は y＝a/x。a は x と y の積で求められます'), ...hypSolve(x, y)]);
    const ds = [1, 2, 3, 4, 5, 6, 8, 9].filter(k => a % k === 0 && k !== Math.abs(x)); if (!ds.length) retry();
    const x2 = r.pick(ds) * r.pick([1, -1]);
    return gProb('y は x に反比例しています。y の値を求めなさい。', `<span class="gl">${xyAt(x, y)}</span><span class="gl">${at2(gx(), x2)} ${ja('のときの')} ${gy()} ${ja('は？')}</span>`, at2(gy(), new Q(a, x2)), [
      dh('まず a＝xy で式を作り、次に x の値を代入します'), ...hypSolve(x, y), lbl('式は') + yHyp(a), lbl(`x＝${gN(x2)} を代入して`) + gy() + gEq() + gN(a) + op('÷') + fn(x2)]);
  }
  if (lv === 2 && t === 0 && o.ver >= 10) {
    const a = r.pick(HYP10) * r.pick([1, -1]), n = hypBox(a);
    return hypDraw(a, hypIn(a, n), plane({ x0: -n, x1: n, y0: -n, y1: n }));
  }
  const a = r.pick(HYP) * r.pick([1, -1]), ps = hypPts(a);
  if (lv === 2) {
    if (t === 0) return hypDraw(a, ps, G);
    return gProb(INS_READ, '', yHyp(a), [dh('双曲線なので y＝a/x。目もりがちょうど読める点を見つけて、a＝xy で求めます'), lbl('通る点') + ptH(...ps[0]), ...hypSolve(...ps[0])],
      { fig: G.svg(hypCurve(G, a), G.dot(...ps[0])) });
  }
  if (t === 0) { // 比例と反比例の式
    const b = r.chance(0.5) ? new Q(r.nz(1, 3)) : fracA(r, 4, 3);
    if (b.n * a > 0 && Math.abs(Math.atan(+b) - Math.atan2(ps[0][1], ps[0][0])) < 0.15) retry();
    return gProb('図の①、②のグラフの式を求めなさい。', '', TXT ? `a=${fp(linP(b))}，b=${hypH(a)}` : two('① ' + yIs(linP(b)), '② ' + yHyp(a)), [
      dh('直線は y＝ax、双曲線は y＝a/x。それぞれが通る点を読みます'),
      lbl('①が通る点') + ptH(b.d, b.n), ...propSolve(b.d, new Q(b.n)).slice(-1), lbl('②が通る点') + ptH(...ps[0]), ...hypSolve(...ps[0]).slice(-1),
    ], { fig: G.svg(G.line(b, 0) + hypCurve(G, a) + G.tag(x => +b * x, '①', [x => a / x]) + G.tag(x => a / x, '②', [x => +b * x]), G.dot(b.d, b.n) + G.dot(...ps[0])) });
  }
  if (t === 1) { // 比例と反比例の交点
    const p = r.int(1, 5), k = r.chance(0.6) ? new Q(r.nz(1, 4)) : fracA(r, 3, 4), y = k.mul(p); if (!y.isInt || Math.abs(y.n) > 5) retry();
    const b = p * y.n; if (Math.abs(b) < 2) retry();
    return gProb('①と②の交点が A です。b の値を求めなさい。', `<span class="gl">① ${yIs(linP(k))}</span><span class="gl">② ${gy()}${gEq()}${H.frac(H.v('b'), H.v('x'))}</span><span class="gl gs">${ja('A の x座標は')} ${p}</span>`, at2(H.v('b'), b), [
      dh('点 A は①の上にも②の上にもあります。まず①で A の y座標を求めます'),
      lbl(`①に x＝${p} を代入して`) + gy() + gEq() + fn(k, 'bare') + op('×') + p + gEq() + fn(y, 'bare'), lbl('A の座標') + ptH(p, y), lbl('b＝xy だから') + H.v('b') + gEq() + p + op('×') + fn(y),
    ], { fig: G.svg(G.line(k, 0) + hypCurve(G, b) + G.dot(p, y) + G.name(p, y, 'A', y.n > 0 ? 7 : 7, y.n > 0 ? 2 : 0) + G.tag(x => +k * x, '①', [x => b / x], [[p, +y]]) + G.tag(x => b / x, '②', [x => +k * x], [[p, +y]])) });
  }
  // 変域
  let [p, q] = [r.pick(ps), r.pick(ps)].map(v => v[0]).sort((u, v) => u - v); if (p === q) retry();
  if (r.chance(0.3)) [p, q] = [-q, -p];
  const ys = [new Q(a, p), new Q(a, q)].sort((u, v) => u - v);
  return gProb('図を見て、y の変域を求めなさい。', `<span class="gl">${yHyp(a)}</span><span class="gl">(${rangeH('x', new Q(p), new Q(q))})</span>`, rangeH('y', ...ys), [
    dh('x の変域の両はしで y の値を求め、小さい方から書きます'), lbl(`x＝${gN(p)} のとき`) + at2(gy(), new Q(a, p)), lbl(`x＝${gN(q)} のとき`) + at2(gy(), new Q(a, q)),
  ], { fig: G.svg(hypCurve(G, a), G.curve(x => a / x, '', p, q) + G.dot(p, a / p) + G.dot(q, a / q)) });
}

/* ======================= 中2：一次関数のグラフ ======================= */
const goText = (a) => `右へ${a.d}、${a.n > 0 ? '上' : '下'}へ${Math.abs(a.n)}`;
const DRAW_TIP = '切片（y軸と交わる点）をとり、傾きのぶんだけ進んだ点と結びます。傾き＝（y の増加量）÷（x の増加量）';
function lineDraw(a, b, text, pre = [], ins = INS_DRAW) {
  const G = plane(), p = nextPt(a, b);
  return gProb(ins, text || yIs(linP(a, b)), gA(throughA([0, b], p), yIs(linP(a, b))), [
    ...pre, dh(DRAW_TIP), lbl('切片') + ptH(0, b),
    lbl(+p[0] > 0 ? `そこから${goText(a)}` : `そこから左へ${a.d}、${a.n > 0 ? '下' : '上'}へ${Math.abs(a.n)}`) + ptH(...p),
  ], { fig: G.svg('', G.line(a, b) + G.dot(0, b) + G.dot(...p)), draw: true });
}
function lineRead(a, b, kind) {
  const G = plane(), p = nextPt(a, b), L = +p[0] > 0 ? [[new Q(0), Q.of(b)], p] : [p, [new Q(0), Q.of(b)]];
  const slope = new Q(L[1][1].sub(L[0][1]).n, a.d);
  const st = [dh('y軸との交点が切片。目もりがちょうど読める点まで、右へいくつ・上下へいくつ進むかを数えます'),
    lbl('切片') + fn(b, 'bare'), lbl(`${ptTxt(L[0])} から${goText(a)}`) + ja('傾き') + ' ' + fn(slope, 'bare')];
  const fig = G.svg(G.line(a, b), G.dot(0, b) + G.dot(...p));
  if (kind === 'ab') return gProb('図の直線の、傾きと切片を答えなさい。', '', TXT ? `a=${fn(a, 'bare')}，b=${fn(b, 'bare')}` : two(ja('傾き') + ' ' + fn(a, 'bare'), ja('切片') + ' ' + fn(b, 'bare')), st, { fig });
  return gProb('図の直線の式を求めなさい。', '', yIs(linP(a, b)), st, { fig });
}
const ptTxt = (p) => `(${gN(+p[0])}, ${gN(+p[1])})`;
/** 1次方程式 ax＋by＝c の形（係数は整数、x の係数は正） */
function stdForm(a, b) { const L = lcm(a.d, Q.of(b).d), s = a.n > 0 ? 1 : -1; return { A: Math.abs(a.n) * (L / a.d), B: -s * L, C: Q.of(b).mul(-s * L).n }; }
const stdH = ({ A, B, C }) => fp(new P([{ c: A, v: { x: 1 } }, { c: B, v: { y: 1 } }])) + gEq() + gN(C);
function genLine(r, lv, o) {
  const t = o.t, G = plane();
  const iA = () => new Q(r.nz(1, 4)), fA = () => fracA(r, 5, 5), iB = () => r.nz(1, 5);
  if (lv === 1) {
    const a = iA(), b = iB();
    return t === 0 ? lineRead(a, b, 'ab') : t === 1 ? lineDraw(a, b) : lineRead(a, b);
  }
  if (lv === 2) {
    if (t === 0) return lineDraw(fA(), iB());
    if (t === 1) return lineRead(fA(), iB());
    if (t === 2) { // 方程式のグラフ
      const a = r.chance(0.4) ? iA() : fA(), b = iB(), F = stdForm(a, b);
      return lineDraw(a, b, stdH(F), [dh('y について解いて、y＝ax＋b の形になおします'), dt('x の項を移項して', fp(P.v('y', F.B)) + gEq() + fp(P.v('x', -F.A).add(P.c(F.C)))), lbl('y について解いて') + yIs(linP(a, b))], '次の方程式のグラフをかきなさい。');
    }
    const h = r.nz(1, 5), k = r.pick([1, 1, 2, 3]), v = r.pick(['x', 'y']), one = H.v(v) + gEq() + gN(h);
    const text = k === 1 ? one : r.chance(0.5) ? k + H.v(v) + gEq() + gN(k * h) : fp(P.v(v, k).add(P.c(-k * h))) + gEq() + '0';
    const s = v === 'y' ? G.seg([-6, h], [6, h]) : G.seg([h, -6], [h, 6]);
    return gProb('次の方程式のグラフをかきなさい。', text, gA(`${v === 'y' ? ptH(0, h) : ptH(h, 0)} ${ja(`を通り、${v === 'y' ? 'x' : 'y'}軸に平行な直線`)}`, one), [
      dh('y＝k のグラフは x軸に平行、x＝h のグラフは y軸に平行な直線です'), ...(k === 1 ? [] : [lbl(`${v} について解いて`) + one]), lbl('通る点') + (v === 'y' ? ptH(0, h) : ptH(h, 0)),
    ], { fig: G.svg('', s + (v === 'y' ? G.dot(0, h) : G.dot(h, 0))), draw: true });
  }
  if (t === 0) { // 連立方程式をグラフで
    const x = r.nz(1, 4), y = r.nz(1, 4), mk = () => { const a = r.chance(0.5) ? new Q(r.nz(1, 3)) : fracA(r, 4, 3), b = Q.of(y).sub(a.mul(x)); if (!b.isInt || Math.abs(b.n) > 6 || b.isZero) retry(); return [a, b]; };
    const [a, b] = mk(), [c, d] = mk(); if (Math.abs(Math.atan(+a) - Math.atan(+c)) < 0.4) retry();
    const ans = at2(gx(), x) + (TXT ? '，' : ' , ') + at2(gy(), y);
    return gProb('連立方程式の解を、グラフをかいて求めなさい。', H.sys(stdH(stdForm(a, b)), stdH(stdForm(c, d))), ans, [
      dh('連立方程式の解は、2つの直線の交点の座標です'), lbl('上の式を y について解いて') + yIs(linP(a, b)), lbl('下の式を y について解いて') + yIs(linP(c, d)), lbl('交点の座標') + ptH(x, y),
    ], { fig: G.svg('', G.line(a, b) + G.line(c, d) + G.dot(x, y)), draw: true });
  }
  if (t === 1) { // 交点を計算で
    const a = new Q(r.nz(1, 3)), b = iB(), c = r.chance(0.5) ? new Q(r.nz(1, 3)) : fracA(r, 3, 2), d = iB();
    if (a.eq(c) || b === d) retry();
    const x = new Q(d - b).div(a.sub(c)), y = a.mul(x).add(b); if (x.isInt || x.d > 5 || y.d > 5 || Math.abs(x) > 4.5 || Math.abs(y) > 5 || Math.abs(Math.atan(+a) - Math.atan(+c)) < 0.4) retry();
    return gProb('①と②の交点の座標を、計算で求めなさい。', `<span class="gl">① ${yIs(linP(a, b))}</span><span class="gl">② ${yIs(linP(c, d))}</span>`, TXT ? `x=${fn(x, 'bare')}，y=${fn(y, 'bare')}` : ptH(x, y), [
      dh('交点では、①と②の x、y が同じ値です。①＝② とおいて x を求めます'), lbl('①＝② とおいて') + fp(linP(a, b)) + gEq() + fp(linP(c, d)),
      dt('移項して', fp(P.v('x', a.sub(c))) + gEq() + fn(new Q(d - b), 'bare')), at2(gx(), x), lbl('①に代入して') + gy() + gEq() + fn(a, 'bare') + op('×') + fn(x) + op(b < 0 ? MINUS : '+') + Math.abs(b), at2(gy(), y),
    ], { fig: G.svg(G.line(a, b) + G.line(c, d) + G.tag(u => +a * u + b, '①', [u => +c * u + d]) + G.tag(u => +c * u + d, '②', [u => +a * u + b]), G.dot(x, y)) });
  }
  if (t === 2) { // 変域
    const a = r.chance(0.6) ? new Q(r.nz(1, 3)) : fracA(r, 3, 3), b = iB(), p = a.d * r.int(-3, 0), q = p + a.d * r.int(2, 4), yp = a.mul(p).add(b), yq = a.mul(q).add(b);
    if (!inBox(p, yp) || !inBox(q, yq)) retry();
    const [lo, hi] = a.n > 0 ? [yp, yq] : [yq, yp];
    return gProb('グラフをかき、y の変域を求めなさい。', `<span class="gl">${yIs(linP(a, b))}</span><span class="gl">(${rangeH('x', new Q(p), new Q(q))})</span>`, rangeH('y', lo, hi), [
      dh('x の変域の両はしの点をとり、その間だけを実線でかきます。傾きが負のときは、y の大小が入れかわります'),
      lbl(`x＝${gN(p)} のとき`) + at2(gy(), yp), lbl(`x＝${gN(q)} のとき`) + at2(gy(), yq),
    ], { fig: G.svg('', G.line(a, b, 'gdash') + G.seg([p, +yp], [q, +yq]) + G.dot(p, yp) + G.dot(q, yq)), draw: true });
  }
  if (t === 3) { // 切片が目もりの上にない
    const x1 = r.int(-5, -1), x2 = r.int(1, 5), y1 = r.int(-5, 5), y2 = r.int(-5, 5), a = new Q(y2 - y1, x2 - x1), b = new Q(y1).sub(a.mul(x1));
    if (a.isZero || b.isInt || Math.abs(a) > 4) retry();
    return gProb('2点 A, B を通る直線の式を求めなさい。', '', yIs(linP(a, b)), [
      dh('切片が読めないときは、目もりがちょうど読める2点から傾きを求めます'), lbl('2点の座標') + ptH(x1, y1) + ' ' + ptH(x2, y2), ...slopeOf(x1, y1, x2, y2), ...findB(a, x2, y2),
    ], { fig: G.svg(G.line(a, b) + G.dot(x1, y1) + G.dot(x2, y2) + G.name(x1, y1, 'A', a.n > 0 ? -6 : 6) + G.name(x2, y2, 'B', a.n > 0 ? -6 : 6)) });
  }
  // 三角形の面積
  const x = r.nz(2, 5), y = r.int(-4, 4), mk = () => { const b = r.int(-6, 6), a = new Q(y - b, x); if (!b || a.isZero || a.d > 3 || Math.abs(a) > 3) retry(); return [a, b]; };
  let [a, b] = mk(), [c, d] = mk(); if (b < d) [a, b, c, d] = [c, d, a, b]; if (b - d < 3) retry();
  const S = new Q((b - d) * Math.abs(x), 2);
  return gProb('△ABC の面積を求めなさい。（1目もり1cm）', `<span class="gl">① ${yIs(linP(a, b))}</span><span class="gl">② ${yIs(linP(c, d))}</span>`, TXT ? fn(S, 'bare') : `${fn(S, 'bare')} cm${H.sup(2)}`, [
    dh('y軸の上にある辺 BC を底辺とみると、高さは点 A の x座標の絶対値です'), lbl('B, C は切片') + `B${ptH(0, b)} C${ptH(0, d)}`, lbl('①と②の交点') + `A${ptH(x, y)}`,
    lbl('底辺と高さ') + `BC${gEq()}${b}${op(MINUS)}${fn(d)}${gEq()}${b - d}${ja('、高さ')} ${Math.abs(x)}`, lbl('面積') + H.frac(1, 2) + op('×') + (b - d) + op('×') + Math.abs(x),
  ], { fig: G.svg(G.area([[0, b], [0, d], [x, y]]) + G.line(a, b) + G.line(c, d) + G.dot(0, b) + G.dot(0, d) + G.dot(x, y) + G.name(0, b, 'B', x > 0 ? -5 : 6, b > 5 ? 7 : -2) + G.name(0, d, 'C', x > 0 ? -5 : 6, 8) + G.name(x, y, 'A', x > 0 ? 7 : -7, 3)) });
}

/* ======================= 中2：一次関数の式を求める ======================= */
/** 2点から傾き */
function slopeOf(x1, y1, x2, y2) {
  const a = new Q(y2 - y1, x2 - x1);
  return [lbl('傾きは') + H.v('a') + gEq() + H.frac(gN(y2) + op(MINUS) + fn(y1), gN(x2) + op(MINUS) + fn(x1)) + gEq() + fn(a, 'bare')];
}
/** 傾き a と1点 (x, y) から切片 */
function findB(a, x, y) {
  const m = Q.of(a).mul(x), b = Q.of(y).sub(m);
  return [lbl(`y＝ax＋b に (${gN(x)}, ${gN(y)}) を代入して`) + fn(y, 'bare') + gEq() + fn(a, 'bare') + op('×') + fn(x) + op('+') + H.v('b'),
    dt('計算して', fn(y, 'bare') + gEq() + fn(m, 'bare') + op('+') + H.v('b')), H.v('b') + gEq() + fn(b, 'bare')];
}
function genLineEq(r, lv, o) {
  const t = o.t, ins = '次の条件をみたす一次関数の式を求めなさい。', J = (...s) => s.map(x => `<span class="gl">${x}</span>`).join('');
  const chk = (y) => { if (Math.abs(y) > 20) retry(); return y; };
  if (lv === 1) {
    const a = r.nz(1, 6), b = r.nz(1, 9), x = r.nz(1, 5), y = chk(a * x + b);
    if (t === 0) return gProb(ins, J(`${ja('傾き')} ${gN(a)}${ja('、切片')} ${gN(b)}`), yIs(linP(a, b)), [dh('一次関数の式は y＝ax＋b。a が傾き（変化の割合）、b が切片です'), lbl('傾きと切片') + at2(H.v('a'), a) + ' , ' + at2(H.v('b'), b)]);
    if (t === 1) return gProb(ins, J(`${ja(r.chance(0.5) ? '傾き' : '変化の割合')} ${gN(a)}`, `${ja('点')} ${ptH(x, y)} ${ja('を通る')}`), yIs(linP(a, b)), [dh('傾きがわかっているので、残りの b を、通る点の座標から求めます'), ...findB(a, x, y)]);
    if (t === 2) return gProb(ins, J(`${ja('切片')} ${gN(b)}`, `${ja('点')} ${ptH(x, y)} ${ja('を通る')}`), yIs(linP(a, b)), [
      dh('切片がわかっているので、残りの a を、通る点の座標から求めます'), lbl(`y＝ax＋b に (${gN(x)}, ${gN(y)}) を代入して`) + gN(y) + gEq() + H.v('a') + op('×') + fn(x) + op(b < 0 ? MINUS : '+') + Math.abs(b),
      ...(x === 1 ? [] : [dt('移項して', fp(P.v('a', x)) + gEq() + gN(y - b))]), at2(H.v('a'), a)]);
    const a2 = r.chance(0.6) ? new Q(a) : fracA(r, 5, 5), dx = r.int(2, 5) * a2.d;
    return gProb('x の増加量が次のとき、y の増加量を求めなさい。', J(yIs(linP(a2, b)), `${ja('x の増加量')} ${dx}`), fn(a2.mul(dx), 'bare'), [dh('変化の割合＝（y の増加量）÷（x の増加量）は、いつも a と同じです'), lbl('y の増加量は a×（x の増加量）') + fn(a2, 'bare') + op('×') + dx]);
  }
  if (lv === 2) {
    const a = r.nz(1, 5), b = r.nz(1, 9), x1 = r.int(-4, 1), x2 = x1 + r.int(1, 5), y1 = chk(a * x1 + b), y2 = chk(a * x2 + b);
    if (t === 0) return gProb(ins, J(`${ja('2点')} ${ptH(x1, y1)}${ja('、')}${ptH(x2, y2)} ${ja('を通る')}`), yIs(linP(a, b)), [dh('まず2点から傾きを求め、次に1点を代入して切片を求めます'), ...slopeOf(x1, y1, x2, y2), ...findB(a, x2, y2)]);
    if (t === 1) { const c = r.nz(1, 9); if (c === b || !x2) retry(); return gProb(ins, J(`${ja('直線')} ${yIs(linP(a, c))} ${ja('に平行')}`, `${ja('点')} ${ptH(x2, y2)} ${ja('を通る')}`), yIs(linP(a, b)), [dh('平行な直線は、傾きが等しくなります'), lbl('平行だから') + at2(H.v('a'), a), ...findB(a, x2, y2)]); }
    const f = fracA(r, 5, 5), x = f.d * r.nz(1, 3), y = f.mul(x).add(b);
    return gProb(ins, J(`${ja('傾き')} ${fn(f, 'bare')}`, `${ja('点')} ${ptH(x, y)} ${ja('を通る')}`), yIs(linP(f, b)), [dh('傾きがわかっているので、残りの b を、通る点の座標から求めます'), ...findB(f, x, y.n)]);
  }
  if (t === 0) { // 2点（傾きが分数）
    const f = fracA(r, 5, 5), b = r.nz(1, 8), k = r.int(-2, 1), x1 = f.d * k, x2 = f.d * (k + r.int(1, 2)), y1 = f.mul(x1).add(b).n, y2 = f.mul(x2).add(b).n;
    return gProb(ins, J(`${ja('2点')} ${ptH(x1, y1)}${ja('、')}${ptH(x2, y2)} ${ja('を通る')}`), yIs(linP(f, b)), [dh('まず2点から傾きを求め、次に1点を代入して切片を求めます'), ...slopeOf(x1, y1, x2, y2), ...findB(f, x2, y2)]);
  }
  if (t === 1) { // 増加量と1点
    const f = r.chance(0.4) ? new Q(r.nz(1, 4)) : fracA(r, 5, 5), k = r.int(1, 3), dx = f.d * k, dy = f.n * k, b = r.nz(1, 8), x = f.d * r.nz(1, 2), y = f.mul(x).add(b); if (dx < 2) retry();
    return gProb(ins, J(`${ja('x が')} ${dx} ${ja('増えると y は')} ${Math.abs(dy)} ${ja(dy > 0 ? '増える' : '減る')}`, `${ja('点')} ${ptH(x, y)} ${ja('を通る')}`), yIs(linP(f, b)), [
      dh('変化の割合＝（y の増加量）÷（x の増加量）。減るときは、増加量が負の数です'), lbl('変化の割合は') + H.v('a') + gEq() + H.frac(gN(dy), dx) + gEq() + fn(f, 'bare'), ...findB(f, x, y.n)]);
  }
  // 変域から
  const a = r.nz(1, 4), b = r.nz(1, 8), p = r.int(-4, 0), q = p + r.int(2, 5), ys = [a * p + b, a * q + b].sort((u, v) => u - v); ys.forEach(chk);
  return gProb(ins, J(`${ja('変化の割合は')} ${ja(a > 0 ? '正' : '負')}`, `${ja('x の変域')} ${rangeH('x', new Q(p), new Q(q))}`, `${ja('y の変域')} ${rangeH('y', new Q(ys[0]), new Q(ys[1]))}`), yIs(linP(a, b)), [
    dh('傾きが正なら、x がいちばん小さいとき y もいちばん小さい。負なら逆になります'), lbl('通る2点') + ptH(p, a * p + b) + ' ' + ptH(q, a * q + b), ...slopeOf(p, a * p + b, q, a * q + b), ...findB(a, q, a * q + b)]);
}

/* ======================= 中3：関数 y＝ax² ======================= */
const parBox = (a) => (+a > 0 ? { x0: -6, x1: 6, y0: -2, y1: 10 } : { x0: -6, x1: 6, y0: -10, y1: 2 });
const parPts = (a) => [1, 2, 3, 4, 5, 6].map(x => [new Q(x), a.mul(x * x)]).filter(p => p[1].isInt && Math.abs(p[1].n) <= 10);
const PAR1 = [[1, 1], [2, 1], [3, 1], [1, 2], [1, 3], [1, 4]], PAR2 = [[1, 2], [1, 3], [1, 4], [3, 2], [3, 4], [2, 3], [5, 4], [2, 9], [5, 9], [4, 9], [3, 8], [5, 2]];
const pickA = (r, l) => { const [n, d] = r.pick(l); return new Q(r.pick([1, -1]) * n, d); };
/** x² の計算の見せ方：a×(−3)² */
const sqAt = (a, x) => (Q.of(a).eq(1) ? '' : fn(a, 'bare') + op('×')) + fn(x) + H.sup(2);
const parSolve = (x, y) => [lbl('y＝ax² に代入して') + fn(y, 'bare') + gEq() + H.v('a') + op('×') + fn(x) + H.sup(2), dt('計算して', fn(y, 'bare') + gEq() + fn(Q.of(x).mul(x), 'bare') + H.v('a')), H.v('a') + gEq() + fn(Q.of(y).div(Q.of(x).mul(x)), 'bare')];
function genPara(r, lv, o) {
  const t = o.t;
  if (lv <= 2 && t <= 1) {
    const a = pickA(r, lv === 1 ? PAR1 : PAR2), G = plane(parBox(a)), ps = parPts(a), all = ps.concat(ps.map(p => [p[0].neg(), p[1]]));
    const dots = G.dot(0, 0) + all.map(p => G.dot(...p)).join('');
    if (t === 0) return gProb(INS_DRAW, yIs(parP(a)), gA(smooth([0, 0], ps[0], [ps[0][0].neg(), ps[0][1]]), yIs(parP(a))), [
      dh(`y＝ax² のグラフは、原点を通り y軸について対称な放物線。a が${a.n > 0 ? '正なら上' : '負なら下'}に開きます`),
      ...ps.slice(0, 3).map(p => lbl(`x＝±${+p[0]} のとき`) + gy() + gEq() + (a.eq(1) ? '' : fn(a, 'bare') + op('×')) + p[0].mul(p[0]).n + gEq() + fn(p[1], 'bare')),
    ], { fig: G.svg('', G.curve(x => +a * x * x) + dots), draw: true });
    return gProb(INS_READ, '', yIs(parP(a)), [dh('放物線なので y＝ax²。目もりがちょうど読める点を1つ見つけます'), lbl('通る点') + ptH(...ps[0]), ...parSolve(...ps[0])],
      { fig: G.svg(G.curve(x => +a * x * x), G.dot(...ps[0])) });
  }
  if (lv === 1) {
    const a = r.chance(0.6) ? new Q(r.nz(1, 6)) : pickA(r, [[1, 2], [1, 3], [1, 4], [3, 2], [2, 3]]), x = r.nz(1, 3) * (a.isInt ? 1 : a.d === 4 ? 2 : a.d), y = a.mul(x * x);
    if (t === 2) return gProb('y は x の2乗に比例しています。y を x の式で表しなさい。', xyAt(x, y), yIs(parP(a)), [dh('2乗に比例する関数の式は y＝ax²。x と y の値を入れて、a を求めます'), ...parSolve(x, y)]);
    return gProb('次の関数で、y の値を求めなさい。', `<span class="gl">${yIs(parP(a))}</span><span class="gl">${at2(gx(), x)} ${ja('のとき')}</span>`, at2(gy(), y), [dh('先に x を2乗してから、a をかけます。負の数は、かっこをつけて代入します'), lbl('代入して') + gy() + gEq() + sqAt(a, x), dt('2乗を先に', gy() + gEq() + (a.eq(1) ? '' : fn(a, 'bare') + op('×')) + x * x)]);
  }
  if (lv === 2) {
    if (t === 2) { // 変化の割合
      const a = r.chance(0.7) ? new Q(r.nz(1, 4)) : pickA(r, [[1, 2], [1, 3], [3, 2]]), s = a.isInt ? 1 : a.d, p = r.int(-5, 4) * s, q = p + r.int(1, 4) * s; if (p + q === 0 || Math.abs(q) > 12) retry();
      const yp = a.mul(p * p), yq = a.mul(q * q), v = a.mul(p + q);
      return gProb('x の値が次のように増加するときの、変化の割合を求めなさい。', `<span class="gl">${yIs(parP(a))}</span><span class="gl">${ja('x が')} ${gN(p)} ${ja('から')} ${gN(q)} ${ja('まで')}</span>`, fn(v, 'bare'), [
        dh('変化の割合＝（y の増加量）÷（x の増加量）。y＝ax² では、いつも同じにはなりません'), lbl(`x＝${gN(p)} のとき`) + at2(gy(), yp), lbl(`x＝${gN(q)} のとき`) + at2(gy(), yq),
        lbl('変化の割合') + H.frac(fn(yq, 'bare') + op(MINUS) + fn(yp), gN(q) + op(MINUS) + fn(p)), dt('計算して', op('=') + H.frac(fn(yq.sub(yp), 'bare'), q - p))]);
    }
    // 変域
    const a = pickA(r, [[1, 1], [2, 1], [1, 2], [1, 4]]), G = plane(parBox(a)), xs = parPts(a).map(p => +p[0]);
    let p, q; if (r.chance(0.65)) { p = -r.pick(xs); q = r.pick([0, ...xs]); } else { [p, q] = [r.pick(xs), r.pick(xs)].sort((u, v) => u - v); if (r.chance(0.5)) [p, q] = [-q, -p]; }
    if (p === q || p === -q) retry();
    const yp = a.mul(p * p), yq = a.mul(q * q), zero = p <= 0 && q >= 0, far = Math.abs(p) > Math.abs(q) ? p : q, near = far === p ? q : p;
    const e = a.mul(far * far), n = zero ? new Q(0) : a.mul(near * near), [lo, hi] = a.n > 0 ? [n, e] : [e, n];
    return gProb('図を見て、y の変域を求めなさい。', `<span class="gl">${yIs(parP(a))}</span><span class="gl">(${rangeH('x', new Q(p), new Q(q))})</span>`, rangeH('y', lo, hi), [
      dh(`x の変域に 0 がふくまれるときは、y の${a.n > 0 ? '最小' : '最大'}値が 0 になります。グラフをかいて確かめます`),
      lbl(`x＝${gN(p)} のとき`) + at2(gy(), yp), lbl(`x＝${gN(q)} のとき`) + at2(gy(), yq), ja(zero ? `x の変域に 0 をふくむので、y の${a.n > 0 ? '最小' : '最大'}値は 0` : 'x の変域に 0 をふくまないので、両はしの値で決まる'),
    ], { fig: G.svg(G.curve(x => +a * x * x), G.curve(x => +a * x * x, '', p, q) + G.dot(p, yp) + G.dot(q, yq) + (zero ? G.dot(0, 0) : '')) });
  }
  if (t >= 3) {
    const a = r.chance(0.6) ? new Q(r.nz(1, 4)) : pickA(r, [[1, 2], [1, 3], [3, 2]]), s = a.isInt ? 1 : a.d;
    if (t === 3) { // 変域から a
      const p = -r.int(1, 4) * s, q = r.int(1, 4) * s; if (p === -q) retry();
      const far = -p > q ? p : q, e = a.mul(far * far), [lo, hi] = a.n > 0 ? [new Q(0), e] : [e, new Q(0)];
      return gProb('関数 y＝ax² で、変域が次のようになるとき、a の値を求めなさい。', `<span class="gl">${ja('x の変域')} ${rangeH('x', new Q(p), new Q(q))}</span><span class="gl">${ja('y の変域')} ${rangeH('y', lo, hi)}</span>`, at2(H.v('a'), a), [
        dh(`y の変域が 0 ${a.n > 0 ? '以上' : '以下'}なので、グラフは${a.n > 0 ? '上' : '下'}に開きます。0 から遠い方の x で、y が 0 でない方のはしの値になります`), lbl('通る点') + ptH(far, e), ...parSolve(far, e)]);
    }
    const p = r.int(-4, 4) * s, q = p + r.int(1, 4) * s; if (p + q === 0) retry();
    return gProb('関数 y＝ax² で、変化の割合が次のようになるとき、a の値を求めなさい。', `<span class="gl">${ja('x が')} ${gN(p)} ${ja('から')} ${gN(q)} ${ja('まで増加')}</span><span class="gl">${ja('変化の割合')} ${fn(a.mul(p + q), 'bare')}</span>`, at2(H.v('a'), a), [
      dh('y の増加量を a で表して、x の増加量でわります'), lbl('y の増加量') + fp(P.v('a', q * q)) + op(MINUS) + (p ? fp(P.v('a', p * p)) : 0) + gEq() + fp(P.v('a', q * q - p * p)),
      lbl('変化の割合') + fp(P.v('a', q * q - p * p)) + op('÷') + (q - p) + gEq() + fp(P.v('a', p + q)), lbl('方程式にして') + fp(P.v('a', p + q)) + gEq() + fn(a.mul(p + q), 'bare')]);
  }
  // 放物線と直線
  const a = pickA(r, [[1, 1], [1, 2], [1, 4], [2, 1], [1, 3]]), G = plane(parBox(a)), xs = parPts(a).map(p => +p[0]);
  const p = -r.pick(xs), q = r.pick(xs), yp = a.mul(p * p), yq = a.mul(q * q), m = a.mul(p + q), n = a.mul(-p * q); if (m.isZero || !n.isInt) retry();
  const L = linP(m, n), dir = a.n > 0 ? -1 : 1;
  const base = G.curve(x => +a * x * x) + G.line(m, n) + G.dot(p, yp) + G.dot(q, yq) + G.name(p, yp, 'A', -7, dir < 0 ? 3 : 5) + G.name(q, yq, 'B', 7, dir < 0 ? 3 : 5);
  const AB = [`A${ptH(p, yp)}`, `B${ptH(q, yq)}`], givenAB = [lbl('A の座標') + ptH(p, yp), lbl('B の座標') + ptH(q, yq)];
  const abX = `<span class="gl">${yIs(parP(a))}</span><span class="gl gs"><span class="nw">${ja('x座標：A')} ${gN(p)}${ja('、B')} ${gN(q)}</span></span>`;
  if (t === 0) {
    const M = parP(a).sub(L).scale(a.d * (a.n < 0 ? -1 : 1) / Math.abs(a.n)), F = [P.v('x').sub(P.c(p)), P.v('x').sub(P.c(q))];
    return gProb('交点 A, B の座標を求めなさい。', `<span class="gl">${yIs(parP(a))}</span><span class="gl">${yIs(L)}</span>`, TXT ? `A=${gN(p)}，${fn(yp, 'bare')}，B=${gN(q)}，${fn(yq, 'bare')}` : two(...AB), [
      dh('交点では、2つの式の x、y が同じ値です。y を消して、二次方程式を解きます'), lbl('y を消して') + fp(parP(a)) + gEq() + fp(L), lbl('整理して') + fp(M) + gEq() + '0', lbl('因数分解して') + factH(null, F) + gEq() + '0',
      at2(gx(), p) + ' , ' + gN(q), lbl(`x＝${gN(p)} のとき`) + at2(gy(), yp), lbl(`x＝${gN(q)} のとき`) + at2(gy(), yq),
    ], { fig: G.svg(base) });
  }
  const eq = [...givenAB, ...slopeOf(p, yp.n, q, yq.n), ...findB(m, q, yq.n)];
  if (t === 1) return gProb('直線 AB の式を求めなさい。', abX, yIs(L), [dh('まず放物線の式に x座標を代入して、A, B の座標を求めます'), ...eq], { fig: G.svg(base) });
  const S = n.abs().mul(q - p).div(2);
  return gProb('△OAB の面積を求めなさい。（1目もり1cm）', abX, TXT ? fn(S, 'bare') : `${fn(S, 'bare')} cm${H.sup(2)}`, [
    dh('直線 AB が y軸と交わる点を C とすると、△OAB は OC を底辺とする2つの三角形に分けられます'), ...eq, lbl('OC の長さ') + fn(n.abs(), 'bare'),
    lbl('2つの三角形の和') + H.frac(1, 2) + op('×') + fn(n.abs(), 'bare') + op('×') + -p + op('+') + H.frac(1, 2) + op('×') + fn(n.abs(), 'bare') + op('×') + q,
  ], { fig: G.svg(G.area([[0, 0], [p, +yp], [q, +yq]]) + base + G.seg([0, 0], [p, +yp]) + G.seg([0, 0], [q, +yq]), G.dot(0, n)) });
}

/* ======================= 単元一覧（グラフ） ======================= */
const GRAPH_UNITS = [
  { id: '1A', g: 1, name: '座標と比例のグラフ', gen: genProp, form: 'expr',
    types: { 1: ['点の座標を答える', '点をかき入れる', '比例のグラフをかく', '比例のグラフを見て式'], 2: ['比例のグラフをかく（aが分数）', '比例のグラフを見て式（aが分数）', '比例の式を求める', '比例の y の値'], 3: ['2つのグラフの式', '変域のあるグラフ', 'グラフから式を作り y の値'] } },
  { id: '1B', g: 1, name: '反比例のグラフ', gen: genInv, form: 'expr',
    types: { 1: ['反比例の表', '反比例の式を求める', '反比例の y の値'], 2: ['反比例のグラフをかく', '反比例のグラフを見て式'], 3: ['比例と反比例のグラフの式', '比例と反比例の交点', '反比例の変域'] } },
  { id: '2A', g: 2, name: '一次関数のグラフ', gen: genLine, form: 'expr',
    types: { 1: ['傾きと切片を読む', '直線をかく', '直線の式を読む'], 2: ['直線をかく（傾きが分数）', '直線の式を読む（傾きが分数）', '方程式 ax＋by＝c のグラフ', '軸に平行な直線'], 3: ['連立方程式とグラフ', '2直線の交点を計算', '変域のあるグラフ', '切片が目もりの上にない直線', '三角形の面積'] } },
  { id: '2B', g: 2, name: '一次関数の式を求める', gen: genLineEq, form: 'expr',
    types: { 1: ['傾きと切片から', '傾きと1点から', '切片と1点から', 'y の増加量'], 2: ['2点から', '平行な直線と1点から', '傾き（分数）と1点から'], 3: ['2点から（傾きが分数）', '増加量と1点から', '変域から'] } },
  { id: '3A', g: 3, name: '関数 y＝ax² のグラフ', gen: genPara, form: 'expr',
    types: { 1: ['放物線をかく', '放物線の式を読む', 'y＝ax² の式を求める', 'y の値を求める'], 2: ['放物線をかく（いろいろな分数）', '放物線の式を読む（いろいろな分数）', '変化の割合', 'y の変域'], 3: ['放物線と直線の交点', '放物線上の2点を通る直線', '三角形の面積', '変域から a を求める', '変化の割合から a を求める'] } },
];
for (const u of GRAPH_UNITS) { u.idx = UNITS.length; UNITS.push(u); UNIT_BY_ID[u.id] = u; }
