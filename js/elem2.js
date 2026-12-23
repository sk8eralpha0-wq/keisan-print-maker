'use strict';
/* =========================================================
 *  小学校の計算（やり直し用）その2：数のしくみ・くふう・がい数・比
 *    10倍と1/10・大きな数、□にあてはまる数、計算のくふう、がい数、
 *    倍数と約数、分数のしくみ、比、小数のわり算（あまり・四捨五入）
 *    elem.js のあとに読みこむ（単元の記号は 0M〜0T）
 * ========================================================= */

const mk = (ins, q, a, steps, form = 'elem') => ({ ins, q, a, steps: steps.filter(Boolean), form });
/** 小数をそのまま（けたを切らずに）表示 */
const dS = (v) => { v = Q.of(v); const k = decK(v); return dH(dn(v.mul(10 ** k).n, k)); };
/** 区切り（採点用のテキストでは半角） */
const SEP = () => (TXT ? ',' : '，');
const CO = () => (TXT ? ':' : '：');
const EQ = () => op('=');

/* ======================= 10倍・1/10と大きな数 ======================= */
/** 830000 → 83万、350000000 → 3億5000万 */
function bigH(n) {
  const ch = Math.floor(n / 1e12), ok = Math.floor((n % 1e12) / 1e8), man = Math.floor((n % 1e8) / 1e4), one = n % 1e4;
  return [ch && ch + '兆', ok && ok + '億', man && man + '万', one && one].filter(Boolean).join('') || '0';
}
const KETA = { 10: 1, 100: 2, 1000: 3 };
function genEPlace(r, lv, o) {
  const t = o.t;
  if (lv === 1) {
    const m = r.pick([10, 100, 1000]), k = KETA[m];
    if (t === 0) { const a = r.int(2, 999); return mk(INS, a + op('×') + m, String(a * m), [lbl(`${m}倍すると位が${k}けた上がる。右に0を${k}こつけて`) + a * m]); }
    const a = r.int(2, 999) * m;
    return mk(INS, a + op('÷') + m, String(a / m), [lbl(`${m}でわると位が${k}けた下がる。右の0を${k}こ取って`) + a / m]);
  }
  if (lv === 2) {
    if (t === 2) {
      const u = r.pick(['万', '億']), add = r.chance(0.5);
      let a = r.int(12, 4999), b = r.int(12, 4999);
      if (!add && a < b) [a, b] = [b, a];
      if (a === b) retry();
      const s = add ? a + b : a - b;
      return mk(INS, `${a}${u}` + op(add ? '+' : MINUS) + `${b}${u}`, `${s}${u}`,
        [lbl(`1${u}がいくつ分かで考えて`) + a + op(add ? '+' : MINUS) + b + EQ() + s, lbl('答えは') + `${s}${u}`], 'big');
    }
    const k = r.int(1, 3), m = r.int(11, 9999); if (m % 10 === 0) retry();
    const j = r.int(1, 3), p = 10 ** j;
    if (t === 0) { const x = new Q(m, 10 ** k), v = x.mul(p); return mk(INS, dS(x) + op('×') + p, dS(v), [lbl(`${p}倍すると、小数点が右に${j}けた移って`) + dS(v)]); }
    const x = new Q(m, 10 ** (k - 1)), v = x.div(p);
    return mk(INS, dS(x) + op('÷') + p, dS(v), [lbl(`${p}でわると、小数点が左に${j}けた移って`) + dS(v)]);
  }
  if (t === 0) {
    const v = r.int(0, 2);
    if (v === 0) {
      const a = r.int(2, 999), m = r.pick([10, 100, 1000]), n = a * m * 1e4;
      return mk(INS, `${a}万` + op('×') + m, bigH(n), [lbl(`${m}倍すると位が${KETA[m]}けた上がって`) + `${a * m}万`, a * m >= 1e4 ? lbl('1万の1万倍は1億なので') + bigH(n) : ''], 'big');
    }
    if (v === 1) {
      const a = r.int(2, 99), m = r.pick([10, 100, 1000]), n = (a * 1e8) / m;
      return mk(INS, `${a}億` + op('÷') + m, bigH(n), [lbl('1億は1万の1万倍なので') + `${a}億` + EQ() + `${a * 1e4}万`, lbl(`${m}でわって`) + `${(a * 1e4) / m}万` + EQ() + bigH(n)], 'big');
    }
    const a = r.int(2, 99), b = r.int(2, 9), n = a * b * 1e8;
    return mk(INS, `${a}万` + op('×') + `${b}万`, bigH(n), [lbl('万×万＝億なので') + a + op('×') + b + EQ() + a * b + ' → ' + bigH(n)], 'big');
  }
  if (t === 1) {
    const k = r.int(0, 2), m = r.int(11, 9999); if (m % 10 === 0) retry();
    const x = new Q(m, 10 ** k);
    const [s, j] = r.pick([['×0.1', -1], ['×0.01', -2], ['÷0.1', 1], ['÷0.01', 2], ['×1000', 3], ['÷1000', -3]]);
    const v = j > 0 ? x.mul(10 ** j) : x.div(10 ** -j);
    const why = { '×0.1': '0.1倍は 1/10 にすること。', '×0.01': '0.01倍は 1/100 にすること。', '÷0.1': '0.1でわることは 10倍すること。', '÷0.01': '0.01でわることは 100倍すること。', '×1000': '', '÷1000': '' }[s];
    return mk(INS, dS(x) + op(s[0]) + s.slice(1), dS(v), [lbl(`${why}小数点を${j > 0 ? '右' : '左'}に${Math.abs(j)}けた移して`) + dS(v)]);
  }
  const add = r.chance(0.5);
  let a = r.int(11, 99), b = r.int(11, 99);
  if (!add && a < b) [a, b] = [b, a];
  if (a === b || a % 10 === 0 || b % 10 === 0) retry();
  const s = add ? a + b : a - b;
  return mk(INS, bigH(a * 1e7) + op(add ? '+' : MINUS) + bigH(b * 1e7), bigH(s * 1e7),
    [lbl('1000万がいくつ分かで考えて') + a + op(add ? '+' : MINUS) + b + EQ() + s, lbl('答えは') + bigH(s * 1e7)], 'big');
}

