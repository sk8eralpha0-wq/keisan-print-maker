'use strict';
/* =========================================================
 *  数の式の木：表示と「順を追った計算」（解説の途中式）
 *    n: 数   s: 和（items: {s:±1, t}）   p: 積（items: {o:null|'×'|'÷', t}）
 *    w: 累乗  (: かっこ   f: 分数の形（長い分数）
 * ========================================================= */
const E = {
  n: (v, mode = 'bare', dec = false, h) => ({ k: 'n', v: Q.of(v), mode, dec, h }),
  /** E.sum([[+1, a], [-1, b], ...]) */
  sum: (list) => ({ k: 's', items: list.map(([s, t]) => ({ s, t })) }),
  /** E.prod([a, '×', b, '÷', c]) */
  prod: (list) => { const items = [{ o: null, t: list[0] }]; for (let i = 1; i < list.length; i += 2) items.push({ o: list[i], t: list[i + 1] }); return { k: 'p', items }; },
  w: (b, e) => ({ k: 'w', b, e }),
  par: (x) => ({ k: '(', x }),
  /** 中かっこ { } */
  br: (x) => ({ k: '(', x, br: true }),
  f: (a, b) => ({ k: 'f', a, b }),
};

/** 小学校の計算の途中式（elem.js）：3つ以上の数は左から順に、整数でわるときも逆数をかける */
let RD_ELEM = false;
function ev(n) {
  switch (n.k) {
    case 'n': return n.v;
    case 's': return n.items.reduce((acc, i) => (i.s > 0 ? acc.add(ev(i.t)) : acc.sub(ev(i.t))), new Q(0));
    case 'p': {
      let a = ev(n.items[0].t);
      for (let i = 1; i < n.items.length; i++) { const b = ev(n.items[i].t); a = n.items[i].o === '÷' ? a.div(b) : a.mul(b); }
      return a;
    }
    case 'w': return ev(n.b).pow(n.e);
    case '(': return ev(n.x);
    case 'f': return ev(n.a).div(ev(n.b));
  }
}
function anyDec(n) {
  switch (n.k) {
    case 'n': return n.dec;
    case 's': case 'p': return n.items.some(i => anyDec(i.t));
    case 'w': return anyDec(n.b);
    case '(': return anyDec(n.x);
    case 'f': return anyDec(n.a) || anyDec(n.b);
  }
}
/** 表示。lead=true のときは先頭の「−」をかっこなしで書ける位置 */
function fe(n, lead = true) {
  switch (n.k) {
    case 'n': {
      if (n.h) return n.h;
      if (n.mode === 'signed') return fn(n.v, 'signed', n.dec);
      if (n.v.n < 0 && (!lead || n.mode === 'paren')) return fn(n.v, 'paren', n.dec);
      return fn(n.v, 'bare', n.dec);
    }
    case 's': return n.items.map((it, i) => (i === 0
      ? (it.s < 0 ? MINUS + fe(it.t, false) : fe(it.t, lead))
      : op(it.s < 0 ? MINUS : '+') + fe(it.t, false))).join('');
    case 'p': return n.items.map((it, i) => (i === 0 ? fe(it.t, lead) : op(it.o) + fe(it.t, false))).join('');
    case 'w': {
      const b = n.b;
      let bs;
      if (b.k === 'n' && b.v.n >= 0 && b.v.isInt) bs = String(b.v.n);
      else if (b.k === 'n') bs = '(' + fn(b.v, 'bare', b.dec) + ')';
      else bs = fe(b, true);
      return bs + H.sup(n.e);
    }
    case '(': return n.br ? '{' + fe(n.x, true) + '}' : '(' + fe(n.x, true) + ')';
    case 'f': return H.frac(fe(n.a, true), fe(n.b, true));
  }
}
function hasS(n) {
  return n.k === '(' || n.k === 'w' || n.k === 'f' ||
    ((n.k === 's' || n.k === 'p') && n.items.some(i => hasS(i.t)));
}
const allInt = (items) => items.every(i => i.t.v.isInt);

