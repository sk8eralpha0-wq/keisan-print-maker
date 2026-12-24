'use strict';
/* =========================================================
 *  数式エンジン：乱数・有理数・多項式・根号・HTML整形
 * ========================================================= */

/* ---------- 乱数（シード固定で同じ問題を再現できる） ---------- */
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hashInts(...xs) {
  let h = 2166136261 >>> 0;
  for (const x of xs) {
    h ^= (x >>> 0); h = Math.imul(h, 16777619) >>> 0;
    h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995) >>> 0; h ^= h >>> 15;
  }
  return h >>> 0;
}
class Rng {
  constructor(seed) { this.r = mulberry32(seed); }
  f() { return this.r(); }
  int(a, b) { return a + Math.floor(this.r() * (b - a + 1)); }
  /** 絶対値が a〜b の 0 でない整数（符号ランダム） */
  nz(a, b) { const v = this.int(a, b); return this.r() < 0.5 ? -v : v; }
  pick(arr) { return arr[Math.floor(this.r() * arr.length)]; }
  chance(p) { return this.r() < p; }
  shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(this.r() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; }
    return arr;
  }
}
class Retry extends Error {}
function retry() { throw new Retry('retry'); }

/* ---------- 有理数 ---------- */
function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { [a, b] = [b, a % b]; } return a; }
function lcm(a, b) { return Math.abs(a * b) / gcd(a, b); }
class Q {
  constructor(n, d = 1) {
    if (d === 0) retry();
    if (d < 0) { n = -n; d = -d; }
    const g = gcd(n, d) || 1;
    this.n = n / g; this.d = d / g;
    if (!Number.isSafeInteger(this.n) || !Number.isSafeInteger(this.d)) retry();
  }
  static of(x) { return x instanceof Q ? x : new Q(x); }
  add(o) { o = Q.of(o); return new Q(this.n * o.d + o.n * this.d, this.d * o.d); }
  sub(o) { o = Q.of(o); return new Q(this.n * o.d - o.n * this.d, this.d * o.d); }
  mul(o) { o = Q.of(o); return new Q(this.n * o.n, this.d * o.d); }
  div(o) { o = Q.of(o); if (o.n === 0) retry(); return new Q(this.n * o.d, this.d * o.n); }
  neg() { return new Q(-this.n, this.d); }
  abs() { return new Q(Math.abs(this.n), this.d); }
  pow(k) { let r = new Q(1); for (let i = 0; i < k; i++) r = r.mul(this); return r; }
  get isInt() { return this.d === 1; }
  get isZero() { return this.n === 0; }
  eq(o) { o = Q.of(o); return this.n === o.n && this.d === o.d; }
  valueOf() { return this.n / this.d; }
  toString() { return String(this.n / this.d); } // 文の中に数として書くとき
}

/* ---------- HTML 部品（TXT=true のときは採点用のテキストを出力） ---------- */
const MINUS = '−';
let TXT = false;
function withText(f) { const prev = TXT; TXT = true; try { return f(); } finally { TXT = prev; } }
const H = {
  frac: (a, b) => TXT ? `(${a})/(${b})` : `<span class="fr"><span>${a}</span><span>${b}</span></span>`,
  v: (name) => TXT ? name : `<i>${name}</i>`,
  sup: (x) => TXT ? `^(${x})` : `<sup>${x}</sup>`,
  op: (o) => TXT ? o : `<span class="op">${o}</span>`,
  sqrt: (x) => TXT ? `√(${x})` : `<span class="sq"><span class="sqs">√</span><span class="sqr">${x}</span></span>`,
  sys: (a, b) => TXT ? `${a} ; ${b}` : `<span class="sys"><span class="sysb"></span><span class="syse"><span>${a}</span><span>${b}</span></span></span>`,
};
const op = H.op;
const lbl = (t) => TXT ? '' : `<span class="lbl">${t}</span>`;
/** くわしい解説のときだけ出す途中の式（ふつうの解説では出さない） */
const dt = (t, body) => `<i class="dt"></i>${lbl(t)}${body}`;
/** くわしい解説のときだけ、式の前に出す考え方のヒント */
const dh = (t) => `<i class="dh"></i>${t}`;
/** くわしい解説だけの行か */
const isDetailStep = (s) => s.startsWith('<i class="dt">') || s.startsWith('<i class="dh">');
/** 途中式を「何をしたか」と式に分ける（説明の中に分数などの <span> が入っていてもよい） */
function splitLbl(s) {
  const head = '<span class="lbl">';
  if (!s.startsWith(head)) return ['', s];
  let depth = 1; const re = /<(\/?)span\b[^>]*>/g; re.lastIndex = head.length;
  for (let m; (m = re.exec(s));) { depth += m[1] ? -1 : 1; if (!depth) return [s.slice(head.length, m.index), s.slice(re.lastIndex)]; }
  return ['', s];
}

