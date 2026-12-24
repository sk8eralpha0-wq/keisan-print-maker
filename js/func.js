'use strict';
/* =========================================================
 *  関数の文章題
 *    中1 比例・反比例（1I） / 中2 一次関数（2H） / 中3 y＝ax²（3I）
 *  グラフは「時間と量」の図（timeGraph）、動く点は長方形の図（moveFig）
 * ========================================================= */
const fX = () => V_('x'), fY = () => V_('y');
/** 関数の文章題（o.fig＝文の下の図） */
const fxP = (text, a, steps, form, { fig = '', ...o } = {}) => dP(text, fig, a, steps, form, { nl: true, ...o });
const askF = () => `${fY()} を ${fX()} の式で表しなさい。`;
const eqLF = (e) => fY() + EQ_() + e;
const subX = (x, e) => lbl(`x＝${dQ(x)} を代入して`) + eqLF(e);
const subY = (y, e) => lbl(`y＝${dQ(y)} を代入して`) + dQ(y) + EQ_() + e;
const linE = (a, b) => fp(linP(a, b)), linY = (a, b) => yIs(linP(a, b));
const MUL = () => op('×'), ADD = () => op('+'), SUB = () => op(MINUS), DIVI = () => op('÷');

/* ---------- 図 ---------- */
/** 時間と量のグラフ。横は nx ます（1ます sx）、たては ny ます（1ます sy）。数字とことばは、わくの外に書く
 *  lines＝[[点の列（値）, 名前], ...]。線の名前は、図の右はし・上はしの外に書く */
function timeGraph(o) {
  if (TXT) return '';
  const { nx, ny, sx, sy, lx, ly, xu, yu, lines } = o, W = 120, H_ = 42, x0 = 26, y0 = 12;
  const X = (x) => +(x0 + x / (nx * sx) * W).toFixed(2), Y = (y) => +(y0 + H_ - y / (ny * sy) * H_).toFixed(2);
  let s = '';
  for (let i = 1; i <= nx; i++) s += `<path class="hg${i % lx ? '' : ' h2'}" d="M${X(i * sx)} ${y0}V${y0 + H_}"/>`;
  for (let i = 1; i <= ny; i++) s += `<path class="hg${i % ly ? '' : ' h2'}" d="M${x0} ${Y(i * sy)}H${x0 + W}"/>`;
  for (let i = 0; i <= nx; i += lx) s += `<text class="nt" x="${X(i * sx)}" y="${y0 + H_ + 10}" text-anchor="middle">${i * sx}</text>`;
  for (let i = ly; i <= ny; i += ly) s += `<text class="nt" x="${x0 - 3}" y="${Y(i * sy) + 3}" text-anchor="end">${i * sy}</text>`;
  s += `<path class="nx" d="M${x0} ${y0 - 2}V${y0 + H_}H${x0 + W + 2}"/><text class="nt" x="${x0 + W + 8}" y="${y0 + H_ + 10}">(${xu})</text><text class="nt" x="${x0 - 2}" y="${y0 - 5}" text-anchor="middle">(${yu})</text>`;
  for (const [ps, nm] of lines) {
    s += `<path class="fl" d="M${ps.map(p => `${X(p[0])} ${Y(p[1])}`).join('L')}"/>`;
    if (nm) { const e = ps[ps.length - 1], top = e[1] === ny * sy && e[0] < nx * sx; s += `<text class="nn" x="${X(e[0]) + (top ? 0 : 4)}" y="${Y(e[1]) + (top ? -3 : 3.5)}" text-anchor="${top ? 'middle' : 'start'}">${nm}</text>`; }
  }
  return `<svg class="nline fgr" viewBox="0 0 ${x0 + W + 25} ${y0 + H_ + 13}" role="img" aria-label="グラフ">${s}</svg>`;
}
/** 長方形ABCD（左上から左回り）と動く点。pts＝[[名前, 辺, 0〜1], ...]、fill＝ぬる図形の頂点（名前） */
function moveFig(pts, fill, sq = false) {
  if (TXT) return '';
  const w = sq ? 34 : 58, h = 30, x0 = 12, y0 = 12, C = { A: [x0, y0], B: [x0, y0 + h], C: [x0 + w, y0 + h], D: [x0 + w, y0] };
  const O = { A: [-6, -2], B: [-6, 9], C: [6, 9], D: [6, -2] }, S = { AB: [-7, 3], BC: [0, 12], CD: [7, 3], AD: [0, -5] };
  let t = '', d = '';
  for (const [n, e, k] of pts) { const a = C[e[0]], b = C[e[1]]; C[n] = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; t += `<text class="nn" x="${C[n][0] + S[e][0]}" y="${C[n][1] + S[e][1]}" text-anchor="middle">${n}</text>`; d += `<circle class="np" cx="${C[n][0]}" cy="${C[n][1]}" r="1.9"/>`; }
  for (const n of 'ABCD') t += `<text class="nn" x="${C[n][0] + O[n][0]}" y="${C[n][1] + O[n][1]}" text-anchor="middle">${n}</text>`;
  return `<svg class="nline fmv" viewBox="0 0 82 ${h + 26}" role="img" aria-label="長方形ABCDと動く点"><path class="ff" d="M${[...fill].map(n => C[n].join(' ')).join('L')}Z"/><path class="nx" d="M${[...'ABCD'].map(n => C[n].join(' ')).join('L')}Z"/>${d}${t}</svg>`;
}
/** 直角二等辺三角形が正方形に重なるようす */
function overFig() {
  if (TXT) return '';
  return '<svg class="nline fov" viewBox="0 0 116 50" role="img" aria-label="直角二等辺三角形と正方形の重なり"><path class="ff" d="M58 44V28L74 44Z"/><path class="nx" d="M34 44V4L74 44Z"/><path class="nx" d="M58 44V4H98V44Z"/><path class="nx" d="M4 44H112"/><path class="nx" d="M8 24H24"/><path class="nh" d="M28 24l-6 -2.6v5.2z"/></svg>';
}

