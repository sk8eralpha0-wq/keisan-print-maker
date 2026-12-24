'use strict';
/* =========================================================
 *  特化練習：条件を細かく指定して作る問題
 *  cfg は各ドリルの opts（下の DRILLS）で決まる値のオブジェクト
 * ========================================================= */

const bitsOf = (mask, list) => list.filter((_, i) => mask & (1 << i));

/* ---------- 四則計算（演算・数の種類・項数・かっこ・累乗・長い分数） ---------- */
function genArith(r, lv, o) {
  const c = o.cfg;
  let ops = bitsOf(c.ops, ['+', MINUS, '×', '÷']); if (!ops.length) ops = ['+'];
  let kinds = bitsOf(c.nums, ['int', 'dec', 'frac']); if (!kinds.length) kinds = ['int'];
  const main = r.pick(kinds), maxI = [0, 9, 20, 50][lv];
  const val = (kind) => {
    let v;
    if (kind === 'int') v = new Q(r.int(1, maxI));
    else if (kind === 'dec') { do { v = new Q(r.int(1, [0, 50, 150, 500][lv]), lv === 3 && r.chance(0.4) ? 100 : 10); } while (v.isInt); }
    else { const d = r.int(2, [0, 6, 9, 12][lv]); do { v = new Q(r.int(1, d * (lv === 1 ? 1 : 2)), d); } while (v.isInt); }
    if (c.neg && r.chance(0.45)) v = v.neg();
    return v;
  };
  const leafKind = () => (main === 'int' || r.chance(0.6) ? main : 'int');
  const leaf = () => { const k = leafKind(); return E.n(val(k), 'paren', k === 'dec'); };

  const build = (n) => {
    // 数と演算を並べる
    let items = [...Array(n)].map(() => leaf()), opl = [...Array(n - 1)].map(() => r.pick(ops));
    if (c.pow) {
      const i = r.int(0, n - 1), b = main === 'frac' && r.chance(0.5) ? new Q(r.int(1, 3), r.int(2, 4)) : new Q(r.int(1, lv === 1 ? 3 : 5));
      items[i] = E.w(E.n(c.neg && r.chance(0.5) ? b.neg() : b, 'paren'), b.isInt && b.n <= 3 ? r.pick([2, 3]) : 2);
    }
    if (c.paren && n >= 3) {
      const i = r.int(0, n - 2), pmOps = ops.filter(x => x === '+' || x === MINUS);
      const o2 = pmOps.length ? r.pick(pmOps) : '+';
      const g = E.par(E.sum([[1, { ...items[i], mode: items[i].k === 'n' ? 'bare' : items[i].mode }], [o2 === '+' ? 1 : -1, items[i + 1]]]));
      items.splice(i, 2, g); opl.splice(i, 1);
    }
    // わる数は小さめに
    if (main !== 'frac') opl.forEach((o_, k) => { if (o_ === '÷' && items[k + 1].k === 'n') { const it = items[k + 1]; items[k + 1] = E.n(main === 'dec' && it.dec ? new Q(r.int(2, 9), 10) : new Q(r.int(2, lv === 1 ? 5 : 9) * (it.v.n < 0 ? -1 : 1)), 'paren', main === 'dec' && it.dec); } });
    // かけ算・わり算を先にまとめた木にする
    const terms = []; let cur = [items[0]], sign = 1;
    opl.forEach((o_, k) => {
      if (o_ === '×' || o_ === '÷') cur.push(o_, items[k + 1]);
      else { terms.push([sign, cur]); cur = [items[k + 1]]; sign = o_ === '+' ? 1 : -1; }
    });
    terms.push([sign, cur]);
    // 整数のわり算はわり切れるように、わられる数を調整
    for (const [, list] of terms) {
      if (main !== 'frac' && list.includes('÷') && list[0].k === 'n') {
        let d = new Q(1); for (let i = 1; i < list.length; i += 2) if (list[i] === '÷') d = d.mul(ev(list[i + 1]).abs());
        const m = new Q(r.int(1, lv === 1 ? 5 : 9));
        list[0] = E.n(d.mul(m).mul(list[0].v.n < 0 ? -1 : 1), 'paren', list[0].dec);
      }
    }
    const nodes = terms.map(([s, list]) => [s, list.length === 1 ? list[0] : E.prod(list)]);
    if (nodes.length === 1 && nodes[0][0] === 1) return nodes[0][1];
    return E.sum(nodes);
  };
  const n = pickCount(r, c, 'tm', 2, 3);
  const node = c.long ? E.f(build(Math.ceil(n / 2)), build(Math.max(1, Math.floor(n / 2)))) : build(n);
  const first = (nd) => { if (nd.k === 'n') nd.mode = nd.mode === 'paren' && nd.v.n < 0 ? 'paren' : 'bare'; else if (nd.k === 's' || nd.k === 'p') first(nd.items[0].t); };
  first(node);
  // 整数どうしのわり算はわり切れること／負の数なしのときは途中も 0 以上
  const okInt = (nd) => {
    if (nd.k === 'p' && main === 'int' && !ev(nd).isInt) return false;
    if (nd.k === 's' && !c.neg) { let acc = new Q(0); for (const it of nd.items) { acc = it.s > 0 ? acc.add(ev(it.t)) : acc.sub(ev(it.t)); if (acc.n < 0) return false; } }
    if (nd.k === 's' || nd.k === 'p') return nd.items.every(i => okInt(i.t));
    if (nd.k === '(') return okInt(nd.x);
    if (nd.k === 'f') return okInt(nd.a) && okInt(nd.b);
    return true;
  };
  if (!okInt(node)) retry();
  const v = ev(node);
  if (main === 'int' && !c.long && !v.isInt) retry();
  if (Math.abs(v.n) > 5000 || v.d > 400) retry();
  const big = (nd) => (nd.k === 'n' ? Math.abs(nd.v.n) > 1000 : (nd.k === 's' || nd.k === 'p') ? nd.items.some(i => big(i.t)) : nd.k === '(' ? big(nd.x) : nd.k === 'f' ? big(nd.a) || big(nd.b) : false);
  if (big(node)) retry();
  return exprProblem(INS_CALC, node);
}

