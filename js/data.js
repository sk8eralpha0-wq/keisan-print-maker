'use strict';
/* =========================================================
 *  データの活用と確率
 *    中1 データの活用（1H） / 中2 場合の数と確率（2F）・箱ひげ図（2G） / 中3 標本調査（3H）
 *  確率は、起こりうる場合をすべて書き出して数える（式だけで求めない）
 * ========================================================= */
const sum = (l) => l.reduce((a, b) => a + b, 0);
const asc = (l) => [...l].sort((a, b) => a - b);
const dQ = (x) => nH(x, true); // 小数で書く
/** 問題の文と、その下の図・表・データ */
const dP = (text, body, a, steps, form, o = {}) => bP('', (body || text.length > 70 ? bQ(text).replace('class="wq"', 'class="wq dwq"') : bQ(text)) + (body || ''), a, steps, form, { gr: true, ...(body ? { nl: true } : {}), ...o });
const dList = (l) => `<span class="dl">${l.join('，')}</span>`;
const dU = (e, u) => uA(e, u);
const EQ_ = () => op('=');
const KANA = 'アイウエオ';
/** 選ぶ問題のことば */
const opts = (l) => `<span class="dopt">${l.map((x, i) => `<span>${KANA[i]}　${x}</span>`).join('')}</span>`;

/* ---------- 表とグラフ ---------- */
/** 度数分布表（横向き）。c＝階級の始まり、w＝幅 */
const freqTable = (F, extra = []) => `<span class="dtb"><span><b>階級（${F.u}）</b>${F.f.map((_, i) => `<b>${F.s + i * F.w}〜${F.s >= 100 ? '<wbr>' : ''}${F.s + (i + 1) * F.w}</b>`).join('')}<b>計</b></span><span><b>度数（人）</b>${F.f.map(x => `<i>${x}</i>`).join('')}<i>${F.N}</i></span>${extra.join('')}</span>`;
const DCTX = [['ハンドボール投げの記録', 'm', [10, 15], [5]], ['数学のテストの点数', '点', [40, 50], [10]], ['通学時間', '分', [0, 5], [5]], ['握力', 'kg', [15, 20], [5]], ['立ち幅とびの記録', 'cm', [140, 160], [20]], ['1日の読書時間', '分', [0, 10], [10]], ['反復横とびの回数', '回', [30, 35], [5]]];
/** 山が1つの度数分布。最頻値の階級は1つだけ */
function mkFreq(r, N, max = 99) {
  const [name, u, ss, ws] = r.pick(DCTX), s = r.pick(ss), w = r.pick(ws), m = r.int(1, 3), f = [0, 0, 0, 0, 0];
  for (let k = 0; k < N; k++) { const i = Math.round(m + (r.f() + r.f() + r.f() - 1.5) * 2.3); f[Math.max(0, Math.min(4, i))]++; }
  const M = Math.max(...f); if (f.includes(0) || f.filter(x => x === M).length > 1 || M > max) retry();
  return { name, u, s, w, f, N, lo: (i) => s + i * w, mid: (i) => new Q(2 * s + (2 * i + 1) * w, 2), mode: f.indexOf(M) };
}
const clsH = (F, i) => `${F.lo(i)}${F.u}以上 ${F.lo(i + 1)}${F.u}未満`;
const fNote = (F) => `<span class="dnote">（${F.lo(0)}〜${F.lo(1)} は ${F.lo(0)}以上${F.lo(1)}未満）</span>`;
/** ヒストグラム。たての1目もりは1人。数字はわくの外に書く */
function histo(F) {
  if (TXT) return '';
  const top = Math.max(...F.f) + 1, x0 = 22, bw = 28, y0 = 6, k = Math.min(6, 48 / top), H_ = top * k, y = (v) => +(y0 + H_ - v * k).toFixed(2), W = x0 + bw * 6;
  let s = '';
  for (let v = 1; v <= top; v++) s += `<path class="hg${v % 2 ? '' : ' h2'}" d="M${x0} ${y(v)}H${W}"/>`;
  for (let v = 0; v <= top; v += 2) s += `<text class="nt" x="${x0 - 3}" y="${y(v) + 3}" text-anchor="end">${v}</text>`;
  F.f.forEach((f, i) => { s += `<rect class="hb" x="${x0 + bw * (i + 0.5)}" y="${y(f)}" width="${bw}" height="${+(f * k).toFixed(2)}"/>`; });
  for (let i = 0; i <= 5; i++) s += `<text class="nt" x="${x0 + bw * (i + 0.5)}" y="${y(0) + 10}" text-anchor="middle">${F.lo(i)}</text>`;
  s += `<path class="nx" d="M${x0} ${y0 - 2}V${y(0)}H${W}"/><text class="nt" x="${W + 3}" y="${y(0) + 10}">(${F.u})</text><text class="nt" x="${x0 - 1}" y="1" text-anchor="middle">(人)</text>`;
  return `<svg class="nline dhis" viewBox="0 -7 ${W + 22} ${H_ + y0 + 20}" role="img" aria-label="ヒストグラム">${s}</svg>`;
}
/** 箱ひげ図。bs＝[[最小, Q1, 中央値, Q3, 最大], ...]、m＝1目もり、lo〜hi＝数直線のはし。red なら答え（赤字のときだけ見える） */
function boxFig(bs, m, lo, hi, o = {}) {
  if (TXT) return '';
  const L = bs.length > 1 ? 14 : 5, W = 200, u = (W - L - 8) / (hi - lo), X = (v) => +(L + (v - lo) * u).toFixed(2), rh = bs.length > 1 ? 13 : 15, y1 = bs.length * rh + 4;
  let g = '', b = '', t = '';
  for (let v = lo; v <= hi; v += m) { const big = v % (5 * m) === 0; g += `<path class="hg${big ? ' h2' : ''}" d="M${X(v)} 1V${y1 + (big ? 3 : 0)}"/>`; if (big) t += `<text class="nt" x="${X(v)}" y="${y1 + 12}" text-anchor="middle">${v}</text>`; }
  bs.forEach((q, i) => {
    const c = i * rh + 8.5, h = 4.4;
    b += `<path class="bx" d="M${X(q[0])} ${c - 2.6}V${c + 2.6}M${X(q[0])} ${c}H${X(q[1])}M${X(q[3])} ${c}H${X(q[4])}M${X(q[4])} ${c - 2.6}V${c + 2.6}"/><rect class="bx bf" x="${X(q[1])}" y="${c - h}" width="${+((q[3] - q[1]) * u).toFixed(2)}" height="${2 * h}"/><path class="bx" d="M${X(q[2])} ${c - h}V${c + h}"/>`;
    if (bs.length > 1) t += `<text class="nn" x="0" y="${c + 3.4}">${KANA[i]}</text>`;
  });
  return `<svg class="nline dbox5" viewBox="-2 0 ${W + 4} ${y1 + 15}" role="img" aria-label="箱ひげ図">${g}<path class="nx" d="M${X(lo)} ${y1}H${X(hi)}"/>${t}${o.red ? `<g class="gans">${b}</g>` : b}</svg>`;
}

