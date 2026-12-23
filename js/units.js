'use strict';
/* =========================================================
 *  単元ごとの問題ジェネレーター
 *  gen(rng, level(1-3), o{ int, t, cfg }) → { ins, q, a, steps }
 *    o.t   : 問題の型（UNITS[].types[level] の番号）
 *    ins   : 指示文   q : 問題（HTML）   a : 答え（HTML）
 *    steps : 解説の途中式（HTML の配列）
 * ========================================================= */

const INS_CALC = '計算しなさい。';
const X = P.v('x'), Y = P.v('y');
const xEq = (q, v = 'x') => H.v(v) + op('=') + fn(q, 'bare');
const eqL = (s) => op('=') + s;
const cond = (pairs) => TXT ? '' : `<span class="cond">${pairs.map(([k, v]) => H.v(k) + op('=') + fn(v, 'bare')).join('，')} のとき</span>`;
function divisors(n) { n = Math.abs(n); const d = []; for (let i = 1; i <= n; i++) if (n % i === 0) d.push(i); return d; }
const pm = (r) => r.pick(['+', MINUS]);
const sgn = (o) => (o === '+' ? 1 : -1);
const N_ = (v, mode = 'paren', dec = false) => E.n(v, mode, dec);
const termsOf = (p) => p.terms().map(tm => new P([tm]));
const mul = (...fs) => E.prod(fs.flatMap((f, i) => (i ? ['×', f] : [f])));

/* ---- くわしい解説の途中の式（ふつうの解説には出ない。乱数は使わない） ---- */
/** 積が a×b になる2数の組を書き出し、和をくらべて見つける */
function pairDt(a, b) {
  const c = a * b, s = a + b, list = [];
  for (const d of divisors(c)) {
    const e = Math.abs(c) / d; if (d > e) break;
    // 積が正なら同じ符号（和と同じ符号）、負ならちがう符号（大きい方が和と同じ符号）
    const u = c > 0 ? (s < 0 ? -d : d) : (s < 0 ? d : -d), v = s < 0 ? -e : e;
    list.push(`<span class="nw">${fn(v, 'bare')} と ${fn(u, 'bare')}（和 ${fn(u + v, 'bare')}）</span>`);
  }
  return dt(`積が ${fn(c, 'bare')} になる2数を書き出し、和が ${fn(s, 'bare')} のものをさがす：${list.join('、')}`, '');
}
/** 各項を「共通因数×残り」の形に書き直す */
const commonDt = (k, inner) => dt('各項を、共通因数とのかけ算で書く', termsOf(inner).map((t, i) => {
  const neg = t.lead().c.n < 0;
  return (neg ? (i ? op(MINUS) : MINUS) : i ? op('+') : '') + fp(k) + op('×') + fp(neg ? t.scale(-1) : t);
}).join(''));
/** (F)(G)＝0 → F＝0 または G＝0 */
const zeroDt = (F, G) => (fp(F) === fp(G) ? dt('2乗して0になるのは、かっこの中が0のとき', fp(F) + op('=') + '0')
  : dt('かけて0になるので、どちらかが0', fp(F) + op('=') + '0 または ' + fp(G) + op('=') + '0'));
/** 解の公式に a・b・c を入れた式 */
const formulaDt = (A, B, C) => dt(`公式に a＝${fn(A, 'bare')}、b＝${fn(B, 'bare')}、c＝${fn(C, 'bare')} を入れる`,
  H.v('x') + op('=') + H.frac(fn(-B, 'bare') + op('±') + H.sqrt(fn(B, 'paren') + H.sup(2) + op(MINUS) + '4' + op('×') + fn(A, 'paren') + op('×') + fn(C, 'paren')), '2' + op('×') + fn(A, 'paren')));
/** 代入法の最後：①の右辺（a×文字＋b）に、わかった数を入れた式 */
const substDt = (v, ov, a, b, val) => dt(`①の ${v} に ${fn(val, 'bare')} を入れる`,
  H.v(ov) + op('=') + (Math.abs(a) === 1 ? (a < 0 ? MINUS + fn(val, 'paren') : fn(val, 'bare')) : fn(a, 'bare') + op('×') + fn(val, 'paren')) + (b ? op(b < 0 ? MINUS : '+') + Math.abs(b) : ''));

/** 同類項をまとめる途中式：list はかっこをはずした後の項（単項式の P） */
function combSteps(list) {
  const steps = [eqL(seqH(list))];
  const grouped = [...list].sort((a, b) => cmpTerm(a.lead(), b.lead()));
  const g = seqH(grouped);
  if (g !== seqH(list)) steps.push(eqL(g));
  return steps;
}
/** 多項式に値を代入した式の木 */
function subAst(p, env, order) {
  const tms = order ? order.map(x => x.lead()) : p.terms();
  return E.sum(tms.map((tm, i) => {
    const vs = sortVars(Object.keys(tm.v)), fs = [];
    const inC = i === 0 && tm.c.n < 0 && !tm.c.abs().eq(1);
    if (!tm.c.abs().eq(1) || !vs.length) fs.push(E.n(inC ? tm.c : tm.c.abs(), 'bare'));
    for (const k of vs) { const val = Q.of(env[k]); fs.push(tm.v[k] > 1 ? E.w(E.n(val, 'paren'), tm.v[k]) : E.n(val, 'paren')); }
    return [tm.c.n < 0 && !inC ? -1 : 1, fs.length === 1 ? fs[0] : mul(...fs)];
  }));
}
function subSteps(p, env, order) { const ast = subAst(p, env, order); return [lbl('代入して') + fe(ast), ...evalSteps(ast)]; }

/** 一次方程式 L = R を解く途中式 */
function linSteps(L, R, v = 'x') {
  const A = L.coef({ [v]: 1 }).sub(R.coef({ [v]: 1 }));
  const B = R.coef().sub(L.coef());
  if (A.isZero) retry();
  const sol = B.div(A), steps = [];
  const isAxB = L.size === 1 && !L.coef({ [v]: 1 }).isZero && R.size <= 1 && R.coef({ [v]: 1 }).isZero;
  if (!isAxB) {
    // くわしい解説：文字の項を左辺、数の項を右辺に集めた式（移項した項は符号が変わる）
    const xs = [L.coef({ [v]: 1 }), R.coef({ [v]: 1 }).neg()].filter(c => !c.isZero).map(c => P.v(v, c));
    const cs = [R.coef(), L.coef().neg()].filter(c => !c.isZero).map(c => P.c(c));
    if (xs.length > 1 || cs.length > 1) steps.push(dt(`${v}の項を左辺に、数の項を右辺に移す（移した項は符号が変わる）`, (xs.length ? seqH(xs) : '0') + op('=') + (cs.length ? seqH(cs) : '0')));
    steps.push(lbl('移項して') + fp(P.v(v, A)) + op('=') + fn(B, 'bare'));
  }
  if (!A.eq(1)) {
    steps.push(dt(`${v}の係数を1にするため、両辺を同じ数でわる`, fp(P.v(v, A)) + op('÷') + fn(A, 'paren') + op('=') + fn(B, 'bare') + op('÷') + fn(A, 'paren')));
    steps.push(lbl(`両辺を${fn(A, 'bare')}でわって`) + xEq(sol, v));
  }
  return { sol, steps };
}

/* ======================= 中1 ======================= */

function genAddSub(r, lv, o) {
  const t = o.t;
  let node;
  if (lv === 3 && t === 2) return genFracDec(r, o.n);
  if (lv === 1 && (t === 3 || t === 4)) { // 版4から：同じ符号どうし／ちがう符号のたし算
    const n = o.n || 2;
    let signs;
    if (t === 3) signs = Array(n).fill(r.chance(0.5) ? 1 : -1);
    else do { signs = [...Array(n)].map(() => (r.chance(0.5) ? 1 : -1)); } while (signs.every(x => x === signs[0]));
    const vals = signs.map(s => s * r.int(1, 10));
    node = E.sum(vals.map(v => [1, N_(v, 'signed')]));
    const ans = ev(node).n;
    if (ans === 0) retry();
    const p = exprProblem(INS_CALC, node);
    // 2つの数のときは教科書どおりの途中式：(−3)＋(−5)＝−(3＋5)、(＋3)＋(−5)＝−(5−3)
    if (n === 2) {
      const [a, b] = vals.map(Math.abs), sg = ans < 0 ? MINUS : '+';
      p.steps = [...signDt(new Q(vals[0]), new Q(vals[1])), t === 3 ? eqL(sg + '(' + a + op('+') + b + ')') : eqL(sg + '(' + Math.max(a, b) + op(MINUS) + Math.min(a, b) + ')')];
    }
    return p;
  }
  if (lv === 1 && t === 2) { // かっこなし：−5＋2、−7−3 の形
    const vals = [...Array(o.n || 2)].map(() => r.nz(1, 10));
    node = E.sum(vals.map((v, i) => (i === 0 ? [1, N_(v, 'bare')] : [Math.sign(v), N_(Math.abs(v), 'bare')])));
    if (ev(node).n === 0) retry(); // −2＋2 のような答えが 0 の問題は出さない
    // 版2から：8＋8 のように正の数だけで終わる問題は出さない（先頭が負の数か、答えが負の数）
    if (o.ver >= 2 && vals[0] > 0 && ev(node).n > 0) retry();
    if (vals.length === 2) { // 解説：−5＋2＝−(5−2)、−3−4＝−(3＋4) のように絶対値で考える
      const p = exprProblem(INS_CALC, node), [a, b] = vals.map(Math.abs), sg = ev(node).n < 0 ? MINUS : '+';
      p.steps = [...signDt(new Q(vals[0]), new Q(vals[1])), Math.sign(vals[0]) === Math.sign(vals[1]) ? eqL(sg + '(' + a + op('+') + b + ')') : eqL(sg + '(' + Math.max(a, b) + op(MINUS) + Math.min(a, b) + ')')];
      return p;
    }
  } else if (lv === 1 && o.n && o.n !== 2) { // 項の数を指定：加法だけ／減法だけを n 項
    const vals = [...Array(o.n)].map(() => r.nz(1, 10));
    node = E.sum(vals.map((v, i) => [i === 0 || t === 0 ? 1 : -1, N_(v, 'signed')]));
  } else if (lv === 1) {
    const a = r.nz(1, 10), b = r.nz(1, 10);
    node = E.sum([[1, N_(a, 'signed')], [t === 0 ? 1 : -1, N_(b, 'signed')]]);
  } else if (lv === 2) {
    const n = o.n || r.int(3, 4), vals = [...Array(n)].map(() => r.nz(1, 20));
    if (t === 0) node = E.sum(vals.map((v, i) => [i === 0 ? 1 : sgn(pm(r)), N_(v, 'signed')]));
    else {
      node = E.sum(vals.map((v, i) => (i === 0 ? [1, N_(v, 'bare')] : [Math.sign(v), N_(Math.abs(v), 'bare')])));
      // 版3から：12＋5＋8 のように正の数だけで進む問題は出さない（先頭が負の数か、途中・答えで負の数になる）
      if (o.ver >= 3 && vals[0] > 0 && vals.every((_, i) => vals.slice(0, i + 1).reduce((a, x) => a + x, 0) >= 0)) retry();
    }
  } else {
    const dec = t === 0, n = o.n || r.int(2, 3), vals = [];
    for (let i = 0; i < n; i++) { let f; do { f = dec ? new Q(r.nz(1, 60), 10) : new Q(r.nz(1, 7), r.int(2, 6)); } while (f.isInt); vals.push(f); }
    node = E.sum(vals.map((v, i) => [i === 0 ? 1 : sgn(pm(r)), N_(v, 'signed', dec)]));
  }
  return exprProblem(INS_CALC, node);
}

function genMulDiv(r, lv, o) {
  const t = o.t;
  let node;
  if (lv === 1 && t === 2) return genMulTwoDigit(r);
  if (lv === 2 && t === 3) return genDivMulFrac(r);
  if (o.n && o.n !== ({ 1: 2, 2: 3, 3: t === 2 ? 3 : 2 })[lv]) return mulDivN(r, lv, t, o.n);
  if (lv === 1) {
    const a = r.nz(1, 9), b = r.nz(1, 9);
    node = t === 0 ? E.prod([N_(a), '×', N_(b)]) : E.prod([N_(a * b), '÷', N_(b)]);
  } else if (lv === 2) {
    if (t === 0) node = E.prod([N_(r.nz(1, 9)), '×', N_(r.nz(1, 9)), '×', N_(r.nz(2, 6))]);
    else if (t === 1) { const b = r.nz(2, 9), c = r.nz(2, 9), a = (Math.abs(c) / gcd(b, c)) * r.nz(1, 4); node = E.prod([N_(a), '×', N_(b), '÷', N_(c)]); }
    else { const b = r.nz(2, 9), m = r.nz(1, 6); node = E.prod([N_(b * m), '÷', N_(b), '×', N_(r.nz(2, 9))]); }
  } else {
    const fr = () => { let f; do { f = new Q(r.nz(1, 9), r.int(2, 9)); } while (f.isInt); return f; };
    if (t === 0) node = E.prod([N_(fr()), '×', N_(fr())]);
    else if (t === 1) node = E.prod([N_(r.chance(0.5) ? fr() : new Q(r.nz(2, 12))), '÷', N_(fr())]);
    else node = E.prod([N_(fr()), '÷', N_(fr()), '×', N_(r.nz(2, 9))]);
  }
  return exprProblem(INS_CALC, node);
}

/** 数の個数を指定した乗除（n 個の数）。わり算の答えは整数になるように作る */
function mulDivN(r, lv, t, n) {
  // 演算の並び：乗法だけ／除法だけ／×÷ を交互（型に合わせる）
  const ops = [...Array(n - 1)].map((_, k) => {
    if (lv === 1) return t === 0 ? '×' : '÷';
    if (lv === 2) return t === 0 ? '×' : (k % 2 === 0) === (t === 1) ? '×' : '÷';
    return t === 0 ? '×' : t === 1 ? '÷' : (k % 2 === 0 ? '÷' : '×');
  });
  let vals;
  if (lv === 3) {
    const fr = () => { let f; do { f = new Q(r.nz(1, 9), r.int(2, 9)); } while (f.isInt); return f; };
    vals = [...Array(n)].map(fr);
  } else {
    const small = n >= 4 ? 5 : 9;
    vals = [...Array(n)].map(() => r.nz(2, small));
    // 先頭の数を「わる数すべての積」の倍数にして、左から計算しても整数になるようにする
    const divs = vals.slice(1).filter((_, k) => ops[k] === '÷').reduce((a, b) => a * Math.abs(b), 1);
    vals[0] = divs * r.nz(1, divs > 1 ? 3 : small);
    if (Math.abs(vals[0]) > 400) retry();
    vals = vals.map(v => new Q(v));
  }
  const list = [N_(vals[0])];
  ops.forEach((op_, k) => list.push(op_, N_(vals[k + 1])));
  const node = E.prod(list);
  const v = ev(node);
  if (Math.abs(v.n) > 5000 || v.d > 2000) retry();
  return exprProblem(INS_CALC, node);
}

function genMixed(r, lv, o) {
  const t = o.t;
  if (lv === 2 && t === 4) return genSubDivFrac(r);
  if (lv === 3 && t === 4) return o.ver >= 6 && r.chance(0.5) ? genNumBrace2(r) : genNumBrace(r);
  if (lv === 3 && t >= 5) return genMixedExtra(r, ['frac', 'fracBr', 'pow'][t - 5]);
  let node;
  const P_ = (...l) => E.prod(l);
  if (lv === 1) {
    if (t === 0) node = E.sum([[1, N_(r.nz(1, 15), 'bare')], [1, P_(N_(r.nz(1, 9)), '×', N_(r.nz(1, 9)))]]);
    else if (t === 1) node = E.sum([[1, N_(r.nz(1, 15), 'bare')], [-1, P_(N_(r.nz(1, 9)), '×', N_(r.nz(1, 9)))]]);
    else if (t === 2) node = E.sum([[1, P_(N_(r.nz(1, 9), 'bare'), '×', N_(r.nz(1, 9)))], [sgn(pm(r)), N_(r.int(1, 15), 'bare')]]);
    else { const c = r.nz(2, 9), m = r.nz(1, 9); node = E.sum([[1, N_(r.nz(1, 15), 'bare')], [sgn(pm(r)), P_(N_(c * m), '÷', N_(c))]]); }
  } else if (lv === 2) {
    if (t === 0) node = P_(N_(r.nz(2, 9), 'bare'), '×', E.par(E.sum([[1, N_(r.nz(1, 12), 'bare')], [sgn(pm(r)), N_(r.nz(1, 12))]])));
    else if (t === 1) { const c = r.nz(2, 9), m = r.nz(1, 8), b = r.nz(1, 12), a = c * m + b; if (a === 0) retry(); node = P_(E.par(E.sum([[1, N_(a, 'bare')], [-1, N_(b)]])), '÷', N_(c)); }
    else if (t === 2) node = E.sum([[1, N_(r.nz(1, 15), 'bare')], [-1, P_(N_(r.nz(1, 9)), '×', N_(r.nz(1, 9)))], [1, N_(r.nz(1, 15))]]);
    else { const b = r.nz(2, 9), m = r.nz(1, 9); node = E.sum([[1, P_(N_(b * m, 'bare'), '÷', N_(b))], [-1, P_(N_(r.nz(1, 9)), '×', N_(r.nz(1, 9)))]]); }
  } else {
    if (t === 0) node = E.sum([[1, P_(N_(r.nz(1, 6), 'bare'), '×', E.w(N_(r.nz(2, 5)), 2))], [-1, N_(r.nz(1, 15))]]);
    else if (t === 1) { const b = -r.pick([2, 3]), d = r.pick(divisors(b ** 3).filter(x => x > 1)) * r.pick([1, -1]); node = E.sum([[1, P_(E.w(N_(b), 3), '÷', N_(d))], [1, N_(r.nz(1, 12))]]); }
    else if (t === 2) node = E.sum([[-1, E.w(N_(r.int(2, 5)), 2)], [1, P_(N_(r.nz(1, 9)), '×', N_(r.nz(1, 9)))]]);
    else node = E.sum([[1, N_(r.nz(1, 15), 'bare')], [-1, P_(E.par(E.sum([[1, N_(r.nz(1, 9), 'bare')], [-1, N_(r.nz(1, 9))]])), '×', N_(r.nz(2, 6)))]]);
  }
  return exprProblem(INS_CALC, node);
}