/** 1段階だけ計算を進める（それ以上進めないときは null） */
function rd(n, top = true) {
  switch (n.k) {
    case 'n': return n.h ? E.n(n.v, n.mode === 'signed' ? 'paren' : n.mode, n.dec) : null;
    case '(': {
      if (n.x.k === 'n') return E.n(n.x.v, 'paren', n.x.dec);
      const x = rd(n.x, false);
      if (x.k === 'n' && !x.h) return E.n(x.v, 'paren', x.dec);
      return n.br ? E.br(x) : E.par(x);
    }
    case 'w': {
      if (n.b.k !== 'n') return E.w(rd(n.b, false), n.e);
      if (top && n.e <= 3 && !(n.b.v.n === 1 && n.b.v.d === 1)) {
        const list = [E.n(n.b.v, 'paren', n.b.dec)];
        for (let i = 1; i < n.e; i++) list.push('×', E.n(n.b.v, 'paren', n.b.dec));
        return E.prod(list);
      }
      return E.n(ev(n), 'paren', n.b.dec);
    }
    case 'f': {
      if (n.a.k === 'n' && n.b.k === 'n') return E.n(ev(n), 'paren', anyDec(n));
      return E.f(n.a.k === 'n' ? n.a : rd(n.a, false), n.b.k === 'n' ? n.b : rd(n.b, false));
    }
    case 's': case 'p': {
      // 帯分数は、はじめに仮分数になおす
      if (n.items.some(i => i.t.mx)) return { k: n.k, items: n.items.map(i => (i.t.mx ? { ...i, t: E.n(i.t.v, 'bare') } : i)) };
      if (n.items.some(i => hasS(i.t))) {
        const solo = top && n.k === 's' && n.items.length === 1;
        return { k: n.k, items: n.items.map(i => (hasS(i.t) ? { ...i, t: rd(i.t, solo) } : i)) };
      }
      const dec = anyDec(n);
      if (n.k === 's') {
        if (n.items.some(i => i.t.k === 'p')) {
          return { k: 's', items: n.items.map(i => (i.t.k === 'p' ? { s: i.s, t: E.n(ev(i.t), 'bare', anyDec(i.t)) } : i)) };
        }
        if (n.items.length === 1) return E.n(n.items[0].s < 0 ? n.items[0].t.v.neg() : n.items[0].t.v, 'bare', dec);
        if (n.items.some(i => i.t.h)) return E.n(ev(n), 'bare', dec);
        // かっこをはずす（符号をまとめる）
        const messy = n.items.some((it, i) => it.t.mode === 'signed' || (it.t.v.n < 0 && (i > 0 || it.s < 0 || it.t.mode === 'paren')));
        if (messy) return E.sum(n.items.map(it => [it.s * Math.sign(it.t.v.n || 1), E.n(it.t.v.abs(), 'bare', it.t.dec)]));
        const fracs = !dec && n.items.some(i => !i.t.v.isInt);
        // 通分
        if (fracs) {
          const L = n.items.reduce((l, i) => lcm(l, i.t.v.d), 1);
          if (n.items.some(i => i.t.v.d !== L)) {
            return E.sum(n.items.map(it => [it.s, E.n(it.t.v, 'bare', false, (it.t.v.n < 0 ? MINUS : '') + H.frac(it.t.v.abs().n * (L / it.t.v.d), L))]));
          }
        }
        // 小学校：3つ以上の数は左から順に計算する
        if (RD_ELEM && n.items.length >= 3 && !fracs) {
          const [x, y] = n.items, v = (x.s < 0 ? x.t.v.neg() : x.t.v)[y.s > 0 ? 'add' : 'sub'](y.t.v);
          return E.sum([[1, E.n(v, 'bare', dec)], ...n.items.slice(2).map(i => [i.s, i.t])]);
        }
        // 3項以上：正の項・負の項をまとめる
        // 先頭の「−5」のような負の数も、実際の符号で分ける
        const sg = (i) => i.s * Math.sign(i.t.v.n || 1);
        const pos = n.items.filter(i => sg(i) > 0), neg = n.items.filter(i => sg(i) < 0);
        if (n.items.length >= 3 && pos.length && neg.length && (pos.length > 1 || neg.length > 1) && !fracs) {
          const ps = pos.reduce((a, i) => a.add(i.t.v.abs()), new Q(0)), ns = neg.reduce((a, i) => a.add(i.t.v.abs()), new Q(0));
          return E.sum([[1, E.n(ps, 'bare', dec)], [-1, E.n(ns, 'bare', dec)]]);
        }
        return E.n(ev(n), 'bare', dec);
      }
      // 積
      if (n.items.length === 1) return n.items[0].t;
      const fr = RD_ELEM && n.items.some(i => !i.t.v.isInt);
      if (RD_ELEM && !fr && n.items.length >= 3) {
        const [x, y] = n.items, v = y.o === '÷' ? x.t.v.div(y.t.v) : x.t.v.mul(y.t.v);
        return E.prod([E.n(v, 'bare', dec), ...n.items.slice(2).flatMap(i => [i.o, i.t])]);
      }
      const inv = (i) => i.o === '÷' && (!i.t.v.isInt || fr);
      if (!dec && n.items.some((i, k) => k > 0 && inv(i))) {
        // わる数を逆数にしてかける
        return E.prod(n.items.flatMap((i, k) => (k === 0 ? [i.t] : (inv(i) ? ['×', E.n(new Q(1).div(i.t.v), 'paren')] : [i.o, i.t]))));
      }
      const neg = n.items.filter(i => i.t.v.n < 0).length;
      if (top && !dec && n.items.some(i => !i.t.v.isInt) && !n.items.some((i, k) => k > 0 && i.o === '÷')) {
        // 符号を決めて、分子どうし・分母どうしをかける
        const nums = n.items.map(i => i.t.v.abs().n), dens = n.items.map(i => i.t.v.d).filter(d => d !== 1);
        if (n.items.length >= 2 && (nums.length + dens.length) > 2) {
          const h = (neg % 2 ? MINUS : '') + H.frac(nums.join(op('×')), dens.length ? dens.join(op('×')) : '1');
          return E.n(ev(n), 'bare', false, h);
        }
      }
      if (top && neg > 0 && allInt(n.items) && n.items.length >= 2 && !TXT) {
        // 符号を先に決める
        const h = (neg % 2 ? MINUS : '+') + '(' + n.items.map((i, k) => (k ? op(i.o) : '') + Math.abs(i.t.v.n)).join('') + ')';
        return E.n(ev(n), 'bare', false, h);
      }
      return E.n(ev(n), 'bare', dec);
    }
  }
}
/** 途中式（「= …」の行の配列） */
function evalSteps(node) {
  const out = [];
  let cur = node, last = null;
  for (let i = 0; i < 14; i++) {
    const nx = rd(cur, true);
    if (!nx) break;
    const [pre, post] = stepDetail(cur, nx);
    cur = nx;
    const line = op('=') + (cur.k === 'n' && !cur.h ? fn(cur.v, 'bare', cur.dec) : fe(cur));
    if (line !== last) { out.push(...pre, line, ...post); last = line; }
  }
  return out;
}
/** くわしい解説：2つの数のたし算の、符号の決め方（a・b は符号をふくめた数） */
function signDt(a, b, dec) {
  const s = a.add(b); if (s.isZero || (a.n > 0 && b.n > 0) || a.isZero || b.isZero) return [];
  const f = (v) => fn(v.abs(), 'bare', dec), A = a.abs(), B = b.abs(), [big, small] = A.sub(B).n >= 0 ? [A, B] : [B, A];
  const sg = s.n < 0 ? '−' : '＋';
  return [dt(a.n < 0 && b.n < 0 ? `どちらも負の数：${f(A)} と ${f(B)} をたして、− をつける`
    : `正の数と負の数：大きい方の ${f(big)} から ${f(small)} をひいて、${f(big)} の方の符号 ${sg} をつける`, '')];
}
/** くわしい解説：cur から nx へ進む1段階の、前と後に書き足す行 */
function stepDetail(cur, nx) {
  const pre = [], post = [], items = cur.items;
  if (!items || !items.every(i => i.t.k === 'n')) return [pre, post];
  const join = (f) => op('=') + items.map((it, i) => (cur.k === 's' ? (it.s < 0 ? (i ? op(MINUS) : MINUS) : i ? op('+') : '') : i ? op(it.o) : '') + f(it.t)).join('');
  const dec = anyDec(cur);
  if (items.some(i => i.t.mx)) { // 帯分数 → 仮分数
    pre.push(dt('帯分数を仮分数に：分子は「整数×分母＋分子」', join(t => {
      if (!t.mx) return fe(t, false);
      const d = t.v.d, w = Math.floor(t.v.n / d); return H.frac(w + op('×') + d + op('+') + (t.v.n - w * d), d);
    })));
    return [pre, post];
  }
  const cut = (n, d) => { const g = gcd(n, d); if (g > 1) return dt(`まだ約分できる：分母と分子を ${g} でわる`, op('=') + (n < 0 ? MINUS : '') + H.frac(Math.abs(n), d)); return null; };
  if (cur.k === 's') {
    const L = items.reduce((l, i) => lcm(l, i.t.v.d), 1), frac = !dec && items.some(i => !i.t.v.isInt || i.t.h);
    if (frac && items.every((i, k) => i.t.v.n > 0 || (k === 0 && i.t.mode !== 'signed' && i.t.mode !== 'paren'))) { // 先頭だけは −1/3 のような負の数でもよい
      const neg0 = (t, h) => (t.v.n < 0 ? MINUS : '') + h, an = (t) => Math.abs(t.v.n);
      if (nx.k === 's' && nx.items.every(i => i.t.h)) { // 通分
        const ds = [...new Set(items.map(i => i.t.v.d))].filter(d => d > 1);
        pre.push(dt(ds.length > 1 ? `分母を ${ds.join(' と ')} の最小公倍数 ${L} にそろえる` : `整数も、分母が ${L} の分数になおす`, join(t => {
          const m = L / t.v.d; return neg0(t, m === 1 ? H.frac(an(t), L) : H.frac(an(t) + op('×') + m, t.v.d + op('×') + m));
        })));
      } else if (nx.k === 'n') { // 分子だけを計算
        const D = items.reduce((l, i) => { const m = /<span>(\d+)<\/span><\/span>$/.exec(i.t.h || ''); return m ? +m[1] : l; }, L);
        const ns = items.map(i => i.s * i.t.v.n * (D / i.t.v.d)), N = ns.reduce((a, b) => a + b, 0);
        if (D > 1 && ns.every(Number.isInteger)) {
          pre.push(dt('分母はそのままで、分子だけを計算する', op('=') + H.frac(ns.map((n, i) => (n < 0 ? (i ? op(MINUS) : MINUS) : i ? op('+') : '') + Math.abs(n)).join(''), D)));
          const c = N && cut(N, D); if (c) pre.push(c);
        }
      }
    } else if (!frac && nx.k === 'n' && items.length === 2 && !RD_ELEM) {
      const v = (i) => (i.s < 0 ? i.t.v.neg() : i.t.v);
      if (items.every(i => i.t.mode !== 'signed')) pre.push(...signDt(v(items[0]), v(items[1]), dec));
    } else if (!frac && nx.k === 's' && nx.items.length === 2 && items.length >= 3 && !RD_ELEM) { // 正の項と負の項に分ける
      const sv = items.map(i => (i.s < 0 ? i.t.v.neg() : i.t.v)), ps = sv.filter(x => x.n > 0), ng = sv.filter(x => x.n < 0);
      const j = (l) => l.map(x => fn(x.abs(), 'bare', dec)).join(op('+'));
      if (ps.length && ng.length) pre.push(dt('正の数どうし、負の数どうしを集める', op('=') + (ps.length > 1 ? '(' + j(ps) + ')' : j(ps)) + op(MINUS) + (ng.length > 1 ? '(' + j(ng) + ')' : j(ng))));
    }
  } else if (cur.k === 'p' && nx.k === 'n' && nx.h && !dec) {
    const neg = items.filter(i => i.t.v.n < 0).length;
    if (neg) pre.push(dt(`負の数が${neg}個（${neg % 2 ? '奇数' : '偶数'}個）なので、答えの符号は ${neg % 2 ? '−' : '＋'}`, ''));
    if (items.some(i => !i.t.v.isInt) && !items.some((i, k) => k && i.o === '÷')) {
      const N = items.reduce((a, i) => a * i.t.v.n, 1), D = items.reduce((a, i) => a * i.t.v.d, 1), c = cut(N, D);
      if (c) post.push(c);
    }
  }
  return [pre, post];
}
/** 式の木から問題オブジェクトを作る */
function exprProblem(ins, node) {
  const v = ev(node), dec = anyDec(node);
  if (dec) { // 小数の答えは有限小数のみ
    let d = v.d; while (d % 2 === 0) d /= 2; while (d % 5 === 0) d /= 5;
    if (d !== 1) retry();
  }
  return { ins, q: fe(node), a: fn(v, 'bare', dec), steps: [...exprHints(node), ...evalSteps(node)], mis: exprMistakes(node, v, dec) };
}
/** くわしい解説：式の形から、気をつけるところを3つまで選ぶ */
function exprHints(node) {
  const f = {}, dens = [];
  const neg = (t) => t.k === 'n' && t.v.n < 0;
  const walk = (n, inSum) => {
    switch (n.k) {
      case 's':
        n.items.forEach((it, i) => {
          if (i > 0 && neg(it.t)) f[it.s < 0 ? 'subNeg' : 'addNeg'] = true;
          if (it.t.k === 'n' && !it.t.dec) (dens[n.items.length > 1 ? 0 : 1] ||= []).push(it.t.v.d);
          if (it.t.k === 'p' || it.t.k === 'w') f.order = true;
          walk(it.t, true);
        });
        break;
      case 'p':
        if (n.items.some(it => neg(it.t) || (it.t.k === 'w' && neg(it.t.b)))) f.sign = true;
        if (n.items.some(it => it.o === '÷')) f.div = true;
        if (n.items.some(it => it.t.k === '(')) f.order = f.order || inSum;
        n.items.forEach(it => walk(it.t, inSum));
        break;
      case 'n': if (!n.v.isInt && !n.dec) f.frac = true; break;
      case 'w': f.pow = true; walk(n.b, inSum); break;
      case '(': f.par = true; walk(n.x, inSum); break;
      case 'f': walk(n.a, inSum); walk(n.b, inSum); break;
    }
  };
  walk(node, false);
  const out = [];
  if (f.order || (f.par && f.pow)) out.push(`計算の順番：${[f.pow && '累乗', f.par && 'かっこの中', '×・÷', '＋・−'].filter(Boolean).join(' → ')} の順に計算します`);
  if (f.pow) out.push('累乗は、かける数の範囲に注意：−3² ＝ −(3×3) ＝ −9、(−3)² ＝ (−3)×(−3) ＝ 9');
  if (f.sign) out.push('×・÷ の答えの符号は先に決めます：負の数が偶数個なら ＋、奇数個なら −');
  if (f.subNeg) out.push('−(−a) は ＋a になります（負の数をひくのは、正の数をたすのと同じ）');
  if (f.addNeg) out.push('＋(−a) は −a になります（かっこをはずして、ひき算として計算）');
  if (f.div && f.frac) out.push('÷ は、わる数の逆数をかけるかけ算になおせます');
  const ds = new Set(dens[0] || []);
  if ([...ds].some(d => d > 1)) out.push(ds.size > 1 ? '分母がちがう分数は、分母をそろえて（通分して）から分子を計算します' : '分母が同じ分数は、分母はそのままで、分子だけを計算します');
  return out.slice(0, 3).map(dh);
}