/* ======================= 中1：比例・反比例の文章題 ======================= */
const PROP_CTX = [
  (r) => { const k = r.int(2, 12); return [`1m の重さが ${k}g の針金があります。この針金 ${fX()} m の重さを ${fY()} g とします。`, k, '（重さ）＝（1m の重さ）×（長さ）']; },
  (r) => { const k = r.int(3, 12); return [`空の水そうに、毎分 ${k}L ずつ水を入れます。${fX()} 分後の水の量を ${fY()} L とします。`, k, '（水の量）＝（1分間に入れる量）×（時間）']; },
  (r) => { const k = r.int(3, 6) * 10; return [`時速 ${k}km で走る自動車が、${fX()} 時間に進む道のりを ${fY()} km とします。`, k, '（道のり）＝（速さ）×（時間）']; },
  (r) => { const k = r.int(5, 15) * 10; return [`1冊 ${k}円のノートを ${fX()} 冊買ったときの代金を ${fY()} 円とします。`, k, '（代金）＝（1冊の値段）×（冊数）']; },
  (r) => { const k = r.int(2, 9) * 2; return [`底辺が ${k}cm、高さが ${fX()} cm の三角形の面積を ${fY()} cm² とします。`, k / 2, '（三角形の面積）＝（底辺）×（高さ）÷2']; },
];
const INV_CTX = [
  (r) => { const k = r.int(4, 24) * 3; return [`面積が ${k}cm² の長方形のたての長さを ${fX()} cm、横の長さを ${fY()} cm とします。`, k, '（横）＝（面積）÷（たて）']; },
  (r) => { const k = r.int(3, 20) * 6; return [`${k}km の道のりを、時速 ${fX()} km で進むときにかかる時間を ${fY()} 時間とします。`, k, '（時間）＝（道のり）÷（速さ）']; },
  (r) => { const k = r.int(4, 20) * 10; return [`${k}L はいる空の水そうに、毎分 ${fX()} L ずつ水を入れると、${fY()} 分でいっぱいになります。`, k, '（時間）＝（全体の量）÷（1分間に入れる量）']; },
  (r) => { const k = r.int(4, 25) * 6; return [`${k}cm のリボンを ${fX()} 等分したときの、1本分の長さを ${fY()} cm とします。`, k, '（1本分）＝（全体の長さ）÷（本数）']; },
  (r) => { const k = r.int(5, 30) * 4; return [`${k}ページの本を、1日に ${fX()} ページずつ読むと、${fY()} 日で読み終わります。`, k, '（日数）＝（全体のページ数）÷（1日に読むページ数）']; },
];
/** 比例・反比例・どちらでもないもの */
const KIND = {
  p: [r => `1本 ${r.int(5, 12) * 10}円のペン x 本の代金 y 円`, r => `時速 ${r.int(3, 9)}km で x 時間歩く道のり y km`, () => '1辺 x cm の正方形の周の長さ y cm', r => `1個 ${r.int(2, 9)}g のねじ x 個の重さ y g`, r => `たて ${r.int(2, 9)}cm、横 x cm の長方形の面積 y cm²`],
  i: [r => `面積 ${r.int(3, 9) * 6}cm² の長方形のたて x cm と横 y cm`, r => `${r.int(3, 9) * 4}km を時速 x km で歩く時間 y 時間`, r => `${r.int(3, 9) * 10}cm のひもを x 等分した1本 y cm`, r => `${r.int(3, 9) * 8}L の水を毎分 x L ずつ入れる時間 y 分`],
  n: [r => `${r.int(5, 10) * 100}円持っていて x 円使った残り y 円`, r => `周が ${r.int(5, 15) * 2}cm の長方形のたて x cm と横 y cm`, () => '1辺 x cm の正方形の面積 y cm²', r => `x 歳の人の ${r.int(3, 9)}年後の年齢 y 歳`],
};
function genFx1(r, lv, o) {
  const t = o.t;
  if (lv === 1) {
    if (t < 2) {
      const [s, k, w] = r.pick(t ? INV_CTX : PROP_CTX)(r);
      return fxP(s + askF(), t ? yHyp(k) : yIs(linP(k)), [lbl('ことばの式') + ja(w), lbl(t ? 'y＝a/x の形（反比例）' : 'y＝ax の形（比例）') + (t ? yHyp(k) : yIs(linP(k)))], 'expr');
    }
    const k = r.pick(['p', 'i']), n = r.int(1, 2), oth = r.shuffle([...KIND[k === 'p' ? 'i' : 'p'].map(f => [f, 0]), ...KIND.n.map(f => [f, 0])]).slice(0, 3 - n), l = r.shuffle([...r.shuffle(KIND[k].slice()).slice(0, n).map(f => [f, 1]), ...oth]).map(([f, ok]) => [f(r).replace(/ ([xy]) /g, (m, v) => ` ${V_(v)} `), ok]);
    return fxP(`${fY()} が ${fX()} に${k === 'p' ? '比例' : '反比例'}するものをすべて選びなさい。`, l.map((x, i) => (x[1] ? KANA[i] : '')).filter(Boolean).join('，'),
      [lbl('比例') + ja('y＝ax（x が2倍になると、y も2倍）'), lbl('反比例') + ja('y＝a/x（x が2倍になると、y は1/2倍）')], 'sel', { fig: opts(l.map(x => x[0])) });
  }
  if (lv === 2) {
    if (t === 0) {
      const [th, u, wu, q] = r.pick([['くぎ', '本', 'g', '重さ'], ['クリップ', '個', 'g', '重さ'], ['コイン', '枚', 'g', '重さ'], ['ねじ', '個', 'g', '重さ']]), a = r.pick([2, 3, 4, 5, 6, 8]), n = r.int(2, 6) * 5, m = r.int(7, 30) * 5; if (m <= n) retry();
      return fxP(`同じ${th} ${n}${u}の${q}をはかると ${a * n}${wu} でした。この${th}何${u}かの${q}は ${a * m}${wu} です。${th}は何${u}ありますか。`, dU(m, u), [lbl(`x ${u}の重さを y g とすると`) + ja('y＝ax'), lbl(`a＝${a * n}÷${n} だから`) + yIs(linP(a)), subY(a * m, linE(a))], 'u-num');
    }
    if (t === 1) {
      if (r.chance(0.6)) { const a = r.int(2, 12), n = r.int(3, 8), m = r.int(9, 25); return fxP(`空の水そうに、一定の割合で水を入れると、${n}分間で ${a * n}L はいりました。この水そうに ${a * m}L の水がはいるのは、入れ始めてから何分後ですか。`, dU(m, '分後'), [lbl('x 分後の水の量を y L とすると') + ja('y＝ax'), lbl(`a＝${a * n}÷${n} だから`) + yIs(linP(a)), subY(a * m, linE(a))], 'u-num'); }
      const a = r.int(8, 20), n = r.int(3, 9), m = r.int(10, 30); return fxP(`${n}L のガソリンで ${a * n}km 走る自動車があります。この自動車が ${a * m}km 走るには、何L のガソリンがいりますか。`, dU(m, 'L'), [lbl('x L で y km 走るとすると') + ja('y＝ax'), lbl(`a＝${a * n}÷${n} だから`) + yIs(linP(a)), subY(a * m, linE(a))], 'u-num');
    }
    if (t === 2) {
      const k = r.int(0, 2), a = r.int(3, 12), n = r.int(4, 24), b = r.int(3, 20), P_ = a * n, m = P_ / b; if (a === b || !Number.isInteger(m) || m < 2) retry();
      const st = (s) => [lbl(s) + ja('x と y の積は一定（反比例）'), lbl(`a＝${a}×${n} だから`) + yHyp(P_), lbl(`x＝${b} を代入して`) + eqLF(P_ + DIVI() + b)];
      if (k === 0) return fxP(`毎分 ${a}L ずつ水を入れると、${n}分でいっぱいになる水そうがあります。毎分 ${b}L ずつ入れると、何分でいっぱいになりますか。`, dU(m, '分'), st('毎分 x L で y 分とすると'), 'u-num');
      if (k === 1) return fxP(`${a}人ですると ${n}日かかる仕事があります。この仕事を ${b}人ですると、何日かかりますか。1人が1日にする仕事の量は同じとします。`, dU(m, '日'), st('x 人で y 日とすると'), 'u-num');
      const z = a * 4, z2 = b * 4; return fxP(`歯の数が ${z} の歯車Aと、歯の数が ${z2} の歯車Bがかみ合っています。Aが ${n}回転すると、Bは何回転しますか。`, dU(m, '回転'), [lbl('かみ合う歯の数は同じ') + z + MUL() + n + EQ_() + z * n, lbl('Bの回転数は') + z * n + DIVI() + z2], 'u-num');
    }
    const V = [40, 50, 60, 75, 80, 100], [b, a] = [r.pick(V), r.pick(V)]; if (a <= b) retry();
    const end = (v) => (v * 10 > 800 ? [800 / v, 800] : [10, v * 10]), top = a > 80; if (!top && (a - b) * 10 < 200) retry();
    const fig = timeGraph({ nx: 10, ny: 8, sx: 1, sy: 100, lx: 5, ly: 4, xu: '分', yu: 'm', lines: [[[[0, 0], end(a)], '兄'], [[[0, 0], end(b)], '弟']] }), T = '兄と弟が同時に家を出て、同じ道を歩きました。';
    const k = r.int(0, 2), w = r.int(0, 1), v = w ? b : a, nm = w ? '弟' : '兄', x1 = { 40: 5, 50: 2, 60: 5, 75: 4, 80: 5, 100: 1 }[v], rd = (n, u) => { const x = { 40: 5, 50: 2, 60: 5, 75: 4, 80: 5, 100: 1 }[u]; return lbl(`${n}のグラフは (${x}, ${x * u}) を通る`) + yIs(linP(u)); }, g = { fig, gk: `${a}/${b}/${k}/${w}` };
    if (k === 0) return fxP(`${T}グラフから、${nm}の歩く速さ（分速）を求めなさい。`, uA(v, 'm', '分速'), [lbl(`${nm}のグラフは`) + `(${x1}, ${x1 * v}) ${ja('を通る')}`, lbl('（道のり）÷（時間）') + x1 * v + DIVI() + x1], 'u-num', g);
    if (k === 1) { const m = r.int(6, 30); return fxP(`${T}このまま歩くと、家を出て ${m}分後には、2人は何m はなれていますか。`, dU((a - b) * m, 'm'), [rd('兄', a), rd('弟', b), lbl(`x＝${m} のときの差`) + a * m + SUB() + b * m], 'u-num', g); }
    const m = r.int(11, 30); return fxP(`${T}このまま歩くと、${nm}が ${v * m}m 進むのは、家を出てから何分後ですか。`, dU(m, '分後'), [rd(nm, v), subY(v * m, linE(v))], 'u-num', g);
  }
  if (t === 0) {
    const h = r.int(2, 8) * 2, v = r.int(1, 4), w = v * r.int(4, 9), a = h * v / 2, fig = moveFig([['P', 'BC', 0.6]], 'ABP'), T = `AB＝${h}cm、BC＝${w}cm の長方形で、点Pは Bから Cまで毎秒 ${v}cm で動きます。`;
    const st = [lbl('x 秒後の BP の長さ') + `${fp(linP(v))} ${ja('cm')}`, lbl('（△ABP）＝AB×BP÷2') + eqLF(H.frac(1, 2) + MUL() + h + MUL() + fp(linP(v))), lbl('まとめて') + yIs(linP(a))];
    if (r.chance(0.5)) return fxP(`${T}${fX()} 秒後の△ABPの面積を ${fY()} cm² として、${askF()}`, yIs(linP(a)), st, 'expr', { fig });
    const x = r.int(2, w / v - 1); return fxP(`${T}△ABPの面積が ${a * x}cm² になるのは、何秒後ですか。`, dU(x, '秒後'), [lbl('x 秒後の面積を y cm² とする') + ja('BP＝') + fp(linP(v)), lbl('（△ABP）＝AB×BP÷2') + yIs(linP(a)), subY(a * x, linE(a))], 'u-num', { fig });
  }
  if (t === 1) {
    const a = r.pick([60, 70, 75, 80, 90, 100, 120]), b = r.pick([40, 50, 60, 70, 75, 80]), m = r.int(5, 20), D = a * m; if (b >= a || D % 100) retry();
    return fxP(`兄と弟が同時に家を出て、${D}m はなれた駅へ向かいました。兄は分速 ${a}m、弟は分速 ${b}m で歩きます。兄が駅に着いたとき、弟は駅まであと何m のところにいますか。`, dU(D - b * m, 'm'), [lbl('兄が着く時間は') + D + DIVI() + a + EQ_() + m + ja(' 分後'), lbl('弟が進んだ道のり') + b + MUL() + m + EQ_() + b * m, lbl('残りは') + D + SUB() + b * m], 'u-num', { mis: [{ a: String(b * m), msg: '弟が進んだ道のりです。駅までの残りを答えましょう。' }].filter(x => +x.a !== D - b * m) });
  }
  if (t === 2) {
    const a = r.int(3, 12), m = r.int(5, 20), k = r.int(0, 2), P_ = a * m;
    if (k === 0) return fxP(`${P_}L はいる空の水そうに、毎分 ${a}L ずつ、いっぱいになるまで水を入れます。入れ始めてから ${fX()} 分後の水の量を ${fY()} L とするとき、${fX()} の変域を求めなさい。`, rangeH('x', 0, m), [lbl('いっぱいになる時間') + P_ + DIVI() + a + EQ_() + m, lbl('はじめは 0、終わりは') + m], 'expr');
    const v = r.int(5, 9) * 10, D = v * m, y = k === 2; return fxP(`${D}m はなれた公園まで、分速 ${v}m で歩きます。出発してから ${fX()} 分後までに歩いた道のりを ${fY()} m とするとき、${y ? fY() : fX()} の変域を求めなさい。`, y ? rangeH('y', 0, D) : rangeH('x', 0, m), y ? [lbl('出発のとき') + at2(fY(), 0), lbl('公園に着いたとき') + at2(fY(), D)] : [lbl('公園に着く時間') + D + DIVI() + v + EQ_() + m, lbl('はじめは 0、終わりは') + m], 'expr');
  }
  const x1 = r.int(4, 20), w1 = r.int(2, 12) * 5, x2 = r.int(4, 30), P_ = x1 * w1, w2 = P_ / x2; if (x1 === x2 || !Number.isInteger(w2)) retry();
  const T = `てんびんは、（支点からのきょり）×（おもりの重さ）が左右で等しいとつり合います。左は支点から ${x1}cm に ${w1}g をつるしました。`, s = lbl('左の積は') + x1 + MUL() + w1 + EQ_() + P_;
  if (r.chance(0.5)) return fxP(`${T}右は支点から ${x2}cm に何g つるすとつり合いますか。`, dU(w2, 'g'), [s, lbl('x cm に y g とすると') + yHyp(P_), lbl(`x＝${x2} を代入して`) + eqLF(P_ + DIVI() + x2)], 'u-num');
  return fxP(`${T}右に ${w2}g をつるすとき、支点から何cm のところにするとつり合いますか。`, dU(x2, 'cm'), [s, lbl('x cm に y g とすると') + yHyp(P_), lbl('x と y の積は一定だから') + P_ + DIVI() + w2], 'm-num');
}