/* ---------- 約分・通分 ---------- */
function genFracDrill(r, lv, o) {
  const c = o.cfg;
  let kinds = bitsOf(c.kind, ['red', 'com']); if (!kinds.length) kinds = ['red'];
  const kind = r.pick(kinds);
  if (kind === 'red') {
    const d0 = r.int(2, [0, 9, 15, 30][lv]);
    let n0; do { n0 = r.int(1, lv === 3 ? d0 * 2 : d0 - 1); } while (gcd(n0, d0) !== 1 || n0 % d0 === 0);
    const g = r.int(2, [0, 6, 9, 15][lv]);
    const ans = new Q(n0, d0);
    return { ins: '約分しなさい。', q: H.frac(n0 * g, d0 * g), a: fn(ans, 'bare'), form: 'frac',
      steps: [lbl(`分子と分母を最大公約数 ${g} でわって`) + H.frac(n0 * g + op('÷') + g, d0 * g + op('÷') + g)] };
  }
  const cnt = Math.max(2, Math.min(3, c.cnt || 2)), b = r.int(2, [0, 4, 6, 8][lv]);
  const mults = r.shuffle([1, 2, 3, 4, 5].slice(0, lv + 2)).slice(0, cnt);
  const dens = mults.map(m => b * m);
  if (new Set(dens).size < cnt) retry();
  const fr = dens.map(d => { let n; do { n = r.int(1, d - 1); } while (gcd(n, d) !== 1); return new Q(n, d); });
  const L = dens.reduce((a, d) => lcm(a, d), 1);
  const q = '(' + fr.map(f => H.frac(f.n, f.d)).join('，') + ')';
  const a = fr.map(f => H.frac(f.n * (L / f.d), L)).join('，');
  return { ins: '（　）内の分数を通分しなさい。', q, a, form: 'raw',
    steps: [lbl(`分母 ${dens.join('、')} の最小公倍数は ${L}`) + fr.map(f => H.frac(f.n + op('×') + (L / f.d), f.d + op('×') + (L / f.d))).join('，')] };
}

/* ---------- 分配法則 ---------- */
function genDistrib(r, lv, o) {
  let kinds = bitsOf(o.cfg.kind, ['num', 'lit', 'kufu']); if (!kinds.length) kinds = ['num'];
  const kind = r.pick(kinds);
  if (kind === 'num') {
    const cnt = lv === 3 ? 3 : 2;
    const fr = []; for (let i = 0; i < cnt; i++) { const d = r.int(2, 9); let n; do { n = r.int(1, d - 1); } while (gcd(n, d) !== 1); fr.push(new Q(n, d)); }
    if (new Set(fr.map(f => f.d)).size < cnt) retry();
    const L = fr.reduce((a, f) => lcm(a, f.d), 1);
    if (L > 60) retry();
    const k = L * r.int(1, lv === 1 ? 1 : 2) * (lv >= 2 && r.chance(0.5) ? -1 : 1);
    const signs = fr.map((_, i) => (i === 0 ? 1 : sgn(pm(r))));
    const inner = E.par(E.sum(fr.map((f, i) => [signs[i], E.n(f, 'bare')])));
    const right = r.chance(0.4);
    const node = right ? E.prod([inner, '×', E.n(k, 'paren')]) : E.prod([E.n(k, 'bare'), '×', inner]);
    const parts = fr.map((f, i) => [signs[i], f.mul(k)]);
    const total = parts.reduce((s, [sg, v]) => s.add(v.mul(sg)), new Q(0));
    const steps = [
      lbl('分配法則で') + fr.map((f, i) => (i ? op(signs[i] > 0 ? '+' : MINUS) : '') + fn(k, i ? 'paren' : (right ? 'paren' : 'bare')) + op('×') + H.frac(f.n, f.d)).join(''),
      eqL(parts.map(([sg, v], i) => (i ? op(sg > 0 ? '+' : MINUS) : '') + fn(v, i ? 'paren' : 'bare')).join('')),
    ];
    return { ins: INS_CALC, q: fe(node), a: fn(total, 'bare'), steps, form: 'num' };
  }
  if (kind === 'lit') {
    const V = P.v(r.pick(['x', 'a']));
    if (lv === 1) {
      const k = r.nz(2, 9), A = V.scale(r.nz(1, 9)).add(r.nz(1, 9));
      return { ins: INS_CALC, q: fn(k, 'bare') + fp(A, { paren: true }), a: fp(A.scale(k)), form: 'poly',
        steps: [lbl('分配法則で') + termsOf(A).map((tm, i) => (i ? op('+') : '') + fn(k, i ? 'paren' : 'bare') + op('×') + fp(tm, { paren: tm.lead().c.n < 0 })).join('')] };
    }
    if (lv === 2) {
      const A = V.scale(r.nz(1, 9)).add(r.nz(1, 9)), B = V.scale(r.nz(1, 9)).add(r.nz(1, 9)), k = r.nz(2, 6), m = r.pick([-1, r.nz(2, 6)]);
      const q = fn(k, 'bare') + fp(A, { paren: true }) + op(m < 0 ? MINUS : '+') + (Math.abs(m) === 1 ? '' : Math.abs(m)) + fp(B, { paren: true });
      const res = A.scale(k).add(B.scale(m)); if (res.isZero) retry();
      return { ins: INS_CALC, q, a: fp(res), form: 'poly', steps: combSteps([...termsOf(A.scale(k)), ...termsOf(B.scale(m))]) };
    }
    const d = r.int(2, 4), nn = r.nz(1, d * 2); if (nn % d === 0) retry();
    const k = new Q(nn, d), A = V.scale(d * r.nz(1, 4)).add(d * r.nz(1, 5));
    return { ins: INS_CALC, q: fn(k, 'bare') + fp(A, { paren: true }), a: fp(A.scale(k)), form: 'poly',
      steps: [lbl('分配法則で') + termsOf(A).map((tm, i) => (i ? op('+') : '') + fn(k, i ? 'paren' : 'bare') + op('×') + fp(tm, { paren: tm.lead().c.n < 0 })).join('')] };
  }
  // くふうして計算
  const t = r.int(0, lv === 1 ? 1 : 2);
  if (t === 0) {
    const base = r.pick([10, 100]), a = r.int(base === 10 ? 2 : 11, base - 2), b = base - a, cc = r.int(3, 49) * (lv >= 2 && r.chance(0.4) ? -1 : 1);
    const q = a + op('×') + fn(cc) + op('+') + b + op('×') + fn(cc);
    return { ins: 'くふうして計算しなさい。', q, a: fn(base * cc, 'bare'), form: 'num',
      steps: [lbl('分配法則で') + '(' + a + op('+') + b + ')' + op('×') + fn(cc), eqL(base + op('×') + fn(cc))] };
  }
  if (t === 1) {
    const base = r.pick([10, 100, 1000]), off = r.pick([1, 2]), n = base - off, cc = r.int(3, 29);
    return { ins: 'くふうして計算しなさい。', q: n + op('×') + cc, a: fn(n * cc, 'bare'), form: 'num',
      steps: [eqL('(' + base + op(MINUS) + off + ')' + op('×') + cc), lbl('分配法則で') + base + op('×') + cc + op(MINUS) + off + op('×') + cc, eqL(base * cc + op(MINUS) + off * cc)] };
  }
  const a = new Q(r.int(11, 39), 10), b = new Q(10).sub(a), cc = new Q(r.int(11, 99), 10);
  const q = fn(cc, 'bare', true) + op('×') + fn(a, 'bare', true) + op('+') + fn(cc, 'bare', true) + op('×') + fn(b, 'bare', true);
  return { ins: 'くふうして計算しなさい。', q, a: fn(cc.mul(10), 'bare', true), form: 'num',
    steps: [lbl('分配法則で') + fn(cc, 'bare', true) + op('×') + '(' + fn(a, 'bare', true) + op('+') + fn(b, 'bare', true) + ')', eqL(fn(cc, 'bare', true) + op('×') + '10')] };
}