/* ======================= □にあてはまる数 ======================= */
const BOX = '□';
const BOX_INS = '□にあてはまる数を求めなさい。';
/** kind：add1 □＋a　add2 a＋□　sub1 □−a　sub2 a−□　mul1 □×a　mul2 a×□　div1 □÷a　div2 a÷□ */
function boxEq(kind, x, a, f) {
  const O = { add: '+', sub: MINUS, mul: '×', div: '÷' }[kind.slice(0, 3)];
  const first = kind.endsWith('1');
  const c = { add1: x.add(a), add2: x.add(a), sub1: x.sub(a), sub2: a.sub(x), mul1: x.mul(a), mul2: x.mul(a), div1: x.div(a), div2: a.div(x) }[kind];
  if (c.n <= 0) retry();
  const q = (first ? BOX + op(O) + f(a) : f(a) + op(O) + BOX) + EQ() + f(c);
  const how = {
    add1: ['たし算の□は、ひき算で求める', MINUS, c, a], add2: ['たし算の□は、ひき算で求める', MINUS, c, a],
    sub1: ['ひかれる数は、たし算で求める', '+', c, a], sub2: ['ひく数は、ひき算で求める', MINUS, a, c],
    mul1: ['かけ算の□は、わり算で求める', '÷', c, a], mul2: ['かけ算の□は、わり算で求める', '÷', c, a],
    div1: ['わられる数は、かけ算で求める', '×', c, a], div2: ['わる数は、わり算で求める', '÷', a, c],
  }[kind];
  return { q, c, steps: [lbl(how[0]) + BOX + EQ() + f(how[2]) + op(how[1]) + f(how[3]) + EQ() + f(x)] };
}
function genEBox(r, lv, o) {
  const t = o.t, I = (k) => new Q(k);
  const fi = (v) => fn(v, 'bare'), fd = (v) => dS(v);
  const out = (kind, x, a, f, dec) => { const b = boxEq(kind, x, a, f); return mk(BOX_INS, b.q, dec ? dS(x) : elemAns(x), b.steps); };
  if (lv === 1) {
    if (t === 0) return out(r.pick(['add1', 'add2']), I(r.int(2, 60)), I(r.int(2, 60)), fi);
    if (r.chance(0.5)) { const x = r.int(3, 80); return out('sub1', I(x), I(r.int(1, x - 1)), fi); }
    const x = r.int(2, 50); return out('sub2', I(x), I(x + r.int(1, 49)), fi);
  }
  if (lv === 2) {
    if (t === 0) return out(r.pick(['mul1', 'mul2']), I(r.int(2, 12)), I(r.int(2, 9)), fi);
    if (t === 1) {
      if (r.chance(0.5)) { const a = r.int(2, 9); return out('div1', I(a * r.int(2, 9)), I(a), fi); }
      const x = r.int(2, 9); return out('div2', I(x), I(x * r.int(2, 9)), fi);
    }
    const kind = r.pick(['add1', 'add2', 'sub1', 'sub2', 'mul1', 'mul2']);
    const d = () => { const m = r.int(11, 99); return m % 10 ? new Q(m, 10) : retry(); };
    if (kind.startsWith('mul')) return out(kind, d(), I(r.int(2, 9)), fd, true);
    let x = d(), a = d();
    if (kind === 'sub1' && a.valueOf() >= x.valueOf()) [x, a] = [a, x];
    if (kind === 'sub2' && a.valueOf() <= x.valueOf()) [x, a] = [a, x];
    if (x.eq(a)) retry();
    return out(kind, x, a, fd, true);
  }
  if (t === 0) {
    const kind = r.pick(['add1', 'add2', 'sub1', 'sub2', 'mul1', 'mul2', 'div1', 'div2']);
    let x = rfrac(r, 2, 9), a = r.chance(0.3) && /mul|div/.test(kind) ? I(r.int(2, 6)) : rfrac(r, 2, 9);
    if (kind === 'sub1' && a.valueOf() >= x.valueOf()) [x, a] = [a, x];
    if (kind === 'sub2' && a.valueOf() <= x.valueOf()) [x, a] = [a, x];
    if (x.eq(a)) retry();
    const b = boxEq(kind, x, a, fi);
    if (b.c.d > 72) retry();
    return mk(BOX_INS, b.q, elemAns(x), b.steps);
  }
  // 2回の計算
  const v = r.int(0, 4), x = r.int(2, 12), a = r.int(2, 9), b = r.int(1, 30);
  const B = BOX, X = op('×'), D = op('÷'), P = op('+'), M = op(MINUS);
  if (v === 0) { const c = x * a + b; return mk(BOX_INS, B + X + a + P + b + EQ() + c, String(x), [lbl('まず') + B + X + a + EQ() + c + M + b + EQ() + x * a, BOX + EQ() + x * a + D + a + EQ() + x]); }
  if (v === 1) { if (x * a <= b) retry(); const c = x * a - b; return mk(BOX_INS, B + X + a + M + b + EQ() + c, String(x), [lbl('まず') + B + X + a + EQ() + c + P + b + EQ() + x * a, BOX + EQ() + x * a + D + a + EQ() + x]); }
  if (v === 2) { const c = (x + b) * a; return mk(BOX_INS, '(' + B + P + b + ')' + X + a + EQ() + c, String(x), [lbl('まず') + B + P + b + EQ() + c + D + a + EQ() + (x + b), BOX + EQ() + (x + b) + M + b + EQ() + x]); }
  if (v === 3) { const xx = a * x, c = x + b; return mk(BOX_INS, B + D + a + P + b + EQ() + c, String(xx), [lbl('まず') + B + D + a + EQ() + c + M + b + EQ() + x, BOX + EQ() + x + X + a + EQ() + xx]); }
  const xx = x * a + b, c = x; // (□−b)÷a＝x
  return mk(BOX_INS, '(' + B + M + b + ')' + D + a + EQ() + c, String(xx), [lbl('まず') + B + M + b + EQ() + c + X + a + EQ() + x * a, BOX + EQ() + x * a + P + b + EQ() + xx]);
}

