'use strict';
/* =========================================================
 *  中学の「数と式」の土台
 *    中1 数の大小と絶対値（1F）・文字を使った式の表し方（1G） / 中3 平方根の意味（3G）
 *  不等号は、画面でも採点用のテキストでも全角（＜ ＞ ≦ ≧）で書く（HTML のタグとまぎれないように）
 * ========================================================= */
const bP = (ins, q, a, steps, form, o = {}) => ({ ins, q, a, steps: steps.filter(Boolean), form, ...o });
/** 文の問題 */
const bQ = (t) => `<span class="wq">${t.replace(/<\/i>(?=(km|cm|kg|m)(?![a-z]))/g, '</i> ')}</span>`; // 「a km」のように、文字と単位の間をあける
const LT = '＜', GT = '＞';
/** 不等号を書きこむわく */
const BX = () => (TXT ? ' □ ' : ' <span class="bbx">□</span> ');
const nH = (v, dec) => fn(v, 'bare', dec);
/** 大小を比べる数：v＝値、h＝表示 */
const nItem = (x, dec = false) => ({ v: +Q.of(x), h: nH(x, dec), q: Q.of(x), dec });
const byV = (a, b) => a.v - b.v;
const distinct = (l) => l.every((x, i) => l.every((y, j) => i === j || Math.abs(x.v - y.v) > 1e-9));
const ordH = (l) => l.map(x => x.h).join(op(LT));
const comma = (l) => l.join('，');

/* ======================= 中1：数の大小と絶対値 ======================= */
/** 数直線。d＝1目もりを何等分するか、pts＝[[名前, 値], ...]。数字は目もりの下、点の名前は上に書く */
function numLine(pts, d, lo, hi) {
  if (TXT) return '';
  const W = 200, u = (W - 16) / (hi - lo), X = (v) => +(8 + (v - lo) * u).toFixed(2), y = 18;
  let s = `<path class="nx" d="M1 ${y}H${W - 1}"/><path class="nh" d="M${W + 3} ${y}l-6 -2.6v5.2z"/>`;
  for (let k = lo * d; k <= hi * d; k++) {
    const v = k / d, big = Number.isInteger(v);
    s += `<path class="nx${v === 0 ? ' n0' : ''}" d="M${X(v)} ${y - (big ? 4 : 2.4)}V${y + (big ? 4 : 2.4)}"/>`;
    if (big && (d > 1 || v % 5 === 0)) s += `<text class="nt" x="${X(v)}" y="${y + 13.5}" text-anchor="middle">${gN(v)}</text>`;
  }
  for (const [n, v] of pts) s += `<circle class="np" cx="${X(v)}" cy="${y}" r="2.5"/><text class="nn" x="${X(v)}" y="${y - 7}" text-anchor="middle">${n}</text>`;
  return `<svg class="nline" viewBox="0 0 ${W + 4} 33" role="img" aria-label="数直線">${s}</svg>`;
}
/** 反対の性質：[数の範囲, 刻み, 正の側, 負の側, 単位]。□ に数が入る */
const OPPO = [
  [2, 12, 1, '0℃より □℃高い温度', '0℃より □℃低い温度', '℃'], [2, 20, 1, '東へ □m 進むこと', '西へ □m 進むこと', 'm'],
  [100, 900, 100, '□円の利益', '□円の損失', '円'], [100, 900, 50, '□円の収入', '□円の支出', '円'],
  [2, 9, 1, '□kg の増加', '□kg の減少', 'kg'], [10, 60, 5, '今から □分後', '今から □分前', '分'],
  [2, 15, 1, '平均点より □点高い', '平均点より □点低い', '点'], [100, 900, 100, '海面より □m 高い', '海面より □m 低い', 'm'],
  [2, 9, 1, '目標より □個多い', '目標より □個少ない', '個'], [2, 20, 1, '北へ □m 進むこと', '南へ □m 進むこと', 'm'],
];
const INS_CMP = '□にあてはまる不等号（＜ か ＞）を書きなさい。';
const INS_ORD = '小さい順に並べて、不等号を使って表しなさい。';
const cmpWhy = (a, b) => (a.v > 0 && b.v > 0 ? '正の数は、絶対値が大きいほど大きい' : a.v < 0 && b.v < 0 ? '負の数は、絶対値が大きいほど小さい' : '（負の数）＜ 0 ＜（正の数）');
/** 大小の答え：a □ b */
const cmpP = (a, b, steps) => bP(INS_CMP, a.h + BX() + b.h, a.v < b.v ? LT : GT, [...steps, lbl('だから') + a.h + op(a.v < b.v ? LT : GT) + b.h], 'ineq');
/** 小数・分数をまぜた数（絶対値 3 くらいまで） */
function mixNum(r, neg) {
  const s = neg === undefined ? (r.chance(0.6) ? -1 : 1) : neg ? -1 : 1, k = r.int(0, 2);
  if (k === 0) return nItem(new Q(s * r.int(1, 3)));
  if (k === 1) { const n = r.int(1, 29); if (n % 10 === 0) retry(); return nItem(new Q(s * n, 10), true); }
  const d = r.pick([2, 3, 4, 5]), n = r.int(1, 2 * d + 1); if (gcd(n, d) !== 1) retry();
  return nItem(new Q(s * n, d));
}
/** 分数を小数にして比べる行（わり切れないときは、およその値） */
const toDec = (x) => { if (x.q.isInt || x.dec) return ''; const t = new Q(1000, 1).mul(x.q); return x.h + op('=') + (t.isInt ? '' : '約') + (t.isInt ? nH(x.q, true) : (x.v < 0 ? MINUS : '') + Math.abs(x.v).toFixed(2)); };
const intsIn = (lo, hi) => { const l = []; for (let i = lo; i <= hi; i++) l.push(i); return l; };
const listH = (l) => l.map(gN).join(TXT ? ',' : '，');