/* ---------- 代表値・四分位数 ---------- */
const medQ = (l) => { const n = l.length, h = n >> 1; return n % 2 ? new Q(l[h]) : new Q(l[h - 1] + l[h], 2); };
/** 四分位数：中央値を境に半分に分ける（個数が奇数のときは、中央値をふくめない） */
const quarts = (l) => { const n = l.length, h = n >> 1; return [medQ(l.slice(0, h)), medQ(l), medQ(l.slice(n % 2 ? h + 1 : h))]; };
const medStep = (s) => { const n = s.length, h = n >> 1; return n % 2 ? lbl(`${n}個のまん中は ${h + 1}番目`) + s[h] : lbl(`${n}個のまん中は ${h}番目と ${h + 1}番目の平均`) + `(${s[h - 1]}${op('+')}${s[h]})${op('÷')}2`; };
const quartSteps = (s) => { const n = s.length, h = n >> 1, q = quarts(s); return [lbl('中央値（第2四分位数）') + dQ(q[1]), lbl('前半のデータの中央値（第1四分位数）') + `${s.slice(0, h).join('，')} → ${dQ(q[0])}`, lbl('後半のデータの中央値（第3四分位数）') + `${s.slice(n % 2 ? h + 1 : h).join('，')} → ${dQ(q[2])}`]; };
const rndList = (r, n, lo, hi) => Array.from({ length: n }, () => r.int(lo, hi));