/* ======================= 計算のくふう ======================= */
const KUFU_INS = 'くふうして計算しなさい。';
function genEKufu(r, lv, o) {
  const t = o.t, P = op('+'), M = op(MINUS), X = op('×');
  if (lv === 1) {
    if (t === 0) {
      const base = r.pick([10, 100, 100]);
      const a = base === 10 ? r.int(1, 9) : r.int(11, 89), c = base - a, b = base === 10 ? r.int(2, 9) : r.int(11, 99);
      if (base === 100 && a % 10 === 0) retry();
      const seq = r.chance(0.5) ? [a, b, c] : [b, a, c];
      return mk(KUFU_INS, seq.join(P), String(a + b + c),
        [lbl(`たして${base}になる ${a} と ${c} を先にたして`) + '(' + a + P + c + ')' + P + b, EQ() + base + P + b, EQ() + (a + b + c)]);
    }
    const v = r.int(0, 3), n = r.int(3, 99);
    if (v === 0) return mk(KUFU_INS, 25 + X + n + X + 4, String(100 * n), [lbl('25×4＝100 を先に計算して') + '(25' + X + '4)' + X + n, EQ() + 100 + X + n, EQ() + 100 * n]);
    if (v === 1) return mk(KUFU_INS, 125 + X + n + X + 8, String(1000 * n), [lbl('125×8＝1000 を先に計算して') + '(125' + X + '8)' + X + n, EQ() + 1000 + X + n, EQ() + 1000 * n]);
    if (v === 2) { const k = r.int(2, 24); return mk(KUFU_INS, 25 + X + 4 * k, String(100 * k), [lbl(`${4 * k}＝4×${k} として`) + 25 + X + 4 + X + k, EQ() + 100 + X + k, EQ() + 100 * k]); }
    return mk(KUFU_INS, 5 + X + n + X + 2, String(10 * n), [lbl('5×2＝10 を先に計算して') + '(5' + X + '2)' + X + n, EQ() + 10 + X + n, EQ() + 10 * n]);
  }
  if (lv === 2) {
    if (t === 0) {
      const base = r.pick([10, 100, 100, 1000]), off = r.int(1, base === 10 ? 2 : 3), up = r.chance(0.4), n = up ? base + off : base - off, c = r.int(3, 29);
      const S = up ? P : M;
      return mk(KUFU_INS, n + X + c, String(n * c),
        [lbl(`${n}＝${base}${up ? '＋' : '−'}${off} として`) + '(' + base + S + off + ')' + X + c, EQ() + base + X + c + S + off + X + c, EQ() + base * c + S + off * c, EQ() + n * c]);
    }
    const base = r.pick([10, 100]), plus = r.chance(0.6), c = r.int(3, 99);
    let a, b;
    if (plus) { a = base === 10 ? r.int(1, 9) : r.int(11, 89); b = base - a; } else { b = base === 10 ? r.int(1, 9) : r.int(11, 89); a = base + b; }
    const S = plus ? P : M, left = r.chance(0.5);
    const q = left ? c + X + a + S + c + X + b : a + X + c + S + b + X + c;
    return mk(KUFU_INS, q, String(base * c),
      [lbl(`同じ数 ${c} をかけているので、まとめて`) + (left ? c + X + '(' + a + S + b + ')' : '(' + a + S + b + ')' + X + c), EQ() + (left ? c + X + base : base + X + c), EQ() + base * c]);
  }
  if (t === 0) {
    const v = r.int(0, 2), m = r.int(11, 99); if (m % 10 === 0) retry();
    const x = new Q(m, 10);
    if (v === 0) return mk(KUFU_INS, '2.5' + X + dS(x) + X + 4, dS(x.mul(10)), [lbl('2.5×4＝10 を先に計算して') + '(2.5' + X + '4)' + X + dS(x), EQ() + 10 + X + dS(x), EQ() + dS(x.mul(10))]);
    if (v === 1) return mk(KUFU_INS, '1.25' + X + dS(x) + X + 8, dS(x.mul(10)), [lbl('1.25×8＝10 を先に計算して') + '(1.25' + X + '8)' + X + dS(x), EQ() + 10 + X + dS(x), EQ() + dS(x.mul(10))]);
    const a = r.int(11, 89); if (a % 10 === 0) retry();
    const A = new Q(a, 10), B = new Q(100 - a, 10);
    return mk(KUFU_INS, dS(x) + X + dS(A) + P + dS(x) + X + dS(B), dS(x.mul(10)),
      [lbl('同じ数をかけているので、まとめて') + dS(x) + X + '(' + dS(A) + P + dS(B) + ')', EQ() + dS(x) + X + 10, EQ() + dS(x.mul(10))]);
  }
  // 分数の分配法則
  for (let i = 0; i < 40; i++) {
    const f1 = rfrac(r, 2, 9), f2 = rfrac(r, 2, 9);
    if (f1.d === f2.d) continue;
    const L = lcm(f1.d, f2.d) * r.int(1, 2);
    if (L > 48) continue;
    const plus = r.chance(0.6);
    if (!plus && f1.valueOf() <= f2.valueOf()) continue;
    const S = plus ? P : M, A = f1.mul(L), B2 = f2.mul(L), tot = plus ? A.add(B2) : A.sub(B2);
    const left = r.chance(0.5), Fr = (f) => fn(f, 'bare');
    const q = left ? L + X + '(' + Fr(f1) + S + Fr(f2) + ')' : '(' + Fr(f1) + S + Fr(f2) + ')' + X + L;
    return mk(KUFU_INS, q, elemAns(tot),
      [lbl('分配法則で、それぞれにかけて') + (left ? L + X + Fr(f1) + S + L + X + Fr(f2) : Fr(f1) + X + L + S + Fr(f2) + X + L), EQ() + Fr(A) + S + Fr(B2), EQ() + Fr(tot)]);
  }
  retry();
}