function genNumLine(r, lv, o) {
  const t = o.t;
  if (lv === 1) {
    if (t === 0) {
      const [lo, hi, st, pos, neg, u] = r.pick(OPPO), a = r.int(lo / st, hi / st) * st, b = r.int(lo / st, hi / st) * st, flip = r.chance(0.25);
      if (a === b) retry();
      const w = [pos, neg].map((x, i) => x.replace('□', i ? b : a)), g = flip ? 1 : 0, A = [`＋${a}${u}`, `${MINUS}${b}${u}`], n = flip ? a : -b;
      return bP('', bQ(`「${w[g]}」を ${A[g]} と表すとき、「${w[1 - g]}」はどのように表せますか。`), TXT ? String(n).replace('-', MINUS) : A[1 - g],
        [lbl('反対の意味だから') + (flip ? '符号は ＋' : `符号は ${MINUS}`), lbl('数はそのまま') + (flip ? a : b) + u], 'u-num',
        { mis: [{ a: String(-n), msg: '反対の性質をもつ量は、反対の符号で表します。' }], gr: true });
    }
    if (t === 1) {
      const a = r.int(-6, -1), b = r.int(-6, 6); if (Math.abs(a - b) < 2 || b === 0) retry();
      const f = r.chance(0.5), A = f ? a : b, B = f ? b : a, side = (v) => `0 から${v < 0 ? '左' : '右'}へ ${Math.abs(v)} 目もり`;
      return bP('点 A、B が表す数を答えなさい。', numLine([['A', A], ['B', B]], 1, -7, 7), [['A', A], ['B', B]].map(([n, v]) => `${n}${op('=')}${gN(v)}`).join('，'),
        [lbl('点 A は') + ja(side(A)), lbl('点 B は') + ja(side(B)), lbl('0 より左は負の数') + `A ${ja('の符号は')} ${A < 0 ? MINUS : '+'}`], 'num', { nl: true, gr: true, gk: `${A},${B}` });
    }
    if (t === 2) {
      const dec = r.chance(0.25), x = dec ? new Q(r.nz(1, 99), 10) : new Q(r.nz(1, 30)); if (dec && x.isInt) retry();
      return bP('絶対値を答えなさい。', nH(x, dec), nH(x.abs(), dec), [lbl('0 からの距離は') + nH(x.abs(), dec)], 'num',
        { mis: x.n < 0 ? [{ a: nH(x, dec), msg: '絶対値は 0 からの距離なので、符号をとった数になります。' }] : [] });
    }
    const k = r.int(0, 5), p = r.int(1, 15), q = r.int(1, 15); if (p === q) retry();
    const [a, b] = (k < 3 ? [-p, -q] : k === 3 ? [-p, q] : k === 4 ? [p, -q] : r.chance(0.5) ? [0, -q] : [-p, 0]).map(v => nItem(v));
    return cmpP(a, b, [a.v < 0 && b.v < 0 ? lbl('絶対値は') + `${-a.v} ${ja('と')} ${-b.v}` : '', dh(cmpWhy(a, b)), lbl('数直線で右にある方が大きい') + (a.v < b.v ? b.h : a.h)]);
  }
  if (lv === 2) {
    if (t === 0) {
      const a = r.int(-6, -1), b = r.int(-6, 6); if (Math.abs(a - b) < 2 || (a % 2 === 0 && b % 2 === 0) || b === 0) retry();
      const f = r.chance(0.5), A = new Q(f ? a : b, 2), B = new Q(f ? b : a, 2);
      return bP('点 A、B が表す数を答えなさい。', numLine([['A', +A], ['B', +B]], 2, -4, 4), `A${op('=')}${nH(A, true)}，B${op('=')}${nH(B, true)}`,
        [lbl('1を2等分しているので、1目もりは') + '0.5', lbl('点 A は') + ja(`0 から${A.n < 0 ? '左' : '右'}へ ${Math.abs(+A * 2)} 目もり`), lbl('点 B は') + ja(`0 から${B.n < 0 ? '左' : '右'}へ ${Math.abs(+B * 2)} 目もり`)], 'num', { nl: true, gr: true, gk: `${A.n}/${A.d},${B.n}/${B.d}` });
    }
    if (t === 1) {
      const k = r.int(0, 3), dec = k === 2, x = k < 2 ? new Q(r.int(1, 20)) : dec ? new Q(r.int(1, 60), 10) : new Q(r.int(1, 7), r.pick([2, 3, 4, 5])); if (k > 1 && x.isInt) retry();
      const h = nH(x, dec);
      return bP('', bQ(`絶対値が ${h} になる数をすべて答えなさい。`), TXT ? `±${h}` : `+${h} ${ja('と')} ${MINUS}${h}`,
        [lbl('0 からの距離が') + h, lbl('0 の右と左に1つずつあるので') + ja('2つ')], 'num', { mis: [{ a: h, msg: '0 の左にも、同じ距離の数がもう1つあります。' }], gr: true });
    }
    if (t === 2) {
      const l = [r.nz(1, 12), r.nz(1, 12), r.chance(0.25) ? 0 : -r.int(1, 12)].map(v => nItem(v)); r.shuffle(l);
      if (!distinct(l) || l.filter(x => x.v < 0).length < 1 || l.every((x, i) => !i || l[i - 1].v < x.v)) retry();
      const s = [...l].sort(byV), ng = s.filter(x => x.v < 0), ps = s.filter(x => x.v >= 0);
      return bP(INS_ORD, comma(l.map(x => x.h)), ordH(s), [lbl('負の数を小さい順に') + comma(ng.map(x => x.h)), ps.length ? lbl('0 と正の数を小さい順に') + comma(ps.map(x => x.h)) : lbl('負の数は、絶対値が大きいほど小さい') + ja('符号に注意')], 'order');
    }
    const a = nItem(-r.int(2, 15)), b = nItem(r.nz(1, 15)); if (Math.abs(a.v) === Math.abs(b.v)) retry();
    const [p, q] = r.chance(0.5) ? [a, b] : [b, a], w = Math.abs(p.v) > Math.abs(q.v) ? p : q;
    return bP('絶対値が大きい方の数を答えなさい。', comma([p.h, q.h]), w.h, [lbl('絶対値はそれぞれ') + comma([Math.abs(p.v), Math.abs(q.v)])], 'num',
      { mis: w.v < 0 ? [{ a: String(-w.v), msg: '絶対値ではなく、もとの数を符号をつけて答えます。' }] : [] });
  }
  if (t === 0) {
    const ng = r.chance(0.7), a = mixNum(r, ng), b = mixNum(r, ng), d = Math.abs(a.v - b.v);
    if (d < 0.02 || d > 1 || (a.q.isInt && b.q.isInt) || (a.dec && b.dec && r.chance(0.6))) retry();
    return cmpP(a, b, [toDec(a) ? lbl('小数になおして') + toDec(a) : '', toDec(b) ? lbl('小数になおして') + toDec(b) : '', dh(cmpWhy(a, b)), lbl('絶対値が大きいのは') + (Math.abs(a.v) > Math.abs(b.v) ? a.h : b.h)]);
  }
  if (t === 1) {
    const le = r.chance(0.4), fr = !le && r.chance(0.5), x = fr ? new Q(r.int(11, 49), 10) : new Q(le ? r.int(1, 4) : r.int(2, 5)); if (fr && x.isInt) retry();
    const m = le ? x.n : Math.ceil(+x) - 1, h = nH(x, true);
    return bP('', bQ(`絶対値が ${h} ${le ? '以下の' : 'より小さい'}整数をすべて答えなさい。`), listH(intsIn(-m, m)),
      [lbl(le ? `「以下」は ${h} をふくむので、絶対値は` : `「より小さい」は ${h} をふくまないので、絶対値は`) + listH(intsIn(0, m)), lbl('それぞれ ＋ と − がある（0 は1つ）') + `${2 * m + 1} ${ja('こ')}`], 'set', { gr: true });
  }
  if (t === 2) {
    const l = [mixNum(r, true), mixNum(r, true), mixNum(r, false), r.chance(0.4) ? nItem(0) : mixNum(r)];
    r.shuffle(l); const s = [...l].sort(byV), ng = s.filter(x => x.v < 0);
    if (!distinct(l) || s.some((x, i) => i && x.v - s[i - 1].v < 0.04) || !l.some(x => !x.q.isInt && !x.dec) || l.filter(x => !x.q.isInt && !x.dec).length > 2) retry();
    return bP(INS_ORD, comma(l.map(x => x.h)), ordH(s), [...l.map(toDec).filter(Boolean).map(x => lbl('小数になおして') + x), lbl('負の数を小さい順に') + comma(ng.map(x => x.h))], 'order');
  }
  const a = mixNum(r, true), b = mixNum(r, false); if (a.q.isInt || b.q.isInt) retry();
  const l = intsIn(Math.ceil(a.v), Math.floor(b.v)); if (l.length < 3) retry();
  return bP('', bQ(`${a.h} と ${b.h} の間にある整数をすべて答えなさい。`), listH(l),
    [toDec(a) ? lbl('小数になおして') + toDec(a) : '', toDec(b) ? lbl('小数になおして') + toDec(b) : '', lbl('いちばん小さい整数は') + gN(l[0]), lbl('いちばん大きい整数は') + l[l.length - 1]], 'set', { gr: true });
}