function decBody(q) {
  // わり切れる小数は、3.4375 のように最後まで書く（3けたで丸めると、まちがった答えになる）
  let r = q.d, k2 = 0, k5 = 0;
  while (r % 2 === 0) { r /= 2; k2++; }
  while (r % 5 === 0) { r /= 5; k5++; }
  const k = r === 1 ? Math.min(9, Math.max(k2, k5)) : 3;
  return String(+(Math.abs(q.n) / q.d).toFixed(k));
}
/**
 * 数の整形
 *  mode 'signed' : (+3) (−3)
 *  mode 'paren'  : 3   (−3)   ← 式の途中
 *  mode 'bare'   : 3   −3     ← 先頭・答え
 */
function fn(q, mode = 'paren', dec = false) {
  q = Q.of(q);
  const neg = q.n < 0, a = q.abs();
  const body = dec ? decBody(a) : (a.d === 1 ? String(a.n) : H.frac(a.n, a.d));
  if (mode === 'signed') return `(${neg ? MINUS : '+'}${body})`;
  if (mode === 'paren') return neg ? `(${MINUS}${body})` : body;
  return (neg ? MINUS : '') + body;
}
/** 累乗の表示 */
function powH(b, e) {
  b = Q.of(b);
  if (b.n >= 0 && b.isInt) return b.n + H.sup(e);
  return '(' + fn(b, 'bare') + ')' + H.sup(e);
}

/* ---------- 多項式 ---------- */
const VAR_ORDER = ['a', 'b', 'c', 'h', 'm', 'x', 'y', 'z'];
function vorder(k) { const i = VAR_ORDER.indexOf(k); return i < 0 ? 100 + k.charCodeAt(0) : i; }
function sortVars(keys) { return keys.sort((a, b) => vorder(a) - vorder(b)); }
function cleanV(v) { const o = {}; for (const k in v) if (v[k]) o[k] = v[k]; return o; }
function mkey(v) { return sortVars(Object.keys(v)).map(k => k + v[k]).join(''); }
function deg(v) { let s = 0; for (const k in v) s += v[k]; return s; }
function cmpTerm(a, b) {
  const da = deg(a.v), db = deg(b.v);
  if (da !== db) return db - da;
  const ks = sortVars([...new Set([...Object.keys(a.v), ...Object.keys(b.v)])]);
  for (const k of ks) { const d = (b.v[k] || 0) - (a.v[k] || 0); if (d) return d; }
  return 0;
}
class P {
  constructor(terms) {
    this.t = new Map();
    if (terms) for (const tm of terms) this._add(tm.c, tm.v || {});
  }
  _add(c, v) {
    c = Q.of(c); if (c.isZero) return;
    const vv = cleanV(v), key = mkey(vv), cur = this.t.get(key);
    const nc = cur ? cur.c.add(c) : c;
    if (nc.isZero) this.t.delete(key); else this.t.set(key, { c: nc, v: vv });
  }
  static of(o) { return o instanceof P ? o : P.c(o); }
  static c(n) { return new P([{ c: n, v: {} }]); }
  static v(name = 'x', c = 1, e = 1) { return new P([{ c, v: { [name]: e } }]); }
  clone() { return new P([...this.t.values()]); }
  add(o) { o = P.of(o); const r = this.clone(); for (const tm of o.t.values()) r._add(tm.c, tm.v); return r; }
  sub(o) { return this.add(P.of(o).scale(-1)); }
  scale(k) { return new P([...this.t.values()].map(tm => ({ c: tm.c.mul(k), v: tm.v }))); }
  mul(o) {
    o = P.of(o); const r = new P();
    for (const a of this.t.values()) for (const b of o.t.values()) {
      const v = { ...a.v }; for (const k in b.v) v[k] = (v[k] || 0) + b.v[k];
      r._add(a.c.mul(b.c), v);
    }
    return r;
  }
  /** 単項式でわる（指数が負になる場合は null） */
  divMono(m) {
    const [mt] = m.t.values(); const r = new P();
    for (const a of this.t.values()) {
      const v = { ...a.v };
      for (const k in mt.v) { v[k] = (v[k] || 0) - mt.v[k]; if (v[k] < 0) return null; }
      r._add(a.c.div(mt.c), v);
    }
    return r;
  }
  pow(n) { let r = P.c(1); for (let i = 0; i < n; i++) r = r.mul(this); return r; }
  get isZero() { return this.t.size === 0; }
  get size() { return this.t.size; }
  coef(v = {}) { const tm = this.t.get(mkey(cleanV(v))); return tm ? tm.c : new Q(0); }
  terms() { return [...this.t.values()].sort(cmpTerm); }
  lead() { return this.terms()[0]; }
  eval(env) {
    let s = new Q(0);
    for (const tm of this.t.values()) {
      let p = tm.c; for (const k in tm.v) p = p.mul(Q.of(env[k]).pow(tm.v[k]));
      s = s.add(p);
    }
    return s;
  }
}
function varsH(v) { return sortVars(Object.keys(v)).map(k => H.v(k) + (v[k] > 1 ? H.sup(v[k]) : '')).join(''); }
/**
 * 多項式の整形
 *  o.paren : 全体をかっこで囲む
 *  o.dec   : 係数を小数で表示
 *  o.fv    : 分数係数を「x/3」の形（文字を分子に）で表示
 */