/* ======================= 中2：一次関数の文章題 ======================= */
/** [文, 傾き, 切片, y を聞くことば, x を聞くことば, x の最大, 刻み] */
const LIN_CTX = [
  (r) => { const a = r.pick([new Q(1, 2), new Q(1, 5), new Q(2), new Q(1)]), b = r.int(8, 25); return { s: `長さ ${b}cm のばねは、おもり 1g につき ${dQ(a)}cm のびます。${fX()} g のおもりをつるしたときの長さを ${fY()} cm とします。`, a, b, u: 'cm', v: 'g', qy: x => `${x}g のおもりをつるしたとき、ばねは何cm ですか。`, qx: y => `ばねの長さが ${y}cm になるのは、何g のおもりをつるしたときですか。`, hi: 40, d: a.d }; },
  (r) => { const a = r.pick([new Q(-1, 2), new Q(-1), new Q(-2)]), b = r.int(12, 30); return { s: `長さ ${b}cm のろうそくに火をつけると、1分間に ${dQ(a.abs())}cm ずつ短くなります。${fX()} 分後の長さを ${fY()} cm とします。`, a, b, u: 'cm', v: '分後', qy: x => `${x}分後のろうそくは何cm ですか。`, qx: y => `ろうそくが ${y}cm になるのは、何分後ですか。`, hi: b / -a - 1, d: a.d }; },
  (r) => { const a = new Q(r.int(2, 9)), b = r.int(2, 12) * 5; return { s: `水が ${b}L はいっている水そうに、毎分 ${a}L ずつ水を入れます。${fX()} 分後の水の量を ${fY()} L とします。`, a, b, u: 'L', v: '分後', qy: x => `${x}分後の水の量は何L ですか。`, qx: y => `水の量が ${y}L になるのは、何分後ですか。`, hi: 20, d: 1 }; },
  (r) => { const k = r.int(2, 9), m = r.int(8, 25), a = new Q(-k), b = k * m; return { s: `水が ${b}L はいっている水そうから、毎分 ${k}L ずつ水をぬきます。${fX()} 分後の水の量を ${fY()} L とします。`, a, b, u: 'L', v: '分後', qy: x => `${x}分後の水の量は何L ですか。`, qx: y => `水の量が ${y}L になるのは、何分後ですか。`, hi: m - 1, d: 1 }; },
  (r) => { const a = new Q(-6), b = r.int(12, 30); return { s: `気温は、地上から 1km 高くなるごとに 6℃ ずつ下がります。地上の気温が ${b}℃ のとき、地上から ${fX()} km の高さの気温を ${fY()} ℃ とします。`, s0: `気温は、地上から 1km 高くなるごとに 6℃ ずつ下がります。地上の気温は ${b}℃ です。`, a, b, u: '℃', v: 'km', qy: x => `高さ ${x}km の気温は何℃ ですか。`, qx: y => `気温が ${gN(y)}℃ になるのは、高さ何km のところですか。`, hi: 8, d: 1 }; },
];
const FEE = [
  ['水道料金', '使った水の量', '1m³', 'm³', [500, 1200], [80, 200]], ['電話料金', '通話時間', '1分', '分', [600, 1800], [10, 40]], ['電気料金', '使った電気の量', '1kWh', 'kWh', [400, 1200], [20, 35]],
];
function genFx2(r, lv, o) {
  const t = o.t;
  const inc = (c) => [lbl(`x が 1 増えると y は`) + ja(+c.a > 0 ? `${dQ(c.a)} 増える` : `${dQ(c.a.abs())} 減る`) + ' → ' + ja('傾き ') + fn(c.a, 'bare'), lbl('はじめの値（切片）') + c.b];
  if (lv === 1) {
    if (t < 2) {
      const c = r.pick(LIN_CTX)(r), f = linY(c.a, c.b);
      if (t === 0) return fxP(c.s + askF(), f, [...inc(c), lbl('y＝ax＋b に入れて') + f], 'expr');
      const x = r.int(2, Math.floor(c.hi / c.d)) * c.d, y = +c.a.mul(x).add(c.b), s0 = c.s0 || c.s.replace(/。[^。]*とします。$/, '。');
      return r.chance(0.5) ? fxP(s0 + c.qy(x), dU(gN(y), c.u), [lbl('x と y の式は') + f, subX(x, fn(c.a, 'bare') + MUL() + x + ADD() + c.b)], 'u-num') : fxP(s0 + c.qx(y), dU(x, c.v), [lbl('x と y の式は') + f, lbl(`y＝${gN(y)} を代入して`) + gN(y) + EQ_() + linE(c.a, c.b)], 'u-num');
    }
    const [nm, am, one, u, B, A] = r.pick(FEE), b = r.int(B[0] / 100, B[1] / 100) * 100, a = r.int(A[0] / 5, A[1] / 5) * 5, x = r.int(10, 60), T = `1か月の${nm}は、基本料金 ${b}円と、${am} ${one} につき ${a}円の合計です。`, f = linY(a, b), k = r.int(0, 2);
    if (k === 0) return fxP(`${T}${fX()} ${u} 使ったときの料金を ${fY()} 円として、${askF()}`, f, [lbl('使った分の料金') + fp(linP(a)), lbl('基本料金をたす') + f], 'expr');
    if (k === 1) return fxP(`${T}${x}${u} 使うと、料金は何円ですか。`, dU(a * x + b, '円'), [lbl('x と y の式は') + f, subX(x, a + MUL() + x + ADD() + b)], 'u-num');
    return fxP(`${T}料金が ${a * x + b}円のとき、${am}は何${u} ですか。`, dU(x, u), [lbl('x と y の式は') + f, lbl(`y＝${a * x + b} を代入して`) + (a * x + b) + EQ_() + linE(a, b)], 'u-num');
  }
  if (lv === 2) {
    if (t === 0) {
      const k = r.int(0, 2), a = k === 1 ? r.pick([new Q(-1, 2), new Q(-1), new Q(-2), new Q(-3)]) : k ? new Q(r.int(2, 9)) : r.pick([new Q(1, 2), new Q(1, 5), new Q(1), new Q(2)]), d = a.d, x1 = r.int(2, 8) * d, x2 = x1 + r.int(2, 8) * d, b = r.int(8, 30), y = (x) => +a.mul(x).add(b); if (y(x2) < 2) retry();
      const T = [`あるばねの長さは、${x1}g のおもりをつるすと ${y(x1)}cm、${x2}g では ${y(x2)}cm でした。${fX()} g のときの長さを ${fY()} cm とします。`, `ろうそくに火をつけると、${x1}分後の長さは ${y(x1)}cm、${x2}分後は ${y(x2)}cm でした。${fX()} 分後の長さを ${fY()} cm とします。`, `水のはいった水そうに一定の割合で水を入れると、${x1}分後は ${y(x1)}L、${x2}分後は ${y(x2)}L になりました。${fX()} 分後の量を ${fY()} L とします。`][k];
      return fxP(`${T}${fY()} が ${fX()} の一次関数であるとき、${askF()}`, linY(a, b), [lbl('傾きは（y の増加量）÷（x の増加量）') + H.frac(gN(y(x2) - y(x1)), x2 - x1) + EQ_() + fn(a, 'bare'), lbl(`y＝ax＋b に x＝${x1} を代入`) + y(x1) + EQ_() + fn(a, 'bare') + MUL() + x1 + ADD() + V_('b'), lbl('b を求めて') + V_('b') + EQ_() + b], 'expr');
    }
    if (t === 1) {
      const g = r.pick([1, 2, 5]), m = r.pick([new Q(1, 2), new Q(1), new Q(-1, 2), new Q(-1), new Q(3, 2)]), B = r.int(1, 8), up = +m > 0; if (up ? B > 3 : B < 4) retry();
      const a = m.mul(g), b = B * g, x2 = up ? Math.min(10, (8 - B) / +m) : Math.min(10, B / -m), P_ = m.d * 2, Py = +a.mul(P_).add(b), candle = !up && r.chance(0.5) && g < 5, u = candle ? 'cm' : 'L'; if (Py < 0 || Py > 8 * g) retry();
      const fig = timeGraph({ nx: 10, ny: 8, sx: 1, sy: g, lx: 5, ly: 4, xu: '分', yu: u, lines: [[[[0, b], [x2, +a.mul(x2).add(b)]]]] });
      const T = candle ? `グラフは、ろうそくに火をつけてから ${fX()} 分後の長さ ${fY()} cm を表しています。` : `グラフは、水そう${up ? 'に水を入れ' : 'から水をぬき'}始めてから ${fX()} 分後の水の量 ${fY()} L を表しています。`, s = [lbl('切片は') + b, lbl(`(0, ${b}) と (${P_}, ${Py}) を通るから、傾きは`) + H.frac(gN(Py - b), P_) + EQ_() + fn(a, 'bare')], G = { fig, gk: `${a.n}/${a.d}/${b}` };
      if (r.chance(0.6)) return fxP(T + askF(), linY(a, b), [...s, lbl('式は') + linY(a, b)], 'expr', G);
      if (up) { const x = r.int(6, 15) * 2; return fxP(`${T}このまま続けると、${x}分後の水の量は何L ですか。`, dU(+a.mul(x).add(b), 'L'), [...s, lbl('式は') + linY(a, b), subX(x, fn(a, 'bare') + MUL() + x + ADD() + b)], 'u-num', G); }
      const z = b / -a; return fxP(`${T}${candle ? 'ろうそくがもえつきる' : '水そうが空になる'}のは、何分後ですか。`, dU(z, '分後'), [...s, lbl('式は') + linY(a, b), lbl('y＝0 を代入して') + 0 + EQ_() + linE(a, b)], 'u-num', G);
    }
    if (t === 2) {
      const t1 = r.int(2, 4), t2 = t1 + r.int(1, 3), t3 = r.int(t2 + 2, 10), S = 200, d1 = r.int(2, 5), d2 = r.int(d1 + 1, 8), v1 = d1 * S / (t1 * 2), v2 = (d2 - d1) * S / ((t3 - t2) * 2); if (![v1, v2].every(v => Number.isInteger(v) && v >= 40 && v <= 250) || v1 === v2) retry();
      const fig = timeGraph({ nx: 10, ny: 8, sx: 2, sy: S, lx: 5, ly: 4, xu: '分', yu: 'm', lines: [[[[0, 0], [t1 * 2, d1 * S], [t2 * 2, d1 * S], [t3 * 2, d2 * S]]]] }), T = 'グラフは、家を出て、途中で休み、図書館まで行ったようすです。', k = r.int(0, 3), G = { fig, gk: [t1, t2, t3, d1, d2].join() };
      if (k === 0) return fxP(`${T}休んだのは何分間ですか。`, dU((t2 - t1) * 2, '分間'), [lbl('休んでいる間は') + ja('道のりが変わらない（グラフが水平）'), lbl('時間の差は') + t2 * 2 + SUB() + t1 * 2], 'u-num', G);
      if (k === 1) return fxP(`${T}休む前の速さは分速何m ですか。`, uA(v1, 'm', '分速'), [lbl(`${t1 * 2}分間で ${d1 * S}m 進んだ`) + d1 * S + DIVI() + t1 * 2], 'u-num', G);
      if (k === 2) return fxP(`${T}休んだあとの速さは分速何m ですか。`, uA(v2, 'm', '分速'), [lbl('進んだ道のり') + d2 * S + SUB() + d1 * S + EQ_() + (d2 - d1) * S, lbl('かかった時間') + t3 * 2 + SUB() + t2 * 2 + EQ_() + (t3 - t2) * 2, lbl('速さは') + (d2 - d1) * S + DIVI() + (t3 - t2) * 2], 'u-num', G);
      return fxP(`${T}休んだところから図書館までは何m ですか。`, dU((d2 - d1) * S, 'm'), [lbl('グラフの高さの差') + d2 * S + SUB() + d1 * S], 'u-num', G);
    }
    const a1 = r.int(2, 8) * 5, a2 = a1 + r.int(1, 6) * 5, x = r.int(3, 12) * 10, b2 = r.int(0, 8) * 100, b1 = b2 + (a2 - a1) * x; if (b1 % 50 || b1 > 3000) retry();
    const pl = (n, b, a) => `${n}プランは${b ? `基本料金 ${b}円と、` : '基本料金なしで、'}1分につき ${a}円`;
    return fxP(`ある電話の料金は、${pl('A', b1, a1)}、${pl('B', b2, a2)}です。2つのプランの料金が等しくなるのは、何分通話したときですか。`, dU(x, '分'), [lbl('A プラン') + linY(a1, b1), lbl('B プラン') + (b2 ? linY(a2, b2) : yIs(linP(a2))), lbl('等しいとおいて') + linE(a1, b1) + EQ_() + (b2 ? linE(a2, b2) : linE(a2))], 'u-num');
  }
  if (t === 0) {
    const s1 = r.pick([50, 60, 70, 75, 80]), s2 = r.pick([100, 120, 150, 160, 180, 200, 210, 240]), T0 = r.int(4, 20), x = s2 * T0 / (s2 - s1); if (!Number.isInteger(x) || x > 60) retry();
    const T = `弟が分速 ${s1}m で家を出ました。その ${T0}分後に、兄が自転車で分速 ${s2}m で同じ道を追いかけました。`, st = [lbl('弟が出て x 分後の道のり') + yIs(linP(s1)), lbl(`兄は ${T0}分おそく出るから`) + eqLF(`${s2}(${fX()}${SUB()}${T0})`), lbl('等しいとおいて') + fp(linP(s1)) + EQ_() + `${s2}(${fX()}${SUB()}${T0})`];
    if (r.chance(0.5)) return fxP(`${T}兄が弟に追いつくのは、弟が家を出てから何分後ですか。`, dU(x, '分後'), st, 'u-num', { mis: [{ a: String(x - T0), msg: '兄が出てからの時間です。弟が出てからの時間を答えましょう。' }].filter(z => +z.a !== x) });
    return fxP(`${T}兄が弟に追いつくのは、家から何m のところですか。`, dU(s1 * x, 'm'), [...st, lbl('これを解いて') + at2(fX(), x), lbl('弟の道のりは') + s1 + MUL() + x], 'u-num');
  }
  if (t === 1) {
    const S = r.pick([100, 150, 200, 300]), D = S * 8, [xa, xb] = r.shuffle(r.pick([[12, 6], [4, 12], [20, 12], [4, 16], [8, 12]])), p = D / xa, q = D / xb; if (!Number.isInteger(p) || !Number.isInteger(q)) retry();
    const fig = timeGraph({ nx: 10, ny: 8, sx: 2, sy: S, lx: 5, ly: 4, xu: '分', yu: 'm', lines: [[[[0, 0], [xa, D]]], [[[0, D], [xb, 0]]]] }), k = r.int(0, 2), G = { fig, gk: `${p}/${q}/${k}` };
    const T = 'A さんは P地から、B さんは Q地から、向かい合って同時に出発しました。グラフは P地からの道のりです。', eq = [lbl('A さんの式') + yIs(linP(p)), lbl('B さんの式') + linY(-q, D)], dv = [...eq, lbl('等しいとおいて') + fp(linP(p)) + EQ_() + linE(-q, D)], xq = new Q(D, p + q);
    if (k === 0) return fxP(`${T}2人が出会うのは何分後ですか。`, dU(dQ(xq), '分後'), dv, 'u-num', G);
    if (k === 1) return fxP(`${T}2人が出会うのは、P地から何m のところですか。`, dU(dQ(xq.mul(p)), 'm'), [...dv, lbl('これを解いて') + fX() + EQ_() + dQ(xq), lbl('A さんの式に代入して') + p + MUL() + dQ(xq)], 'u-num', G);
    return fxP(`${T}B さんのグラフの式を求めなさい。`, linY(-q, D), [lbl('切片は') + D, lbl(`${xb}分で ${D}m 進むから、傾きは`) + MINUS + H.frac(D, xb) + EQ_() + fn(-q, 'bare')], 'expr', G);
  }
  if (t === 2) {
    const h = r.int(3, 9), w = r.int(2, 7) * 2, k = r.int(0, 2), T = `AB＝${h}cm、AD＝${w}cm の長方形の辺上を、点Pが Aから B、Cを通り Dまで毎秒 1cm で動きます。`, S = `${fX()} 秒後の△APDの面積を ${fY()} cm² とします。`, c = w * (2 * h + w) / 2, tri = lbl('（△APD）＝AD×高さ÷2'); if (w === h) retry();
    if (k === 0) return fxP(`${T}${S}点Pが辺AB上のとき、${askF()}`, yIs(linP(w / 2)), [lbl('底辺は AD、高さは AP') + ja('AP＝') + fX(), tri + eqLF(H.frac(1, 2) + MUL() + w + MUL() + fX())], 'expr', { fig: moveFig([['P', 'AB', 0.55]], 'APD') });
    if (k === 1) return fxP(`${T}${S}点Pが辺CD上のとき、${askF()}`, linY(-w / 2, c), [lbl('動く道のり全体は') + h + ADD() + w + ADD() + h + EQ_() + (2 * h + w), lbl('高さは DP') + ja('DP＝') + linE(-1, 2 * h + w), tri + eqLF(H.frac(1, 2) + MUL() + w + MUL() + `(${linE(-1, 2 * h + w)})`)], 'expr', { fig: moveFig([['P', 'CD', 0.45]], 'APD') });
    return fxP(`${T}点Pが辺BC上のとき、△APDの面積は何cm² ですか。`, dU(w * h / 2, 'cm²'), [lbl('底辺は AD、高さは AB') + ja(`BC上では高さがいつも ${h}cm`), tri + H.frac(1, 2) + MUL() + w + MUL() + h], 'm-num', { fig: moveFig([['P', 'BC', 0.55]], 'APD') });
  }
  const g = r.pick([5, 10]), t1 = r.int(2, 6), y1 = r.int(1, 5), y2 = r.int(y1 + 1, 8), a1 = new Q(y1 * g, t1), a2 = new Q((y2 - y1) * g, 10 - t1); if (!a1.isInt || !a2.isInt || a1.eq(a2)) retry();
  const b = +new Q(y1 * g).sub(a2.mul(t1)), fig = timeGraph({ nx: 10, ny: 8, sx: 1, sy: g, lx: 5, ly: 4, xu: '分', yu: 'L', lines: [[[[0, 0], [t1, y1 * g], [10, y2 * g]]]] }), G = { fig, gk: [g, t1, y1, y2].join() };
  const T = `空の水そうに水を入れ、${t1}分後に 1分間に入れる量を変えました。グラフは、${fX()} 分後の水の量 ${fY()} L です。`; if (b === 0) retry();
  if (r.chance(0.35)) return fxP(`${T}${t1}分後からは、毎分何L ずつ入れましたか。`, uA(a2, 'L', '毎分'), [lbl('増えた水の量') + y2 * g + SUB() + y1 * g + EQ_() + (y2 - y1) * g, lbl('かかった時間') + 10 + SUB() + t1 + EQ_() + (10 - t1), lbl('1分間に') + (y2 - y1) * g + DIVI() + (10 - t1)], 'u-num', G);
  return fxP(`${T}${fX()} が ${t1} 以上のとき、${askF()}`, linY(a2, b), [lbl(`(${t1}, ${y1 * g}) と (10, ${y2 * g}) を通るから、傾きは`) + H.frac((y2 - y1) * g, 10 - t1) + EQ_() + a2, lbl(`y＝ax＋b に x＝${t1} を代入`) + y1 * g + EQ_() + a2 + MUL() + t1 + ADD() + V_('b'), lbl('b を求めて') + V_('b') + EQ_() + gN(b)], 'expr', G);
}