/* ---------- 文字式（項数・文字の数・次数・係数の種類） ---------- */
function genLitDrill(r, lv, o) {
  const c = o.cfg;
  let kinds = bitsOf(c.kind, ['sum', 'deg']); if (!kinds.length) kinds = ['sum'];
  const kind = r.pick(kinds);
  const vars = r.pick([['x', 'y'], ['a', 'b']]).slice(0, Math.max(1, Math.min(2, c.vars)));
  const maxDeg = Math.max(1, Math.min(3, c.deg));
  // 単項式の形（指数の組）
  const shapes = [];
  const rec = (i, left, v) => {
    if (i === vars.length) { if (deg(v) >= 1) shapes.push({ ...v }); return; }
    for (let e = 0; e <= left; e++) rec(i + 1, left - e, { ...v, [vars[i]]: e });
  };
  rec(0, maxDeg, {});
  const top = shapes.filter(s => deg(s) === maxDeg);
  let ckinds = bitsOf(c.coef, ['int', 'frac', 'dec']); if (!ckinds.length) ckinds = ['int'];
  const ck = r.pick(ckinds), dec = ck === 'dec';
  const coef = () => {
    if (ck === 'int') return new Q(r.nz(1, lv === 1 ? 9 : 15));
    if (ck === 'dec') { let q; do { q = new Q(r.nz(1, 50), 10); } while (q.isInt); return q; }
    let q; do { q = new Q(r.nz(1, 5), r.int(2, 6)); } while (q.isInt); return q;
  };
  const nTerms = Math.min(8, pickCount(r, c, 'tm', 2, 4));
  if (kind === 'deg') {
    const pick = r.shuffle([...shapes]).slice(0, Math.min(nTerms - 1, shapes.length - 1));
    pick.push(r.pick(top));
    const uniq = [...new Map(pick.map(s => [mkey(cleanV(s)), s])).values()];
    const list = uniq.map(s => new P([{ c: coef(), v: s }]));
    if (r.chance(0.5)) list.push(P.c(coef()));
    r.shuffle(list);
    const steps = [lbl('各項の次数') + list.map(t => fp(t, { dec }) + '…' + deg(t.lead().v)).join('，')];
    return { ins: '次の式は何次式ですか。', q: seqH(list, { dec }), a: `${maxDeg}次式`, form: 'degree', steps };
  }
  const pool = r.shuffle([...shapes]).slice(0, Math.max(1, Math.ceil(nTerms / 2) - 1));
  const list = [];
  for (let i = 0; i < nTerms; i++) list.push(r.chance(0.2) ? P.c(coef()) : new P([{ c: coef(), v: r.pick(pool) }]));
  let q, res, steps;
  if (c.paren && nTerms >= 3) {
    const cut = r.int(1, nTerms - 2), A = list.slice(0, cut), B = list.slice(cut);
    const k = r.pick([-1, r.nz(2, 4)]), Bp = B.reduce((s, x) => s.add(x), new P());
    if (Bp.isZero) retry();
    q = seqH(A, { dec }) + op(k < 0 ? MINUS : '+') + (Math.abs(k) === 1 ? '' : Math.abs(k)) + '(' + seqH(B, { dec }) + ')';
    const all = [...A, ...B.map(b => b.scale(k))];
    res = all.reduce((s, x) => s.add(x), new P());
    steps = [lbl('かっこをはずして') + seqH(all, { dec }), eqL(seqH([...all].sort((a, b) => cmpTerm(a.lead(), b.lead())), { dec }))];
  } else {
    q = seqH(list, { dec }); res = list.reduce((s, x) => s.add(x), new P());
    const g = [...list].sort((a, b) => cmpTerm(a.lead(), b.lead()));
    steps = seqH(g, { dec }) !== q ? [lbl('同類項を集めて') + seqH(g, { dec })] : [];
  }
  if (res.isZero || res.size === list.length && !c.paren) retry();
  return { ins: INS_CALC, q, a: fp(res, { dec }), form: 'poly', steps };
}

