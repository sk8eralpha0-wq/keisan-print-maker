'use strict';
/* =========================================================
 *  型・条件の扱い、プリントのコード、問題の並びと生成
 *  （画面に依存しないので tests/run.js からも読み込む）
 * ========================================================= */

const MAX_TOTAL = 40;
/** 作成ルールの版。コードに入れて、配ったプリントをいつでも同じ問題で作り直せるようにする。
 *  問題の出方が変わる修正（型の追加・数の範囲・並び方など）をするときは、
 *  この数を1つ上げ、古い版の作り方も o.ver（makeProblem）や st.ver で分けて残すこと。
 *  版の記録：
 *    1 … 最初の版（2026-12-11）
 *    2 … 正負の数の加法・減法 LV1「かっこなし」で、先頭が負の数か答えが負の数になる問題だけを出す（2026-12-11）
 *    3 … 同 LV2「かっこなし」で、先頭が負の数か、途中・答えで負の数になる問題だけを出す（2026-12-11）
 *    4 … 同 LV1 に型「同符号の加法」「異符号の加法」を追加（ステップ学習用。2026-12-11）
 *    5 … 計算たしかめミックスの形の型を追加（中かっこ・分数の係数・解の公式（答えに√）など。2026-12-11）
 *    6 … 計算たしかめミックス全60枚の残りの形を追加（分数と小数・代入法 x＝…・(√a＋√b)² など。2026-12-11）
 *    7 … 小学校の計算の単元（0A〜0L：整数・小数・分数の四則、計算の順序、かっこ、筆算）を追加（2026-12-11）
 *    8 … 図形の証明（2E・3F）に場面を追加（合同27・相似16）。点の名前・上下の向きもふやす（2026-12-24）
 *    9 … 「単元ごとに並べる」の順を、中学校で学ぶ順（u.ord）にする。問題の作り方は版8と同じ（2026-12-24）
 *   10 … 「反比例のグラフをかく」で、目もりの点が3つ以上とれる式だけを出し、点が入るように座標軸の範囲を広げる（2026-12-24） */
const RULE_VER = 10;
/* ---------- 学ぶ順 ---------- */
/** 中学の単元を、教科書の章の順に並べたもの（一覧の見出しと、プリントの並びに使う）。
 *  u.idx は問題を作る種に使うので変えない。並べる順はここの u.ord を使う */
const CHAPTERS = {
  1: [['正の数・負の数', ['1F', 'A', 'B', 'D', 'C', 'E']], ['文字と式', ['1G', 'H', 'G']], ['方程式', ['I', 'F', '1C']],
    ['比例と反比例', ['1A', '1B', '1I']], ['平面図形', ['1J', '1D']], ['空間図形', ['1K', '1E']], ['データの活用', ['1H']]],
  2: [['式の計算', ['J', 'K', 'L', 'M']], ['連立方程式', ['N', '2C']], ['一次関数', ['2A', '2B', '2H']], ['図形の性質と合同', ['2D', '2E']], ['確率', ['2F']], ['箱ひげ図', ['2G']]],
  3: [['式の展開と因数分解', ['O', 'P']], ['平方根', ['3G', 'Q']], ['二次方程式', ['R', '3B']], ['関数 y＝ax²', ['3A', '3I']],
    ['相似な図形', ['3C', '3F']], ['円', ['3D']], ['三平方の定理', ['3E']], ['標本調査', ['3H']]],
};
/** テーマ別の練習も、習う順に（約分 → 正負の数 → 累乗 → 文字式 → 単項式 → 展開 → 平方根） */
const THEME_ORDER = ['T', 'S', 'W', 'V', 'U', 'X', 'Z', 'Y'];
[...UNITS.filter(u => u.g === G_ELEM).map(u => u.id), ...THEME_ORDER, ...[1, 2, 3].flatMap(g => CHAPTERS[g].flatMap(([, ids]) => ids))]
  .forEach((id, i) => { UNIT_BY_ID[id].ord = i; });
const byOrd = (a, b) => a.ord - b.ord;