/* ======================= 中1：データの活用 ======================= */
function genData(r, lv, o) {
  const t = o.t;
  if (lv === 1) {
    if (t < 3) {
      const l = rndList(r, t === 0 ? r.int(5, 8) : r.int(5, 10), 1, t === 2 ? 12 : 20), s = asc(l), S = sum(l), n = l.length;
      if (t === 0) { if (S % n) retry(); return dP('次のデータの平均値を求めなさい。', dList(l), String(S / n), [lbl('合計') + l.join(op('+')) + EQ_() + S, lbl('個数でわる') + S + op('÷') + n], 'num'); }
      if (l.join() === s.join()) retry();
      if (t === 1) { const m = medQ(s), w = medQ(l); return dP('次のデータの中央値を求めなさい。', dList(l), dQ(m), [lbl('小さい順に並べて') + s.join('，'), medStep(s)], 'num', { mis: w.eq(m) ? [] : [{ a: dQ(w), msg: '先に、データを小さい順に並べましょう。' }] }); }
      if (r.chance(0.4)) return dP('次のデータの範囲を求めなさい。', dList(l), String(s[n - 1] - s[0]), [lbl('範囲＝最大値−最小値') + s[n - 1] + op(MINUS) + s[0]], 'num');
      const cnt = new Map(); l.forEach(x => cnt.set(x, (cnt.get(x) || 0) + 1)); const M = Math.max(...cnt.values()), w = [...cnt].filter(x => x[1] === M); if (M < 2 || w.length > 1) retry();
      return dP('次のデータの最頻値を求めなさい。', dList(l), String(w[0][0]), [lbl('小さい順に並べて') + s.join('，'), lbl('いちばん多く出てくる値') + `${w[0][0]}${ja(`が ${M}回`)}`], 'num');
    }
    const F = mkFreq(r, r.pick([20, 24, 25, 30])), k = r.int(0, 3), i = r.int(1, 3), T = freqTable(F), head = `${F.name}の度数分布表です。${fNote(F)}`;
    if (k === 0) return dP(head + '階級の幅を答えなさい。', T, dU(F.w, F.u), [lbl('1つの階級の、終わり−始まり') + F.lo(1) + op(MINUS) + F.lo(0)], 'u-num');
    if (k === 1) { const v = r.chance(0.5) ? F.lo(i) : r.int(F.lo(i), F.lo(i + 1) - 1); return dP(head + `記録が ${v}${F.u} の人がはいる階級の度数を答えなさい。`, T, dU(F.f[i], '人'), [lbl(`${v} がはいる階級は`) + ja(clsH(F, i)), v === F.lo(i) ? lbl('「以上」はその数をふくみ、「未満」はふくまない') + ja(`${v} は ${F.lo(i)}〜${F.lo(i + 1)} の方`) : ''], 'u-num'); }
    const up = k === 2, l = up ? F.f.slice(i) : F.f.slice(0, i + 1), v = up ? F.lo(i) : F.lo(i + 1); if (l.length < 2) retry();
    return dP(head + `${v}${F.u}${up ? '以上' : '未満'}の人は何人ですか。`, T, dU(sum(l), '人'), [lbl(`${v}${F.u}${up ? '以上' : '未満'}の階級の度数をたす`) + l.join(op('+'))], 'u-num');
  }
  if (lv === 2) {
    if (t === 0) {
      const F = mkFreq(r, r.int(16, 26), 9), k = r.int(0, 2), i = r.int(1, 3), T = histo(F), g = { gk: F.f.join(',') }, head = `${F.name}のヒストグラムです。`;
      if (k === 0) return dP(head + '全部で何人ですか。', T, dU(F.N, '人'), [lbl('度数をすべてたす') + F.f.join(op('+'))], 'u-num', g);
      if (k === 1) return dP(head + `${F.lo(i)}${F.u}以上 ${F.lo(i + 1)}${F.u}未満の人は何人ですか。`, T, dU(F.f[i], '人'), [lbl(`${F.lo(i)} から ${F.lo(i + 1)} までの長方形の高さ`) + ja('たての目もりを読む')], 'u-num', g);
      const l = F.f.slice(i); return dP(head + `${F.lo(i)}${F.u}以上の人は何人ですか。`, T, dU(sum(l), '人'), [lbl(`${F.lo(i)}${F.u}以上の長方形の度数をたす`) + l.join(op('+'))], 'u-num', g);
    }
    const F = mkFreq(r, t === 3 ? r.int(20, 40) : r.pick([20, 25, 50])), i = r.int(0, 4), T = freqTable(F), head = `${F.name}の度数分布表です。${fNote(F)}`;
    if (t === 1) return dP(head + `${clsH(F, i)}の階級の相対度数を求めなさい。`, T, dQ(new Q(F.f[i], F.N)), [lbl('相対度数＝その階級の度数÷度数の合計') + F.f[i] + op('÷') + F.N], 'num');
    if (t === 2) {
      if (i < 1 || i > 3) retry(); const l = F.f.slice(0, i + 1), c = sum(l);
      if (r.chance(0.5)) return dP(head + `${clsH(F, i)}の階級までの累積度数を求めなさい。`, T, dU(c, '人'), [lbl('最初の階級から順にたす') + l.join(op('+'))], 'u-num');
      return dP(head + `${clsH(F, i)}の階級までの累積相対度数を求めなさい。`, T, dQ(new Q(c, F.N)), [lbl('累積度数は') + l.join(op('+')) + EQ_() + c, lbl('度数の合計でわる') + c + op('÷') + F.N], 'num');
    }
    return dP(head + '最頻値を求めなさい。', T, dU(dQ(F.mid(F.mode)), F.u), [lbl('度数がいちばん多い階級') + ja(clsH(F, F.mode)), lbl('その階級のまん中の値（階級値）') + `(${F.lo(F.mode)}${op('+')}${F.lo(F.mode + 1)})${op('÷')}2`], 'u-num', { mis: [{ a: String(F.f[F.mode]), msg: '度数ではなく、その階級の階級値を答えます。' }].filter(x => +x.a !== +F.mid(F.mode)) });
  }
  if (t < 2) {
    const F = mkFreq(r, t ? r.int(20, 40) : r.pick([10, 20, 20, 25])), T = freqTable(F), head = `${F.name}の度数分布表です。${fNote(F)}`;
    if (t === 0) {
      const S = F.f.reduce((q, f, i) => q.add(F.mid(i).mul(f)), new Q(0)), m = S.div(F.N); if (!m.mul(10).isInt) retry();
      return dP(head + '平均値を求めなさい。', T, dU(dQ(m), F.u), [lbl('階級値は順に') + F.f.map((_, i) => dQ(F.mid(i))).join('，'), lbl('階級値×度数は順に') + F.f.map((f, i) => dQ(F.mid(i).mul(f))).join('，'), lbl('合計') + dQ(S), lbl('度数の合計でわる') + dQ(S) + op('÷') + F.N], 'u-num');
    }
    const h = Math.ceil(F.N / 2), at = (k) => { let c = 0; return F.f.findIndex(f => (c += f) >= k); }, i = at(h); if (F.N % 2 === 0 && at(h + 1) !== i) retry();
    const cum = F.f.map((_, k) => sum(F.f.slice(0, k + 1)));
    return dP(head + '中央値がはいっている階級を答えなさい。', T, TXT ? `${F.lo(i)}以上${F.lo(i + 1)}未満` : ja(clsH(F, i)), [lbl(`${F.N}人のまん中は`) + ja(F.N % 2 ? `小さい方から ${h}番目` : `小さい方から ${h}番目と ${h + 1}番目`), lbl('累積度数は順に') + cum.join('，')], 'cls');
  }
  if (t === 2) {
    const N = r.pick([20, 25, 40, 50, 80, 200]), f = r.int(1, N / 2), q = new Q(f, N); if (!q.mul(100).isInt) retry();
    if (r.chance(0.5)) return dP(`度数の合計が ${N}人のデータで、ある階級の相対度数は ${dQ(q)} です。この階級の度数を求めなさい。`, '', dU(f, '人'), [lbl('度数＝度数の合計×相対度数') + N + op('×') + dQ(q)], 'u-num');
    return dP(`ある階級の度数は ${f}人で、相対度数は ${dQ(q)} です。度数の合計を求めなさい。`, '', dU(N, '人'), [lbl('度数の合計＝度数÷相対度数') + f + op('÷') + dQ(q)], 'u-num');
  }
  const [thing, ev] = r.pick([['びんのふた', '表'], ['画びょう', '上'], ['ボタン', '表'], ['紙コップ', '横']]), N = r.pick([200, 500, 1000, 2000]), q = new Q(r.int(21, 79), 100), f = q.mul(N); if (!f.isInt || q.mul(10).isInt) retry();
  if (r.chance(0.6)) return dP(`${thing}を ${N}回投げると、${ev}向きが ${f.n}回出ました。${ev}向きになる確率は、およそいくらと考えられますか。小数で答えなさい。`, '', dQ(q), [lbl('相対度数を確率と考える') + f.n + op('÷') + N], 'num');
  const M = r.pick([100, 300, 400, 3000].filter(x => x !== N)); return dP(`${thing}を投げて${ev}向きになる確率は、およそ ${dQ(q)} です。${M}回投げると、${ev}向きはおよそ何回出ると考えられますか。`, '', uA(dQ(q.mul(M)), '回', 'およそ'), [lbl('回数×確率') + M + op('×') + dQ(q)], 'u-num');
}

/* ======================= 中2：場合の数と確率 ======================= */
/** 確率の問題。all＝起こりうる場合の一覧、ok＝あてはまるか、show＝場合の書き方 */
function prob(text, all, ok, show, o = {}) {
  const w = all.filter(ok), n = all.length, k = w.length; if (!k || k === n) retry();
  return dP(text, '', fn(new Q(k, n), 'bare'), [lbl('すべての場合') + (o.how ? o.how + EQ_() : '') + `${n} ${ja('通り')}`,
    o.not ? lbl('あてはまらない場合') + `${n - k} ${ja('通り')}` : lbl('あてはまる場合') + (k <= 6 ? w.map(x => (TXT ? show(x) : `<span class="nw">${show(x)}</span>`)).join('，') + ' … ' : '') + `${k} ${ja('通り')}`,
    o.not ? lbl('1 から、起こらない確率をひく') + 1 + op(MINUS) + H.frac(n - k, n) : lbl('確率は') + H.frac(k, n)], 'num', o.o);
}
const D6 = [1, 2, 3, 4, 5, 6], pairs = (A, B) => A.flatMap(a => B.map(b => [a, b])), combos = (l) => l.flatMap((a, i) => l.slice(i + 1).map(b => [a, b]));
const perms = (l) => l.flatMap((a, i) => l.filter((_, j) => j !== i).map(b => [a, b]));
const pH = (p) => `(${p.join(', ')})`;
/** 数の条件 [ことば, 判定] */
const numEv = (r, hi) => r.pick([['偶数', x => x % 2 === 0], ['奇数', x => x % 2 === 1], ['3の倍数', x => x % 3 === 0], ['4の倍数', x => x % 4 === 0], ['5の倍数', x => x % 5 === 0], ['素数', x => [2, 3, 5, 7, 11, 13, 17, 19, 23, 29].includes(x)],
  ...[6, 8, 10, 12].filter(k => k <= hi).map(k => [`${k}の約数`, x => k % x === 0]), ...(() => { const k = r.int(2, hi - 1); return [[`${k}以上の数`, x => x >= k], [`${k}以下の数`, x => x <= k]]; })()]);
