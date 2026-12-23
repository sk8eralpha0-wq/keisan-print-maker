'use strict';
/* =========================================================
 *  小学校の計算（やり直し用）
 *    整数・小数・分数の四則、計算の順序、かっこ、筆算
 *    単元の記号は「0A」のような2文字（中学の単元の1文字の記号と重ならない）
 *    負の数は出さない（途中の計算でも負にならない問題だけを出す）
 * ========================================================= */
const G_ELEM = 6;

/* ---------- 数の部品 ---------- */
const eInt = (k) => E.n(new Q(k));
/** m ÷ 10^k の小数 */
const eDec = (m, k) => E.n(new Q(m, 10 ** k), 'bare', true);
const eFr = (n, d) => E.n(new Q(n, d));
/** 帯分数の表示 */
function mixedH(v) {
  const w = Math.floor(v.n / v.d), n = v.n - w * v.d;
  return TXT ? `(${w}+${n}/${v.d})` : `<span class="mxf">${w}${H.frac(n, v.d)}</span>`;
}
/** 帯分数で書いた数（途中式の1行目で仮分数になおす） */
const eMix = (v) => ({ ...E.n(v, 'bare', false, mixedH(v)), mx: true });
/** 分子：分母と約分できない 1〜d−1 の数 */
function numer(r, d, lo = 1, hi = d - 1) {
  for (let i = 0; i < 40; i++) { const n = r.int(lo, hi); if (gcd(n, d) === 1) return n; }
  retry();
}
/** 真分数 */
const rfrac = (r, dmin, dmax) => { const d = r.int(dmin, dmax); return new Q(numer(r, d), d); };
/** 帯分数の値（整数部分 1〜wmax） */
const rmix = (r, dmin, dmax, wmax) => rfrac(r, dmin, dmax).add(r.int(1, wmax));
/** 整数でない小数 m/10^k（m は 10 の倍数にしない） */
function rdec(r, lo, hi, k) {
  for (let i = 0; i < 40; i++) { const m = r.int(lo, hi); if (m % 10) return eDec(m, k); }
  retry();
}

/* ---------- 式の形（テンプレート） ----------
 *  'a+b*c'・'(a-b)/c'・'a*{b-(c+d)}' の形から式の木を作る。文字の位置に val(番号, 役割) の数を入れる
 *  役割：'num' わられる数、'div' わる数、'mul' かけ算の数、'add' たし算・ひき算の数
 */
