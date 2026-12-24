'use strict';
/* =========================================================
 *  画面で解く練習：入力した答えの読み取りと採点
 *    値が等しいか（文字式は複数の値を代入して比べる）と、
 *    答えの形（約分・同類項・因数分解・根号の簡単化など）を確かめる
 * ========================================================= */

function normInput(s) {
  return String(s)
    .replace(/²/g, '^2').replace(/³/g, '^3')
    .normalize('NFKC')
    .replace(/ルート|root|sqrt/gi, '√').replace(/パイ|\bpi\b/gi, 'π')
    .replace(/[−ー－‐–—―]/g, '-').replace(/[×✕*]/g, '*').replace(/÷/g, '/')
    .replace(/[，、]/g, ',').replace(/;/g, ',')
    .replace(/\s+/g, '')
    .replace(/次式$/, '')
    .replace(/(\d+)と(\d+)\/(\d+)/g, '($1+$2/$3)'); // 帯分数「2と1/3」
}

/** 答えのうしろの単位（cm・cm²・cm³・°・度・角形）をとる */
const noUnit = (s) => s.replace(/(?:cm(?:\^?[23])?|°|度|角形)$/, '');

/** 数量を表す式・符号つきの量の単位をとる（文字式の文字とまぎれないものだけ） */
const wordUnit = (s) => s.replace(/^(時速|分速|秒速|毎分|およそ|約)/, '').replace(/(分後|秒後|分間|回転|日|L|m\^3|kWh|通り|世帯|匹|語|回|円|人|個|こ|本|枚|冊|点|時間|分|秒|℃|°C|度|km|kg|cm(?:\^?[23])?|m|g)$/, '').replace(/^\((.+)\)$/, (m, x) => (/^[^()]*(\([^()]*\)[^()]*)*$/.test(x) ? x : m));
/** 不等号・等号の書き方をそろえる */
const normRel = (s) => s.replace(/≤|<=|=</g, '≦').replace(/≥|>=|=>/g, '≧');
/** 関係を表す式「3x+5≧20」→ [記号, いくつかの値での（左辺−右辺）] */
function parseRel(s, names) {
  const m = normRel(s).match(/^([^<>≦≧=]+)([<>≦≧=])([^<>≦≧=]+)$/);
  if (!m) return null;
  try {
    const [L, R] = [m[1], m[3]].map(x => parseExpr(tokenize(x))), vs = [...varsIn(R, varsIn(L))].sort();
    if (names && vs.join() !== names.join()) return null;
    const v = [[1.3, 2.1], [2.7, 0.6], [4.9, 3.4], [0.4, 5.2]].map(e => { const env = Object.fromEntries(vs.map((k, i) => [k, e[i % 2] + i])); return evalAll(L, env)[0] - evalAll(R, env)[0]; });
    return v.every(Number.isFinite) ? { s: m[2], v, vs } : null;
  } catch (e) { return null; }
}

/* ---------- 字句・構文解析 ---------- */
function tokenize(s) {
  const out = []; let i = 0;
  while (i < s.length) {
    const c = s[i];
    const m = /^\d+(\.\d+)?/.exec(s.slice(i));
    if (m) { out.push({ t: 'num', v: m[0] }); i += m[0].length; continue; }
    if (/[a-zA-Zℓπ]/.test(c)) { out.push({ t: 'id', v: c }); i++; continue; }
    if ('+-*/^()√±,='.includes(c)) { out.push({ t: c }); i++; continue; }
    throw new Error('使えない文字があります：' + c);
  }
  return out;
}
function parseExpr(tokens) {
  let p = 0;
  const peek = () => tokens[p], next = () => tokens[p++];
  const startsPrimary = (tk) => tk && (tk.t === 'num' || tk.t === 'id' || tk.t === '(' || tk.t === '√');
  function expr() {
    let a = term();
    while (peek() && (peek().t === '+' || peek().t === '-' || peek().t === '±')) {
      const o = next().t; a = { t: o === '±' ? 'pm' : 'add', o, a, b: term() };
    }
    return a;
  }
  function term() {
    let a = unary();
    for (;;) {
      const tk = peek();
      if (tk && (tk.t === '*' || tk.t === '/')) { next(); a = { t: tk.t === '*' ? 'mul' : 'div', a, b: unary() }; }
      else if (startsPrimary(tk)) a = { t: 'mul', a, b: power(), imp: true };
      else return a;
    }
  }
  function unary() {
    const tk = peek();
    if (tk && tk.t === '-') { next(); return { t: 'neg', a: unary() }; }
    if (tk && tk.t === '+') { next(); return unary(); }
    if (tk && tk.t === '±') { next(); return { t: 'upm', a: unary() }; }
    return power();
  }
  function power() {
    let a = primary();
    if (peek() && peek().t === '^') {
      next();
      let neg = false; if (peek() && peek().t === '-') { next(); neg = true; }
      const e = primary(); a = { t: 'pow', a, b: neg ? { t: 'neg', a: e } : e };
    }
    return a;
  }
  function primary() {
    const tk = next();
    if (!tk) throw new Error('式が途中で終わっています');
    if (tk.t === 'num') return { t: 'num', v: tk.v };
    if (tk.t === 'id') return { t: 'var', v: tk.v };
    if (tk.t === '(') { const e = expr(); if (!peek() || next().t !== ')') throw new Error('かっこが閉じていません'); return { t: 'par', a: e }; }
    if (tk.t === '√') return { t: 'sqrt', a: primary() };
    throw new Error('読み取れない記号：' + tk.t);
  }
  const e = expr();
  if (p !== tokens.length) throw new Error('読み取れない部分があります');
  return e;
}
/** 答え全体：{ 変数名(または ''): [式, ...] } */
function parseAnswer(s) {
  const toks = tokenize(s), segs = [[]];
  let depth = 0;
  for (const tk of toks) {
    if (tk.t === '(') depth++; if (tk.t === ')') depth--;
    if (tk.t === ',' && depth === 0) segs.push([]); else segs[segs.length - 1].push(tk);
  }
  const out = {}; let cur = '';
  for (const seg of segs) {
    if (!seg.length) continue;
    let body = seg;
    const eq = seg.findIndex(t => t.t === '=');
    if (eq >= 0) {
      if (eq !== 1 || seg[0].t !== 'id') throw new Error('「x = …」の形で書いてください');
      cur = seg[0].v; body = seg.slice(2);
    }
    if (!body.length) throw new Error('「=」のあとに答えを書いてください');
    (out[cur] = out[cur] || []).push(parseExpr(body));
  }
  if (!Object.keys(out).length) throw new Error('答えが空です');
  return out;
}