/* ======================= 中1：文字を使った式の表し方 ======================= */
const INS_LIT = '×、÷ の記号を使わないで表しなさい。', INS_SYM = '×、÷ の記号を使って表しなさい。';
const LETS = [['a', 'b'], ['x', 'y'], ['a', 'x'], ['b', 'c'], ['m', 'n']];
const V_ = H.v, TM = () => op('×'), DV = () => op('÷');
/** かけ算の並び（数は fn、文字は斜体）。先頭以外の負の数は（ ）をつける */
const mulH = (l) => l.map((x, i) => (typeof x === 'number' ? fn(x, i ? 'paren' : 'bare') : V_(x))).join(TM());
const polyOf = (l) => l.reduce((p, x) => p.mul(typeof x === 'number' ? P.c(x) : P.v(x)), P.c(1));
/** 数 → 文字（abc 順）に並べかえたもの */
const sortF = (l) => [...l.filter(x => typeof x === 'number'), ...l.filter(x => typeof x !== 'number').sort()];
const signFr = (neg, n, d) => (neg ? MINUS : '') + H.frac(n, d);
const uA = (e, u, pre = '') => (TXT ? String(e) : `${pre ? ja(pre) + ' ' : ''}${e} ${ja(u)}`);
const uP = (e, u, pre) => (TXT ? e : uA(`(${e})`, u, pre)); // 和・差に単位をつけるときは（ ）でくくる
const wordP = (text, a, steps, form = 'u-lit') => bP('', bQ(text), a, steps, form, { gr: true });

