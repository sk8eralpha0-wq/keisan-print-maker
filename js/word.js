'use strict';
/* =========================================================
 *  方程式の文章題（中1 一次方程式 / 中2 連立方程式 / 中3 二次方程式）
 *  1つの場面（scene）から「方程式をつくる」「ヒントつきで解く」「自分で文字を決めて解く」の3通りを作る。
 *    s：問題文 / ask：たずねる文 / def：文字の決め方 / tip：考え方 / qty：それぞれの量を表す式
 *    eq：方程式（連立方程式は2つ） / mid：かっこや分母をなくす途中の式 / ans：[前の言葉, 数, 単位]
 *  方程式は '80x+120(15-x)=1480' のような文字列で書き、表示・計算・採点のどれにも同じものを使う。
 *    fig：図（js/wordfig.js。わからない数の書き方を受け取る）
 *  文章題の問題は p.wp（文章題のしるし）と p.eqn（赤字・解答にそえる方程式）を持つ
 * ========================================================= */

/** 方程式の文字列を表示にする。{a/b}＝分数、*＝× */
function mt(s) {
  return s.replace(/\{([^/}]+)\/([^}]+)\}|\^2|[xy+\-*=:]/g, (m, a, b) => (a ? H.frac(mt(a), mt(b)) : m === '^2' ? H.sup(2) : m === 'x' || m === 'y' ? H.v(m) : op({ '-': MINUS, '*': '×', ':': '：' }[m] || m)));
}
/** 方程式の文字列を、両辺の多項式にする */
function eqP(s) { return withText(() => normInput(mt(s))).split('=').map(x => toPoly(parseExpr(tokenize(x)))); }
const wK = (k) => (k === 1 ? '' : k); // 文字の係数（1は書かない）
const wPM = (k) => (k < 0 ? `-${-k}` : `+${k}`);
const wSay = (s) => `<span class="gja">${s.replace(/[xy]/g, m => H.v(m))}</span>`;
const wNow = (s) => `<span class="nw">${s}</span>`;
/** 両辺の差を、係数が互いに素な整数の式にする（＝0 の形） */
function wPrim(L, R) {
  const D = L.sub(R); let l = 1, g = 0;
  for (const tm of D.terms()) l = lcm(l, tm.c.d);
  for (const tm of D.terms()) g = gcd(g, tm.c.mul(l).n);
  return D.scale(new Q(D.lead().c.n < 0 ? -l : l, g));
}
const wMid = (l) => (l || []).map(([t, s]) => lbl(t) + mt(s));