const COL = [['赤', '白'], ['赤', '青'], ['白', '黒'], ['青', '黄']];
const balls = (c, a, b) => [...Array.from({ length: a }, (_, i) => c[0] + (i + 1)), ...Array.from({ length: b }, (_, i) => c[1] + (i + 1))];

function genProb(r, lv, o) {
  const t = o.t;
  if (lv === 1) {
    if (t === 0) { const [w, f] = numEv(r, 6); return prob(`1つのさいころを投げるとき、${/数$/.test(w) ? w.replace(/の数$/, '') : w}の目が出る確率を求めなさい。`, D6, f, x => x); }
    if (t === 1) {
      const c = r.pick(COL), a = r.int(1, 8), b = r.int(1, 8), k = r.int(0, 1);
      if (r.chance(0.3)) { const n = r.int(3, 10) * 5, w = r.int(1, 9); if (w >= n) retry(); return dP(`${n}本のうち、当たりが ${w}本はいっているくじがあります。このくじを1本引くとき、当たる確率を求めなさい。`, '', fn(new Q(w, n), 'bare'), [lbl('くじの引き方は全部で') + `${n} ${ja('通り')}`, lbl('当たりの引き方は') + `${w} ${ja('通り')}`, lbl('確率は') + H.frac(w, n)], 'num'); }
      return prob(`${c[0]}玉${a}個、${c[1]}玉${b}個がはいっている袋から玉を1個取り出すとき、${c[k]}玉が出る確率を求めなさい。`, balls(c, a, b), x => x[0] === c[k], x => ja(x), { how: a + op('+') + b });
    }
    const n = r.int(10, 30), [w, f] = numEv(r, Math.min(n, 12)), L = Array.from({ length: n }, (_, i) => i + 1), T = `1 から ${n} までの数を1つずつ書いた ${n}枚のカードから1枚引くとき、`;
    if (t === 2) return prob(`${T}${w}を引く確率を求めなさい。`, L, f, x => x);
    if (r.chance(0.5)) { const d = r.int(3, 12), k = r.int(1, d - 1); if (gcd(k, d) !== 1) retry(); const e = r.pick(['あるくじを1本引くとき、当たる', '袋から玉を1個取り出すとき、赤玉が出る', 'あした、雨が降る']), z = { 当: '当たらない', 袋: '赤玉が出ない', あ: '雨が降らない' }[e[0] === 'あ' ? (e[1] === 'る' ? '当' : 'あ') : '袋']; return dP(`${e}確率は ${H.frac(k, d)} です。${z}確率を求めなさい。`, '', H.frac(d - k, d), [lbl('起こらない確率＝1−起こる確率') + 1 + op(MINUS) + H.frac(k, d)], 'num'); }
    return prob(`${T}${w}を引かない確率を求めなさい。`, L, x => !f(x), x => x, { not: true });
  }
  if (lv === 2) {
    if (t === 0) {
      const n = r.int(0, 3), v = r.int(0, 3), nm = ['A', 'B', 'C', 'D', 'E'].slice(0, r.int(3, 5)), k = nm.length;
      if (n === 0) return dP(`${nm.join('、')} の${k}人から、委員長と副委員長を1人ずつ選びます。選び方は何通りありますか。`, '', dU(k * (k - 1), '通り'), [lbl(`委員長は ${k}通り、副委員長は残りの ${k - 1}通り`) + k + op('×') + (k - 1)], 'u-num');
      if (n === 1) return dP(`${nm.join('、')} の${k}人から、当番を2人選びます。選び方は何通りありますか。`, '', dU(k * (k - 1) / 2, '通り'), [lbl('組を書き出すと') + combos(nm).map(x => x.join('')).join('，')], 'u-num', { mis: [{ a: String(k * (k - 1)), msg: '「A と B」「B と A」は同じ組です。2回数えていませんか。' }] });
      if (n === 2) { const q = r.int(2, 4), a = Array.from({ length: q }, (_, i) => q - i); return dP(`${['A', 'B', 'C', 'D'].slice(0, q).join('、')} の${q}人が1列に並びます。並び方は何通りありますか。`, '', dU(a.reduce((x, y) => x * y, 1), '通り'), [lbl('前から順に、残りの人数をかける') + a.join(op('×'))], 'u-num'); }
      const [x, y] = [r.int(2, 5), r.int(2, 5)], [A, B] = r.pick([['シャツ', 'ズボン'], ['パン', '飲み物'], ['主菜', 'デザート']]);
      return v ? dP(`${A}が ${x}種類、${B}が ${y}種類あります。それぞれ1つずつ選ぶとき、組み合わせは何通りありますか。`, '', dU(x * y, '通り'), [lbl(`${A}1つに対して、${B}が ${y}通りずつある`) + x + op('×') + y], 'u-num') : dP(`異なる数字を書いた ${x + 1}枚のカードから2枚を選んで、2けたの整数をつくります。0 のカードはありません。整数は何通りできますか。`, '', dU((x + 1) * x, '通り'), [lbl(`十の位は ${x + 1}通り、一の位は残りの ${x}通り`) + (x + 1) + op('×') + x], 'u-num');
    }
    if (t === 1) {
      const n = r.int(2, 3), c = ['表', '裏'], all = n === 2 ? pairs(c, c) : pairs(c, c).flatMap(x => c.map(y => [...x, y])), k = r.int(0, n), sd = r.pick(c), ct = (x) => x.filter(y => y === sd).length, kind = r.int(0, 2);
      const T = `${n}枚の硬貨を同時に投げるとき、`, how = Array(n).fill(2).join(op('×')), sh = (x) => ja(x.join('')), ot = sd === '表' ? '裏' : '表';
      if (kind === 0) return prob(`${T}${k === n ? `${n}枚とも${sd}になる` : k === 0 ? `${n}枚とも${ot}になる` : `${sd}が ${k}枚、${ot}が ${n - k}枚出る`}確率を求めなさい。`, all, x => ct(x) === k, sh, { how });
      if (kind === 1) return prob(`${T}少なくとも1枚は${sd}になる確率を求めなさい。`, all, x => ct(x) > 0, sh, { how });
      if (n === 2 || k === 0 || k === n) retry(); return prob(`${T}${sd}が ${k}枚以上出る確率を求めなさい。`, all, x => ct(x) >= k, sh, { how });
    }
    const T = '大小2つのさいころを同時に投げるとき、', all = pairs(D6, D6), how = 6 + op('×') + 6;
    if (t === 2) {
      const s = r.int(2, 12), k = r.int(0, 3), m = r.pick([3, 4, 5, 6]);
      if (k < 2) return prob(`${T}出た目の数の和が ${s} になる確率を求めなさい。`, all, x => x[0] + x[1] === s, pH, { how });
      if (k === 2) return prob(`${T}出た目の数の和が ${m}の倍数になる確率を求めなさい。`, all, x => (x[0] + x[1]) % m === 0, pH, { how });
      const up = r.chance(0.5); if (s < 4 || s > 10) retry(); return prob(`${T}出た目の数の和が ${s}${up ? '以上' : '以下'}になる確率を求めなさい。`, all, x => (up ? x[0] + x[1] >= s : x[0] + x[1] <= s), pH, { how });
    }
    if (t === 3) {
      const k = r.int(0, 6), d = r.int(1, 5), m = r.pick([4, 6, 8, 10, 12, 15, 20]);
      const [w, f] = [['出た目の数が同じになる', x => x[0] === x[1]], [`出た目の数の差が ${d} になる`, x => Math.abs(x[0] - x[1]) === d], [`出た目の数の積が ${m} になる`, x => x[0] * x[1] === m], ['大きいさいころの目が、小さいさいころの目より大きくなる', x => x[0] > x[1]], ['出た目の数が両方とも奇数になる', x => x[0] % 2 && x[1] % 2], [`出た目の数の積が ${d * 5} の倍数になる`, x => x[0] * x[1] % (d * 5) === 0], [`大きいさいころの目が ${d}、小さいさいころの目が偶数になる`, x => x[0] === d && x[1] % 2 === 0]][k];
      return prob(`${T}${w}確率を求めなさい。`.replace(' の倍数', 'の倍数'), all, f, pH, { how });
    }
    const c = r.pick(COL), a = r.int(1, 4), b = r.int(1, 4), n = a + b; if (n < 4 || n > 6) retry();
    const B = balls(c, a, b), k = r.int(0, 2), W = [`2個とも${c[0]}玉である`, `2個とも${c[1]}玉である`, `${c[0]}玉と${c[1]}玉が1個ずつである`][k];
    return prob(`${c[0]}玉${a}個、${c[1]}玉${b}個がはいっている袋から、同時に2個の玉を取り出すとき、${W}確率を求めなさい。`, combos(B), x => (k === 2 ? x[0][0] !== x[1][0] : x.every(y => y[0] === c[k])), x => ja(x.join('と')), { how: `(${n}${op('×')}${n - 1})${op('÷')}2` });
  }
  if (t === 0) {
    const n = r.int(4, 5), L = r.shuffle([1, 2, 3, 4, 5, 6, 7]).slice(0, n).sort((a, b) => a - b), v = (x) => x[0] * 10 + x[1], k = r.int(0, 4), q = L[r.int(1, n - 1)] * 10, [w, f] = [['偶数', x => v(x) % 2 === 0], ['奇数', x => v(x) % 2 === 1], ['3の倍数', x => v(x) % 3 === 0], ['5の倍数', x => v(x) % 5 === 0], [`${q}以上`, x => v(x) >= q]][k];
    return prob(`${L.join('、')} の数を1つずつ書いた ${n}枚のカードから、続けて2枚引き、引いた順に十の位、一の位として2けたの整数をつくります。整数が${/^\d+以/.test(w) ? ' ' : ''}${w}になる確率を求めなさい。`, perms(L), f, v, { how: n + op('×') + (n - 1) });
  }
  if (t === 1) {
    const n = r.int(4, 6), w = r.int(1, n - 2), B = balls(['当', 'は'], w, n - w), k = r.int(0, 3), hit = (x) => x[0] === '当', W = ['2人とも当たる', '2人ともはずれる', 'A が当たり、B がはずれる', 'B が当たる'][k];
    return prob(`${n}本のうち、当たりが ${w}本はいっているくじがあります。A が先に1本引き、引いたくじをもどさずに、B が1本引きます。${W}確率を求めなさい。`, perms(B), [x => x.every(hit), x => !x.some(hit), x => hit(x[0]) && !hit(x[1]), x => hit(x[1])][k], x => ja(x.join('→')), { how: n + op('×') + (n - 1) });
  }
  if (t === 2) {
    const a = r.int(2, 3), b = r.int(1, 3), n = a + b; if (n < 4) retry(); const M = ['A', 'B', 'C'].slice(0, a), F = ['D', 'E', 'F'].slice(0, b), P_ = [...M, ...F], k = r.int(0, 3), isM = (x) => M.includes(x), who = r.pick(P_);
    const [w, f] = [['1年生と2年生が1人ずつ選ばれる', x => isM(x[0]) !== isM(x[1])], ['2人とも1年生が選ばれる', x => x.every(isM)], [`${who} が選ばれる`, x => x.includes(who)], ['少なくとも1人は2年生が選ばれる', x => !x.every(isM)]][k];
    return prob(`1年生の ${M.join('、')} と、2年生の ${F.join('、')} の合わせて${n}人から、くじで2人の代表を選びます。${w}確率を求めなさい。`, combos(P_), f, x => x.join(''), { how: `(${n}${op('×')}${n - 1})${op('÷')}2` });
  }
  if (t === 3) {
    const k = r.int(0, 3);
    if (k === 0) { const e = r.int(1, 6); return prob(`大小2つのさいころを同時に投げるとき、少なくとも一方は ${e} の目が出る確率を求めなさい。`, pairs(D6, D6), x => x.includes(e), pH, { how: 6 + op('×') + 6, not: true }); }
    if (k === 1) { const z = r.pick(['偶数', '奇数']), m = z === '偶数' ? 0 : 1; return prob(`大小2つのさいころを同時に投げるとき、少なくとも一方は${z}の目が出る確率を求めなさい。`, pairs(D6, D6), x => x.some(y => y % 2 === m), pH, { how: 6 + op('×') + 6, not: true }); }
    const c = r.pick(COL), a = r.int(1, 4), b = r.int(2, 4), n = a + b; if (n < 4 || n > 6) retry();
    return prob(`${c[0]}玉${a}個、${c[1]}玉${b}個がはいっている袋から、同時に2個の玉を取り出すとき、少なくとも1個は${c[0]}玉である確率を求めなさい。`, combos(balls(c, a, b)), x => x.some(y => y[0] === c[0]), x => ja(x.join('と')), { how: `(${n}${op('×')}${n - 1})${op('÷')}2`, not: true });
  }
  const J = ['グー', 'チョキ', 'パー'], n = r.int(2, 3), all = n === 2 ? pairs(J, J) : pairs(J, J).flatMap(x => J.map(y => [...x, y])), win = (a, b) => (J.indexOf(b) - J.indexOf(a) + 3) % 3 === 1, W2 = (x, i) => x.every((y, j) => j === i || win(x[i], y));
  const evs = n === 2 ? [['A が勝つ', x => W2(x, 0)], ['あいこになる', x => x[0] === x[1]], ['B が負ける', x => W2(x, 0)], ...J.map(h => [`A が${h}で勝つ`, x => x[0] === h && W2(x, 0)]), ['B が勝つ', x => W2(x, 1)], ['勝負が決まる', x => x[0] !== x[1]]]
    : [...[0, 1, 2].map(i => [`${'ABC'[i]} だけが勝つ`, x => W2(x, i)]), ['2人が勝つ', x => combos([0, 1, 2]).some(([i, j]) => x[i] === x[j] && win(x[i], x[3 - i - j]))], ['1人だけが勝つ', x => [0, 1, 2].some(i => W2(x, i))], ['3人とも同じ手を出す', x => new Set(x).size === 1], ['あいこになる', x => new Set(x).size !== 2], ['A と B の2人が勝つ', x => x[0] === x[1] && win(x[0], x[2])]];
  const [w, f] = r.pick(evs); return prob(`${n === 2 ? 'A、B の2人' : 'A、B、C の3人'}がじゃんけんを1回するとき、${w}確率を求めなさい。`, all, f, x => ja(`(${x.join('・')})`), { how: Array(n).fill(3).join(op('×')) });
}