/* ---------- 累乗をふくむ四則計算 ---------- */
function genPowArith(r, lv, o) {
  const c = o.cfg;
  let forms = bitsOf(c.forms, ['psq', 'nsq', 'cube', 'pos', 'frac']); if (!forms.length) forms = ['psq'];
  let ops = bitsOf(c.ops, ['+', MINUS, '×', '÷']); if (!ops.length) ops = ['+'];
  const n = Math.max(2, pickCount(r, c, 'tm', 2, 3));
  const nPow = Math.min(n, Math.max(1, c.pows));
  const amax = [0, 3, 5, 6][lv];
  const power = (form) => {
    if (form === 'psq' || form === 'nsq') return E.w(N_(form === 'psq' ? -r.int(2, amax) : r.int(2, amax), 'paren'), 2);
    if (form === 'cube') return E.w(N_(-r.int(1, Math.min(4, amax)), 'paren'), 3);
    if (form === 'pos') { const e = r.pick([2, 3]); return E.w(N_(r.int(2, e === 3 ? Math.min(4, amax) : amax)), e); }
    let f; do { f = new Q(r.int(1, 4), r.int(2, 5)); } while (f.isInt);
    return E.w(N_(r.chance(0.6) ? f.neg() : f, 'paren'), 2);
  };
  // どの位置を累乗にするか（−a² は式の先頭に置く）
  const chosen = [...Array(nPow)].map(() => r.pick(forms));
  const hasNeg = chosen.includes('nsq');
  const slots = r.shuffle([...Array(n).keys()].filter(i => !hasNeg || i !== 0)).slice(0, nPow - (hasNeg ? 1 : 0));
  if (hasNeg) slots.unshift(0);
  const items = [...Array(n)].map(() => N_(r.nz(1, [0, 9, 12, 20][lv]), 'paren'));
  const rest = chosen.filter((f, k) => !(hasNeg && f === 'nsq' && k === chosen.indexOf('nsq')));
  slots.forEach((pos, k) => { items[pos] = k === 0 && hasNeg ? power('nsq') : power(rest[hasNeg ? k - 1 : k]); });
  const opl = [...Array(n - 1)].map(() => r.pick(ops));
  // わる数（数のとき）は小さめに
  opl.forEach((o_, k) => { if (o_ === '÷' && items[k + 1].k === 'n') items[k + 1] = N_(r.nz(2, 6), 'paren'); });
  // かっこ：となり合う2つをまとめる（累乗どうしは除く）
  let par = -1;
  if (c.paren && n >= 3) {
    const cand = [...Array(n - 1).keys()].filter(i => (items[i].k === 'n' || items[i + 1].k === 'n') && !(hasNeg && i === 0));
    if (cand.length) par = r.pick(cand);
  }
  // 項ごと（＋−で区切る）に × ÷ の列を作る
  const seq = [];
  for (let i = 0; i < n; i++) {
    if (i === par) {
      const o2 = r.chance(0.5) ? 1 : -1, a = items[i], b = items[i + 1];
      seq.push(E.par(E.sum([[1, a.k === 'n' ? { ...a, mode: 'bare' } : a], [o2, b]])));
      if (i > 0) seq.splice(seq.length - 1, 0, opl[i - 1]);
      i++; continue;
    }
    if (i > 0) seq.push(opl[i - 1]);
    seq.push(items[i]);
  }
  const terms = []; let cur = [seq[0]], sign = 1;
  for (let k = 1; k < seq.length; k += 2) {
    const o_ = seq[k];
    if (o_ === '×' || o_ === '÷') cur.push(o_, seq[k + 1]);
    else { terms.push([sign, cur]); cur = [seq[k + 1]]; sign = o_ === '+' ? 1 : -1; }
  }
  terms.push([sign, cur]);
  // わり算はわり切れるように、項の先頭の数を調整
  for (const [, list] of terms) {
    if (list.includes('÷') && list[0].k === 'n') {
      let d = new Q(1); for (let i = 1; i < list.length; i += 2) if (list[i] === '÷') d = d.mul(ev(list[i + 1]).abs());
      if (!d.isInt) continue;
      list[0] = N_(d.mul(r.int(1, 3)).mul(list[0].v.n < 0 ? -1 : 1), 'paren');
    }
  }
  const nodes = terms.map(([sg, list]) => [sg, list.length === 1 ? list[0] : E.prod(list)]);
  if (hasNeg) nodes[0][0] = -1; // −a²：先頭の項を「−(a²)」にする
  const node = nodes.length === 1 && nodes[0][0] === 1 ? nodes[0][1] : E.sum(nodes);
  const first = (nd) => { if (nd.k === 'n') nd.mode = nd.v.n < 0 ? 'paren' : 'bare'; else if (nd.k === 's' || nd.k === 'p') first(nd.items[0].t); };
  first(node);
  // 整数のわり算はわり切れること
  const okDiv = (nd) => {
    if (nd.k === 'p' && !forms.includes('frac') && !ev(nd).isInt) return false;
    if (nd.k === 's' || nd.k === 'p') return nd.items.every(i => okDiv(i.t));
    if (nd.k === '(') return okDiv(nd.x);
    return true;
  };
  if (!okDiv(node)) retry();
  const v = ev(node);
  if (Math.abs(v.n) > [0, 100, 300, 1000][lv] || v.d > 400) retry(); // 答えが大きくなりすぎないように
  const big = (nd) => (nd.k === 'n' ? Math.abs(nd.v.n) > 500 : (nd.k === 's' || nd.k === 'p') ? nd.items.some(i => big(i.t)) : nd.k === '(' ? big(nd.x) : false);
  if (big(node)) retry();
  return exprProblem(INS_CALC, node);
}