function genLit(r, lv, o) {
  const t = o.t, [a, b] = r.pick(LETS), k = r.int(2, 9);
  if (lv === 1) {
    if (t === 0) {
      const n = r.pick([k, k, -k, -1, 1]), l = r.shuffle(r.chance(0.55) ? [a, n] : [a, b, n]), s = sortF(l);
      return bP(INS_LIT, mulH(l), fp(polyOf(l)), [l.join() === s.join() ? '' : lbl('数を先に、文字は abc の順に') + mulH(s), Math.abs(n) === 1 ? lbl('1 は書かない') + `${gN(n)}${TM()}${V_(s[1])}${op('=')}${n < 0 ? MINUS : ''}${V_(s[1])}` : lbl('× をはぶく') + `${gN(n)}${TM()}${V_(s[1])}${op('=')}${gN(n)}${V_(s[1])}`], 'lit');
    }
    if (t === 1) {
      const n = r.pick([0, k, k, -k, -1]), l = r.shuffle(r.pick([[a, a], [a, a, a], [a, a, b], [a, a, b, b]]).concat(n ? [n] : [])); if (l.length < 3 && r.chance(0.7)) retry();
      const s = sortF(l), c = l.filter(x => x === a).length;
      return bP(INS_LIT, mulH(l), fp(polyOf(l)), [l.join() === s.join() ? '' : lbl('同じ文字を集めて') + mulH(s), lbl('同じ文字の積は累乗で') + Array(c).fill(V_(a)).join(TM()) + op('=') + V_(a) + H.sup(c)], 'lit');
    }
    const f = r.int(0, 3), n = r.chance(0.25) ? -k : k;
    if (f === 0 || f === 1) return bP(INS_LIT, V_(a) + DV() + fn(n), signFr(n < 0, V_(a), k), [lbl('÷ は分数の形に（わる数が分母）') + H.frac(V_(a), gN(n))], 'lit');
    if (f === 2) return bP(INS_LIT, gN(n) + DV() + V_(a), signFr(n < 0, k, V_(a)), [lbl('÷ は分数の形に（わる文字が分母）') + H.frac(gN(n), V_(a))], 'lit');
    const s = r.chance(0.5) ? [a, b] : [b, a];
    return bP(INS_LIT, V_(s[0]) + DV() + V_(s[1]), H.frac(V_(s[0]), V_(s[1])), [lbl('÷ は分数の形に') + ja('うしろの文字が分母')], 'lit');
  }
  if (lv === 2) {
    if (t === 0) {
      const f = r.int(0, 4), ng = r.chance(0.2), K = fn(ng ? -k : k), kk = String(k);
      const [q, num, den, st] = [
        () => [V_(a) + DV() + K + TM() + V_(b), V_(a) + V_(b), kk, V_(a) + TM() + H.frac(1, k) + TM() + V_(b)],
        () => [V_(a) + TM() + K + DV() + V_(b), k + V_(a), V_(b), V_(a) + TM() + k + TM() + H.frac(1, V_(b))],
        () => [V_(a) + DV() + V_(b) + TM() + K, k + V_(a), V_(b), V_(a) + TM() + H.frac(1, V_(b)) + TM() + k],
        () => [V_(a) + DV() + V_(b) + DV() + K, V_(a), k + V_(b), V_(a) + TM() + H.frac(1, V_(b)) + TM() + H.frac(1, k)],
        () => [V_(a) + TM() + V_(a) + DV() + K, V_(a) + H.sup(2), kk, V_(a) + TM() + V_(a) + TM() + H.frac(1, k)],
      ][f]();
      return bP(INS_LIT, q, signFr(ng, num, den), [lbl('÷□ は ×(□分の1) にして') + st, ng ? lbl('負の数が1つなので、符号は') + MINUS : lbl('× の数と文字は分子へ、÷ は分母へ') + H.frac(num, den)], 'lit');
    }
    if (t === 1) {
      const m = r.int(2, 9), pt = (v, n, f) => (f === 0 ? [V_(v) + TM() + fn(n), P.v(v, n)] : f === 1 ? [V_(v) + DV() + n, P.v(v, new Q(1, n))] : f === 2 ? [V_(v) + TM() + V_(v), P.v(v, 1, 2)] : [String(n), P.c(n)]);
      const f1_ = r.int(0, 1), f2 = r.int(0, 3), s = r.chance(0.5) ? 1 : -1, A = pt(a, k, f1_), B = pt(b, m, f2), one = (p) => fp(p, { fv: true });
      if (f2 === 2 && f1_ === 1) retry();
      return bP(INS_LIT, A[0] + op(s > 0 ? '+' : MINUS) + B[0], one(A[1]) + op(s > 0 ? '+' : MINUS) + one(B[1]), [lbl('＋ と − は、はぶけない') + ja('左と右を別々に'), lbl('左') + A[0] + op('=') + one(A[1]), f2 < 3 ? lbl('右') + B[0] + op('=') + one(B[1]) : ''], 'lit');
    }
    if (t === 2) {
      const s = r.chance(0.5) ? '+' : MINUS, sec = r.chance(0.3) ? String(r.int(1, 9)) : V_(b), I = V_(a) + op(s) + sec, f = r.int(0, 3);
      if (f < 2) { const n = r.chance(0.2) ? -k : k, q = f ? `(${I})` + TM() + fn(n) : gN(n) + TM() + `(${I})`; return bP(INS_LIT, q, `${gN(n)}(${I})`, [lbl('( ) は1つの文字と同じように考える') + ja('数を ( ) の前に')], 'lit'); }
      const d = f === 2 ? String(k) : V_(b === 'n' ? 'x' : a === 'a' && b === 'b' ? 'c' : 'a'); if (f === 3 && (d === V_(a) || r.chance(0.5))) retry();
      return bP(INS_LIT, `(${I})` + DV() + d, H.frac(I, d), [lbl('( ) は1つの文字と同じように考える') + ja('分子では ( ) をはずす')], 'lit');
    }
    const f = r.int(0, 5), n = r.chance(0.25) ? -k : k;
    const [q, s, st] = [
      () => [gN(n) + V_(a) + V_(b), mulH([n, a, b]), '数と文字、文字と文字の間に × を入れる'],
      () => [gN(n) + V_(a) + H.sup(2), mulH([n, a, a]), '2乗は、同じ文字を2回かける'],
      () => [H.frac(V_(a), k), V_(a) + DV() + k, '分数の線は ÷ になおす'],
      () => [H.frac(V_(a) + op('+') + V_(b), k), `(${V_(a)}${op('+')}${V_(b)})` + DV() + k, '分子が和のときは、( ) をつけてから ÷'],
      () => [H.frac(k + V_(a), V_(b)), mulH([k, a]) + DV() + V_(b), '分子の × と、分母の ÷ になおす'],
      () => [`${gN(n)}(${V_(a)}${op(MINUS)}${V_(b)})`, gN(n) + TM() + `(${V_(a)}${op(MINUS)}${V_(b)})`, '数と ( ) の間に × を入れる'],
    ][f]();
    return bP(INS_SYM, q, s, [lbl('ポイント') + ja(st)], 'sym');
  }
  const [x, y] = r.pick([['a', 'b'], ['x', 'y']]), X = V_(x), Y = V_(y), m = r.int(2, 6), PL = op('+'), MI = op(MINUS);
  if (t === 0) {
    const [g, u] = r.pick([['りんご', '個'], ['ノート', '冊'], ['ペン', '本'], ['切手', '枚']]), f = r.int(0, 3), yen = r.pick([500, 1000]), one = `1${u} ${X}円の${g}`;
    if (f === 0) return wordP(`${one}を ${k}${u}と、${Y}円の本を1冊買いました。代金の合計を式で表しなさい。`, uP(k + X + PL + Y, '円'), [lbl(`${g}の代金`) + X + TM() + k + op('=') + k + X, lbl('本の代金をたす') + ja('＋') + ' ' + Y]);
    if (f === 1) return wordP(`${one}を ${k}${u}買って、${yen}円出しました。おつりを式で表しなさい。`, uP(yen + MI + k + X, '円'), [lbl('代金') + X + TM() + k + op('=') + k + X, lbl('おつり') + ja('出したお金 − 代金')]);
    if (f === 2) return wordP(`${one}を ${k}${u}と、1個 ${Y}円の消しゴムを ${m}個買いました。代金の合計を式で表しなさい。`, uP(k + X + PL + m + Y, '円'), [lbl(`${g}の代金`) + X + TM() + k + op('=') + k + X, lbl('消しゴムの代金') + Y + TM() + m + op('=') + m + Y]);
    return wordP(`${X}円を持って買い物に行き、1${u} ${Y}円の${g}を ${k}${u}買いました。残りのお金を式で表しなさい。`, uP(X + MI + k + Y, '円'), [lbl('代金') + Y + TM() + k + op('=') + k + Y, lbl('残り') + ja('持っていたお金 − 代金')]);
  }
  if (t === 1) {
    const f = r.int(0, 4), v = r.int(4, 60), w = r.int(6, 9) * 10, W = ja('道のり＝速さ×時間');
    if (f === 0) return wordP(`時速 ${X}km で ${k}時間進んだときの道のりを式で表しなさい。`, uA(k + X, 'km'), [lbl('公式') + W, lbl('あてはめて') + X + TM() + k]);
    if (f === 1) return wordP(`${X}km の道のりを、時速 ${v}km で進むときにかかる時間を式で表しなさい。`, uA(H.frac(X, v), '時間'), [lbl('公式') + ja('時間＝道のり÷速さ'), lbl('あてはめて') + X + DV() + v]);
    if (f === 2) return wordP(`${X}km の道のりを、${k}時間で進むときの速さを式で表しなさい。`, uA(H.frac(X, k), 'km', '時速'), [lbl('公式') + ja('速さ＝道のり÷時間'), lbl('あてはめて') + X + DV() + k]);
    if (f === 3) return wordP(`分速 ${w}m で ${X}分歩いたときの道のりを式で表しなさい。`, uA(w + X, 'm'), [lbl('公式') + W, lbl('あてはめて') + w + TM() + X]);
    return wordP(`${X}m の道のりを、分速 ${w}m で ${Y}分歩きました。残りの道のりを式で表しなさい。`, uP(X + MI + w + Y, 'm'), [lbl('歩いた道のり') + w + TM() + Y + op('=') + w + Y, lbl('残り') + ja('全体 − 歩いた道のり')]);
  }
  if (t === 2) {
    const f = r.int(0, 3), p = f === 1 || f === 3 ? r.int(1, 19) * 5 : k, all = f === 1 || f === 3 ? 100 : 10, unit = all === 10 ? '割' : '%';
    const n = f < 2 ? p : f === 2 ? 10 - p : all + p, c = new Q(n, all), ans = (c.n === 1 ? '' : c.n) + X; if (f === 3 && p > 40) retry();
    const A = uA(H.frac(ans, c.d), f === 0 || f === 2 ? '円' : '人'), R = (z, d) => H.frac(z, d);
    if (f === 0) return wordP(`${X}円の ${p}割は何円ですか。式で表しなさい。`, A, [lbl(`${p}割は`) + R(p, 10), lbl('割合をかけて') + X + TM() + R(p, 10)]);
    if (f === 1) return wordP(`${X}人の ${p}% は何人ですか。式で表しなさい。`, A, [lbl(`${p}% は`) + R(p, 100), lbl('割合をかけて') + X + TM() + R(p, 100)]);
    if (f === 2) return wordP(`${X}円の品物を ${p}割引きで買うときの代金を式で表しなさい。`, A, [lbl(`${p}割引きは、もとの ${10 - p}割`) + R(10 - p, 10), lbl('割合をかけて') + X + TM() + R(10 - p, 10)]);
    return wordP(`去年の生徒は ${X}人でした。今年は ${p}% 増えました。今年の人数を式で表しなさい。`, A, [lbl(`もとの ${100 + p}% になるので`) + R(100 + p, 100), lbl('割合をかけて') + X + TM() + R(100 + p, 100)]);
  }
  if (t === 3) {
    const f = r.int(0, 7), z = r.pick([[['a', 'b', 'c'], '国語・数学・英語'], [['x', 'y', 'z'], '国語・数学・理科']]);
    if (f === 0) return wordP(`縦 ${X}cm、横 ${Y}cm の長方形の面積を式で表しなさい。`, uA(X + Y, CM2), [lbl('公式') + ja('縦×横'), lbl('あてはめて') + X + TM() + Y]);
    if (f === 1) return wordP(`縦 ${X}cm、横 ${Y}cm の長方形のまわりの長さを式で表しなさい。`, uA(`2(${X + PL + Y})`, 'cm'), [lbl('縦と横が2本ずつ') + `(${X + PL + Y})` + TM() + 2]);
    if (f === 2) return wordP(`底辺 ${X}cm、高さ ${Y}cm の三角形の面積を式で表しなさい。`, uA(H.frac(X + Y, 2), CM2), [lbl('公式') + ja('底辺×高さ÷2'), lbl('あてはめて') + X + TM() + Y + DV() + 2]);
    if (f === 3) return r.chance(0.5) ? wordP(`1辺が ${X}cm の正方形の面積を式で表しなさい。`, uA(X + H.sup(2), CM2), [lbl('公式') + ja('1辺×1辺'), lbl('あてはめて') + X + TM() + X])
      : wordP(`1辺が ${X}cm の立方体の体積を式で表しなさい。`, uA(X + H.sup(3), CM3), [lbl('公式') + ja('1辺×1辺×1辺'), lbl('あてはめて') + X + TM() + X + TM() + X]);
    if (f === 4) return wordP(`十の位の数が ${X}、一の位の数が ${Y} の2けたの自然数を式で表しなさい。`, 10 + X + PL + Y, [lbl('十の位は、10 が') + X + ' ' + ja('こ'), lbl('一の位は、1 が') + Y + ' ' + ja('こ')]);
    if (f === 5) { const l = z[0].map(q => V_(q)); return wordP(`${z[1]}のテストの点が、${l.join('点、')}点でした。3教科の平均点を式で表しなさい。`, uA(H.frac(l.join(PL), 3), '点'), [lbl('公式') + ja('平均＝合計÷個数'), lbl('あてはめて') + `(${l.join(PL)})` + DV() + 3]); }
    if (f === 6) return wordP(`${k}人の身長の平均が ${X}cm のとき、${k}人の身長の合計を式で表しなさい。`, uA(k + X, 'cm'), [lbl('公式') + ja('合計＝平均×人数'), lbl('あてはめて') + X + TM() + k]);
    return wordP(`${X} を ${k + 4} でわると、商が ${Y} で余りが ${m > 3 ? 3 : m} です。${X} を ${Y} を使った式で表しなさい。`, (k + 4) + Y + PL + (m > 3 ? 3 : m), [lbl('公式') + ja('わる数×商＋余り'), lbl('あてはめて') + (k + 4) + TM() + Y + PL + (m > 3 ? 3 : m)]);
  }
  const c = r.int(2, 20), big = r.int(3, 9) * 10, rel = (text, L, s, R, st) => bP('', bQ(text), L + op(s) + R, [...st, lbl(s === '=' ? '等しいものを ＝ で結ぶ' : '大きさの関係は') + ja(s === '=' ? '左と右が等しい' : { '＜': '左が小さい', '＞': '左が大きい', '≦': '左が小さいか等しい', '≧': '左が大きいか等しい' }[s])], 'rel', { gr: true });
  if (t === 4) {
    const f = r.int(0, 4), E1 = '数量の関係を等式で表しなさい。';
    if (f === 0) return rel(`${X} を ${k}倍して ${c} をたすと、${Y} になります。${E1}`, k + X + PL + c, '=', Y, [lbl('左') + X + TM() + k + PL + c]);
    if (f === 1) return rel(`1冊 ${X}円のノート ${k}冊の代金は ${Y}円です。${E1}`, k + X, '=', Y, [lbl('代金') + X + TM() + k + op('=') + k + X]);
    if (f === 2) { const z = r.int(1, k - 1); return rel(`${X}個のあめを、1人に ${k}個ずつ ${Y}人に配ると、${z}個余ります。${E1}`, X, '=', k + Y + PL + z, [lbl('配った数') + k + TM() + Y + op('=') + k + Y, lbl('全部の数') + ja('配った数＋余り')]); }
    if (f === 3) return rel(`${big * 10}円を出して、${X}円のパンを ${k}個買うと、おつりは ${Y}円でした。${E1}`, big * 10 + MI + k + X, '=', Y, [lbl('代金') + X + TM() + k + op('=') + k + X]);
    return rel(`長さ ${X}m のひもから ${Y}m のひもを ${k}本切り取ると、${c}m 残りました。${E1}`, X + MI + k + Y, '=', c, [lbl('切り取った長さ') + Y + TM() + k + op('=') + k + Y]);
  }
  const f = r.int(0, 5), E2 = '数量の関係を不等式で表しなさい。';
  if (f === 0) { const s = r.pick([['以上です', '≧'], ['以下です', '≦'], ['より大きいです', GT], ['より小さいです', LT]]); return rel(`${X} の ${k}倍に ${c} をたした数は、${big} ${s[0]}。${E2}`, k + X + PL + c, s[1], big, [lbl('左') + X + TM() + k + PL + c]); }
  if (f === 1) return rel(`1本 ${X}円のペン ${k}本と、${Y}円のノート1冊の代金は、${big * 10}円以下です。${E2}`, k + X + PL + Y, '≦', big * 10, [lbl('ペンの代金') + X + TM() + k + op('=') + k + X]);
  if (f === 2) return rel(`${X} から ${c} をひいた数は、${Y} より小さいです。${E2}`, X + MI + c, LT, Y, [lbl('左') + X + MI + c]);
  if (f === 3) return rel(`1個 ${X}kg の荷物 ${k}個の重さは、${big}kg 未満です。${E2}`, k + X, LT, big, [lbl('荷物の重さ') + X + TM() + k + op('=') + k + X, lbl('「未満」は') + ja('その数をふくまない')]);
  if (f === 4) return rel(`${big * 10}円で、1個 ${X}円のパンを ${k}個買うことができます。${E2}`, k + X, '≦', big * 10, [lbl('代金') + X + TM() + k + op('=') + k + X, lbl('買えるのは') + ja('代金が、持っているお金以下のとき')]);
  return rel(`${X}枚の折り紙を、1人に ${k}枚ずつ ${Y}人に配ろうとすると、足りません。${E2}`, X, LT, k + Y, [lbl('必要な枚数') + k + TM() + Y + op('=') + k + Y, lbl('足りないのは') + ja('持っている枚数が、必要な枚数より少ないとき')]);
}