function tplRoles(s) {
  const roles = [];
  for (let i = 0; i < s.length; i++) {
    if (!/[a-z]/.test(s[i])) continue;
    const prev = s[i - 1], next = s[i + 1];
    roles.push(prev === '/' ? 'div' : next === '/' ? 'num' : (prev === '*' || next === '*') ? 'mul' : 'add');
  }
  return roles;
}
function tpl(s, val) {
  let p = 0, k = 0;
  const roles = tplRoles(s);
  const expr = () => {
    const items = [[1, term()]];
    while (s[p] === '+' || s[p] === '-') { const sg = s[p++] === '+' ? 1 : -1; items.push([sg, term()]); }
    return items.length === 1 ? items[0][1] : E.sum(items);
  };
  const term = () => {
    const list = [factor()];
    while (s[p] === '*' || s[p] === '/') list.push(s[p++] === '*' ? '×' : '÷', factor());
    return list.length === 1 ? list[0] : E.prod(list);
  };
  const factor = () => {
    const c = s[p++];
    if (c === '(' || c === '{') { const x = expr(); p++; return c === '(' ? E.par(x) : E.br(x); }
    const i = k++; return val(i, roles[i]);
  };
  return expr();
}
/** 式の形の表示用の名前：'a+b*c' → 'a＋b×c' */
const tplName = (s) => s.replace(/\+/g, '＋').replace(/-/g, '−').replace(/\*/g, '×').replace(/\//g, '÷');

/* ---------- 問題の条件 ---------- */
/** 左から計算していって、途中で負の数にならない */
function nonNeg(n) {
  switch (n.k) {
    case 'n': return n.v.n >= 0;
    case '(': return nonNeg(n.x);
    case 'w': return nonNeg(n.b);
    case 'p': return n.items.every(i => nonNeg(i.t));
    case 's': {
      let acc = new Q(0);
      for (const i of n.items) {
        if (!nonNeg(i.t)) return false;
        acc = i.s > 0 ? acc.add(ev(i.t)) : acc.sub(ev(i.t));
        if (acc.n < 0) return false;
      }
      return true;
    }
  }
  return true;
}
/** 途中の値がすべて条件 ok(値) をみたす（左から順に計算したとき） */
function allSteps(n, ok) {
  switch (n.k) {
    case 'n': return ok(n.v);
    case '(': return allSteps(n.x, ok) && ok(ev(n.x));
    case 's': return n.items.every(i => allSteps(i.t, ok)) && ok(ev(n));
    case 'p': {
      if (!n.items.every(i => allSteps(i.t, ok))) return false;
      let a = ev(n.items[0].t);
      for (let i = 1; i < n.items.length; i++) { const b = ev(n.items[i].t); a = n.items[i].o === '÷' ? a.div(b) : a.mul(b); if (!ok(a)) return false; }
      return true;
    }
  }
  return true;
}
const finDec = (v) => { let d = v.d; while (d % 2 === 0) d /= 2; while (d % 5 === 0) d /= 5; return d === 1 && v.d <= 1000; };
/** 条件をみたす式ができるまで作り直す */
function pickTree(make, ok, tries = 400) {
  for (let i = 0; i < tries; i++) {
    const n = make();
    if (n && nonNeg(n) && ok(n)) return n;
  }
  retry();
}
const okInt = (max = 999) => (n) => allSteps(n, v => v.isInt && v.n <= max) && ev(n).n > 0;
const okDec = (max = 999) => (n) => allSteps(n, v => finDec(v) && v.valueOf() <= max) && ev(n).n > 0;
const okFrac = (dmax = 60, max = 30) => (n) => allSteps(n, v => v.d <= dmax && v.valueOf() <= max) && ev(n).n > 0;

/** 答えの表示：仮分数のときは帯分数も添える */
function elemAns(v, dec) {
  if (dec || v.isInt) return fn(v, 'bare', dec);
  if (v.n > v.d && !TXT) return fn(v, 'bare') + `<span class="mxa">（${mixedH(v)}）</span>`;
  return fn(v, 'bare');
}
/** 式の木から問題を作る。alt は計算に使う式（小数を分数になおした式など） */
function elemProblem(ins, node, alt, altLabel = '小数を分数になおして') {
  const prev = RD_ELEM; RD_ELEM = true;
  try {
    const base = alt || node;
    const p = exprProblem(ins, base);
    if (alt) { p.q = fe(node); p.steps = [lbl(altLabel) + op('=') + fe(alt), ...p.steps]; }
    p.a = elemAns(ev(base), anyDec(base));
    p.form = 'elem';
    return p;
  } finally { RD_ELEM = prev; }
}
const INS = '計算しなさい。';

/* ======================= 整数のたし算・ひき算 ======================= */
/** 考え方の行を、途中式の前に足す */
function withSteps(p, pre) { p.steps = [...pre.filter(Boolean), ...p.steps]; return p; }
const X_ = (x) => op('×'), P_ = (s) => op(s > 0 ? '+' : MINUS);
function genEAddSub(r, lv, o) {
  const t = o.t;
  let a, b, s = 1;
  const two = () => elemProblem(INS, E.sum([[1, eInt(a)], [s, eInt(b)]]));
  if (lv === 1) {
    if (t === 0) { const u = r.int(1, 8); b = r.int(1, 9 - u); a = u + 10 * r.int(0, 8); }
    else if (t === 1) { a = r.int(2, 9); b = r.int(11 - a, 9); if (r.chance(0.4)) a += 10 * r.int(1, 8); }
    else if (t === 2) { s = -1; const u = r.int(1, 9); b = r.int(1, u); a = u + 10 * r.int(0, 8); if (a === b) a += 10; }
    else { s = -1; const u = r.int(1, 8); b = r.int(u + 1, 9); a = u + 10 * r.int(1, 8); }
    const u = a % 10;
    if (t === 1) { const k = 10 - u; return withSteps(two(), [lbl('10のまとまりをつくって') + a + op('+') + k + op('+') + (b - k), op('=') + (a + k) + op('+') + (b - k)]); }
    if (t === 3) return withSteps(two(), [lbl('十の位から10をかりて') + (a - u) + op(MINUS) + b + op('+') + u, op('=') + (a - u - b) + op('+') + u]);
    if (a >= 10) return withSteps(two(), [lbl('一の位どうしを計算して') + u + P_(s) + b + op('=') + (u + s * b)]);
    return withSteps(two(), [lbl('ゆびや図で数えてもよい') + a + P_(s) + b]);
  }
  if (lv === 2) {
    if (t < 2) {
      if (t === 0) { a = r.int(11, 89); b = r.int(11, 89); } else { s = -1; a = r.int(30, 99); b = r.int(11, a - 5); }
      if (b % 10 === 0) b++;
      const bt = b - (b % 10), bu = b % 10;
      return withSteps(two(), [lbl(`${s > 0 ? 'たす' : 'ひく'}数を十の位と一の位に分けて`) + a + P_(s) + bt + P_(s) + bu, op('=') + (a + s * bt) + P_(s) + bu]);
    }
    const u = r.pick([10, 100]); s = r.chance(0.5) ? 1 : -1;
    a = r.int(2, 15) * u; b = r.int(1, 9) * u;
    if (s < 0 && b >= a) [a, b] = [b + u * r.int(1, 5), a];
    return withSteps(two(), [lbl(`${u} がいくつ分かで考えて`) + (a / u) + P_(s) + (b / u) + op('=') + (a / u + s * b / u)]);
  }
  if (t === 0) {
    const node = pickTree(() => E.sum([[1, eInt(r.int(10, 99))], [r.chance(0.5) ? 1 : -1, eInt(r.int(5, 99))], [r.chance(0.5) ? 1 : -1, eInt(r.int(5, 99))]]), okInt(999));
    return elemProblem(INS, node);
  }
  a = r.int(101, 999); b = r.int(11, 999); s = r.chance(0.5) ? 1 : -1;
  if (s < 0 && b > a) [a, b] = [b, a];
  const bh = b - (b % 100), br = b % 100;
  return withSteps(two(), [bh && br ? lbl(`${s > 0 ? 'たす' : 'ひく'}数を分けて`) + a + P_(s) + bh + P_(s) + br : '', bh && br ? op('=') + (a + s * bh) + P_(s) + br : '']);
}

/* ======================= 整数のかけ算・わり算 ======================= */
/** あまりのあるわり算 */
function remProblem(a, d) {
  const q = Math.floor(a / d), m = a % d;
  return {
    ins: 'わり算をしなさい。わり切れないときは、あまりも出しなさい。', q: a + op('÷') + d,
    a: m ? `${q} あまり ${m}` : String(q), form: 'rem',
    steps: [lbl(`${d}の段で、${a}をこえない数は`) + d + op('×') + q + op('=') + d * q, m ? lbl('たしかめ') + d + op('×') + q + op('+') + m + op('=') + a : ''].filter(Boolean),
  };
}
function genEMulDiv(r, lv, o) {
  const t = o.t;
  const mul = (a, b, pre) => withSteps(elemProblem(INS, E.prod([eInt(a), '×', eInt(b)])), pre || []);
  const div = (d, q, pre) => withSteps(elemProblem(INS, E.prod([eInt(d * q), '÷', eInt(d)])), pre || []);
  const dan = (a, b) => lbl(`${a}の段`) + [...Array(b)].map((_, k) => a * (k + 1)).join('，');
  if (lv === 1) {
    if (t === 0) { const a = r.int(2, 9), b = r.int(1, 9); return mul(a, b, [dan(a, b)]); }
    const d = r.int(2, 9), q = r.int(1, 9);
    return div(d, q, [lbl('九九で') + d + op('×') + '□' + op('=') + d * q + '　□' + op('=') + q]);
  }
  if (lv === 2) {
    if (t === 0) { const a = r.int(11, 99), b = r.int(2, 9), at = a - (a % 10), au = a % 10; return mul(a, b, [au ? lbl('十の位と一の位に分けて') + at + op('×') + b + op('+') + au + op('×') + b : '', au ? op('=') + at * b + op('+') + au * b : '']); }
    if (t === 1) { const u = r.pick([10, 100]), k = r.int(1, 9), b = r.int(2, 9); return mul(k * u, b, [lbl(`${u} がいくつ分かで考えて`) + k + op('×') + b + op('×') + u, op('=') + k * b + op('×') + u]); }
    if (t === 2) { const d = r.int(2, 9); return remProblem(d * r.int(1, 9) + r.int(1, d - 1), d); }
    const d = r.int(2, 9), q = r.int(10, Math.floor(99 / d)), qt = q - (q % 10), qu = q % 10;
    return div(d, q, [qu ? lbl('わられる数を分けて') + d * qt + op('÷') + d + op('+') + d * qu + op('÷') + d : '', qu ? op('=') + qt + op('+') + qu : '']);
  }
  if (t === 0) { const a = r.int(11, 99), b = r.int(11, 99), bt = b - (b % 10), bu = b % 10; return mul(a, b, [bu ? lbl('かける数を分けて') + a + op('×') + bt + op('+') + a + op('×') + bu : '', bu ? op('=') + a * bt + op('+') + a * bu : '']); }
  if (t === 1) { const d = r.int(2, 9) * 10, q = r.int(2, 9); return div(d, q, [lbl('10 がいくつ分かで考えて') + (d * q / 10) + op('÷') + d / 10]); }
  const d = r.int(11, 39), q = r.int(2, Math.floor(999 / d));
  return div(d, q, [lbl(`わる数を ${Math.round(d / 10) * 10} とみて見当をつけ、たしかめると`) + d + op('×') + q + op('=') + d * q]);
}

/* ======================= 小数のたし算・ひき算 ======================= */
/** 小数点より下のけた数 */
const decK = (v) => { let k = 0; while (!v.mul(10 ** k).isInt && k < 6) k++; return k; };
const decS = (v) => fn(v, 'bare', true);
/** 小数の計算の考え方の行（整数になおして考える） */
function decHint(a, ope, b) {
  if (ope === '+' || ope === MINUS) {
    const f = 10 ** Math.max(decK(a), decK(b)), ma = a.mul(f).n, mb = b.mul(f).n;
    return [lbl(`${decS(new Q(1, f))} がいくつ分かで考えて`) + ma + op(ope) + mb + op('=') + (ope === '+' ? ma + mb : ma - mb)];
  }
  if (ope === '×') {
    const ka = decK(a), kb = decK(b), ma = a.mul(10 ** ka).n, mb = b.mul(10 ** kb).n;
    return [lbl(`整数としてかけて、小数点を${ka + kb}けた左に移す`) + ma + op('×') + mb + op('=') + ma * mb];
  }
  const kb = decK(b);
  if (kb) { const f = 10 ** kb; return [lbl(`わる数とわられる数を${f}倍して`) + decS(a.mul(f)) + op('÷') + b.mul(f).n]; }
  const q = a.div(b), f = 10 ** Math.max(decK(a), decK(q));
  return f > 1 ? [lbl(`${decS(new Q(1, f))} がいくつ分かで考えて`) + a.mul(f).n + op('÷') + b.n + op('=') + q.mul(f).n] : [];
}
function genEDecAS(r, lv, o) {
  const t = o.t;
  const two = (a, b, s) => {
    if (s < 0 && ev(b).valueOf() > ev(a).valueOf()) [a, b] = [b, a];
    return withSteps(elemProblem(INS, E.sum([[1, a], [s, b]])), decHint(ev(a), s > 0 ? '+' : MINUS, ev(b)));
  };
  const sg = () => (r.chance(0.5) ? 1 : -1);
  if (lv === 1) return two(rdec(r, 1, 99, 1), rdec(r, 1, 99, 1), t === 0 ? 1 : -1);
  if (lv === 2) {
    if (t === 0) return two(rdec(r, 1, 999, 2), rdec(r, 1, 999, 2), sg());
    if (t === 1) return r.chance(0.5) ? two(eInt(r.int(1, 20)), rdec(r, 1, 99, 1), sg()) : two(rdec(r, 1, 99, 1), eInt(r.int(1, 20)), sg());
    return r.chance(0.5) ? two(rdec(r, 1, 99, 1), rdec(r, 1, 999, 2), sg()) : two(rdec(r, 1, 999, 2), rdec(r, 1, 99, 1), sg());
  }
  if (t === 0) {
    const node = pickTree(() => E.sum([[1, rdec(r, 10, 99, 1)], [sg(), rdec(r, 1, 99, r.pick([1, 2]))], [sg(), rdec(r, 1, 99, 1)]]), okDec());
    return elemProblem(INS, node);
  }
  return two(rdec(r, 100, 999, 1), rdec(r, 100, 9999, 2), sg());
}

/* ======================= 小数のかけ算・わり算 ======================= */
function genEDecMD(r, lv, o) {
  const t = o.t;
  // 整数も小数として扱う（答えを小数で書くため）
  const dInt = (k) => E.n(new Q(k), 'bare', true);
  const pr = (a, ope, b) => withSteps(elemProblem(INS, E.prod([a, ope, b])), decHint(ev(a), ope, ev(b)));
  /** わる数 d と商 q から、わられる数を作る。whole：わられる数を整数に（true）／小数に（false） */
  const divBy = (d, q, whole) => {
    const a = ev(d).mul(ev(q));
    if (!finDec(a) || (whole !== undefined && a.isInt !== whole)) retry();
    return pr(E.n(a, 'bare', true), '÷', d);
  };
  if (lv === 1) {
    if (t === 0) return pr(rdec(r, 2, 99, 1), '×', dInt(r.int(2, 9)));
    return divBy(dInt(r.int(2, 9)), rdec(r, 2, 40, 1), false);
  }
  if (lv === 2) {
    if (t === 0) return pr(rdec(r, 2, 60, 1), '×', rdec(r, 2, 40, 1));
    if (t === 1) return divBy(rdec(r, 2, 25, 1), dInt(r.int(2, 20)), true);
    return divBy(rdec(r, 2, 40, 1), r.chance(0.6) ? dInt(r.int(2, 12)) : rdec(r, 2, 40, 1), false);
  }
  if (t === 0) return r.chance(0.5) ? pr(rdec(r, 2, 99, 2), '×', dInt(r.int(2, 9))) : pr(rdec(r, 2, 99, 2), '×', rdec(r, 2, 30, 1));
  // わり進むわり算
  const d = r.pick([2, 4, 5, 8, 4, 8]);
  const a = r.chance(0.6) ? dInt(r.int(1, 30)) : rdec(r, 2, 99, 1);
  const v = ev(a).div(d);
  if (v.isInt || !finDec(v)) retry();
  return pr(a, '÷', dInt(d));
}

/* ======================= 分数のたし算・ひき算 ======================= */
function genEFracAS(r, lv, o) {
  const t = o.t;
  const sum = (list) => pickTree(() => E.sum(list()), okFrac(60, 30));
  if (lv === 1) {
    if (t === 2) {
      return elemProblem(INS, sum(() => { const d = r.int(3, 9); return [[1, eMix(new Q(numer(r, d), d).add(r.int(1, 4)))], [r.chance(0.5) ? 1 : -1, eMix(new Q(numer(r, d), d).add(r.int(1, 3)))]]; }));
    }
    return elemProblem(INS, sum(() => {
      const d = r.int(3, 12), a = numer(r, d), b = numer(r, d);
      return t === 0 ? [[1, eFr(a, d)], [1, eFr(b, d)]] : [[1, eFr(Math.max(a, b), d)], [-1, eFr(Math.min(a, b), d)]];
    }));
  }
  if (lv === 2) {
    if (t === 2) {
      // 答えを約分する
      const node = pickTree(() => {
        const d1 = r.int(2, 12), d2 = r.int(2, 12), s = r.chance(0.5) ? 1 : -1;
        const a = new Q(numer(r, d1), d1), b = new Q(numer(r, d2), d2);
        const L = lcm(d1, d2), v = s > 0 ? a.add(b) : a.sub(b);
        if (v.d === L || v.isInt) return null; // 約分がない
        return E.sum([[1, E.n(a)], [s, E.n(b)]]);
      }, okFrac());
      return elemProblem(INS, node);
    }
    return elemProblem(INS, sum(() => {
      let d1 = r.int(2, 10), d2 = r.int(2, 10); if (d1 === d2) d2 = d1 + r.int(1, 3);
      const a = new Q(numer(r, d1), d1), b = new Q(numer(r, d2), d2);
      if (t === 0) return [[1, E.n(a)], [1, E.n(b)]];
      return a.valueOf() >= b.valueOf() ? [[1, E.n(a)], [-1, E.n(b)]] : [[1, E.n(b)], [-1, E.n(a)]];
    }));
  }
  if (t === 0) {
    return elemProblem(INS, sum(() => {
      let d1 = r.int(2, 8), d2 = r.int(2, 8); if (d1 === d2) d2++;
      return [[1, eMix(new Q(numer(r, d1), d1).add(r.int(1, 4)))], [r.chance(0.5) ? 1 : -1, eMix(new Q(numer(r, d2), d2).add(r.int(1, 3)))]];
    }));
  }
  return elemProblem(INS, sum(() => [[1, E.n(rfrac(r, 2, 9))], [r.chance(0.6) ? 1 : -1, E.n(rfrac(r, 2, 9))], [r.chance(0.5) ? 1 : -1, E.n(rfrac(r, 2, 9))]]));
}

/* ======================= 分数のかけ算・わり算 ======================= */
function genEFracMD(r, lv, o) {
  const t = o.t;
  const ok = (n) => okFrac(200, 60)(n);
  const prod = (make) => elemProblem(INS, pickTree(() => E.prod(make()), ok));
  if (lv === 1) {
    if (t === 0) return prod(() => [E.n(rfrac(r, 2, 12)), '×', eInt(r.int(2, 9))]);
    if (t === 1) return prod(() => [E.n(rfrac(r, 2, 9)), '÷', eInt(r.int(2, 9))]);
    return prod(() => { const b = r.int(2, 12); let a = r.int(1, 20); if (a % b === 0) a++; return [eInt(a), '÷', eInt(b)]; });
  }
  if (lv === 2) {
    if (t === 0) return prod(() => [E.n(rfrac(r, 2, 9)), '×', E.n(rfrac(r, 2, 9))]);
    if (t === 1) return prod(() => [E.n(rfrac(r, 2, 9)), '÷', E.n(rfrac(r, 2, 9))]);
    // 約分してから計算：かける数どうしで約分できる
    return elemProblem(INS, pickTree(() => {
      const a = rfrac(r, 2, 12), b = rfrac(r, 2, 12), ope = r.pick(['×', '÷']);
      const c = ope === '×' ? b : new Q(b.d, b.n);
      if (gcd(a.n, c.d) === 1 && gcd(c.n, a.d) === 1) return null;
      return E.prod([E.n(a), ope, E.n(b)]);
    }, ok));
  }
  if (t === 0) return prod(() => [eMix(rmix(r, 2, 6, 3)), r.pick(['×', '÷']), r.chance(0.5) ? eMix(rmix(r, 2, 6, 2)) : E.n(rfrac(r, 2, 9))]);
  if (t === 1) return prod(() => [E.n(rfrac(r, 2, 9)), r.pick(['×', '÷']), E.n(rfrac(r, 2, 9)), r.pick(['×', '÷']), E.n(rfrac(r, 2, 9))]);
  // 小数・整数と分数のかけ算・わり算（小数を分数になおす）
  for (let i = 0; i < 200; i++) {
    const s = r.pick(['a*b', 'a/b', 'a*b/c', 'a/b*c']);
    const kinds = tplRoles(s).map((_, k) => (k === 0 ? 'dec' : r.pick(['frac', 'frac', 'dec', 'int'])));
    if (!kinds.includes('frac')) kinds[kinds.length - 1] = 'frac';
    const vals = kinds.map(k => (k === 'dec' ? rdec(r, 2, 25, 1) : k === 'int' ? eInt(r.int(2, 9)) : E.n(rfrac(r, 2, 9))));
    const node = tpl(s, (k) => vals[k]), alt = tpl(s, (k) => (vals[k].dec ? E.n(vals[k].v) : vals[k]));
    if (nonNeg(alt) && ok(alt)) return elemProblem(INS, node, alt);
  }
  retry();
}

/* ======================= 計算の順序・かっこ ======================= */
/** 役割に合わせた整数 */
function intFor(r, role) {
  if (role === 'div') return eInt(r.int(2, 9));
  if (role === 'num') return eInt(r.int(12, 96));
  if (role === 'mul') return eInt(r.int(2, 12));
  return eInt(r.int(3, 60));
}
const tplInt = (r, s, max = 999) => pickTree(() => tpl(s, (k, role) => intFor(r, role)), (n) => okInt(max)(n) && ev(n).n > 1);
const ORDER_T = {
  1: ['a+b*c', 'a-b*c', 'a+b/c', 'a*b-c'],
  2: ['a*b+c*d', 'a*b-c/d', 'a-b/c*d', 'a/b*c'],
};
function genEOrder(r, lv, o) {
  const t = o.t;
  if (lv < 3) return elemProblem(INS, tplInt(r, ORDER_T[lv][t]));
  if (t === 2) return elemProblem(INS, tplInt(r, r.pick(['a-b+c', 'a+b-c-d', 'a-b-c+d'])));
  // 4つ・5つの数の四則（たし算・ひき算と、かけ算・わり算の両方をふくむ）
  const n = t === 0 ? 4 : 5;
  for (let i = 0; i < 60; i++) {
    const ops = [...Array(n - 1)].map(() => r.pick(['+', '-', '*', '/']));
    if (!ops.some(x => x === '+' || x === '-') || !ops.some(x => x === '*' || x === '/')) continue;
    const s = 'abcde'.slice(0, n).split('').map((c, k) => (k ? ops[k - 1] : '') + c).join('');
    try { return elemProblem(INS, tplInt(r, s)); } catch (e) { if (!(e instanceof Retry)) throw e; }
  }
  retry();
}
const PAREN_T = {
  1: ['(a+b)*c', 'a*(b-c)', '(a-b)/c', 'a/(b+c)'],
  2: ['a-(b+c)', '(a+b)*(c-d)', 'a+b*(c-d)', '(a-b*c)/d'],
};
function genEParen(r, lv, o) {
  const t = o.t;
  if (lv < 3) return elemProblem(INS, tplInt(r, PAREN_T[lv][t]));
  if (t === 0) return elemProblem(INS, tplInt(r, r.pick(['a*{b-(c+d)}', '{a-(b+c)}/d', 'a-{b+(c-d)*e}', '{a+b*(c-d)}/e'])));
  const s = r.pick(['(a+b)*c', 'a*(b-c)', '(a-b)/c', '(a+b)/c']);
  if (t === 1) {
    const node = pickTree(() => tpl(s, (k, role) => (role === 'div' || role === 'mul' ? (r.chance(0.5) ? eInt(r.int(2, 9)) : rdec(r, 2, 25, 1)) : rdec(r, 2, 99, 1))), okDec());
    return elemProblem(INS, node);
  }
  const node = pickTree(() => tpl(s, (k, role) => (role === 'div' || role === 'mul' ? (r.chance(0.5) ? eInt(r.int(2, 9)) : E.n(rfrac(r, 2, 9))) : E.n(rfrac(r, 2, 9)))), okFrac(60, 30));
  return elemProblem(INS, node);
}

/* ======================= 小数・分数の四則混合 ======================= */
function genEDF(r, lv, o) {
  const t = o.t;
  if (lv === 1) {
    const s = r.pick(['a+b*c', 'a-b*c', 'a*b+c', 'a/b+c', 'a*b-c']);
    return elemProblem(INS, pickTree(() => tpl(s, (k, role) => (role === 'div' ? eInt(r.int(2, 5)) : role === 'mul' && r.chance(0.5) ? eInt(r.int(2, 9)) : rdec(r, 2, 99, 1))), okDec()));
  }
  // 分数と小数をまぜるときは、小数を分数になおした式で計算する
  const mixed = (s, kindOf) => {
    for (let i = 0; i < 300; i++) {
      const vals = tplRoles(s).map((role, k) => {
        const kind = kindOf(role, k);
        return kind === 'dec' ? rdec(r, 2, 25, 1) : kind === 'int' ? eInt(r.int(2, 9)) : E.n(rfrac(r, 2, 9));
      });
      if (!vals.some(v => v.dec)) return elemProblem(INS, pickTree(() => tpl(s, (k) => vals[k]), okFrac(60, 30), 1));
      const node = tpl(s, (k) => vals[k]), alt = tpl(s, (k) => (vals[k].dec ? E.n(vals[k].v) : vals[k]));
      if (nonNeg(alt) && okFrac(60, 30)(alt) && !(vals.every(v => v.dec || v.v.isInt))) return elemProblem(INS, node, alt);
    }
    retry();
  };
  if (lv === 2) {
    if (t === 0) {
      const s = r.pick(['a+b*c', 'a-b*c', 'a*b+c', 'a-b/c', 'a/b+c']);
      return elemProblem(INS, pickTree(() => tpl(s, (k, role) => (role === 'div' && r.chance(0.4) ? eInt(r.int(2, 6)) : E.n(rfrac(r, 2, 9)))), okFrac(60, 30)));
    }
    return mixed(r.pick(['a*b', 'a/b', 'a*b*c', 'a/b*c']), (role, k) => (k === 0 ? 'dec' : r.pick(['frac', 'dec'])));
  }
  if (t === 0) return mixed(r.pick(['a+b*c', 'a-b*c', 'a*b+c', 'a-b/c', 'a/b-c']), () => r.pick(['frac', 'dec']));
  return mixed(r.pick(['(a+b)*c', '(a-b)/c', 'a*(b+c)', 'a/(b-c)', '(a+b)*c-d']), () => r.pick(['frac', 'dec', 'frac']));
}

/* ======================= 筆算 ======================= */
// 数は {m, k}（m を 10^k でわった数）で持つ
const dn = (m, k = 0) => ({ m, k });
function dstr(x) { const s = String(x.m).padStart(x.k + 1, '0'); return { i: x.k ? s.slice(0, -x.k) : s, f: x.k ? s.slice(-x.k) : '' }; }
const dval = (x) => new Q(x.m, 10 ** x.k);
const dAns = (x) => fn(dval(x), 'bare', x.k > 0 && !dval(x).isInt);
const dH = (x) => { const s = dstr(x); return s.i + (s.f ? '.' + s.f : ''); };
/** 表の行：cells[列] = {t, c}（c はクラス） */
const hsRow = (cls = '') => ({ cls, cells: {} });
function hsPut(row, col, t, c = '') { const x = row.cells[col] || (row.cells[col] = { t: '', c: '' }); if (t !== '') x.t = t; if (c) x.c = (x.c + ' ' + c).trim(); }
/** 数字を右から end の列までならべる */
function hsNum(row, digits, end, cls = '') { const s = String(digits); for (let i = 0; i < s.length; i++) hsPut(row, end - s.length + 1 + i, s[i], cls); }
function hsLine(row, c0, c1) { for (let c = c0; c <= c1; c++) hsPut(row, c, '', 'bt'); }
/** guide：問題用紙の補助線（方眼）をつける最初の列。null なら補助線なし */
function hsTable(rows, ncol, cls = '', guide = null) {
  if (TXT) return '[筆算]';
  const g = (row, c) => guide !== null && c >= guide && row.cls !== 'cy' ? ' g' : '';
  return `<table class="hs ${cls}${guide !== null ? ' guide' : ''}">${rows.map(row => `<tr class="${row.cls}">${[...Array(ncol)].map((_, c) => { const x = row.cells[c]; return `<td class="${((x ? x.c : '') + g(row, c)).trim()}">${x ? x.t : ''}</td>`; }).join('')}</tr>`).join('')}</table>`;
}
/** 途中の計算を書くための、からの行 */
const hsBlank = (n) => [...Array(Math.max(0, n))].map(() => hsRow());
/** 小数点の位置に点をうつ（数の一の位の列） */
function hsPoint(row, col) { hsPut(row, col, '', 'pt'); }

/** たし算・ひき算の筆算（小数点の位置をそろえる） */
/* ---- くわしい解説：筆算の手順を、位ごと・けたごとに書く ---- */
const HS_PLACE = ['一', '十', '百', '千', '一万', '十万', '百万'];
const placeName = (e) => (e >= 0 ? (HS_PLACE[e] || `10^${e}`) + 'の位' : `1/${10 ** -e}の位`);
function hsAddSubDt(A, B, s) {
  const F = Math.max(A.k, B.k), a = A.m * 10 ** (F - A.k), b = B.m * 10 ** (F - B.k);
  const n = Math.max(String(a).length, String(b).length), na = String(a).length, nb = String(b).length, out = [];
  let c = 0;
  for (let i = 0; i < n; i++) {
    const x = Math.floor(a / 10 ** i) % 10, y = Math.floor(b / 10 ** i) % 10, pl = placeName(i - F), last = i === n - 1;
    if (s > 0) {
      const v = x + y + c; if ((i >= nb || i >= na) && !c) break; // あとは上の数をそのままおろす
      const up = v > 9;
      out.push(`${pl}：${i >= nb ? x : i >= na ? y : `${x}＋${y}`}${c ? '＋くり上げた1' : ''}＝${v}${up ? (last ? '' : `（${v % 10} を書いて、1 くり上げる）`) : ''}`);
      c = up ? 1 : 0;
    } else {
      if (i >= nb && !c) break;
      if (i >= nb && x) { if (x > 1 || !last) out.push(`${pl}：${x} は1かしたので ${x - 1}`); break; }
      const t = x - c, br = t < y, pre = c ? `${x} は1かしたので ${t}。` : '';
      if (c && t < 0) { out.push(`${pl}：0 は、上の位から1かりて 10、下の位に1かしたので 9。9−${y}＝${9 - y}`); c = 1; continue; }
      out.push(`${pl}：${pre}${br ? `${t} から ${y} はひけないので、上の位から1かりて ${t + 10}−${y}＝${t + 10 - y}` : `${t}−${y}＝${t - y}`}`);
      c = br ? 1 : 0;
    }
  }
  if (F) out.push('小数点は、上の数とそろえて同じ位置にうつ');
  if (F && (a + s * b) % 10 === 0) out.push('小数点より右の、終わりの 0 は消す');
  return out.map(t => dt(t, ''));
}
function hsMulDt(A, B) {
  const ds = String(B.m).split('').reverse().map(Number), out = [], parts = [];
  ds.forEach((g, j) => {
    if (!g) { if (ds.length > 1) out.push(`${HS_PLACE[j]}の位の 0 をかけると 0 なので、書かずに次の位へ`); return; }
    parts.push(A.m * g * 10 ** j);
    out.push(ds.length > 1 ? `かける数の${HS_PLACE[j]}の位：${A.m}×${g}＝${A.m * g}${j ? `（${j}つ左にずらして書く）` : ''}` : `${A.m}×${g} を、一の位から順に計算して ${A.m * g}`);
  });
  if (parts.length > 1) out.push(`たてにたす：${parts.join('＋')}＝${A.m * B.m}`);
  if (A.k + B.k) out.push(`小数点より右のけた数は、${A.k && B.k ? `${A.k}＋${B.k}＝${A.k + B.k}` : `${A.k + B.k}`} けた。答えも、右から ${A.k + B.k} けたのところに小数点をうつ`);
  if (A.k + B.k && (A.m * B.m) % 10 === 0) out.push('小数点より右の、終わりの 0 は消す');
  return out.map(t => dt(t, ''));
}
function hsDivDt(res) {
  const { d, qs, D, X } = res, out = [];
  let cur = 0, on = false;
  D.forEach((g, i) => {
    const down = on; cur = cur * 10 + g; const q = qs[i];
    if (!on && !q) return;
    on = true;
    out.push(`${down ? `${g} をおろして ` : ''}${cur}÷${d}：` + (q ? `${q} をたてる。${d}×${q}＝${d * q}、${cur}−${d * q}＝${cur - d * q}` : `${d} より小さいので、0 をたてる`));
    cur -= d * q;
  });
  if (X.k || D.length > dstr(X).i.length) out.push('商の小数点は、わられる数の小数点の真上にうつ');
  return out.map(t => dt(t, ''));
}
function hsAddSub(A, B, s, full) {
  const F = Math.max(A.k, B.k), sc = (x) => x.m * 10 ** (F - x.k);
  const R = dn(s > 0 ? sc(A) + sc(B) : sc(A) - sc(B), F);
  // 問題用紙のたし算は、答えのけたがふえてもよいように1列多く（答えのけた数がわからないように）
  const I = full ? Math.max(dstr(A).i.length, dstr(B).i.length, dstr(R).i.length) : Math.max(dstr(A).i.length, dstr(B).i.length) + (s > 0 ? 1 : 0);
  const nc = 1 + I + F;
  const place = (row, x, strike) => {
    const d = dstr(x);
    hsNum(row, d.i, I);
    let f = d.f;
    if (strike) {
      const keep = f.replace(/0+$/, '').length;
      for (let i = 0; i < f.length; i++) hsPut(row, I + 1 + i, f[i], i >= keep ? 'x' : '');
      if (x.k && keep) hsPoint(row, I);
      else if (x.k) hsPut(row, I, '', 'ptx');
      return;
    }
    for (let i = 0; i < f.length; i++) hsPut(row, I + 1 + i, f[i]);
    if (x.k) hsPoint(row, I);
  };
  const rows = [];
  if (full && s > 0) {
    // くり上がり
    const cy = hsRow('cy'); let c = 0, any = false;
    const a = String(sc(A)), b = String(sc(B)), n = Math.max(a.length, b.length);
    for (let i = 0; i < n; i++) {
      const da = +(a[a.length - 1 - i] || 0), db = +(b[b.length - 1 - i] || 0);
      c = Math.floor((da + db + c) / 10);
      if (c && i + 1 < n) { hsPut(cy, I + F - i - 1, '1'); any = true; }
    }
    if (any) rows.push(cy);
  }
  const ra = hsRow(), rb = hsRow(), rr = hsRow();
  place(ra, A); place(rb, B); hsPut(rb, 0, s > 0 ? '+' : MINUS, 'opc');
  hsLine(rr, 0, nc - 1);
  if (full) place(rr, R, true);
  rows.push(ra, rb, rr);
  return { html: hsTable(rows, nc, '', full ? null : 1), R };
}
/** かけ算の筆算（右にそろえる。小数点は答えにうつ） */
function hsMul(A, B, full) {
  const da = dstr(A), db = dstr(B);
  // 整数は先頭の0を書かない。0.82 のような小数は 0 も書く
  const sa = A.k ? da.i + da.f : String(A.m), sb = B.k ? db.i + db.f : String(B.m);
  const P = dn(A.m * B.m, A.k + B.k), dp = dstr(P), sp = dp.i + dp.f;
  const parts = [];
  for (let j = 0; j < sb.length; j++) { const g = +sb[sb.length - 1 - j]; if (g) parts.push({ v: A.m * g, j }); }
  const showParts = full && sb.length > 1 && parts.length > 1;
  // 問題用紙は答えのけた数がわからないように、かけられる数とかける数のけた数の合計まで列をとる
  const nc = 1 + Math.max(sa.length, sb.length, sp.length, ...parts.map(p => String(p.v).length + p.j), full ? 0 : sa.length + sb.length);
  const end = nc - 1;
  const rows = [];
  const ra = hsRow(), rb = hsRow();
  hsNum(ra, sa, end); if (A.k) hsPoint(ra, end - A.k);
  hsNum(rb, sb, end); if (B.k) hsPoint(rb, end - B.k);
  hsPut(rb, 0, '×', 'opc');
  rows.push(ra, rb);
  const prodRow = () => {
    const rp = hsRow();
    const keep = dp.f.replace(/0+$/, '').length;
    hsNum(rp, dp.i.length > 1 ? dp.i.replace(/^0+(?=\d)/, '') : dp.i, end - P.k);
    for (let i = 0; i < dp.f.length; i++) hsPut(rp, end - P.k + 1 + i, dp.f[i], i >= keep ? 'x' : '');
    if (P.k) hsPut(rp, end - P.k, '', keep ? 'pt' : 'ptx');
    return rp;
  };
  if (!full) {
    // 2けた以上をかけるときは、とちゅうの答えを書く行と、合計の行
    const work = sb.length > 1 ? hsBlank(sb.length) : [];
    if (work.length) { hsLine(work[0], 0, end); rows.push(...work); }
    const rr = hsRow(); hsLine(rr, 0, end); rows.push(rr);
    return hsTable(rows, nc, '', 1);
  }
  if (showParts) {
    parts.forEach((p, i) => { const row = hsRow(); hsNum(row, p.v, end - p.j); if (!i) hsLine(row, 0, end); rows.push(row); });
    const rp = prodRow(); hsLine(rp, 0, end); rows.push(rp);
  } else { const rp = prodRow(); hsLine(rp, 0, end); rows.push(rp); }
  return hsTable(rows, nc);
}
/** わり算の筆算。rem：あまりを出す。わる数が小数のときは、小数点を移して整数にしてから計算する */
function hsDiv(A, B, rem) {
  const s = B.k, d = B.m;
  const X = dn(A.m * 10 ** Math.max(0, s - A.k), Math.max(0, A.k - s));
  const x = dstr(X), p = x.i.length;
  const D = (x.i + x.f).split('').map(Number);
  // わり切れるまで 0 をつけたす（3けたまで）
  const restOf = (digs) => digs.reduce((cur, g) => (cur * 10 + g) % d, 0);
  let extra = 0;
  if (!rem) { while (restOf(D) !== 0 && extra < 3) { D.push(0); extra++; } if (restOf(D) !== 0) retry(); }
  const L = String(d).length, col = (i) => L + 1 + i, nc = col(D.length - 1) + 1;
  const hasPt = X.k > 0 || extra > 0;
  // 計算
  const qs = [], steps = [];
  let cur = 0, started = false, pend = null;
  for (let i = 0; i < D.length; i++) {
    cur = cur * 10 + D[i];
    const q = Math.floor(cur / d); qs.push(q);
    if (!started && q === 0) continue;
    if (started && pend) { pend.v = cur; pend.end = i; }
    started = true;
    if (q > 0) {
      steps.push({ v: q * d, end: i });
      cur -= q * d;
      pend = { v: cur, end: i, line: [i - String(q * d).length + 1, i], rest: true };
      steps.push(pend);
    }
  }
  const firstNZ = qs.findIndex(q => q > 0);
  const qStart = hasPt && firstNZ >= p ? p - 1 : firstNZ;
  const rows = [];
  const rq = hsRow('qt');
  for (let i = qStart; i < D.length; i++) hsPut(rq, col(i), String(qs[i]));
  if (hasPt && D.length > p) hsPoint(rq, col(p - 1));
  const rd_ = hsRow();
  hsNum(rd_, d, L - 1); hsPut(rd_, L, ')', 'brk');
  D.forEach((g, i) => hsPut(rd_, col(i), String(g), i >= D.length - extra ? 'ex' : ''));
  hsLine(rd_, L, nc - 1);
  if (hasPt) hsPoint(rd_, col(p - 1));
  rows.push(rq, rd_);
  for (const st of steps) {
    const row = hsRow();
    hsNum(row, st.v, col(st.end));
    if (st.line) for (let i = st.line[0]; i <= st.line[1]; i++) hsPut(row, col(i), '', 'bt');
    rows.push(row);
  }
  return { html: hsTable(rows, nc, 'hsd'), X, d, qs, nc, D };
}
/** 問題用紙の、わり算の筆算の形（答えを書く前） */
function hsDivQ(A, B, room, res) {
  const da = dstr(A), db = dstr(B);
  const sa = da.i + da.f, sb = (db.i + db.f).replace(/^0+(?=\d)/, '');
  // 列は、答えの筆算（小数点を移したあと）と同じだけとる
  const L = sb.length, nc = Math.max(L + 1 + sa.length + room, res ? res.nc - String(res.d).length + L : 0);
  const rq = hsRow('qt'), rd_ = hsRow();
  hsNum(rd_, sb, L - 1); if (B.k) hsPoint(rd_, L - 1 - B.k);
  hsPut(rd_, L, ')', 'brk');
  for (let i = 0; i < sa.length; i++) hsPut(rd_, L + 1 + i, sa[i]);
  if (A.k) hsPoint(rd_, L + da.i.length);
  hsLine(rd_, L, nc - 1);
  // 「たてる・かける・ひく・おろす」を書く行。答えの手がかりにならないよう、わられる数のけた数で決める（6行まで）
  return hsTable([rq, rd_, ...hsBlank(Math.min(6, 2 * (nc - L - 1)))], nc, 'hsd', L + 1);
}

const HS_INS = '筆算で計算しなさい。';
function hsProblem(ins, qe, qh, a, steps, form = 'elem') { return { ins, q: qh, qe, a, steps, form }; }

function genHsAS(r, lv, o) {
  const t = o.t;
  let A, B, s = 1;
  const borrows = (a, b) => { let n = 0, c = 0; const x = String(a), y = String(b); for (let i = 0; i < x.length; i++) { const da = +x[x.length - 1 - i] - c, db = +(y[y.length - 1 - i] || 0); c = da < db ? 1 : 0; n += c; } return n; };
  if (lv === 1) { const a = r.int(11, 99), b = r.int(11, 99); s = t === 0 ? 1 : -1; [A, B] = s < 0 && b > a ? [dn(b), dn(a)] : [dn(a), dn(b)]; if (s < 0 && A.m === B.m) retry(); }
  else if (lv === 2) {
    if (t === 0) { A = dn(r.int(101, 899)); B = dn(r.int(101, 899)); }
    else if (t === 1) { s = -1; A = dn(r.int(200, 999)); B = dn(r.int(101, A.m - 50)); }
    else {
      s = -1;
      for (let i = 0; i < 100; i++) { const a = r.pick([r.int(100, 999), r.int(1, 9) * 100 + r.int(0, 9), r.int(1, 9) * 100]); const b = r.int(11, a - 1); if (a > b && borrows(a, b) >= 2) { A = dn(a); B = dn(b); break; } }
      if (!A) retry();
    }
  } else if (t === 0) {
    s = r.chance(0.5) ? 1 : -1; A = dn(r.int(1001, 9999)); B = dn(r.int(101, 9999));
    if (s < 0 && B.m > A.m) [A, B] = [B, A];
    if (s > 0 && A.m + B.m > 19999) retry();
  } else {
    s = t === 1 ? 1 : -1;
    const mk = () => { const k = r.pick([1, 2]); let m = r.int(11, k === 1 ? 999 : 9999); if (m % 10 === 0) m++; return dn(m, k); };
    A = mk(); B = mk();
    if (s < 0 && dval(B).valueOf() > dval(A).valueOf()) [A, B] = [B, A];
    if (s < 0 && dval(A).eq(dval(B))) retry();
  }
  const q = hsAddSub(A, B, s, false), f = hsAddSub(A, B, s, true);
  return hsProblem(HS_INS, dH(A) + op(s > 0 ? '+' : MINUS) + dH(B), q.html, dAns(f.R), [lbl('筆算') + f.html, ...hsAddSubDt(A, B, s)]);
}
function genHsMul(r, lv, o) {
  const t = o.t;
  const nz = (lo, hi) => { for (let i = 0; i < 50; i++) { const v = r.int(lo, hi); if (!String(v).includes('0')) return v; } retry(); };
  let A, B;
  if (lv === 1) { A = dn(t === 0 ? r.int(12, 99) : r.int(102, 999)); B = dn(r.int(2, 9)); }
  else if (lv === 2) { A = dn(t === 0 ? r.int(12, 99) : r.int(102, 999)); B = dn(nz(12, 99)); }
  else if (t === 0) { A = dn(r.int(11, 999), r.pick([1, 1, 2])); if (A.m % 10 === 0) A.m++; B = dn(r.chance(0.5) ? r.int(2, 9) : nz(12, 99)); }
  else if (t === 1) { A = dn(r.int(11, 99), 1); B = dn(nz(12, 99), r.pick([1, 2])); if (A.m % 10 === 0) A.m++; }
  else { A = dn(r.int(102, 999)); B = dn(nz(112, 999)); }
  const P = dn(A.m * B.m, A.k + B.k);
  return hsProblem(HS_INS, dH(A) + op('×') + dH(B), hsMul(A, B, false), dAns(P), [lbl('筆算') + hsMul(A, B, true), ...hsMulDt(A, B)]);
}
function genHsDiv(r, lv, o) {
  const t = o.t;
  let A, B, rem = false, room = 0, ins = HS_INS;
  if (lv === 1) { const d = r.int(2, 9); B = dn(d); A = dn(d * (t === 0 ? r.int(10, Math.floor(99 / d)) : r.int(Math.ceil(100 / d), Math.floor(999 / d)))); }
  else if (lv === 2) {
    if (t === 0) { const d = r.int(2, 9); B = dn(d); A = dn(r.int(Math.max(d * 3, 20), 999)); if (A.m % d === 0) A.m++; rem = true; ins = '筆算で計算しなさい。商は整数で求め、あまりも出しなさい。'; }
    else if (t === 1) { const d = r.int(11, 49); B = dn(d); A = dn(d * r.int(2, Math.floor(999 / d))); }
    else { const d = r.int(2, 9); B = dn(d); const q = r.int(1, 9) * 100 + (r.chance(0.6) ? r.int(1, 9) : r.int(1, 9) * 10); A = dn(d * q); }
  } else if (t === 0) { const d = r.int(2, 9); B = dn(d); const q = r.int(11, 99); A = dn(q * d, 1); if (A.m % 10 === 0) retry(); }
  else if (t === 1) {
    let b = r.int(2, 49); if (b % 10 === 0) b++;
    B = dn(b, 1);
    const q = r.chance(0.6) ? dn(r.int(2, 19)) : dn(r.int(11, 49), 1);
    A = dn(b * q.m, 1 + q.k);
    if (A.m % 10 === 0 && A.k > 0) A = dn(A.m / 10, A.k - 1);
  } else {
    const d = r.pick([4, 8, 5, 2, 4, 8, 6]); B = dn(d); A = r.chance(0.6) ? dn(r.int(1, 30)) : dn(r.int(11, 99), 1);
    const v = dval(A).div(d); if (v.isInt || !finDec(v)) retry();
    room = 3; ins = 'わり切れるまで、筆算で計算しなさい。';
  }
  // 4.0 のような書き方にならないように
  const norm = (x) => { while (x.k > 0 && x.m % 10 === 0) x = dn(x.m / 10, x.k - 1); return x; };
  A = norm(A); B = norm(B);
  const res = hsDiv(A, B, rem);
  const qv = dval(A).div(dval(B));
  let a;
  if (rem) { const q = Math.floor(A.m / B.m), m = A.m % B.m; a = m ? `${q} あまり ${m}` : String(q); }
  else a = fn(qv, 'bare', !qv.isInt);
  const steps = [];
  if (B.k) steps.push(lbl(`両方の小数点を${B.k}けた右に移して`) + dH(res.X) + op('÷') + res.d);
  steps.push(lbl('筆算') + res.html, ...hsDivDt(res));
  if (rem && A.m % B.m) steps.push(lbl('たしかめ') + B.m + op('×') + Math.floor(A.m / B.m) + op('+') + (A.m % B.m) + op('=') + A.m);
  return hsProblem(ins, dH(A) + op('÷') + dH(B), hsDivQ(A, B, room, res), a, steps, rem ? 'rem' : 'elem');
}

/* ======================= 単元一覧（小学校） ======================= */
const ELEM_UNITS = [
  { id: '0A', g: G_ELEM, name: '整数のたし算・ひき算', gen: genEAddSub, form: 'elem',
    types: { 1: ['たし算（くり上がりなし）', 'たし算（くり上がりあり）', 'ひき算（くり下がりなし）', 'ひき算（くり下がりあり）'], 2: ['2けた＋2けた', '2けた−2けた', '何十・何百の計算'], 3: ['3つの数の計算', '3けたの計算'] } },
  { id: '0B', g: G_ELEM, name: '整数のかけ算・わり算', gen: genEMulDiv, form: 'elem',
    types: { 1: ['九九', '九九を使うわり算'], 2: ['2けた×1けた', '何十・何百×1けた', 'あまりのあるわり算', '2けた÷1けた'], 3: ['2けた×2けた', '何十でわる', '2けたでわる'] } },
  { id: '0C', g: G_ELEM, name: '小数のたし算・ひき算', gen: genEDecAS, form: 'elem',
    types: { 1: ['小数のたし算', '小数のひき算'], 2: ['1/100の位まで', '整数と小数', 'けた数のちがう小数'], 3: ['3つの小数の計算', '大きな小数'] } },
  { id: '0D', g: G_ELEM, name: '小数のかけ算・わり算', gen: genEDecMD, form: 'elem',
    types: { 1: ['小数×整数', '小数÷整数'], 2: ['小数×小数', '整数÷小数', '小数÷小数'], 3: ['1/100の位の小数のかけ算', 'わり進むわり算'] } },
  { id: '0E', g: G_ELEM, name: '分数のたし算・ひき算', gen: genEFracAS, form: 'elem',
    types: { 1: ['同じ分母のたし算', '同じ分母のひき算', '帯分数（同じ分母）'], 2: ['分母がちがうたし算', '分母がちがうひき算', '答えを約分する'], 3: ['帯分数（分母がちがう）', '3つの分数'] } },
  { id: '0F', g: G_ELEM, name: '分数のかけ算・わり算', gen: genEFracMD, form: 'elem',
    types: { 1: ['分数×整数', '分数÷整数', '整数÷整数（答えは分数）'], 2: ['分数×分数', '分数÷分数', '約分してから計算'], 3: ['帯分数のかけ算・わり算', '3つの分数のかけ算・わり算', '小数・整数と分数'] } },
  { id: '0G', g: G_ELEM, name: '計算の順序（整数）', gen: genEOrder, form: 'elem',
    types: { 1: ORDER_T[1].map(tplName), 2: [...ORDER_T[2].slice(0, 3).map(tplName), '左から順に（×÷）'], 3: ['4つの数の四則', '5つの数の四則', '左から順に（＋−）'] } },
  { id: '0H', g: G_ELEM, name: 'かっこを使った計算', gen: genEParen, form: 'elem',
    types: { 1: PAREN_T[1].map(tplName), 2: PAREN_T[2].map(tplName), 3: ['{ }を含む', '小数のかっこ', '分数のかっこ'] } },
  { id: '0I', g: G_ELEM, name: '小数・分数の四則混合', gen: genEDF, form: 'elem',
    types: { 1: ['小数の四則混合'], 2: ['分数の四則混合', '小数と分数のかけ算・わり算'], 3: ['小数と分数のまじった四則', 'かっこをふくむ分数・小数'] } },
  { id: '0J', g: G_ELEM, name: '筆算（たし算・ひき算）', gen: genHsAS, form: 'elem', hs: true,
    types: { 1: ['2けた＋2けた', '2けた−2けた'], 2: ['3けたのたし算', '3けたのひき算', 'くり下がりが2回以上'], 3: ['4けたのたし算・ひき算', '小数のたし算', '小数のひき算'] } },
  { id: '0K', g: G_ELEM, name: '筆算（かけ算）', gen: genHsMul, form: 'elem', hs: true,
    types: { 1: ['2けた×1けた', '3けた×1けた'], 2: ['2けた×2けた', '3けた×2けた'], 3: ['小数×整数', '小数×小数', '3けた×3けた'] } },
  { id: '0L', g: G_ELEM, name: '筆算（わり算）', gen: genHsDiv, form: 'elem', hs: true,
    types: { 1: ['2けた÷1けた', '3けた÷1けた'], 2: ['あまりのあるわり算', '2けたでわる', '商に0が立つわり算'], 3: ['小数÷整数', '小数÷小数', 'わり進むわり算'] } },
];
// 中学の単元のあとに足す（中学の単元の番号 idx は変えない。問題の再現に使うため）
for (const u of ELEM_UNITS) { u.idx = UNITS.length; UNITS.push(u); UNIT_BY_ID[u.id] = u; }