/* ======================= 中2：四分位数と箱ひげ図 ======================= */
/** 5つの値（目もりの上）：m＝1目もり */
function five(r, m, lo, hi) {
  const L = []; for (let x = lo / m + 1; x <= hi / m - 5; x++) L.push(x);
  return asc(r.shuffle(L).slice(0, 5)).map((x, i) => (x + i) * m); // となりとは2目もり以上あける
}
const FN = ['最小値', '第1四分位数', '中央値', '第3四分位数', '最大値'];
const five5 = (q) => FN.map((n, i) => `<span class="nw">${ja(n)} ${dQ(q[i])}</span>`).join('，');
function genBox(r, lv, o) {
  const t = o.t, sorted = (n, hi = 20) => asc(rndList(r, n, 1, hi));
  const askQ = (l, s) => { const q = quarts(s); return dP('次のデータの第1四分位数、第2四分位数、第3四分位数を順に求めなさい。', dList(l), q.map(dQ).join('，'), [l === s ? '' : lbl('小さい順に並べて') + s.join('，'), ...quartSteps(s)], 'ws'); };
  const [m, lo, hi] = r.pick([[1, 0, 20], [1, 0, 25], [1, 10, 30], [2, 0, 40], [2, 20, 60], [5, 0, 100]]);
  if (lv === 1) {
    if (t === 0) { const s = sorted(r.int(7, 11)); return askQ(s, s); }
    const q = five(r, m, lo, hi), fig = boxFig([q], m, lo, hi), g = { gk: q.join(',') };
    const i = r.int(0, 4); return dP(`箱ひげ図から、${FN[i]}を読み取りなさい。`, fig, String(q[i]), [lbl(FN[i] + 'は') + ja(['左のひげの左はし', '箱の左はし', '箱の中の線', '箱の右はし', '右のひげの右はし'][i]), lbl('1目もりは') + m], 'num', g);
  }
  if (lv === 2) {
    if (t === 0) { const l = rndList(r, r.int(6, 10), 1, 20), s = asc(l); if (l.join() === s.join()) retry(); return askQ(l, s); }
    if (t === 1) {
      const iq = r.chance(0.6), q = five(r, m, lo, hi), [a, b] = iq ? [q[3], q[1]] : [q[4], q[0]];
      return dP(`箱ひげ図から、${iq ? '四分位範囲' : '範囲'}を求めなさい。`, boxFig([q], m, lo, hi), String(a - b), [lbl(iq ? '四分位範囲＝第3四分位数−第1四分位数' : '範囲＝最大値−最小値') + a + op(MINUS) + b], 'num', { gk: q.join(','), mis: [{ a: String(iq ? q[4] - q[0] : q[3] - q[1]), msg: iq ? '四分位範囲は、箱の長さです。ひげはふくめません。' : '範囲は、左のひげのはしから右のひげのはしまでです。' }] });
    }
    if (t === 2) {
      const s = sorted(r.int(7, 9), 19), q = quarts(s), v = [s[0], ...q.map(Number), s[s.length - 1]]; if (q.some(x => !x.isInt) || v.some((x, i) => i && x === v[i - 1]) || v[4] - v[0] < 9) retry();
      return dP('次のデータの箱ひげ図をかきなさい。', dList(s) + boxFig([v], 1, 0, 20, { red: true }), TXT ? v.join(',') : five5(v) + `<span class="gfa bxa">${boxFig([v], 1, 0, 20, { red: true })}</span>`, [lbl('最小値と最大値') + `${v[0]}，${v[4]}`, ...quartSteps(s)], 'ws', { gk: s.join(',') });
    }
    const bs = [0, 1, 2].map(() => five(r, m, lo, hi)), k = r.int(0, 4), f = [q => q[4] - q[0], q => q[3] - q[1], q => q[2], q => q[4], q => q[1]][k], W = ['範囲', '四分位範囲', '中央値', '最大値', '第1四分位数'][k], v = bs.map(f), M = Math.max(...v); if (v.filter(x => x === M).length > 1) retry();
    return dP(`ア〜ウのうち、${W}がいちばん大きいものを選びなさい。`, boxFig(bs, m, lo, hi), KANA[v.indexOf(M)], [lbl(W + 'は') + ja(['ひげのはしからはしまでの長さ', '箱の長さ', '箱の中の線の位置', '右のひげの右はし', '箱の左はし'][k]), lbl('ア、イ、ウの順に') + v.join('，')], 'sel', { gk: bs.join('/') });
  }
  if (t === 0) {
    const q = five(r, 5, 0, 100), N = r.pick([20, 40, 60, 80, 100]), S = (a, b, c) => [r.chance(0.5) ? [a, 1] : [b, 0], c];
    const L = r.shuffle([S(`中央値は ${q[2]}点である。`, `中央値は ${q[1]}点である。`, 0), S(`範囲は ${q[4] - q[0]}点である。`, `範囲は ${q[3] - q[1]}点である。`, 1), S(`四分位範囲は ${q[3] - q[1]}点である。`, `四分位範囲は ${q[4] - q[0]}点である。`, 2), [[`平均値は ${q[2]}点である。`, 0], 3], S(`${q[1]}点以上の人が、半分以上いる。`, `${q[3]}点以上の人が、半分より多くいる。`, 4), S(`最高点は ${q[4]}点である。`, `最高点は ${q[3]}点である。`, 5)]).slice(0, 3).map(x => x[0]);
    const a = L.map((x, i) => (x[1] ? KANA[i] : '')).filter(Boolean); if (!a.length || a.length === 3) retry();
    return dP(`${N}人のテストの得点の箱ひげ図です。必ずいえるものをすべて選びなさい。`, boxFig([q], 5, 0, 100) + opts(L.map(x => x[0])), a.join('，'), [lbl('5つの値は順に') + q.join('，'), lbl('箱ひげ図からわからないもの') + ja('平均値')], 'sel', { gk: q.join(',') });
  }
  if (t === 1) {
    const q = five(r, 5, 0, 100), N = r.int(3, 30) * 4, k = r.int(1, 3), c = N * (4 - k) / 4;
    return dP(`${N}人のテストの得点の箱ひげ図です。得点が ${q[k]}点以上の人は、少なくとも何人いるといえますか。`, boxFig([q], 5, 0, 100), dU(c, '人'), [lbl(`${q[k]}点は`) + ja(FN[k]), lbl(`${FN[k]}以上の人は、全体の`) + `${H.frac(4 - k, 4)} ${ja('以上')}`, lbl('人数は') + N + op('×') + H.frac(4 - k, 4)], 'u-num', { gk: q.join(',') });
  }
  const n = r.pick([6, 8]), s = sorted(n, 25), h = n / 2, k = r.int(0, 1), x = s[h - k], y = s[h - 1 + k], md = new Q(x + y, 2); if (new Set(s).size < n) retry();
  const l = s.map((v, i) => (i === h - k ? V_('x') : v));
  return dP(`${n}個のデータを小さい順に並べました。中央値が ${dQ(md)} のとき、${V_('x')} の値を求めなさい。`, dList(l), String(x), [lbl(`中央値は、${h}番目と ${h + 1}番目の平均`) + (k ? `(${V_('x')}${op('+')}${y})` : `(${y}${op('+')}${V_('x')})`) + op('÷') + 2 + EQ_() + dQ(md), lbl('両辺を2倍して') + (k ? V_('x') + op('+') + y : y + op('+') + V_('x')) + EQ_() + dQ(md.mul(2))], 'num');
}