/* ======================= 中3：平方根の意味 ======================= */
const INS_SQ = '平方根を求めなさい。', INS_NR = '√ を使わないで表しなさい。';
const S_ = (n) => H.sqrt(n), SQ = (h, par) => (par ? `(${h})` : h) + H.sup(2);
const isSq = (n) => Number.isInteger(Math.sqrt(n));
/** 根号のついた数：s＝符号、n＝根号の中（整数のときは k） */
const rItem = (s, n) => ({ v: s * Math.sqrt(n), h: (s < 0 ? MINUS : '') + S_(n), n, s, rt: true });
const iItem = (k) => ({ v: k, h: gN(k), n: k * k, s: Math.sign(k) });
const sqLine = (x) => SQ(x.rt ? S_(x.n) : Math.abs(x.v), x.rt) + op('=') + x.n;

function genRoot(r, lv, o) {
  const t = o.t;
  const nonSq = (lo, hi) => { const n = r.int(lo, hi); if (sqf(n)[0] !== 1 || n === 1) retry(); return n; };
  if (lv === 1) {
    if (t === 0) {
      const k = r.pick([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 20, 30]);
      return bP(INS_SQ, String(k * k), '±' + k, [lbl(`2乗して ${k * k} になる数は`) + SQ(k) + op('=') + k * k + '，' + SQ(MINUS + k, true) + op('=') + k * k], 'num', { mis: [{ a: String(k), msg: '正の数の平方根は、正と負の2つあります。' }] });
    }
    if (t === 1) {
      const n = nonSq(2, 60);
      return bP(INS_SQ, String(n), '±' + S_(n), [lbl(`2乗して ${n} になる整数はないので`) + ja('√ を使って表す'), lbl('正と負の2つある') + S_(n) + ' ' + ja('と') + ' ' + MINUS + S_(n)], 'rad', { mis: [{ a: withText(() => S_(n)), msg: '正の数の平方根は、正と負の2つあります。' }] });
    }
    const k = r.int(1, 15), ng = r.chance(0.45);
    return bP(INS_NR, (ng ? MINUS : '') + S_(k * k), gN(ng ? -k : k), [lbl(`2乗して ${k * k} になる正の数は`) + k, ng ? lbl('前の − はそのまま') + MINUS + k : ''], 'num');
  }
  if (lv === 2) {
    if (t === 0) {
      if (r.chance(0.5)) {
        const a = r.int(1, 10), b = r.int(2, 11); if (gcd(a, b) !== 1) retry(); const F = H.frac(a, b);
        return bP(INS_SQ, H.frac(a * a, b * b), '±' + F, [lbl('分子') + a * a + op('=') + SQ(a), lbl('分母') + b * b + op('=') + SQ(b)], 'num');
      }
      const c = r.int(1, 15), x = new Q(c, 10); if (x.isInt) retry();
      return bP(INS_SQ, nH(x.mul(x), true), '±' + nH(x, true), [lbl('2乗すると') + SQ(nH(x, true)) + op('=') + nH(x.mul(x), true), dh('小数の平方根は、分数になおして考えることもできます')], 'num');
    }
    if (t === 1) {
      const f = r.int(0, 5), n = r.int(2, 15), k = r.int(2, 12); if (f !== 2 && f < 4 && isSq(n)) retry();
      if (f === 0) return bP(INS_NR, `(${S_(n)})` + H.sup(2), String(n), [lbl('√□ は、2乗すると □ になる数') + `${S_(n)}${TM()}${S_(n)}`], 'num');
      if (f === 1) return bP(INS_NR, `(${MINUS}${S_(n)})` + H.sup(2), String(n), [lbl('負の数の2乗は正の数') + `(${MINUS}${S_(n)})${TM()}(${MINUS}${S_(n)})`], 'num', { mis: [{ a: '-' + n, msg: '負の数を2乗すると、正の数になります。' }] });
      if (f === 2) return bP(INS_NR, S_(`(${MINUS}${k})${H.sup(2)}`), String(k), [lbl('√ の中を先に計算して') + S_(k * k)], 'num', { mis: [{ a: '-' + k, msg: '√ のついた数は正の数です。√ の中を先に計算しましょう。' }] });
      if (f === 3) return bP(INS_NR, `${MINUS}(${S_(n)})` + H.sup(2), MINUS + n, [lbl('2乗しているのは √ だけ') + `${MINUS}(${S_(n)}${TM()}${S_(n)})`], 'num');
      if (f === 4) { const a = r.int(1, 9), b = r.int(2, 10); if (gcd(a, b) !== 1) retry(); return bP(INS_NR, S_(H.frac(a * a, b * b)), H.frac(a, b), [lbl('2乗の形にして') + S_(SQ(H.frac(a, b), true))], 'num'); }
      const c = r.int(1, 15), x = new Q(c, 10); if (x.isInt) retry();
      return bP(INS_NR, S_(nH(x.mul(x), true)), nH(x, true), [lbl('2乗の形にして') + S_(SQ(nH(x, true)))], 'num');
    }
    const s = r.chance(0.4) ? -1 : 1, f = r.int(0, 2), n = r.int(2, 90); if (isSq(n)) retry();
    let x = rItem(s, n), y;
    if (f === 0) { const m = r.int(2, 60); if (isSq(m) || m === n) retry(); y = rItem(s, m); } else y = iItem(s * r.pick([Math.floor(Math.sqrt(n)), Math.ceil(Math.sqrt(n))]));
    if (r.chance(0.5)) [x, y] = [y, x];
    return bP(INS_CMP, x.h + BX() + y.h, x.v < y.v ? LT : GT, [lbl(s < 0 ? '絶対値を2乗すると' : '2乗すると') + sqLine(x) + '，' + sqLine(y), s < 0 ? lbl('負の数は、絶対値が大きいほど小さい') + x.h + op(x.v < y.v ? LT : GT) + y.h : lbl('2乗が大きい方が大きい') + x.h + op(x.v < y.v ? LT : GT) + y.h], 'ineq');
  }
  if (t === 0) {
    const n = r.int(3, 150); if (isSq(n)) retry(); const k = Math.floor(Math.sqrt(n));
    return bP('', bQ(`${S_(n)} は、連続する2つの整数のどの数とどの数の間にありますか。`), TXT ? `${k},${k + 1}` : `${k} ${ja('と')} ${k + 1}`, [lbl(`${n} に近い2乗の数は`) + SQ(k) + op('=') + k * k + '，' + SQ(k + 1) + op('=') + (k + 1) ** 2, lbl('√ をつけて') + S_(k * k) + op(LT) + S_(n) + op(LT) + S_((k + 1) ** 2)], 'nums', { gr: true });
  }
  if (t === 1) {
    const f = r.int(0, 3), k = f === 0 ? r.int(1, 3) : f === 3 ? r.int(1, 2) : r.int(2, 7), h2 = new Q(2 * k + 1, 2), a = V_('a');
    const L = f < 2 ? new Q(k) : h2, U = f === 1 ? h2 : f === 3 ? new Q(2 * k + 3, 2) : new Q(k + 1), L2 = L.mul(L), U2 = U.mul(U), l = intsIn(L2.isInt ? L2.n + 1 : Math.ceil(+L2), U2.isInt ? U2.n - 1 : Math.floor(+U2)), d = (x) => nH(x, true);
    if (l.length < 2 || l.length > 7) retry();
    return bP('', bQ(`${d(L)}${op(LT)}${S_(a)}${op(LT)}${d(U)} にあてはまる自然数 ${a} をすべて求めなさい。`), l.join(TXT ? ',' : '，'), [lbl('それぞれ2乗して') + SQ(d(L)) + op(LT) + a + op(LT) + SQ(d(U)), lbl('計算して') + d(L2) + op(LT) + a + op(LT) + d(U2)], 'set', { gr: true });
  }
  if (t === 2) {
    const s = r.chance(0.4) ? -1 : 1, k = r.int(2, 7), l = [iItem(s * k)];
    while (l.length < 3) { const n = r.int(Math.max(2, (k - 1) ** 2), (k + 1) ** 2); if (isSq(n)) continue; if (l.every(x => x.n !== n)) l.push(rItem(s, n)); }
    r.shuffle(l); const g = [...l].sort(byV); if (g.every((x, i) => x === l[i])) retry();
    return bP(INS_ORD, comma(l.map(x => x.h)), ordH(g), [lbl(s < 0 ? '絶対値を2乗すると' : '2乗すると') + l.map(sqLine).join('，'), s < 0 ? lbl('負の数は、絶対値が大きいほど小さい') + ja('2乗が大きい順に並べる') : lbl('2乗が小さい順に並べる') + [...l].sort((a, b) => a.n - b.n).map(x => x.n).join(op(LT))], 'order');
  }
  if (t === 3) {
    const sg = () => (r.chance(0.35) ? -1 : 1), sH = (s, h) => (s < 0 ? MINUS : '') + h;
    const ir = [() => sH(sg(), S_(nonSq(2, 30))), () => sH(sg(), S_(nonSq(2, 30))), () => (TXT ? 'π' : V_('π'))];
    const ra = [() => { const k = r.int(2, 10); return sH(sg(), S_(k * k)); }, () => sH(sg(), nH(new Q(r.int(1, 29), 10), true)), () => { const d = r.pick([3, 7, 9]), n = r.int(1, d + 3); if (gcd(n, d) !== 1) retry(); return sH(sg(), H.frac(n, d)); }, () => String(r.int(-9, 9)).replace('-', MINUS)];
    const c = r.int(1, 2), A = r.shuffle([0, 1, 2]).slice(0, c).map(i => ir[i]()), B = r.shuffle([1, 2, 3]).slice(0, 3 - c).map(i => ra[i]()).concat(ra[0]());
    const l = r.shuffle([...A.map(h => [h, 1]), ...B.map(h => [h, 0])]); if (new Set(l.map(x => x[0])).size < 4) retry();
    const KA = 'アイウエ', w = l.map((x, i) => (x[1] ? KA[i] : '')).filter(Boolean), sq = l.findIndex(x => x[0] === B[B.length - 1]);
    return bP('無理数をすべて選び、記号で答えなさい。', l.map((x, i) => `<span class="nw">${ja(KA[i])}\u00a0${x[0]}</span>`).join(TXT ? ' ' : '　'), w.join('，'), [lbl('分数で表せる数は有理数') + ja('整数・小数・分数'), lbl(`${KA[sq]}は √ をはずせる`) + ja('有理数'), lbl('√ をはずせない数と π は') + ja('無理数')], 'kana');
  }
  const m = r.pick([2, 3, 5, 6, 7, 10]), k = r.int(2, 6), N = m * k * k, n = V_('n'); if (N > 200) retry();
  return bP('', bQ(`${S_(N + n)} が自然数になる自然数 ${n} のうち、最も小さい数を求めなさい。`), String(m), [lbl('素因数分解して') + N + op('=') + primeH(N), lbl('2乗の形に分けて') + N + op('=') + SQ(k) + TM() + m, lbl(`あと ${m} をかけると2乗になる`) + SQ(k) + TM() + m + TM() + m + op('=') + SQ(k * m)], 'num', { gr: true });
}
/** 素因数分解 2²×3 */
function primeH(N) { const l = []; for (let p = 2; N > 1; p++) { let e = 0; while (N % p === 0) { N /= p; e++; } if (e) l.push(p + (e > 1 ? H.sup(e) : '')); } return l.join(TM()); }