/* ======================= がい数 ======================= */
const PLACE = { 1: '一の位', 10: '十の位', 100: '百の位', 1000: '千の位', 10000: '一万の位', 100000: '十万の位', 1000000: '百万の位' };
const roundTo = (n, p) => Math.round(n / p) * p;
const digitAt = (n, p) => Math.floor(n / p) % 10;
const cutH = (d) => (d >= 5 ? '切り上げて' : '切り捨てて');
function genERound(r, lv, o) {
  const t = o.t;
  if (lv === 1) {
    if (t === 0) {
      const n = r.int(1000, 99999), p = r.pick(n >= 10000 ? [10, 100, 1000, 10000] : [10, 100, 1000]);
      if (n % p === 0 || roundTo(n, p) === 0) retry();
      const d = digitAt(n, p / 10);
      return mk(`四捨五入して、${PLACE[p]}までのがい数にしなさい。`, String(n), String(roundTo(n, p)),
        [lbl(`1つ下の${PLACE[p / 10]}の数字 ${d} を${cutH(d)}`) + roundTo(n, p)]);
    }
    const n = r.int(1000, 999999), len = String(n).length, k = r.int(1, Math.min(3, len - 2)), p = 10 ** (len - k);
    if (n % p === 0) retry();
    const d = digitAt(n, p / 10);
    return mk(`四捨五入して、上から${k}けたのがい数にしなさい。`, String(n), String(roundTo(n, p)),
      [lbl(`上から${k + 1}けためは ${PLACE[p / 10]}の ${d}。これを${cutH(d)}`) + roundTo(n, p)]);
  }
  if (lv === 2) {
    if (t === 0) {
      const p = r.pick([100, 1000]), add = r.chance(0.5);
      let a = r.int(1000, 9999), b = r.int(1000, 9999);
      if (!add && a < b) [a, b] = [b, a];
      const ra = roundTo(a, p), rb = roundTo(b, p), s = add ? ra + rb : ra - rb;
      if (a % p === 0 || b % p === 0 || s <= 0) retry();
      return mk(`四捨五入して${PLACE[p]}までのがい数にしてから、計算しなさい。`, a + op(add ? '+' : MINUS) + b, String(s),
        [lbl('がい数にして') + ra + op(add ? '+' : MINUS) + rb, EQ() + s]);
    }
    const top1 = (n) => { const p = 10 ** (String(n).length - 1); return roundTo(n, p); };
    const ins = '四捨五入して上から1けたのがい数にしてから、計算しなさい。';
    if (r.chance(0.5)) {
      const a = r.int(101, 999), b = r.int(11, 99), ra = top1(a), rb = top1(b);
      if (a === ra || b === rb) retry();
      return mk(ins, a + op('×') + b, String(ra * rb), [lbl('がい数にして') + ra + op('×') + rb, EQ() + ra * rb]);
    }
    const a = r.int(1001, 9999), b = r.int(11, 99), ra = top1(a), rb = top1(b);
    if (a === ra || b === rb || ra % rb) retry();
    return mk(ins, a + op('÷') + b, String(ra / rb), [lbl('がい数にして') + ra + op('÷') + rb, EQ() + ra / rb]);
  }
  if (t === 0) {
    if (r.chance(0.6)) {
      const m = r.int(1001, 99999); if (m % 10 === 0) retry();
      const k = r.pick([1, 2]), keep = 3 - k, rm = Math.round(m / 10 ** keep); // 1/10 → keep 2 けた落とす
      if (rm % 10 === 0) retry();
      const x = new Q(m, 1000), v = new Q(rm, 10 ** k), d = digitAt(m, 10 ** (keep - 1));
      return mk(`四捨五入して、1/${10 ** k}の位までのがい数にしなさい。`, dS(x), dS(v),
        [lbl(`1つ下の 1/${10 ** (k + 1)}の位の数字 ${d} を${cutH(d)}`) + dS(v)]);
    }
    // 上から2けた（1より小さい小数）
    const m = r.int(1001, 9999); if (m % 10 === 0) retry();
    const sh = r.pick([4, 5]), rm = Math.round(m / 100); if (rm % 10 === 0) retry();
    const x = new Q(m, 10 ** sh), v = new Q(rm, 10 ** (sh - 2)), d = digitAt(m, 10);
    return mk('四捨五入して、上から2けたのがい数にしなさい。', dS(x), dS(v), [lbl(`0でない数字から数えて3けためは ${d}。これを${cutH(d)}`) + dS(v)]);
  }
  const n = r.int(1000, 99999), p = r.pick([100, 1000]), up = r.chance(0.5);
  if (n % p === 0) retry();
  const v = up ? Math.ceil(n / p) * p : Math.floor(n / p) * p;
  return mk(`${up ? '切り上げ' : '切り捨て'}て、${PLACE[p]}までのがい数にしなさい。`, String(n), String(v),
    [lbl(`${PLACE[p]}より下の位を${up ? '切り上げて（0でなければ 1 ふやす）' : '切り捨てて（0にする）'}`) + v]);
}

/* ======================= 倍数と約数 ======================= */
const divisorsOf = (n) => { const d = []; for (let i = 1; i <= n; i++) if (n % i === 0) d.push(i); return d; };
const PRIMES = [2, 3, 5, 7, 11, 13, 17, 19];
/** すだれ算（連除法）の途中式。mode 'gcd'：全部をわる　'lcm'：2つ以上をわる */
function ladder(nums, mode) {
  const steps = [], divs = [];
  let cur = nums.slice();
  for (;;) {
    const p = PRIMES.find(q => { const c = cur.filter(x => x % q === 0).length; return mode === 'gcd' ? c === cur.length : c >= 2; });
    if (!p) break;
    divs.push(p);
    cur = cur.map(x => (x % p === 0 ? x / p : x));
    steps.push(lbl(`${p}でわって${mode === 'gcd' ? '' : '（2つ以上）'}`) + cur.join('，'));
  }
  return { steps, divs, rest: cur };
}
const GCD_INS = '最大公約数を求めなさい。', LCM_INS = '最小公倍数を求めなさい。';
const tupleH = (a) => '(' + a.join('，') + ')';
function gcdLadder(nums) {
  const L = ladder(nums, 'gcd'), g = L.divs.reduce((a, b) => a * b, 1);
  if (!L.divs.length) retry();
  return mk(GCD_INS, tupleH(nums), String(g), [...L.steps, L.divs.length > 1 ? lbl('わった数をかけて') + L.divs.join(op('×')) + EQ() + g : lbl('わった数が最大公約数') + g]);
}
function lcmLadder(nums) {
  const L = ladder(nums, 'lcm'), all = [...L.divs, ...L.rest.filter(x => x > 1)], v = all.reduce((a, b) => a * b, 1);
  if (!L.divs.length || v !== nums.reduce((a, b) => lcm(a, b), 1)) retry();
  return mk(LCM_INS, tupleH(nums), String(v), [...L.steps, lbl('わった数と残った数をかけて') + all.join(op('×')) + EQ() + v]);
}
function genEMultiple(r, lv, o) {
  const t = o.t;
  if (lv === 1) {
    if (t === 0) {
      const a = r.int(2, 12), b = r.int(2, 12); if (a === b) retry();
      const L = lcm(a, b), B = Math.max(a, b), A = Math.min(a, b); if (L > 72 || L === B) retry();
      const ms = []; for (let x = B; x <= L; x += B) ms.push(x);
      return mk(LCM_INS, tupleH([a, b]), String(L), [lbl(`大きい方の ${B} の倍数`) + ms.join('，'), lbl(`このうち ${A} でもわり切れる、いちばん小さい数`) + L]);
    }
    const g = r.int(2, 9), a0 = r.int(1, 9), b0 = r.int(1, 9);
    if (a0 === b0 || gcd(a0, b0) !== 1 || g * Math.max(a0, b0) > 60) retry();
    const a = g * a0, b = g * b0;
    return mk(GCD_INS, tupleH([a, b]), String(g), [lbl(`${a}の約数`) + divisorsOf(a).join('，'), lbl(`${b}の約数`) + divisorsOf(b).join('，'), lbl('共通の約数で、いちばん大きい数') + g]);
  }
  if (lv === 2) {
    if (t === 0) {
      const n = r.int(8, 72), ds = divisorsOf(n); if (ds.length < 4) retry();
      const pairs = ds.filter(d => d * d <= n).map(d => d + op('×') + n / d);
      return mk('約数をすべて書きなさい。', String(n), ds.join(SEP()), [lbl(`かけて ${n} になる2つの数の組`) + pairs.join('，'), lbl('小さい順に') + ds.join('，')], 'set');
    }
    if (t === 1) {
      const g = r.pick([4, 6, 8, 9, 10, 12, 12, 15, 16, 18]), a0 = r.int(1, 7), b0 = r.int(1, 7);
      if (a0 === b0 || gcd(a0, b0) !== 1 || g * Math.max(a0, b0) > 96) retry();
      const ds = divisorsOf(g);
      return mk('公約数をすべて書きなさい。', tupleH([g * a0, g * b0]), ds.join(SEP()), [lbl('最大公約数は') + g, lbl(`公約数は ${g} の約数`) + ds.join('，')], 'set');
    }
    const a = r.int(2, 12), b = r.int(2, 12); if (a === b) retry();
    const L = lcm(a, b); if (L > 60 || L === Math.max(a, b)) retry();
    return mk('公倍数を小さい順に3つ書きなさい。', tupleH([a, b]), [L, 2 * L, 3 * L].join(SEP()),
      [lbl('最小公倍数は') + L, lbl(`公倍数は ${L} の倍数`) + [L, 2 * L, 3 * L].join('，')], 'nums');
  }
  if (t === 0) {
    const ns = [r.int(2, 15), r.int(2, 15), r.int(2, 15)];
    if (new Set(ns).size < 3) retry();
    const L = ns.reduce((a, b) => lcm(a, b), 1); if (L > 180 || ns.includes(L)) retry();
    return lcmLadder(ns);
  }
  if (t === 1) {
    const g = r.int(2, 12), m = [r.int(1, 9), r.int(1, 9), r.int(1, 9)];
    if (new Set(m).size < 3 || m.reduce((a, b) => gcd(a, b)) !== 1 || g * Math.max(...m) > 150) retry();
    return gcdLadder(m.map(x => x * g));
  }
  const g = r.int(6, 30), a0 = r.int(2, 9), b0 = r.int(2, 9);
  if (a0 === b0 || gcd(a0, b0) !== 1 || g * Math.max(a0, b0) > 200) retry();
  return r.chance(0.5) ? gcdLadder([g * a0, g * b0]) : lcmLadder([g * a0, g * b0]);
}