/* ======================= 中3：標本調査 ======================= */
const about = (e, u) => uA(e, u, 'およそ');
function genSample(r, lv, o) {
  const t = o.t, MU = op('×');
  if (lv === 1) {
    if (t === 0) {
      const S = r.shuffle(['テレビ番組の視聴率の調査', '電球の寿命の検査', '缶づめの品質の検査', '全国の有権者の世論調査', '川の水質の調査', '花火の製品の検査', '湖にいる魚の数の調査']), Z = r.shuffle(['学校で行う健康診断', '国勢調査', 'クラスの出席の調査', '空港での手荷物の検査', '入学試験', 'クラス全員の体力測定']);
      const sm = r.chance(0.5), c = r.int(1, 3), l = r.shuffle([...S.slice(0, c).map(x => [x, true]), ...Z.slice(0, 4 - c).map(x => [x, false])]), w = l.map((x, i) => (x[1] === sm ? KANA[i] : '')).filter(Boolean);
      return dP(`${sm ? '標本調査' : '全数調査'}で行うのが適しているものをすべて選びなさい。`, opts(l.map(x => x[0])), w.join('，'), [lbl('全数調査') + ja('全員・全部を調べる必要があるもの'), lbl('標本調査') + ja('全部は調べられないもの、調べると使えなくなるもの')], 'sel', { nl: false });
    }
    if (t === 1) {
      const N = r.int(12, 98) * 100, n = r.int(2, 9) * 50, k = r.int(0, 1), [who, act] = r.pick([['中学生', '1日の勉強時間'], ['有権者', '市の政策への意見'], ['世帯', 'テレビを見る時間'], ['中学生', '好きな教科']]), u = who === '世帯' ? '世帯' : '人';
      return dP(`ある市の${who} ${N}${u}から ${n}${u}を無作為に選んで、${act}を調べました。${k ? '標本の大きさ' : '母集団の大きさ'}を答えなさい。`, '', dU(k ? n : N, u), [k ? lbl('標本') + ja('選び出して、実際に調べた一部分') : lbl('母集団') + ja('調べたいもの全体'), lbl('大きさ') + ja('ふくまれる個数や人数')], 'u-num', { mis: [{ a: String(k ? N : n), msg: '母集団は調べたいもの全体、標本は実際に調べた一部分です。' }] });
    }
    const n = r.pick([50, 100, 200, 250, 300, 400, 500]), k = r.int(1, 40), q = new Q(k, n); if (k >= n || !q.mul(1000).isInt) retry();
    const [a, b] = r.pick([['製品', '不良品'], ['ねじ', '不良品'], ['種', '芽が出なかったもの'], ['みかん', '傷のあるもの']]);
    return dP(`${a} ${n}個を無作為に選んで調べると、${b}が ${k}個ありました。標本での${b}の割合を小数で求めなさい。`, '', dQ(q), [lbl('割合＝その個数÷標本の大きさ') + k + op('÷') + n], 'num');
  }
  if (lv === 2) {
    if (t === 0) {
      const n = r.pick([50, 100, 200, 300, 400, 500]), k = r.int(1, 12), z = r.int(5, 80), N = n * z; if (N < 1000 || N > 50000 || (z % 5 && r.chance(0.6))) retry();
      const [pl, a, b] = r.pick([['工場でつくった', '製品', '不良品'], ['倉庫にある', 'ねじ', '不良品'], ['畑でとれた', 'みかん', '傷のあるみかん']]);
      return dP(`${pl}${a} ${N}個から ${n}個を無作為に選んで調べると、${b}が ${k}個ありました。全体では、${b}はおよそ何個あると考えられますか。`, '', about(k * z, '個'), [lbl('標本での割合') + H.frac(k, n), lbl('全体の個数にかける') + N + MU + H.frac(k, n)], 'u-num');
    }
    if (t === 1) {
      const n = r.pick([20, 30, 40, 50]), z = r.int(5, 30), k = r.int(3, n - 3), N = n * z, c = r.pick(COL);
      return dP(`${c[0]}玉と${c[1]}玉が合わせて ${N}個はいっている袋から、${n}個を無作為に取り出すと、${c[0]}玉が ${k}個ありました。袋の中の${c[0]}玉は、およそ何個と考えられますか。`, '', about(k * z, '個'), [lbl(`取り出した玉のうち、${c[0]}玉の割合`) + H.frac(k, n), lbl('全体の個数にかける') + N + MU + H.frac(k, n)], 'u-num');
    }
    const n = r.pick([5, 8, 10]), [w, u, lo, hi] = r.pick([['1個の卵の重さ', 'g', 50, 70], ['1日の読書時間', '分', 10, 40], ['1個のみかんの重さ', 'g', 90, 120], ['1日の家庭学習の時間', '分', 40, 90]]), l = rndList(r, n, lo, hi), S = sum(l), m = new Q(S, n); if (!m.mul(10).isInt) retry();
    return dP(`${w}を、無作為に選んだ ${n}${u === 'g' ? '個' : '人'}について調べました（単位：${u}）。母集団の平均値は、およそいくらと考えられますか。`, dList(l), about(dQ(m), u), [lbl('標本の合計') + S, lbl('標本の平均値を、母集団の平均値と考える') + S + op('÷') + n], 'u-num', { nl: false });
  }
  const eqs = (l, R) => [lbl('比をつくって') + `${V_('x')}${op('：')}${l[0]}${EQ_()}${l[1]}${op('：')}${l[2]}`, lbl('外側の積＝内側の積') + `${l[2] === 1 ? '' : l[2]}${V_('x')}${EQ_()}${l[0]}${MU}${l[1]}`];
  if (t === 0) {
    const a = r.int(4, 30) * 5, n = r.int(4, 16) * 5, k = r.int(2, 12), N = a * n / k; if (!Number.isInteger(N) || n <= k || N <= a * 2 || N > 3000 || N <= n) retry();
    const [p, f] = r.pick([['池', 'こい'], ['湖', '魚'], ['池', 'ふな']]);
    return dP(`${p}の${f}を ${a}匹つかまえて、印をつけてもどしました。数日後に ${n}匹つかまえると、印のついた${f}が ${k}匹いました。${p}の${f}は、およそ何匹いると考えられますか。`, '', about(N, '匹'), [lbl('求める数を x 匹とする') + ja('全体：印つき の比は、標本と同じ'), ...eqs([a, n, k])], 'u-num');
  }
  if (t === 1) {
    const b = r.int(2, 20) * 10, n = r.int(4, 12) * 5, k = r.int(2, 20), W = b * (n - k) / k; if (n <= k * 1.5 || !Number.isInteger(W) || W > 2000 || W < 50 || W + b <= n) retry();
    const c = r.pick([['白玉', '黒玉'], ['白玉', '赤玉'], ['白い碁石', '黒い碁石']]);
    return dP(`${c[0]}だけがはいった袋に、${c[1]}を ${b}個入れてよくまぜました。${n}個を無作為に取り出すと、${c[1]}が ${k}個ありました。はじめに袋にはいっていた${c[0]}は、およそ何個と考えられますか。`, '', about(W, '個'), [lbl(`取り出した${c[0]}は`) + n + op(MINUS) + k + EQ_() + (n - k), lbl('はじめの個数を x 個とする') + ja(`${c[0]}：${c[1]} の比は、標本と同じ`), ...eqs([b, n - k, k])], 'u-num', { mis: [{ a: String(b * n / k), msg: 'まぜた玉をふくめた全体の数になっています。はじめの個数を答えましょう。' }].filter(x => Number.isInteger(+x.a)) });
  }
  const P_ = r.int(5, 15) * 100, n = r.pick([5, 8, 10]), l = rndList(r, n, 15, 40), S = sum(l), m = new Q(S, n), R = m.mul(P_); if (!m.mul(10).isInt || !R.isInt) retry();
  return dP(`${P_}ページの辞書から ${n}ページを無作為に選んで、見出し語の数を調べました。この辞書の見出し語は、およそ何語と考えられますか。`, dList(l), about(R.n, '語'), [lbl('1ページあたりの平均') + S + op('÷') + n + EQ_() + dQ(m), lbl('全部のページ数をかける') + dQ(m) + MU + P_], 'u-num', { nl: false });
}