/* ---------- よくある間違い（答えと照らし合わせてヒントを出す） ----------
 *  乱数を使わずに、同じ式をまちがった決まりで計算した値を作る
 */
const MISTAKES = {
  frac: '分母どうし・分子どうしをたしていませんか。分母をそろえて（通分して）から、分子を計算します。',
  div: 'わり算は、わる数の逆数をかけて計算します。',
  order: 'かけ算・わり算は、たし算・ひき算より先に計算します。',
  pow: '−3² は −(3×3)＝−9、(−3)² は (−3)×(−3)＝9 です。累乗がどこまでにかかるか確かめましょう。',
};
function evMis(n, kind) {
  const R = (x) => evMis(x, kind);
  switch (n.k) {
    case 'n': return n.v;
    case 's': {
      if (kind === 'frac' && n.items.length >= 2 && n.items.every(i => i.t.k === 'n') && n.items.some(i => !i.t.v.isInt)) {
        let num = 0, den = 0;
        for (const i of n.items) { num += i.s * i.t.v.n; den += i.t.v.d; }
        return new Q(num, den);
      }
      if (kind === 'order') { // 左から順に計算してしまう
        let acc = n.items[0].s < 0 ? R(n.items[0].t).neg() : R(n.items[0].t);
        for (let k = 1; k < n.items.length; k++) {
          const it = n.items[k];
          if (it.t.k === 'p') {
            acc = it.s > 0 ? acc.add(R(it.t.items[0].t)) : acc.sub(R(it.t.items[0].t));
            for (let j = 1; j < it.t.items.length; j++) { const b = R(it.t.items[j].t); acc = it.t.items[j].o === '÷' ? acc.div(b) : acc.mul(b); }
          } else acc = it.s > 0 ? acc.add(R(it.t)) : acc.sub(R(it.t));
        }
        return acc;
      }
      return n.items.reduce((acc, i) => {
        let x = R(i.t);
        // −a² を (−a)² と読む間違い（−3²×2 のように、うしろにかけ算が続くときも）
        const head = i.t.k === 'p' ? i.t.items[0].t : i.t;
        if (kind === 'pow' && i.s < 0 && head.k === 'w' && head.e % 2 === 0 && n.items[0] === i) return acc.add(x);
        return i.s > 0 ? acc.add(x) : acc.sub(x);
      }, new Q(0));
    }
    case 'p': {
      let a = R(n.items[0].t);
      for (let i = 1; i < n.items.length; i++) {
        const b = R(n.items[i].t);
        a = n.items[i].o === '÷' && !(kind === 'div' && !b.isInt) ? a.div(b) : a.mul(b);
      }
      return a;
    }
    case 'w': return R(n.b).pow(n.e);
    case '(': return R(n.x);
    case 'f': return R(n.a).div(R(n.b));
  }
}
function exprMistakes(node, v, dec) {
  const out = [];
  for (const kind of Object.keys(MISTAKES)) {
    let w;
    try { w = evMis(node, kind); } catch (e) { continue; }
    if (!w || w.d === 0 || w.eq(v) || out.some(m => m.v.eq(w))) continue;
    out.push({ v: w, a: fn(w, 'bare', false), msg: MISTAKES[kind] });
  }
  return out.map(({ a, msg }) => ({ a, msg }));
}