/* ======================= 分数のしくみ ======================= */
function genEFracBasic(r, lv, o) {
  const t = o.t, Fr = (v) => fn(v, 'bare');
  if (lv === 1) {
    if (t === 2) return genFracDrill(r, 2, { cfg: { kind: 1 } });
    const d = r.int(2, 9), w = r.int(1, 5), m = numer(r, d), n = w * d + m, v = new Q(n, d);
    if (t === 0) return mk('帯分数になおしなさい。', Fr(v), mixedH(v), [lbl(`${n}÷${d}＝${w} あまり ${m} なので`) + mixedH(v)], 'mix');
    return mk('仮分数になおしなさい。', mixedH(v), Fr(v), [lbl(`分子は ${d}×${w}＋${m}＝${n} なので`) + Fr(v)], 'impf');
  }
  if (lv === 2) {
    if (t === 0) return genFracDrill(r, 2, { cfg: { kind: 2, cnt: 2 } });
    if (t === 1) {
      const a = r.int(1, 20), b = r.int(2, 12); if (a % b === 0) retry();
      const v = new Q(a, b), raw = H.frac(a, b);
      return mk('わり算の商を分数で表しなさい。', a + op('÷') + b, elemAns(v), [lbl('○÷□＝□分の○') + raw, v.d !== b ? lbl('約分して') + Fr(v) : ''], 'fr');
    }
    if (t === 2) {
      const d = r.pick([2, 4, 5, 8, 10, 20, 25, 50]), n = numer(r, d, 1, d < 10 ? 2 * d - 1 : d - 1), v = new Q(n, d);
      if (v.isInt) retry();
      return mk('分数を小数で表しなさい。', Fr(v), dS(v), [lbl('分子÷分母') + n + op('÷') + d + EQ() + dS(v)], 'dec');
    }
    const k = r.pick([1, 2, 2]), m = r.int(1, k === 1 ? 29 : 299); if (m % 10 === 0) retry();
    const v = new Q(m, 10 ** k);
    return mk('小数を分数で表しなさい。', dS(v), elemAns(v), [lbl(`${k === 1 ? '0.1' : '0.01'}が ${m} こ分なので`) + H.frac(m, 10 ** k), v.d !== 10 ** k ? lbl('約分して') + Fr(v) : ''], 'fr');
  }
  if (t === 1) return genFracDrill(r, 3, { cfg: { kind: 2, cnt: 3 } });
  const ins = '逆数を求めなさい。', v = r.int(0, 3);
  if (v === 0) { const f = rfrac(r, 2, 12), iv = new Q(f.d, f.n); return mk(ins, Fr(f), elemAns(iv), [lbl('分母と分子を入れかえて') + Fr(iv)], 'fr'); }
  if (v === 1) { const n = r.int(2, 15); return mk(ins, String(n), Fr(new Q(1, n)), [lbl(`${n}＝${n}/1 と考えて、分母と分子を入れかえて`) + H.frac(1, n)], 'fr'); }
  if (v === 2) {
    const m = r.int(1, 19); if (m % 10 === 0) retry();
    const x = new Q(m, 10), iv = new Q(10, m);
    return mk(ins, dS(x), elemAns(iv), [lbl('分数になおして') + H.frac(m, 10) + (x.d !== 10 ? EQ() + Fr(x) : ''), lbl('分母と分子を入れかえて') + Fr(iv)], 'fr');
  }
  const x = rmix(r, 2, 9, 3), iv = new Q(x.d, x.n);
  return mk(ins, mixedH(x), Fr(iv), [lbl('仮分数になおして') + Fr(x), lbl('分母と分子を入れかえて') + Fr(iv)], 'fr');
}