/* ======================= 単元一覧 ======================= */
const DATA_UNITS = [
  { id: '1H', g: 1, name: 'データの活用', gen: genData, form: 'num',
    types: { 1: ['平均値', '中央値', '最頻値・範囲', '度数分布表を読む'], 2: ['ヒストグラムを読む', '相対度数', '累積度数・累積相対度数', '度数分布表の最頻値'], 3: ['度数分布表の平均値', '中央値がはいる階級', '相対度数から度数を求める', '実験の結果と確率'] } },
  { id: '2F', g: 2, name: '場合の数と確率', gen: genProb, form: 'num',
    types: { 1: ['さいころ1つ', '玉・くじを1つ', 'カードを1枚', '起こらない確率'], 2: ['場合の数', '硬貨', 'さいころ2つ（和）', 'さいころ2つ（差・積など）', '玉を同時に2個'], 3: ['カードで2けたの整数', 'くじを順に引く', '代表を2人選ぶ', '少なくとも1つ', 'じゃんけん'] } },
  { id: '2G', g: 2, name: '四分位数と箱ひげ図', gen: genBox, form: 'num',
    types: { 1: ['四分位数を求める', '箱ひげ図を読む'], 2: ['四分位数（並べかえてから）', '範囲・四分位範囲', '箱ひげ図をかく', '箱ひげ図をくらべる'], 3: ['箱ひげ図からいえること', '箱ひげ図と人数', '中央値から x を求める'] } },
  { id: '3H', g: 3, name: '標本調査', gen: genSample, form: 'num',
    types: { 1: ['全数調査と標本調査', '母集団と標本の大きさ', '標本での割合'], 2: ['全体の個数を推定', '袋の中の玉の数', '平均値を推定'], 3: ['印をつけて数を推定', '玉をまぜて数を推定', '辞書の見出し語'] } },
];
for (const u of DATA_UNITS) { u.idx = UNITS.length; UNITS.push(u); UNIT_BY_ID[u.id] = u; }