/* ======================= 単元一覧 ======================= */
const BASIC_UNITS = [
  { id: '1F', g: 1, name: '数の大小と絶対値', gen: genNumLine, form: 'num',
    types: { 1: ['＋、−で表す（反対の量）', '数直線を読む', '絶対値を求める', '大小を不等号で（2つの整数）'], 2: ['数直線を読む（小数）', '絶対値から数を求める', '3つの数を小さい順に', '絶対値が大きい方'], 3: ['小数・分数の大小', '絶対値と整数', '4つの数を小さい順に', '間にある整数'] } },
  { id: '1G', g: 1, name: '文字を使った式の表し方', gen: genLit, form: 'lit',
    types: { 1: ['×をはぶく', '累乗で表す', '÷を分数で表す'], 2: ['×と÷のまじった式', '＋−のまじった式', '( )のある式', '×÷を使って表す'], 3: ['代金・おつり', '速さ・時間・道のり', '割合', '図形・けた・平均', '等式で表す', '不等式で表す'] } },
  { id: '3G', g: 3, name: '平方根の意味', gen: genRoot, form: 'num',
    types: { 1: ['平方根を求める', '平方根を√で表す', '√をはずす'], 2: ['分数・小数の平方根', '√と2乗', '√の大小（不等号）'], 3: ['√はどの整数の間か', '√aにあてはまる自然数', '√をふくむ数を小さい順に', '有理数と無理数', '√が自然数になる数'] } },
];
for (const u of BASIC_UNITS) { u.idx = UNITS.length; UNITS.push(u); UNIT_BY_ID[u.id] = u; }