function genPower(r, lv, o) {
  const t = o.t;
  if (lv === 2 && t === 4) return genPowSum(r);
  let node;
  if (lv === 1) {
    if (t === 0) node = E.w(N_(-r.int(1, 9)), 2);
    else if (t === 1) node = E.sum([[-1, E.w(N_(r.int(2, 9)), 2)]]);
    else if (t === 2) node = E.w(N_(-r.int(1, 5)), 3);
    else node = E.sum([[1, E.w(N_(r.int(2, 5)), r.pick([2, 3]))], [sgn(pm(r)), N_(r.int(1, 9))]]);
  } else if (lv === 2) {
    if (t === 0) node = mul(E.w(N_(-r.int(2, 3)), r.pick([2, 3])), N_(r.nz(2, 9)));
    else if (t === 1) node = E.sum([[-1, mul(E.w(N_(r.int(2, 4)), 2), E.w(N_(-r.int(2, 4)), 2))]]);
    else if (t === 2) node = E.sum([[1, E.w(N_(r.int(2, 3)), 3)], [-1, E.w(N_(-r.int(2, 4)), 2)]]);
    else node = E.sum([[1, mul(E.w(N_(-1), r.int(2, 5)), N_(r.nz(2, 9)))], [-1, N_(r.nz(1, 9))]]);
  } else {
    const fr = () => { let f; do { f = new Q(r.nz(1, 5), r.int(2, 5)); } while (f.isInt); return f; };
    if (t === 0) node = E.w(N_(fr()), 2);
    else if (t === 1) node = E.sum([[-1, E.w(N_(fr().abs()), 2)]]);
    else { const f = fr(); node = t === 2 ? mul(E.w(N_(f), 2), N_(r.nz(1, 3) * f.d * f.d)) : E.prod([E.w(N_(-r.pick([2, 3])), 3), '÷', E.w(N_(f), 2)]); }
  }
  return exprProblem(INS_CALC, node);
}

function genPrime(r, lv) {
  const cfg = [null,
    { ps: [2, 2, 2, 3, 3, 5, 7], lo: 12, hi: 100 },
    { ps: [2, 2, 3, 3, 5, 7, 11, 13], lo: 100, hi: 500 },
    { ps: [2, 2, 3, 3, 5, 7, 11, 13, 17], lo: 500, hi: 3000 }][lv];
  for (let k = 0; k < 300; k++) {
    const m = r.int(2, lv + 3), fs = []; let n = 1;
    for (let i = 0; i < m; i++) { const p = r.pick(cfg.ps); fs.push(p); n *= p; }
    if (n < cfg.lo || n > cfg.hi) continue;
    fs.sort((a, b) => a - b);
    const cnt = {}; fs.forEach(p => cnt[p] = (cnt[p] || 0) + 1);
    const a = Object.keys(cnt).map(Number).sort((x, y) => x - y).map(p => p + (cnt[p] > 1 ? H.sup(cnt[p]) : '')).join(op('×'));
    const steps = []; let cur = n;
    for (const p of fs) { if (cur === p) break; steps.push(lbl(`${p}でわる`) + `${cur}${op('÷')}${p}${op('=')}${cur / p}`); cur /= p; }
    steps.push(lbl('わった数をかけ合わせて') + n + op('=') + fs.join(op('×')));
    return { ins: '素因数分解しなさい。', q: String(n), a, steps };
  }
  retry();
}

function genRatio(r, lv, o) {
  const xv = H.v('x'), ins = '比例式を解きなさい。';
  if (lv <= 2) {
    let vals;
    if (o.int || lv === 1) {
      const p = r.int(1, 9), qq = r.int(1, 9), k1 = r.int(1, lv === 1 ? 5 : 9), k2 = r.int(2, lv === 1 ? 6 : 9);
      if (k1 === k2 || p === qq) retry();
      vals = [p * k1, qq * k1, p * k2, qq * k2];
    } else vals = [r.int(2, 15), r.int(2, 15), r.int(2, 15), r.int(2, 15)];
    const pos = o.t, [a, b, c, d] = vals;
    const sides = vals.map(String); sides[pos] = xv;
    const q = sides[0] + op(':') + sides[1] + op('=') + sides[2] + op(':') + sides[3];
    let coef, k;
    if (pos === 0) { coef = d; k = b * c; } else if (pos === 3) { coef = a; k = b * c; }
    else if (pos === 1) { coef = c; k = a * d; } else { coef = b; k = a * d; }
    const sol = new Q(k, coef);
    const steps = [lbl('外側の積＝内側の積より') + fp(P.v('x', coef)) + op('=') + k];
    if (coef !== 1) steps.push(lbl(`両辺を${coef}でわって`) + xEq(sol));
    return { ins, q, a: xEq(sol), steps };
  }
  if (o.t === 0) {
    let a, b, c, Xv; const m = r.nz(1, 9);
    if (o.int) { const p = r.int(1, 9), qq = r.int(1, 9), k1 = r.int(1, 5), k2 = r.int(1, 5); Xv = p * k1; a = qq * k1; b = p * k2; c = qq * k2; if (Xv - m === 0) retry(); }
    else { a = r.int(2, 12); b = r.int(2, 12); c = r.int(2, 12); }
    const A = X.add(m);
    const q = fp(A, { paren: true }) + op(':') + a + op('=') + b + op(':') + c;
    const L = A.scale(c), R = P.c(a * b);
    const st = [lbl('外側の積＝内側の積より') + c + fp(A, { paren: true }) + op('=') + (a * b), lbl('かっこをはずして') + eqH(L, R)];
    const { sol, steps } = linSteps(L, R);
    return { ins, q, a: xEq(sol), steps: [...st, ...steps] };
  }
  for (let k = 0; k < 100; k++) {
    const a = r.int(1, 9), b = r.int(2, 9), m = r.nz(1, 9);
    if (a === b) continue;
    const sol = new Q(a * m, b - a);
    if ((o.int && !sol.isInt) || sol.n <= 0 || sol.add(m).n <= 0) continue;
    const q = a + op(':') + xv + op('=') + b + op(':') + fp(X.add(m), { paren: true });
    const L = X.add(m).scale(a), R = X.scale(b);
    const st = [lbl('外側の積＝内側の積より') + a + fp(X.add(m), { paren: true }) + op('=') + b + xv, lbl('かっこをはずして') + eqH(L, R)];
    const { steps } = linSteps(L, R);
    return { ins, q, a: xEq(sol), steps: [...st, ...steps] };
  }
  retry();
}

function genLinExpr(r, lv, o) {
  if (lv === 1 && o.t === 4) return genFracCoefMul(r);
  if (lv === 2 && o.t >= 3) return genLinExtra(r, o.t === 3 ? 'fracMul' : 'divFrac', o);
  if (lv === 3 && o.t >= 2) return genLinExtra(r, o.t === 2 ? 'fracDist' : 'brace');
  const vn = r.pick(['x', 'a']), V = P.v(vn), t = o.t;
  const lin = (a, b) => V.scale(a).add(b);
  let q, res, frac = false, steps = [];
  if (lv === 1) {
    if (t === 0) {
      const a = r.nz(1, 9), b = r.nz(1, 9);
      q = seqH([V.scale(a), V.scale(b)]); res = V.scale(a + b);
      steps.push(eqL('(' + fn(a, 'bare') + op(b < 0 ? MINUS : '+') + Math.abs(b) + ')' + H.v(vn)));
    } else if (t === 1) {
      const list = r.shuffle([V.scale(r.nz(1, 9)), P.c(r.nz(1, 9)), V.scale(r.nz(1, 9)), P.c(r.nz(1, 9))]);
      q = seqH(list); res = list.reduce((s, x) => s.add(x), new P());
      const g = [...list].sort((a, b) => cmpTerm(a.lead(), b.lead()));
      if (seqH(g) !== q) steps.push(lbl('同類項を集めて') + seqH(g));
    } else if (t === 2) {
      const k = r.nz(2, 9), a = r.nz(1, 9);
      q = fn(k, 'bare') + op('×') + fp(V.scale(a), { paren: a < 0 }); res = V.scale(k * a);
      steps.push(eqL(fn(k, 'bare') + op('×') + fn(a, 'paren') + op('×') + H.v(vn)));
    } else {
      const k = r.nz(2, 9), m = r.nz(1, 9);
      q = fp(V.scale(k * m)) + op('÷') + fn(k); res = V.scale(m);
      steps.push(eqL(fp(V.scale(k * m)) + op('×') + fn(new Q(1, k), 'paren')));
    }
  } else if (lv === 2) {
    if (t === 0) {
      const A = lin(r.nz(1, 9), r.nz(1, 9)), B = lin(r.nz(1, 9), r.nz(1, 9)), s = sgn(pm(r));
      q = fp(A, { paren: true }) + op(s > 0 ? '+' : MINUS) + fp(B, { paren: true }); res = A.add(B.scale(s));
      steps = combSteps([...termsOf(A), ...termsOf(B.scale(s))]);
    } else if (t === 1) {
      const k = r.nz(2, 9), A = lin(r.nz(1, 9), r.nz(1, 9));
      q = fn(k, 'bare') + fp(A, { paren: true }); res = A.scale(k);
      steps.push(eqL(termsOf(A).map((tm, i) => (i ? op('+') : '') + fn(k, i ? 'paren' : 'bare') + op('×') + fp(tm, { paren: tm.lead().c.n < 0 })).join('')));
    } else {
      const k = r.nz(2, 6), A = lin(k * r.nz(1, 5), k * r.nz(1, 5));
      q = fp(A, { paren: true }) + op('÷') + fn(k); res = A.scale(new Q(1, k));
      steps.push(eqL(termsOf(A).map((tm, i) => (i ? op('+') : '') + fp(tm, { paren: i > 0 && tm.lead().c.n < 0 }) + op('÷') + fn(k)).join('')));
    }
  } else if (t === 0) {
    const k = r.nz(2, 6), m = r.nz(2, 6), A = lin(r.nz(1, 9), r.nz(1, 9)), B = lin(r.nz(1, 9), r.nz(1, 9));
    q = fn(k, 'bare') + fp(A, { paren: true }) + op(m < 0 ? MINUS : '+') + Math.abs(m) + fp(B, { paren: true });
    res = A.scale(k).add(B.scale(m));
    steps = combSteps([...termsOf(A.scale(k)), ...termsOf(B.scale(m))]);
  } else {
    const p = r.int(2, 5); let qq; do { qq = r.int(2, 6); } while (qq === p);
    const A = lin(r.nz(1, 5), r.nz(1, 9)), B = lin(r.nz(1, 5), r.nz(1, 9)), s = sgn(pm(r)), L = lcm(p, qq);
    q = H.frac(fp(A), p) + op(s > 0 ? '+' : MINUS) + H.frac(fp(B), qq);
    res = A.scale(new Q(1, p)).add(B.scale(new Q(s, qq))); frac = true;
    const c1 = L / p, c2 = L / qq, co = (c) => (c === 1 ? '' : c);
    steps.push(lbl('通分して') + H.frac(co(c1) + fp(A, { paren: c1 !== 1 }) + op(s > 0 ? '+' : MINUS) + co(c2) + fp(B, { paren: true }), L));
    steps.push(eqL(H.frac(seqH([...termsOf(A.scale(c1)), ...termsOf(B.scale(s * c2))]), L)));
    const N2 = A.scale(c1).add(B.scale(s * c2));
    if (!N2.isZero) steps.push(eqL(H.frac(fp(N2), L)));
  }
  if (res.isZero) retry();
  return { ins: INS_CALC, q, a: frac ? fpFrac(res) : fp(res), steps };
}

function genEval1(r, lv, o) {
  const t = o.t, ins = '式の値を求めなさい。';
  let expr, env, qe, order;
  if (lv === 1) {
    env = { x: r.nz(1, 6) };
    if (t === 0) expr = X.scale(r.nz(2, 9)).add(r.nz(1, 9));
    else if (t === 1) { const a = r.nz(1, 9), b = r.int(2, 9); expr = P.c(a).sub(X.scale(b)); order = [P.c(a), X.scale(-b)]; qe = seqH(order); }
    else expr = X.scale(r.nz(1, 9));
  } else if (lv === 2) {
    env = { x: r.nz(1, 5) };
    if (t === 0) expr = P.v('x', r.nz(1, 5), 2);
    else if (t === 1) expr = P.v('x', 1, 2).add(X.scale(r.nz(1, 9)));
    else {
      const a = env.x * r.nz(1, 6);
      const node = E.sum([[Math.sign(a), E.f(N_(Math.abs(a), 'bare'), N_(env.x))]]);
      qe = (a < 0 ? MINUS : '') + H.frac(Math.abs(a), H.v('x'));
      return { ins, q: cond([['x', env.x]]) + qe, a: fn(new Q(a, env.x), 'bare'), steps: [lbl('代入して') + fe(node), ...evalSteps(node)] };
    }
  } else {
    env = { x: r.nz(1, 5), y: r.nz(1, 5) };
    if (t === 0) expr = X.scale(r.nz(1, 6)).add(Y.scale(r.nz(1, 6)));
    else if (t === 1) expr = P.v('x', 1, 2).add(new P([{ c: r.nz(1, 4), v: { x: 1, y: 1 } }]));
    else expr = new P([{ c: -1, v: { x: 2, y: 1 } }]).add(Y.scale(r.nz(1, 5)));
  }
  const pairs = Object.keys(env).map(k => [k, env[k]]);
  return { ins, q: cond(pairs) + (qe || fp(expr)), a: fn(expr.eval(env), 'bare'), steps: subSteps(expr, env, order) };
}

function genLinEq(r, lv, o) {
  const t = o.t, ins = '方程式を解きなさい。';
  if (lv === 3 && t === 3) return genLinEqFrac(r, o);
  if (lv === 3 && t >= 4) return genLinEqExtra(r, o, ['dec', 'paren2', 'fracMul'][t - 4]);
  let L, R, qH;
  const pre = [];
  if (lv === 1) {
    const s = r.nz(1, 9);
    if (t === 0) { const a = r.nz(1, 9); L = X.add(a); R = P.c(s + a); qH = eqH(L, R); }
    else if (t === 1) { const a = r.nz(2, 9); L = X.scale(a); R = P.c(o.int ? a * s : r.nz(1, 20)); qH = eqH(L, R); }
    else if (t === 2) { const a = r.nz(2, 9), b = r.nz(1, 9); L = X.scale(a).add(b); R = P.c(o.int ? a * s + b : r.nz(1, 20)); qH = eqH(L, R); }
    else if (t === 3) { const a = r.nz(1, 9); L = P.c(a).sub(X); R = P.c(a - s); qH = seqH([P.c(a), X.scale(-1)]) + op('=') + fp(R); }
    else { const a = r.int(2, 6); qH = eqH(X.scale(new Q(1, a)), P.c(s), { fv: true }); return { ins, q: qH, a: xEq(s * a), steps: [lbl(`両辺に${a}をかけて`) + xEq(s * a)] }; }
  } else if (lv === 2) {
    const a = r.nz(1, 9); let c; do { c = r.nz(1, 9); } while (c === a);
    const b = r.nz(1, 12), s = r.nz(1, 9), d = o.int ? (a - c) * s + b : r.nz(1, 12);
    L = X.scale(a).add(b); R = X.scale(c).add(d);
    qH = t === 1 ? seqH([P.c(b), X.scale(a)]) + op('=') + fp(R) : eqH(L, R);
  } else if (t === 0) {
    const a = r.nz(2, 6), b = r.nz(1, 9); let c; do { c = r.nz(2, 6); } while (c === a);
    const d = r.nz(1, 9), s = r.nz(1, 9), LL = X.add(b).scale(a), RR = X.add(d).scale(c);
    const e = o.int ? LL.eval({ x: s }).sub(RR.eval({ x: s })) : new Q(r.nz(1, 15));
    qH = fn(a, 'bare') + fp(X.add(b), { paren: true }) + op('=') + fn(c, 'bare') + fp(X.add(d), { paren: true }) +
      (e.isZero ? '' : op(e.n < 0 ? MINUS : '+') + fn(e.abs(), 'bare'));
    L = LL; R = RR.add(e);
    pre.push(lbl('かっこをはずして') + eqH(L, R));
  } else if (t === 1) {
    const p = r.int(2, 5); let qq; do { qq = r.int(2, 6); } while (qq === p);
    let a, b;
    if (o.int) { const s = r.nz(1, 9), m = r.nz(1, 4); a = p * m - s; b = m * qq - s; }
    else { a = r.nz(1, 9); b = r.nz(1, 9); }
    if (a === 0 || b === 0) retry();
    const A = X.add(a), B = X.add(b), l = lcm(p, qq);
    qH = H.frac(fp(A), p) + op('=') + H.frac(fp(B), qq);
    L = A.scale(l / p); R = B.scale(l / qq);
    pre.push(lbl(`両辺に${l}をかけて`) + (l / p === 1 ? fp(A) : (l / p) + fp(A, { paren: true })) + op('=') + (l / qq === 1 ? fp(B) : (l / qq) + fp(B, { paren: true })));
    pre.push(lbl('かっこをはずして') + eqH(L, R));
  } else {
    const s = r.nz(1, 9), a = r.nz(1, 9); let c; do { c = r.nz(1, 9); } while (c === a);
    const b = r.nz(1, 30), d = o.int ? (a - c) * s + b : r.nz(1, 30);
    if (d === 0) retry();
    qH = eqH(X.scale(new Q(a, 10)).add(new Q(b, 10)), X.scale(new Q(c, 10)).add(new Q(d, 10)), { dec: true });
    L = X.scale(a).add(b); R = X.scale(c).add(d);
    pre.push(lbl('両辺に10をかけて') + eqH(L, R));
  }
  const { sol, steps } = linSteps(L, R);
  return { ins, q: qH, a: xEq(sol), steps: [...pre, ...steps] };
}

/* ======================= 中2 ======================= */

function genPolyAdd(r, lv, o) {
  if (lv === 1 && o.t === 2) return genPolyExtra(r, 'three');
  if (lv === 2 && o.t >= 2) return genPolyExtra(r, o.t === 2 ? 'div' : 'fracMul');
  if (lv === 3 && o.t === 1) return genPolyExtra(r, 'brace');
  if (lv === 3 && o.t >= 2) return genPolyExtra2(r, o.t === 2 ? 'frac3' : 'fracDist');
  const [u, w] = r.pick([['x', 'y'], ['a', 'b']]), U = P.v(u), W = P.v(w), t = o.t;
  // かっこの中の項の数を指定したとき：決まった順に n 項
  const polyN = (pool) => pool.slice(0, o.n).reduce((acc, m) => acc.add(m.scale(r.nz(1, deg(m.lead().v) === 2 ? 5 : 9))), new P());
  const L2 = () => (o.n ? polyN([U, W, P.c(1), P.v(u, 1, 2)]) : U.scale(r.nz(1, 9)).add(W.scale(r.nz(1, 9))));
  let q, res, frac = false, steps;
  if (lv === 1) {
    if (t === 0) { const A = L2(), B = L2(), s = sgn(pm(r)); q = fp(A, { paren: true }) + op(s > 0 ? '+' : MINUS) + fp(B, { paren: true }); res = A.add(B.scale(s)); steps = combSteps([...termsOf(A), ...termsOf(B.scale(s))]); }
    else { const list = r.shuffle([U.scale(r.nz(1, 9)), W.scale(r.nz(1, 9)), U.scale(r.nz(1, 9)), W.scale(r.nz(1, 9))]); q = seqH(list); res = list.reduce((s, x) => s.add(x), new P()); steps = combSteps(list).slice(1); }
  } else if (lv === 2) {
    if (t === 0) {
      const k = r.nz(2, 5), m = r.nz(2, 5), A = L2(), B = L2();
      q = fn(k, 'bare') + fp(A, { paren: true }) + op(m < 0 ? MINUS : '+') + Math.abs(m) + fp(B, { paren: true });
      res = A.scale(k).add(B.scale(m)); steps = combSteps([...termsOf(A.scale(k)), ...termsOf(B.scale(m))]);
    } else {
      const Qd = () => (o.n ? polyN([P.v(u, 1, 2), U, P.c(1), W]) : P.v(u, r.nz(1, 5), 2).add(U.scale(r.nz(1, 9))).add(r.nz(1, 9)));
      const A = Qd(), B = Qd(), s = sgn(pm(r));
      q = fp(A, { paren: true }) + op(s > 0 ? '+' : MINUS) + fp(B, { paren: true }); res = A.add(B.scale(s));
      steps = combSteps([...termsOf(A), ...termsOf(B.scale(s))]);
    }
  } else {
    const p = r.int(2, 4); let qq; do { qq = r.int(2, 5); } while (qq === p);
    const A = L2(), B = L2(), s = sgn(pm(r)), Lc = lcm(p, qq), c1 = Lc / p, c2 = Lc / qq;
    q = H.frac(fp(A), p) + op(s > 0 ? '+' : MINUS) + H.frac(fp(B), qq);
    res = A.scale(new Q(1, p)).add(B.scale(new Q(s, qq))); frac = true;
    steps = [lbl('通分して') + H.frac((c1 === 1 ? '' : c1) + fp(A, { paren: c1 !== 1 }) + op(s > 0 ? '+' : MINUS) + (c2 === 1 ? '' : c2) + fp(B, { paren: true }), Lc),
      eqL(H.frac(seqH([...termsOf(A.scale(c1)), ...termsOf(B.scale(s * c2))]), Lc))];
  }
  if (res.isZero) retry();
  return { ins: INS_CALC, q, a: frac ? fpFrac(res) : fp(res), steps };
}