/* ---------- 型・条件 ---------- */
const LVS = [1, 2, 3];
/** レベルの選び方。L・H・J は2つのレベルを半分ずつ、M は1問ごとに LV1〜3 からランダム（コードの1文字目にもなる） */
const LV_SETS = { 1: [1], 2: [2], 3: [3], L: [1, 2], H: [2, 3], J: [1, 3], M: LVS };
const levelsOf = (level) => LV_SETS[level] || [1];
const levelName = (level) => (level === 'M' ? 'MIX' : 'LV' + levelsOf(level).join('＋'));
/** 型が使えるようになった版。あとから追加した型は単元に since: { 'レベル-型番号': 版 } と書く */
const typeSince = (u, lv, t) => (u.since && u.since[`${lv}-${t}`]) || 1;
/** 型の選択を記録するビットの位置。最初からある型は LV1 から順に、
 *  あとから追加した型（since）は版の順に最後へ置き、古いコードの型の選択がずれないようにする */
function typeBit(u, lv, t) {
  if (!u._bits) {
    const all = [];
    for (const l of LVS) u.types[l].forEach((_, k) => all.push({ l, k, v: typeSince(u, l, k) }));
    const order = [...all.filter(x => x.v === 1), ...all.filter(x => x.v > 1).sort((a, b) => a.v - b.v)];
    u._bits = {}; order.forEach((x, b) => { u._bits[`${x.l}-${x.k}`] = b; });
  }
  return u._bits[`${lv}-${t}`];
}
/** その版で選べる型すべてのビット */
function fullMask(u, ver = RULE_VER) {
  let m = 0;
  for (const l of LVS) u.types[l].forEach((_, k) => { if (typeSince(u, l, k) <= ver) m |= 1 << typeBit(u, l, k); });
  return m;
}
const maskOf = (st, u) => (st.types[u.id] ?? fullMask(u, st.ver || RULE_VER));
/** 型ごとの問題数の指定。st.tn[単元] = { 'レベル-型番号': 問題数 }。なければ null（型をまんべんなく出す）。
 *  指定があるとき、st.counts[単元] はその合計にそろえておく（syncTn） */
function tnList(st, u) {
  const m = !u.drill && st.tn && st.tn[u.id]; if (!m) return null;
  const out = [];
  for (const l of LVS) u.types[l].forEach((_, t) => { const n = Math.floor(+m[`${l}-${t}`]) || 0; if (n > 0) out.push({ l, t, n }); });
  return out.length ? out : null;
}
const tnSum = (l) => (l || []).reduce((s, x) => s + x.n, 0);
/** 比をなるべく変えずに、n の合計を total にする（端数は大きい順に1問ずつ。0問になったものは外す） */
function scaleN(list, total) {
  const S = tnSum(list), a = list.map((x, i) => { const v = x.n * total / S; return { ...x, i, n: Math.floor(v), r: v - Math.floor(v) }; });
  let left = total - tnSum(a);
  for (const x of [...a].sort((p, q) => q.r - p.r || p.i - q.i)) { if (left <= 0) break; x.n++; left--; }
  return a.filter(x => x.n > 0);
}
const scaleTn = (list, total) => Object.fromEntries(scaleN(list, total).map(x => [`${x.l}-${x.t}`, x.n]));
/** 単元の問題数やレベルが変わったあとに、型ごとの指定をそれに合わせる。レベルに合わなくなって外した単元を返す */
function syncTn(st) {
  const off = [];
  for (const id of Object.keys(st.tn || {})) {
    const u = UNIT_BY_ID[id], l = u && tnList(st, u), n = st.counts[id] || 0;
    if (l && n && l.some(x => !levelsOf(st.level).includes(x.l))) { delete st.tn[id]; off.push(id); }
    else if (!l ? n > 0 : !n) delete st.tn[id]; // 0問どうしなら、入力の途中なので残す
    else if (l && tnSum(l) !== n) st.tn[id] = scaleTn(l, n);
  }
  return off;
}
function enabledTypes(st, u, lv) {
  if (u.drill) return [0];
  const tn = tnList(st, u); if (tn) return tn.filter(x => x.l === lv).map(x => x.t);
  const m = maskOf(st, u);
  return u.types[lv].map((_, t) => t).filter(t => (m >> typeBit(u, lv, t)) & 1);
}
/** 項の数（数の個数）の選択。未選択なら null（レベルどおり） */
const termMaskFull = (u) => (u.terms ? (1 << (u.terms.max - u.terms.min + 1)) - 1 : 0);
function termList(st, u) {
  const m = u.terms ? ((st.terms || {})[u.id] || 0) & termMaskFull(u) : 0;
  if (!m) return null;
  const out = []; for (let k = u.terms.min; k <= u.terms.max; k++) if ((m >> (k - u.terms.min)) & 1) out.push(k);
  return out;
}
const cfgOf = (st, u) => (u.drill ? { ...drillDefaults(u), ...(st.cfgs[u.id] || {}) } : null);