/* ======================= 比 ======================= */
const RATIO_INS = '比を簡単にしなさい。';
const ratH = (a, b) => `${a}${CO()}${b}`;
function simplifyLines(A, B, pre) {
  const g = gcd(A, B), out = [pre];
  if (g > 1) out.push(lbl(`両方を ${g} でわって`) + ratH(A / g, B / g));
  return { a: ratH(A / g, B / g), steps: out, g };
}
function genERatio(r, lv, o) {
  const t = o.t;
  if (lv === 1) {
    if (t === 0) {
      const a = r.int(1, 9), b = r.int(1, 9), g = r.int(2, 12);
      if (a === b || gcd(a, b) !== 1) retry();
      return mk(RATIO_INS, ratH(a * g, b * g), ratH(a, b), [lbl(`両方を最大公約数 ${g} でわって`) + (a * g) + op('÷') + g + CO() + (b * g) + op('÷') + g, EQ() + ratH(a, b)], 'ratio');
    }
    const a = r.int(1, 20), b = r.int(2, 20); if (a === b) retry();
    const v = new Q(a, b);
    return mk('比の値を求めなさい。', ratH(a, b), elemAns(v), [lbl(`a：b の比の値は a÷b なので`) + a + op('÷') + b + EQ() + fn(v, 'bare')]);
  }
  if (lv === 2) {
    if (t === 0) {
      const k = r.pick([1, 1, 2]), a = new Q(r.int(1, 99), 10 ** k), b = new Q(r.int(1, 99), 10);
      if (a.isInt && b.isInt) retry();
      const p = 10 ** Math.max(decK(a), decK(b)), A = a.mul(p).n, B = b.mul(p).n;
      if (A === B) retry();
      const s = simplifyLines(A, B, lbl(`両方を ${p} 倍して整数にすると`) + ratH(A, B));
      const [x, y] = r.chance(0.5) ? [a, b] : [b, a];
      if (x !== a) { const s2 = simplifyLines(B, A, lbl(`両方を ${p} 倍して整数にすると`) + ratH(B, A)); return mk(RATIO_INS, ratH(dS(x), dS(y)), s2.a, s2.steps, 'ratio'); }
      return mk(RATIO_INS, ratH(dS(x), dS(y)), s.a, s.steps, 'ratio');
    }
    const f1 = r.chance(0.2) ? new Q(r.int(1, 5)) : rfrac(r, 2, 9), f2 = rfrac(r, 2, 9);
    if (f1.eq(f2)) retry();
    const L = lcm(f1.d, f2.d), A = f1.mul(L).n, B = f2.mul(L).n;
    const s = simplifyLines(A, B, lbl(`両方に分母の最小公倍数 ${L} をかけて`) + ratH(A, B));
    return mk(RATIO_INS, ratH(fn(f1, 'bare'), fn(f2, 'bare')), s.a, s.steps, 'ratio');
  }
  if (t === 0) {
    const a = r.int(1, 12), b = r.int(1, 12), k = r.int(2, 9);
    if (a === b) retry();
    const small = [a, b], big = [a * k, b * k];
    const pairs = r.chance(0.5) ? [small, big] : [big, small];
    const side = r.int(0, 1), pos = r.int(0, 1); // x を置く比と位置
    const known = pairs[1 - side], other = pairs[side], j = 1 - pos;
    const x = H.v('x'), show = (p, s) => (s === side ? (pos === 0 ? ratH(x, p[1]) : ratH(p[0], x)) : ratH(p[0], p[1]));
    const q = show(pairs[0], 0) + EQ() + show(pairs[1], 1);
    const mul = other[j] > known[j];
    const f = mul ? other[j] / known[j] : known[j] / other[j];
    const why = mul ? `${known[j]}×${f}＝${other[j]} なので` : `${known[j]}÷${f}＝${other[j]} なので`;
    return mk('x にあてはまる数を求めなさい。', q, String(other[pos]),
      [lbl(why) + x + EQ() + known[pos] + op(mul ? '×' : '÷') + f + EQ() + other[pos]]);
  }
  const m = r.int(1, 19); if (m % 10 === 0) retry();
  const a = new Q(m, 10), f2 = rfrac(r, 2, 9);
  if (a.eq(f2)) retry();
  const L = lcm(a.d, f2.d), A = a.mul(L).n, B = f2.mul(L).n;
  const s = simplifyLines(A, B, lbl(`両方に ${L} をかけて`) + ratH(A, B));
  return mk(RATIO_INS, ratH(dS(a), fn(f2, 'bare')), s.a, [lbl('小数を分数になおして') + ratH(fn(a, 'bare'), fn(f2, 'bare')), ...s.steps], 'ratio');
}