function genMonomial(r, lv, o) {
  const t = o.t;
  if (lv === 1 && t === 3) return genMonoExtra(r, 'three');
  if (lv === 2 && t === 3) return genMonoExtra(r, 'div2');
  const mono = (cmax, c) => {
    const v = { x: r.int(0, 2), y: r.int(0, 2) };
    if (!v.x && !v.y) v[r.pick(['x', 'y'])] = 1;
    return new P([{ c: c !== undefined ? c : r.nz(1, cmax), v }]);
  };
  const isPar = (m) => m.lead().c.n < 0 || !m.lead().c.isInt;
  const mid = (m) => fp(m, { paren: isPar(m) });
  const sq = (m) => '(' + fp(m) + ')' + H.sup(2);
  const divSub = (m) => { const mt = m.lead(), bv = {}; for (const k in mt.v) bv[k] = r.int(0, mt.v[k]); return bv; };
  let q, res, muls = [], divs = [];
  // 単項式の数を指定したとき（( )² をふくむ型は除く）
  const defN = { '1-0': 2, '1-1': 2, '2-1': 3, '3-0': 3 }[`${lv}-${t}`];
  if (o.n && defN && o.n !== defN) {
    const n = o.n, cm = n >= 3 ? 4 : 6;
    const fc = () => { let f; do { f = new Q(r.nz(1, 5), r.int(2, 4)); } while (f.isInt); return f; };
    const ops = [...Array(n - 1)].map((_, k) => (lv === 1 ? (t === 0 ? '×' : '÷') : lv === 2 ? (k % 2 === 0 ? '×' : '÷') : (k % 2 === 0 ? '÷' : '×')));
    const items = ops.map(() => mono(cm, lv === 3 && r.chance(0.6) ? fc().mul(r.chance(0.5) ? -1 : 1) : undefined));
    // 先頭の式は「答え × わる式すべて」にして、答えが単項式になるようにする
    const R_ = mono(3, lv === 3 && r.chance(0.5) ? fc() : undefined);
    const first = items.filter((_, k) => ops[k] === '÷').reduce((acc, m) => acc.mul(m), R_);
    if (Math.abs(first.lead().c.n) > 200 || deg(first.lead().v) > 8) retry();
    muls = [first, ...items.filter((_, k) => ops[k] === '×')]; divs = items.filter((_, k) => ops[k] === '÷');
    res = muls.slice(1).reduce((acc, m) => acc.mul(m), R_);
    q = fp(first) + ops.map((o_, k) => op(o_) + mid(items[k])).join('');
  } else if (lv === 1) {
    if (t === 0) { const A = mono(6), B = mono(6); q = fp(A) + op('×') + mid(B); res = A.mul(B); muls = [A, B]; }
    else if (t === 1) { const R_ = mono(6), B = mono(5), A = R_.mul(B); q = fp(A) + op('÷') + mid(B); res = R_; muls = [A]; divs = [B]; }
    else { const A = new P([{ c: r.nz(2, 5), v: { [r.pick(['x', 'y'])]: 1 } }]); q = sq(A); res = A.pow(2); muls = [A, A]; }
  } else if (lv === 2) {
    if (t === 0) { const A = new P([{ c: r.nz(2, 4), v: { x: 1 } }]), B = mono(5); q = sq(A) + op('×') + mid(B); res = A.pow(2).mul(B); muls = [A, A, B]; }
    else if (t === 1) {
      const A = mono(6), B = mono(6), AB = A.mul(B), cv = divSub(AB);
      if (!deg(cv)) cv[Object.keys(AB.lead().v)[0]] = 1;
      const C = new P([{ c: r.pick(divisors(AB.lead().c.n)) * r.pick([1, -1]), v: cv }]);
      res = AB.divMono(C); if (!res) retry();
      q = fp(A) + op('×') + mid(B) + op('÷') + mid(C); muls = [A, B]; divs = [C];
    } else {
      const A = mono(9), bv = divSub(A); if (!deg(bv)) retry();
      const B = new P([{ c: r.nz(2, 6), v: bv }]);
      res = A.divMono(B); if (!res) retry();
      q = fp(A) + op('÷') + mid(B); muls = [A]; divs = [B];
    }
  } else if (t === 0) {
    const fc = () => { let f; do { f = new Q(r.nz(1, 6), r.int(2, 5)); } while (f.isInt); return f; };
    const A = mono(0, fc()), C = mono(6), AC = A.mul(C), bv = divSub(AC);
    if (!deg(bv)) retry();
    const B = new P([{ c: fc(), v: bv }]);
    res = AC.divMono(B); if (!res) retry();
    q = fp(A) + op('÷') + mid(B) + op('×') + mid(C); muls = [A, C]; divs = [B];
  } else {
    const A = new P([{ c: r.nz(2, 4), v: { x: 1 } }]), B = mono(6), AB = A.pow(2).mul(B), cv = divSub(AB);
    if (!deg(cv)) retry();
    const C = new P([{ c: r.nz(1, 6), v: cv }]);
    res = AB.divMono(C); if (!res) retry();
    q = sq(A) + op('×') + mid(B) + op('÷') + mid(C); muls = [A, A, B]; divs = [C];
  }
  // 解説：わる式を分母にした1つの分数にまとめる
  const prodH = (list) => list.map((m, i) => (i ? op('×') : '') + fp(m, { paren: i > 0 && isPar(m) })).join('');
  const steps = [];
  if (divs.length) steps.push(lbl('分数の形にして') + H.frac(prodH(muls), prodH(divs)));
  else if (muls.length > 1 && prodH(muls) !== q) steps.push(eqL(prodH(muls)));
  const coef = [...muls, ...divs].reduce((c, m, i) => (i < muls.length ? c.mul(m.lead().c) : c.div(m.lead().c)), new Q(1));
  const vars = varsH(res.lead().v);
  steps.push(lbl('係数と文字に分けて') + fn(coef, 'paren') + op('×') + (vars || '1'));
  return { ins: INS_CALC, q, a: fp(res), steps };
}

function genEval2(r, lv, o) {
  const t = o.t, ins = '式の値を求めなさい。';
  let qe, S, steps = [];
  let env = { x: new Q(r.nz(1, 5)), y: new Q(r.nz(1, 5)) };
  if (lv === 1) {
    S = X.scale(r.nz(1, 6)).add(Y.scale(r.nz(1, 6)));
    if (t === 1) S = S.add(r.nz(1, 9));
    qe = fp(S);
  } else if (lv === 2) {
    const k = r.nz(2, 5), m = r.nz(2, 5);
    const A = X.scale(r.nz(1, 6)).add(Y.scale(r.nz(1, 6))), B = X.scale(r.nz(1, 6)).add(Y.scale(r.nz(1, 6)));
    qe = fn(k, 'bare') + fp(A, { paren: true }) + op(m < 0 ? MINUS : '+') + Math.abs(m) + fp(B, { paren: true });
    S = A.scale(k).add(B.scale(m));
    if (S.isZero) retry();
    steps.push(lbl('式を簡単にすると') + fp(S));
  } else {
    if (r.chance(0.5)) env = { x: new Q(r.nz(1, 3), r.int(2, 3)), y: new Q(r.nz(1, 4)) };
    const A = new P([{ c: r.nz(2, 12), v: { x: r.int(1, 2), y: r.int(1, 2) } }]);
    const B = new P([{ c: r.nz(2, 4), v: { x: 1 } }]);
    S = A.divMono(B); if (!S) retry();
    const C = new P([{ c: r.nz(1, 3), v: { y: 1 } }]);
    qe = fp(A) + op('÷') + fp(B, { paren: B.lead().c.n < 0 }) + op('×') + fp(C, { paren: C.lead().c.n < 0 });
    S = S.mul(C);
    steps.push(lbl('式を簡単にすると') + fp(S));
  }
  steps.push(...subSteps(S, env));
  return { ins, q: cond([['x', env.x], ['y', env.y]]) + qe, a: fn(S.eval(env), 'bare'), steps };
}

function genTransform(r, lv, o) {
  const ins = '〔　〕の中の文字について解きなさい。';
  const br = (v) => TXT ? '' : `<span class="target">〔${H.v(v)}〕</span>`;
  if (lv <= 2) {
    const target = lv === 1 ? 'y' : (o.t === 0 ? 'x' : 'y'), other = target === 'x' ? 'y' : 'x';
    const ct = lv === 1 ? r.pick([1, -1]) : r.nz(2, 6), co = r.nz(1, 6), c = r.nz(1, 12);
    const T = P.v(target, ct), Oth = P.v(other, co);
    const lhs = new P().add(target === 'x' ? T : Oth).add(target === 'x' ? Oth : T);
    const q = fp(lhs) + op('=') + fn(c, 'bare') + br(target);
    const moved = P.c(c).sub(Oth), sol = moved.scale(new Q(1, ct));
    const steps = [lbl(`${H.v(other)}の項を移項して`) + fp(T) + op('=') + fp(moved)];
    if (ct !== 1) steps.push(lbl(`両辺を${fn(ct, 'bare')}でわって`) + H.v(target) + op('=') + fp(sol));
    return { ins, q, a: H.v(target) + op('=') + fp(sol), steps };
  }
  const v = H.v, k = r.int(2, 4), sw = lbl('両辺を入れかえて');
  const T = [
    () => ({ q: v('S') + op('=') + H.frac(1, 2) + v('a') + v('h') + br('h'), a: v('h') + op('=') + H.frac('2' + v('S'), v('a')),
      steps: [sw + H.frac(1, 2) + v('a') + v('h') + op('=') + v('S'), lbl('両辺に2をかけて') + v('a') + v('h') + op('=') + '2' + v('S'), lbl(`両辺を${v('a')}でわって`) + v('h') + op('=') + H.frac('2' + v('S'), v('a'))] }),
    () => ({ q: v('ℓ') + op('=') + '2(' + v('a') + op('+') + v('b') + ')' + br('a'), a: v('a') + op('=') + H.frac(v('ℓ'), 2) + op(MINUS) + v('b'),
      steps: [sw + '2(' + v('a') + op('+') + v('b') + ')' + op('=') + v('ℓ'), lbl('両辺を2でわって') + v('a') + op('+') + v('b') + op('=') + H.frac(v('ℓ'), 2), lbl(`${v('b')}を移項して`) + v('a') + op('=') + H.frac(v('ℓ'), 2) + op(MINUS) + v('b')] }),
    () => ({ q: v('m') + op('=') + H.frac(v('a') + op('+') + v('b'), k) + br('b'), a: v('b') + op('=') + k + v('m') + op(MINUS) + v('a'),
      steps: [sw + H.frac(v('a') + op('+') + v('b'), k) + op('=') + v('m'), lbl(`両辺に${k}をかけて`) + v('a') + op('+') + v('b') + op('=') + k + v('m'), lbl(`${v('a')}を移項して`) + v('b') + op('=') + k + v('m') + op(MINUS) + v('a')] }),
    () => ({ q: v('V') + op('=') + H.frac(1, 3) + v('S') + v('h') + br('h'), a: v('h') + op('=') + H.frac('3' + v('V'), v('S')),
      steps: [sw + H.frac(1, 3) + v('S') + v('h') + op('=') + v('V'), lbl('両辺に3をかけて') + v('S') + v('h') + op('=') + '3' + v('V'), lbl(`両辺を${v('S')}でわって`) + v('h') + op('=') + H.frac('3' + v('V'), v('S'))] }),
    () => ({ q: v('x') + op('=') + H.frac(v('a') + op('+') + v('b') + op('+') + v('c'), 3) + br('c'), a: v('c') + op('=') + '3' + v('x') + op(MINUS) + v('a') + op(MINUS) + v('b'),
      steps: [sw + H.frac(v('a') + op('+') + v('b') + op('+') + v('c'), 3) + op('=') + v('x'), lbl('両辺に3をかけて') + v('a') + op('+') + v('b') + op('+') + v('c') + op('=') + '3' + v('x'), lbl('移項して') + v('c') + op('=') + '3' + v('x') + op(MINUS) + v('a') + op(MINUS) + v('b')] }),
    () => ({ q: v('S') + op('=') + H.frac('(' + v('a') + op('+') + v('b') + ')' + v('h'), 2) + br('a'), a: v('a') + op('=') + H.frac('2' + v('S'), v('h')) + op(MINUS) + v('b'),
      steps: [lbl('両辺に2をかけて') + '(' + v('a') + op('+') + v('b') + ')' + v('h') + op('=') + '2' + v('S'), lbl(`両辺を${v('h')}でわって`) + v('a') + op('+') + v('b') + op('=') + H.frac('2' + v('S'), v('h')), lbl(`${v('b')}を移項して`) + v('a') + op('=') + H.frac('2' + v('S'), v('h')) + op(MINUS) + v('b')] }),
    () => ({ q: v('y') + op('=') + k + v('x') + op(MINUS) + v('b') + br('x'), a: v('x') + op('=') + H.frac(v('y') + op('+') + v('b'), k),
      steps: [sw + k + v('x') + op(MINUS) + v('b') + op('=') + v('y'), lbl(`${v('b')}を移項して`) + k + v('x') + op('=') + v('y') + op('+') + v('b'), lbl(`両辺を${k}でわって`) + v('x') + op('=') + H.frac(v('y') + op('+') + v('b'), k)] }),
    () => ({ q: v('c') + op('=') + k + '(' + v('a') + op(MINUS) + v('b') + ')' + br('a'), a: v('a') + op('=') + H.frac(v('c'), k) + op('+') + v('b'),
      steps: [sw + k + '(' + v('a') + op(MINUS) + v('b') + ')' + op('=') + v('c'), lbl(`両辺を${k}でわって`) + v('a') + op(MINUS) + v('b') + op('=') + H.frac(v('c'), k), lbl(`${v('b')}を移項して`) + v('a') + op('=') + H.frac(v('c'), k) + op('+') + v('b')] }),
  ];
  return { ins, ...T[o.t]() };
}

/** 加減法の途中式（係数は整数） */
function elimSteps(e1, e2) {
  const [a1, b1, c1] = e1, [a2, b2, c2] = e2;
  const det = a1 * b2 - a2 * b1;
  if (det === 0) retry();
  const x = new Q(c1 * b2 - c2 * b1, det), y = new Q(a1 * c2 - a2 * c1, det);
  const lx = lcm(a1, a2), ly = lcm(b1, b2), elimX = lx <= ly;
  const [p1, p2] = elimX ? [a1, a2] : [b1, b2];
  const l = elimX ? lx : ly, k1 = l / Math.abs(p1), k2 = l / Math.abs(p2), add = Math.sign(p1) !== Math.sign(p2);
  const keepCoef = (elimX ? b1 : a1) * k1 + (add ? 1 : -1) * (elimX ? b2 : a2) * k2;
  const keepC = c1 * k1 + (add ? 1 : -1) * c2 * k2;
  const kv = elimX ? 'y' : 'x', ov = elimX ? 'x' : 'y', kval = elimX ? y : x, oval = elimX ? x : y;
  const desc = `①${k1 > 1 ? '×' + k1 : ''} ${add ? '＋' : '−'} ②${k2 > 1 ? '×' + k2 : ''} より`;
  // くわしい解説：係数をそろえた2つの式と、もう一方の文字に数を入れた式
  const steps = [];
  const sc = (e, k) => e.map(c => c * k);
  if (k1 > 1 || k2 > 1) {
    steps.push(dt(`${ov}の係数の数をそろえる：①${k1 > 1 ? '×' + k1 : ''}`, lin2(sc(e1, k1))));
    steps.push(dt(`②${k2 > 1 ? '×' + k2 : ''}`, lin2(sc(e2, k2))));
  }
  steps.push(dt(`${ov}の係数の符号が${add ? 'ちがうので、2つの式をたすと' : '同じなので、2つの式をひくと'}${ov}が消える`, ''));
  steps.push(lbl(desc) + fp(P.v(kv, keepCoef)) + op('=') + fn(keepC, 'bare'));
  if (keepCoef !== 1) steps.push(xEq(kval, kv));
  const kn = (c, lead) => (Math.abs(c) === 1 ? '' : Math.abs(c) + op('×')) + fn(kval, 'paren'); // 係数×(わかった数)
  const subst = elimX
    ? fp(P.v('x', a1)) + op(b1 < 0 ? MINUS : '+') + kn(b1)
    : (a1 < 0 ? MINUS : '') + kn(a1) + op(b1 < 0 ? MINUS : '+') + fp(P.v('y', Math.abs(b1)));
  steps.push(dt(`①の${kv}に ${fn(kval, 'bare')} を入れる`, subst + op('=') + fn(c1, 'bare')));
  steps.push(lbl(`${kv} ＝ ${fn(kval, 'bare')} を①に代入して`) + xEq(oval, ov));
  return { x, y, steps };
}
const lin2 = ([a, b, c]) => fp(P.v('x', a).add(P.v('y', b))) + op('=') + fn(c, 'bare');