/** 方程式（いくつか）を読み、（左辺−右辺）の値をいくつかの x、y で求める。読めなければ null */
function parseEqs(s) {
  try {
    const l = s.split(',').filter(Boolean).map(e => {
      const d = e.split('='); if (d.length !== 2) throw new Error('=');
      const [L, R] = d.map(x => parseExpr(tokenize(x)));
      return [[1.3, 2.1], [2.7, -0.6], [-1.9, 3.4], [0.4, 5.2]].map(([x, y]) => evalAll(L, { x, y })[0] - evalAll(R, { x, y })[0]);
    });
    return l.length && l.every(v => v.every(Number.isFinite)) ? l : null;
  } catch (e) { return null; }
}

/* ---------- 計算 ---------- */
function evalAll(n, env) {
  const bin = (f) => { const A = evalAll(n.a, env), B = evalAll(n.b, env), r = []; for (const x of A) for (const y of B) r.push(f(x, y)); return r; };
  switch (n.t) {
    case 'num': return [parseFloat(n.v)];
    case 'var': return [env[n.v]];
    case 'par': return evalAll(n.a, env);
    case 'neg': return evalAll(n.a, env).map(x => -x);
    case 'upm': return evalAll(n.a, env).flatMap(x => [x, -x]);
    case 'sqrt': return evalAll(n.a, env).map(Math.sqrt);
    case 'add': return bin((x, y) => (n.o === '+' ? x + y : x - y));
    case 'pm': return bin((x, y) => [x + y, x - y]).flat();
    case 'mul': return bin((x, y) => x * y);
    case 'div': return bin((x, y) => x / y);
    case 'pow': return bin((x, y) => Math.pow(x, y));
  }
  return [NaN];
}
function varsIn(n, set = new Set()) {
  if (!n) return set;
  if (n.t === 'var') set.add(n.v);
  varsIn(n.a, set); varsIn(n.b, set);
  return set;
}
/** 多項式に直す（根号や文字でのわり算は null） */
function toPoly(n) {
  switch (n.t) {
    case 'num': { const [i, f = ''] = n.v.split('.'); return P.c(new Q(parseInt(i + f, 10), 10 ** f.length)); }
    case 'var': return P.v(n.v);
    case 'par': return toPoly(n.a);
    case 'neg': { const a = toPoly(n.a); return a && a.scale(-1); }
    case 'add': { const a = toPoly(n.a), b = toPoly(n.b); return a && b && (n.o === '+' ? a.add(b) : a.sub(b)); }
    case 'mul': { const a = toPoly(n.a), b = toPoly(n.b); return a && b && a.mul(b); }
    case 'div': { const a = toPoly(n.a), b = toPoly(n.b); if (!a || !b || b.size !== 1 || Object.keys(b.lead().v).length) return null; return a.scale(new Q(1).div(b.lead().c)); }
    case 'pow': { const a = toPoly(n.a), e = unpar(n.b); if (!a || e.t !== 'num' || e.v.includes('.')) return null; return a.pow(+e.v); }
  }
  return null;
}
const unpar = (n) => (n.t === 'par' ? unpar(n.a) : n);
function topTerms(n) { n = unpar(n); if (n.t === 'add') return topTerms(n.a) + topTerms(n.b); return 1; }
function factorsOf(n) { n = unpar(n); if (n.t === 'neg') return factorsOf(n.a); if (n.t === 'mul') return [...factorsOf(n.a), ...factorsOf(n.b)]; return [n]; }
function has(n, pred) { return !!n && (pred(n) || has(n.a, pred) || has(n.b, pred)); }
const isConst = (n) => varsIn(n).size === 0 && !has(n, x => x.t === 'sqrt');