/* ======================= 中3：関数 y＝ax² の文章題 ======================= */
const xx = () => H.v('x') + H.sup(2), sqE = (a) => fp(parP(a));
const QUAD_CTX = [
  (r) => { const h = r.int(2, 12); return [`底面が 1辺 ${fX()} cm の正方形で、高さが ${h}cm の四角柱の体積を ${fY()} cm³ とします。`, new Q(h), '（体積）＝（底面積）×（高さ）', fX() + MUL() + fX() + MUL() + h]; },
  (r) => { const h = r.int(2, 8) * 3; return [`底面が 1辺 ${fX()} cm の正方形で、高さが ${h}cm の四角錐の体積を ${fY()} cm³ とします。`, new Q(h, 3), '（体積）＝（底面積）×（高さ）÷3', H.frac(1, 3) + MUL() + fX() + MUL() + fX() + MUL() + h]; },
  () => [`1辺 ${fX()} cm の立方体の表面積を ${fY()} cm² とします。`, new Q(6), '（1つの面の面積）×6', fX() + MUL() + fX() + MUL() + 6],
  (r) => { const k = r.int(2, 6); return [`たてが ${fX()} cm、横がたての ${k}倍の長方形の面積を ${fY()} cm² とします。`, new Q(k), '（面積）＝（たて）×（横）', fX() + MUL() + fp(linP(k))]; },
  (r) => { const k = r.int(1, 6); return [`底辺が ${fX()} cm、高さが底辺の ${k === 1 ? '長さと同じ' : `${k}倍`}の三角形の面積を ${fY()} cm² とします。`.replace('底辺の 長さと同じの', '底辺と同じ長さの'), new Q(k, 2), '（面積）＝（底辺）×（高さ）÷2', H.frac(1, 2) + MUL() + fX() + MUL() + fp(linP(k))]; },
];
const ROLL = ['ボールが斜面をころがり始めてから', 'ある物体が静かに落ち始めてから', 'そりが坂をすべり始めてから'];
function genFx3(r, lv, o) {
  const t = o.t, roll = () => { const k = r.int(0, 2); return [ROLL[k], k === 1 ? new Q(5) : r.pick([new Q(1, 2), new Q(2), new Q(3), new Q(1, 4), new Q(1)]), k]; };
  const sqx = (v) => [lbl('x² の値は') + xx() + EQ_() + v, lbl('x は正の数だから') + at2(fX(), Math.sqrt(v))];
  if (lv === 1) {
    if (t === 0) { const [s, a, w, e] = r.pick(QUAD_CTX)(r); return fxP(s + askF(), yIs(parP(a)), [lbl('ことばの式') + ja(w), lbl('x を使って') + eqLF(e)], 'expr'); }
    const [w, a] = roll(), x = r.int(2, 9), y = a.mul(x * x); if (!y.mul(2).isInt) retry();
    if (t === 1) return fxP(`${w} ${fX()} 秒間に進むきょりを ${fY()} m とすると、${yIs(parP(a))} の関係があります。${x}秒間に何m 進みますか。`, dU(dQ(y), 'm'), [lbl(`x＝${x} を代入して`) + eqLF(fn(a, 'bare') + MUL() + x + H.sup(2)), lbl('先に2乗して') + eqLF(fn(a, 'bare') + MUL() + x * x)], 'u-num', { mis: [{ a: dQ(a.mul(x * 2)), msg: `${x}² は ${x}×${x} です。2倍ではありません。` }].filter(z => +z.a !== +y) });
    if (!y.isInt) retry();
    return fxP(`${w} ${x}秒間に ${dQ(y)}m 進みました。${fX()} 秒間に進むきょり ${fY()} m は、${fX()} の2乗に比例します。${askF()}`, yIs(parP(a)), [lbl('y＝ax² とおく') + ja(`x＝${x}、y＝${dQ(y)} を代入`), dQ(y) + EQ_() + V_('a') + MUL() + x + H.sup(2), V_('a') + EQ_() + dQ(y) + DIVI() + x * x + EQ_() + fn(a, 'bare')], 'expr');
  }
  if (lv === 2) {
    if (t === 0) {
      const [w, a] = roll(), p = r.int(0, 5), q = p + r.int(1, 4), y1 = a.mul(p * p), y2 = a.mul(q * q), v = a.mul(p + q); if (![y1, y2, v].every(z => z.mul(2).isInt)) retry();
      return fxP(`${w} ${fX()} 秒間に進むきょりを ${fY()} m とすると、${yIs(parP(a))} の関係があります。${p ? `${p}秒後から ${q}秒後まで` : `はじめの ${q}秒間`}の平均の速さを求めなさい。`, uA(dQ(v), 'm', '秒速'), [lbl('進んだきょりは') + dQ(y2) + SUB() + dQ(y1) + EQ_() + dQ(y2.sub(y1)), lbl('かかった時間は') + q + SUB() + p + EQ_() + (q - p), lbl('（きょり）÷（時間）') + dQ(y2.sub(y1)) + DIVI() + (q - p)], 'u-num');
    }
    if (t === 1) {
      const p = r.int(2, 6), q = r.int(3, 10), d = r.int(1, 12) * (r.chance(0.5) ? p : 1), y = new Q(d * q * q, p * p); if (p === q || gcd(p, q) !== 1 && r.chance(0.6) || !y.isInt || y > 150 || d < 2) retry();
      const B = '自動車がブレーキをかけてから止まるまでのきょり（制動距離）は、速さの2乗に比例します。';
      return fxP(`${B}時速 ${p * 10}km のときの制動距離が ${d}m の自動車では、時速 ${q * 10}km のとき何m ですか。`, dU(y.n, 'm'), [lbl('速さは') + H.frac(q * 10, p * 10) + EQ_() + fn(new Q(q, p), 'bare') + ja(' 倍'), lbl('きょりは、その2乗倍') + fn(new Q(q * q, p * p), 'bare') + ja(' 倍'), lbl('だから') + d + MUL() + fn(new Q(q * q, p * p), 'bare')], 'u-num', { mis: [{ a: dQ(new Q(d * q, p)), msg: 'きょりは速さの2乗に比例します。速さが2倍なら、きょりは4倍です。' }].filter(z => /^\d+(\.\d)?$/.test(z.a) && +z.a !== +y) });
    }
    if (t === 2) {
      const a = new Q(1, 4), T = `1往復に ${fX()} 秒かかるふりこの長さを ${fY()} m とすると、${yIs(parP(a))} の関係があります。`, x = r.int(1, 16);
      if (r.chance(0.5)) { const y = a.mul(x * x); return fxP(`${T}1往復に ${x}秒かかるふりこの長さは何m ですか。`, dU(dQ(y), 'm'), [lbl(`x＝${x} を代入して`) + eqLF(H.frac(1, 4) + MUL() + x + H.sup(2))], 'u-num'); }
      const y = a.mul(x * x); return fxP(`${T}長さ ${dQ(y)}m のふりこが1往復するのに何秒かかりますか。`, dU(x, '秒'), [lbl(`y＝${dQ(y)} を代入して`) + dQ(y) + EQ_() + sqE(a), ...sqx(x * x)], 'u-num');
    }
    const [w, a] = roll(), x = r.int(2, 12), y = a.mul(x * x); if (!y.isInt || y > 500) retry();
    return fxP(`${w} ${fX()} 秒間に進むきょりを ${fY()} m とすると、${yIs(parP(a))} の関係があります。${y}m 進むのに何秒かかりますか。`, dU(x, '秒'), [lbl(`y＝${y} を代入して`) + y + EQ_() + sqE(a), ...sqx(x * x)], 'u-num', { mis: [{ a: String(x * x), msg: 'これは x² の値です。2乗してこの数になる正の数を求めましょう。' }].filter(z => +z.a !== x) });
  }
  if (t === 0) {
    const v = r.int(1, 3), w = r.int(1, 4), m = r.int(4, 9), a = new Q(v * w, 2), sq = v === w, T = sq ? `1辺 ${v * m}cm の正方形` : `AB＝${v * m}cm、AD＝${w * m}cm の長方形`;
    const S = `${T}で、点P、Qが Aを同時に出発し、Pは Bへ毎秒 ${v}cm、Qは Dへ毎秒 ${w}cm で動きます。`, fig = moveFig([['P', 'AB', 0.62], ['Q', 'AD', 0.62]], 'APQ', sq), st = [lbl('x 秒後') + ja('AP＝') + fp(linP(v)) + ja('、AQ＝') + fp(linP(w)), lbl('（△APQ）＝AP×AQ÷2') + eqLF(H.frac(1, 2) + MUL() + fp(linP(v)) + MUL() + fp(linP(w)))];
    if (r.chance(0.5)) return fxP(`${S}${fX()} 秒後の△APQの面積を ${fY()} cm² として、${askF()}`, yIs(parP(a)), st, 'expr', { fig });
    const x = r.int(2, m), y = a.mul(x * x); if (!y.isInt) retry(); return fxP(`${S}△APQの面積が ${y}cm² になるのは何秒後ですか。`, dU(x, '秒後'), [...st, lbl(`y＝${y} を代入して`) + y + EQ_() + sqE(a), ...sqx(x * x)], 'u-num', { fig });
  }
  if (t === 1) {
    const v = r.int(1, 4), m = r.int(4, 10), s = v * m, a = new Q(v * v, 2), fig = overFig(), S = `等しい辺が ${s}cm の直角二等辺三角形が、1辺 ${s}cm の正方形に向かって毎秒 ${v}cm で動きます。`, st = [lbl('重なる部分も直角二等辺三角形') + ja('等しい辺は ') + fp(linP(v)), lbl('面積は') + eqLF(H.frac(1, 2) + MUL() + fp(linP(v)) + MUL() + fp(linP(v)))];
    if (r.chance(0.5)) return fxP(`${S}重なり始めて ${fX()} 秒後の重なる部分（三角形）の面積を ${fY()} cm² として、${askF()}`, yIs(parP(a)), st, 'expr', { fig });
    const x = r.int(2, m), y = a.mul(x * x); if (!y.isInt) retry(); return fxP(`${S}重なる部分が ${y}cm² の三角形になるのは、重なり始めて何秒後ですか。`, dU(x, '秒後'), [...st, lbl(`y＝${y} を代入して`) + y + EQ_() + sqE(a), ...sqx(x * x)], 'u-num', { fig });
  }
  if (t === 2) {
    const a = r.pick([new Q(1, 4), new Q(1, 2), new Q(1), new Q(2), new Q(3)]), x = r.int(3, 16), v = a.mul(x); if (!v.isInt || v < 2 || v > 12) retry();
    const T = `ボールが坂をころがり始めると同時に、A さんが同じ地点から秒速 ${v}m で坂をおりました。ボールは ${fX()} 秒間に ${sqE(a)} m 進みます。`, st = [lbl('A さんが進むきょり') + yIs(linP(v)), lbl('等しいとおいて') + sqE(a) + EQ_() + fp(linP(v)), lbl('x でわって（x は 0 でない）') + fp(linP(a)) + EQ_() + v];
    return r.chance(0.6) ? fxP(`${T}ボールが A さんに追いつくのは何秒後ですか。`, dU(x, '秒後'), st, 'u-num') : fxP(`${T}ボールが A さんに追いつくのは、出発した地点から何m のところですか。`, dU(v.mul(x).n, 'm'), [...st, lbl('これを解いて') + at2(fX(), x), lbl('A さんの式に代入して') + v + MUL() + x], 'u-num');
  }
  const h1 = r.pick([30, 60]), c1 = r.int(2, 5) * 100, st = r.pick([20, 30, 60]), c2 = r.int(1, 3) * 50, x = h1 + r.int(1, 24) * 10 + r.pick([0, 0, 5]), n = Math.ceil((x - h1) / st); if (n < 2 || n > 8) retry();
  return fxP(`ある駐車場の料金は、はじめの ${h1}分までは ${c1}円で、その後は ${st}分ごとに ${c2}円ずつ高くなります（${st}分に満たない時間も ${st}分とみます）。${x}分とめたときの料金は何円ですか。`, dU(c1 + n * c2, '円'), [lbl(`${h1}分をこえた時間`) + x + SUB() + h1 + EQ_() + (x - h1), lbl(`${st}分がいくつ分か（はしたは切り上げ）`) + (x - h1) + DIVI() + st + ' → ' + n, lbl('料金は') + c1 + ADD() + c2 + MUL() + n], 'u-num');
}