function genSimul(r, lv, o) {
  const ins = '連立方程式を解きなさい。', t = o.t;
  if (lv === 1 && t === 3) return genSimulExtra(r, o, 'subX');
  if (lv === 3 && t === 3) return genSimulExtra(r, o, 'frac');
  const ans = (x, y) => xEq(x) + '，' + xEq(y, 'y');
  let x0 = r.nz(1, lv === 1 ? 5 : 7), y0 = r.nz(1, lv === 1 ? 5 : 7);
  const freeC = !o.int && lv >= 2;
  const eq = (a, b) => [a, b, freeC ? r.nz(1, 15) : a * x0 + b * y0];
  let e1, e2, d1;
  const pre = [];
  if (lv === 1) {
    if (t === 0) { e1 = eq(1, 1); e2 = eq(1, -1); }
    else if (t === 1) { const m = r.int(1, 4); e1 = eq(r.nz(1, 5), m); e2 = eq(r.nz(1, 5), r.pick([m, -m])); }
    else {
      const a = r.nz(1, 4), b = y0 - a * x0, c = r.nz(1, 5), d = r.nz(1, 5);
      if (c + d * a === 0) retry();
      e2 = [c, d, c * x0 + d * y0];
      const Yx = X.scale(a).add(b);
      d1 = H.v('y') + op('=') + fp(Yx);
      const L = X.scale(c).add(Yx.scale(d)), R = P.c(e2[2]);
      const st = [lbl('①を②に代入して') + fp(X.scale(c)) + op(d < 0 ? MINUS : '+') + (Math.abs(d) === 1 ? '' : Math.abs(d)) + fp(Yx, { paren: true }) + op('=') + fn(e2[2], 'bare'),
        lbl('かっこをはずして') + eqH(L, R)];
      const { steps } = linSteps(L, R);
      st.push(...steps, substDt('x', 'y', a, b, x0), lbl(`x ＝ ${fn(x0, 'bare')} を①に代入して`) + xEq(y0, 'y'));
      return { ins, q: H.sys(d1, lin2(e2)), a: ans(x0, y0), steps: st };
    }
  } else if (lv === 2) {
    let a1, b1, a2, b2;
    do { a1 = r.nz(1, 6); b1 = r.nz(1, 6); a2 = r.nz(1, 6); b2 = r.nz(1, 6); } while (a1 * b2 - a2 * b1 === 0 || (Math.abs(a1) === 1 && Math.abs(a2) === 1));
    e1 = eq(a1, b1); e2 = eq(a2, b2);
  } else {
    if (t === 0) {
      const a = r.nz(2, 4), p = r.nz(1, 5), b = r.nz(1, 5);
      e1 = eq(a, b);
      d1 = fn(a, 'bare') + fp(X.add(p), { paren: true }) + op(b < 0 ? MINUS : '+') + fp(P.v('y', Math.abs(b))) + op('=') + fn(e1[2] + a * p, 'bare');
      pre.push(lbl('①のかっこをはずして整理すると') + lin2(e1));
    } else if (t === 1) {
      const p = r.int(2, 4), qq = r.int(2, 4);
      if (!freeC) { x0 = p * r.nz(1, 3); y0 = qq * r.nz(1, 3); }
      const rr = freeC ? new Q(r.nz(1, 6)) : new Q(x0, p).add(new Q(y0, qq));
      if (!rr.isInt) retry();
      const l = lcm(p, qq);
      e1 = [l / p, l / qq, rr.n * l];
      d1 = fp(X.scale(new Q(1, p)).add(Y.scale(new Q(1, qq))), { fv: true }) + op('=') + fn(rr, 'bare');
      pre.push(lbl(`①の両辺に${l}をかけて`) + lin2(e1));
    } else {
      const a = r.nz(1, 9), b = r.nz(1, 9);
      e1 = eq(a, b);
      d1 = fp(X.scale(new Q(a, 10)).add(Y.scale(new Q(b, 10))), { dec: true }) + op('=') + fn(new Q(e1[2], 10), 'bare', true);
      pre.push(lbl('①の両辺に10をかけて') + lin2(e1));
    }
    let a2, b2;
    do { a2 = r.nz(1, 5); b2 = r.nz(1, 5); } while (e1[0] * b2 - a2 * e1[1] === 0);
    e2 = eq(a2, b2);
  }
  const { x, y, steps } = elimSteps(e1, e2);
  return { ins, q: H.sys(d1 || lin2(e1), lin2(e2)), a: ans(x, y), steps: [...pre, ...steps] };
}

/* ======================= 中3 ======================= */

/** 展開の途中式：parts = [{ s:±1, k, fs:[P,...] }] */
function expandSteps(parts) {
  const prodOf = (pt) => pt.fs.reduce((a, f) => a.mul(f), P.c(pt.k));
  if (parts.length === 1 && parts[0].k === 1 && parts[0].fs.length === 2) {
    const [A, B] = parts[0].fs, list = [];
    for (const a of termsOf(A)) for (const b of termsOf(B)) list.push(a.mul(b));
    const st = [eqL(seqH(list))];
    const res = A.mul(B);
    if (fp(res) !== seqH(list)) st.push(eqL(fp(res)));
    return st;
  }
  const exp = parts.map(pt => ({ s: pt.s, p: prodOf(pt) }));
  const first = exp.map((e, i) => {
    const body = e.p.size > 1 ? fp(e.p, { paren: e.s < 0 || i > 0 }) : fp(e.p);
    return i === 0 ? (e.s < 0 ? MINUS : '') + body : op(e.s < 0 ? MINUS : '+') + body;
  }).join('');
  const all = exp.flatMap(e => termsOf(e.p.scale(e.s)));
  return [lbl('それぞれ展開して') + first, ...combSteps(all)];
}

function genExpand(r, lv, o) {
  const t = o.t, b_ = (p) => fp(p, { paren: true });
  if (lv === 1 && t === 3) return genExpandExtra(r, 'mono');
  if (lv === 2 && t === 4) return genPolyDivMono(r);
  if (lv === 3 && t >= 4 && t <= 5) return genExpandExtra(r, t === 4 ? 'monoSum' : 'sqProd');
  if (lv === 2 && t === 5) return genExpandExtra2(r, 'fracMono');
  if (lv === 3 && t === 6) return genExpandExtra2(r, 'monoSum2');
  let q, parts;
  if (lv === 1) {
    const a = r.nz(1, 9); let b; do { b = r.nz(1, 9); } while (b === a);
    if (t === 0) { const A = X.add(a), B = X.add(b); q = b_(A) + b_(B); parts = [{ s: 1, k: 1, fs: [A, B] }]; }
    else if (t === 1) { const A = X.add(a); q = b_(A) + H.sup(2); parts = [{ s: 1, k: 1, fs: [A, A] }]; }
    else { const A = X.add(Math.abs(a)), B = X.sub(Math.abs(a)); q = b_(A) + b_(B); parts = [{ s: 1, k: 1, fs: [A, B] }]; }
  } else if (lv === 2) {
    let A, B;
    if (t === 0) { A = X.scale(r.int(2, 4)).add(r.nz(1, 9)); B = X.scale(r.int(1, 3)).add(r.nz(1, 9)); q = b_(A) + b_(B); }
    else if (t === 1) { A = X.scale(r.int(1, 4)).add(Y.scale(r.nz(1, 5))); B = A; q = b_(A) + H.sup(2); }
    else if (t === 2) { const p = r.int(1, 4), qq = r.int(1, 5); A = X.scale(p).add(Y.scale(qq)); B = X.scale(p).sub(Y.scale(qq)); q = b_(A) + b_(B); }
    else { A = X.add(r.nz(1, 9)); B = Y.add(r.nz(1, 9)); q = b_(A) + b_(B); }
    parts = [{ s: 1, k: 1, fs: [A, B] }];
  } else if (t === 0) {
    const A = X.add(r.nz(1, 9)), B = X.add(r.nz(1, 9)), C = X.add(r.nz(1, 9));
    q = b_(A) + b_(B) + op(MINUS) + b_(C) + H.sup(2); parts = [{ s: 1, k: 1, fs: [A, B] }, { s: -1, k: 1, fs: [C, C] }];
  } else if (t === 1) {
    const A = X.add(r.nz(1, 9)), b = r.int(1, 9);
    q = b_(A) + H.sup(2) + op(MINUS) + b_(X.add(b)) + b_(X.sub(b)); parts = [{ s: 1, k: 1, fs: [A, A] }, { s: -1, k: 1, fs: [X.add(b), X.sub(b)] }];
  } else if (t === 2) {
    const k = r.int(2, 4), a = r.int(1, 6), C = X.add(r.nz(1, 9));
    q = k + b_(X.add(a)) + b_(X.sub(a)) + op(MINUS) + b_(C) + H.sup(2); parts = [{ s: 1, k, fs: [X.add(a), X.sub(a)] }, { s: -1, k: 1, fs: [C, C] }];
  } else {
    const a = r.int(1, 9), S = X.add(Y);
    q = b_(S.add(a)) + b_(S.sub(a));
    const res = S.add(a).mul(S.sub(a));
    return { ins: '式を展開しなさい。', q, a: fp(res), steps: [lbl(`${H.v('x')}＋${H.v('y')} を M とおくと`) + '(M' + op('+') + a + ')(M' + op(MINUS) + a + ')' + op('=') + 'M' + H.sup(2) + op(MINUS) + a * a, lbl('M をもとにもどして') + fp(S, { paren: true }) + H.sup(2) + op(MINUS) + a * a] };
  }
  const res = parts.reduce((acc, pt) => acc.add(pt.fs.reduce((x, f) => x.mul(f), P.c(pt.k)).scale(pt.s)), new P());
  return { ins: '式を展開しなさい。', q, a: fp(res), steps: expandSteps(parts) };
}

function genFactor(r, lv, o) {
  const t = o.t, ins = '因数分解しなさい。';
  if (lv === 1 && t === 4) return genFactorCommon(r);
  if (lv === 2 && t >= 4) return genFactorExtra(r, t === 4 ? 'fracSq' : 'letter');
  let k = null, fs, steps = [];
  const hint = (a, b) => lbl(`積が ${fn(a * b, 'bare')}、和が ${fn(a + b, 'bare')} になる2数は ${fn(a, 'bare')} と ${fn(b, 'bare')}`);
  if (lv === 1) {
    if (t === 0) { const c = r.int(1, 6), m = r.nz(1, 9); k = P.v('x', c); fs = [X.add(m)]; steps.push(commonDt(k, fs[0]), lbl(`共通因数 ${fp(k)} でくくる`)); }
    else if (t === 1) { const a = r.nz(1, 9); let b; do { b = r.nz(1, 9); } while (b === a || b === -a); fs = [X.add(a), X.add(b)]; steps.push(pairDt(a, b), hint(a, b)); }
    else if (t === 2) { const a = r.nz(1, 9); fs = [X.add(a), X.add(a)]; steps.push(lbl('a²＋2ab＋b²＝(a＋b)² を使って') + H.v('x') + H.sup(2) + op(a < 0 ? MINUS : '+') + '2' + op('×') + Math.abs(a) + op('×') + H.v('x') + op('+') + Math.abs(a) + H.sup(2)); }
    else { const a = r.int(1, 9); fs = [X.add(a), X.sub(a)]; steps.push(lbl('a²−b²＝(a＋b)(a−b) を使って') + H.v('x') + H.sup(2) + op(MINUS) + a + H.sup(2)); }
  } else if (lv === 2) {
    if (t === 0) {
      k = P.c(r.int(2, 4)); const a = r.nz(1, 6); let b; do { b = r.nz(1, 6); } while (b === -a);
      fs = [X.add(a), X.add(b)];
      steps.push(lbl(`共通因数 ${fp(k)} でくくって`) + fp(k) + fp(X.add(a).mul(X.add(b)), { paren: true }), pairDt(a, b), hint(a, b));
    } else if (t === 1) { const a = r.nz(1, 6); let b; do { b = r.nz(1, 6); } while (b === a || b === -a); fs = [X.add(Y.scale(a)), X.add(Y.scale(b))]; steps.push(pairDt(a, b), hint(a, b)); }
    else if (t === 2) {
      const p = r.int(1, 5), qq = r.int(1, 5); if ((p === 1 && qq === 1) || gcd(p, qq) !== 1) retry();
      fs = [X.scale(p).add(Y.scale(qq)), X.scale(p).sub(Y.scale(qq))];
      steps.push(lbl('a²−b²＝(a＋b)(a−b) を使って') + fp(X.scale(p), { paren: p !== 1 }) + H.sup(2) + op(MINUS) + fp(Y.scale(qq), { paren: qq !== 1 }) + H.sup(2));
    } else {
      const p = r.int(2, 4), c = r.nz(1, 7); if (gcd(p, c) !== 1) retry();
      fs = [X.scale(p).add(c), X.scale(p).add(c)];
      steps.push(lbl('a²＋2ab＋b²＝(a＋b)² を使って') + fp(X.scale(p), { paren: true }) + H.sup(2) + op(c < 0 ? MINUS : '+') + '2' + op('×') + fp(X.scale(p)) + op('×') + Math.abs(c) + op('+') + Math.abs(c) + H.sup(2));
    }
  } else {
    if (t === 0) {
      const m = r.nz(1, 5), a = r.nz(1, 6); let b; do { b = r.nz(1, 6); } while (b === -a);
      if (m + a === 0 || m + b === 0) retry();
      const M = X.add(m), s = a + b, c = a * b;
      const q = fp(M, { paren: true }) + H.sup(2) + (s === 0 ? '' : op(s < 0 ? MINUS : '+') + (Math.abs(s) === 1 ? '' : Math.abs(s)) + fp(M, { paren: true })) + op(c < 0 ? MINUS : '+') + Math.abs(c);
      const Mt = new P([{ c: 1, v: { M: 1 } }]);
      return { ins, q, a: factH(null, [X.add(m + a), X.add(m + b)]), steps: [
        lbl(`${fp(M)} を M とおくと`) + fp(Mt.pow(2).add(Mt.scale(s)).add(c)) + op('=') + '(M' + op(a < 0 ? MINUS : '+') + Math.abs(a) + ')(M' + op(b < 0 ? MINUS : '+') + Math.abs(b) + ')',
        lbl('M をもとにもどして') + '(' + fp(M) + op(a < 0 ? MINUS : '+') + Math.abs(a) + ')(' + fp(M) + op(b < 0 ? MINUS : '+') + Math.abs(b) + ')'] };
    }
    if (t === 1) { k = P.v('x', r.int(1, 3)); const a = r.int(1, 5); fs = [X.add(a), X.sub(a)]; steps.push(lbl(`共通因数 ${fp(k)} でくくって`) + fp(k) + fp(P.v('x', 1, 2).sub(a * a), { paren: true }), dt('かっこの中は a²−b² の形なので、さらに因数分解できる', fp(k) + '(' + H.v('x') + H.sup(2) + op(MINUS) + a + H.sup(2) + ')')); }
    else if (t === 2) { const a = r.nz(1, 6), b = r.nz(1, 6); fs = [X.add(a), Y.add(b)]; steps.push(dt('x をふくむ項と、ふくまない項に分ける', '(' + seqH([X.mul(Y), X.scale(b)]) + ')' + op('+') + '(' + seqH([Y.scale(a), P.c(a * b)]) + ')'), lbl('2つずつ組にして') + H.v('x') + fp(Y.add(b), { paren: true }) + op(a < 0 ? MINUS : '+') + Math.abs(a) + fp(Y.add(b), { paren: true })); }
    else { k = P.c(r.int(2, 4)); const a = r.nz(1, 5); fs = [X.add(Y.scale(a)), X.add(Y.scale(a))]; steps.push(lbl(`共通因数 ${fp(k)} でくくって`) + fp(k) + fp(X.add(Y.scale(a)).pow(2), { paren: true }), dt('かっこの中は a²＋2ab＋b² の形なので、さらに因数分解できる', fp(k) + '(' + H.v('x') + H.sup(2) + op(a < 0 ? MINUS : '+') + '2' + op('×') + H.v('x') + op('×') + fp(Y.scale(Math.abs(a))) + op('+') + fp(Y.scale(Math.abs(a)), { paren: Math.abs(a) !== 1 }) + H.sup(2) + ')')); }
  }
  let ex = k ? k : P.c(1);
  for (const f of fs) ex = ex.mul(f);
  return { ins, q: fp(ex), a: factH(k, fs), steps };
}