/* ---------- 形のチェック ---------- */
function intLit(n) {
  n = unpar(n);
  if (n.t === 'neg' || n.t === 'upm') return intLit(n.a);
  return n.t === 'num' && !n.v.includes('.') ? +n.v : null;
}
function isNumLiteral(n) {
  n = unpar(n);
  while (n.t === 'neg' || n.t === 'upm') n = unpar(n.a);
  if (n.t === 'num') return { ok: true };
  if (n.t === 'div') {
    const a = intLit(n.a), b = intLit(n.b);
    if (a !== null && b !== null) {
      if (b === 1 || gcd(a, b) !== 1) return { ok: false, msg: '約分できます。できるだけ簡単な分数にしましょう。' };
      return { ok: true };
    }
  }
  return { ok: false, msg: '計算を最後までして、1つの数で答えましょう。' };
}
function checkForm(form, expAst, stuAst) {
  switch (form) {
    case 'num': case 'frac': return isNumLiteral(stuAst);
    case 'lit': { // ×、÷ を使わない書き方
      const nz = (n) => { n = unpar(n); return n.t === 'neg' ? nz(n.a) : n; };
      if (has(stuAst, x => x.t === 'mul' && !x.imp)) return { ok: false, msg: '× の記号をはぶいて書きましょう。' };
      if (has(stuAst, x => x.t === 'mul' && nz(x.b).t === 'num')) return { ok: false, msg: '数は文字の前に書きましょう。' };
      if (has(stuAst, x => x.t === 'mul' && nz(x.a).t === 'num' && +nz(x.a).v === 1)) return { ok: false, msg: '1 ははぶいて書きましょう（1a は a、−1a は −a）。' };
      if (has(stuAst, x => x.t === 'mul' && (() => { const l = factorsOf(x).map(unpar).map(y => (y.t === 'pow' ? unpar(y.a) : y)).filter(y => y.t === 'var').map(y => y.v); return new Set(l).size < l.length; })())) return { ok: false, msg: '同じ文字の積は、累乗で書きましょう（a×a は a²）。' };
      return { ok: true };
    }
    case 'sym': // ×、÷ を使った書き方
      if (has(stuAst, x => x.t === 'pow')) return { ok: false, msg: '累乗は、同じ文字をかける式で書きましょう（a² は a×a）。' };
      if (has(stuAst, x => x.t === 'mul' && x.imp)) return { ok: false, msg: 'はぶかれている × を書きましょう。' };
      return { ok: true };
    case 'elem': {
      // 小学校：仮分数でも帯分数（2と1/3）でもよい
      const lit = isNumLiteral(stuAst);
      if (lit.ok) return lit;
      const m = unpar(stuAst);
      if (m.t === 'add' && intLit(m.a) !== null && unpar(m.b).t === 'div') {
        const nn = intLit(unpar(m.b).a), dd = intLit(unpar(m.b).b);
        if (nn !== null && dd !== null && nn < dd) return gcd(nn, dd) === 1 ? { ok: true } : { ok: false, msg: '約分できます。できるだけ簡単な分数にしましょう。' };
      }
      return lit;
    }
    case 'mix': {
      // 帯分数で答える
      const m = unpar(stuAst);
      if (intLit(m) !== null) return { ok: true };
      if (m.t === 'add' && intLit(m.a) !== null && unpar(m.b).t === 'div') return checkForm('elem', expAst, stuAst);
      return { ok: false, msg: '帯分数で答えましょう（例：2と1/3）。' };
    }
    case 'impf': {
      const lit = isNumLiteral(stuAst);
      return lit.ok ? lit : { ok: false, msg: '仮分数で答えましょう（例：7/3）。' };
    }
    case 'dec':
      if (has(stuAst, x => x.t === 'div')) return { ok: false, msg: '小数で答えましょう。' };
      return isNumLiteral(stuAst);
    case 'fr':
      if (has(stuAst, x => x.t === 'num' && String(x.v).includes('.'))) return { ok: false, msg: '分数で答えましょう。' };
      return checkForm('elem', expAst, stuAst);
    case 'prime': {
      const fs = factorsOf(stuAst);
      const isPrime = (k) => { if (k < 2) return false; for (let i = 2; i * i <= k; i++) if (k % i === 0) return false; return true; };
      for (const f of fs) {
        const b = f.t === 'pow' ? unpar(f.a) : unpar(f);
        if (b.t !== 'num' || !isPrime(+b.v)) return { ok: false, msg: '素数だけの積で表しましょう。' };
      }
      return { ok: true };
    }
    case 'poly': {
      if (has(stuAst, x => x.t === 'mul' && (unpar(x.a).t === 'add' || unpar(x.b).t === 'add'))) return { ok: false, msg: 'かっこをはずして計算しましょう。' };
      if (has(stuAst, x => x.t === 'mul' && isConst(x.a) && isConst(x.b) && !x.imp)) return { ok: false, msg: '数どうしの計算を最後までしましょう。' };
      const ep = toPoly(expAst), sp = toPoly(stuAst);
      if (ep && sp && topTerms(stuAst) > ep.size) return { ok: false, msg: '同類項をまとめましょう。' };
      return { ok: true };
    }
    case 'fact': {
      const count = (ast) => {
        let n = 0;
        for (const f of factorsOf(ast)) {
          const base = f.t === 'pow' ? f.a : f, times = f.t === 'pow' ? +unpar(f.b).v : 1;
          const p = toPoly(base);
          if (!p) return -1;
          if (p.size >= 2) {
            let g = 0; for (const tm of p.t.values()) { if (!tm.c.isInt) return -1; g = gcd(g, tm.c.n); }
            if (g !== 1) return -2;
            n += times;
          }
        }
        return n;
      };
      const ce = count(expAst), cs = count(stuAst);
      if (cs === -2) return { ok: false, msg: 'かっこの中にまだ共通因数があります。' };
      if (cs !== ce) return { ok: false, msg: 'もっと因数分解できます（または展開した形になっています）。' };
      return { ok: true };
    }
    case 'rad': {
      const bad = has(stuAst, x => x.t === 'sqrt' && (() => { const a = unpar(x.a); if (a.t !== 'num') return true; const k = +a.v; return sqf(k)[0] !== 1 || k === 1; })());
      if (bad) return { ok: false, msg: '根号の中をできるだけ小さい自然数にしましょう。' };
      if (has(stuAst, x => x.t === 'div' && has(x.b, y => y.t === 'sqrt'))) return { ok: false, msg: '分母を有理化しましょう。' };
      if (has(stuAst, x => x.t === 'mul' && has(x.a, y => y.t === 'sqrt') && has(x.b, y => y.t === 'sqrt'))) return { ok: false, msg: '根号どうしの計算を最後までしましょう。' };
      const cnt = (a) => { let k = 0; (function w(n) { if (!n) return; if (n.t === 'sqrt') k++; w(n.a); w(n.b); })(a); return k; };
      if (cnt(stuAst) > cnt(expAst)) return { ok: false, msg: '同じ根号の項をまとめましょう。' };
      if (!has(expAst, x => x.t === 'sqrt')) return isNumLiteral(stuAst);
      return { ok: true };
    }
  }
  return { ok: true };
}