/* ======================= 小数のわり算（あまり・四捨五入） ======================= */
const remA = (q, m) => `${q} あまり ${m}`;
function genEDecRem(r, lv, o) {
  const t = o.t, D = op('÷'), X = op('×'), P = op('+');
  if (lv === 1) {
    const m = r.int(11, 999), d = r.int(2, 9); if (m % 10 === 0) retry();
    const A = new Q(m, 10);
    if (t === 0) {
      const q = Math.floor(m / 10 / d); if (q < 1) retry();
      const rem = A.sub(q * d);
      return mk('商は一の位まで求めて、あまりも出しなさい。', dS(A) + D + d, remA(q, dS(rem)),
        [lbl('商を一の位まで立てて') + d + X + q + EQ() + d * q, lbl('あまり') + dS(A) + op(MINUS) + d * q + EQ() + dS(rem), lbl('たしかめ') + d + X + q + P + dS(rem) + EQ() + dS(A)], 'rem');
    }
    const qn = Math.floor(m / d); if (qn < 1 || qn % 10 === 0 || m % d === 0) retry();
    const q = new Q(qn, 10), rem = new Q(m - qn * d, 10);
    return mk('商は1/10の位まで求めて、あまりも出しなさい。', dS(A) + D + d, remA(dS(q), dS(rem)),
      [lbl('商を1/10の位まで立てて') + d + X + dS(q) + EQ() + dS(q.mul(d)), lbl('あまり') + dS(A) + op(MINUS) + dS(q.mul(d)) + EQ() + dS(rem), lbl('たしかめ') + d + X + dS(q) + P + dS(rem) + EQ() + dS(A)], 'rem');
  }
  if (lv === 2) {
    const b = r.int(11, 99); if (b % 10 === 0) retry();
    const B = new Q(b, 10);
    const A = t === 0 ? (() => { const m = r.int(21, 999); return m % 10 ? new Q(m, 10) : retry(); })() : new Q(r.int(2, 99));
    const m = A.mul(10).n, q = Math.floor(m / b), rm = m - q * b;
    if (q < 1 || rm === 0) retry();
    const rem = new Q(rm, 10);
    return mk('商は整数で求めて、あまりも出しなさい。', dS(A) + D + dS(B), remA(q, dS(rem)),
      [lbl('両方を10倍して') + m + D + b + EQ() + remA(q, rm), lbl('あまりの小数点は、わられる数のもとの小数点にそろえて') + dS(rem), lbl('たしかめ') + dS(B) + X + q + P + dS(rem) + EQ() + dS(A)], 'rem');
  }
  // 商を四捨五入
  const pickAB = () => {
    const v = r.int(0, 2);
    if (v === 0) return [new Q(r.int(10, 99)), new Q(r.pick([3, 6, 7, 9, 11, 12, 13]))];
    if (v === 1) { const m = r.int(11, 999); return [m % 10 ? new Q(m, 10) : retry(), new Q(r.pick([3, 6, 7, 9, 12]))]; }
    const m = r.int(11, 99), b = r.int(11, 99); if (m % 10 === 0 || b % 10 === 0) retry();
    return [new Q(m, 10), new Q(b, 10)];
  };
  const [A, B] = pickAB(), v = A.div(B);
  if (finDec(v) && decK(v) <= 2) retry();
  const qh = `${dS(A)}${D}${dS(B)}`;
  if (t === 0) {
    const q2 = Math.floor(v.mul(100).valueOf() + 1e-9), d = q2 % 10, a10 = Math.floor(q2 / 10) + (d >= 5 ? 1 : 0);
    if (a10 % 10 === 0 || q2 < 10) retry();
    return mk('商を四捨五入して、1/10の位まで求めなさい。', qh, dS(new Q(a10, 10)),
      [lbl('1/100の位まで計算すると') + dS(new Q(q2, 100)) + '…', lbl(`1/100の位の ${d} を${cutH(d)}`) + dS(new Q(a10, 10))]);
  }
  let e = 0; while (v.valueOf() >= 10 ** (e + 1)) e++; while (v.valueOf() < 10 ** e) e--;
  const s3 = Math.floor(v.valueOf() * 10 ** (2 - e) + 1e-9), d = s3 % 10, s2 = Math.floor(s3 / 10) + (d >= 5 ? 1 : 0);
  if (s2 % 10 === 0) retry();
  const sc = (k, p) => (p >= 0 ? new Q(k * 10 ** p) : new Q(k, 10 ** -p));
  return mk('商を四捨五入して、上から2けたのがい数で求めなさい。', qh, dS(sc(s2, e - 1)),
    [lbl('上から3けためまで計算すると') + dS(sc(s3, e - 2)) + '…', lbl(`3けためを${cutH(d)}`) + dS(sc(s2, e - 1))]);
}

/* ======================= 整数の計算（数を先生が決める） ======================= */
const FX_RANGE = [[1, 9], [10, 99], [100, 999], [1000, 9999]];
/** ビットの選択を、選んだ番号の一覧に */
const fxBits = (m, n) => [...Array(n).keys()].filter(b => (m >> b) & 1);
/** くり上がり・くり下がりの回数。かけ算（1けたをかける）は、いちばん上の位の答えはそのまま書くので数えない */
function fxCarries(a, b, kind) {
  const x = String(a), y = String(b);
  let c = 0, n = 0;
  if (kind === 'mul') { for (let i = x.length - 1; i >= 1; i--) { c = Math.floor((+x[i] * b + c) / 10); if (c) n++; } return n; }
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const da = +(x[x.length - 1 - i] || 0), db = +(y[y.length - 1 - i] || 0);
    if (kind === 'add') { c = Math.floor((da + db + c) / 10); if (c) n++; }
    else { c = da - c < db ? 1 : 0; n += c; }
  }
  return n;
}
function genEFix(r, lv, o) {
  const c = o.cfg;
  const ops = fxBits(c.ops, 4), las = fxBits(c.left, 4), lbs = fxBits(c.right, 3);
  const dans = fxBits(c.dan, 9).map(b => b + 1), cys = fxBits(c.carry, 3), rems = fxBits(c.rem, 2);
  if (!ops.length || !las.length || !lbs.length) retry();
  const rng = (k) => r.int(...FX_RANGE[k]);
  const cyOk = (n) => cys.includes(Math.min(n, 2));
  for (let at = 0; at < 200; at++) {
    const opi = r.pick(ops), la = r.pick(las), lb = r.pick(lbs);
    const useDan = (opi >= 2) && lb === 0 && dans.length;
    const B = useDan ? r.pick(dans) : lb === 0 ? r.int(2, 9) : rng(lb); // 1けたの右の数は、段を選ばないときは 2〜9
    let A, rem = false;
    if (opi === 0) { A = rng(la); if (!cyOk(fxCarries(A, B, 'add'))) continue; }
    else if (opi === 1) { A = rng(la); if (A <= B || !cyOk(fxCarries(A, B, 'sub'))) continue; }
    else if (opi === 2) { A = rng(la); if (lb === 0 && !cyOk(fxCarries(A, B, 'mul'))) continue; }
    else {
      if (B < 2 && !useDan) continue;
      rem = rems.length ? r.pick(rems) === 1 : false;
      if (rem) { A = rng(la); if (A <= B || A % B === 0) continue; }
      else {
        const [lo, hi] = FX_RANGE[la], qlo = Math.max(Math.ceil(lo / B), hi / B >= 2 ? 2 : 1), qhi = Math.floor(hi / B);
        if (qlo > qhi) continue;
        A = B * r.int(qlo, qhi);
      }
    }
    return fxProblem(A, B, opi, rem, !!c.hs);
  }
  retry();
}
function fxProblem(A, B, opi, rem, hs) {
  const sym = ['+', MINUS, '×', '÷'][opi], qe = A + op(sym) + B;
  const ans = [A + B, A - B, A * B, Math.floor(A / B)][opi], m = A % B;
  const a = rem ? `${ans} あまり ${m}` : String(ans), form = rem ? 'rem' : 'elem';
  const ins = (hs ? '筆算で計算しなさい。' : INS) + (rem ? '商は整数で求め、あまりも出しなさい。' : '');
  if (hs) {
    const X = dn(A), Y = dn(B);
    let q, st, how;
    if (opi < 2) { q = hsAddSub(X, Y, opi ? -1 : 1, false).html; st = hsAddSub(X, Y, opi ? -1 : 1, true).html; how = hsAddSubDt(X, Y, opi ? -1 : 1); }
    else if (opi === 2) { q = hsMul(X, Y, false); st = hsMul(X, Y, true); how = hsMulDt(X, Y); }
    else { const res = hsDiv(X, Y, rem); q = hsDivQ(X, Y, 0, res); st = res.html; how = hsDivDt(res); }
    const steps = [lbl('筆算') + st, ...how];
    if (opi === 3) steps.push(lbl('たしかめ') + B + op('×') + ans + (m ? op('+') + m : '') + op('=') + A);
    return { ...mk(ins, q, a, steps, form), qe };
  }
  const steps = [];
  if (opi < 2 && A >= 10 && B >= 10 && B % 10) { const bt = B - (B % 10), P = opi ? op(MINUS) : op('+'); steps.push(lbl(`${opi ? 'ひく' : 'たす'}数を分けて`) + A + P + bt + P + (B % 10), op('=') + (opi ? A - bt : A + bt) + P + (B % 10)); }
  else if (opi === 0 && A < 10 && B < 10 && A + B > 10) { const k = 10 - A; steps.push(lbl('10のまとまりをつくって') + A + op('+') + k + op('+') + (B - k), op('=') + 10 + op('+') + (B - k)); }
  else if (opi === 2 && A >= 10 && B < 10) {
    const parts = String(A).split('').map((d, i, s) => +d * 10 ** (s.length - 1 - i)).filter(Boolean);
    if (parts.length > 1) steps.push(lbl('位ごとに分けてかけて') + parts.map(x => x + op('×') + B).join(op('+')), op('=') + parts.map(x => x * B).join(op('+')));
  } else if (opi === 3) steps.push(lbl('たしかめ') + B + op('×') + ans + (m ? op('+') + m : '') + op('=') + A);
  return mk(ins, qe, a, steps, form);
}