/* ---------- 中2：単項式の乗除（累乗をふくむ） ---------- */
function genMonoPowDrill(r, lv, o) {
  const c = o.cfg;
  let exps = bitsOf(c.pw, [2, 3]); if (!exps.length) exps = [2];
  let ops = bitsOf(c.ops, ['×', '÷']); if (!ops.length) ops = ['×'];
  const fracOK = !!(c.coef & 2), intOK = !!(c.coef & 1) || !fracOK;
  const n = Math.max(2, pickCount(r, c, 'tm', 2, 3));
  const sg = () => (c.neg && r.chance(0.5) ? -1 : 1);
  const coef = (lo, hi, fd) => {
    if (fracOK && (!intOK || r.chance(0.5))) { let f; do { f = new Q(r.int(1, fd), r.int(2, fd + 1)); } while (f.isInt); return f.mul(sg()); }
    return new Q(r.int(lo, hi) * sg());
  };
  const vars = (mx) => { const v = { x: r.int(0, mx), y: r.int(0, mx) }; if (!v.x && !v.y) v[r.pick(['x', 'y'])] = 1; return v; };
  const mono = (lo, hi, mx, fd = 4) => new P([{ c: coef(lo, hi, fd), v: vars(mx) }]);
  const opl = [...Array(n - 1)].map(() => r.pick(ops));
  const hasDiv = opl.includes('÷');
  const nPow = Math.min(c.pows, hasDiv ? n - 1 : n);
  const cand = [...Array(n).keys()].filter(i => !(hasDiv && i === 0));
  const powAt = new Set(r.shuffle(cand).slice(0, nPow));
  const items = [...Array(n)].map((_, i) => {
    if (!powAt.has(i)) return { b: mono(1, [0, 5, 7, 9][lv], 2), e: 1 };
    const e = r.pick(exps);
    return { b: mono(2, e === 3 ? [0, 2, 3, 3][lv] : [0, 3, 4, 5][lv], e === 3 ? 1 : 2, e === 3 ? 2 : 3), e };
  });
  const val = (it) => it.b.pow(it.e);
  let res;
  if (hasDiv) {
    // 先頭の式＝答え×わる式すべて にして、答えが単項式になるようにする
    const R_ = mono(1, 3, 1, 3);
    items[0] = { b: items.filter((_, k) => k > 0 && opl[k - 1] === '÷').reduce((acc, it) => acc.mul(val(it)), R_), e: 1 };
    res = items.filter((_, k) => k > 0 && opl[k - 1] === '×').reduce((acc, it) => acc.mul(val(it)), R_);
  } else res = items.reduce((acc, it) => acc.mul(val(it)), P.c(1));
  const big = (m) => Math.abs(m.lead().c.n) > 400 || m.lead().c.d > 200 || deg(m.lead().v) > 12;
  if (items.some(it => big(val(it))) || big(res)) retry();
  const isPar = (m) => m.lead().c.n < 0 || !m.lead().c.isInt;
  const itemH = (m, i) => fp(m, { paren: i > 0 && isPar(m) });
  const q = items.map((it, i) => (i ? op(opl[i - 1]) : '') + (it.e === 1 ? itemH(it.b, i) : '(' + fp(it.b) + ')' + H.sup(it.e))).join('');
  const steps = [];
  if (powAt.size) steps.push(lbl('累乗を先に計算して') + items.map((it, i) => (i ? op(opl[i - 1]) : '') + itemH(val(it), i)).join(''));
  const muls = items.filter((_, k) => k === 0 || opl[k - 1] === '×').map(val), divs = items.filter((_, k) => k > 0 && opl[k - 1] === '÷').map(val);
  const prodH = (list) => list.map((m, i) => (i ? op('×') : '') + itemH(m, i)).join('');
  if (divs.length) steps.push(lbl('分数の形にして') + H.frac(prodH(muls), prodH(divs)));
  const cf = [...muls, ...divs].reduce((acc, m, i) => (i < muls.length ? acc.mul(m.lead().c) : acc.div(m.lead().c)), new Q(1));
  steps.push(lbl('係数と文字に分けて') + fn(cf, 'paren') + op('×') + (varsH(res.lead().v) || '1'));
  return { ins: INS_CALC, q, a: fp(res), steps, form: 'poly' };
}