/* ---------- 値の比べ方 ---------- */
/** 生徒の答えの変数名を、正しい答えに合わせる（「x=」の省略を許す） */
function alignKeys(E_, S_) {
  const ek = Object.keys(E_), sk = Object.keys(S_);
  if (ek.length === 1 && sk.length === 1 && sk[0] === '') return { [ek[0]]: S_[''] };
  if (ek.length === 1 && ek[0] === '' && sk.length === 1) return { '': S_[sk[0]] };
  return S_;
}
/** 値が同じか（文字式はいくつかの値を代入して比べる）。{ok, msg} */
function sameValues(E_, S_) {
  const ek = Object.keys(E_);
  if (Object.keys(S_).length !== ek.length || ek.some(k => !S_[k])) return { ok: false, keys: true };
  const vars = new Set();
  for (const k of ek) { E_[k].forEach(a => varsIn(a, vars)); S_[k].forEach(a => varsIn(a, vars)); }
  const envs = [0, 1, 2].map(i => Object.fromEntries([...vars].map((v, j) => [v, 1.37 + 0.61 * i + 0.83 * j + 0.11 * i * j])));
  const sig = (asts) => {
    const out = [];
    for (const a of asts) {
      const per = envs.map(env => evalAll(a, env));
      for (let b = 0; b < per[0].length; b++) out.push(per.map(v => v[b]));
    }
    return out.sort((x, y) => x[0] - y[0]);
  };
  const close = (x, y) => Math.abs(x - y) <= 1e-7 * Math.max(1, Math.abs(x), Math.abs(y));
  for (const k of ek) {
    const a = sig(E_[k]), b = sig(S_[k]);
    if (a.length !== b.length) return { ok: false, count: true, msg: a.length > b.length ? '答えが足りません。' : '答えが多すぎます。' };
    for (let i = 0; i < a.length; i++) if (!a[i].every((v, j) => close(v, b[i][j]))) return { ok: false };
  }
  return { ok: true };
}

/* ---------- 採点 ----------
 *  ctx = { mis: [{a, msg}], u: 単元記号 }  … 不正解のときのヒントに使う
 */