function genSqrt(r, lv, o) {
  if (lv === 1 && o.t === 4) return genSqrtExtra(r, 'sq');
  if (lv === 2 && o.t >= 3) return genSqrtExtra(r, o.t === 3 ? 'two' : 'muldiv');
  if (lv === 3 && o.t >= 4 && o.t <= 6) return genSqrtExtra(r, ['binom', 'expSum', 'mix'][o.t - 4]);
  if (lv === 3 && o.t >= 7) return genSqrtExtra2(r, ['sq2', 'conj', 'divR', 'dist2', 'ratMix'][o.t - 7]);
  const TT = [2, 3, 5, 6, 7], t = o.t, sq = H.sqrt, isSq = (n) => Number.isInteger(Math.sqrt(n));
  const cs = (c, n) => (c === 1 ? '' : c) + sq(n);
  const simp = (n) => frd(Rd.of(1, n));
  let q, res, ins = INS_CALC, steps = [];
  if (lv === 1) {
    if (t === 0) { const s = r.int(2, 5), tt = r.pick(TT), n = s * s * tt; q = sq(n); res = Rd.of(1, n); ins = '根号の中をできるだけ小さい自然数にしなさい。'; steps.push(eqL(sq(s + H.sup(2) + op('×') + tt))); }
    else if (t === 1) { const a = r.int(2, 12), b = r.int(2, 12); if (a === b || isSq(a) || isSq(b)) retry(); q = sq(a) + op('×') + sq(b); res = Rd.of(1, a).mul(Rd.of(1, b)); steps.push(eqL(sq(a + op('×') + b)), eqL(sq(a * b))); }
    else if (t === 2) { const b = r.int(2, 7), kk = r.int(2, 6); q = sq(b * kk) + op('÷') + sq(b); res = Rd.of(1, kk); steps.push(eqL(sq(H.frac(b * kk, b))), eqL(sq(kk))); }
    else if (o.n && o.n !== 2) { // 同じ√の加減を n 項
      const tt = r.pick(TT), cs_ = [...Array(o.n)].map(() => r.int(1, 7)), sg = cs_.map((_, i) => (i === 0 ? 1 : sgn(pm(r))));
      q = cs_.map((c, i) => (i ? op(sg[i] > 0 ? '+' : MINUS) : '') + cs(c, tt)).join('');
      res = cs_.reduce((acc, c, i) => acc.add(Rd.of(c * sg[i], tt)), new Rd());
      steps.push(eqL('(' + cs_.map((c, i) => (i ? op(sg[i] > 0 ? '+' : MINUS) : '') + c).join('') + ')' + sq(tt)));
    } else { const tt = r.pick(TT), a = r.int(1, 7), b = r.int(1, 7), s = sgn(pm(r)); if (s < 0 && a === b) retry(); q = cs(a, tt) + op(s > 0 ? '+' : MINUS) + cs(b, tt); res = Rd.of(a, tt).add(Rd.of(b * s, tt)); steps.push(eqL('(' + a + op(s > 0 ? '+' : MINUS) + b + ')' + sq(tt))); }
  } else if (lv === 2) {
    if (t === 0) {
      const tt = r.pick([2, 3, 5]), n = o.n || r.int(2, 3), ss = r.shuffle([1, 2, 3, 4, 5]).slice(0, n);
      const signs = ss.map((_, i) => (i === 0 ? 1 : sgn(pm(r))));
      q = ss.map((s, i) => (i ? op(signs[i] > 0 ? '+' : MINUS) : '') + sq(s * s * tt)).join('');
      res = ss.reduce((acc, s, i) => acc.add(Rd.of(signs[i], s * s * tt)), new Rd());
      steps.push(lbl('根号の中を簡単にして') + ss.map((s, i) => (i ? op(signs[i] > 0 ? '+' : MINUS) : '') + simp(s * s * tt)).join(''));
    } else if (t === 1) {
      const b = r.pick(TT);
      if (r.chance(0.3)) { let a; do { a = r.pick(TT); } while (a === b); q = H.frac(sq(a), sq(b)); res = Rd.of(1, a).divR(1, b); steps.push(lbl(`分母と分子に${sq(b)}をかけて`) + H.frac(sq(a) + op('×') + sq(b), sq(b) + op('×') + sq(b)), eqL(H.frac(sq(a * b), b))); }
      else { const a = r.chance(0.6) ? b * r.int(1, 4) : r.int(1, 9); q = H.frac(String(a), sq(b)); res = Rd.of(a).divR(1, b); steps.push(lbl(`分母と分子に${sq(b)}をかけて`) + H.frac(a + op('×') + sq(b), sq(b) + op('×') + sq(b)), eqL(H.frac(cs(a, b), b))); }
      ins = '分母を有理化しなさい。';
    } else { const c = r.int(2, 5), a = r.pick(TT), b = r.int(2, 10); if (isSq(b)) retry(); q = cs(c, a) + op('×') + sq(b); res = Rd.of(c, a).mul(Rd.of(1, b)); steps.push(eqL(c + sq(a + op('×') + b)), eqL(cs(c, a * b))); }
  } else {
    if (t === 0) {
      const a = r.pick(TT), b = r.nz(1, 5);
      q = '(' + sq(a) + op(b < 0 ? MINUS : '+') + Math.abs(b) + ')' + H.sup(2); const R_ = Rd.of(1, a).add(Rd.of(b)); res = R_.mul(R_);
      steps.push(lbl('(a＋b)²＝a²＋2ab＋b² を使って') + '(' + sq(a) + ')' + H.sup(2) + op(b < 0 ? MINUS : '+') + '2' + op('×') + Math.abs(b) + op('×') + sq(a) + op('+') + Math.abs(b) + H.sup(2), eqL(a + op(b < 0 ? MINUS : '+') + cs(2 * Math.abs(b), a) + op('+') + b * b));
    } else if (t === 1) {
      const a = r.pick(TT); let b; do { b = r.pick(TT); } while (b === a);
      q = '(' + sq(a) + op('+') + sq(b) + ')(' + sq(a) + op(MINUS) + sq(b) + ')'; res = Rd.of(1, a).sub(Rd.of(1, b)).mul(Rd.of(1, a).add(Rd.of(1, b)));
      steps.push(lbl('(a＋b)(a−b)＝a²−b² を使って') + '(' + sq(a) + ')' + H.sup(2) + op(MINUS) + '(' + sq(b) + ')' + H.sup(2), eqL(a + op(MINUS) + b));
    } else if (t === 2) {
      const a = r.pick(TT), b = r.int(2, 10), c = r.int(2, 10); if (b === c || isSq(b) || isSq(c)) retry();
      q = sq(a) + '(' + sq(b) + op(MINUS) + sq(c) + ')'; res = Rd.of(1, a).mul(Rd.of(1, b).sub(Rd.of(1, c)));
      steps.push(lbl('分配法則で') + sq(a * b) + op(MINUS) + sq(a * c), eqL(simp(a * b) + op(MINUS) + simp(a * c)));
    } else {
      const tt = r.pick([2, 3, 5]), s = r.int(2, 4), kk = r.int(1, 4) * tt;
      q = sq(s * s * tt) + op(MINUS) + H.frac(String(kk), sq(tt)); res = Rd.of(1, s * s * tt).sub(Rd.of(kk).divR(1, tt));
      steps.push(lbl('それぞれ簡単にして') + cs(s, tt) + op(MINUS) + H.frac(cs(kk, tt), tt), eqL(cs(s, tt) + op(MINUS) + cs(kk / tt, tt)));
    }
  }
  if (!res.m.size) retry();
  return { ins, q, a: frd(res), steps };
}

/** 二次方程式 S = 0（整数係数）を解いて答えと途中式を作る */
function quadFinish(S, pre, opt = {}) {
  let A = S.coef({ x: 2 }).n, B = S.coef({ x: 1 }).n, C = S.coef().n;
  if (A === 0) retry();
  let g = gcd(gcd(A, B), C); if (A < 0) g = -g;
  if (g !== 1) {
    A /= g; B /= g; C /= g;
    pre.push(lbl(`両辺を${fn(g, 'bare')}でわって`) + fp(P.v('x', A, 2).add(X.scale(B)).add(C)) + op('=') + '0');
  }
  const D = B * B - 4 * A * C;
  if (D < 0) retry();
  const sD = Math.round(Math.sqrt(D));
  let a;
  if (sD * sD === D) {
    const r1 = new Q(-B - sD, 2 * A), r2 = new Q(-B + sD, 2 * A);
    if (!opt.noSteps) {
      if (A === 1) {
        if (B && C && !r1.eq(r2)) pre.push(pairDt(-r1.n, -r2.n));
        pre.push(lbl('左辺を因数分解して') + factH(null, [X.sub(r1), X.sub(r2)]) + op('=') + '0', zeroDt(X.sub(r1), X.sub(r2)));
      } else pre.push(formulaDt(A, B, C), lbl('解の公式より') + H.v('x') + op('=') + H.frac(fn(-B, 'bare') + op('±') + H.sqrt(D), 2 * A));
    }
    if (r1.eq(r2)) a = xEq(r1);
    else if (r1.eq(r2.neg())) a = H.v('x') + op('=') + '±' + fn(r2.abs(), 'bare');
    else a = H.v('x') + op('=') + fn(r1, 'bare') + '，' + fn(r2, 'bare');
  } else {
    const [s, t] = sqf(D);
    let p = -B, qq = s, den = 2 * A;
    const g2 = gcd(gcd(p, qq), den); p /= g2; qq /= g2; den /= g2;
    const rad = (qq === 1 ? '' : qq) + H.sqrt(t);
    const num = p === 0 ? '±' + rad : fn(p, 'bare') + op('±') + rad;
    if (!opt.noSteps) pre.push(formulaDt(A, B, C), lbl('解の公式より') + H.v('x') + op('=') + H.frac(fn(-B, 'bare') + op('±') + H.sqrt(D), 2 * A));
    a = H.v('x') + op('=') + (den === 1 ? num : H.frac(num, den));
  }
  return { a, steps: pre };
}
function genQuad(r, lv, o) {
  if (lv === 1 && o.t === 4) return genQuadExtra(r, 'xax');
  if (lv === 2 && o.t === 3) return genQuadExtra(r, 'formula');
  if (lv === 3 && o.t >= 2) return genQuadExtra2(r, o, o.t === 2 ? 'frac' : 'both');
  const ins = '二次方程式を解きなさい。', X2 = P.v('x', 1, 2), eq0 = (p) => fp(p) + op('=') + '0', t = o.t;
  const twoRoots = (same) => { const p = r.nz(1, 9); let q; do { q = r.nz(1, 9); } while (!same && q === p); return [p, q]; };
  const fromRoots = (p, q, k = 1) => X.sub(p).mul(X.sub(q)).scale(k);
  let S, qH, pre = [], noSteps = false;
  if (lv === 1) {
    if (t === 0) {
      const n = !o.int && r.chance(0.5) ? r.pick([2, 3, 5, 6, 7, 10, 11]) : r.int(1, 9) ** 2;
      const asEq = r.chance(0.5);
      S = X2.sub(n); qH = asEq ? fp(X2) + op('=') + n : eq0(S);
      if (!asEq) pre.push(lbl('移項して') + fp(X2) + op('=') + n);
      pre.push(lbl('平方根を考えて') + H.v('x') + op('=') + '±' + H.sqrt(n));
      noSteps = true;
    } else if (t === 1) {
      const a = r.nz(1, 6), n = !o.int && r.chance(0.5) ? r.pick([2, 3, 5, 6, 7]) : r.int(1, 6) ** 2;
      S = X.add(a).pow(2).sub(n); qH = fp(X.add(a), { paren: true }) + H.sup(2) + op('=') + n; noSteps = true;
      pre.push(lbl('平方根を考えて') + fp(X.add(a)) + op('=') + '±' + H.sqrt(n));
      if (Number.isInteger(Math.sqrt(n))) {
        const s = Math.sqrt(n);
        pre.push(fp(X.add(a)) + op('=') + '±' + s, dt('＋と−に分ける', fp(X.add(a)) + op('=') + s + ' または ' + fp(X.add(a)) + op('=') + MINUS + s));
      } else pre.push(dt(`${fn(a, 'bare')} を右辺に移す（符号が変わる）`, H.v('x') + op('=') + fn(-a, 'bare') + op('±') + H.sqrt(n)));
    } else if (t === 2) { const [p, q] = twoRoots(false); S = fromRoots(p, q); qH = eq0(S); }
    else { const a = r.nz(1, 9); S = X2.sub(X.scale(a)); qH = eq0(S); }
  } else if (lv === 2) {
    if (t === 0) { const [p, q] = twoRoots(true); S = fromRoots(p, q); qH = eq0(S); }
    else if (t === 1) { const [p, q] = twoRoots(false); S = fromRoots(p, q); qH = fp(X2) + op('=') + fp(X2.sub(S)); pre.push(lbl('移項して') + eq0(S)); }
    else if (!o.int) {
      let b, c; do { b = r.nz(1, 9); c = r.nz(1, 9); } while (b * b - 4 * c <= 0 || Number.isInteger(Math.sqrt(b * b - 4 * c)));
      S = X2.add(X.scale(b)).add(c); qH = eq0(S);
    } else { const [p, q] = twoRoots(false); S = fromRoots(p, q, r.pick([2, 3, -2])); qH = eq0(S); }
  } else if (t === 0) {
    const [p, q] = twoRoots(false), a = r.nz(1, 6), b = a + p + q;
    if (b === 0) retry();
    const c = -a * b - p * q; if (c === 0) retry();
    qH = fp(X.add(a), { paren: true }) + fp(X.sub(b), { paren: true }) + op('=') + fn(c, 'bare');
    S = X.add(a).mul(X.sub(b)).sub(c);
    pre.push(lbl('展開して整理すると') + eq0(S));
  } else if (!o.int) {
    let A, B, C; do { A = r.int(2, 5); B = r.nz(1, 9); C = r.nz(1, 6); } while (B * B - 4 * A * C <= 0 || Number.isInteger(Math.sqrt(B * B - 4 * A * C)) || gcd(gcd(A, B), C) !== 1);
    S = P.v('x', A, 2).add(X.scale(B)).add(C); qH = eq0(S);
  } else { const [p, q] = twoRoots(false); S = fromRoots(p, q, r.pick([2, 3, 4, -2, -3])); qH = eq0(S); }
  const { a, steps } = quadFinish(S, pre, { noSteps });
  return { ins, q: qH, a, steps };
}


/* ======================= 版5で追加した型（計算たしかめミックスの形） ======================= */
/** 中かっこの式：P1 − { B1 ± (B2) ± c } を作る（文字式・多項式で共通） */
function braceProblem(P1, B1, s2, B2, c) {
  const inner = B1.add(B2.scale(s2)).add(c);
  const cH = c === 0 ? '' : op(c < 0 ? MINUS : '+') + Math.abs(c);
  const q = fp(P1) + op(MINUS) + '{' + fp(B1) + op(s2 > 0 ? '+' : MINUS) + fp(B2, { paren: true }) + cH + '}';
  const res = P1.sub(inner);
  if (res.isZero) retry();
  const innerList = [...termsOf(B1), ...termsOf(B2.scale(s2)), ...(c ? [P.c(c)] : [])];
  const steps = [lbl('( )をはずして') + fp(P1) + op(MINUS) + '{' + seqH(innerList) + '}'];
  if (fp(inner) !== seqH(innerList)) steps.push(eqL(fp(P1) + op(MINUS) + fp(inner, { paren: true })));
  steps.push(...combSteps([...termsOf(P1), ...termsOf(inner.scale(-1))]));
  return { ins: INS_CALC, q, a: fp(res), steps };
}
/** 分数の係数（整数でないもの） */
function fracCoef(r, maxD = 5) { let f; do { f = new Q(r.int(1, 4), r.int(2, maxD)); } while (f.isInt || f.n !== f.abs().n); return f; }

/* ---- 中1 ---- */
function genMulTwoDigit(r) { // (−12)×(−13) のような2けたの数のかけ算
  const a = r.nz(11, 19), b = r.chance(0.5) ? r.nz(11, 19) : r.nz(2, 9);
  return exprProblem(INS_CALC, E.prod([N_(a), '×', N_(b)]));
}
function genDivMulFrac(r) { // 6÷15×(−20)：わり算で分数になってから、かけ算で整数にもどる
  const b = r.int(3, 16), a = r.nz(2, 15);
  if (Math.abs(a) % b === 0) retry();
  const c = (b / gcd(Math.abs(a), b)) * r.nz(1, 4);
  const p = exprProblem(INS_CALC, E.prod([N_(a, 'bare'), '÷', N_(b), '×', N_(c)]));
  const neg = (a < 0) !== (c < 0), v = new Q(a * c, b);
  p.steps = [eqL((neg ? MINUS : '') + H.frac(Math.abs(a) + op('×') + Math.abs(c), b)), eqL(fn(v, 'bare'))];
  return p;
}
function genSubDivFrac(r) { // 15−(−21)÷(−3/4)：分数でわる計算を含む
  const f = fracCoef(r, 6).mul(r.pick([1, -1])), b = Math.abs(f.n) * r.nz(1, 8), a = r.nz(1, 20), s = sgn(pm(r));
  const node = E.sum([[1, N_(a, 'bare')], [s, E.prod([N_(b), '÷', N_(f, 'paren')])]]);
  const p = exprProblem(INS_CALC, node);
  const node2 = E.sum([[1, N_(a, 'bare')], [s, E.prod([N_(b), '×', N_(new Q(1).div(f), 'paren')])]]);
  p.steps = [lbl('わる数の逆数をかけて') + fe(node2), ...evalSteps(node2)];
  return p;
}
function genNumBrace(r) { // −24÷{−3×(5−7)}、a−{b−(c−d)×e}
  let node;
  if (r.chance(0.5)) {
    const b = r.nz(2, 6), c = r.nz(1, 9), d = r.nz(1, 9), e = c - d; if (e === 0) retry();
    node = E.prod([N_(b * e * r.nz(1, 4), 'bare'), '÷', E.br(E.prod([N_(b, 'bare'), '×', E.par(E.sum([[1, N_(c, 'bare')], [-1, N_(d)]]))]))]);
  } else {
    node = E.sum([[1, N_(r.nz(1, 15), 'bare')], [-1, E.br(E.sum([[1, N_(r.nz(1, 12), 'bare')], [sgn(pm(r)), E.prod([E.par(E.sum([[1, N_(r.nz(1, 9), 'bare')], [-1, N_(r.nz(1, 9))]])), '×', N_(r.nz(2, 5))])]]))]]);
  }
  return exprProblem(INS_CALC, node);
}
function genLinExtra(r, kind, o = {}) { // 文字式の追加の型
  const vn = r.pick(['x', 'a']), V = P.v(vn), lin = (a, b) => V.scale(a).add(b);
  let q, res, steps = [];
  if (kind === 'fracMul') { // (x−1)/2 × 4
    const p = r.int(2, 5), m = r.nz(1, 4), A = lin(o.ver >= 6 && r.chance(0.25) ? -r.int(1, 5) : r.int(1, 5), r.nz(1, 9)), k = p * m, front = r.chance(0.3);
    q = front ? fn(k, 'bare') + op('×') + H.frac(fp(A), p) : H.frac(fp(A), p) + op('×') + fn(k, k < 0 ? 'paren' : 'bare');
    res = A.scale(m);
    steps.push(lbl('約分して') + (m === 1 ? fp(A) : m === -1 ? MINUS + fp(A, { paren: true }) : fn(m, 'bare') + fp(A, { paren: true })));
  } else if (kind === 'divFrac') { // (24x−8)÷(2/3)
    const f = fracCoef(r).mul(r.pick([1, 1, -1])), A = lin(f.abs().n * r.nz(1, 5) * 2, f.abs().n * r.nz(1, 5));
    q = fp(A, { paren: true }) + op('÷') + fn(f, f.n < 0 ? 'paren' : 'bare');
    const inv = new Q(1).div(f); res = A.scale(inv);
    steps.push(lbl('わる数の逆数をかけて') + fp(A, { paren: true }) + op('×') + fn(inv, inv.n < 0 ? 'paren' : 'bare'));
  } else if (kind === 'fracDist') { // 1/2(4x+2)+1/3(6x+3)
    const k1 = fracCoef(r), k2 = fracCoef(r), s = sgn(pm(r));
    const A = lin(k1.d * r.int(1, 4), k1.d * r.nz(1, 4)), B = lin(k2.d * r.int(1, 4), k2.d * r.nz(1, 4));
    q = fn(k1, 'bare') + fp(A, { paren: true }) + op(s > 0 ? '+' : MINUS) + fn(k2, 'bare') + fp(B, { paren: true });
    res = A.scale(k1).add(B.scale(k2.mul(s)));
    steps = combSteps([...termsOf(A.scale(k1)), ...termsOf(B.scale(k2.mul(s)))]);
  } else { // 5x+3−{2x−(x+3)}
    const P1 = lin(r.nz(1, 9), r.nz(1, 9)), B1 = V.scale(r.nz(1, 6)), B2 = lin(r.nz(1, 5), r.nz(1, 9));
    return braceProblem(P1, B1, sgn(pm(r)), B2, r.chance(0.4) ? r.nz(1, 9) : 0);
  }
  if (res.isZero) retry();
  if (!steps.length || !steps[steps.length - 1].endsWith(fp(res))) steps.push(eqL(fp(res)));
  return { ins: INS_CALC, q, a: fp(res), steps };
}
function genLinEqFrac(r, o) { // 1/2x＝1/3x＋2：係数が分数の方程式
  const ins = '方程式を解きなさい。';
  const p = r.int(2, 6); let qq; do { qq = r.int(2, 6); } while (qq === p);
  const ka = new Q(r.nz(1, 5), p), kc = new Q(r.nz(1, 5), qq);
  if (ka.eq(kc) || ka.isInt || kc.isInt) retry();
  const diff = ka.sub(kc), L = lcm(ka.d, kc.d);
  const s = diff.d * r.nz(1, 3); // 答えが整数になるように
  const e = o.int ? diff.mul(s) : new Q(r.nz(1, 9));
  if (e.isZero || Math.abs(e.n) > 30) retry();
  const left = r.chance(0.5), Lx = X.scale(ka), Rx = X.scale(kc);
  const LL = left ? Lx.add(e.neg()) : Lx, RR = left ? Rx : Rx.add(e);
  const L2 = LL.scale(L), R2 = RR.scale(L);
  const { sol, steps } = linSteps(L2, R2);
  return { ins, q: eqH(LL, RR, { fv: true }), a: xEq(sol), steps: [lbl(`両辺に${L}をかけて`) + eqH(L2, R2), ...steps] };
}