/* ======================= 単元一覧 ======================= */
const FUNC_UNITS = [
  { id: '1I', g: 1, name: '比例・反比例の文章題', gen: genFx1, form: 'expr',
    types: { 1: ['比例の式をつくる', '反比例の式をつくる', '比例・反比例を見分ける'], 2: ['比例の利用（重さと個数）', '比例の利用（水そう・ガソリン）', '反比例の利用', 'グラフを読む（2人の進み方）'], 3: ['動く点と面積', '2人の道のりの差', '変域を求める', 'てんびん（反比例）'] } },
  { id: '2H', g: 2, name: '一次関数の文章題', gen: genFx2, form: 'expr',
    types: { 1: ['一次関数の式をつくる', '式をつくって値を求める', '料金'], 2: ['2つの値から式を求める', 'グラフを読む（水そう・ろうそく）', 'グラフを読む（途中で休む）', '2つの料金プラン'], 3: ['追いつく問題', '出会う問題（グラフ）', '動く点と面積', '水の入れ方を変える'] } },
  { id: '3I', g: 3, name: '関数 y＝ax² の文章題', gen: genFx3, form: 'expr',
    types: { 1: ['2乗に比例する式をつくる', '進むきょりを求める', '式を求める'], 2: ['平均の速さ', '制動距離', 'ふりこ', 'かかる時間を求める'], 3: ['動く点と面積', '図形の重なり', 'ボールが追いつく', '段階的に変わる料金'] } },
];
/** 用紙にのせるヒント（考え方）。t は問題文。'=' は、解説の「ことばの式」をそのまま使う。2つ目の false は、穴うめを出さない型 */
const FHINT = {
  '1I-1-0': ['='], '1I-1-1': ['='], '1I-1-2': ['y＝ の式にしてみます。y＝ax の形なら比例、y＝a/x の形なら反比例です', false],
  '1I-2-0': ['重さは数に比例します。まず、1つ分の重さを求めます'],
  '1I-2-1': [t => (t.includes('ガソリン') ? '走る道のりは、ガソリンの量に比例します。まず、1L で走る道のりを求めます' : '水の量は、時間に比例します。まず、1分間にはいる量を求めます')],
  '1I-2-2': [t => (t.includes('歯車') ? '（歯の数）×（回転数）は、A も B も同じです' : t.includes('仕事') ? '（人数）×（日数）は、いつも同じです（反比例）' : '（1分間に入れる量）×（時間）は、いつも同じです（反比例）')],
  '1I-2-3': [t => (t.includes('分速') ? '速さ＝道のり÷時間。グラフが、目もりの線の交わる所をちょうど通る点を読みます' : 'グラフが、目もりの線の交わる所をちょうど通る点を読んで、y＝ax の式をつくります')],
  '1I-3-0': ['三角形の面積＝底辺×高さ÷2。x 秒後の BP の長さを、x の式で表します'],
  '1I-3-1': ['先に、兄が駅に着く時間を求めます。時間＝道のり÷速さ'],
  '1I-3-2': [t => (t.includes('x の変域') ? `x は時間です。はじめの時間と、${t.includes('公園') ? '公園に着く' : 'いっぱいになる'}時間を考えます` : 'y は道のりです。出発のときと、公園に着いたときの道のりを考えます')],
  '1I-3-3': ['先に、左の（きょり）×（重さ）を求めます。右も同じ積になります'],
  '2H-1-0': ['はじめの値が b、x が 1 増えるごとに変わる量が a です。y＝ax＋b にあてはめます（減るときは a が負の数）'],
  '2H-1-1': ['はじめの値と、1 増えるごとに変わる量から y＝ax＋b の式をつくり、わかっている数を入れます'],
  '2H-1-2': ['（料金）＝（1あたりの料金）×（使った量）＋（基本料金）'],
  '2H-2-0': ['y＝ax＋b とおきます。先に a（変化の割合）を求め、次に b を求めます'],
  '2H-2-1': ['グラフから、切片（x＝0 のときの y）と、傾き（x が 1 増えたときの y の変わり方）を読みます'],
  '2H-2-2': [t => (t.includes('何分間') ? '休んでいる間は道のりが変わらないので、グラフは水平になります' : t.includes('分速') ? '速さ＝道のり÷時間。その区間の、進んだ道のりとかかった時間をグラフから読みます' : 'たての目もりは、家からの道のりです。休んだ所と図書館の目もりを読みます'), false],
  '2H-2-3': ['2つのプランの料金を、それぞれ x の式で表して「＝」で結びます'],
  '2H-3-0': ['追いつくとき、2人の進んだ道のりは等しくなります。あとから出た兄の時間は、弟より短くなります'],
  '2H-3-1': [t => (t.includes('グラフの式') ? '切片（x＝0 のときの y）と、傾きをグラフから読みます。右下がりなので、傾きは負の数です' : '2人のグラフの式をつくります。出会うのは、グラフが交わる所（y が等しいとき）です')],
  '2H-3-2': ['三角形の面積＝底辺×高さ÷2。底辺を AD として、高さがどこになるかを考えます'],
  '2H-3-3': [t => (t.includes('毎分何') ? '折れたあとの部分で、（増えた水の量）÷（かかった時間）を求めます' : 'グラフが折れたあとの部分で、2つの点を読みます。傾き、切片の順に求めます')],
  '3I-1-0': ['='],
  '3I-1-1': ['x に時間を入れます。先に2乗してから、かけ算をします'],
  '3I-1-2': ['y＝ax² とおき、わかっている x と y の値を入れて a を求めます', false],
  '3I-2-0': ['平均の速さ＝（進んだきょり）÷（かかった時間）'],
  '3I-2-1': ['速さが □倍になると、きょりは □² 倍になります'],
  '3I-2-2': [t => (t.includes('何秒') ? 'y に長さを入れて、x² の値を求めます。x は正の数です' : 'x に時間を入れます。先に2乗してから、かけ算をします')],
  '3I-2-3': ['y にきょりを入れて、x² の値を求めます。x は正の数です'],
  '3I-3-0': ['三角形の面積＝底辺×高さ÷2。x 秒後の AP と AQ の長さを、x の式で表します'],
  '3I-3-1': ['重なる部分も直角二等辺三角形です。等しい辺の長さを、x の式で表します'],
  '3I-3-2': ['追いつくとき、A さんとボールの進んだきょりは等しくなります。道のり＝速さ×時間'],
  '3I-3-3': ['はじめの時間をこえた分が、何回分になるかを考えます。はしたの時間も1回分と数えます'],
};
/** 途中式の「何をしたか」を残して、式を穴うめにする（数のない言葉はそのまま見せる。答えと同じ行は出さない） */
function fxHint(id, lv, t, p) {
  const [tip, fill = true] = FHINT[`${id}-${lv}-${t}`], plain = (s) => s.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, '');
  const st = p.steps.filter(s => !isDetailStep(s)).map(splitLbl), same = tip === '=';
  const qs = !fill ? [] : st.slice(same ? 1 : 0).filter(([l, b]) => l && b && !/^(だから|これを解いて)$/.test(l) && plain(b) !== plain(p.a)).slice(0, /<svg/.test(p.q) ? 2 : 3).map(([l, b]) => (/\d/.test(plain(b)) ? [l, b] : [l, '', b]));
  return { tip: same ? 'ことばの式：' + (plain(st[0][1]).includes('＝') ? '' : ja('（表面積）＝')) + st[0][1] : wTip(typeof tip === 'function' ? tip(plain(p.q)) : tip), def: '', need: false, qs };
}
for (const u of FUNC_UNITS) {
  const gen = u.gen;
  u.gen = (r, lv, o) => { const p = gen(r, lv, o); if (!TXT) p.hint = fxHint(u.id, lv, o.t || 0, p); return p; };
}
for (const u of FUNC_UNITS) { u.idx = UNITS.length; UNITS.push(u); UNIT_BY_ID[u.id] = u; }