function gradeAnswer(expected, input, form, ctx) {
  const raw = normInput(input);
  if (!raw) return { ok: false, empty: true, msg: '答えを入力してください。' };
  const exp = normInput(expected);
  if (/^m-/.test(form)) return gradeAnswer(expected, noUnit(raw), form.slice(2), ctx); // 図形の問題は、単位をつけてもよい
  if (form === 'pf') {
    // 証明の□・合同条件：順に「、」で区切って書く。AC＝CA、∠ABC＝∠CBA と書いてもよい
    const nz = (x) => x.replace(/が?(それぞれ|すべて)等しい$/, '').replace(/[A-Z]{2,3}/g, w => [w, [...w].reverse().join('')].sort()[0]);
    const a = exp.split(',').map(nz), b = raw.split(',').map(nz);
    if (a.join() === b.join()) return { ok: true };
    return { ok: false, msg: b.length < a.length ? '答えが足りません。順に「、」で区切って書きましょう。' : '図に印をつけて、対応する辺や角を確かめましょう。' };
  }
  if (/^u-/.test(form)) return gradeAnswer(wordUnit(exp), wordUnit(raw), form.slice(2), ctx); // 単位はつけてもつけなくてもよい
  if (form === 'ineq') {
    if (!/^[<>]$/.test(raw)) return { ok: false, msg: '不等号 ＜ か ＞ で答えましょう。' };
    return raw === exp ? { ok: true } : { ok: false, msg: '不等号の向きが逆です。負の数は、絶対値が大きいほど小さくなります。' };
  }
  if (form === 'order') {
    // 大小の並び「-5<-2<3」。大きい順に ＞ で書いてもよい
    const pr = (x) => { const g = x.includes('>'); if (g && x.includes('<')) return null; const l = x.split(/[<>,]/); try { const v = l.map(k => evalAll(parseExpr(tokenize(k)), {})[0]); return { v: g ? v.reverse() : v, c: x.includes(',') }; } catch (e) { return null; } };
    const a = pr(exp), b = pr(raw), eq = (p, q) => p.length === q.length && p.every((v, i) => Math.abs(v - q[i]) < 1e-9), so = (l) => [...l].sort((x, y) => x - y);
    if (!b || b.v.length < 2) return { ok: false, msg: '「-5<-2<3」のように、不等号の向きをそろえて書きましょう。' };
    if (eq(a.v, b.v)) return b.c ? { ok: false, close: true, msg: '順番は合っています。不等号を使って書きましょう。' } : { ok: true };
    return { ok: false, msg: eq(a.v, so(b.v)) ? '順番がちがいます。負の数は、絶対値が大きいほど小さくなります。' : '問題の数をすべて、1回ずつ使って書きましょう。' };
  }
  if (form === 'rel') {
    const a = parseRel(exp), b = parseRel(raw, a.vs), FL = { '<': '>', '>': '<', '≦': '≧', '≧': '≦', '=': '=' };
    if (!b) return { ok: false, msg: `問題の文字を使って、${a.s === '=' ? '＝' : '不等号'} のある式を書きましょう。` };
    const i = a.v.findIndex(v => Math.abs(v) > 1e-9), k = b.v[i] / a.v[i];
    if (!(Math.abs(k) > 1e-9) || !a.v.every((v, j) => Math.abs(b.v[j] - k * v) <= 1e-7 * Math.max(1, Math.abs(b.v[j])))) return { ok: false, msg: '左と右の式が、問題の数量に合っているか確かめましょう。' };
    if ((k > 0 ? b.s : FL[b.s]) === a.s) return { ok: true };
    return { ok: false, close: true, msg: a.s === '=' ? '等しい関係なので ＝ を使いましょう。' : '式は合っています。不等号の向きと、その数をふくむか（以上・以下／より大きい・未満）を確かめましょう。' };
  }
  if (form === 'str') { // 図をかく問題（まる付けは図と見くらべる）・立体の名前
    const z = (x) => x.replace(/すい/g, '錐').replace(/^正(?=.*[錐柱]$)/, '').replace(/^(直方体|立方体)$/, '四角柱');
    return z(raw) === z(exp) ? { ok: true } : { ok: false, msg: exp === '図' ? '解答の図と見くらべましょう。' : '立面図で柱か錐か、平面図で底面の形を見ましょう。' };
  }
  if (form === 'sel') {
    const ks = (x) => [...new Set(x.match(/[ア-オ]/g) || [])].sort().join(), a = ks(exp), b = ks(raw);
    if (!b) return { ok: false, msg: '「ア、ウ」のように、記号で答えましょう。' };
    return a === b ? { ok: true } : { ok: false, msg: b.length < a.length ? 'あてはまるものが、まだあります。' : '選んだものを、1つずつ確かめましょう。' };
  }
  if (form === 'cls') { // 階級「15以上20未満」
    const ns = (x) => (x.match(/\d+(\.\d+)?/g) || []).join(), a = ns(exp), b = ns(raw);
    return a === b ? { ok: true } : { ok: false, msg: '累積度数を使って、まん中の人がどの階級にはいるかを確かめましょう。' };
  }
  if (form === 'kana') {
    const ks = (x) => [...new Set(x.match(/[ア-エ]/g) || [])].sort().join(), a = ks(exp), b = ks(raw);
    if (!b) return { ok: false, msg: '「ア、ウ」のように、記号で答えましょう。' };
    return a === b ? { ok: true } : { ok: false, msg: b.length < a.length ? '無理数がまだあります。' : '分数で表せる数がまじっています。√ をはずせるかも確かめましょう。' };
  }
  if (form === 'raw') {
    const pairs = (s) => [...s.matchAll(/(\d+)\/\(?(\d+)/g)].map(m => m[1] + '/' + m[2]).join(',');
    const a = pairs(exp.replace(/[()]/g, '')), b = pairs(raw.replace(/[()]/g, ''));
    return a === b ? { ok: true } : { ok: false, msg: '分母をそろえた分数を、問題と同じ順に書きましょう（例：3/6, 1/6）。' };
  }
  if (form === 'degree') {
    const m = raw.match(/\d+/);
    return m && exp.startsWith(m[0]) ? { ok: true } : { ok: false, msg: 'いちばん次数の高い項の次数を答えましょう。' };
  }
  if (form === 'rem') {
    // あまりのあるわり算「7あまり3」（小数のわり算では「2.4あまり0.2」）
    const N = '(\\d+(?:\\.\\d+)?)';
    const pr = (x) => { const m = x.match(new RegExp(`^${N}(?:あまり|余り|\\.\\.\\.|…)${N}$`)); return m ? [+m[1], +m[2]] : /^\d+(\.\d+)?$/.test(x) ? [+x, 0] : null; };
    const a = pr(exp), b = pr(raw);
    if (!b) return { ok: false, msg: '「7あまり3」のように、商とあまりを書きましょう。' };
    if (a[0] === b[0] && a[1] === b[1]) return { ok: true };
    if (a[0] === b[0]) return { ok: false, msg: '商は合っています。あまりを確かめましょう。' };
    return { ok: false, msg: 'わる数×商＋あまり＝わられる数 になるか、あまりがわる数より小さいかを確かめましょう。' };
  }
  if (form === 'big') {
    // 大きな数「83万」「3億5000万」（数字だけでもよい）
    const big = (x) => { if (/^\d+$/.test(x)) return +x; const m = x.match(/^(?:(\d+)兆)?(?:(\d+)億)?(?:(\d+)万)?(\d+)?$/); return m && x ? (+m[1] || 0) * 1e12 + (+m[2] || 0) * 1e8 + (+m[3] || 0) * 1e4 + (+m[4] || 0) : null; };
    const a = big(exp), b = big(raw);
    if (b === null) return { ok: false, msg: '「83万」や「3億5000万」のように書きましょう。' };
    return a === b ? { ok: true } : { ok: false, msg: '万・億がいくつ分かで考えて、位を確かめましょう。' };
  }
  if (form === 'eqn') {
    // 文章題の方程式：両辺を入れかえたり、何倍かしたりした式も正解にする
    const a = parseEqs(exp), b = parseEqs(raw);
    if (!b) return { ok: false, msg: '「3x+5=20」のように、＝ のある式を書きましょう。' };
    if (b.length < a.length) return { ok: false, msg: '方程式が足りません。2つ書きましょう。' };
    const same = (p, q) => { const i = p.findIndex(v => Math.abs(v) > 1e-9), k = q[i] / p[i]; return Math.abs(k) > 1e-9 && p.every((v, j) => Math.abs(q[j] - k * v) <= 1e-7 * Math.max(1, Math.abs(q[j]))); };
    return a.length === b.length && a.every(p => b.some(q => same(p, q))) ? { ok: true } : { ok: false, msg: '等しい関係にあるものを、もう一度さがしてみましょう。' };
  }
  if (form === 'ws' || form === 'wset') {
    // 文章題の答え：単位をつけてもよい（wset は順番を問わない）
    const ls = (x) => (x.replace(/^[a-z]=|,[a-z]=/g, ',').match(/-?\d+(\.\d+)?/g) || []).map(Number), so = (l) => [...l].sort((x, y) => x - y).join();
    const a = ls(exp), b = ls(raw);
    if (a.join() === b.join() || (form === 'wset' && so(a) === so(b))) return { ok: true };
    if (!b.length) return { ok: false, msg: '数で答えましょう。' };
    if (so(a) === so(b)) return { ok: false, close: true, msg: '数は合っています。問題で聞かれている順に答えましょう。' };
    return { ok: false, msg: b.length < a.length ? '答えが足りません。' : '求めた数を問題の文にあてはめて、合うか確かめましょう。' };
  }
  if (form === 'ratio') {
    // 比「2:3」
    const pr = (x) => { const m = x.match(/^(\d+(?:\.\d+)?):(\d+(?:\.\d+)?)$/); return m ? [+m[1], +m[2]] : null; };
    const a = pr(exp), b = pr(raw);
    if (!b) return { ok: false, msg: '「2:3」のように、比の形で書きましょう。' };
    if (a[0] === b[0] && a[1] === b[1]) return { ok: true };
    if (Math.abs(a[0] * b[1] - a[1] * b[0]) < 1e-9 * Math.max(1, a[0] * b[1])) return { ok: false, close: true, msg: '値は合っています。できるだけ小さい整数の比にしましょう。' };
    return { ok: false, msg: '比の両方に同じ数をかけたり、同じ数でわったりしても比は等しくなります。' };
  }
  if (form === 'set' || form === 'nums') {
    // 数の並び「1, 2, 3, 6」（set は順番を問わない）
    const ls = (x) => x.split(',').filter(Boolean);
    const a = ls(exp), b = ls(raw);
    if (!b.every(x => /^[+-]?\d+$/.test(x))) return { ok: false, msg: '「1, 2, 3」のように、数を「、」で区切って書きましょう。' };
    const A = form === 'set' ? [...a].sort((x, y) => x - y) : a, B = form === 'set' ? [...b].sort((x, y) => x - y) : b;
    if (A.length === B.length && A.every((x, i) => +x === +B[i])) return { ok: true };
    if (B.length < A.length) return { ok: false, msg: '足りない数があります。' };
    if (B.length > A.length) return { ok: false, msg: 'よけいな数が入っています。' };
    return { ok: false, msg: form === 'nums' ? '小さい順に書けているか、計算を確かめましょう。' : 'まちがっている数があります。' };
  }
  let E_, S_;
  try { E_ = parseAnswer(exp); } catch (e) { return { ok: false, msg: '（この問題は自動採点できません）' }; }
  try { S_ = alignKeys(E_, parseAnswer(raw)); } catch (e) { return { ok: false, msg: e.message }; }
  const ek = Object.keys(E_);
  const r = sameValues(E_, S_);
  if (r.keys) {
    return { ok: false, msg: ek.length > 1 ? `${ek.join('、')} の値をすべて答えましょう（例：${ek.map((k, i) => `${k}=${i + 1}`).join(', ')}）。` : `「${ek[0]} = …」の形で答えましょう。` };
  }
  if (!r.ok) {
    const hint = ctx ? diagnose(E_, S_, raw, ctx) : null;
    return { ok: false, msg: hint || r.msg };
  }
  // 形のチェック
  for (const k of ek) {
    for (let i = 0; i < S_[k].length; i++) {
      const c = checkForm(form, E_[k][Math.min(i, E_[k].length - 1)], S_[k][i]);
      if (!c.ok) return { ok: false, close: true, msg: '値は合っています。' + (c.msg || '') };
    }
  }
  return { ok: true };
}

/* ---------- よくある間違いの見分け ---------- */
const SIGN_HINT = {
  A: 'ひく数の符号や、かっこの前の符号を確かめましょう。', S: 'ひく数の符号や、かっこの前の符号を確かめましょう。',
  B: '負の数を奇数個かけると −、偶数個なら ＋ です。', C: '負の数を奇数個かけると −、偶数個なら ＋ です。',
  D: '−3² と (−3)² のちがいに注意しましょう。',
  F: '移項すると符号が変わることに注意しましょう。', I: '移項すると符号が変わることに注意しましょう。',
  M: '移項すると符号が変わることに注意しましょう。', N: '移項すると符号が変わることに注意しましょう。',
  H: '負の数を代入するときは、かっこをつけて計算しましょう。', L: '負の数を代入するときは、かっこをつけて計算しましょう。',
};
const TERM_SIGN_HINT = 'かっこの前が − のときは、かっこの中のすべての項の符号を変えます。';
function mapVals(E_, f) { return Object.fromEntries(Object.entries(E_).map(([k, list]) => [k, list.map(f)])); }
function diagnose(E_, S_, raw, ctx) {
  // 1. 問題ごとの、よくある間違いの答え
  for (const m of ctx.mis || []) {
    try { if (sameValues(alignKeys(E_, parseAnswer(normInput(m.a))), S_).ok) return m.msg; } catch (e) { /* ignore */ }
  }
  const keys = Object.keys(E_);
  const neg = (a) => ({ t: 'neg', a: { t: 'par', a } });
  // 2. 解の符号（二次方程式など、答えが2つ以上）
  if (keys.length === 1 && E_[keys[0]].length >= 2 || (keys.length === 1 && E_[keys[0]].some(a => has(a, x => x.t === 'pm' || x.t === 'upm')))) {
    const k = keys[0];
    if (sameValues({ [k]: E_[k].map(neg) }, S_).ok) return '解の符号が逆です。(x＋a)(x−b)＝0 の解は x＝−a, b です。';
    for (let i = 0; i < E_[k].length; i++) {
      if (sameValues({ [k]: E_[k].map((a, j) => (j === i ? neg(a) : a)) }, S_).ok) return '解の1つの符号がちがいます。かっこの中の数と、解の符号は逆になります。';
    }
  }
  // 3. 全体の符号が逆
  if (sameValues(mapVals(E_, neg), S_).ok) return '答えの符号が逆です。' + (SIGN_HINT[ctx.u] || '');
  // 4. x と y の入れかわり
  if (keys.length === 2 && sameValues({ [keys[0]]: E_[keys[1]], [keys[1]]: E_[keys[0]] }, S_).ok) return `${keys[0]} と ${keys[1]} の値が入れかわっています。`;
  // 5. 逆数
  if (sameValues(mapVals(E_, a => ({ t: 'div', a: { t: 'num', v: '1' }, b: { t: 'par', a } })), S_).ok) return '逆数になっていませんか。わり算は、わる数の逆数をかけます。';
  // 6. 多項式として比べる
  if (keys.length === 1 && E_[keys[0]].length === 1 && S_[keys[0]].length === 1) {
    const ep = toPoly(E_[keys[0]][0]), sp = toPoly(S_[keys[0]][0]);
    if (ep && sp && ep.size >= 1) {
      const et = new Map([...ep.t].map(([k, t]) => [k, t.c])), st = new Map([...sp.t].map(([k, t]) => [k, t.c]));
      const sameKeys = et.size === st.size && [...et.keys()].every(k => st.has(k));
      if (sameKeys && et.size >= 2) {
        const diffSign = [...et].filter(([k, c]) => !c.eq(st.get(k)));
        if (diffSign.length && diffSign.every(([k, c]) => c.neg().eq(st.get(k)))) {
          return ctx.u === 'P' ? 'かっこの中の符号を確かめましょう。展開して元の式にもどるか確かめるとよいです。' : '符号がちがう項があります。' + TERM_SIGN_HINT;
        }
        if (diffSign.length === 1) return '係数がちがう項が1つあります。その項の計算をもう一度確かめましょう。';
      }
      if (st.size < et.size && [...st].every(([k, c]) => et.has(k) && c.eq(et.get(k)))) {
        return ctx.u === 'O' ? '項が足りません。(a＋b)²＝a²＋2ab＋b² です。2ab の項を忘れていませんか。' : '項が足りません。かっこの中のすべての項にかけましたか。';
      }
      // 係数は同じで、指数だけがちがう（単項式）
      if (et.size === 1 && st.size === 1) {
        const [[ek2, ec]] = [...ep.t], [[sk2, sc]] = [...sp.t];
        const ev_ = ec.v, sv_ = sc.v;
        const sameLetters = Object.keys(ev_).sort().join() === Object.keys(sv_).sort().join();
        if (ec.c.eq(sc.c) && sameLetters && ek2 !== sk2) return '指数を確かめましょう。x²×x³＝x⁵（指数はたし算）、(x²)³＝x⁶ です。';
        if (!ec.c.eq(sc.c) && ek2 === sk2) return '文字の部分は合っています。係数の計算を確かめましょう。';
      }
    }
  }
  return null;
}

/* ---------- 入力した答えを数式の形で表示 ---------- */
function astToHTML(n) {
  const q = (x) => (x.t === 'par' ? astToHTML(x.a) : astToHTML(x));
  switch (n.t) {
    case 'num': return n.v;
    case 'var': return H.v(n.v);
    case 'par': return '(' + astToHTML(n.a) + ')';
    case 'neg': return MINUS + astToHTML(n.a);
    case 'upm': return '±' + astToHTML(n.a);
    case 'sqrt': return H.sqrt(q(n.a));
    case 'add': return astToHTML(n.a) + op(n.o === '+' ? '+' : MINUS) + astToHTML(n.b);
    case 'pm': return astToHTML(n.a) + op('±') + astToHTML(n.b);
    case 'mul': return astToHTML(n.a) + (n.imp ? '' : op('×')) + astToHTML(n.b);
    case 'div': return n.a.t === 'neg' ? MINUS + H.frac(q(n.a.a), q(n.b)) : H.frac(q(n.a), q(n.b));
    case 'pow': return astToHTML(n.a) + H.sup(q(n.b));
  }
  return '';
}
/** 入力を読み取った結果の表示。{ html } または { err } */
const esc0 = (s) => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
function previewAnswer(input) {
  const raw = noUnit(normInput(input));
  if (!raw) return null;
  if (/[<>≦≧≤≥]/.test(raw) || (/^[^=,]*[^=,a-zA-Z][^=,]*=[^=,]+$|^[^=,]+=[^=,]*[a-zA-Z][^=,]*$/.test(raw) && parseRel(raw))) { // 不等号のある答え・等式
    const h = normRel(raw).split(/([<>≦≧=])/).map(x => { if (/^[<>≦≧=]$/.test(x)) return op({ '<': '＜', '>': '＞' }[x] || x); if (!x) return ''; try { return astToHTML(parseExpr(tokenize(x))); } catch (e) { return null; } });
    return h.includes(null) ? { err: '式を読み取れません' } : { html: h.join('') };
  }
  if (/^図$|[柱錐球]$/.test(raw)) return { html: esc0(raw) };
  if (/^[ア-オ,]+$/.test(raw)) return { html: raw.replace(/,/g, '，') };
  if (/[∠△組は≡∽∥⊥辺]|[A-Z]{2}/.test(raw)) return { html: esc0(raw).replace(/,/g, '、') };
  if (/[万億兆:]/.test(raw)) return { html: esc0(raw).replace(/:/g, '：') };
  if (/^\d+(\.\d+)?[^\d,]*以上\d+(\.\d+)?[^\d,]*未満$/.test(raw)) return { html: esc0(raw).replace('以上', '以上 ') };
  if (/あまり|余り/.test(raw)) return { html: esc0(raw).replace(/(あまり|余り)/, ' あまり ') };
  try {
    const A = parseAnswer(raw);
    const parts = Object.entries(A).map(([k, list]) => (k ? H.v(k) + op('=') : '') + list.map(astToHTML).join('，'));
    return { html: parts.join('，　') };
  } catch (e) {
    if (parseEqs(raw)) return { html: raw.split(',').filter(Boolean).map(q => q.split('=').map(x => astToHTML(parseExpr(tokenize(x)))).join(op('='))).join('，　') };
    const w = wordUnit(raw); if (w !== raw && w) { const r = previewAnswer(w); if (r && r.html) return { html: r.html + ' <small>' + esc0(raw.slice(raw.lastIndexOf(w) + w.length)) + '</small>' }; }
    return { err: e.message };
  }
}