/* ---------- 中3：平方根の四則 ---------- */
function genRadDrill(r, lv, o) {
  const c = o.cfg, sq = H.sqrt;
  let kinds = bitsOf(c.kind, ['add', 'mul', 'rat', 'exp']); if (!kinds.length) kinds = ['add'];
  const kind = r.pick(kinds), n = Math.max(2, pickCount(r, c, 'tm', 2, 2));
  const TT = lv === 1 ? [2, 3, 5] : [2, 3, 5, 6, 7];
  const cs = (k, m) => (k === 1 ? '' : k) + sq(m);
  const sgnList = (len) => [...Array(len)].map((_, i) => (i === 0 ? 1 : r.chance(0.5) ? 1 : -1));
  const joinS = (list) => list.map((x, i) => (i ? op(x.s > 0 ? '+' : MINUS) : x.s < 0 ? MINUS : '') + x.h).join('');
  const termH = (R, first) => { const h = frd(R); const neg = h.startsWith(MINUS); return first ? h : op(neg ? MINUS : '+') + (neg ? h.slice(MINUS.length) : h); };
  let q, res, steps = [], ins = INS_CALC;
  if (kind === 'add') {
    const tt = r.pick(TT), sg = sgnList(n);
    const ts = sg.map(s => ({ s, k: c.coef ? r.int(1, 3) : 1, m: r.int(1, [0, 3, 4, 5][lv]) }));
    if (ts.every(x => x.m === 1)) ts[r.int(0, n - 1)].m = 2;
    q = joinS(ts.map(x => ({ s: x.s, h: cs(x.k, x.m * x.m * tt) })));
    res = ts.reduce((acc, x) => acc.add(Rd.of(x.s * x.k * x.m, tt)), new Rd());
    steps.push(lbl('根号の中を簡単にして') + joinS(ts.map(x => ({ s: x.s, h: cs(x.k * x.m, tt) }))),
      eqL('(' + ts.map((x, i) => (i ? op(x.s > 0 ? '+' : MINUS) : '') + x.k * x.m).join('') + ')' + sq(tt)));
  } else if (kind === 'mul') {
    const opl = [...Array(n - 1)].map(() => r.pick(['×', '÷']));
    const pool = opl.includes('÷') ? [6, 10, 12, 14, 15, 18, 20, 21, 24, 30] : [2, 3, 5, 6, 7, 8, 10, 12];
    let accN = r.pick(pool), accC = new Q(c.coef && r.chance(0.5) ? r.int(2, 6) : 1);
    const fs = [{ k: accC.n, m: accN }];
    for (const o_ of opl) {
      if (o_ === '×') { const m = r.pick([2, 3, 5, 6, 7, 10].filter(x => lv > 1 || x < 7)), k = c.coef && r.chance(0.4) ? r.int(2, 3) : 1; accN *= m; accC = accC.mul(k); fs.push({ k, m }); }
      else {
        const ds = divisors(accN).filter(d => d > 1 && !Number.isInteger(Math.sqrt(d)));
        if (!ds.length) retry();
        const m = r.pick(ds), ks = divisors(Math.abs(accC.n)), k = c.coef && ks.length > 1 && r.chance(0.5) ? r.pick(ks) : 1;
        accN /= m; accC = accC.div(k); fs.push({ k, m });
      }
    }
    q = fs.map((f, i) => (i ? op(opl[i - 1]) : '') + cs(f.k, f.m)).join('');
    res = Rd.of(accC, accN);
    const numL = fs.filter((_, i) => i === 0 || opl[i - 1] === '×'), denL = fs.filter((_, i) => i > 0 && opl[i - 1] === '÷');
    const inner = (L) => L.map(f => f.m).join(op('×'));
    const kH = accC.isInt && accC.n === 1 ? '' : fn(accC, 'bare');
    steps.push(lbl('係数どうし・根号どうしをまとめて') + kH + sq(denL.length ? H.frac(inner(numL), inner(denL)) : inner(numL)));
    if (accN > 1) steps.push(eqL(kH + sq(accN)));
    if (accN <= 1 || frd(res) === kH + sq(accN)) steps.pop();
  } else if (kind === 'rat') {
    const tt = r.pick(TT), sg = sgnList(n);
    const ts = sg.map((s, i) => ({ s, rat: i === 0 ? r.chance(0.5) : r.chance(0.6), k: r.int(1, [0, 3, 4, 6][lv]), m: r.int(1, 3) }));
    if (!ts.some(x => x.rat)) ts[n - 1].rat = true;
    // 有理化する項：k·t/√t（＝k√t）、そのままの項：m√(s²t)（根号の中を簡単にする）
    ts.forEach(x => { if (!x.rat) x.sq = lv === 1 ? 1 : r.int(1, 3); });
    q = joinS(ts.map(x => ({ s: x.s, h: x.rat ? H.frac(String(x.k * tt), sq(tt)) : cs(x.m, x.sq * x.sq * tt) })));
    const vals = ts.map(x => (x.rat ? Rd.of(x.k * tt).divR(1, tt) : Rd.of(x.m, x.sq * x.sq * tt)));
    res = vals.reduce((acc, R_, i) => acc.add(R_.scale(ts[i].s)), new Rd());
    steps.push(lbl('有理化・根号の中を簡単にして') + joinS(vals.map((R_, i) => ({ s: ts[i].s, h: frd(R_) }))));
  } else {
    const a = r.pick(TT); let b; do { b = r.pick(TT); } while (b === a);
    const form = r.int(0, lv === 1 ? 2 : 4), k = r.nz(1, [0, 4, 6, 7][lv]), k2 = r.nz(1, 6);
    let F, G, sqr = false;
    if (form === 0) { F = [Rd.of(1, a), Rd.of(k)]; G = F; sqr = true; }
    else if (form === 1) { F = [Rd.of(1, a), Rd.of(1, b)]; G = [Rd.of(1, a), Rd.of(-1, b)]; }
    else if (form === 2) { F = [Rd.of(1, a)]; G = [Rd.of(1, r.pick([2, 3, 5, 6, 10])), Rd.of(-1, r.pick([2, 3, 5, 7]))]; }
    else if (form === 3) { F = [Rd.of(1, a), Rd.of(-1, b)]; G = F; sqr = true; }
    else { if (k === k2) retry(); F = [Rd.of(1, a), Rd.of(k)]; G = [Rd.of(1, a), Rd.of(k2)]; }
    const fH = (L) => (L.length === 1 ? frd(L[0]) : '(' + L.map((R_, i) => termH(R_, i === 0)).join('') + ')');
    q = sqr ? fH(F) + H.sup(2) : fH(F) + fH(G);
    if (F.length === 1 && G.length === 1) retry();
    const prods = []; F.forEach(x => G.forEach(y => prods.push(x.mul(y))));
    res = prods.reduce((acc, x) => acc.add(x), new Rd());
    steps.push(lbl('展開して') + prods.map((x, i) => termH(x, i === 0)).join(''));
  }
  if (!res.m.size) retry();
  return { ins, q, a: frd(res), steps, form: 'rad' };
}