/* ---------- コード（プリントを再現する文字列） ----------
 *  レベル lv: 1・2・3、L＝LV1と2、H＝LV2と3、J＝LV1と3、M＝MIX（LV1〜3）
 *  通常:   {lv}{T|F}{G|S}{版}-{単元.単元...}-{シード}[~番号.回数,...]
 *          単元 = 記号 + 問題数(36進) [+ *項の数の選択] [+ _型の選択 または _特化練習の条件]
 *          型ごとに問題数を決めたとき：単元 = 記号 [+ *項の数の選択] + _型の番号と問題数*型の番号と問題数…（例：0E_03*1A ＝ 3問と10問）
 *  再練習: R{T|F}G{版}-{記号 レベル 型 [X個数] [*項の数] [_条件]...}-{シード}
 *  例：1TG1-A5.B5-7KQ2P（中1 LV1・整数のみ・単元順・版1）、1TG7-0A5.0J5-7KQ2P（小学校の単元）
 *  B〜D版：シードのあとに -B / -C / -D（例：1TG1-A5.B5-7KQ2P-B）。A版と同じ型の並びで、数だけがちがう
 */
const VLETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];
/** その版（0=A〜3=D）の「1問だけ作り直し」の回数。st.variant の版は 番号、ほかの版は '版:番号' で持つ */
function rerollsOf(st, v = st.variant || 0) {
  const out = {};
  for (const [k, n] of Object.entries(st.rerolls || {})) {
    if (!(n > 0)) continue;
    if (v === (st.variant || 0) && /^\d+$/.test(k)) out[k] = n;
    else if (k.startsWith(v + ':')) out[k.slice(2)] = n;
  }
  return out;
}
/*
 */