/* ---- 中2 ---- */
function genPolyExtra(r, kind) {
  const [u, w] = r.pick([['x', 'y'], ['a', 'b']]), U = P.v(u), W = P.v(w);
  const L2 = (m = 1) => U.scale(m * r.nz(1, 9)).add(W.scale(m * r.nz(1, 9)));
  let q, res, steps;
  if (kind === 'three') { // (5x+7y)−(6x−y)+(8x+10y)
    const A = L2(), B = L2(), C = L2(), s1 = sgn(pm(r)), s2 = sgn(pm(r));
    q = fp(A, { paren: true }) + op(s1 > 0 ? '+' : MINUS) + fp(B, { paren: true }) + op(s2 > 0 ? '+' : MINUS) + fp(C, { paren: true });
    res = A.add(B.scale(s1)).add(C.scale(s2));
    steps = combSteps([...termsOf(A), ...termsOf(B.scale(s1)), ...termsOf(C.scale(s2))]);
  } else if (kind === 'div') { // (18x−12y)÷6、(16x−4y+8)÷4
    const k = r.int(2, 6) * (r.chance(0.25) ? -1 : 1);
    let A = L2(Math.abs(k)); if (r.chance(0.4)) A = A.add(Math.abs(k) * r.nz(1, 5));
    q = fp(A, { paren: true }) + op('÷') + fn(k, 'paren'); res = A.scale(new Q(1, k));
    steps = [eqL(termsOf(A).map((tm, i) => (i ? op('+') : '') + fp(tm, { paren: i > 0 && tm.lead().c.n < 0 }) + op('÷') + fn(k, 'paren')).join(''))];
  } else if (kind === 'fracMul') { // 3/5(10x−15y)
    const k = fracCoef(r).mul(r.pick([1, 1, -1])), A = L2(k.d);
    q = fn(k, k.n < 0 ? 'bare' : 'bare') + fp(A, { paren: true }); res = A.scale(k);
    steps = [eqL(termsOf(A).map((tm, i) => (i ? op('+') : '') + fn(k, i ? 'paren' : 'bare') + op('×') + fp(tm, { paren: tm.lead().c.n < 0 })).join(''))];
  } else { // 10a−{3b+(9a−b)−1}
    const P1 = U.scale(r.nz(1, 9)).add(r.chance(0.5) ? r.nz(1, 9) : 0), B1 = W.scale(r.nz(1, 6)), B2 = L2();
    return braceProblem(P1, B1, sgn(pm(r)), B2, r.nz(1, 9));
  }
  if (res.isZero) retry();
  if (steps[steps.length - 1] !== eqL(fp(res))) steps.push(eqL(fp(res)));
  return { ins: INS_CALC, q, a: fp(res), steps };
}

/* ---- 中3 ---- */
function genExpandExtra(r, kind) {
  const b_ = (p) => fp(p, { paren: true }), ins = '式を展開しなさい。';
  const [u, w] = r.pick([['x', 'y'], ['a', 'b']]), U = P.v(u), W = P.v(w);
  let q, parts;
  if (kind === 'mono') { // 4a(a−2b−2)
    const k = U.scale(r.nz(2, 5)); let A = U.add(r.nz(1, 9)); if (r.chance(0.5)) A = U.add(W.scale(r.nz(1, 5))).add(r.nz(1, 9));
    q = fp(k) + b_(A); parts = [{ s: 1, k: 1, fs: [k, A] }];
  } else if (kind === 'monoSum') { // 2a(a−2)+3a(1+3a)
    const k1 = U.scale(r.int(1, 5)), k2 = U.scale(r.int(1, 5)), A = U.add(r.nz(1, 9)), B = U.scale(r.int(1, 4)).add(r.nz(1, 9)), s = sgn(pm(r));
    q = fp(k1) + b_(A) + op(s > 0 ? '+' : MINUS) + fp(k2) + b_(B); parts = [{ s: 1, k: 1, fs: [k1, A] }, { s, k: 1, fs: [k2, B] }];
  } else { // (x+3)²+(x−12)(x+3)
    const A = X.add(r.nz(1, 9)), B = X.add(r.nz(1, 9)), C = X.add(r.nz(1, 9)), first = r.chance(0.5);
    q = first ? b_(A) + H.sup(2) + op('+') + b_(B) + b_(C) : b_(B) + b_(C) + op('+') + b_(A) + H.sup(2);
    parts = first ? [{ s: 1, k: 1, fs: [A, A] }, { s: 1, k: 1, fs: [B, C] }] : [{ s: 1, k: 1, fs: [B, C] }, { s: 1, k: 1, fs: [A, A] }];
  }
  const res = parts.reduce((acc, pt) => acc.add(pt.fs.reduce((x, f) => x.mul(f), P.c(pt.k)).scale(pt.s)), new P());
  if (res.isZero) retry();
  let steps;
  if (parts.length === 1 && parts[0].fs[0].size === 1) { // 単項式×多項式：それぞれの項にかける
    const k = parts[0].fs[0], ng = (p) => p.lead().c.n < 0;
    steps = [eqL(termsOf(parts[0].fs[1]).map((tm, i) => (i ? op('+') : '') + fp(k, { paren: i > 0 && ng(k) }) + op('×') + fp(tm, { paren: ng(tm) })).join('')), eqL(fp(res))];
  } else steps = expandSteps(parts);
  return { ins, q, a: fp(res), steps };
}
function genPolyDivMono(r) { // (6x²−9x)÷(−3x)、(9a²−3a)÷(a/3)
  const [u, w] = r.pick([['x', 'y'], ['a', 'b']]), U = P.v(u);
  const B = U.scale(r.nz(1, 5)).add(r.chance(0.3) ? P.v(w, r.nz(1, 5)) : P.c(r.nz(1, 6)));
  if (r.chance(0.3)) { // ÷(x/k)
    const k = r.int(2, 5), A = U.mul(B);
    const q = fp(A, { paren: true }) + op('÷') + H.frac(H.v(u), k);
    return { ins: INS_CALC, q, a: fp(B.scale(k)), steps: [lbl('わる式の逆数をかけて') + fp(A, { paren: true }) + op('×') + H.frac(k, H.v(u)), eqL(fp(B.scale(k)))] };
  }
  const m = U.scale(r.nz(2, 5)), A = m.mul(B);
  const q = fp(A, { paren: true }) + op('÷') + fp(m, { paren: m.lead().c.n < 0 });
  return { ins: INS_CALC, q, a: fp(B), steps: [lbl('分数の形にして') + H.frac(fp(A), fp(m)), eqL(fp(B))] };
}
function genFactorCommon(r) { // 6x²−9 → 3(2x²−3)、3x²y−6xy+9xy² → 3xy(x−2+3y)
  const ins = '因数分解しなさい。', g = r.int(2, 5);
  if (r.chance(0.5)) {
    let p, q; do { p = r.int(1, 5); q = r.nz(1, 7); } while (gcd(p, Math.abs(q)) !== 1 || (p === 1 && q < 0 && Number.isInteger(Math.sqrt(-q))) || (Number.isInteger(Math.sqrt(p)) && q < 0 && Number.isInteger(Math.sqrt(-q))));
    const inner = P.v('x', p, 2).add(q), k = P.c(g);
    return { ins, q: fp(inner.scale(g)), a: factH(k, [inner]), steps: [commonDt(k, inner), lbl(`共通因数 ${g} でくくる`)] };
  }
  let a, b, c; do { a = r.int(1, 5); b = r.nz(1, 5); c = r.nz(1, 5); } while (gcd(gcd(Math.abs(a), Math.abs(b)), Math.abs(c)) !== 1); // かっこの中の先頭は正の数
  const k = new P([{ c: g, v: { x: 1, y: 1 } }]), inner = X.scale(a).add(b).add(Y.scale(c));
  return { ins, q: fp(k.mul(inner)), a: factH(k, [inner]), steps: [commonDt(k, inner), lbl(`共通因数 ${fp(k)} でくくる`)] };
}
function genSqrtExtra(r, kind) {
  const TT = [2, 3, 5, 6, 7], sq = H.sqrt, cs = (c, n) => (c === 1 ? '' : c) + sq(n), isSq = (n) => Number.isInteger(Math.sqrt(n));
  let q, res, steps = [];
  if (kind === 'sq') { // (4√2)²
    const c = r.int(2, 6), t = r.pick(TT);
    q = '(' + cs(c, t) + ')' + H.sup(2); res = Rd.of(c * c * t);
    steps.push(eqL(c + H.sup(2) + op('×') + '(' + sq(t) + ')' + H.sup(2)), eqL(c * c + op('×') + t));
  } else if (kind === 'two') { // 5√5−√2−3√5+4√2
    const [s, t] = r.shuffle([2, 3, 5, 6, 7]).slice(0, 2);
    const list = r.shuffle([[r.int(1, 6), s], [r.int(1, 6), t], [r.int(1, 6), s], [r.int(1, 6), t]]).map(([c, n], i) => [i === 0 ? c : c * sgn(pm(r)), n]);
    q = list.map(([c, n], i) => (i ? op(c < 0 ? MINUS : '+') : (c < 0 ? MINUS : '')) + cs(Math.abs(c), n)).join('');
    res = list.reduce((a, [c, n]) => a.add(Rd.of(c, n)), new Rd());
    if (res.m.size < 2) retry(); // どちらかの√が消えてしまう問題は出さない
    const g = [...list].sort((a, b) => a[1] - b[1]);
    steps.push(lbl('同じ√をまとめて') + g.map(([c, n], i) => (i ? op(c < 0 ? MINUS : '+') : (c < 0 ? MINUS : '')) + cs(Math.abs(c), n)).join(''));
  } else if (kind === 'muldiv') { // 3√6÷√2×4√3、√50÷2√2
    const three = r.chance(0.6);
    const f = () => [r.chance(0.5) ? 1 : r.int(2, 5), r.pick([2, 3, 5, 6, 7, 8, 10, 12, 15, 18, 50])];
    const a = f(), b = f(), c = f();
    res = Rd.of(a[0], a[1]).divR(b[0], b[1]); if (three) res = res.mul(Rd.of(c[0], c[1]));
    if ([...res.m.values()].some(x => !x.isInt) || res.m.size !== 1) retry();
    q = cs(a[0], a[1]) + op('÷') + cs(b[0], b[1]) + (three ? op('×') + cs(c[0], c[1]) : '');
    steps.push(eqL(H.frac(cs(a[0], a[1]) + (three ? op('×') + cs(c[0], c[1]) : ''), cs(b[0], b[1]))));
  } else if (kind === 'binom') { // (√3+1)(√3−3)
    const t = r.pick(TT), b = r.nz(1, 6); let c; do { c = r.nz(1, 6); } while (c === -b || c === b);
    q = '(' + sq(t) + op(b < 0 ? MINUS : '+') + Math.abs(b) + ')(' + sq(t) + op(c < 0 ? MINUS : '+') + Math.abs(c) + ')';
    res = Rd.of(1, t).add(Rd.of(b)).mul(Rd.of(1, t).add(Rd.of(c)));
    const sB = b + c, pB = b * c;
    steps.push(lbl('(x＋a)(x＋b)＝x²＋(a＋b)x＋ab を使って') + t + (sB === 0 ? '' : op(sB < 0 ? MINUS : '+') + (Math.abs(sB) === 1 ? '' : Math.abs(sB)) + sq(t)) + op(pB < 0 ? MINUS : '+') + Math.abs(pB));
  } else if (kind === 'expSum') { // (√3+1)(√3−3)+(√3+2)²
    const t = r.pick(TT), b = r.nz(1, 5), c = r.nz(1, 5), d = r.nz(1, 5);
    const S1 = Rd.of(1, t).add(Rd.of(b)).mul(Rd.of(1, t).add(Rd.of(c))), S2 = Rd.of(1, t).add(Rd.of(d)).mul(Rd.of(1, t).add(Rd.of(d)));
    const pr = (x) => (x < 0 ? MINUS : '+') + Math.abs(x);
    q = '(' + sq(t) + op(pr(b)[0]) + Math.abs(b) + ')(' + sq(t) + op(pr(c)[0]) + Math.abs(c) + ')' + op('+') + '(' + sq(t) + op(pr(d)[0]) + Math.abs(d) + ')' + H.sup(2);
    res = S1.add(S2);
    steps.push(lbl('それぞれ展開して') + frd(S1) + op('+') + '(' + frd(S2) + ')');
  } else { // √3×√8＋√54÷√9 のような乗除と加減の混合
    const a = r.pick([2, 3, 5, 6]), b = r.pick([2, 3, 6, 8, 12, 18]), d = r.pick([2, 3, 4, 9]), cc = d * r.pick([2, 3, 6]), s = sgn(pm(r));
    if (isSq(a * b) && isSq(cc / d)) retry();
    const S1 = Rd.of(1, a).mul(Rd.of(1, b)), S2 = Rd.of(1, cc).divR(1, d);
    q = sq(a) + op('×') + sq(b) + op(s > 0 ? '+' : MINUS) + sq(cc) + op('÷') + sq(d);
    res = S1.add(S2.scale(s));
    steps.push(lbl('かけ算・わり算を先にして') + frd(S1) + op(s > 0 ? '+' : MINUS) + (S2.m.size > 1 ? '(' + frd(S2) + ')' : frd(S2)));
  }
  if (!res.m.size) retry();
  return { ins: INS_CALC, q, a: frd(res), steps };
}
function genQuadExtra(r, kind) {
  const ins = '二次方程式を解きなさい。', X2 = P.v('x', 1, 2), eq0 = (p) => fp(p) + op('=') + '0';
  if (kind === 'xax') { // x²＝x、x²＝−2x
    const a = r.chance(0.3) ? r.pick([1, -1]) : r.nz(2, 9), S = X2.sub(X.scale(a));
    const qH = fp(X2) + op('=') + fp(X.scale(a));
    const steps = [lbl('移項して') + eq0(S), lbl('左辺を因数分解して') + H.v('x') + fp(X.sub(a), { paren: true }) + op('=') + '0', zeroDt(X, X.sub(a))];
    const rs = [0, a].sort((p, q) => p - q);
    return { ins, q: qH, a: H.v('x') + op('=') + rs.map(v => fn(v, 'bare')).join('，'), steps };
  }
  // 解の公式（答えに√が残る）：x²−6x＋7＝0、2x²＋5x＋1＝0
  let A, B, C;
  do { A = r.chance(0.6) ? 1 : r.int(2, 4); B = r.nz(1, 9); C = r.nz(1, 9); }
  while (B * B - 4 * A * C <= 0 || Number.isInteger(Math.sqrt(B * B - 4 * A * C)) || gcd(gcd(A, Math.abs(B)), Math.abs(C)) !== 1);
  const S = P.v('x', A, 2).add(X.scale(B)).add(C);
  const pre = [lbl('解の公式より') + H.v('x') + op('=') + H.frac(fn(-B, 'bare') + op('±') + H.sqrt(fn(B, 'paren') + H.sup(2) + op(MINUS) + '4' + op('×') + A + op('×') + fn(C, 'paren')), '2' + op('×') + A)];
  pre.push(eqL(H.frac(fn(-B, 'bare') + op('±') + H.sqrt(B * B - 4 * A * C), 2 * A)));
  const { a, steps } = quadFinish(S, pre, { noSteps: true });
  return { ins, q: eq0(S), a, steps };
}