/* ======================= 単元一覧 ======================= */
const ELEM2_UNITS = [
  { id: '0M', g: G_ELEM, name: '10倍・1/10と大きな数', gen: genEPlace, form: 'elem',
    types: { 1: ['10倍・100倍・1000倍', '10・100・1000でわる'], 2: ['小数点の移り方（×10・100・1000）', '小数点の移り方（÷10・100・1000）', '何万・何億のたし算・ひき算'], 3: ['何万・何億のかけ算・わり算', '0.1倍・0.01倍と小数点', '億と万がまじった計算'] } },
  { id: '0N', g: G_ELEM, name: '□にあてはまる数', gen: genEBox, form: 'elem',
    types: { 1: ['たし算の□', 'ひき算の□'], 2: ['かけ算の□', 'わり算の□', '小数の□'], 3: ['分数の□', '2回計算する□'] } },
  { id: '0O', g: G_ELEM, name: '計算のくふう', gen: genEKufu, form: 'elem',
    types: { 1: ['10・100をつくってたす', '25×4・125×8を使う'], 2: ['98×7＝(100−2)×7', '同じ数をかけている式をまとめる'], 3: ['小数の計算のくふう', '分数の計算のくふう（分配法則）'] } },
  { id: '0P', g: G_ELEM, name: 'がい数', gen: genERound, form: 'elem',
    types: { 1: ['四捨五入（○の位まで）', '四捨五入（上から○けた）'], 2: ['がい数で和・差を見積もる', 'がい数で積・商を見積もる'], 3: ['小数の四捨五入', '切り上げ・切り捨て'] } },
  { id: '0Q', g: G_ELEM, name: '倍数と約数', gen: genEMultiple, form: 'elem',
    types: { 1: ['最小公倍数', '最大公約数'], 2: ['約数をすべて', '公約数をすべて', '公倍数を3つ'], 3: ['3つの数の最小公倍数', '3つの数の最大公約数', '大きな数（すだれ算）'] } },
  { id: '0R', g: G_ELEM, name: '分数のしくみ', gen: genEFracBasic, form: 'elem',
    types: { 1: ['仮分数を帯分数に', '帯分数を仮分数に', '約分'], 2: ['通分', 'わり算の商を分数で', '分数を小数に', '小数を分数に'], 3: ['逆数', '3つの分数の通分'] } },
  { id: '0S', g: G_ELEM, name: '比', gen: genERatio, form: 'ratio',
    types: { 1: ['比を簡単にする', '比の値'], 2: ['小数の比を簡単にする', '分数の比を簡単にする'], 3: ['等しい比の x', '小数と分数の比'] } },
  { id: '0T', g: G_ELEM, name: '小数のわり算（あまり・四捨五入）', gen: genEDecRem, form: 'rem',
    types: { 1: ['商は一の位まで・あまり', '商は1/10の位まで・あまり'], 2: ['小数÷小数（あまり）', '整数÷小数（あまり）'], 3: ['商を1/10の位まで四捨五入', '商を上から2けたに四捨五入'] } },
  { id: '0U', g: G_ELEM, name: '整数の計算（数を決める）', gen: genEFix, form: 'elem', drill: true,
    desc: '演算・けた数・何の段か・くり上がりなどを先生が決めて、苦手な1点だけを集中して練習',
    types: { 1: ['—'], 2: ['—'], 3: ['—'] },
    opts: [
      { key: 'ops', label: '演算', kind: 'multi', choices: ['＋', '−', '×', '÷'], def: 0b0001 },
      { key: 'left', label: '左の数のけた', kind: 'multi', choices: ['1けた', '2けた', '3けた', '4けた'], def: 0b0010 },
      { key: 'right', label: '右の数のけた', kind: 'multi', choices: ['1けた', '2けた', '3けた'], def: 0b001 },
      { key: 'dan', label: 'かける数・わる数', kind: 'multi', choices: ['1', '2', '3', '4', '5', '6', '7', '8', '9'], def: 0b111111110, w: 2, hint: '右の数が1けたのかけ算・わり算で使います（例：7だけ → 7の段）' },
      { key: 'carry', label: 'くり上がり・くり下がり', kind: 'multi', choices: ['なし', '1回', '2回以上'], def: 0b111, hint: 'たし算・ひき算と、1けたをかけるかけ算で使います' },
      { key: 'rem', label: 'わり算', kind: 'multi', choices: ['わり切れる', 'あまりあり'], def: 0b01 },
      { key: 'hs', label: '筆算の形で出す', kind: 'bool', def: 0, hint: '補助線（方眼）つき' },
    ] },
];
for (const u of ELEM2_UNITS) { u.idx = UNITS.length; UNITS.push(u); UNIT_BY_ID[u.id] = u; }