function toCode(st, v = st.variant || 0) {
  const f = (st.intOnly ? 'T' : 'F') + st.order;
  let head, ents = [];
  if (st.retry) {
    head = 'R' + f;
    for (const x of st.retry) {
      const u = UNIT_BY_ID[x.u];
      const key = x.u + x.l + (x.t || 0).toString(36).toUpperCase(), nt = x.n ? '*' + x.n.toString(36).toUpperCase() : '', cfg = u.drill ? '_' + encodeCfg(u, x.cfg || {}) : '';
      const last = ents[ents.length - 1];
      if (last && last.key === key && last.nt === nt && last.cfg === cfg) last.n++; else ents.push({ key, nt, cfg, n: 1 });
    }
    ents = ents.map(e => e.key + (e.n > 1 ? 'X' + e.n.toString(36).toUpperCase() : '') + e.nt + e.cfg);
  } else {
    head = st.level + f;
    for (const u of UNITS) {
      const n = st.counts[u.id] || 0; if (!n) continue;
      let tok = '';
      if (u.drill) { const c = encodeCfg(u, cfgOf(st, u)); if (c !== encodeCfg(u, drillDefaults(u))) tok = '_' + c; }
      else if (maskOf(st, u) !== fullMask(u, st.ver || RULE_VER)) tok = '_' + maskOf(st, u).toString(36).toUpperCase();
      const tm = termList(st, u) ? '*' + (st.terms[u.id] & termMaskFull(u)).toString(36).toUpperCase() : '';
      const tn = tnList(st, u);
      if (tn) ents.push(u.id + tm + '_' + tn.map(x => (typeBit(u, x.l, x.t).toString(36) + x.n.toString(36)).toUpperCase()).join('*'));
      else ents.push(u.id + n.toString(36).toUpperCase() + tm + tok);
    }
  }
  let code = `${head}${(st.ver || RULE_VER).toString(36).toUpperCase()}-${ents.join('.') || '0'}-${st.seed.toString(36).toUpperCase().padStart(5, '0')}`;
  if (v > 0) code += '-' + VLETTERS[v];
  const rr = Object.entries(rerollsOf(st, v)).map(([k, n]) => `${k}.${n}`);
  if (rr.length) code += '~' + rr.join(',');
  return code;
}
/** 「型の番号＋問題数」の並びを { 'レベル-型番号': 問題数 } に直す。読めなければ null */
function decodeTn(u, tok, ver) {
  const at = {}, m = {}; let sum = 0;
  for (const l of LVS) u.types[l].forEach((_, t) => { if (typeSince(u, l, t) <= ver) at[typeBit(u, l, t)] = `${l}-${t}`; });
  for (const e of tok.split('*')) {
    const x = /^([0-9A-Z])([0-9A-Z]{1,2})$/.exec(e), k = x && at[parseInt(x[1], 36)], n = x ? parseInt(x[2], 36) : 0;
    if (!k || !(n > 0) || m[k]) return null;
    m[k] = n; sum += n;
  }
  return sum <= MAX_TOTAL ? m : null;
}
function fromCode(code) {
  const m = String(code).trim().toUpperCase().replace(/\s+/g, '').match(/^([123HJLMR])([TF])([GS])([1-9A-Z])-([0-9A-Z._*]+)-([0-9A-Z]{1,7})(?:-([B-J]))?(?:~([0-9.,]+))?$/);
  if (!m) return null;
  const [, lv, f, ord, vs, spec, seed, vl, rr] = m;
  const ver = parseInt(vs, 36);
  if (ver > RULE_VER) return null; // これより新しい版のコード
  const out = { ver, variant: vl ? VLETTERS.indexOf(vl) : 0, intOnly: f === 'T', order: ord, seed: parseInt(seed, 36), rerolls: {}, counts: {}, types: {}, cfgs: {}, terms: {}, tn: {}, retry: null, level: lv === 'R' ? '1' : lv };
  const ents = spec.split('.');
  if (spec !== '0') {
    if (lv === 'R') out.retry = [];
    for (const ent of ents) {
      const [h0, tok] = ent.split('_');
      const [h, nt] = (h0 || '').split('*');
      if (lv === 'R') {
        const e = /^(\d[A-Z]|[A-Z])([1-3])([0-9A-Z])(?:X([0-9A-Z]+))?$/.exec(h || '');
        if (!e || !UNIT_BY_ID[e[1]]) return null;
        const u = UNIT_BY_ID[e[1]], l = +e[2], t = Math.min(parseInt(e[3], 36), u.types[l].length - 1);
        const n = e[4] ? parseInt(e[4], 36) : 1;
        const tn = nt && u.terms ? Math.min(u.terms.max, Math.max(u.terms.min, parseInt(nt, 36) || 0)) : 0;
        for (let k = 0; k < n && out.retry.length < MAX_TOTAL; k++) {
          const x = { u: u.id, l, t, cfg: u.drill ? decodeCfg(u, tok) : null };
          if (tn) x.n = tn;
          out.retry.push(x);
        }
      } else {
        // 単元の記号は1文字（中学）か、数字＋1文字（小学校。例：0A）
        const il = /^\d/.test(h || '') ? 2 : 1;
        const u = UNIT_BY_ID[(h || '').slice(0, il)];
        let n = parseInt((h || '').slice(il), 36);
        if (u && !u.drill && h.length === il && tok) { // 型ごとの問題数
          const m = decodeTn(u, tok, ver); if (!m) return null;
          out.tn[u.id] = m; n = tnSum(tnList(out, u));
        }
        if (!u || !(n > 0)) return null;
        out.counts[u.id] = Math.min(MAX_TOTAL, n);
        if (nt && u.terms) { const tm = parseInt(nt, 36) & termMaskFull(u); if (tm) out.terms[u.id] = tm; }
        if (tok && u.drill) out.cfgs[u.id] = decodeCfg(u, tok);
        else if (tok && !out.tn[u.id]) { const mk = parseInt(tok, 36) & fullMask(u, ver); if (mk) out.types[u.id] = mk; }
      }
    }
  }
  if (rr) for (const e of rr.split(',')) { const [i, n] = e.split('.').map(Number); if (i >= 0 && n > 0) out.rerolls[i] = n; }
  if (!out.seed) return null;
  return out;
}