/* ---------- 中3：展開・因数分解（公式を選ぶ） ---------- */
function genFormulaDrill(r, lv, o) {
  const c = o.cfg;
  let kinds = bitsOf(c.kind, ['exp', 'fact']); if (!kinds.length) kinds = ['exp'];
  let fms = bitsOf(c.fm, [0, 1, 2, 3]); if (!fms.length) fms = [0];
  const kind = r.pick(kinds), fm = r.pick(fms), amax = [0, 6, 9, 12][lv];
  const p = c.px && r.chance(0.7) ? r.int(2, [0, 3, 4, 5][lv]) : 1;
  const T = (a) => (c.two ? Y.scale(a) : P.c(a));
  const L = X.scale(p);
  let a = r.nz(1, amax), b, A, B;
  if (fm === 0) { do { b = r.nz(1, amax); } while (b === a || b === -a); if (gcd(p, Math.abs(a)) !== 1 || gcd(p, Math.abs(b)) !== 1) retry(); A = L.add(T(a)); B = L.add(T(b)); }
  else { a = Math.abs(a); if (gcd(p, a) !== 1) retry(); A = fm === 2 ? L.sub(T(a)) : L.add(T(a)); B = fm === 1 ? A : fm === 2 ? A : L.sub(T(a)); }
  const k = c.k ? r.int(2, 4) * (lv === 3 && r.chance(0.3) ? -1 : 1) : 1;
  const ex = A.mul(B).scale(k);
  const kH = k === 1 ? '' : k === -1 ? MINUS : String(k).replace('-', MINUS);
  const lt = (x) => fp(x, { paren: true });
  if (kind === 'exp') {
    const q = kH + lt(A) + (fm === 1 || fm === 2 ? H.sup(2) : lt(B));
    const steps = k === 1 ? expandSteps([{ s: 1, k: 1, fs: [A, B] }]) : [lbl('( ) の部分を先に展開して') + kH + '(' + fp(A.mul(B)) + ')'];
    return { ins: '式を展開しなさい。', q, a: fp(ex), steps, form: 'poly' };
  }
  const steps = [];
  if (k !== 1) steps.push(lbl(`共通因数 ${kH} でくくって`) + kH + lt(A.mul(B)));
  const lx = fp(L, { paren: p !== 1 }), ly = (v) => fp(T(v), { paren: c.two && v !== 1 });
  if (fm === 0) { if (p === 1) steps.push(pairDt(a, b), lbl(`積が ${fn(a * b, 'bare')}、和が ${fn(a + b, 'bare')} になる2数は ${fn(a, 'bare')} と ${fn(b, 'bare')}`)); }
  else if (fm === 3) steps.push(lbl('a²−b²＝(a＋b)(a−b) を使って') + lx + H.sup(2) + op(MINUS) + ly(a) + H.sup(2));
  else steps.push(lbl(fm === 1 ? 'a²＋2ab＋b²＝(a＋b)² を使って' : 'a²−2ab＋b²＝(a−b)² を使って') + lx + H.sup(2) + op(fm === 1 ? '+' : MINUS) + '2' + op('×') + fp(L) + op('×') + fp(T(a)) + op('+') + ly(a) + H.sup(2));
  return { ins: '因数分解しなさい。', q: fp(ex), a: factH(k === 1 ? null : P.c(k), [A, B]), steps, form: 'fact' };
}

/* ---------- 特化練習の一覧 ---------- */
const DRILLS = [
  { id: 'S', g: 0, name: '四則計算', gen: genArith, drill: true, desc: '演算・数の種類・項数などを自由に組み合わせ',
    opts: [
      { key: 'ops', label: '演算', kind: 'multi', choices: ['＋', '−', '×', '÷'], def: 0b1111 },
      { key: 'nums', label: '数の種類', kind: 'multi', choices: ['整数', '小数', '分数'], def: 0b001 },
      { key: 'neg', label: '負の数', kind: 'bool', def: 1 },
      { key: 'paren', label: 'かっこ', kind: 'bool', def: 0 },
      { key: 'pow', label: '累乗', kind: 'bool', def: 0 },
      { key: 'long', label: '長い分数', kind: 'bool', def: 0, hint: '分子・分母が式の分数' },
      { key: 'tm', label: '数の個数', kind: 'multi', choices: ['2個', '3個', '4個', '5個', '6個'], def: 0b00010, base: 2, hint: '複数選ぶと混ぜて出題' },
    ] },
  { id: 'T', g: 0, name: '約分・通分', gen: genFracDrill, drill: true, desc: '分数の約分と通分だけを練習',
    opts: [
      { key: 'kind', label: '内容', kind: 'multi', choices: ['約分', '通分'], def: 0b11 },
      { key: 'cnt', label: '通分する分数の数', kind: 'range', min: 2, max: 3, def: 2 },
    ] },
  { id: 'U', g: 0, name: '分配法則', gen: genDistrib, drill: true, desc: '数・文字式での分配法則と、くふうした計算',
    opts: [
      { key: 'kind', label: '内容', kind: 'multi', choices: ['数×(分数の和)', '文字式', 'くふうした計算'], def: 0b111 },
    ] },
  { id: 'V', g: 0, name: '文字式（項数・次数）', gen: genLitDrill, drill: true, desc: '項の数・文字の数・次数・係数を指定',
    opts: [
      { key: 'kind', label: '内容', kind: 'multi', choices: ['同類項をまとめる', '次数を答える'], def: 0b01 },
      { key: 'vars', label: '文字の種類', kind: 'range', min: 1, max: 2, def: 1 },
      { key: 'deg', label: '次数（最高）', kind: 'range', min: 1, max: 3, def: 1 },
      { key: 'coef', label: '係数', kind: 'multi', choices: ['整数', '分数', '小数'], def: 0b001 },
      { key: 'paren', label: 'かっこ', kind: 'bool', def: 0 },
      { key: 'tm', label: '項の数', kind: 'multi', choices: ['2項', '3項', '4項', '5項', '6項', '7項', '8項'], def: 0b0000100, base: 2, w: 2, hint: '複数選ぶと混ぜて出題' },
    ] },
  { id: 'W', g: 0, gl: 1, name: '累乗をふくむ計算', gen: genPowArith, drill: true, desc: '(−3)² と −3² のちがいなど、累乗を入れた正負の四則計算',
    opts: [
      { key: 'forms', label: '累乗の形', kind: 'multi', choices: ['(−a)²', '−a²', '(−a)³', 'aⁿ', '(分数)²'], def: 0b01111 },
      { key: 'pows', label: '累乗の数', kind: 'range', min: 1, max: 3, def: 1 },
      { key: 'ops', label: '演算', kind: 'multi', choices: ['＋', '−', '×', '÷'], def: 0b1111 },
      { key: 'tm', label: '数の個数', kind: 'multi', choices: ['2個', '3個', '4個', '5個'], def: 0b0110, base: 2, hint: '累乗もふくめた数' },
      { key: 'paren', label: 'かっこ', kind: 'bool', def: 0 },
    ] },
  { id: 'X', g: 0, gl: 2, name: '単項式の乗除（累乗）', gen: genMonoPowDrill, drill: true, desc: '(−2x)²×3xy÷6y のような、累乗をふくむ単項式の乗除',
    opts: [
      { key: 'pw', label: '累乗', kind: 'multi', choices: ['( )²', '( )³'], def: 0b01 },
      { key: 'pows', label: '累乗の数', kind: 'range', min: 0, max: 2, def: 1 },
      { key: 'ops', label: '演算', kind: 'multi', choices: ['×', '÷'], def: 0b11 },
      { key: 'tm', label: '単項式の数', kind: 'multi', choices: ['2個', '3個', '4個'], def: 0b011, base: 2, hint: '累乗もふくめた数' },
      { key: 'coef', label: '係数', kind: 'multi', choices: ['整数', '分数'], def: 0b01 },
      { key: 'neg', label: '負の係数', kind: 'bool', def: 1 },
    ] },
  { id: 'Y', g: 0, gl: 3, name: '平方根の四則', gen: genRadDrill, drill: true, desc: '√の加減・乗除・有理化・展開を組み合わせて練習',
    opts: [
      { key: 'kind', label: '内容', kind: 'multi', choices: ['簡単にして加減', '乗法・除法', '有理化して加減', '展開'], def: 0b0011 },
      { key: 'tm', label: '項の数', kind: 'multi', choices: ['2項', '3項', '4項'], def: 0b011, base: 2, hint: '展開には使いません' },
      { key: 'coef', label: '√の前の係数', kind: 'bool', def: 1, hint: '2√3 のような形' },
    ] },
  { id: 'Z', g: 0, gl: 3, name: '展開・因数分解（公式）', gen: genFormulaDrill, drill: true, desc: '乗法公式を選んで、展開と因数分解を練習',
    opts: [
      { key: 'kind', label: '内容', kind: 'multi', choices: ['展開', '因数分解'], def: 0b11 },
      { key: 'fm', label: '公式', kind: 'multi', choices: ['(x＋a)(x＋b)', '(x＋a)²', '(x−a)²', '(x＋a)(x−a)'], def: 0b1111 },
      { key: 'px', label: 'xの係数を1以外にも', kind: 'bool', def: 0, hint: '(2x＋3)² など' },
      { key: 'two', label: '2文字（x, y）', kind: 'bool', def: 0 },
      { key: 'k', label: '共通因数（数）', kind: 'bool', def: 0, hint: '3(x＋2)(x−5) など' },
    ] },
];
DRILLS.forEach(d => { d.types = { 1: ['—'], 2: ['—'], 3: ['—'] }; d.form = 'num'; });
UNITS.push(...DRILLS);
UNITS.forEach((u, i) => { u.idx = i; });
const UNIT_BY_ID = Object.fromEntries(UNITS.map(u => [u.id, u]));