function fp(p, o = {}) {
  p = P.of(p);
  const ts = p.terms();
  if (!ts.length) return '0';
  let s = '';
  ts.forEach((tm, i) => {
    const neg = tm.c.n < 0, a = tm.c.abs(), vs = varsH(tm.v);
    let body;
    if (!vs) body = o.dec ? decBody(a) : (a.d === 1 ? String(a.n) : H.frac(a.n, a.d));
    else if (o.dec) body = (a.eq(1) ? '' : decBody(a)) + vs;
    else if (a.d === 1) body = (a.n === 1 ? '' : a.n) + vs;
    else if (o.fv) body = H.frac((a.n === 1 ? '' : a.n) + vs, a.d);
    else body = H.frac(a.n, a.d) + vs;
    s += i === 0 ? (neg ? MINUS : '') + body : op(neg ? MINUS : '+') + body;
  });
  return o.paren ? '(' + s + ')' : s;
}
/** 分母をそろえた1つの分数の形で表示（例：(5x−3)/6） */
function fpFrac(p) {
  const ts = [...p.t.values()];
  if (!ts.length) return '0';
  let L = 1; for (const tm of ts) L = lcm(L, tm.c.d);
  if (L === 1) return fp(p);
  const N = p.scale(L);
  let g = 0; for (const tm of N.t.values()) g = gcd(g, tm.c.n);
  g = gcd(g, L);
  const num = N.scale(new Q(1, g)), den = L / g;
  if (den === 1) return fp(num);
  if (num.size === 1) return fp(p, { fv: true });
  return H.frac(fp(num), den);
}
/** 項を並べた和の表示（順序を保つ）。list は各項の P */
function seqH(list, o = {}) {
  return list.map((t, i) => {
    const neg = t.lead().c.n < 0, ab = neg ? t.scale(-1) : t;
    return i === 0 ? fp(t, o) : op(neg ? MINUS : '+') + fp(ab, o);
  }).join('');
}
const eqH = (L, R, o) => fp(L, o) + op('=') + fp(R, o);
/** 因数の積の表示：k は係数・単項式（P または null）、fs は因数のリスト */
function factH(k, fs) {
  const mono = [], groups = [];
  for (const f of fs) {
    if (f.size === 1) { mono.push(f); continue; }
    const key = fp(f), g = groups.find(g => g.key === key);
    if (g) g.n++; else groups.push({ key, n: 1 });
  }
  let pre = k ? k : P.c(1);
  for (const m of mono) pre = pre.mul(m);
  let s = fp(pre);
  if (s === '1') s = ''; else if (s === MINUS + '1') s = MINUS;
  for (const g of groups) s += '(' + g.key + ')' + (g.n > 1 ? H.sup(g.n) : '');
  return s;
}

/* ---------- 根号 ---------- */
/** n = s²·t（t は平方因数なし）→ [s, t] */
function sqf(n) {
  let s = 1, t = n;
  for (let i = 2; i * i <= t; i++) while (t % (i * i) === 0) { t /= i * i; s *= i; }
  return [s, t];
}
class Rd {
  constructor(m) { this.m = new Map(m || []); }
  /** c√n */
  static of(c, n = 1) { const [s, t] = sqf(n); const r = new Rd(); r._add(t, Q.of(c).mul(s)); return r; }
  _add(t, c) {
    const cur = this.m.get(t) || new Q(0), nc = cur.add(c);
    if (nc.isZero) this.m.delete(t); else this.m.set(t, nc);
  }
  add(o) { const r = new Rd(this.m); for (const [t, c] of o.m) r._add(t, c); return r; }
  sub(o) { return this.add(o.scale(-1)); }
  scale(k) { const r = new Rd(); for (const [t, c] of this.m) r._add(t, c.mul(k)); return r; }
  mul(o) {
    const r = new Rd();
    for (const [t1, c1] of this.m) for (const [t2, c2] of o.m) {
      const [s, t] = sqf(t1 * t2); r._add(t, c1.mul(c2).mul(s));
    }
    return r;
  }
  /** c√n でわる */
  divR(c, n) { return this.mul(Rd.of(new Q(1).div(Q.of(c).mul(n)), n)); }
}
function frd(R) {
  const ts = [...R.m.entries()].sort((a, b) => a[0] - b[0]);
  if (!ts.length) return '0';
  return ts.map(([t, c], i) => {
    const neg = c.n < 0, a = c.abs();
    let body;
    if (t === 1) body = a.d === 1 ? String(a.n) : H.frac(a.n, a.d);
    else {
      const head = (a.n === 1 ? '' : a.n) + H.sqrt(t);
      body = a.d === 1 ? head : H.frac(head, a.d);
    }
    return i === 0 ? (neg ? MINUS : '') + body : op(neg ? MINUS : '+') + body;
  }).join('');
}