/* ---------- 問題の並び（スロット）と生成 ---------- */
function buildSlots(st) {
  if (st.retry) return st.retry.slice(0, MAX_TOTAL).map(x => (x.n ? { u: x.u, l: x.l, t: x.t || 0, cfg: x.cfg || null, n: x.n } : { u: x.u, l: x.l, t: x.t || 0, cfg: x.cfg || null }));
  const rng = new Rng(hashInts(st.seed, 99));
  let slots = [];
  const pair = levelsOf(st.level).length === 2 ? levelsOf(st.level) : null, allL = {}; // 2つのレベルを半分ずつ
  const v9 = (st.ver || RULE_VER) >= 9, no = (id) => (v9 ? UNIT_BY_ID[id].ord : UNIT_BY_ID[id].idx); // 版8までは単元を足した順
  for (const u of v9 ? [...UNITS].sort(byOrd) : UNITS) {
    const n = st.counts[u.id] || 0;
    const bags = {}, tl = termList(st, u);
    let tbag = [];
    const unitL = {};
    const tn = tnList(st, u), fixed = tn && tn.flatMap(x => Array.from({ length: x.n }, () => x)); // 型ごとの問題数が決まっているとき
    for (let i = 0; i < n; i++) {
      let l = fixed ? fixed[i % fixed.length].l : st.level === 'M' || pair ? 0 : +st.level;
      if (!l && pair) { // 単元の中で半分ずつ。同じ数なら全体で少ないほう、それも同じならやさしいほう
        const ls = pair.filter(x => enabledTypes(st, u, x).length);
        l = (ls.length ? ls : [...pair]).sort((a, b) => (unitL[a] || 0) - (unitL[b] || 0) || (allL[a] || 0) - (allL[b] || 0) || a - b)[0];
      }
      if (!l) { const ls = LVS.filter(x => enabledTypes(st, u, x).length); l = rng.pick(ls.length ? ls : LVS); }
      unitL[l] = (unitL[l] || 0) + 1; allL[l] = (allL[l] || 0) + 1;
      // 選んだ型をまんべんなく出す
      if (!fixed && (!bags[l] || !bags[l].length)) {
        let ts = enabledTypes(st, u, l); if (!ts.length) ts = u.types[l].map((_, t) => t);
        bags[l] = rng.shuffle([...ts]);
      }
      const slot = { u: u.id, l, t: fixed ? fixed[i % fixed.length].t : bags[l].pop(), cfg: cfgOf(st, u) };
      // 項の数を選んだときは、選んだ数をまんべんなく
      if (tl) { if (!tbag.length) tbag = tl.length > 1 ? rng.shuffle([...tl]) : [...tl]; slot.n = tbag.pop(); }
      slots.push(slot);
    }
  }
  slots = slots.slice(0, MAX_TOTAL);
  if (st.order === 'S') rng.shuffle(slots);
  else slots.sort((a, b) => no(a.u) - no(b.u) || a.l - b.l || a.t - b.t || (a.n || 0) - (b.n || 0));
  return slots;
}
/** v：版（0=A, 1=B, …）。B版以降は A版と同じ並び（単元・レベル・型・項の数）で、数だけを変える */
function buildProblems(st, v = st.variant || 0) {
  const rr = rerollsOf(st, v);
  // B版以降は、同じ番号の A版（作り直し前）と同じ問題にならないように
  const used = new Set(v > 0 ? buildProblems({ ...st, variant: 0, rerolls: {} }, 0).map(p => p.q) : []);
  const scenes = new Set(); // 証明の場面
  return buildSlots(st).map((s, i) => {
    const parts = v > 0 ? [st.seed, i, rr[i] || 0, v] : [st.seed, i, rr[i] || 0];
    const mk = (z) => makeProblem(s.u, s.l, s.t, s.cfg, z, { int: st.intOnly, n: s.n, ver: st.ver || RULE_VER }, used, scenes);
    let p = mk(parts);
    if (p.sc) { // 1問を作り直しても、ほかの問題の場面が変わらないように、作り直す前の問題の場面を記録する
      if (rr[i]) { const p0 = mk(parts.map((x, k) => (k === 2 ? 0 : x))); if (p0.sc) scenes.add(p0.sc); p = mk(parts); }
      else scenes.add(p.sc);
    }
    used.add(p.q);
    // 解説の最後の行が答えと同じなら省く
    const last = p.steps && p.steps[p.steps.length - 1];
    if (last && (last === p.a || last === op('=') + p.a)) p.steps = p.steps.slice(0, -1);
    return Object.assign(p, { slot: s, u: s.u, l: s.l, n: i + 1 }); // p.wf（図）は使うときにかくので、写しを作らない
  });
}