/* ======================= 版6で追加した型（計算たしかめミックス 全60枚の形） ======================= */
/* ---- 中1 ---- */
function genFracDec(r, n) { // 1/5−1/2＋(−0.4)：分数と小数がまざった加減
  n = n || 3;
  const di = r.int(0, n - 1), vals = [];
  for (let i = 0; i < n; i++) {
    if (i === di) vals.push(new Q(r.pick([2, 4, 5, 6, 8]), 10).mul(r.pick([1, -1])));
    else { let f; do { f = new Q(r.nz(1, 5), r.pick([2, 3, 4, 5, 6])); } while (f.isInt); vals.push(f); }
  }
  const sg = vals.map((_, i) => (i === 0 ? 1 : sgn(pm(r))));
  const mk = (dec) => E.sum(vals.map((v, i) => [sg[i], N_(v, i === 0 ? 'bare' : 'paren', dec && i === di)]));
  const node = mk(true), node2 = mk(false);
  if (ev(node).isZero) retry();
  const p = exprProblem(INS_CALC, node2); // 答えは分数で
  p.q = exprProblem(INS_CALC, node).q;
  p.steps = [lbl('小数を分数になおして') + fe(node2), ...evalSteps(node2)];
  return p;
}
function genPowSum(r) { // 3＋2²＋(−4)、−2⁴＋(−3)²＋(−5)、3−(−6)＋(−2)³
  const powItem = (first) => {
    const b = r.int(2, 5), e = b === 2 ? r.pick([2, 3, 4]) : b === 3 ? r.pick([2, 3]) : 2, k = r.int(0, 2);
    if (k === 1) return [first ? 1 : sgn(pm(r)), E.w(N_(-b), e)];
    return [k === 2 ? -1 : first ? 1 : sgn(pm(r)), E.w(N_(b, 'bare'), e)];
  };
  const numItem = (first) => (first ? [1, N_(r.nz(1, 9), 'bare')] : [sgn(pm(r)), N_(r.nz(1, 9))]);
  const pat = r.pick([[0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1]]);
  return exprProblem(INS_CALC, E.sum(pat.map((isP, i) => (isP ? powItem(i === 0) : numItem(i === 0)))));
}
function genMixedExtra(r, kind) {
  const fr = (n = 7, d = 9) => { let f; do { f = new Q(r.nz(1, n), r.int(2, d)); } while (f.isInt); return f; };
  let node;
  if (kind === 'frac') { // 1/2÷4＋3×(−1/4)
    const A = E.prod([N_(fr(5, 6).abs(), 'bare'), '÷', N_(r.int(2, 5))]), B = E.prod([N_(r.nz(2, 6), 'bare'), '×', N_(fr(5, 6), 'paren')]);
    node = r.chance(0.7) ? E.sum([[1, A], [sgn(pm(r)), B]]) : E.sum([[1, B], [sgn(pm(r)), A]]);
  } else if (kind === 'fracBr') { // 6/7×{−1/3＋(−5/6)}
    node = E.prod([N_(fr(7, 9).abs(), 'bare'), '×', E.br(E.sum([[1, N_(fr(5, 6), 'bare')], [sgn(pm(r)), N_(fr(5, 6), 'paren')]]))]);
  } else { // −6×4−48÷(−2²)
    const b = r.pick([2, 3]), e = b === 2 ? r.pick([2, 3]) : 2, k = r.int(0, 1);
    const den = k ? E.par(E.sum([[-1, E.w(N_(b, 'bare'), e)]])) : E.w(N_(-b), e);
    const dv = Math.abs(b ** e) * r.int(1, 9);
    node = E.sum([[1, E.prod([N_(r.nz(2, 9), 'bare'), '×', N_(r.nz(2, 12))])], [sgn(pm(r)), E.prod([N_(dv, 'bare'), '÷', den])]]);
  }
  return exprProblem(INS_CALC, node);
}
function genNumBrace2(r) { // 4×{3−(−5＋1)×2}、{(8−18)÷(−5)}＋6×(−1)
  if (r.chance(0.5)) {
    return exprProblem(INS_CALC, E.prod([N_(r.nz(2, 9), 'bare'), '×', E.br(E.sum([[1, N_(r.nz(1, 9), 'bare')], [-1, E.prod([E.par(E.sum([[1, N_(r.nz(1, 9), 'bare')], [1, N_(r.nz(1, 9))]])), '×', N_(r.int(2, 5))])]]))]));
  }
  const c = r.nz(2, 6), b = r.nz(1, 20), a = b + c * r.nz(1, 5);
  return exprProblem(INS_CALC, E.sum([[1, E.br(E.prod([E.par(E.sum([[1, N_(a, 'bare')], [-1, N_(b)]])), '÷', N_(c)]))], [sgn(pm(r)), E.prod([N_(r.nz(2, 9), 'bare'), '×', N_(r.nz(1, 9))])]]));
}
function genFracCoefMul(r) { // (−3)×(2/3)b、(3/4)x×8
  const vn = r.pick(['x', 'a', 'b']), f = fracCoef(r, 5).mul(r.pick([1, -1])), k = f.d * r.nz(1, 4), m = P.v(vn, f), res = P.v(vn, f.mul(k));
  const q = r.chance(0.6) ? fn(k, 'paren') + op('×') + fp(m, { paren: f.n < 0 }) : fp(m) + op('×') + fn(k, 'paren');
  return { ins: INS_CALC, q, a: fp(res), steps: [eqL(fn(k, 'paren') + op('×') + fn(f, 'paren') + op('×') + H.v(vn)), eqL(fp(res))] };
}
function genLinEqExtra(r, o, kind) {
  const ins = '方程式を解きなさい。', pre = [];
  let L, R, qH;
  if (kind === 'dec') { // 0.3x−0.5＝−2、0.03x−0.02＝1
    const sc = r.chance(0.3) ? 100 : 10;
    let a, b, c, s;
    for (let k = 0; ; k++) {
      a = r.nz(1, 9); b = r.nz(1, 9);
      if (o.int) {
        if (sc === 100 || r.chance(0.7)) { c = sc * r.nz(1, 3); if ((c - b) % a) { if (k > 50) retry(); continue; } s = (c - b) / a; }
        else { s = r.nz(1, 9); c = a * s + b; }
      } else c = r.chance(0.5) ? sc * r.nz(1, 5) : r.nz(1, 50);
      break;
    }
    if (o.int && Math.abs(s) > 40) retry();
    qH = eqH(X.scale(new Q(a, sc)).add(new Q(b, sc)), P.c(new Q(c, sc)), { dec: true });
    L = X.scale(a).add(b); R = P.c(c);
    pre.push(lbl(`両辺に${sc}をかけて`) + eqH(L, R));
  } else if (kind === 'paren2') { // 3(2x＋5)＝4(x−3)
    const a = r.nz(2, 5), c = r.nz(2, 5), p = r.int(1, 3), q2 = r.int(1, 3), b = r.nz(1, 9), s = r.nz(1, 9);
    if (a * p === c * q2) retry();
    let d;
    if (o.int) { const lv = a * (p * s + b); if (lv % c) retry(); d = lv / c - q2 * s; if (d === 0 || Math.abs(d) > 15) retry(); }
    else d = r.nz(1, 9);
    const A = X.scale(p).add(b), B = X.scale(q2).add(d);
    qH = fn(a, 'bare') + fp(A, { paren: true }) + op('=') + fn(c, 'bare') + fp(B, { paren: true });
    L = A.scale(a); R = B.scale(c);
    pre.push(lbl('かっこをはずして') + eqH(L, R));
  } else { // 2/5(x＋2)＝1/4x＋2
    const k = fracCoef(r, 5), m = fracCoef(r, 6); if (k.eq(m)) retry();
    const b = r.nz(1, 6), s = r.nz(1, 9);
    const e = o.int ? k.sub(m).mul(s).add(k.mul(b)) : new Q(r.nz(1, 9));
    if (e.isZero || !e.isInt || Math.abs(e.n) > 20) retry();
    const Lc = lcm(k.d, m.d), A = X.add(b), RR = X.scale(m).add(e), kL = k.mul(Lc);
    qH = fn(k, 'bare') + fp(A, { paren: true }) + op('=') + fp(RR, { fv: true });
    L = A.scale(kL); R = RR.scale(Lc);
    pre.push(lbl(`両辺に${Lc}をかけて`) + (kL.eq(1) ? fp(A) : fn(kL, 'bare') + fp(A, { paren: true })) + op('=') + fp(R));
    if (!kL.eq(1)) pre.push(lbl('かっこをはずして') + eqH(L, R));
  }
  const { sol, steps } = linSteps(L, R);
  return { ins, q: qH, a: xEq(sol), steps: [...pre, ...steps] };
}

/* ---- 中2 ---- */
function genPolyExtra2(r, kind) {
  const [u, w] = r.pick([['x', 'y'], ['a', 'b']]), U = P.v(u), W = P.v(w);
  if (kind === 'frac3') { // (2a−b)/3−(a−3b)/6＋(2a＋b)/2、(2x＋y−1)/2＋(3x−2y＋1)/5
    const three = r.chance(0.5);
    const ds = three ? r.pick([[3, 6, 2], [4, 2, 3], [2, 3, 6], [6, 4, 3], [4, 8, 2]]) : r.shuffle([2, 3, 4, 5, 6, 8]).slice(0, 2);
    const As = ds.map(() => { let A = U.scale(r.nz(1, 5)).add(W.scale(r.nz(1, 5))); if (!three) A = A.add(r.nz(1, 5)); return A; });
    const sg = ds.map((_, i) => (i === 0 ? 1 : sgn(pm(r))));
    const Lc = ds.reduce((a, d) => lcm(a, d), 1), cs = ds.map(d => Lc / d);
    const q = As.map((A, i) => (i ? op(sg[i] > 0 ? '+' : MINUS) : '') + H.frac(fp(A), ds[i])).join('');
    const res = As.reduce((acc, A, i) => acc.add(A.scale(new Q(sg[i], ds[i]))), new P());
    if (res.isZero) retry();
    const numList = As.flatMap((A, i) => termsOf(A.scale(sg[i] * cs[i])));
    const steps = [lbl('通分して') + H.frac(As.map((A, i) => (i ? op(sg[i] > 0 ? '+' : MINUS) : '') + (cs[i] === 1 ? (i ? fp(A, { paren: true }) : fp(A)) : cs[i] + fp(A, { paren: true }))).join(''), Lc),
      eqL(H.frac(seqH(numList), Lc))];
    const num = res.scale(Lc);
    if (seqH(numList) !== fp(num)) steps.push(eqL(H.frac(fp(num), Lc)));
    return { ins: INS_CALC, q, a: fpFrac(res), steps };
  }
  // 1/4(8a＋12b)−2/3(18a−6b)
  const k1 = fracCoef(r), k2 = fracCoef(r), s = sgn(pm(r));
  const A = U.scale(k1.d * r.nz(1, 4)).add(W.scale(k1.d * r.nz(1, 4))), B = U.scale(k2.d * r.nz(1, 4)).add(W.scale(k2.d * r.nz(1, 4)));
  const q = fn(k1, 'bare') + fp(A, { paren: true }) + op(s > 0 ? '+' : MINUS) + fn(k2, 'bare') + fp(B, { paren: true });
  const res = A.scale(k1).add(B.scale(k2.mul(s)));
  if (res.isZero) retry();
  const steps = combSteps([...termsOf(A.scale(k1)), ...termsOf(B.scale(k2.mul(s)))]);
  if (!steps[steps.length - 1].endsWith(fp(res))) steps.push(eqL(fp(res)));
  return { ins: INS_CALC, q, a: fp(res), steps };
}
function genMonoExtra(r, kind) {
  const mid = (m) => fp(m, { paren: m.lead().c.n < 0 });
  let muls, divs, q, res;
  if (kind === 'three') { // 5xy×(−3yz)、3ab×(−2cd)、6ab×(−4c)
    const [a, b, c, d] = r.pick([['x', 'y', 'z', 'z'], ['a', 'b', 'c', 'd']]);
    const pat = r.pick([[{ [a]: 1, [b]: 1 }, { [b]: 1, [c]: 1 }], [{ [a]: 1, [b]: 1 }, { [c]: 1 }], [{ [a]: 1 }, { [b]: 1, [c]: 1 }], [{ [a]: 1, [b]: 1 }, { [c]: 1, [d]: 1 }], [{ [a]: 1 }, { [a]: 1, [b]: 1 }]]);
    const A = new P([{ c: r.nz(1, 6), v: pat[0] }]), B = new P([{ c: r.chance(0.7) ? -r.int(1, 6) : r.int(2, 6), v: pat[1] }]);
    q = fp(A) + op('×') + mid(B); res = A.mul(B); muls = [A, B]; divs = [];
  } else { // 16a³b÷2ab÷4a
    const [u, w] = r.pick([['a', 'b'], ['x', 'y']]);
    const mk = (cm, pos) => { const v = { [u]: r.int(0, 2), [w]: r.int(0, 2) }; if (!v[u] && !v[w]) v[r.pick([u, w])] = 1; return new P([{ c: pos ? r.int(1, cm) : r.nz(1, cm), v }]); };
    const R_ = mk(4), B = mk(6, true), C = mk(5);
    const A = R_.mul(B).mul(C);
    if (Math.abs(A.lead().c.n) > 150 || deg(A.lead().v) > 6) retry();
    q = fp(A) + op('÷') + mid(B) + op('÷') + mid(C); res = R_; muls = [A]; divs = [B, C];
  }
  const prodH = (list) => list.map((m, i) => (i ? op('×') : '') + fp(m, { paren: i > 0 && m.lead().c.n < 0 })).join('');
  const steps = [];
  if (divs.length) steps.push(lbl('分数の形にして') + H.frac(prodH(muls), prodH(divs)));
  const coef = [...muls, ...divs].reduce((c, m, i) => (i < muls.length ? c.mul(m.lead().c) : c.div(m.lead().c)), new Q(1));
  steps.push(lbl('係数と文字に分けて') + fn(coef, 'paren') + op('×') + (varsH(res.lead().v) || '1'));
  return { ins: INS_CALC, q, a: fp(res), steps };
}
function genSimulExtra(r, o, kind) {
  const ins = '連立方程式を解きなさい。', ans = (x, y) => xEq(x) + '，' + xEq(y, 'y');
  const x0 = r.nz(1, 6), y0 = r.nz(1, 6);
  if (kind === 'subX') { // x＝2y−6、x＝y−1 を代入
    const a = r.nz(1, 4), b = x0 - a * y0, c = r.nz(1, 5), d = r.nz(1, 5);
    if (c * a + d === 0) retry();
    const e2 = [c, d, c * x0 + d * y0], Xy = Y.scale(a).add(b);
    const d1 = H.v('x') + op('=') + fp(Xy);
    const L = Xy.scale(c).add(Y.scale(d)), R = P.c(e2[2]);
    const cH = c === 1 ? '' : c === -1 ? MINUS : fn(c, 'bare');
    const st = [lbl('①を②に代入して') + cH + fp(Xy, { paren: true }) + op(d < 0 ? MINUS : '+') + fp(P.v('y', Math.abs(d))) + op('=') + fn(e2[2], 'bare'),
      lbl('かっこをはずして') + eqH(L, R)];
    const { steps } = linSteps(L, R, 'y');
    st.push(...steps, substDt('y', 'x', a, b, y0), lbl(`y ＝ ${fn(y0, 'bare')} を①に代入して`) + xEq(x0));
    return { ins, q: H.sys(d1, lin2(e2)), a: ans(x0, y0), steps: st };
  }
  // (x−2)/4＝(y＋1)/3、(2x−3)/4＋(y＋9)/8＝1
  let e1, d1;
  const pre = [];
  if (r.chance(0.5)) {
    const m = r.int(2, 5); let n; do { n = r.int(2, 5); } while (n === m);
    const k = r.nz(1, 3), p = m * k - x0, q = n * k - y0;
    if (p === 0 || q === 0) retry();
    const l = lcm(m, n);
    e1 = [l / m, -l / n, (l / n) * q - (l / m) * p];
    d1 = H.frac(fp(X.add(p)), m) + op('=') + H.frac(fp(Y.add(q)), n);
    pre.push(lbl(`①の両辺に${l}をかけて`) + (l / m === 1 ? fp(X.add(p)) : (l / m) + fp(X.add(p), { paren: true })) + op('=') + (l / n === 1 ? fp(Y.add(q)) : (l / n) + fp(Y.add(q), { paren: true })));
  } else {
    const a = r.int(1, 3), [m, n] = r.pick([[2, 4], [4, 8], [3, 6], [2, 3], [4, 6], [2, 5]]), p = r.nz(1, 9), q = r.nz(1, 9);
    const kq = new Q(a * x0 + p, m).add(new Q(y0 + q, n));
    if (!kq.isInt) retry();
    const l = lcm(m, n);
    e1 = [a * l / m, l / n, kq.n * l - p * l / m - q * l / n];
    d1 = H.frac(fp(X.scale(a).add(p)), m) + op('+') + H.frac(fp(Y.add(q)), n) + op('=') + fn(kq, 'bare');
    pre.push(lbl(`①の両辺に${l}をかけて`) + (l / m === 1 ? fp(X.scale(a).add(p)) : (l / m) + fp(X.scale(a).add(p), { paren: true })) + op('+') + (l / n === 1 ? fp(Y.add(q)) : (l / n) + fp(Y.add(q), { paren: true })) + op('=') + kq.n * l);
  }
  pre.push(lbl('整理すると') + lin2(e1));
  let a2, b2;
  do { a2 = r.nz(1, 5); b2 = r.nz(1, 5); } while (e1[0] * b2 - a2 * e1[1] === 0);
  const e2 = [a2, b2, a2 * x0 + b2 * y0];
  const { x, y, steps } = elimSteps(e1, e2);
  return { ins, q: H.sys(d1, lin2(e2)), a: ans(x, y), steps: [...pre, ...steps] };
}