/* ---------- 設定値 ⇔ 文字列 ---------- */
function drillDefaults(u) { return Object.fromEntries(u.opts.map(o => [o.key, o.def])); }
function encodeCfg(u, cfg) {
  return u.opts.map(o => (cfg[o.key] ?? o.def).toString(36).toUpperCase().padStart(o.w || 1, '0')).join('');
}
function decodeCfg(u, s) {
  const cfg = drillDefaults(u);
  let pos = 0;
  for (const o of u.opts) {
    const w = o.w || 1, part = (s || '').slice(pos, pos + w); pos += w;
    const v = parseInt(part, 36);
    if (part.length === w && !isNaN(v)) cfg[o.key] = o.kind === 'range' ? Math.min(o.max, Math.max(o.min, v)) : v;
  }
  return cfg;
}
/** 複数選べる「個数」の選択 */
function optMask(c, o) { return c[o.key] || 0; }
/** 選んだ個数から1つ選ぶ（base：1つ目のチップの数、dflt：何も選ばないとき） */
function pickCount(r, c, key, base, dflt) {
  const m = c[key];
  if (!m) return dflt;
  const list = []; for (let b = 0; b < 10; b++) if ((m >> b) & 1) list.push(base + b);
  return list.length === 1 ? list[0] : r.pick(list);
}

/** 1問を生成（失敗時は数値を変えて再試行）。採点用のテキストの答えも作る */
function makeProblem(unitId, lv, t, cfg, seedParts, opts, used, scenes) {
  const u = UNIT_BY_ID[unitId];
  // ver：作成ルールの版（RULE_VER）。問題の作り方を変えるときは、古い版の作り方も残して ver で分ける
  const o = { int: opts.int, t: t || 0, cfg: cfg || (u.drill ? drillDefaults(u) : null), n: opts.n || 0, ver: opts.ver || RULE_VER };
  // 80回までに新しい問題が見つからないとき（種類の少ない型を多く出したとき）は、さらにさがし、最後は同じ問題がもう一度出てもよいことにする
  let dup = false;
  for (let at = 0; at < (dup ? 400 : 80); at++) {
    const seed = hashInts(...seedParts, at, u.idx * 7 + lv, o.t);
    try {
      const p = u.gen(new Rng(seed), lv, o);
      if (!p || !p.q || !p.a) continue;
      if (used && used.has(p.q) && at !== 79 && at < 300) { dup = true; continue; }
      if (scenes && p.sc && scenes.has(p.sc) && at < 60) continue; // 図形の証明：まだ出ていない場面をさがす
      const pt = withText(() => u.gen(new Rng(seed), lv, o));
      p.at = pt.a; p.mis = pt.mis || []; p.form = p.form || u.form;
      return p;
    } catch (e) {
      if (!(e instanceof Retry)) console.warn(u.name, e);
    }
  }
  return { ins: '', q: '（問題を作れませんでした。条件をゆるめてください）', a: '', at: '', form: 'none', steps: [] };
}