/* ---------- 解き方 ---------- */
function solve1(sc) {
  const [L, R] = eqP(sc.mid ? sc.mid[sc.mid.length - 1][1] : sc.eq), last = mt(sc.mid ? sc.mid[sc.mid.length - 1][1] : sc.eq);
  const st = [...wMid(sc.mid)];
  // かっこも同類項もなく、項の順番がちがうだけなら書かない
  const raw = sc.mid ? sc.mid[sc.mid.length - 1][1] : sc.eq, same = !/[(*]/.test(raw) && raw.split(/[+\-=]/).length === L.size + R.size;
  if (eqH(L, R) !== last && !same) st.push(lbl(raw.includes('(') ? 'かっこをはずして' : '計算して') + eqH(L, R));
  return [...st, ...linSteps(L, R).steps];
}
function solve2(sc) {
  const e = sc.eq.map((s, i) => {
    const m = sc.mid && sc.mid[i], [L, R] = eqP(s), S = wPrim(L, R);
    return { m, s, v: [S.coef({ x: 1 }).n, S.coef({ y: 1 }).n, -S.coef().n] };
  });
  const st = [];
  e.forEach(({ m, s, v }, i) => { const no = '①②'[i]; if (m) st.push(lbl(`${no}の${m[0]}`) + mt(m[1])); if (lin2(v) !== mt(m ? m[1] : s)) st.push(lbl(`整理した${no}`) + lin2(v)); });
  return [...st, ...elimSteps(e[0].v, e[1].v).steps];
}
function solve3(sc) {
  const [L, R] = eqP(sc.eq), S = wPrim(L, R), std = fp(S) + op('=') + '0', st = wMid(sc.mid);
  if (std !== mt(sc.eq)) st.push(lbl(sc.mid || /[()]/.test(sc.eq) ? '展開して整理して' : '移項して') + std);
  const f = quadFinish(S, st);
  return [...f.steps, f.a];
}

/** 用紙にのせるヒント。tip：考え方 / def：文字の決め方（問題文に書いてあれば空） / qs：[量の名前, 式] の穴うめ */
const wTip = (s) => wSay(s.replace(/<[^>]+>/g, ''));
function wHint(sc, mode) {
  if (TXT) return null;
  const eqs = Array.isArray(sc.eq) && !sc.qty ? sc.eq : []; // 量の穴うめがあれば、2つの式は自分で書く
  return { tip: wTip(sc.tip), def: mode ? '' : wSay(`${sc.def}とする`), need: /[xy]/.test(sc.tip.replace(/<[^>]+>/g, '')),
    qs: [...(sc.qty || []).map(([l, s]) => [wSay(l), mt(s)]), ...eqs.map((s, i) => [`${'①②'[i]}${sc.why ? sc.why[i] : 'の式'}`, mt(s)])] };
}
/** 場面から問題を作る。mode：'eq' 方程式だけをつくる / 'hint' 文字の決め方つき / '' 自分で文字を決める */
function wProb(sc, mode) {
  sc.def = sc.def.trim().replace(/[a-zA-Z]$/, '$& ');
  const two2 = Array.isArray(sc.eq), eqs = two2 ? sc.eq : [sc.eq], quad = !two2 && !sc.eq.includes(':') && eqP(sc.eq).some(p => p.terms().some(tm => tm.v.x === 2));
  const text = mode === 'eq' ? `${sc.s}${sc.def}とするとき、${two2 ? '連立方程式' : '方程式'}をつくりなさい。` : `${sc.s}${sc.ask}${mode === 'hint' ? `<span class="wh">（${sc.def}とする）</span>` : ''}`;
  const show = eqs.map(s => wNow(mt(s))).join('，');
  const st = [dh(sc.tip), ...(mode ? [] : [lbl('文字の決め方') + wSay(`${sc.def}とする`)]), ...(sc.qty || []).map(([l, s]) => (mode === 'eq' ? lbl(l) + mt(s) : dt(l, mt(s))))];
  const base = { ins: '', q: `<span class="wq">${text.replace(/[xy]/g, m => H.v(m))}</span>`, gr: true, wp: true, hint: wHint(sc, mode), wf: !TXT && sc.fig ? sc.fig(...(mode ? ['x', 'y'] : ['？', '？'])) : '' };
  const eqSteps = two2 ? eqs.map((s, i) => lbl(`${sc.why ? sc.why[i] : ''} ${'①②'[i]}`) + mt(s)) : [lbl('方程式は') + mt(sc.eq)];
  if (mode === 'eq') return { ...base, a: TXT ? eqs.map(mt).join('，') : `<span class="wea">${show}</span>`, form: 'eqn', steps: [...st, ...(two2 ? eqSteps : [])] };
  const ans = sc.ans.map(([a, v, b]) => wNow(`<span class="gja">${a}</span>${gN(v)}<span class="gja">${b}</span>`)).join(`<span class="gja">、</span>`);
  return { ...base, a: TXT ? sc.ans.map(x => x[1]).join(',') : ans, eqn: show, form: sc.form || 'ws',
    steps: [...st, ...eqSteps, ...(two2 ? solve2 : quad ? solve3 : solve1)(sc), ...(sc.fin || []).map(([l, s]) => lbl(l) + (/[ぁ-ん]/.test(s) ? wSay(s) : mt(s)))] };
}
const wGen = (table, eqTypes) => (r, lv, o) => {
  const t = o.t || 0, list = table[lv];
  if (t < list.length) return wProb(list[t](r), lv === 1 ? 'hint' : '');
  return wProb(r.pick(eqTypes[lv])(r), 'eq');
};

/* ======================= 中1：一次方程式 ======================= */
const W_PAIR = [['りんご', 'みかん', '個', 100, 200, 30, 80], ['ボールペン', '鉛筆', '本', 100, 180, 50, 90], ['ケーキ', 'プリン', '個', 250, 400, 120, 220], ['メロンパン', 'あんぱん', '個', 140, 200, 90, 130], ['ジュース', 'お茶', '本', 130, 180, 90, 120]];
const ten = (r, a, b) => r.int(Math.ceil(a / 10), Math.floor(b / 10)) * 10;

function w1Num(r) {
  const x = r.int(2, 15), a = r.int(2, 6), k = r.int(0, 3);
  if (k === 0) { const b = r.int(2, 15); return { s: `ある数の ${a}倍に ${b} をたすと、${a * x + b} になります。`, fig: (X) => WF.plus(a, b, a * x + b, X), ask: 'ある数を求めなさい。', def: 'ある数を x ', tip: '「ある数の□倍」を x の式で表し、文のとおりに式を書きます', qty: [[`ある数の${a}倍`, `${a}x`]], eq: `${a}x+${b}=${a * x + b}`, ans: [['', x, '']] }; }
  if (k === 1) { const b = r.int(2, 15); if (a * x - b < 2) retry(); return { s: `ある数の ${a}倍から ${b} をひくと、${a * x - b} になります。`, fig: (X) => WF.minus(a, b, a * x - b, X), ask: 'ある数を求めなさい。', def: 'ある数を x ', tip: '「ある数の□倍」を x の式で表し、文のとおりに式を書きます', qty: [[`ある数の${a}倍`, `${a}x`]], eq: `${a}x-${b}=${a * x - b}`, ans: [['', x, '']] }; }
  if (k === 2) { const b = r.int(2, 9); return { s: `ある数に ${b} をたしてから ${a}倍すると、${a * (x + b)} になります。`, fig: (X) => WF.times(a, b, a * (x + b), X), ask: 'ある数を求めなさい。', def: 'ある数を x ', tip: '先にたすので、「ある数に□をたした数」をかっこでまとめてから、何倍かします', qty: [[`${b}をたした数`, `x+${b}`]], eq: `${a}(x+${b})=${a * (x + b)}`, ans: [['', x, '']] }; }
  const c = r.int(1, a - 1), b = r.int(2, 20), d = (a - c) * x - b; if (d < 2) retry();
  return { s: `ある数の ${a}倍から ${b} をひいた数は、もとの数${c === 1 ? 'に' : `の ${c}倍に`} ${d} をたした数と等しくなります。`, fig: (X) => WF.equal(a, b, c, d, X), ask: 'ある数を求めなさい。', def: 'ある数を x ', tip: '等しい2つの数を、それぞれ x の式で表して「＝」で結びます', qty: [['1つ目の数', `${a}x-${b}`], ['2つ目の数', `${wK(c)}x+${d}`]], eq: `${a}x-${b}=${wK(c)}x+${d}`, ans: [['', x, '']] };
}
function w1Buy(r) {
  const [a, u, p1, p2, b, c, q1, q2] = r.pick([['鉛筆', '本', 60, 120, 'ノート', '冊', 110, 180], ['りんご', '個', 90, 180, 'かご', '個', 100, 250], ['ドーナツ', '個', 110, 180, '箱', '箱', 50, 120], ['花', '本', 150, 280, '花びん', '個', 400, 900]]);
  const p = ten(r, p1, p2), q = ten(r, q1, q2), x = r.int(3, 12);
  return { s: `1${u} ${p}円の${a}を何${u}かと、${q}円の${b}を1${c}買うと、代金は ${p * x + q}円でした。`, fig: (X) => WF.two([a, `${p}円×${X}${u}`], [b, `${q}円`], `代金 ${p * x + q}円`, '', 80), ask: `${a}は何${u}買いましたか。`, def: `${a}の${u}数を x ${u}`, tip: `（${a}の代金）＋（${b}の代金）＝（全部の代金）`, qty: [[`${a}の代金`, `${p}x`]], eq: `${p}x+${q}=${p * x + q}`, ans: [['', x, u]] };
}
function w1Change(r) {
  const [a, u, p1, p2] = r.pick([['パン', '個', 110, 180], ['ノート', '冊', 90, 180], ['ジュース', '本', 100, 160], ['おにぎり', '個', 110, 170]]), x = r.int(2, 8), p = ten(r, p1, p2), m = p * x < 500 ? r.pick([500, 1000]) : 1000;
  if (p * x >= m - 10) retry();
  return { s: `1${u} ${p}円の${a}を何${u}か買い、${m}円を出すと、おつりは ${m - p * x}円でした。`, fig: (X) => WF.two(['代金', `${p}円×${X}${u}`], ['おつり', `${m - p * x}円`], `出したお金 ${m}円`, '', 80), ask: `${a}は何${u}買いましたか。`, def: `${a}の${u}数を x ${u}`, tip: '（出したお金）−（代金）＝（おつり）', qty: [[`${a}の代金`, `${p}x`]], eq: `${m}-${p}x=${m - p * x}`, ans: [['', x, u]] };
}
function w1Len(r) {
  if (r.chance(0.5)) {
    const n = r.int(3, 8), x = r.int(4, 30), c = r.int(2, 20), T = n * x + c;
    return { s: `長さ ${T}cm のリボンから、同じ長さのリボンを ${n}本切り取ると、${c}cm 残りました。`, fig: (X) => WF.ribbon(n, T, c, X), ask: '切り取ったリボン1本の長さは何cmですか。', def: '1本の長さを x cm ', tip: '（はじめの長さ）−（切り取った長さ）＝（残りの長さ）', qty: [[`切り取った${n}本分`, `${n}x`]], eq: `${T}-${n}x=${c}`, ans: [['', x, 'cm']] };
  }
  const x = r.int(4, 20), d = r.int(2, 9);
  return { s: `横の長さが縦の長さより ${d}cm 長い長方形があります。周の長さは ${2 * (2 * x + d)}cm です。`, fig: (X) => WF.rect(`${X}cm`, `縦より ${d}cm 長い`, '周の長さ', `${2 * (2 * x + d)}cm`), ask: '縦の長さは何cmですか。', def: '縦の長さを x cm ', tip: '長方形の周の長さ＝2×（縦＋横）', qty: [['横の長さ', `x+${d}`], ['縦と横の和', `x+x+${d}`]], eq: `2(x+x+${d})=${2 * (2 * x + d)}`, mid: [['かっこの中を計算して', `2(2x+${d})=${2 * (2 * x + d)}`]], ans: [['', x, 'cm']] };
}
function w1Two(r) {
  const [a, b, u, p1, p2, q1, q2] = r.pick(W_PAIR), p = ten(r, p1, p2), q = ten(r, q1, q2), n = r.int(8, 20), x = r.int(3, n - 3); if (p <= q) retry();
  const T = p * x + q * (n - x);
  return { s: `1${u} ${p}円の${a}と、1${u} ${q}円の${b}を、合わせて ${n}${u}買うと、代金は ${T}円でした。`, fig: (X) => WF.two([a, `${p}円×${X}${u}`], [b, `${q}円×？${u}`], `合わせて ${n}${u}`, `代金 ${T}円`), ask: `${a}と${b}を、それぞれ何${u}買いましたか。`, def: `${a}の${u}数を x ${u}`, tip: `合わせて ${n}${u}なので、${b}の${u}数は（${n}−x）${u}と表せます`.replace('x', H.v('x')), qty: [[`${b}の${u}数`, `${n}-x`], [`${a}の代金`, `${p}x`], [`${b}の代金`, `${q}(${n}-x)`]],
    eq: `${p}x+${q}(${n}-x)=${T}`, mid: [['かっこをはずして', `${p}x+${q * n}-${q}x=${T}`]], fin: [[`${b}の${u}数`, `${n}-${x}=${n - x}`]], ans: [[a, x, u], [b, n - x, u]] };
}
function w1Share(r) {
  const [a, u] = r.pick([['あめ', '個'], ['折り紙', '枚'], ['クッキー', '枚'], ['鉛筆', '本'], ['いちご', '個']]), p = r.int(3, 7), q = p + r.int(1, 3), x = r.int(5, 30), D = (q - p) * x, b = r.int(2, D - 2), c = D - b; if (b > 40 || c > 40) retry();
  const T = p * x + b;
  return { s: `何人かの子どもに${a}を配ります。1人に ${p}${u}ずつ配ると ${b}${u}余り、${q}${u}ずつ配ると ${c}${u}足りません。`, fig: () => WF.share(u, p, b, q, c), ask: `子どもの人数と、${a}の${u}数を求めなさい。`, def: '子どもの人数を x 人', tip: `${a}の${u}数を、2通りの配り方で表します。どちらも同じ数なので「＝」で結びます`, qty: [[`${p}${u}ずつ配るとき`, `${p}x+${b}`], [`${q}${u}ずつ配るとき`, `${q}x-${c}`]],
    eq: `${p}x+${b}=${q}x-${c}`, fin: [[`${a}の${u}数`, `${p}*${x}+${b}=${T}`]], ans: [['子ども ', x, '人'], [`${a} `, T, u]] };
}
function w1Age(r) {
  const k = r.int(2, 4), c = r.int(4, 16), x = r.int(2, 15), f = k * (c + x) - x, who = r.pick(['父', '母']); if (f - c < 22 || f - c > 40 || f > 60) retry();
  return { s: `現在、${who}は ${f}歳、子どもは ${c}歳です。`, fig: (X) => WF.age(who, f, c, k, X), ask: `${who}の年齢が子どもの年齢の ${k}倍になるのは、今から何年後ですか。`, def: `x 年後に${who}の年齢が子どもの年齢の ${k}倍になる`, tip: `x 年後には、${who}も子どもも x 歳だけ年をとります`.replace(/x/g, H.v('x')), qty: [[`x年後の${who}`, `${f}+x`], ['x年後の子ども', `${c}+x`]], eq: `${f}+x=${k}(${c}+x)`, mid: [['かっこをはずして', `${f}+x=${k * c}+${k}x`]], ans: [['', x, '年後']] };
}
function w1Seq(r) {
  const x = r.int(4, 60), S = 3 * x + 3;
  return { s: `連続する3つの整数があります。その和は ${S} です。`, fig: () => WF.seq(['小', '中', '大'], `3つの和が ${S}`), ask: 'この3つの整数を求めなさい。', def: 'いちばん小さい整数を x ', tip: '連続する整数は1ずつ大きくなります', qty: [['まん中の整数', 'x+1'], ['いちばん大きい整数', 'x+2']], eq: `x+(x+1)+(x+2)=${S}`, fin: [['残りの2つは', `${x}+1=${x + 1}`], ['', `${x}+2=${x + 2}`]], ans: [['', x, ''], ['', x + 1, ''], ['', x + 2, '']] };
}
function w1Chase(r) {
  const v = ten(r, 50, 80), x = r.int(3, 20), g = r.int(2, 15), V = v * (x + g) / x; if (!Number.isInteger(V) || V % 10 || V > 250 || V < v + 10) retry();
  return { s: `弟が家を出て駅に向かい、その ${g}分後に、兄が${V >= 130 ? '自転車で' : ''}同じ道を追いかけました。弟は分速 ${v}m、兄は分速 ${V}m です。`, fig: (X) => WF.chase(v, V, g, X), ask: '兄は出発してから何分後に弟に追いつきますか。', def: '兄が出発してから x 分後に追いつく', tip: '追いつくとき、2人の進んだ道のりは等しくなります。道のり＝速さ×時間', qty: [['弟が進んだ時間', `x+${g}`], ['兄が進んだ道のり', `${V}x`], ['弟が進んだ道のり', `${v}(x+${g})`]], eq: `${V}x=${v}(x+${g})`, mid: [['かっこをはずして', `${V}x=${v}x+${v * g}`]], ans: [['', x, '分後']] };
}
function w1Prop(r) {
  const [p, q] = r.pick([[2, 3], [3, 5], [3, 4], [2, 5], [4, 5], [5, 3], [5, 2], [7, 4], [3, 2], [5, 8]]), k = r.int(3, 12) * 10;
  const [a, b, u, w] = r.pick([['牛乳', 'コーヒー', 'mL', 'コーヒー牛乳'], ['酢', 'サラダ油', 'mL', 'ドレッシング'], ['砂糖', '小麦粉', 'g', 'クッキー']]);
  return { s: `${a}と${b}を ${p}：${q} の割合で混ぜて、${w}を作ります。`, fig: (X) => WF.ratio(a, b.replace('サラダ', ''), p, q, `${p * k}${u}`, `${X}${u}`), ask: `${a}を ${p * k}${u}使うとき、${b}は何${u}必要ですか。`, def: `${b}の量を x ${u}`, tip: '同じ順番（どちらも ' + `${a}：${b}` + '）で比を2つ書いて「＝」で結びます', eq: `${p * k}:x=${p}:${q}`, mid: [['外側の積＝内側の積より', `${p}x=${p * k}*${q}`]], ans: [['', q * k, u]] };
}
function w1Trip(r) {
  const h = r.chance(0.4), [v, V] = h ? r.pick([[4, 6], [3, 6], [4, 12], [10, 15], [6, 12]]) : r.pick([[60, 80], [50, 75], [60, 90], [60, 120], [70, 140], [80, 120], [60, 100]]);
  const L = lcm(v, V), m = h ? 1 : r.int(1, 6), x = L * m, a = L / v, b = L / V, T = (a + b) * m, [U, D, tm] = h ? ['時速', 'km', '時間'] : ['分速', 'm', '分']; if (!h && x < 400) retry();
  const pl = r.pick(['公園', '図書館', '駅', '学校']);
  return { s: `家から${pl}までを往復しました。行きは${U} ${v}${D}、帰りは${U} ${V}${D}で進んだところ、往復で ${T}${tm}かかりました。`, fig: (X) => WF.trip(pl, `${U}${v}${D}`, `${U}${V}${D}`, `${T}${tm}`, `${X}${D}`), ask: `家から${pl}までの道のりは何${D}ですか。`, def: `家から${pl}までの道のりを x ${D}`, tip: '時間＝道のり÷速さ。（行きの時間）＋（帰りの時間）＝（往復の時間）', qty: [['行きの時間', `{x/${v}}`], ['帰りの時間', `{x/${V}}`]], eq: `{x/${v}}+{x/${V}}=${T}`, mid: [[`両辺に${L}をかけて`, `${wK(a)}x+${wK(b)}x=${T * L}`]], ans: [['', x, D]] };
}
function w1Rate(r) {
  const [a] = r.pick([['シャツ'], ['くつ'], ['かばん'], ['ぼうし']]);
  if (r.chance(0.5)) {
    const p = r.pick([10, 20, 30, 40]), x = r.int(4, 40) * 100;
    return { s: `ある${a}を、定価の ${p}％引きで買うと、代金は ${x * (100 - p) / 100}円でした。`, fig: (X) => WF.sale(p, x * (100 - p) / 100, X), ask: `この${a}の定価は何円ですか。`, def: '定価を x 円', tip: `${p}％引きの値段は、定価の（100−${p}）％です`, qty: [['代金', `x*{${100 - p}/100}`]], eq: `{${100 - p}/100}x=${x * (100 - p) / 100}`, mid: [['両辺に100をかけて', `${100 - p}x=${x * (100 - p)}`]], ans: [['', x, '円']] };
  }
  const p = r.pick([20, 30, 40, 50]), x = r.int(5, 30) * 100, d = r.int(1, 6) * 100, g = x * p / 100 - d; if (g < 40) retry();
  return { s: `ある${a}に、原価の ${p}％の利益を見こんで定価をつけました。定価の ${d}円引きで売ると、利益は ${g}円でした。`, fig: (X) => WF.profit(p, d, g, X), ask: `この${a}の原価は何円ですか。`, def: '原価を x 円', tip: '（売った値段）−（原価）＝（利益）', qty: [['定価', `{${100 + p}/100}x`], ['売った値段', `{${100 + p}/100}x-${d}`]], eq: `{${100 + p}/100}x-${d}-x=${g}`, mid: [['両辺に100をかけて', `${100 + p}x-${d * 100}-100x=${g * 100}`]], ans: [['', x, '円']] };
}
function w1Salt(r) {
  if (r.chance(0.5)) {
    const [p, q] = r.pick([[8, 5], [10, 6], [12, 8], [6, 4], [15, 10], [9, 6], [10, 8], [5, 4]]), W = r.int(2, 10) * 50, x = W * (p - q) / q; if (!Number.isInteger(x) || x % 5) retry();
    return { s: `${p}％の食塩水が ${W}g あります。これに水を加えて、${q}％の食塩水にします。`, fig: (X) => WF.salt([[`${p}％`, `${W}g`], ['水', `${X}g`], [`${q}％`, '']]), ask: '水を何g加えればよいですか。', def: '加える水を x g', tip: '水を加えても、食塩の重さは変わりません。食塩の重さ＝食塩水の重さ×濃度', qty: [['はじめの食塩', `${W}*{${p}/100}`], ['水を加えたあとの食塩', `(${W}+x)*{${q}/100}`]], eq: `${W}*{${p}/100}=(${W}+x)*{${q}/100}`, mid: [['両辺に100をかけて', `${W * p}=${q}(${W}+x)`], ['かっこをはずして', `${W * p}=${q * W}+${q}x`]], ans: [['', x, 'g']] };
  }
  const p = r.int(2, 8), q = p + r.int(4, 10), m = r.int(p + 1, q - 1), W = r.int(2, 8) * 50, x = W * (q - m) / (m - p); if (!Number.isInteger(x) || x % 10 || x > 800) retry();
  return { s: `${p}％の食塩水と ${q}％の食塩水 ${W}g を混ぜて、${m}％の食塩水を作ります。`, fig: (X) => WF.salt([[`${p}％`, `${X}g`], [`${q}％`, `${W}g`], [`${m}％`, '']]), ask: `${p}％の食塩水は何g必要ですか。`, def: `${p}％の食塩水を x g`, tip: '混ぜる前と後で、食塩の重さの合計は変わりません。食塩の重さ＝食塩水の重さ×濃度', qty: [['混ぜる前の食塩', `{${p}/100}x+${W}*{${q}/100}`], ['混ぜた後の食塩', `(x+${W})*{${m}/100}`]], eq: `{${p}/100}x+${W}*{${q}/100}=(x+${W})*{${m}/100}`, mid: [['両辺に100をかけて', `${p}x+${W * q}=${m}(x+${W})`], ['かっこをはずして', `${p}x+${W * q}=${m}x+${m * W}`]], ans: [['', x, 'g']] };
}
function w1Digit(r) {
  const a = r.int(1, 8), x = r.int(1, 9); if (a === x) retry();
  const D = 9 * (x - a), N = 10 * a + x;
  return { s: `十の位の数が ${a} である2けたの自然数があります。十の位の数と一の位の数を入れかえた数は、もとの数より ${Math.abs(D)} ${D > 0 ? '大きく' : '小さく'}なります。`, fig: (X) => WF.digit(a, X, `${Math.abs(D)} ${D > 0 ? '大きい' : '小さい'}`), ask: 'もとの自然数を求めなさい。', def: '一の位の数を x ', tip: '2けたの数は「10×（十の位の数）＋（一の位の数）」と表せます', qty: [['もとの数', `${10 * a}+x`], ['入れかえた数', `10x+${a}`]], eq: `10x+${a}=(${10 * a}+x)${wPM(D)}`, fin: [['もとの数は', `${10 * a}+${x}=${N}`]], ans: [['', N, '']] };
}
function w1Bench(r) {
  const p = r.int(3, 6), q = p + 1, e = r.int(1, q - 1), b = r.int(2, 20), x = b + q - e, T = p * x + b;
  return { s: `長いすに生徒が ${p}人ずつすわると、${b}人がすわれません。${q}人ずつすわると、最後の1脚だけ ${e}人になり、使わない長いすはありません。`, fig: () => WF.bench(p, b, q, e), ask: '長いすの数と、生徒の人数を求めなさい。', def: '長いすの数を x 脚', tip: `${q}人ずつすわる長いすは（x−1）脚です。生徒の人数を2通りに表して「＝」で結びます`.replace('x', H.v('x')), qty: [[`${p}人ずつのとき`, `${p}x+${b}`], [`${q}人ずつのとき`, `${q}(x-1)+${e}`]], eq: `${p}x+${b}=${q}(x-1)+${e}`, mid: [['かっこをはずして', `${p}x+${b}=${q}x-${q}+${e}`]], fin: [['生徒の人数', `${p}*${x}+${b}=${T}`]], ans: [['長いす ', x, '脚'], ['生徒 ', T, '人']] };
}

/* ======================= 中2：連立方程式 ======================= */
function w2Num(r) {
  const y = r.int(3, 25), k = r.int(0, 2), base = { ask: 'この2つの数を求めなさい。', def: '大きい数を x 、小さい数を y ', tip: '文の中から「等しい関係」を2つ見つけて、2つの式を作ります' };
  if (k === 0) { const x = y + r.int(2, 20); return { ...base, fig: (X, Y) => WF.diff(x + y, x - y, X, Y), s: `大小2つの数があります。その和は ${x + y}、差は ${x - y} です。`, why: ['和', '差'], eq: [`x+y=${x + y}`, `x-y=${x - y}`], ans: [['大きい数 ', x, ''], ['小さい数 ', y, '']] }; }
  const a = r.int(2, 3), c = r.nz(1, 6), x = a * y + c; if (x <= y) retry();
  return { ...base, fig: (X, Y) => WF.mult(x + y, a, c, X, Y), s: `大小2つの数があります。その和は ${x + y} で、大きい数は小さい数の ${a}倍より ${Math.abs(c)} ${c > 0 ? '大きい' : '小さい'}数です。`, why: ['和', '大きい数'], eq: [`x+y=${x + y}`, `x=${a}y${wPM(c)}`], ans: [['大きい数 ', x, ''], ['小さい数 ', y, '']] };
}
function w2Count(r) {
  if (r.chance(0.45)) {
    const [s, a, b, u, p, q] = r.pick([['バスケットボールの試合で、2点シュートと3点シュート', '2点シュート', '3点シュート', '本', 2, 3], ['虫かごの中に、カブトムシとクモ', 'カブトムシ', 'クモ', '匹', 6, 8], ['駐車場に、二輪車と四輪車', '二輪車', '四輪車', '台', 2, 4]]);
    const n = r.int(8, 25), x = r.int(3, n - 3), T = p * x + q * (n - x), ball = u === '本';
    return { s: ball ? `${s}を合わせて ${n}本決め、得点は ${T}点でした。` : `${s}が合わせて ${n}${u}います。${u === '匹' ? '足' : 'タイヤ'}の数は、全部で ${T}本です。`.replace('台います', '台あります'), fig: (X, Y) => WF.two([a, `${p}${ball ? '点' : '本'}×${X}`], [b, `${q}${ball ? '点' : '本'}×${Y}`], `合わせて ${n}${u}`, `全部で ${T}${ball ? '点' : '本'}`), ask: `${a}と${b}は、それぞれ何${u}ですか。`, def: `${a}を x ${u}、${b}を y ${u}`, tip: `（${ball ? '本' : u}数の合計）と（${ball ? '得点' : '本数'}の合計）で、式を2つ作ります`, why: [`${u}数の合計`, ball ? '得点の合計' : u === '匹' ? '足の合計' : 'タイヤの合計'], eq: [`x+y=${n}`, `${p}x+${q}y=${T}`], ans: [[a + ' ', x, u], [b + ' ', n - x, u]] };
  }
  const ad = r.chance(0.35), n = r.int(8, 24), x = r.int(3, n - 3), y = n - x;
  if (ad) { const p = r.pick([500, 600, 800, 1000, 1200]), q = r.pick([200, 300, 400, 500]); if (p <= q) retry(); return { s: `入館料が大人 ${p}円、子ども ${q}円の博物館に、合わせて ${n}人で入ると、全部で ${p * x + q * y}円でした。`, fig: (X, Y) => WF.two(['大人', `${p}円×${X}`], ['子ども', `${q}円×${Y}`], `合わせて ${n}人`, `入館料 ${p * x + q * y}円`), ask: '大人と子どもの人数を求めなさい。', def: '大人を x 人、子どもを y 人', tip: '（人数の合計）と（入館料の合計）で、式を2つ作ります', why: ['人数の合計', '入館料の合計'], eq: [`x+y=${n}`, `${p}x+${q}y=${p * x + q * y}`], ans: [['大人 ', x, '人'], ['子ども ', y, '人']] }; }
  const [a, b, u, p1, p2, q1, q2] = r.pick(W_PAIR), p = ten(r, p1, p2), q = ten(r, q1, q2); if (p <= q) retry();
  return { s: `1${u} ${p}円の${a}と、1${u} ${q}円の${b}を、合わせて ${n}${u}買うと、代金は ${p * x + q * y}円でした。`, fig: (X, Y) => WF.two([a, `${p}円×${X}`], [b, `${q}円×${Y}`], `合わせて ${n}${u}`, `代金 ${p * x + q * y}円`), ask: `${a}と${b}を、それぞれ何${u}買いましたか。`, def: `${a}を x ${u}、${b}を y ${u}`, tip: `（${u}数の合計）と（代金の合計）で、式を2つ作ります`, why: [`${u}数の合計`, '代金の合計'], eq: [`x+y=${n}`, `${p}x+${q}y=${p * x + q * y}`], ans: [[a + ' ', x, u], [b + ' ', y, u]] };
}
function w2Price(r) {
  const [a, b, u, p1, p2, q1, q2] = r.pick(W_PAIR), p = ten(r, p1, p2), q = ten(r, q1, q2), [m, n, k, l] = [r.int(1, 6), r.int(1, 6), r.int(1, 6), r.int(1, 6)]; if (p <= q || m * l === n * k || (m === k && n === l) || (m === 1 && n === 1) || (k === 1 && l === 1)) retry();
  return { s: `${a}${m}${u}と${b}${n}${u}の代金は ${m * p + n * q}円、${a}${k}${u}と${b}${l}${u}の代金は ${k * p + l * q}円です。`, fig: () => WF.price(a, b, u, m, n, m * p + n * q, k, l, k * p + l * q), ask: `${a}1${u}と${b}1${u}の値段を、それぞれ求めなさい。`, def: `${a}1${u}を x 円、${b}1${u}を y 円`, tip: '2通りの買い方のそれぞれで、代金の式を作ります', why: ['1つ目の買い方', '2つ目の買い方'], eq: [`${wK(m)}x+${wK(n)}y=${m * p + n * q}`, `${wK(k)}x+${wK(l)}y=${k * p + l * q}`], ans: [[a + ' ', p, '円'], [b + ' ', q, '円']] };
}
const W_WALK = [[60, 120], [60, 150], [70, 140], [80, 160], [80, 200], [50, 100], [60, 180], [75, 150]];
function w2Time(r) {
  const [v, V] = r.pick(W_WALK), x = r.int(3, 20), y = r.int(3, 15), D = v * x + V * y;
  return { s: `家から ${D}m はなれた駅へ、はじめは分速 ${v}m で歩き、途中から分速 ${V}m で走ると、全部で ${x + y}分かかりました。`, fig: (X, Y) => WF.road(v, V, D, x + y, `${X}分`, `${Y}分`), ask: '歩いた時間と走った時間を求めなさい。', def: '歩いた時間を x 分、走った時間を y 分', tip: '（時間の合計）と（道のりの合計）で、式を2つ作ります。道のり＝速さ×時間', qty: [['歩いた道のり', `${v}x`], ['走った道のり', `${V}y`]], why: ['時間の合計', '道のりの合計'], eq: [`x+y=${x + y}`, `${v}x+${V}y=${D}`], ans: [['歩き ', x, '分'], ['走り ', y, '分']] };
}
function w2Digit(r) {
  const x = r.int(1, 9), y = r.int(1, 9), D = 9 * (y - x), N = 10 * x + y; if (x === y) retry();
  return { s: `2けたの自然数があります。各位の数の和は ${x + y} で、十の位と一の位の数を入れかえた数は、もとの数より ${Math.abs(D)} ${D > 0 ? '大きく' : '小さく'}なります。`, fig: (X, Y) => WF.digit(X === 'x' ? X : '○', X === 'x' ? Y : '△', `${Math.abs(D)} ${D > 0 ? '大きい' : '小さい'}`), ask: 'もとの自然数を求めなさい。', def: '十の位の数を x 、一の位の数を y ', tip: '2けたの数は「10×（十の位の数）＋（一の位の数）」と表せます', qty: [['もとの数', '10x+y'], ['入れかえた数', '10y+x']], why: ['位の数の和', '入れかえた数'], eq: [`x+y=${x + y}`, `10y+x=10x+y${wPM(D)}`], fin: [['もとの数は', `10*${x}+${y}=${N}`]], ans: [['', N, '']] };
}
const W_AGES = []; // [今の倍率, 子どもの年齢, 何年後, そのときの倍率]
for (let k = 3; k <= 7; k++) for (let c = 4; c <= 14; c++) for (let n = 2; n <= 25; n++) { const j = (k * c + n) / (c + n), d = k * c - c; if (Number.isInteger(j) && j > 1 && d >= 22 && d <= 42) W_AGES.push([k, c, n, j]); }
function w2Age(r) {
  const [k, c, n, j] = r.pick(W_AGES), f = k * c, who = r.pick(['父', '母']);
  return { s: `現在、${who}の年齢は子どもの年齢の ${k}倍です。${n}年後には、${who}の年齢は子どもの年齢の ${j}倍になります。`, fig: (X, Y) => WF.ages(who, k, n, j, X, Y), ask: `現在の${who}と子どもの年齢を、それぞれ求めなさい。`, def: `現在の${who}を x 歳、子どもを y 歳`, tip: `「現在」と「${n}年後」で、式を2つ作ります。${n}年後は、2人とも ${n}歳ふえます`, qty: [[`${n}年後の${who}`, `x+${n}`], [`${n}年後の子ども`, `y+${n}`]], why: ['現在', `${n}年後`], eq: [`x=${k}y`, `x+${n}=${j}(y+${n})`], mid: [null, ['かっこをはずして', `x+${n}=${j}y+${j * n}`]], ans: [[who + ' ', f, '歳'], ['子ども ', c, '歳']] };
}
function w2Road(r) {
  const [v, V] = r.pick(W_WALK), a = r.int(4, 20), b = r.int(3, 15), x = v * a, y = V * b, L = lcm(v, V);
  return { s: `家から ${x + y}m はなれた駅へ、はじめは分速 ${v}m で歩き、途中から分速 ${V}m で走ると、全部で ${a + b}分かかりました。`, fig: (X, Y) => WF.road(v, V, x + y, a + b, `${X}m`, `${Y}m`), ask: '歩いた道のりと走った道のりを求めなさい。', def: '歩いた道のりを x m、走った道のりを y m', tip: '（道のりの合計）と（時間の合計）で、式を2つ作ります。時間＝道のり÷速さ', qty: [['歩いた時間', `{x/${v}}`], ['走った時間', `{y/${V}}`]], why: ['道のりの合計', '時間の合計'], eq: [`x+y=${x + y}`, `{x/${v}}+{y/${V}}=${a + b}`], mid: [null, [`両辺に${L}をかけて`, `${wK(L / v)}x+${wK(L / V)}y=${L * (a + b)}`]], ans: [['歩き ', x, 'm'], ['走り ', y, 'm']] };
}
function w2Rate(r) {
  const p = r.pick([5, 10, 15, 20]), q = r.pick([5, 10, 15, 20]), x = r.int(4, 16) * 20, y = r.int(4, 16) * 20, up = r.chance(0.5), D = (p * x - q * y) / 100 * (up ? 1 : -1); if (!Number.isInteger(D) || !D || x === y || !Number.isInteger(p * x / 100)) retry();
  const e2 = (d) => (up ? `{${p}/${d}}x-{${q}/${d}}y=${D}` : `-{${p}/${d}}x+{${q}/${d}}y=${D}`);
  const [A, B] = up ? ['増え', '減り'] : ['減り', '増え'];
  return { s: `ある中学校の昨年の生徒数は ${x + y}人でした。今年は、男子が ${p}％${A}、女子が ${q}％${B}、全体で ${Math.abs(D)}人${D > 0 ? '増え' : '減り'}ました。`, fig: (X, Y) => WF.table(x + y, `${p}％${up ? '増' : '減'}`, `${q}％${up ? '減' : '増'}`, `${Math.abs(D)}人${D > 0 ? '増' : '減'}`, X, Y), ask: '昨年の男子と女子の人数を求めなさい。', def: '昨年の男子を x 人、女子を y 人', tip: '「昨年の人数の合計」と「増えたり減ったりした人数」で、式を2つ作ります。減った人数は − で表します', qty: [[`${up ? '増えた' : '減った'}男子`, `{${p}/100}x`], [`${up ? '減った' : '増えた'}女子`, `{${q}/100}y`]], why: ['昨年の合計', '増減の合計'], eq: [`x+y=${x + y}`, e2(100)], mid: [null, ['両辺に100をかけて', up ? `${p}x-${q}y=${D * 100}` : `-${p}x+${q}y=${D * 100}`]], ans: [['男子 ', x, '人'], ['女子 ', y, '人']] };
}
function w2Salt(r) {
  const p = r.int(2, 9), q = p + r.int(3, 10), m = r.int(p + 1, q - 1), W = r.int(2, 8) * 100, y = W * (m - p) / (q - p); if (!Number.isInteger(y) || y % 10) retry();
  return { s: `${p}％の食塩水と ${q}％の食塩水を混ぜて、${m}％の食塩水を ${W}g 作ります。`, fig: (X, Y) => WF.salt([[`${p}％`, `${X}g`], [`${q}％`, `${Y}g`], [`${m}％`, `${W}g`]]), ask: 'それぞれ何g混ぜればよいですか。', def: `${p}％の食塩水を x g、${q}％の食塩水を y g`, tip: '（食塩水の重さ）と（食塩の重さ）で、式を2つ作ります。食塩の重さ＝食塩水の重さ×濃度', qty: [[`${p}％の中の食塩`, `{${p}/100}x`], [`${q}％の中の食塩`, `{${q}/100}y`]], why: ['食塩水の重さ', '食塩の重さ'], eq: [`x+y=${W}`, `{${p}/100}x+{${q}/100}y=${W}*{${m}/100}`], mid: [null, ['両辺に100をかけて', `${p}x+${q}y=${W * m}`]], ans: [[`${p}％ `, W - y, 'g'], [`${q}％ `, y, 'g']] };
}
function w2Lake(r) {
  const x = ten(r, 80, 250), y = ten(r, 50, 120), a = r.int(4, 30), D = a * (x + y), b = D / (x - y); if (x <= y || !Number.isInteger(b) || b > 90 || D < 1000 || D > 6000) retry();
  return { s: `周囲 ${D}m の池を、A は自転車、B は徒歩で、同時に同じ所を出発してまわります。反対方向なら ${a}分後に出会い、同じ方向なら ${b}分後に A が B に追いつきます。`, fig: () => WF.lake(D, a, b), ask: 'A、B の分速を求めなさい。', def: 'A を分速 x m、B を分速 y m', tip: '反対方向：2人の道のりの和が池1周分。同じ方向：2人の道のりの差が池1周分', why: ['反対方向', '同じ方向'], eq: [`${a}x+${a}y=${D}`, `${b}x-${b}y=${D}`], ans: [['A 分速 ', x, 'm'], ['B 分速 ', y, 'm']] };
}
function w2Train(r) {
  const y = r.int(15, 35), x = r.int(6, 24) * 10, a = r.int(20, 60), b = a + r.int(5, 40), P1 = a * y - x, P2 = b * y - x; if (P1 % 10 || P2 % 10 || P1 < 200) retry();
  return { s: `一定の速さの列車が、${P1}m の鉄橋を渡り始めてから渡り終わるまでに ${a}秒、${P2}m のトンネルに入り始めてから出終わるまでに ${b}秒かかります。`, fig: (X) => WF.train(P1, a, P2, b, X), ask: '列車の長さと秒速を求めなさい。', def: '列車の長さを x m、速さを秒速 y m', tip: '渡り始めてから渡り終わるまでに進む道のりは（鉄橋の長さ）＋（列車の長さ）です', qty: [['鉄橋で進む道のり', `${P1}+x`], ['トンネルで進む道のり', `${P2}+x`]], why: ['鉄橋', 'トンネル'], eq: [`${P1}+x=${a}y`, `${P2}+x=${b}y`], ans: [['長さ ', x, 'm'], ['秒速 ', y, 'm']] };
}

/* ======================= 中3：二次方程式 ======================= */
const w3No = (bad, why) => [['問題に合うものは', `${why}ので、x＝${gN(bad)} は問題に合わない`]];
function w3Num(r) {
  const two3 = r.chance(0.4), p = two3 ? r.int(1, 8) : -r.int(1, 9), q = r.int(2, 12), s = p + q, c = -p * q; if (s < 1 || p === q) retry();
  const than = s === 1 ? 'もとの数より' : `もとの数の ${s}倍より`, lo = Math.min(p, q), hi = Math.max(p, q);
  return { s: `ある${two3 ? '' : '正の'}数を2乗すると、${than} ${Math.abs(c)} ${c > 0 ? '大きく' : '小さく'}なります。`, ask: `ある${two3 ? '' : '正の'}数を${two3 ? 'すべて' : ''}求めなさい。`, def: `ある${two3 ? '' : '正の'}数を x `, tip: '「2乗した数」と「もとの数の何倍か」を x の式で表して、「＝」で結びます'.replace('x', H.v('x')), qty: [['2乗した数', 'x^2']], eq: `x^2=${wK(s)}x${wPM(c)}`, fin: two3 ? [] : w3No(p, '正の数を求める'), form: two3 ? 'wset' : 'ws', ans: two3 ? [['', lo, ''], ['', hi, '']] : [['', q, '']] };
}
function w3Int(r) {
  const k = r.int(0, 2), x = r.int(2, 14);
  if (k === 0) return { s: `連続する2つの正の整数があります。その積は ${x * (x + 1)} です。`, fig: () => WF.pair('小', '大', 1, `積が ${x * (x + 1)}`), ask: 'この2つの整数を求めなさい。', def: '小さい方の整数を x ', tip: '連続する整数は1ちがうので、大きい方は x＋1 と表せます'.replace('x', H.v('x')), qty: [['大きい方の整数', 'x+1']], eq: `x(x+1)=${x * (x + 1)}`, fin: [...w3No(-x - 1, '正の整数な'), ['大きい方は', `${x}+1=${x + 1}`]], ans: [['', x, ''], ['', x + 1, '']] };
  if (k === 1) { const d = r.int(2, 8); return { s: `差が ${d} である2つの正の整数があります。その積は ${x * (x + d)} です。`, fig: () => WF.pair('小', '大', d, `積が ${x * (x + d)}`), ask: 'この2つの整数を求めなさい。', def: '小さい方の整数を x ', tip: `差が ${d} なので、大きい方は x＋${d} と表せます`.replace('x', H.v('x')), qty: [['大きい方の整数', `x+${d}`]], eq: `x(x+${d})=${x * (x + d)}`, fin: [...w3No(-x - d, '正の整数な'), ['大きい方は', `${x}+${d}=${x + d}`]], ans: [['', x, ''], ['', x + d, '']] }; }
  const T = x * x + (x + 1) ** 2;
  return { s: `連続する2つの正の整数があります。それぞれを2乗した数の和は ${T} です。`, fig: () => WF.pair('小', '大', 1, `2乗の和が ${T}`), ask: 'この2つの整数を求めなさい。', def: '小さい方の整数を x ', tip: '大きい方は x＋1。それぞれを2乗してたします'.replace('x', H.v('x')), qty: [['大きい方の2乗', '(x+1)^2']], eq: `x^2+(x+1)^2=${T}`, mid: [['展開して', `x^2+x^2+2x+1=${T}`]], fin: [...w3No(-x - 1, '正の整数な'), ['大きい方は', `${x}+1=${x + 1}`]], ans: [['', x, ''], ['', x + 1, '']] };
}
function w3Rect(r) {
  const x = r.int(2, 12), d = r.int(1, 8), y = x + d;
  if (r.chance(0.5)) return { s: `横の長さが縦の長さより ${d}cm 長い長方形があります。面積は ${x * y}cm² です。`, fig: (X) => WF.rect(`${X}cm`, `縦より ${d}cm 長い`, '面積', `${x * y}cm²`), ask: '縦の長さは何cmですか。', def: '縦の長さを x cm ', tip: '長方形の面積＝縦×横', qty: [['横の長さ', `x+${d}`]], eq: `x(x+${d})=${x * y}`, fin: w3No(-y, '長さは正の数な'), ans: [['', x, 'cm']] };
  return { s: `周の長さが ${2 * (x + y)}cm、面積が ${x * y}cm² の長方形があります。縦は横より短くなっています。`, fig: (X) => WF.rect(`${X}cm`, `周の長さ ${2 * (x + y)}cm`, '面積', `${x * y}cm²`), ask: '縦の長さは何cmですか。', def: '縦の長さを x cm ', tip: `縦と横の和は、周の長さの半分の ${x + y}cm です`, qty: [['横の長さ', `${x + y}-x`]], eq: `x(${x + y}-x)=${x * y}`, fin: w3No(y, '縦は横より短い'), ans: [['', x, 'cm']] };
}
function w3Path(r) {
  const x = r.int(1, 4), a = r.int(8, 20), b = a + r.int(1, 12); if (a - x < 5) retry();
  return { s: `縦 ${a}m、横 ${b}m の長方形の土地に、同じ幅の道を縦と横に1本ずつ作り、残りを畑にすると、畑の面積は ${(a - x) * (b - x)}m² になりました。`, fig: (X) => WF.path(a, b, X), ask: '道の幅は何mですか。', def: '道の幅を x m', tip: '道を土地のはしに寄せて考えると、畑は1つの長方形になります', qty: [['畑の縦', `${a}-x`], ['畑の横', `${b}-x`]], eq: `(${a}-x)(${b}-x)=${(a - x) * (b - x)}`, fin: w3No(a + b - x, `道の幅は ${a}m より短い`), ans: [['', x, 'm']] };
}
function w3Square(r) {
  const x = r.int(4, 15), a = r.int(1, 5), b = r.int(1, 8), S = (x - a) * (x + b), o = a - b - x; if (x - a < 2 || a === b) retry();
  return { s: `正方形の縦を ${a}cm 短くし、横を ${b}cm 長くして長方形を作ると、面積が ${S}cm² になりました。`, fig: (X) => WF.square(a, b, X), ask: 'もとの正方形の1辺の長さは何cmですか。', def: 'もとの正方形の1辺を x cm ', tip: '長方形の縦と横を、それぞれ x の式で表します'.replace('x', H.v('x')), qty: [['長方形の縦', `x-${a}`], ['長方形の横', `x+${b}`]], eq: `(x-${a})(x+${b})=${S}`, fin: w3No(o, `1辺は ${a}cm より長い`), ans: [['', x, 'cm']] };
}
function w3Seq(r) {
  const n = r.int(4, 15), k = r.int(2, 6), c = (n - 1) * (n + 1) - k * n, o = k - n; if (c < 1 || o > 0) retry(); // x²−kx−(c＋1)＝0 の解は n と k−n
  return { s: `連続する3つの正の整数があります。いちばん小さい数といちばん大きい数の積は、まん中の数の ${k}倍より ${c} 大きくなります。`, fig: () => WF.seq(['小', '中', '大'], '小と大の積は、', `中の${k}倍より ${c} 大きい`), ask: 'この3つの整数を求めなさい。', def: 'まん中の整数を x ', tip: 'まん中を x とすると、いちばん小さい数は x−1、いちばん大きい数は x＋1 です'.replace(/x/g, H.v('x')), qty: [['小さい数と大きい数の積', '(x-1)(x+1)']], eq: `(x-1)(x+1)=${k}x+${c}`, fin: [...w3No(o, '正の整数な'), ['残りの2つは', `${n}-1=${n - 1}`], ['', `${n}+1=${n + 1}`]], ans: [['', n - 1, ''], ['', n, ''], ['', n + 1, '']] };
}
function w3Box(r) {
  const h = r.int(2, 5), m = r.int(3, 12), x = m + 2 * h, d = r.chance(0.5) ? 0 : r.int(2, 6), V = h * m * (m + d), o = 2 * h - m - d;
  if (!d) return { s: `正方形の厚紙の4すみから、1辺が ${h}cm の正方形を切り取ってふたのない箱を作ると、容積が ${V}cm³ になりました。`, fig: (X) => WF.box(h, `${X}cm`, `${X}cm`), ask: 'もとの厚紙の1辺の長さは何cmですか。', def: '厚紙の1辺を x cm ', tip: `箱の底の1辺は、厚紙の1辺から ${h}cm を2つ分ひいた長さです。容積＝底面積×高さ`, qty: [['箱の底の1辺', `x-${2 * h}`], ['箱の高さ', `${h}`]], eq: `${h}(x-${2 * h})^2=${V}`, mid: [[`両辺を${h}でわって`, `(x-${2 * h})^2=${m * m}`]], fin: w3No(o, `1辺は ${2 * h}cm より長い`), ans: [['', x, 'cm']] };
  return { s: `横が縦より ${d}cm 長い長方形の厚紙の4すみから、1辺が ${h}cm の正方形を切り取ってふたのない箱を作ると、容積が ${V}cm³ になりました。`, fig: (X) => WF.box(h, `${X}cm`, `縦より ${d}cm 長い`), ask: '厚紙の縦の長さは何cmですか。', def: '厚紙の縦を x cm ', tip: `箱の底の縦と横は、厚紙の縦と横から ${h}cm を2つ分ずつひいた長さです。容積＝底面積×高さ`, qty: [['箱の底の縦', `x-${2 * h}`], ['箱の底の横', `x+${d}-${2 * h}`]], eq: `${h}(x-${2 * h})(x${d === 2 * h ? '' : wPM(d - 2 * h)})=${V}`, mid: [[`両辺を${h}でわって`, `(x-${2 * h})(x${d === 2 * h ? '' : wPM(d - 2 * h)})=${m * (m + d)}`]], fin: w3No(o, `縦は ${2 * h}cm より長い`), ans: [['', x, 'cm']] };
}
function w3Move(r) {
  const L = r.int(4, 10) * 2, x = r.int(1, L / 2 - 1), S = x * (L - x) / 2; if (!Number.isInteger(S)) retry();
  return { s: `1辺 ${L}cm の正方形 ABCD の辺上を、点P は A から B へ、点Q は B から C へ、同時に出発して毎秒 1cm で動きます。`, fig: () => WF.move(L, S), ask: `△PBQ の面積が ${S}cm² になるのは何秒後ですか。すべて求めなさい。`, def: '出発してから x 秒後', tip: 'x 秒後の PB と BQ の長さを、x の式で表します。三角形の面積＝底辺×高さ÷2'.replace(/x/g, H.v('x')), qty: [['PBの長さ', `${L}-x`], ['BQの長さ', 'x']], eq: `{1/2}x(${L}-x)=${S}`, mid: [['両辺に2をかけて', `x(${L}-x)=${2 * S}`]], fin: [['問題に合うものは', `どちらも 0秒から ${L}秒の間なので、問題に合う`]], form: 'wset', ans: [['', x, '秒後'], ['', L - x, '秒後']] };
}
function w3Throw(r) {
  const p = r.int(1, 4), q = p + r.int(1, 4), v = 5 * (p + q), h = 5 * p * q;
  return { s: `ボールを秒速 ${v}m で真上に投げ上げると、x 秒後の高さは、およそ（${v}x−5x²）m になります。`, fig: () => WF.ball(v, h), ask: `ボールの高さが ${h}m になるのは、投げ上げてから何秒後ですか。すべて求めなさい。`, def: '投げ上げてから x 秒後', tip: `高さを表す式が ${h} になるときの x の値を求めます`.replace('x', H.v('x')), eq: `${v}x-5x^2=${h}`, fin: [['問題に合うものは', '上がるときと下りるときの2回あるので、どちらも問題に合う']], form: 'wset', ans: [['', p, '秒後'], ['', q, '秒後']] };
}
function w3Match(r) {
  const x = r.int(4, 14), T = x * (x - 1) / 2;
  return { s: `何チームかで、どのチームとも1回ずつ試合をします。試合は全部で ${T}試合になります。`, fig: () => WF.match(), ask: 'チームの数を求めなさい。', def: 'チームの数を x チーム', tip: '1つのチームは、自分以外の（x−1）チームと試合をします。同じ試合を2回数えているので、2でわります'.replace('x', H.v('x')), qty: [['1チームの試合数', 'x-1']], eq: `{x(x-1)/2}=${T}`, mid: [['両辺に2をかけて', `x(x-1)=${2 * T}`]], fin: w3No(1 - x, 'チームの数は正の整数な'), ans: [['', x, 'チーム']] };
}

/* ======================= 単元一覧（文章題） ======================= */
const WORD_UNITS = [
  { id: '1C', g: 1, name: '一次方程式の文章題', form: 'ws',
    gen: wGen({ 1: [w1Num, w1Buy, w1Change, w1Len], 2: [w1Two, w1Share, w1Age, w1Seq, w1Chase, w1Prop], 3: [w1Trip, w1Rate, w1Salt, w1Digit, w1Bench] },
      { 1: [w1Num, w1Buy, w1Change, w1Len], 2: [w1Two, w1Share, w1Age, w1Chase] }),
    types: { 1: ['ある数を求める', '代金', 'おつり', '長さ', '方程式をつくる'], 2: ['2種類の買い物', '過不足（配る）', '年齢', '連続する整数', '速さ（追いつく）', '比例式の利用', '方程式をつくる（いろいろ）'], 3: ['速さ（往復）', '割引・利益', '食塩水', '2けたの自然数', '過不足（長いす）'] } },
  { id: '2C', g: 2, name: '連立方程式の文章題', form: 'ws',
    gen: wGen({ 1: [w2Num, w2Count], 2: [w2Price, w2Time, w2Digit, w2Age], 3: [w2Road, w2Rate, w2Salt, w2Lake, w2Train] },
      { 1: [w2Num, w2Count], 2: [w2Price, w2Time, w2Digit, w2Age] }),
    types: { 1: ['2つの数', '個数と代金', '連立方程式をつくる'], 2: ['値段（2通りの買い方）', '速さ（時間を求める）', '2けたの自然数', '年齢', '連立方程式をつくる（いろいろ）'], 3: ['速さ（道のりを求める）', '割合（増減）', '食塩水', '池のまわり', '列車と鉄橋'] } },
  { id: '3B', g: 3, name: '二次方程式の文章題', form: 'ws',
    gen: wGen({ 1: [w3Num, w3Int], 2: [w3Rect, w3Path, w3Square, w3Seq], 3: [w3Box, w3Move, w3Throw, w3Match] },
      { 1: [w3Num, w3Int], 2: [w3Rect, w3Path, w3Square, w3Seq] }),
    types: { 1: ['ある数を求める', '2つの整数', '方程式をつくる'], 2: ['長方形の面積', '道の幅', '正方形の辺を変える', '連続する3つの整数', '方程式をつくる（いろいろ）'], 3: ['箱の容積', '動く点と面積', '投げ上げ', '試合の数'] } },
];
for (const u of WORD_UNITS) { u.idx = UNITS.length; UNITS.push(u); UNIT_BY_ID[u.id] = u; }