/* ---- 中3 ---- */
function genExpandExtra2(r, kind) {
  const [u, w] = r.pick([['x', 'y'], ['a', 'b']]), U = P.v(u), W = P.v(w);
  if (kind === 'fracMono') { // (8a²−4a)÷(a/2)、(10x²y−4xy)÷(2/3)x、(9a−12b＋6)×(2/3)a
    const k = r.int(1, 3); let m; do { m = r.int(2, 5); } while (gcd(k, m) !== 1);
    const F = U.scale(new Q(k, m)), fH = k === 1 ? H.frac(H.v(u), m) : fp(F);
    if (r.chance(0.6)) { // ÷
      const Rz = U.scale(m * r.nz(1, 3)).add(r.chance(0.5) ? W.scale(m * r.nz(1, 3)) : P.c(m * r.nz(1, 3)));
      const A = Rz.mul(F);
      return { ins: INS_CALC, q: fp(A, { paren: true }) + op('÷') + fH, a: fp(Rz),
        steps: [lbl('わる式の逆数をかけて') + fp(A, { paren: true }) + op('×') + H.frac(m, fp(U.scale(k))), eqL(fp(Rz))] };
    }
    const B = U.scale(m * r.nz(1, 4)).add(W.scale(m * r.nz(1, 4))).add(r.chance(0.6) ? m * r.nz(1, 3) : 0), res = B.mul(F);
    return { ins: INS_CALC, q: fp(B, { paren: true }) + op('×') + fH, a: fp(res),
      steps: [eqL(termsOf(B).map((tm, i) => (i ? op('+') : '') + fp(tm, { paren: i > 0 && tm.lead().c.n < 0 }) + op('×') + fH).join('')), eqL(fp(res))] };
  }
  // 3x(x＋y)−x(2x＋3y−1)、2/3a(3a＋9b)−2a(5a−4b)
  const fr = r.chance(0.3);
  const k1 = fr ? U.scale(new Q(r.int(1, 2), 3)) : U.scale(r.int(1, 4)), k2 = U.scale(r.int(1, 4)), s = sgn(pm(r));
  const A = fr ? U.scale(3 * r.int(1, 3)).add(W.scale(3 * r.nz(1, 3))) : U.scale(r.int(1, 3)).add(W.scale(r.nz(1, 4)));
  let B = U.scale(r.int(1, 3)).add(W.scale(r.nz(1, 4))); if (r.chance(0.5)) B = B.add(r.nz(1, 5));
  const parts = [{ s: 1, k: 1, fs: [k1, A] }, { s, k: 1, fs: [k2, B] }];
  const res = A.mul(k1).add(B.mul(k2).scale(s));
  if (res.isZero) retry();
  const q = fp(k1) + fp(A, { paren: true }) + op(s > 0 ? '+' : MINUS) + fp(k2) + fp(B, { paren: true });
  return { ins: '式を展開しなさい。', q, a: fp(res), steps: expandSteps(parts) };
}
function genFactorExtra(r, kind) {
  const ins = '因数分解しなさい。';
  if (kind === 'fracSq') { // a²＋a＋1/4、a²−2/3a＋1/9
    const vn = r.pick(['x', 'a']), V = P.v(vn), f = r.pick([new Q(1, 2), new Q(1, 3), new Q(1, 4), new Q(2, 3), new Q(1, 5), new Q(3, 2)]).mul(r.pick([1, -1]));
    const F = V.add(f);
    return { ins, q: fp(F.pow(2)), a: factH(null, [F, F]),
      steps: [lbl('a²＋2ab＋b²＝(a＋b)² を使って') + H.v(vn) + H.sup(2) + op(f.n < 0 ? MINUS : '+') + '2' + op('×') + fn(f.abs(), 'bare') + op('×') + H.v(vn) + op('+') + '(' + fn(f.abs(), 'bare') + ')' + H.sup(2)] };
  }
  // 2ax²＋4ax＋2a → 2a(x＋1)²
  const k = new P([{ c: r.int(1, 3), v: { a: 1 } }]), kind2 = r.int(0, 2), m = r.nz(1, 6);
  let fs, hint, pd = [];
  if (kind2 === 0) { fs = [X.add(m), X.add(m)]; hint = lbl('a²＋2ab＋b²＝(a＋b)² を使って'); }
  else if (kind2 === 1) { let n; do { n = r.nz(1, 6); } while (n === m || n === -m); fs = [X.add(m), X.add(n)]; pd = [pairDt(m, n)]; hint = lbl(`積が ${fn(m * n, 'bare')}、和が ${fn(m + n, 'bare')} になる2数は ${fn(m, 'bare')} と ${fn(n, 'bare')}`); }
  else { fs = [X.add(Math.abs(m)), X.sub(Math.abs(m))]; hint = lbl('a²−b²＝(a＋b)(a−b) を使って'); }
  const inner = fs[0].mul(fs[1]);
  return { ins, q: fp(k.mul(inner)), a: factH(k, fs), steps: [lbl(`共通因数 ${fp(k)} でくくって`) + fp(k) + fp(inner, { paren: true }), ...pd, hint] };
}
function genSqrtExtra2(r, kind) {
  const sq = H.sqrt, cs = (c, n) => (c === 1 ? '' : c) + sq(n);
  const pr = (s, body) => op(s < 0 ? MINUS : '+') + body;
  const sqH = (x) => (/^\d+$/.test(x) ? x : '(' + x + ')') + H.sup(2);
  let q, res, steps = [];
  if (kind === 'sq2') { // (√5＋√3)²、(2√2−1)²
    const s = sgn(pm(r));
    let X1, X2, v1, v2, R1, R2;
    if (r.chance(0.55)) { const [a, b] = r.shuffle([2, 3, 5, 6, 7]).slice(0, 2); X1 = sq(a); X2 = sq(b); R1 = Rd.of(1, a); R2 = Rd.of(1, b); v1 = a; v2 = b; }
    else { const c = r.int(2, 4), a = r.pick([2, 3, 5]), b = r.int(1, 5); X1 = cs(c, a); X2 = String(b); R1 = Rd.of(c, a); R2 = Rd.of(b); v1 = c * c * a; v2 = b * b; }
    q = '(' + X1 + pr(s, X2) + ')' + H.sup(2); const S = R1.add(R2.scale(s)); res = S.mul(S);
    steps.push(lbl('(a＋b)²＝a²＋2ab＋b² を使って') + sqH(X1) + pr(s, '2' + op('×') + X1 + op('×') + X2) + op('+') + sqH(X2),
      eqL(v1 + pr(s, frd(R1.mul(R2).scale(2)).replace(MINUS, '')) + op('+') + v2));
  } else if (kind === 'conj') { // (3−2√2)(3＋2√2)、(2√6＋√5)(2√6−√5)
    let X1, X2, v1, v2;
    if (r.chance(0.5)) { const p = r.int(1, 5), qq = r.int(1, 3), t = r.pick([2, 3, 5, 6, 7]); X1 = String(p); X2 = cs(qq, t); v1 = p * p; v2 = qq * qq * t; }
    else { const [a, b] = r.shuffle([2, 3, 5, 6, 7]).slice(0, 2), c = r.int(1, 3), d = r.int(1, 2); if (c === 1 && d === 1) retry(); X1 = cs(c, a); X2 = cs(d, b); v1 = c * c * a; v2 = d * d * b; }
    const first = r.chance(0.5);
    q = '(' + X1 + op(first ? MINUS : '+') + X2 + ')(' + X1 + op(first ? '+' : MINUS) + X2 + ')'; res = Rd.of(v1 - v2);
    steps.push(lbl('(a＋b)(a−b)＝a²−b² を使って') + sqH(X1) + op(MINUS) + sqH(X2), eqL(v1 + op(MINUS) + v2));
  } else if (kind === 'divR') { // (√6＋√8)÷√2、(√5−2√2)÷1/2
    const s = sgn(pm(r));
    if (r.chance(0.25)) {
      const [a, b] = r.shuffle([2, 3, 5, 6, 7]).slice(0, 2), c1 = r.int(1, 3), c2 = r.int(1, 3), k = r.int(2, 4);
      const S = Rd.of(c1, a).add(Rd.of(c2 * s, b));
      q = '(' + cs(c1, a) + pr(s, cs(c2, b)) + ')' + op('÷') + H.frac(1, k); res = S.scale(k);
      steps.push(lbl('わる数の逆数をかけて') + '(' + cs(c1, a) + pr(s, cs(c2, b)) + ')' + op('×') + k);
    } else {
      const c = r.pick([2, 3, 5]), n1 = c * r.pick([2, 3, 5, 6]), n2 = r.chance(0.5) ? c * r.pick([2, 3, 4, 5, 6]) : r.pick([2, 3, 8, 12, 18]), c1 = r.chance(0.7) ? 1 : r.int(2, 3), c2 = r.chance(0.6) ? 1 : r.int(2, 3);
      if (n1 === n2) retry();
      const S = Rd.of(c1, n1).add(Rd.of(c2 * s, n2)); res = S.divR(1, c);
      if ([...res.m.values()].some(x => !x.isInt)) retry();
      q = '(' + cs(c1, n1) + pr(s, cs(c2, n2)) + ')' + op('÷') + sq(c);
      steps.push(lbl('それぞれの項をわって') + H.frac(cs(c1, n1), sq(c)) + pr(s, H.frac(cs(c2, n2), sq(c))));
    }
  } else if (kind === 'dist2') { // 3√2(√2＋2)−√2(1＋5√2)
    const a = r.pick([2, 3, 5]), k = r.int(1, 3), m = r.nz(1, 5), n = r.int(1, 5), p = r.nz(1, 5), s = sgn(pm(r));
    const T1 = Rd.of(k, a).mul(Rd.of(1, a).add(Rd.of(m))), T2 = Rd.of(1, a).mul(Rd.of(n).add(Rd.of(p, a)));
    q = cs(k, a) + '(' + sq(a) + pr(m, Math.abs(m)) + ')' + pr(s, sq(a) + '(' + n + pr(p, cs(Math.abs(p), a)) + ')');
    res = T1.add(T2.scale(s));
    steps.push(lbl('分配法則で') + frd(T1) + pr(s, '(' + frd(T2) + ')'));
  } else { // √18÷(−√6)−1/√3、14/√7−√21×√3、√3×2√2−6/√6
    const t = r.pick([2, 3, 5, 6, 7]), u = r.pick([2, 3, 5, 6].filter(x => x !== t)), c1 = r.chance(0.6) ? 1 : r.int(2, 3), s = sgn(pm(r));
    let mH, M;
    if (r.chance(0.5)) { mH = cs(c1, t * u) + op('÷') + (r.chance(0.4) ? '(' + MINUS + sq(u) + ')' : sq(u)); M = Rd.of(c1, t * u).divR(mH.includes('(') ? -1 : 1, u); }
    else { mH = cs(c1, t * u) + op('×') + sq(u); M = Rd.of(c1, t * u).mul(Rd.of(1, u)); }
    const k = r.chance(0.6) ? t * r.int(1, 3) : r.int(1, 6), F = Rd.of(k).divR(1, t), fH = H.frac(String(k), sq(t));
    const front = r.chance(0.6);
    q = front ? mH + pr(s, fH) : fH + pr(s, mH);
    res = front ? M.add(F.scale(s)) : F.add(M.scale(s));
    const ff = (R) => frd(R);
    steps.push(lbl('それぞれ計算して') + (front ? ff(M) + pr(s, ff(F)) : ff(F) + pr(s, ff(M).replace(/^−/, '') === ff(M) ? ff(M) : '(' + ff(M) + ')')));
  }
  if (!res.m.size) retry();
  return { ins: INS_CALC, q, a: frd(res), steps };
}
function genQuadExtra2(r, o, kind) {
  const ins = '二次方程式を解きなさい。', X2 = P.v('x', 1, 2), eq0 = (p) => fp(p) + op('=') + '0';
  if (kind === 'frac') { // x²＋2/3x＋1/9＝0、x²−1/2x＝0
    const f = r.pick([new Q(1, 2), new Q(1, 3), new Q(1, 4), new Q(2, 3), new Q(1, 5), new Q(3, 2)]).mul(r.pick([1, -1]));
    if (r.chance(0.5)) {
      const F = X.add(f), S = F.pow(2);
      return { ins, q: eq0(S), a: xEq(f.neg()), steps: [lbl('左辺を因数分解して') + fp(F, { paren: true }) + H.sup(2) + op('=') + '0', zeroDt(F, F)] };
    }
    const S = X2.sub(X.scale(f)), rs = [new Q(0), f].sort((a, b) => a.sub(b).n);
    return { ins, q: eq0(S), a: H.v('x') + op('=') + rs.map(v => fn(v, 'bare')).join('，'), steps: [lbl('左辺を因数分解して') + H.v('x') + fp(X.sub(f), { paren: true }) + op('=') + '0', zeroDt(X, X.sub(f))] };
  }
  // (x＋4)(x＋5)＝3x＋12、(x＋1)²＝2x＋5
  let S;
  if (o.int || r.chance(0.5)) { const p = r.nz(1, 7); let q; do { q = r.nz(1, 7); } while (q === p && r.chance(0.7)); S = X.sub(p).mul(X.sub(q)); }
  else { let b, c; do { b = r.nz(1, 8); c = r.nz(1, 8); } while (b * b - 4 * c <= 0 || Number.isInteger(Math.sqrt(b * b - 4 * c))); S = X2.add(X.scale(b)).add(c); }
  const a = r.nz(1, 6), b = r.chance(0.35) ? a : r.nz(1, 8);
  const LHS = X.add(a).mul(X.add(b)), RHS = LHS.sub(S);
  if (RHS.coef({ x: 1 }).isZero || Math.abs(RHS.coef({ x: 1 }).n) > 12 || Math.abs(RHS.coef().n) > 40) retry();
  const lH = a === b ? fp(X.add(a), { paren: true }) + H.sup(2) : fp(X.add(a), { paren: true }) + fp(X.add(b), { paren: true });
  const pre = [lbl('左辺を展開して') + eqH(LHS, RHS), lbl('移項して整理すると') + eq0(S)];
  const { a: ans, steps } = quadFinish(S, pre);
  return { ins, q: lH + op('=') + fp(RHS), a: ans, steps };
}

/* ======================= 単元一覧 ======================= */
const UNITS = [
  { id: 'A', g: 1, name: '正負の数の加法・減法', gen: genAddSub, form: 'num',
    terms: { label: '項の数', min: 2, max: 6, unit: '項', note: '選ばないときは LV1:2項、LV2:3〜4項、LV3:2〜3項' },
    types: { 1: ['加法', '減法', 'かっこなし', '同符号の加法', '異符号の加法'], 2: ['かっこ付き', 'かっこなし'], 3: ['小数', '分数', '分数と小数'] },
    since: { '1-3': 4, '1-4': 4, '3-2': 6 } },
  { id: 'B', g: 1, name: '正負の数の乗法・除法', gen: genMulDiv, form: 'num',
    terms: { label: '数の個数', min: 2, max: 5, unit: '個', note: '選ばないときは LV1:2個、LV2:3個、LV3:2〜3個。版5で足した型には使いません', only: ['1-0', '1-1', '2-0', '2-1', '2-2', '3-0', '3-1', '3-2'] },
    types: { 1: ['乗法', '除法', '2けたの数の乗法'], 2: ['乗法のみ', '×のあと÷', '÷のあと×', '÷で分数になる×'], 3: ['分数の乗法', '分数の除法', '分数の乗除'] },
    since: { '1-2': 5, '2-3': 5 } },
  { id: 'C', g: 1, name: '正負の数の四則混合', gen: genMixed, form: 'num',
    types: { 1: ['a＋b×c', 'a−b×c', 'a×b±c', 'a±b÷c'], 2: ['a×(b±c)', '(a−b)÷c', 'a−b×c＋d', 'a÷b−c×d', 'a−b÷(分数)'], 3: ['a×b²−c', '(−a)³÷b＋c', '−a²＋b×c', 'a−(b−c)×d', '{ }を含む', '分数の四則', '分数×{ }', '累乗を含む四則'] },
    since: { '2-4': 5, '3-4': 5, '3-5': 6, '3-6': 6, '3-7': 6 } },
  { id: 'D', g: 1, name: '累乗', gen: genPower, form: 'num',
    types: { 1: ['(−a)²', '−a²', '(−a)³', 'aⁿ±b'], 2: ['累乗×数', '−a²×(−b)²', 'a³−(−b)²', '(−1)ⁿを含む', '累乗を含む加減'], 3: ['(分数)²', '−(分数)²', '(分数)²×数', '累乗÷(分数)²'] },
    since: { '2-4': 6 } },
  { id: 'E', g: 1, name: '素因数分解', gen: genPrime, form: 'prime',
    types: { 1: ['2けたの数'], 2: ['3けたの数'], 3: ['大きな数'] } },
  { id: 'F', g: 1, name: '比例式', gen: genRatio, form: 'num', eq: true,
    types: { 1: ['x:a=b:c', 'a:x=b:c', 'a:b=x:c', 'a:b=c:x'], 2: ['x:a=b:c', 'a:x=b:c', 'a:b=x:c', 'a:b=c:x'], 3: ['(x+m):a=b:c', 'a:x=b:(x+m)'] } },
  { id: 'G', g: 1, name: '文字式の計算', gen: genLinExpr, form: 'poly',
    types: { 1: ['同類項をまとめる', '文字と数の4項', '数×文字式', '文字式÷数', '数×分数の係数の項'], 2: ['( )±( )', '数×( )', '( )÷数', '(分数の式)×数', '( )÷分数'], 3: ['k( )±m( )', '分数の式', '分数×( )±分数×( )', '{ }を含む'] },
    since: { '2-3': 5, '2-4': 5, '3-2': 5, '3-3': 5, '1-4': 6 } },
  { id: 'H', g: 1, name: '式の値', gen: genEval1, form: 'num',
    types: { 1: ['ax＋b', 'a−bx', 'ax'], 2: ['ax²', 'x²＋bx', 'a/x'], 3: ['ax＋by', 'x²＋axy', '−x²y＋by'] } },
  { id: 'I', g: 1, name: '一次方程式', gen: genLinEq, form: 'num', eq: true,
    types: { 1: ['x＋a＝b', 'ax＝b', 'ax＋b＝c', 'a−x＝b', 'x/a＝b'], 2: ['ax＋b＝cx＋d', '定数項が先の形'], 3: ['かっこを含む', '分数を含む', '小数を含む', '係数が分数', '小数（xは左辺だけ）', '両辺にかっこ', '分数×( )の方程式'] },
    since: { '3-3': 5, '3-4': 6, '3-5': 6, '3-6': 6 } },
  { id: 'J', g: 2, name: '多項式の加法・減法', gen: genPolyAdd, form: 'poly',
    terms: { label: '( )の中の項数', min: 2, max: 4, unit: '項', note: '選ばないときはレベルどおり。「同類項（4項）」の型には使いません', only: ['1-0', '2-0', '2-1', '3-0'], opsOf: (n) => 2 * n - 1 },
    types: { 1: ['( )±( )', '同類項（4項）', '3つの( )の加減'], 2: ['k( )±m( )', '2次式の加減', '( )÷数', '分数×( )'], 3: ['分数の式', '{ }を含む', '分数の式（3つ・3項）', '分数×( )±分数×( )'] },
    since: { '1-2': 5, '2-2': 5, '2-3': 5, '3-1': 5, '3-2': 6, '3-3': 6 } },
  { id: 'K', g: 2, name: '単項式の乗法・除法', gen: genMonomial, form: 'poly',
    terms: { label: '単項式の数', min: 2, max: 4, unit: '個', note: '選ばないときはレベルどおり。( )² をふくむ型・わり切れない除法には使いません', only: ['1-0', '1-1', '2-1', '3-0'] },
    types: { 1: ['乗法', '除法', '(単項式)²', '3文字の乗法'], 2: ['( )²×単項式', '乗除の混合', 'わり切れない除法', '÷が2つ'], 3: ['分数係数の乗除', '( )²を含む乗除'] },
    since: { '1-3': 6, '2-3': 6 } },
  { id: 'L', g: 2, name: '式の値', gen: genEval2, form: 'num',
    types: { 1: ['ax＋by', 'ax＋by＋c'], 2: ['式を簡単にして代入'], 3: ['単項式の乗除に代入'] } },
  { id: 'M', g: 2, name: '等式の変形', gen: genTransform, form: 'expr',
    types: { 1: ['yについて解く'], 2: ['xについて解く', 'yについて解く'], 3: ['S＝½ah', 'ℓ＝2(a＋b)', 'm＝(a＋b)/k', 'V＝⅓Sh', 'x＝(a＋b＋c)/3', 'S＝(a＋b)h/2', 'y＝kx−b', 'c＝k(a−b)'] } },
  { id: 'N', g: 2, name: '連立方程式', gen: genSimul, form: 'num', eq: true,
    types: { 1: ['x＋y, x−y の形', '係数がそろう形', '代入法 (y＝…)', '代入法 (x＝…)'], 2: ['加減法'], 3: ['かっこを含む', '分数を含む', '小数を含む', '分子が式の分数'] },
    since: { '1-3': 6, '3-3': 6 } },
  { id: 'O', g: 3, name: '式の展開', gen: genExpand, form: 'poly',
    types: { 1: ['(x＋a)(x＋b)', '(x＋a)²', '(x＋a)(x−a)', '単項式×多項式'], 2: ['(px＋a)(qx＋b)', '(px＋qy)²', '(px＋qy)(px−qy)', '(x＋a)(y＋b)', '多項式÷単項式', '分数の単項式との乗除'], 3: ['積−平方', '平方−和と差の積', 'k( )( )−( )²', '(x＋y＋a)(x＋y−a)', '単項式×多項式の和', '平方＋積', '単項式×多項式の和（2文字）'] },
    since: { '1-3': 5, '2-4': 5, '3-4': 5, '3-5': 5, '2-5': 6, '3-6': 6 } },
  { id: 'P', g: 3, name: '因数分解', gen: genFactor, form: 'fact',
    types: { 1: ['共通因数', 'x²＋(a＋b)x＋ab', '平方の公式', '和と差の積', '共通因数（いろいろ）'], 2: ['共通因数＋公式', '2文字 (x＋ay)(x＋by)', 'p²x²−q²y²', '(px＋q)²', '平方の公式（分数）', '文字の共通因数＋公式'], 3: ['おきかえ', '3次式（共通因数＋公式）', '組み合わせ (xy…)', '共通因数＋平方（2文字）'] },
    since: { '1-4': 5, '2-4': 6, '2-5': 6 } },
  { id: 'Q', g: 3, name: '平方根の計算', gen: genSqrt, form: 'rad',
    terms: { label: '加減の項数', min: 2, max: 5, unit: '項', note: '「同じ√の加減」「簡単にして加減」の型に使います', only: ['1-3', '2-0'] },
    types: { 1: ['√の簡単化', '√a×√b', '√a÷√b', '同じ√の加減', '(a√b)²'], 2: ['簡単にして加減', '分母の有理化', 'a√b×√c', '2種類の√の加減', '√の乗除（3つ）'], 3: ['(√a＋b)²', '(√a＋√b)(√a−√b)', '√a(√b−√c)', '√n−k/√m', '(√a＋b)(√a＋c)', '展開して加える', '乗除と加減の混合', '(√a＋√b)²', '(a＋b√c)(a−b√c)', '( )÷√c', 'k√a( )±√a( )', '有理化を含む混合'] },
    since: { '1-4': 5, '2-3': 5, '2-4': 5, '3-4': 5, '3-5': 5, '3-6': 5, '3-7': 6, '3-8': 6, '3-9': 6, '3-10': 6, '3-11': 6 } },
  { id: 'R', g: 3, name: '二次方程式', gen: genQuad, form: 'rad', eq: true,
    types: { 1: ['x²＝k', '(x＋a)²＝k', '因数分解で解く', 'x²−ax＝0', 'x²＝ax'], 2: ['因数分解（重解も）', '移項して因数分解', '解の公式 / 係数≠1', '解の公式（答えに√）'], 3: ['展開して整理', '解の公式 (a≠1) / 係数≠1', '係数が分数', '両辺に式（展開して整理）'] },
    since: { '1-4': 5, '2-3': 5, '3-2': 6, '3-3': 6 } },
];
