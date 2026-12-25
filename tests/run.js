'use strict';
/* =========================================================
 *  自動テスト（ブラウザ不要・追加インストール不要）
 *    node tests/run.js            … ふつうのテスト（数秒）
 *    node tests/run.js --full     … 問題数を増やしてくわしく
 *    node tests/run.js --update   … 再現テストの基準を作り直す
 *    node tests/run.js --show A   … 単元Aの例題と解説を表示（A〜Z・0A〜0L / all）
 * ========================================================= */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const FILES = ['math', 'expr', 'units', 'drills', 'elem', 'elem2', 'graph', 'wordfig', 'word', 'geomfig', 'geom', 'proof', 'basic', 'data', 'func', 'draw', 'grade', 'code', 'presets', 'steps', 'qr', 'remedy', 'b4'];
const args = process.argv.slice(2);
const FULL = args.includes('--full');
const UPDATE = args.includes('--update');
const SHOW = args.includes('--show') ? (args[args.indexOf('--show') + 1] || 'all') : null;
const N = FULL ? 150 : 25;

/* ---------- アプリのスクリプトを読み込む ---------- */
const ctx = { console, TextEncoder, Blob };
vm.createContext(ctx);
const src = FILES.map(f => fs.readFileSync(path.join(ROOT, 'js', f + '.js'), 'utf8')).join('\n;\n') +
  '\n;Object.assign(this, { UNITS, UNIT_BY_ID, makeProblem, gradeAnswer, previewAnswer, drillDefaults, toCode, fromCode, buildSlots, tnList, syncTn, scaleTn, stepCount, typeBit, buildProblems, fullMask, MAX_TOTAL, RULE_VER, PRESETS, presetState, PRESET_CATS, presetCats, STEPS, stepState, stepExample, stepFromRef, CHAPTERS, parseExpr, tokenize, evalAll, normInput, qrMatrix, qrMul, QR_EC, QR_MASK, qrCodewords, buildRemedy, baseOf, preSlots, PRE_TYPE, PRE_UNIT, slotKey, stepOfSlot, b4Pairs, b4Pdf });';
vm.runInContext(src, ctx, { filename: 'app-scripts.js' });
const { UNITS, UNIT_BY_ID, makeProblem, gradeAnswer, previewAnswer, drillDefaults, toCode, fromCode, buildSlots, tnList, syncTn, scaleTn, stepCount, typeBit, buildProblems, fullMask, MAX_TOTAL, RULE_VER, PRESETS, presetState, PRESET_CATS, presetCats, STEPS, stepState, stepExample, stepFromRef, CHAPTERS, parseExpr, tokenize, evalAll, normInput, qrMatrix, qrMul, QR_EC, QR_MASK, qrCodewords, buildRemedy, baseOf, preSlots, PRE_TYPE, PRE_UNIT, slotKey, stepOfSlot, b4Pairs, b4Pdf } = ctx;

/* ---------- 結果の記録 ---------- */
const results = [];
let current = null;
function section(name) { current = { name, checks: 0, fails: [] }; results.push(current); }
function check(ok, msg) { current.checks++; if (!ok) current.fails.push(msg); }
const strip = (s) => String(s).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const BROKEN = /undefined|NaN|null|Infinity|\[object/;

/** 決まった乱数で並べる小さな乱数（テスト用） */
function lcg(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
function randomCfg(u, rnd) {
  const c = {};
  for (const o of u.opts) {
    if (o.kind === 'multi') { let m = 0; while (!m) m = Math.floor(rnd() * (1 << o.choices.length)); c[o.key] = m; }
    else if (o.kind === 'range' || o.kind === 'hidden') c[o.key] = o.min + Math.floor(rnd() * (o.max - o.min + 1));
    else c[o.key] = rnd() < 0.5 ? 1 : 0;
  }
  return c;
}

/* ---------- 1. 問題の生成と自己採点（全単元 × レベル × 型） ---------- */
section('問題の生成と自己採点');
const simplify = (s) => s.replace(/\((\d+)\)/g, '$1').replace(/\^\((\d+)\)/g, '^$1');
for (const u of UNITS) {
  for (const lv of [1, 2, 3]) {
    for (let t = 0; t < u.types[lv].length; t++) {
      for (const int of [true, false]) {
        const rnd = lcg(u.idx * 1000 + lv * 100 + t * 10 + (int ? 1 : 0));
        let none = 0;
        for (let s = 0; s < N; s++) {
          const cfg = u.drill ? (s === 0 ? drillDefaults(u) : randomCfg(u, rnd)) : null;
          const p = makeProblem(u.id, lv, t, cfg, [s, 7, 0], { int }, null);
          const tag = `${u.id} LV${lv} 型${t} ${int ? '整数' : '一般'} #${s}`;
          if (p.form === 'none') { none++; continue; }
          const all = p.q + p.a + p.at + (p.steps || []).join('');
          check(!BROKEN.test(all), `${tag}: 表示がこわれています → ${strip(p.q)} ⇒ ${strip(p.a)}`);
          check(p.at && p.form, `${tag}: 採点用の答えがありません`);
          for (const inp of [p.at, simplify(p.at)]) {
            const g = gradeAnswer(p.at, inp, p.form);
            check(g.ok, `${tag}: 正しい答え「${inp}」が不正解になります（${p.form}：${g.msg || ''}）`);
          }
        }
        // 特化練習はきびしい条件の組み合わせで作れないことがあるので 1 割まで許す
        const limit = u.drill ? Math.ceil(N * 0.1) : 0;
        check(none <= limit, `${u.id} LV${lv} 型${t}: ${N}問中 ${none}問が作れませんでした`);
      }
    }
  }
}

/* ---------- 1b. 項の数（数の個数）の指定 ---------- */
section('項の数の指定');
for (const u of UNITS.filter(x => x.terms)) {
  for (const lv of [1, 2, 3]) for (let t = 0; t < u.types[lv].length; t++) {
    if (u.terms.only && !u.terms.only.includes(`${lv}-${t}`)) continue;
    for (let n = u.terms.min; n <= u.terms.max; n++) {
      for (let s = 0; s < (FULL ? 60 : 15); s++) {
        const p = makeProblem(u.id, lv, t, null, [s, 77], { int: true, n }, null);
        const tag = `${u.id} LV${lv} ${u.types[lv][t]} ${n}${u.terms.unit} #${s}`;
        check(p.form !== 'none', `${tag}: 問題が作れません`);
        if (p.form === 'none') continue;
        // 数と数の間の演算記号の数 ＝ n − 1
        const ops = (p.q.match(/class="op"/g) || []).length;
        const want = u.terms.opsOf ? u.terms.opsOf(n) : n - 1;
        check(ops === want, `${tag}: 演算記号が${ops}個あります（${want}個のはず） → ${strip(p.q)}`);
        check(gradeAnswer(p.at, p.at, p.form).ok && !BROKEN.test(p.q + p.at + p.steps.join('')), `${tag}: 答えか表示がおかしい → ${strip(p.q)} ⇒ ${p.at}`);
      }
    }
  }
}

/* ---------- 2. 採点の判定（正解・不正解・おしい） ---------- */
section('採点の判定');
// [正しい答え, 入力, 形, 期待: ok / ng / close]
const CASES = [
  // 小学校：帯分数でも仮分数でもよい、あまりのあるわり算
  ['(7)/(3)', '7/3', 'elem', 'ok'], ['(7)/(3)', '2と1/3', 'elem', 'ok'], ['(7)/(3)', '2と2/6', 'elem', 'close'], ['(7)/(3)', '14/6', 'elem', 'close'],
  ['2.4', '2.4', 'elem', 'ok'], ['2.4', '2.5', 'elem', 'ng'],
  ['83万', '83万', 'big', 'ok'], ['83万', '830000', 'big', 'ok'], ['3億5000万', '3億5000万', 'big', 'ok'], ['83万', '8300万', 'big', 'ng'],
  ['2:3', '2：3', 'ratio', 'ok'], ['2:3', '4:6', 'ratio', 'close'], ['2:3', '3:2', 'ratio', 'ng'],
  ['1,2,3,6', '1、2、3、6', 'set', 'ok'], ['1,2,3,6', '6,3,2,1', 'set', 'ok'], ['1,2,3,6', '1,2,3', 'set', 'ng'], ['12,24,36', '24,12,36', 'nums', 'ng'],
  ['(2+1/3)', '2と1/3', 'mix', 'ok'], ['(2+1/3)', '7/3', 'mix', 'close'], ['(7)/(3)', '2と1/3', 'impf', 'close'],
  ['0.75', '0.75', 'dec', 'ok'], ['0.75', '3/4', 'dec', 'close'], ['(3)/(4)', '0.75', 'fr', 'close'], ['(3)/(4)', '3/4', 'fr', 'ok'],
  // 図形：単位はつけてもつけなくてもよい。π・√ の答え
  ['65', '65°', 'm-num', 'ok'], ['65', '65度', 'm-num', 'ok'], ['65', '56', 'm-num', 'ng'], ['24', '24cm²', 'm-num', 'ok'], ['24', '24㎠', 'm-num', 'ok'], ['12', '12角形', 'm-num', 'ok'],
  ['12π', '12πcm²', 'm-poly', 'ok'], ['12π', '12パイ', 'm-poly', 'ok'], ['12π', '12', 'm-poly', 'ng'], ['(16π)/(3)', '16/3π cm³', 'm-poly', 'ok'], ['4π+10', '10+4π', 'm-poly', 'ok'], ['16−4π', '16-4π', 'm-poly', 'ok'],
  ['5√(2)', '5√2cm', 'm-rad', 'ok'], ['5√(2)', '√50', 'm-rad', 'close'],
  ['2.4 あまり 0.2', '2.4あまり0.2', 'rem', 'ok'], ['2.4 あまり 0.2', '2.4あまり2', 'rem', 'ng'],
  ['9 あまり 4', '9あまり4', 'rem', 'ok'], ['9 あまり 4', '9 あまり 3', 'rem', 'ng'], ['9 あまり 4', '9', 'rem', 'ng'], ['12', '12', 'rem', 'ok'],
  ['(17)/(4)', '17/4', 'num', 'ok'], ['(17)/(4)', '4.25', 'num', 'ok'], ['(17)/(4)', '34/8', 'num', 'close'],
  ['−6', '-6', 'num', 'ok'], ['−6', '－６', 'num', 'ok'], ['−6', '6', 'num', 'ng'], ['−6', '', 'num', 'ng'],
  ['−(16)/(5)', '-16/5', 'num', 'ok'], ['−(16)/(5)', '-(16)/(5)', 'num', 'ok'], ['−(16)/(5)', '-32/10', 'num', 'close'],
  ['x=−9', '-9', 'num', 'ok'], ['x=−9', 'x=-9', 'num', 'ok'], ['x=−9', 'x=9', 'num', 'ng'],
  ['x=−5，y=1', 'x=-5,y=1', 'num', 'ok'], ['x=−5，y=1', 'y=1、x=-5', 'num', 'ok'], ['x=−5，y=1', 'x=-5', 'num', 'ng'],
  ['3a−6', '3a-6', 'poly', 'ok'], ['3a−6', '-6+3a', 'poly', 'ok'], ['3a−6', '2a+a-6', 'poly', 'close'], ['3a−6', '3a+6', 'poly', 'ng'],
  ['x^(2)+6x−16', 'x²+6x−16', 'poly', 'ok'], ['x^(2)+6x−16', '(x-2)(x+8)', 'poly', 'close'],
  ['−(2)/(3)y', '-2/3y', 'poly', 'ok'], ['−(2)/(3)y', '-2y/3', 'poly', 'ok'],
  ['(8a−5)/(6)', '(8a-5)/6', 'poly', 'ok'], ['(8a−5)/(6)', '4/3a-5/6', 'poly', 'ok'],
  ['(x−3)(x+8)', '(x+8)(x-3)', 'fact', 'ok'], ['(x−3)(x+8)', 'x^2+5x-24', 'fact', 'close'],
  ['2(x+3)(x−3)', '2(x-3)(x+3)', 'fact', 'ok'], ['2(x+3)(x−3)', '(2x+6)(x-3)', 'fact', 'close'], ['(x+2)^(2)', '(x+2)(x+2)', 'fact', 'ok'],
  ['5√(2)', '5√2', 'rad', 'ok'], ['5√(2)', '5ルート2', 'rad', 'ok'], ['5√(2)', '√50', 'rad', 'close'],
  ['(8√(5))/(5)', '8√5/5', 'rad', 'ok'], ['(8√(5))/(5)', '8/√5', 'rad', 'close'],
  ['x=±3', 'x=±3', 'rad', 'ok'], ['x=±3', 'x=3,-3', 'rad', 'ok'], ['x=±3', '3', 'rad', 'ng'],
  ['x=(−3±√(14))/(5)', 'x=(-3±√14)/5', 'rad', 'ok'], ['x=(−3±√(14))/(5)', 'x=(-3+√14)/5,(-3-√14)/5', 'rad', 'ok'],
  ['2^(2)×3×5', '2^2×3×5', 'prime', 'ok'], ['2^(2)×3×5', '2²×3×5', 'prime', 'ok'], ['2^(2)×3×5', '4×3×5', 'prime', 'close'], ['2^(2)×3×5', '60', 'prime', 'close'],
  ['y=−(1)/(3)x−(5)/(3)', 'y=(-x-5)/3', 'expr', 'ok'], ['h=(2S)/(a)', 'h=2S/a', 'expr', 'ok'], ['h=(2S)/(a)', 'h=2a/S', 'expr', 'ng'],
  ['(3)/(6)，(1)/(6)', '3/6, 1/6', 'raw', 'ok'], ['(3)/(6)，(1)/(6)', '1/2,1/6', 'raw', 'ng'],
  // 証明：辺や角は、文字の順が逆でもよい。「がそれぞれ等しい」は省いてもよい
  ['三角錐', '三角すい', 'str', 'ok'], ['四角柱', '直方体', 'str', 'ok'], ['四角錐', '正四角錐', 'str', 'ok'], ['円柱', '円錐', 'str', 'ng'], ['(256π)/(3)', '256π/3', 'm-poly', 'ok'],
  ['∠CBA，共通，3組の辺', '∠ABC、共通、3組の辺', 'pf', 'ok'], ['AC，共通', 'CA、共通', 'pf', 'ok'], ['∠ABC，共通', '∠BAC、共通', 'pf', 'ng'], ['AC，共通', 'AC', 'pf', 'ng'],
  ['3組の辺がそれぞれ等しい', '3組の辺', 'pf', 'ok'], ['2組の辺とその間の角がそれぞれ等しい', '1組の辺とその両端の角', 'pf', 'ng'],
  // 大小・文字式の書き方・数量の関係
  ['＜', '<', 'ineq', 'ok'], ['＜', '＜', 'ineq', 'ok'], ['＜', '＞', 'ineq', 'ng'], ['＜', '≦', 'ineq', 'ng'],
  ['−5＜−2＜3', '-5<-2<3', 'order', 'ok'], ['−5＜−2＜3', '3＞−2＞−5', 'order', 'ok'], ['−5＜−2＜3', '-2<-5<3', 'order', 'ng'], ['−5＜−2＜3', '-5,-2,3', 'order', 'close'], ['−5＜−2＜3', '-5<-2>3', 'order', 'ng'], ['3＜√(10)＜4', '3<√10<√16', 'order', 'ok'],
  ['−2,−1,0,1,2', '2,1,0,-1,-2', 'set', 'ok'], ['−2,−1,0,1,2', '-2,-1,1,2', 'set', 'ng'], ['±7', '7,-7', 'num', 'ok'], ['±7', '+7と-7', 'num', 'ng'], ['±7', '7', 'num', 'ng'],
  ['3a', '3a', 'lit', 'ok'], ['3a', 'a3', 'lit', 'close'], ['3a', '3×a', 'lit', 'close'], ['−a', '-1a', 'lit', 'close'], ['−a', '-a', 'lit', 'ok'], ['7a^(2)x', '7aax', 'lit', 'close'], ['7a^(2)x', '7a²x', 'lit', 'ok'], ['(a)/(4)', '1/4a', 'lit', 'ok'], ['(a)/(4)', '4/a', 'lit', 'ng'], ['3(a+b)', '(a+b)3', 'lit', 'close'],
  ['3×a×b', '3×a×b', 'sym', 'ok'], ['3×a×b', '3ab', 'sym', 'close'], ['b×b', 'b²', 'sym', 'close'], ['a÷5', 'a÷5', 'sym', 'ok'],
  ['500−3a', '(500-3a)円', 'u-lit', 'ok'], ['500−3a', '500-3a円', 'u-lit', 'ok'], ['(x)/(4)', '時速x/4km', 'u-lit', 'ok'], ['6a', '6a km', 'u-lit', 'ok'], ['−3', '-3℃', 'u-num', 'ok'], ['3', '+3kg', 'u-num', 'ok'], ['−3', '+3℃', 'u-num', 'ng'], ['ab', 'ab cm²', 'u-lit', 'ok'],
  ['3x+5≧20', '3x+5≧20', 'rel', 'ok'], ['3x+5≧20', '20≦3x+5', 'rel', 'ok'], ['3x+5≧20', '3x+5>=20', 'rel', 'ok'], ['3x+5≧20', '3x+5>20', 'rel', 'close'], ['3x+5≧20', '3x+5≦20', 'rel', 'close'], ['3x+5≧20', '3x≧15', 'rel', 'ok'], ['3x+5≧20', '5x+3≧20', 'rel', 'ng'], ['3a+5=b', 'b=3a+5', 'rel', 'ok'], ['3a+5=b', 'b-3a=5', 'rel', 'ok'], ['3a+5=b', '3a+5', 'rel', 'ng'], ['3a+5=b', '3b+5=a', 'rel', 'ng'],
  ['ア，ウ', 'ア、ウ', 'sel', 'ok'], ['ア，ウ', 'ウア', 'sel', 'ok'], ['ア，ウ', 'ア', 'sel', 'ng'], ['ア，ウ', 'ア、イ、ウ', 'sel', 'ng'], ['イ', 'イ', 'sel', 'ok'], ['イ', '', 'sel', 'ng'],
  ['25以上30未満', '25以上30未満', 'cls', 'ok'], ['25以上30未満', '25kg以上 30kg未満', 'cls', 'ok'], ['25以上30未満', '25〜30', 'cls', 'ok'], ['25以上30未満', '30以上35未満', 'cls', 'ng'],
  ['530', 'およそ530個', 'u-num', 'ok'], ['530', '約530', 'u-num', 'ok'], ['12', '12通り', 'u-num', 'ok'], ['59.8', '59.8g', 'u-num', 'ok'], ['2275', '2275匹', 'u-num', 'ok'], ['2275', '2257', 'u-num', 'ng'],
  ['13', '13分後', 'u-num', 'ok'], ['10', '10回転', 'u-num', 'ok'], ['13', '13L', 'u-num', 'ok'], ['5', '毎分5L', 'u-num', 'ok'], ['80', '分速80m', 'u-num', 'ok'], ['y=(1)/(2)x+23', 'y=0.5x+23', 'expr', 'ok'], ['y=−5x+130', 'y=130-5x', 'expr', 'ok'], ['y=−5x+130', 'y=5x+130', 'expr', 'ng'],
  ['イ，エ', 'イ、エ', 'kana', 'ok'], ['イ，エ', 'エイ', 'kana', 'ok'], ['イ，エ', 'イ', 'kana', 'ng'], ['イ，エ', 'ア、イ、エ', 'kana', 'ng'],
  ['3次式', '3', 'degree', 'ok'], ['3次式', '3次式', 'degree', 'ok'], ['3次式', '2', 'degree', 'ng'],
];
for (const [exp, inp, form, want] of CASES) {
  const g = gradeAnswer(exp, inp, form);
  const got = g.ok ? 'ok' : g.close ? 'close' : 'ng';
  check(got === want, `正解「${exp}」に「${inp}」（${form}）→ ${got}（期待：${want}）${g.msg ? '：' + g.msg : ''}`);
}

/* ---------- 2b. まちがえたときのヒント ---------- */
section('まちがいのヒントと入力の表示');
// [正しい答え, 入力, 形, 単元, ヒントに含まれるべき言葉]
const HINTS = [
  ['−10', '10', 'num', 'A', '符号が逆'], ['x=7', 'x=-7', 'num', 'I', '移項'],
  ['x=1，y=−1', 'x=-1,y=1', 'num', 'N', '符号'], ['x=2，y=5', 'x=5,y=2', 'num', 'N', '入れかわって'],
  ['x=−8，−4', 'x=8,4', 'num', 'R', '解の符号が逆'], ['x=−4，−2', 'x=-4,2', 'num', 'R', '1つの符号'],
  ['(3)/(4)', '4/3', 'num', 'B', '逆数'],
  ['5x−3', '5x+3', 'poly', 'G', 'かっこの前が −'], ['x^(2)−14x+49', 'x^2+49', 'poly', 'O', '2ab'],
  ['5x^(5)', '5x^6', 'poly', 'K', '指数'], ['6x^(2)', '5x^2', 'poly', 'K', '係数'],
  ['(x−3)(x+8)', '(x+3)(x-8)', 'fact', 'P', 'かっこの中の符号'],
];
for (const [exp, inp, form, u, word] of HINTS) {
  const g = gradeAnswer(exp, inp, form, { u, mis: [] });
  check(!g.ok && (g.msg || '').includes(word), `正解「${exp}」に「${inp}」→ ヒント「${g.msg || 'なし'}」（「${word}」をふくむはず）`);
}
// 問題ごとのよくある間違い（通分・逆数・計算の順序・−a²）を入れると、そのヒントが出るか
for (const u of UNITS) for (const lv of [1, 2, 3]) for (let t = 0; t < u.types[lv].length; t++) {
  for (let s = 0; s < 6; s++) {
    const p = makeProblem(u.id, lv, t, null, [s, 31], { int: true }, null);
    if (p.form === 'none') continue;
    for (const m of p.mis || []) {
      const g = gradeAnswer(p.at, m.a, p.form, { u: u.id, mis: p.mis });
      check(!g.ok && g.msg === m.msg, `${u.id} LV${lv} 型${t}: よくある間違い「${m.a}」に別のヒント「${g.msg}」`);
    }
    const pv = previewAnswer(p.at);
    check(pv && pv.html && !BROKEN.test(pv.html), `${u.id} LV${lv} 型${t}: 答え「${p.at}」の読み取り表示ができません`);
  }
}

/* ---------- 3. コードの往復（設定 → コード → 設定で同じ問題になるか） ---------- */
section('コードの往復');
const baseState = () => ({ counts: {}, types: {}, cfgs: {}, terms: {}, level: '1', intOnly: true, order: 'G', seed: 12345, rerolls: {}, retry: null });
const slotsKey = (st) => JSON.stringify(buildSlots(st));
{
  const rnd = lcg(2024);
  for (let k = 0; k < (FULL ? 400 : 120); k++) {
    const st = baseState();
    st.level = ['1', '2', '3', 'M', 'L', 'H', 'J'][Math.floor(rnd() * 7)];
    st.intOnly = rnd() < 0.5; st.order = rnd() < 0.5 ? 'G' : 'S';
    st.seed = 1 + Math.floor(rnd() * (36 ** 5 - 2));
    let room = MAX_TOTAL;
    for (const u of UNITS) {
      if (rnd() > 0.25 || room <= 0) continue;
      const n = Math.min(room, 1 + Math.floor(rnd() * 12)); room -= n;
      st.counts[u.id] = n;
      if (u.drill && rnd() < 0.7) st.cfgs[u.id] = randomCfg(u, rnd);
      else if (!u.drill && rnd() < 0.5) { const m = Math.floor(rnd() * fullMask(u)) + 1; st.types[u.id] = m; }
      if (u.terms && rnd() < 0.5) { (st.terms = st.terms || {})[u.id] = 1 + Math.floor(rnd() * ((1 << (u.terms.max - u.terms.min + 1)) - 1)); }
    }
    if (rnd() < 0.3) st.rerolls = { 0: 2, 3: 1 };
    const code = toCode(st), back = fromCode(code);
    check(!!back, `コード「${code}」が読み取れません`);
    if (!back) continue;
    check(toCode({ ...st, ...back }) === code, `コード「${code}」を読み直すと「${toCode({ ...st, ...back })}」になります`);
    check(slotsKey({ ...st, ...back }) === slotsKey(st), `コード「${code}」から作り直すと問題の並びが変わります`);
    // 再練習コード
    const retry = buildSlots(st).slice(0, 12).flatMap(s => [s, s]);
    if (retry.length) {
      const rs = { ...baseState(), retry, seed: st.seed };
      const rcode = toCode(rs), rback = fromCode(rcode);
      check(rback && JSON.stringify(buildSlots({ ...rs, ...rback })) === JSON.stringify(buildSlots(rs)), `再練習コード「${rcode}」を読み直すと内容が変わります`);
    }
  }
  // 版：コードに入り、読み直すと同じ版になる。版のないコード・これより新しい版のコードは受け付けない
  const vc = toCode({ ...baseState(), counts: { A: 3 } });
  check(new RegExp(`^1TG${RULE_VER.toString(36).toUpperCase()}-`).test(vc), `コードに版が入っていません：${vc}`);
  check(fromCode(vc) && fromCode(vc).ver === RULE_VER, `コード「${vc}」の版が読めません`);
  const nextVer = (RULE_VER + 1).toString(36).toUpperCase();
  for (const bad of ['', 'abc', '1TG-A5-AAAAA', 'MTG-A3C3I3N3P3R3-K2Q9X', 'RTG-A1B2-K2Q9X', `1TG${nextVer}-A5-AAAAA`, '1TG1-$5-AAAAA', '1TG1-A0-AAAAA', '4TG1-A5-AAAAA'])
    check(!fromCode(bad), `不正なコード「${bad}」を受け付けてしまいます`);
}

/* ---------- 型ごとの問題数 ---------- */
section('型ごとの問題数');
{
  const rnd = lcg(77), pick = (n) => Math.floor(rnd() * n), us = UNITS.filter(u => !u.drill);
  const tally = (ss, id) => { const m = {}; for (const s of ss) if (s.u === id) m[s.l + '-' + s.t] = (m[s.l + '-' + s.t] || 0) + 1; return m; };
  const same = (a, b) => JSON.stringify(Object.entries(a).sort()) === JSON.stringify(Object.entries(b).sort());
  for (let k = 0; k < 400; k++) {
    const st = { ...baseState(), tn: {}, level: ['1', '2', '3', 'M', 'L', 'H', 'J'][pick(7)], order: rnd() < 0.5 ? 'G' : 'S', seed: 1 + pick(36 ** 5 - 2) };
    let room = MAX_TOTAL;
    for (const u of [us[k % us.length], us[pick(us.length)], us[pick(us.length)]]) {
      if (st.counts[u.id] || !room) continue;
      const lvp = { L: [1, 2], H: [2, 3], J: [1, 3], M: [1, 2, 3] }[st.level] || [+st.level], m = {}; let sum = 0;
      for (let i = 0; i < 1 + pick(5) && room; i++) { const l = lvp[pick(lvp.length)], key = l + '-' + pick(u.types[l].length); if (m[key]) continue; m[key] = 1 + pick(k % 9 ? Math.min(room, 11) : room); sum += m[key]; room -= m[key]; }
      st.tn[u.id] = m; st.counts[u.id] = sum;
      if (u.terms && rnd() < 0.4) st.terms[u.id] = 1 + pick((1 << (u.terms.max - u.terms.min + 1)) - 1);
    }
    if (room > 5) for (const u of [us[pick(us.length)]]) if (!st.counts[u.id]) st.counts[u.id] = 1 + pick(5); // 均等の単元もまぜる
    const code = toCode(st), back = fromCode(code), ss = buildSlots(st);
    for (const id of Object.keys(st.tn)) check(same(tally(ss, id), st.tn[id]), code + '：' + id + ' の型ごとの問題数がちがいます');
    check(back && same(back.counts, st.counts) && Object.keys(st.tn).every(id => same(back.tn[id], st.tn[id])), code + '：読み直すと型ごとの問題数が変わります');
    if (back) { check(toCode({ ...st, ...back }) === code && slotsKey({ ...st, ...back }) === slotsKey(st), code + '：読み直すと並びが変わります'); }
    if (k < 40) { const a = buildProblems(st), b = buildProblems({ ...st, ...back }); check(a.length === ss.length && a.every((p, i) => p.q === b[i].q && p.form !== 'none'), code + '：同じ問題になりません'); }
    const id = Object.keys(st.tn)[0], c = structuredClone(st), N = 1 + pick(40); c.counts[id] = N; syncTn(c);
    check(tnList(c, UNIT_BY_ID[id]).reduce((x, y) => x + y.n, 0) === N && Object.keys(c.tn[id]).every(x => st.tn[id][x]), code + '：合計を ' + N + '問に変えたときの配分が合いません');
  }
  check(same(scaleTn([{ l: 1, t: 0, n: 3 }, { l: 1, t: 1, n: 10 }], 26), { '1-0': 6, '1-1': 20 }), '比を保って2倍にできません');
  const lvc = { ...baseState(), level: '2', counts: { A: 5 }, tn: { A: { '1-0': 5 } } }; check(syncTn(lvc)[0] === 'A' && !lvc.tn.A && lvc.counts.A === 5, 'レベルに合わない指定が残ります');
  for (const bad of ['1TGA-A_-AAAAA', '1TGA-A_0-AAAAA', '1TGA-A_00-AAAAA', '1TGA-A_Z3-AAAAA', '1TGA-A_03*04-AAAAA', '1TGA-A_0Z*1Z-AAAAA', '1TGA-A-AAAAA']) check(!fromCode(bad), '不正なコード「' + bad + '」を受け付けてしまいます');
}

/* ---------- LV1＋2・LV2＋3・LV1＋3 ---------- */
section('2つのレベルを半分ずつ');
for (const [level, lo, hi] of [['L', 1, 2], ['H', 2, 3], ['J', 1, 3]]) for (let k = 0; k < 150; k++) {
  const us = UNITS.filter((_, i) => (i + k) % 29 === 0).slice(0, 1 + k % 3), st = { ...baseState(), level, tn: {}, seed: 1 + k * 7919, order: k % 2 ? 'S' : 'G' };
  us.forEach((u, i) => { st.counts[u.id] = 1 + (k * 3 + i * 5) % 13; });
  const ss = buildSlots(st), c = (id, l) => ss.filter(s => (!id || s.u === id) && s.l === l).length, code = toCode(st), back = fromCode(code);
  check(ss.every(s => s.l === lo || s.l === hi) && Math.abs(c('', lo) - c('', hi)) <= 1, code + '：全体で半分ずつになりません');
  for (const u of us) check(Math.abs(c(u.id, lo) - c(u.id, hi)) <= 1, code + '：' + u.id + ' の中で半分ずつになりません');
  check(back && back.level === level && slotsKey({ ...st, ...back }) === slotsKey(st), code + '：読み直すと並びが変わります');
}
{ // 片方のレベルの型だけを選んだときは、その型だけを出す
  const u = UNIT_BY_ID.A, st = { ...baseState(), level: 'L', counts: { A: 10 }, types: { A: 1 << typeBit(u, 2, 0) } };
  check(buildSlots(st).every(s => s.l === 2 && s.t === 0), '選んでいない型が出ます');
  const a = { ...baseState(), level: 'L', counts: { A: 6 }, tn: { A: { '1-0': 3, '2-0': 3 } } }; check(!syncTn(a).length && a.tn.A, 'LV1＋2 で型ごとの指定が消えます');
}

/* ---------- 採点用のQR ---------- */
section('QRコード');
{
  /** 行列を読みもどす（位置の決まった模様を、同じ大きさの別の文字のQRとは比べず、規格どおりに計算して外す） */
  const read = (m) => {
    const n = m.length, v = (n - 17) / 4, bit = (x, y) => (m[y][x] ? 1 : 0);
    let f = 0; for (let i = 0; i <= 5; i++) f |= bit(8, i) << i; f |= bit(8, 7) << 6 | bit(8, 8) << 7 | bit(7, 8) << 8; for (let i = 9; i < 15; i++) f |= bit(14 - i, 8) << i;
    let g = 0; for (let i = 0; i < 8; i++) g |= bit(n - 1 - i, 8) << i; for (let i = 8; i < 15; i++) g |= bit(8, n - 15 + i) << i;
    check(f === g, 'QR：形式の情報が2か所でちがいます');
    const d = (f ^ 0x5412) >> 10, ec = d >> 3 === 1 ? 'L' : 'M', mask = QR_MASK[d & 7];
    const na = v === 1 ? 0 : Math.floor(v / 7) + 2, st = na ? Math.ceil((n - 13) / (na * 2 - 2)) * 2 : 0, al = na ? [6, ...Array.from({ length: na - 1 }, (_, i) => n - 7 - st * (na - 2 - i))] : [];
    const isFn = (x, y) => x === 6 || y === 6 || (x < 9 && y < 9) || (x >= n - 8 && y < 9) || (x < 9 && y >= n - 8) || (v >= 7 && ((x >= n - 11 && y < 6) || (y >= n - 11 && x < 6)))
      || al.some((a, i) => al.some((b, j) => !((i === 0 && j === 0) || (i === 0 && j === na - 1) || (i === na - 1 && j === 0)) && Math.abs(a - x) <= 2 && Math.abs(b - y) <= 2));
    const bits = [];
    for (let r = n - 1, up = true; r > 0; r -= 2, up = !up) { if (r === 6) r = 5; for (let k = 0; k < n; k++) for (const x of [r, r - 1]) { const y = up ? n - 1 - k : k; if (!isFn(x, y)) bits.push(bit(x, y) ^ (mask(x, y) === 0 ? 1 : 0)); } }
    const total = qrCodewords(v), all = Array.from({ length: total }, (_, i) => parseInt(bits.slice(i * 8, i * 8 + 8).join(''), 2)), nb = QR_EC[ec].blk[v - 1], el = QR_EC[ec].len[v - 1];
    const dl = total - nb * el, sh = Math.floor(dl / nb), long = dl % nb, B = Array.from({ length: nb }, () => []); let k = 0;
    for (let i = 0; i <= sh; i++) for (let b = 0; b < nb; b++) if (i < sh || b >= nb - long) B[b].push(all[k++]);
    const D = B.flat(); for (let i = 0; i < el; i++) for (let b = 0; b < nb; b++) B[b].push(all[k++]);
    // 誤り訂正：生成多項式の根を入れると、どのブロックも0になる
    check(B.every(b => { let a = 1; for (let i = 0; i < el; i++) { if (b.reduce((s, c) => qrMul(s, a) ^ c, 0)) return false; a = qrMul(a, 2); } return true; }), 'QR：誤り訂正が合いません（型番' + v + ec + '）');
    const S = D.map(x => x.toString(2).padStart(8, '0')).join(''), lb = v < 10 ? 8 : 16, len = parseInt(S.slice(4, 4 + lb), 2);
    return S.slice(0, 4) === '0100' ? Array.from({ length: len }, (_, i) => String.fromCharCode(parseInt(S.slice(4 + lb + i * 8, 12 + lb + i * 8), 2))).join('') : '';
  };
  const base = 'https://sk8eralpha0-wq.github.io/keisan-print-maker/#g=';
  for (let n = 1; n <= 600; n += n < 120 ? 3 : 17) { const t = (base + '1TGA-A5.B5_*~,'.repeat(50)).slice(0, n); check(read(qrMatrix(t)) === t, 'QR：' + n + '文字が読みもどせません'); }
  check(qrMatrix('a'.repeat(2000)) === null, 'QR：長すぎる文字で null になりません');
}

/* ---------- 対策プリント ---------- */
section('対策プリント');
{
  for (const [id, m] of Object.entries(PRE_TYPE)) { const u = UNIT_BY_ID[id], all = [1, 2, 3].flatMap(l => u.types[l]); for (const [k, v] of Object.entries(m)) { check(k === '*' || all.includes(k), id + '：型「' + k + '」がありません'); if (v !== '-') check(preSlots(id, v).every(p => p && !(p.u === id && u.types[p.l][p.t] === k)), id + '：もどる先「' + v + '」がありません'); } }
  for (const [a, b] of Object.entries(PRE_UNIT)) check(UNIT_BY_ID[a] && UNIT_BY_ID[b] && !UNIT_BY_ID[b].drill, 'もどる単元 ' + a + '→' + b);
  for (const u of UNITS) if (!u.drill) for (const l of [1, 2, 3]) u.types[l].forEach((name, t) => {
    const s = { u: u.id, l, t, cfg: null }, tag = u.id + ' LV' + l + ' ' + name;
    const R = buildRemedy([s], [0], 10, 7), k = slotKey(s);
    check(R.list.length === 10 && R.list.some(x => slotKey(x) === k), tag + '：10問になりません');
    const g = R.groups[0]; check(g.nBase + g.nSame === 10 && (g.nBase === 0) === !g.base, tag + '：内訳が合いません');
    check(R.list.slice(0, g.nBase).every(x => slotKey(x) !== k && (x.u !== u.id || x.l <= l)) && R.list.slice(g.nBase).every(x => slotKey(x) === k), tag + '：基礎→同じ型の順になりません');
    const st = { ...baseState(), retry: R.list, seed: 99 }, code = toCode(st), back = fromCode(code);
    check(back && JSON.stringify(back.retry.map(slotKey)) === JSON.stringify(R.list.map(slotKey)), tag + '：コードにすると問題がかわります ' + code);
    check(buildProblems(st).every(p => p.form !== 'none'), tag + '：問題が作れません');
  });
  const S = (u, l, t) => ({ u, l, t, cfg: null }), rnd = lcg(5), A = UNIT_BY_ID.C;
  const care = buildRemedy([S('C', 2, 0), S('C', 2, 0), S('C', 2, 0), S('C', 2, 0)], [1]); check(care.groups[0].why === 'care' && care.groups[0].nBase === 0, '1問だけのまちがいで、基礎にもどります');
  const b0 = baseOf(S('C', 2, 0)).make(4, { int: () => 5, shuffle: a => a }); const ok = buildRemedy([S('C', 2, 0), ...b0], [0]); check(ok.groups[0].why === 'baseok' && ok.list.every(x => slotKey(x) === slotKey(S('C', 2, 0))), '基礎ができているのに、もどります');
  check(!buildRemedy([S('C', 1, 0)], []).list.length, '全問正解なのに問題が出ます');
  for (let k = 0; k < 300; k++) { // いろいろなプリントで、問題数・コード・ポイント
    const st = { ...baseState(), level: ['1', '2', '3', 'M', 'L'][k % 5], seed: 1 + k * 31 }; for (let i = 0; i < 1 + k % 4; i++) st.counts[UNITS[Math.floor(rnd() * UNITS.length)].id] = 3 + Math.floor(rnd() * 8);
    const ss = buildSlots(st), bad = ss.map((_, i) => i).filter(() => rnd() < [0.1, 0.4, 0.9][k % 3]); if (!bad.length) bad.push(0);
    const n = [0, 10, 20, 30][k % 4], R = buildRemedy(ss, bad, n, k + 1), sum = R.groups.reduce((a, g) => a + g.nBase + g.nSame, 0), kinds = new Set(bad.map(i => slotKey(ss[i]))).size;
    check(R.list.length === sum && (n ? sum === n : [10, 20, 30].includes(sum)) && R.groups.length + R.rest === kinds, toCode(st) + '：対策の問題数が合いません（' + sum + '）');
    check(R.list.every(x => UNIT_BY_ID[x.u].drill || UNIT_BY_ID[x.u].types[x.l][x.t] !== undefined) && R.tips.length <= 3 && R.tips.every(r => stepFromRef(r)), toCode(st) + '：対策の中身');
    const r2 = { ...baseState(), retry: R.list, seed: 5 + k }, code = toCode(r2), back = fromCode(code);
    check(back && JSON.stringify(buildProblems({ ...r2, ...back }).map(p => p.q)) === JSON.stringify(buildProblems(r2).map(p => p.q)), code + '：対策プリントのコードで同じ問題になりません');
    check(qrMatrix('https://sk8eralpha0-wq.github.io/keisan-print-maker/#g=' + code), code + '：QRに入りません');
  }
}

/* ---------- 文章題のヒント ---------- */
section('文章題のヒント');
for (const id of ['1C', '2C', '3B', '1I', '2H', '3I']) for (const lv of [1, 2, 3]) UNIT_BY_ID[id].types[lv].forEach((name, t) => {
  for (let s = 0; s < 40; s++) {
    const p = makeProblem(id, lv, t, null, [s, 91], { int: true }, null), h = p.hint, tag = `${id} LV${lv} ${name} #${s}`;
    if (!h || !strip(h.tip)) { check(false, `${tag}：ヒントがありません`); continue; }
    check(!/undefined|NaN|null/.test(JSON.stringify(h.qs) + h.tip + h.def), `${tag}：ヒントがこわれています`);
    check(h.qs.every(([l, b, open]) => strip(l) && (strip(b) || strip(open || ''))), `${tag}：穴うめに名前か式がありません`);
    // 穴に入る式は、解説の途中式に出てくるものと同じ
    const all = p.steps.map(strip).join('／') + strip(p.a);
    check(h.qs.every(([, b]) => all.includes(strip(b))), `${tag}：穴うめの式が解説とちがいます`);
    // 問題文に文字の決め方がなく、考え方に x が出るときは、文字の決め方も見せる
    if (p.wp && /[xy]/.test(strip(h.tip)) && !/[xy]/.test(strip(p.q))) check(h.need && h.def, `${tag}：文字の決め方がありません`);
    if (/ことばの式/.test(strip(h.tip))) check(/＝/.test(strip(h.tip)), `${tag}：ことばの式がありません`);
  }
});

/* ---------- 3b. A/B版（同じ型の並びで数だけちがう） ---------- */
section('A/B版');
{
  const rnd = lcg(77);
  const pk = (p) => `${p.u}${p.l}-${p.slot.t}*${p.slot.n || 0}`;
  for (let k = 0; k < (FULL ? 120 : 40); k++) {
    const st = baseState();
    st.level = ['1', '2', '3', 'M', 'L', 'H', 'J'][Math.floor(rnd() * 7)];
    st.order = rnd() < 0.5 ? 'G' : 'S';
    st.seed = 1 + Math.floor(rnd() * (36 ** 5 - 2));
    let room = 16;
    for (const u of UNITS) {
      if (rnd() > 0.2 || room <= 0) continue;
      const n = Math.min(room, 1 + Math.floor(rnd() * 6)); room -= n; st.counts[u.id] = n;
      if (u.terms && rnd() < 0.4) (st.terms = st.terms || {})[u.id] = 1 + Math.floor(rnd() * ((1 << (u.terms.max - u.terms.min + 1)) - 1));
    }
    const A = buildProblems(st, 0);
    for (const v of [1, 2, 3]) {
      const code = toCode(st, v), back = fromCode(code), L = 'ABCD'[v];
      check(code.endsWith('-' + L), `${L}版のコードに版の記号がありません：${code}`);
      check(back && back.variant === v, `${L}版のコード「${code}」が読めません`);
      if (!back) continue;
      const V = buildProblems(st, v), R = buildProblems({ ...st, ...back });
      check(V.map(pk).join() === A.map(pk).join(), `${code}：A版と型の並びがちがいます`);
      check(V.map(p => p.q).join() === R.map(p => p.q).join(), `${code}：コードから作り直すと${L}版の問題が変わります`);
      // 数を変えられない型（等式の変形の公式など、1通りしかない問題）は同じでよい
      const oneWay = (p) => new Set([1, 2, 3, 4, 5, 6].map(sd => makeProblem(p.u, p.l, p.slot.t, p.slot.cfg, [sd, 5], { int: true, n: p.slot.n }, null).q)).size === 1;
      const same = V.filter((p, i) => p.q === A[i].q && !oneWay(p)).length;
      check(same === 0, `${code}：A版と同じ問題が${same}問あります`);
    }
  }
  // 作り直し（↻）は版ごとに別々に記録される
  const st = { ...baseState(), counts: { A: 5 }, rerolls: { 2: 1, '1:3': 2 } };
  check(/~2\.1$/.test(toCode(st, 0)) && /-B~3\.2$/.test(toCode(st, 1)) && /-C$/.test(toCode(st, 2)),
    `版ごとの作り直しがコードに正しく入りません：${toCode(st, 0)} / ${toCode(st, 1)} / ${toCode(st, 2)}`);
  for (const bad of ['1TG1-A5-AAAAA-A', '1TG1-A5-AAAAA-K', '1TG1-A5-AAAAA-B-C']) check(!fromCode(bad), `不正なコード「${bad}」を受け付けてしまいます`);
}

/* ---------- 3b2. 作成ルールの版ごとの変更 ---------- */
section('作成ルールの版');
{
  // 版2：A LV1「かっこなし」は、先頭が負の数か答えが負の数（版1のコードは以前のまま）
  let v1pos = 0;
  for (let s = 0; s < (FULL ? 600 : 200); s++) for (const n of [0, 2, 3, 4]) {
    const p2 = makeProblem('A', 1, 2, null, [s, 7], { int: true, n, ver: 2 }, null);
    check(/^−/.test(strip(p2.q)) || /^−/.test(p2.at), `版2の「かっこなし」に正の数だけの問題があります：${strip(p2.q)} ⇒ ${p2.at}`);
    const p1 = makeProblem('A', 1, 2, null, [s, 7], { int: true, n, ver: 1 }, null);
    if (!/^−/.test(strip(p1.q)) && !/^−/.test(p1.at)) v1pos++;
  }
  check(v1pos > 0, '版1の「かっこなし」が以前の作り方になっていません');
  // 版3：A LV2「かっこなし」は、先頭が負の数か、途中・答えで負の数になる（版2までは以前のまま）
  const runNeg = (q) => { const nums = strip(q).replace(/\s+/g, '').match(/[+−]?\d+/g).map(x => +x.replace('−', '-').replace('+', '')); let a = 0; return nums.some(x => (a += x) < 0); };
  let v2pos = 0;
  for (let s = 0; s < (FULL ? 600 : 200); s++) for (const n of [0, 3, 4, 5]) {
    const p3 = makeProblem('A', 2, 1, null, [s, 7], { int: true, n, ver: 3 }, null);
    check(runNeg(p3.q), `版3の LV2「かっこなし」に正の数だけで進む問題があります：${strip(p3.q)}`);
    if (!runNeg(makeProblem('A', 2, 1, null, [s, 7], { int: true, n, ver: 2 }, null).q)) v2pos++;
  }
  check(v2pos > 0, '版2の LV2「かっこなし」が以前の作り方になっていません');
  // 版8：図形の証明に場面を追加（版7のコードには出ない）
  const sceneOf = (id, lv, t, s, ver) => makeProblem(id, lv, t, null, [s, 7], { int: true, ver }, null).gk.split(',')[0];
  for (const [id, lv, t, nw] of [['2E', 3, 0, 'pside'], ['2E', 2, 0, 'dart'], ['3F', 3, 0, 'sec'], ['3F', 3, 2, 'fold']]) {
    const S7 = new Set(), S8 = new Set();
    for (let s = 0; s < 400; s++) { S7.add(sceneOf(id, lv, t, s, 7)); S8.add(sceneOf(id, lv, t, s, 8)); }
    // 1枚（6問）の中で同じ場面が出ない。1問を作り直しても、ほかの問題は変わらない
    for (let sd = 1; sd <= 40; sd++) {
      const st = { ...baseState(), level: String(lv), counts: { [id]: 6 }, types: { [id]: 1 << [1, 2].reduce((a, l) => a + (l < lv ? UNIT_BY_ID[id].types[l].length : 0), t) }, seed: sd * 977, ver: 8 }, ps = buildProblems(st);
      check(new Set(ps.map(p => p.sc)).size === 6, `${id} LV${lv} ${UNIT_BY_ID[id].types[lv][t]}：1枚の中で同じ場面が出ます（${ps.map(p => p.sc)}）`);
      const p2 = buildProblems({ ...st, rerolls: { 1: 1 } });
      check(ps.every((p, i) => (i === 1 ? p.q !== p2[i].q : p.q === p2[i].q)), `${id} LV${lv}：1問の作り直しで、ほかの問題が変わります`);
    }
    check(!S7.has(nw), `版7の ${id} に、版8の場面「${nw}」が出ます`);
    check(S8.has(nw) && [...S7].every(x => S8.has(x)), `版8の ${id} LV${lv} で、出ない場面があります`);
  }
}

/* ---------- 3b-1. 数の大小・文字式の表し方・平方根の意味：問題の文から答えを計算し直す ---------- */
section('基礎3単元の検算');
{
  // 表示（HTML）を、計算できる式にもどす
  const unfr = (h) => { let p; h = String(h).replace(/<i>|<\/i>|<span class="(op|gja|wq|nw|bbx)">/g, m => (m.startsWith('<span') ? '\u0001' : '')); do { p = h; h = h.replace(/\u0001([^<\u0001]*)<\/span>/g, '$1').replace(/<sup>([^<]*)<\/sup>/g, '^($1)').replace(/<span class="fr"><span>([^<\u0001]*)<\/span><span>([^<\u0001]*)<\/span><\/span>/g, '($1)/($2)').replace(/<span class="sq"><span class="sqs">√<\/span><span class="sqr">([^<\u0001]*)<\/span><\/span>/g, '√($1)'); } while (h !== p); return h; };
  const val = (s, env = {}) => evalAll(parseExpr(tokenize(normInput(s))), env)[0], near = (a, b) => Math.abs(a - b) < 1e-9 * Math.max(1, Math.abs(a));
  const list = (s) => normInput(s).split(',').map(x => val(x)), so = (l) => [...l].sort((a, b) => a - b).join();
  const V = 'abcmnxyz'.split('').map((k, i) => [k, 1.3 + i * 0.7]), env = Object.fromEntries(V);
  const T = {
    '1F1-2': (q, a) => near(Math.abs(val(q)), val(a)), '1F2-3': (q, a) => { const [x, y] = q.split('，').map(z => val(z)); return near(val(a), Math.abs(x) > Math.abs(y) ? x : y); },
    '1F2-1': (q, a) => { const x = val(q.match(/絶対値が (.+?) になる/)[1]); return a === '±' + unfr(a.slice(1)) && near(val(a.slice(1)), x); },
    '1F3-1': (q, a) => { const m = q.match(/絶対値が (.+?) (以下の|より小さい)/), x = val(m[1]), l = []; for (let i = -9; i <= 9; i++) if (m[2] === '以下の' ? Math.abs(i) <= x : Math.abs(i) < x) l.push(i); return so(l) === so(list(a)); },
    '1F3-3': (q, a) => { const m = q.match(/^(.+?) と (.+?) の間/), l = []; for (let i = -9; i <= 9; i++) if (i > val(m[1]) && i < val(m[2])) l.push(i); return so(l) === so(list(a)); },
    '3G1-2': (q, a) => near(val(q), val(a)), '3G2-1': (q, a) => near(val(q), val(a)),
    '3G3-0': (q, a) => { const x = val(q.match(/^(.+?) は、/)[1]); return list(a).join() === [Math.floor(x), Math.floor(x) + 1].join(); },
    '3G3-1': (q, a) => { const [l, , h] = q.replace(/ に.*/, '').split('＜'), w = []; for (let i = 1; i < 99; i++) if (Math.sqrt(i) > val(l) + 1e-9 && Math.sqrt(i) < val(h) - 1e-9) w.push(i); return so(w) === so(list(a)); },
    '3G3-3': (q, a) => { const it = [...q.matchAll(/([ア-エ])\s(.+?)(?=　|$)/g)]; return it.length === 4 && it.filter(([, , x]) => { if (/π/.test(x)) return true; const m = x.match(/√\((\d+)\)/); return m && !Number.isInteger(Math.sqrt(+m[1])); }).map(x => x[1]).join('，') === a; },
    '3G3-4': (q, a) => { const N = +q.match(/√\((\d+)n\)/)[1]; let n = 1; while (!Number.isInteger(Math.sqrt(N * n))) n++; return n === +a; },
  };
  for (const id of ['1F', '1G', '3G']) for (const lv of [1, 2, 3]) UNIT_BY_ID[id].types[lv].forEach((name, t) => {
    const seen = new Set();
    for (let s = 0; s < 150; s++) {
      const p = makeProblem(id, lv, t, null, [s, 88], { int: true }, null), q = unfr(p.q), a = p.at, tag = `${id} LV${lv} ${name}：${q} ⇒ ${a}`;
      seen.add(p.q);
      if (p.form === 'ineq') { const [x, y] = q.split(' □ '); check(!near(val(x), val(y)) && (val(x) < val(y) ? '＜' : '＞') === a, tag); }
      else if (p.form === 'order') { const w = a.split('＜').map(x => val(x)); check(w.every((x, i) => !i || w[i - 1] < x) && so(w) === so(list(q)), tag); }
      else if (p.nl) { // 図の点の位置と答えをくらべる（0 の目もりは太い線）
        const zero = +p.q.match(/n0" d="M([\d.]+)/)[1], w = 184 / (lv === 1 ? 14 : 8), xs = [...p.q.matchAll(/cx="([\d.]+)"/g)].map(m => (m[1] - zero) / w), an = a.split('，').map(x => val(x.slice(2)));
        check(xs.length === 2 && xs.every((x, i) => Math.abs(x - an[i]) < 0.01), tag);
      } else if (id === '1G' && lv < 3) check(near(val(q, env), val(a, env)) && (lv === 2 && t === 3 ? !/[a-z]\(|\d[a-z]|\^/.test(a) : !/[×÷]/.test(a)), tag);
      else if (id === '3G' && ((lv === 1 && t < 2) || (lv === 2 && t === 0))) check(a[0] === '±' && near(val(a.slice(1)) ** 2, val(q)), tag);
      else if (T[`${id}${lv}-${t}`]) check(T[`${id}${lv}-${t}`](q, a), tag);
    }
    check(seen.size >= (id === '3G' && ((lv === 1 && t === 0) || (lv === 3 && t === 1)) ? 15 : 20), `${id} LV${lv} ${name}：ちがう問題が ${seen.size}通りしかありません`);
  });
}

/* ---------- 3b-1b. データの活用・確率・箱ひげ図・標本調査：問題の文と図から、別のやり方で答えを出し直す ---------- */
section('データと確率の検算');
{
  const near = (a, b) => Math.abs(a - b) < 1e-9 * Math.max(1, Math.abs(a)), add = (l) => l.reduce((a, b) => a + b, 0);
  const plain = (h) => h.replace(/<svg.*?<\/svg>/g, '').replace(/<sup.*?<\/sup>/g, '').replace(/<[^>]+>/g, '').replace(/−/g, '-');
  const N1 = (s) => (s.match(/-?\d+(\.\d+)?/g) || []).map(Number), dl = (h) => N1(plain((h.match(/<span class="dl">(.*?)<\/span>/) || ['', ''])[1]));
  const ans = (a) => { const m = a.match(/^\((\d+)\)\/\((\d+)\)$/); return m ? m[1] / m[2] : +a; };
  const med = (l) => { const s = [...l].sort((a, b) => a - b); while (s.length > 2) { s.pop(); s.shift(); } return add(s) / s.length; };
  const fq = (l) => { const s = [...l].sort((a, b) => a - b), n = s.length, k = Math.floor(n / 2); return [med(s.slice(0, k)), med(s), med(s.slice(-k))]; };
  // 表を読む：[階級の始まり, 終わり, 度数]
  const tab = (h) => { const c = [...h.matchAll(/<b>(\d+)〜(?:<wbr>)?(\d+)<\/b>/g)], f = [...h.matchAll(/<i>(\d+)<\/i>/g)].map(m => +m[1]); check(f.length === 6 && c.length === 5 && f[5] === add(f.slice(0, 5)), '度数分布表の合計が合いません'); return c.map((m, i) => [+m[1], +m[2], f[i]]); };
  const bars = (h) => { const g = [...h.matchAll(/class="hg[^"]*" d="M[\d.]+ ([\d.]+)H/g)].map(m => +m[1]), u = (g[0] - g[g.length - 1]) / (g.length - 1), x = [...h.matchAll(/y="([\d.]+)" text-anchor="middle">(\d+)</g)].map(m => +m[2]); return [...h.matchAll(/class="hb"[^>]*height="([\d.]+)"/g)].map((m, i) => { const f = +m[1] / u; check(Math.abs(f - Math.round(f)) < 0.02, 'ヒストグラムの高さが目もりに合いません'); return [x[i], x[i + 1], Math.round(f)]; }); };
  // 箱ひげ図を読む：下の数字の位置から目もりを出す
  const boxes = (h) => { const s = (h.match(/<svg.*?<\/svg>/) || [''])[0], ax = [...s.matchAll(/class="nt" x="([\d.]+)"[^>]*>(\d+)</g)].map(m => [+m[1], +m[2]]), [p, q] = [ax[0], ax[ax.length - 1]], v = (x) => { const y = p[1] + (x - p[0]) * (q[1] - p[1]) / (q[0] - p[0]); check(Math.abs(y - Math.round(y)) < 0.05, '箱ひげ図の位置が目もりに合いません'); return Math.round(y); };
    return [...s.matchAll(/d="M([\d.]+) [\d.]+V[\d.]+M[\d.]+ [\d.]+H([\d.]+)M([\d.]+) [\d.]+H([\d.]+)M.*?<rect[^>]*x="([\d.]+)"[^>]*width="([\d.]+)".*?d="M([\d.]+) /g)].map(m => { check(near(+m[2], +m[5]) && Math.abs(+m[5] + +m[6] - m[3]) < 0.02, '箱とひげがつながっていません'); return [m[1], m[2], m[7], m[3], m[4]].map(x => v(+x)); }); };
  const cond = (w) => { let m; if (/^偶数/.test(w)) return x => x % 2 === 0; if (/^奇数/.test(w)) return x => x % 2 === 1; if (/^素数/.test(w)) return x => { let c = 0; for (let i = 1; i <= x; i++) if (x % i === 0) c++; return c === 2; };
    if ((m = w.match(/^(\d+)の倍数/))) return x => x % m[1] === 0; if ((m = w.match(/^(\d+)の約数/))) return x => m[1] % x === 0; if ((m = w.match(/^(\d+)以上/))) return x => x >= m[1]; if ((m = w.match(/^(\d+)以下/))) return x => x <= m[1]; if ((m = w.match(/^(\d+) *$/))) return x => x == m[1]; throw new Error('読めない条件：' + w); };
  const seqs = (l, n) => (n ? l.flatMap(x => seqs(l, n - 1).map(y => [x, ...y])) : [[]]), draw = (l) => l.flatMap((x, i) => l.map((y, j) => [x, y, i, j])).filter(x => x[2] !== x[3]).map(x => x.slice(0, 2));
  const rate = (l, f) => l.filter(f).length / l.length, rep = (x, n) => Array(n).fill(x);
  const BEAT = { グー: 'チョキ', チョキ: 'パー', パー: 'グー' };
  const PR = { // 確率：文を読んで、順番も区別した全部の場合を数え直す
    '1-0': (q) => rate([1, 2, 3, 4, 5, 6], cond(q.match(/とき、(.+?)の目/)[1])),
    '1-1': (q) => { const n = N1(q); if (/くじ/.test(q)) return n[1] / n[0]; const m = q.match(/(.)玉\d+個、(.)玉\d+個.*、(.)玉が出る/); return n[m[3] === m[1] ? 0 : 1] / (n[0] + n[1]); },
    '1-2': (q) => { const n = N1(q)[1], c = cond(q.match(/とき、(.+?)を引く/)[1]); return rate([...Array(n)].map((_, i) => i + 1), c); },
    '1-3': (q) => { const n = N1(q)[1], c = cond(q.match(/とき、(.+?)を引かない/)[1]); return rate([...Array(n)].map((_, i) => i + 1), x => !c(x)); },
    '2-1': (q) => { const n = N1(q)[0], w = q.match(/とき、(.*)確率/)[1], c = (x, s) => x.filter(y => y === s).length, L = seqs(['表', '裏'], n); let m;
      if ((m = w.match(/枚とも(.)になる/))) return rate(L, x => c(x, m[1]) === n); if ((m = w.match(/少なくとも1枚は(.)/))) return rate(L, x => c(x, m[1]) >= 1); if ((m = w.match(/^(.)が (\d)枚以上/))) return rate(L, x => c(x, m[1]) >= m[2]); m = w.match(/^(.)が (\d)枚、(.)が (\d)枚/); return rate(L, x => c(x, m[1]) == m[2] && c(x, m[3]) == m[4]); },
    '2-2': (q) => { const c = cond(q.match(/和が ?(.+?)(になる)/)[1].replace(/^(\d+) $/, '$1') + ' ') ; return rate(seqs([1, 2, 3, 4, 5, 6], 2), x => c(x[0] + x[1])); },
    '2-3': (q) => { const w = q.match(/とき、(.*)確率/)[1]; let m, f; if (/同じ/.test(w)) f = (a, b) => a === b; else if ((m = w.match(/差が (\d)/))) f = (a, b) => a - b == m[1] || b - a == m[1]; else if ((m = w.match(/積が (\d+) ?の倍数/))) f = (a, b) => (a * b) % m[1] === 0; else if ((m = w.match(/積が (\d+) に/))) f = (a, b) => a * b == m[1]; else if (/より大きく/.test(w)) f = (a, b) => a > b; else if (/両方とも奇数/.test(w)) f = (a, b) => a % 2 && b % 2; else { m = w.match(/目が (\d)、.*偶数/); f = (a, b) => a == m[1] && b % 2 === 0; } return rate(seqs([1, 2, 3, 4, 5, 6], 2), x => f(...x)); },
    '2-4': (q) => { const m = q.match(/^(.)玉(\d)個、(.)玉(\d)個.*とき、(.*)確率/), L = draw([...rep(m[1], +m[2]), ...rep(m[3], +m[4])]), k = m[5].match(/2個とも(.)玉/); return rate(L, x => (k ? x[0] === k[1] && x[1] === k[1] : x[0] !== x[1])); },
    '3-0': (q) => { const l = N1(q.match(/^(.*?) の数/)[1]), w = q.match(/整数が ?(.+?)になる/)[1]; return rate(draw(l), x => cond(w)(+`${x[0]}${x[1]}`)); },
    '3-1': (q) => { const n = N1(q), L = draw([...rep(1, n[1]), ...rep(0, n[0] - n[1])]), w = q.match(/引きます。([^。]*)確率/)[1]; return rate(L, w === '2人とも当たる' ? x => x[0] + x[1] === 2 : w === '2人ともはずれる' ? x => x[0] + x[1] === 0 : w === 'B が当たる' ? x => x[1] === 1 : x => x[0] === 1 && x[1] === 0); },
    '3-2': (q) => { const [, a, b] = q.match(/1年生の (.+?) と、2年生の (.+?) の合/), A = a.split('、'), B = b.split('、'), w = q.match(/選びます。(.*)確率/)[1], one = w.match(/^([A-F]) が/), y = (x) => x.filter(z => A.includes(z)).length; return rate(draw([...A, ...B]), one ? x => x.includes(one[1]) : /1人ずつ/.test(w) ? x => y(x) === 1 : /2人とも1年生/.test(w) ? x => y(x) === 2 : x => y(x) < 2); },
    '3-3': (q) => { let m; if ((m = q.match(/一方は ?(.+?)の?目/))) { const e = m[1].trim(); return rate(seqs([1, 2, 3, 4, 5, 6], 2), x => x.some(y => (/^\d/.test(e) ? y === +e[0] : cond(e)(y)))); } m = q.match(/^(.)玉(\d)個、(.)玉(\d)個.*少なくとも1個は(.)玉/); return rate(draw([...rep(m[1], +m[2]), ...rep(m[3], +m[4])]), x => x.includes(m[5])); },
    '3-4': (q) => { const n = /3人/.test(q.slice(0, 12)) ? 3 : 2, w = q.match(/とき、(.*)確率/)[1], L = seqs(['グー', 'チョキ', 'パー'], n), won = (x) => { if (new Set(x).size !== 2) return ''; return x.map((h, i) => (x.some(o => BEAT[h] === o) ? 'ABC'[i] : '')).join(''); };
      return rate(L, w === 'A が勝つ' || w === 'B が負ける' ? x => won(x) === 'A' : w === 'B が勝つ' ? x => won(x) === 'B' : /^[ABC] だけが勝つ$/.test(w) ? x => won(x) === w[0] : w === 'あいこになる' ? x => won(x) === '' : /^A が(.*)で勝つ$/.test(w) ? x => won(x) === 'A' && x[0] === w.match(/^A が(.*)で勝つ$/)[1] : w === '勝負が決まる' ? x => won(x) !== '' : w === '2人が勝つ' ? x => won(x).length === 2 : w === '1人だけが勝つ' ? x => won(x).length === 1 : w === '3人とも同じ手を出す' ? x => new Set(x).size === 1 : x => won(x) === 'AB'); },
  };
  const CH = { // そのほか：答えの数を返す（数でないときは true / false）
    '1H1-0': (q, h) => add(dl(h)) / dl(h).length, '1H1-1': (q, h) => med(dl(h)),
    '1H1-2': (q, h, a) => { const l = dl(h), c = (x) => l.filter(y => y === x).length; return /範囲/.test(q) ? Math.max(...l) - Math.min(...l) : l.every(x => x === +a || c(x) < c(+a)) && c(+a) > 1; },
    '1H1-3': (q, h) => { const t = tab(h), s = q.replace(/（.*?）/, ''); let m; if (/階級の幅/.test(s)) return t[0][1] - t[0][0]; if ((m = s.match(/記録が (\d+)/))) return t.find(x => x[0] <= m[1] && m[1] < x[1])[2]; m = s.match(/(\d+)\D{1,2}?(以上|未満)の人/); return add(t.filter(x => (m[2] === '以上' ? x[0] >= m[1] : x[1] <= m[1])).map(x => x[2])); },
    '1H2-0': (q, h) => { const t = bars(h), m = q.match(/(\d+)\D{1,2}以上( (\d+))?/); return add(t.filter(x => !m || (x[0] >= m[1] && (!m[3] || x[1] <= m[3]))).map(x => x[2])); },
    '1H2-1': (q, h) => { const t = tab(h), m = q.match(/）(\d+)\D+以上/); return t.find(x => x[0] == m[1])[2] / add(t.map(x => x[2])); },
    '1H2-2': (q, h) => { const t = tab(h), m = q.match(/）\d+\D+以上 (\d+)/), c = add(t.filter(x => x[1] <= m[1]).map(x => x[2])); return /相対/.test(q) ? c / add(t.map(x => x[2])) : c; },
    '1H2-3': (q, h) => { const t = tab(h).sort((x, y) => y[2] - x[2]); return t[0][2] > t[1][2] && (t[0][0] + t[0][1]) / 2; },
    '1H3-0': (q, h) => { const t = tab(h); return add(t.map(x => (x[0] + x[1]) * x[2])) / 2 / add(t.map(x => x[2])); },
    '1H3-1': (q, h, a) => { const l = tab(h).flatMap(x => rep(x[0], x[2])), n = l.length, [lo, hi] = N1(a); return l[Math.floor((n - 1) / 2)] === lo && l[Math.floor(n / 2)] === lo && tab(h).some(x => x[0] === lo && x[1] === hi); },
    '1H3-2': (q) => { const [x, y] = N1(q); return /合計が/.test(q) ? x * y : x / y; }, '1H3-3': (q) => { const [x, y] = N1(q); return /およそいくら/.test(q) ? y / x : x * y; },
    '2F2-0': (q) => { let m; const P = (q.match(/^([A-E、]+) の/) || ['', ''])[1].split('、'); if (/委員長/.test(q)) return draw(P).length; if (/当番/.test(q)) return draw(P).length / 2; if (/1列/.test(q)) return seqs(P, P.length).filter(x => new Set(x).size === P.length).length; if (/けたの整数/.test(q)) { const n = +q.match(/(\d+)枚のカード/)[1]; return draw([...Array(n).keys()]).length; } m = N1(q); return m[0] * m[1]; },
    '2G1-0': (q, h, a) => fq(dl(h)).join() === N1(a).join(), '2G2-0': (q, h, a) => fq(dl(h)).join() === N1(a).join(),
    '2G1-1': (q, h) => boxes(h)[0][['最小値', '第1四分位数', '中央値', '第3四分位数', '最大値'].findIndex(x => q.includes(x))],
    '2G2-1': (q, h) => { const b = boxes(h)[0]; return /四分位範囲/.test(q) ? b[3] - b[1] : b[4] - b[0]; },
    '2G2-2': (q, h, a, p) => { const l = dl(h), w = [Math.min(...l), ...fq(l), Math.max(...l)].join(); return /class="gans"/.test(h) && boxes(h)[0].join() === w && a === w && boxes(p.a)[0].join() === w; },
    '2G2-3': (q, h, a) => { const b = boxes(h), w = q.match(/うち、(.+?)がいちばん/)[1], f = { 範囲: x => x[4] - x[0], 四分位範囲: x => x[3] - x[1], 中央値: x => x[2], 最大値: x => x[4], 第1四分位数: x => x[1] }[w], v = b.map(f), i = 'アイウ'.indexOf(a); return b.length === 3 && v.every((x, j) => j === i || x < v[i]); },
    '2G3-0': (q, h, a) => { const b = boxes(h)[0], it = [...h.matchAll(/<span>([ア-ウ])　(.*?)<\/span>/g)], ok = (s) => { const v = N1(s)[N1(s).length - 1], n = N1(s)[0]; if (/平均値/.test(s)) return false; if (/四分位範囲/.test(s)) return v === b[3] - b[1]; if (/範囲/.test(s)) return v === b[4] - b[0]; if (/中央値/.test(s)) return v === b[2]; if (/最高点/.test(s)) return v === b[4]; return n <= b[2] && /半分以上/.test(s); }; return it.length === 3 && it.filter(x => ok(x[2])).map(x => x[1]).join('，') === a; },
    '2G3-1': (q, h) => { const b = boxes(h)[0], n = N1(q), k = b.indexOf(n[1]); return n[0] * { 1: 3, 2: 2, 3: 1 }[k] / 4; },
    '2G3-2': (q, h, a) => { const l = plain(h.match(/<span class="dl">(.*)<\/span>/)[1]).split('，').map(x => (/x/.test(x) ? +a : +x)), m = +q.match(/中央値が ([\d.]+)/)[1]; return l.every((x, i) => !i || l[i - 1] < x) && med(l) === m; },
    '3H1-0': (q, h, a) => { const it = [...h.matchAll(/<span>([ア-エ])　(.*?)<\/span>/g)], s = /^標本/.test(q); return it.length === 4 && it.filter(x => /視聴率|寿命|品質|世論|水質|花火|魚/.test(x[2]) === s).map(x => x[1]).join('，') === a; },
    '3H1-1': (q) => N1(q)[/標本の大きさ/.test(q) ? 1 : 0], '3H1-2': (q) => { const n = N1(q); return n[1] / n[0]; },
    '3H2-0': (q) => { const [N, n, k] = N1(q); return N * k / n; }, '3H2-1': (q) => { const [N, n, k] = N1(q); return N * k / n; }, '3H2-2': (q, h) => add(dl(h)) / dl(h).length,
    '3H3-0': (q) => { const [a, n, k] = N1(q); return a * n / k; }, '3H3-1': (q) => { const [b, n, k] = N1(q); return b * n / k - b; }, '3H3-2': (q, h) => N1(q)[0] * add(dl(h)) / dl(h).length,
  };
  for (const id of ['1H', '2F', '2G', '3H']) for (const lv of [1, 2, 3]) UNIT_BY_ID[id].types[lv].forEach((name, t) => {
    const seen = new Set();
    for (let s = 0; s < 150; s++) {
      const p = makeProblem(id, lv, t, null, [s, 91], { int: true }, null), q = plain(p.q), key = `${id}${lv}-${t}`, tag = `${id} LV${lv} ${name}：${q} ⇒ ${p.at}`;
      seen.add(p.q);
      if (key === '2F1-3' && /ある|袋|あした/.test(q) && !/カード/.test(q)) { const f = [...p.q.matchAll(/>(\d+)</g)].map(m => +m[1]); check(f.length === 2 && near(1 - Math.min(...f) / Math.max(...f), ans(p.at)), tag); continue; }
      let w; try { w = id === '2F' && PR[`${lv}-${t}`] ? PR[`${lv}-${t}`](q) : CH[key](q, p.q, p.at, p); } catch (e) { w = e.message; }
      check(w === true || (typeof w === 'number' && near(w, ans(p.at))), `${tag}（検算：${w}）`);
    }
    check(seen.size >= 12, `${id} LV${lv} ${name}：ちがう問題が ${seen.size}通りしかありません`);
  });
}

/* ---------- 3b-1c. 関数の文章題：文と図の数字だけから、答えを出し直す（関数の式は使わず、1つずつ動かして調べる） ---------- */
section('関数の文章題の検算');
{
  const near = (a, b) => Math.abs(a - b) < 1e-6 * Math.max(1, Math.abs(a));
  const plain = (h) => h.replace(/<svg.*?<\/svg>/g, '').replace(/<sup.*?>2<\/sup>/g, '²').replace(/<span class="fr"><span>(\d+)<\/span><span>(\d+)<\/span><\/span>/g, (m, a, b) => ` ${a / b} `).replace(/<[^>]+>/g, '').replace(/−/g, '-');
  const N1 = (s) => (s.match(/-?\d+(\.\d+)?/g) || []).map(Number), val = (s, env) => evalAll(parseExpr(tokenize(normInput(s))), env)[0];
  // 式の答え：いくつかの x で値をくらべる
  const eq = (at, f, xs = [2, 3, 5, 7.5]) => { const m = at.match(/^y=(.+)$/); return !!m && xs.every(x => near(val(m[1], { x }), f(x))); };
  const num = (at) => val(at, {});
  // グラフを読む：目もりの線と数字の位置から、折れ線の点の値を出す
  const graph = (h) => { const s = h.match(/<svg.*?<\/svg>/)[0], xt = [...s.matchAll(/x="([\d.]+)" y="64" text-anchor="middle">(\d+)</g)].map(m => [+m[1], +m[2]]), yt = [...s.matchAll(/y="([\d.]+)" text-anchor="end">(\d+)</g)].map(m => [m[1] - 3, +m[2]]), L = xt[xt.length - 1], [x0, v0] = xt[0], y1 = yt[yt.length - 1];
    const X = (x) => v0 + (x - x0) / (L[0] - x0) * (L[1] - v0), Y = (y) => (54 - y) / (54 - y1[0]) * y1[1];
    return [...s.matchAll(/class="fl" d="M([^"]+)"(?:\/><text class="nn"[^>]*>(.))?/g)].map(m => ({ n: m[2], p: m[1].split('L').map(z => z.split(' ').map(Number)).map(([x, y]) => [X(x), Y(y)]) })); };
  const at_ = (p, x) => { for (let i = 1; i < p.length; i++) if (x <= p[i][0] + 1e-9 || i === p.length - 1) { const [a, b] = [p[i - 1], p[i]]; return a[1] + (x - a[0]) * (b[1] - a[1]) / (b[0] - a[0]); } };
  const G = (a, b) => Math.abs(a - b) < 0.012 * Math.max(1, Math.abs(b)); // 図の位置は小数第2位までなので、少しゆるくくらべる
  // 三角形の面積（座標から）
  const area = (a, b, c) => Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) / 2;
  const FX = {
    '1I1-0': (q, a) => { const n = N1(q); return eq(a, /針金/.test(q) ? x => x * n[1] : /三角形/.test(q) ? x => x * n[0] / 2 : /ノート/.test(q) ? x => x * n[1] : x => x * n[0]); },
    '1I1-1': (q, a) => eq(a, x => N1(q)[0] / x),
    '1I1-2': (q, a, h) => { const it = [...h.matchAll(/<span>([ア-ウ])　(.*?)<\/span>(?=<span>|<\/span>)/g)].map(m => [m[1], plain(m[2])]), k = /反比例する/.test(q) ? 'i' : 'p';
      const f = (s) => { const n = N1(s); return /ペン|ねじ|たて \d/.test(s) ? x => x * n[s.startsWith('たて') ? 0 : 1] : /歩く道のり/.test(s) ? x => x * n[0] : /周の長さ/.test(s) ? x => 4 * x : /面積 \d/.test(s) || /を時速|等分|毎分/.test(s) ? x => n[0] / x : /残り/.test(s) ? x => n[0] - x : /周が/.test(s) ? x => n[0] / 2 - x : /正方形の面積/.test(s) ? x => x * x : x => x + n[0]; };
      return it.length === 3 && it.filter(([, s]) => { const g = f(s); return k === 'p' ? near(g(4), 2 * g(2)) && near(g(6), 3 * g(2)) : near(g(4), g(2) / 2) && near(g(6), g(2) / 3); }).map(x => x[0]).join('，') === a; },
    '1I2-0': (q) => { const n = N1(q); return n[2] / (n[1] / n[0]); }, '1I2-1': (q) => { const n = N1(q); return /ガソリン/.test(q) ? n[2] / n[1] * n[0] : n[2] / n[1] * n[0]; },
    '1I2-2': (q) => { const n = N1(q); return /仕事/.test(q) || /水そう/.test(q) ? n[0] * n[1] / n[2] : n[0] * n[2] / n[1]; },
    '1I2-3': (q, a, h) => { const g = graph(h), v = (n) => { const p = g.find(x => x.n === n).p[1]; return p[1] / p[0]; }, n = N1(q), me = /弟の歩く|弟が \d/.test(q) ? '弟' : '兄'; return G(num(a), /速さ/.test(q) ? v(me) : /はなれて/.test(q) ? (v('兄') - v('弟')) * n[0] : n[0] / v(me)) && Number.isInteger(num(a)); },
    '1I3-0': (q, a) => { const [h, w, v, S] = N1(q), f = (x) => area([0, h], [0, 0], [v * x, 0]); return /式で/.test(q) ? eq(a, f) : near(f(num(a)), S) && v * num(a) <= w; },
    '1I3-1': (q) => { const [D, a, b] = N1(q); let t = 0, x = 0, y = 0; while (x < D) { x += a; y += b; t++; } return x === D && D - y; },
    '1I3-2': (q, a) => { const [D, v] = N1(q), m = a.match(/^([xy])=0，(\d+)$/), ask = q.match(/([xy]) の変域/)[1]; return !!m && m[1] === ask && +m[2] === (ask === 'x' ? D / v : D); },
    '1I3-3': (q) => { const [a, b, c] = N1(q); return a * b / c; },
    '2H1-1': (q, a) => { const n = N1(q); let b, k; if (/ばね/.test(q)) [b, k] = [n[0], n[2]]; else if (/ろうそく/.test(q)) [b, k] = [n[0], -n[2]]; else if (/入れます/.test(q)) [b, k] = [n[0], n[1]]; else if (/ぬきます/.test(q)) [b, k] = [n[0], -n[1]]; else [b, k] = [n[2], -n[1]]; const z = n[n.length - 1], f = (x) => b + k * x; return /(は何cm|は何L|は何℃)/.test(q) ? near(num(a), f(z)) : near(f(num(a)), z); },
    '2H1-0': (q, a) => { const n = N1(q); let b, k; if (/ばね/.test(q)) [b, k] = [n[0], n[2]]; else if (/ろうそく/.test(q)) [b, k] = [n[0], -n[2]]; else if (/入れます/.test(q)) [b, k] = [n[0], n[1]]; else if (/ぬきます/.test(q)) [b, k] = [n[0], -n[1]]; else [b, k] = [n[2], -n[1]]; return eq(a, x => b + k * x); },
    '2H1-2': (q, a) => { const s = q.replace(/^1か月/, '').replace(/m³/g, ''), n = N1(s), b = n[0], k = n[2], f = (x) => b + k * x; return /式で/.test(q) ? eq(a, f) : /料金が/.test(q) ? near(f(num(a)), n[3]) : near(num(a), f(n[3])); },
    '2H2-0': (q, a) => { const [x1, y1, x2, y2] = N1(q); return eq(a, x => y1 + (y2 - y1) / (x2 - x1) * (x - x1)); },
    '2H2-1': (q, a, h) => { const p = graph(h)[0].p, f = (x) => at_(p, x), n = N1(q); return /式で/.test(q) ? [0, 2, 4].every(x => Math.abs(val(a.slice(2), { x }) - f(x)) < 0.03 * p.reduce((m, z) => Math.max(m, z[1]), 0)) : /空に|つきる/.test(q) ? Math.abs(f(num(a))) < 0.2 : G(num(a), f(n[0])); },
    '2H2-2': (q, a, h) => { const p = graph(h)[0].p, z = num(a); return p.length === 4 && G(p[1][1], p[2][1]) && G(z, /何分間/.test(q) ? p[2][0] - p[1][0] : /休む前/.test(q) ? p[1][1] / p[1][0] : /休んだあと/.test(q) ? (p[3][1] - p[2][1]) / (p[3][0] - p[2][0]) : p[3][1] - p[1][1]); },
    '2H2-3': (q) => { const f = [...q.matchAll(/プランは(?:基本料金 (\d+)円と|基本料金なしで)、1分につき (\d+)円/g)].map(m => [+(m[1] || 0), +m[2]]); for (let x = 1; x < 400; x++) if (f[0][0] + f[0][1] * x === f[1][0] + f[1][1] * x) return x; return false; },
    '2H3-0': (q) => { const [s1, T, s2] = N1(q); for (let x = T + 1; x < 200; x++) if (s1 * x === s2 * (x - T)) return /何m/.test(q) ? s1 * x : x; return false; },
    '2H3-1': (q, a, h) => { const [A, B] = graph(h).map(x => x.p), D = B[0][1], u = A[1][1] / A[1][0], w = D / B[1][0], x = D / (u + w); return /式を/.test(q) ? [0, 2, 4].every(z => G(val(a.slice(2), { x: z }), D - w * z)) : G(num(a), /何分後/.test(q) ? x : u * x); },
    '2H3-2': (q, a) => { const [h, w] = N1(q), P = (x) => (x <= h ? [0, h - x] : x <= h + w ? [x - h, 0] : [w, x - h - w]), f = (x) => area(P(x), [0, h], [w, h]); return /辺BC/.test(q.split('動きます。')[1]) ? near(num(a), f(h + w / 2)) : eq(a, f, /辺AB上のとき/.test(q) ? [1, h / 2, h] : [h + w, h + w + 1, 2 * h + w]); },
    '2H3-3': (q, a, h) => { const p = graph(h)[0].p, k = (p[2][1] - p[1][1]) / (p[2][0] - p[1][0]); return p.length === 3 && G(p[1][0], N1(q)[0]) && (/式で/.test(q) ? [p[1][0], 8, 10].every(x => G(val(a.slice(2), { x }), at_(p, x))) : G(num(a), k)); },
    '3I1-0': (q, a) => { const n = N1(q), k = n[n.length - 1]; return eq(a, /四角柱/.test(q) ? x => x * x * k : /四角錐/.test(q) ? x => x * x * k / 3 : /立方体/.test(q) ? x => 6 * x * x : /長方形/.test(q) ? x => x * x * k : x => x * x * (/倍/.test(q) ? k : 1) / 2); },
    '3I1-2': (q, a) => { const [x1, y1] = N1(q); return eq(a, x => y1 * (x / x1) ** 2); },
    '3I2-1': (q) => { const [v, d, w] = N1(q.split('比例します。')[1]); return d * (w / v) ** 2; },
    '3I3-0': (q, a) => { const n = N1(q), sq = /正方形/.test(q), [h, w, v, u, S] = sq ? [n[1], n[1], ...n.slice(2)] : n, f = (x) => area([0, 0], [0, v * x], [u * x, 0]); return /式で/.test(q) ? eq(a, f) : near(f(num(a)), S) && v * num(a) <= h && u * num(a) <= w; },
    '3I3-1': (q, a) => { const [s, , , v, S] = N1(q), f = (x) => { let t = 0; const n = 2000, d = Math.min(v * x, s); for (let i = 0; i < n; i++) t += (i + 0.5) / n * d * (d / n); return t; }; return /式で/.test(q) ? eq(a, f, [1, 2, 3]) : near(f(num(a)), S) && v * num(a) <= s; },
    '3I3-3': (q) => { const s = q.replace(/（.*?）/, ''), [h1, c1, st, c2, x] = N1(s); let c = c1, t = h1; while (t < x) { t += st; c += c2; } return c; },
  };
  const QF = (q) => { const m = q.match(/y *= *([\d.]*) *x²/) || q.match(/間に *([\d.]*) *x² *m/); return (x) => (m[1] ? +m[1] : 1) * x * x; }; // 文の中の y＝ax²
  FX['3I1-1'] = (q) => QF(q)(N1(q.split('関係があります。')[1])[0]);
  FX['3I2-0'] = (q) => { const f = QF(q), n = N1(q.split('関係があります。')[1]), [p, r] = n.length > 1 ? n : [0, n[0]]; return (f(r) - f(p)) / (r - p); };
  FX['3I2-2'] = (q, a) => { const s = q.split('関係があります。')[1], f = QF(q), z = N1(s); return /長さは何m/.test(s) ? near(num(a), f(z[1])) : near(f(num(a)), z[0]); };
  FX['3I2-3'] = (q, a) => near(QF(q)(num(a)), N1(q.split('関係があります。')[1])[0]);
  FX['3I3-2'] = (q) => { const f = QF(q), v = N1(q)[0]; for (let x = 1; x < 99; x++) if (near(f(x), v * x)) return /何m/.test(q) ? v * x : x; return false; };
  for (const id of ['1I', '2H', '3I']) for (const lv of [1, 2, 3]) UNIT_BY_ID[id].types[lv].forEach((name, t) => {
    const seen = new Set();
    for (let s = 0; s < 150; s++) {
      const p = makeProblem(id, lv, t, null, [s, 93], { int: true }, null), q = plain(p.q), key = `${id}${lv}-${t}`;
      seen.add(p.q);
      let w; try { w = FX[key](q, p.at, p.q); } catch (e) { w = e.message; }
      check(w === true || (typeof w === 'number' && near(w, num(p.at))), `${key} ${name}：${q} ⇒ ${p.at}（検算：${w}）`);
    }
    check(seen.size >= 20, `${id} LV${lv} ${name}：ちがう問題が ${seen.size}通りしかありません`);
  });
}

/* ---------- 作図と投影図の検算（できあがった図の座標と数字から、別のやり方で確かめる） ---------- */
section('作図と投影図の検算');
{
  const D = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), near = (a, b, e = 0.15) => Math.abs(a - b) < e;
  const toLine = (p, [a, b]) => Math.abs((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) / D(a, b);
  const deg = (o, a, b) => { const t = Math.abs(Math.atan2(a[1] - o[1], a[0] - o[0]) - Math.atan2(b[1] - o[1], b[0] - o[0])) * 180 / Math.PI; return t > 180 ? 360 - t : t; };
  const read = (h) => {
    const [base, red] = h.split('<g class="gans">'), P = {};
    for (const m of h.matchAll(/data-p="([\d.]+),([\d.]+)"[^>]*>([^<]+)</g)) P[m[3]] = [+m[1], +m[2]];
    const ln = (t, c) => [...t.matchAll(new RegExp('class="' + c + '" d="M([\\d.]+) ([\\d.]+)L([\\d.]+) ([\\d.]+)"', 'g'))].map(m => [[+m[1], +m[2]], [+m[3], +m[4]]]);
    const arcs = [...red.matchAll(/class="ca" d="M([\d.]+) ([\d.]+)A([\d.]+) [\d.]+ 0 (\d) (\d) ([\d.]+) ([\d.]+)"/g)].map(m => { // 弧のまん中の点を求める
      const a = [+m[1], +m[2]], b = [+m[6], +m[7]], R = +m[3], c = D(a, b) / 2, sag = R - Math.sqrt(Math.max(0, R * R - c * c)), n = [(b[1] - a[1]) / (2 * c), -(b[0] - a[0]) / (2 * c)], k = m[5] === '1' ? 1 : -1;
      return { R, mid: [(a[0] + b[0]) / 2 + n[0] * sag * k, (a[1] + b[1]) / 2 + n[1] * sag * k] };
    });
    return { P, base: ln(base, 'nx'), cl: ln(red, 'cl'), arcs };
  };
  const eq = (F, p, a, b) => near(D(p, F.P[a]), D(p, F.P[b])), perp = (l, m) => near(Math.abs((l[1][0] - l[0][0]) * (m[1][0] - m[0][0]) + (l[1][1] - l[0][1]) * (m[1][1] - m[0][1])) / D(...l) / D(...m), 0, 0.005);
  const bis = (F, l, a, b) => l.every(p => eq(F, p, a, b));
  const CHK = {
    '1-0': F => bis(F, F.cl[0], 'A', 'B'), '1-1': F => near(deg(F.P.O, F.P.A, F.cl[0][1]), deg(F.P.O, F.P.B, F.cl[0][1]), 0.3),
    '1-2': F => toLine(F.P.P, F.cl[0]) < 0.1 && toLine(F.P.P, F.base[0]) < 0.1 && perp(F.cl[0], F.base[0]), '1-3': F => toLine(F.P.P, F.cl[0]) < 0.1 && toLine(F.P.P, F.base[0]) > 20 && perp(F.cl[0], F.base[0]),
    '2-0': F => eq(F, F.P.M, 'A', 'B') && toLine(F.P.M, [F.P.A, F.P.B]) < 0.1, '2-1': F => eq(F, F.P.P, 'A', 'B') && toLine(F.P.P, F.base[0]) < 0.1,
    '2-2': F => near(toLine(F.P.P, [F.P.A, F.P.B]), toLine(F.P.P, [F.P.A, F.P.C])) && toLine(F.P.P, [F.P.B, F.P.C]) < 0.1, '2-3': F => perp([F.P.A, F.P.H], [F.P.B, F.P.C]) && toLine(F.P.H, [F.P.B, F.P.C]) < 0.1,
    '2-4': F => perp(F.cl[1], [F.P.O, F.P.A]) && toLine(F.P.A, F.cl[1]) < 0.1, '3-0': F => eq(F, F.P.O, 'A', 'B') && eq(F, F.P.O, 'B', 'C'), '3-1': F => bis(F, F.cl[0], 'A', 'P'),
    '3-2': F => eq(F, F.P.P, 'C', 'D') && near(toLine(F.P.P, [F.P.O, F.P.A]), toLine(F.P.P, [F.P.O, F.P.B])),
    '3-3': (F, q) => near(deg(F.P.A, F.P.B, F.P.P), +q.match(/＝(\d+)°/)[1], 0.3),
    '3-4': F => { const [a, b] = F.base[0], L = (p) => D(p, F.P.A) + D(p, F.P.B); for (let k = 0; k <= 400; k++) if (L([a[0] + (b[0] - a[0]) * k / 400, a[1] + (b[1] - a[1]) * k / 400]) < L(F.P.P) - 0.01) return false; return toLine(F.P.P, F.base[0]) < 0.1; },
  };
  const run = (id, f) => { for (const lv of [1, 2, 3]) for (let t = 0; t < UNIT_BY_ID[id].types[lv].length; t++) for (let s = 0; s < 120; s++) f(makeProblem(id, lv, t, null, [s, 31], { int: true }, null), lv + '-' + t, id + ' LV' + lv + ' 型' + t + ' #' + s); };
  run('1J', (p, k, tag) => {
    const F = read(p.q); check(CHK[k](F, strip(p.q)), tag + ': 答えの線や点が条件に合いません');
    let met = 0, off = 0; // 同じ半径の弧が交わるところを、答えの直線が通る
    for (let i = 0; i < F.arcs.length; i++) for (let j = 0; j < i; j++) { const a = F.arcs[i], b = F.arcs[j]; if (near(a.R, b.R, 0.05) && D(a.mid, b.mid) < 0.6) { met++; if (!F.cl.some(l => toLine(a.mid, l) < 0.6)) off++; } }
    if (k === '3-3' && F.arcs.length === 2) { met = 1; if (toLine(F.arcs[1].mid, F.cl[0]) > 0.6) off = 1; } // 60°は、2つ目の弧が1つ目の弧のはしの近くで交わる
    check(met > 0 && !off, tag + ': コンパスの跡の交点（' + met + 'か所）を直線が通っていません（' + off + '）');
  });
  const val = (a) => { const f = a.match(/^\((.+)\)\/\((.+)\)$/), v = (x) => (/π/.test(x) ? (parseFloat(x) || 1) * Math.PI : +x); return f ? v(f[1]) / +f[2] : v(a); };
  const vol = (n, w, h, d) => ({ 円柱: Math.PI * w * w / 4 * h, 円錐: Math.PI * w * w / 12 * h, 四角柱: w * d * h, 四角錐: w * d * h / 3, 三角柱: w * d * h / 2 }[n]);
  const sur = (n, w, h, d) => ({ 円柱: Math.PI * (w * w / 2 + w * h), 円錐: Math.PI * w / 2 * (w / 2 + Math.hypot(w / 2, h)), 四角柱: 2 * (w * d + d * h + w * h), 四角錐: w * w + 2 * w * Math.hypot(w / 2, h) }[n]);
  /** 立面図と平面図の外側の線だけから、立体の名前を決める */
  const nameOf = (h) => { const f = h.match(/<(path|circle) class="nx vf"(?: d="([^"]+)")?/), p = h.match(/<(path|circle) class="nx vp"(?: d="([^"]+)")?/), n = (m) => m[2].split('L').length; if (f[1] === 'circle') return '球'; if (/A/.test(f[2])) return '半球'; return (p[1] === 'circle' ? '円' : { 3: '三角', 4: '四角', 6: '六角' }[n(p)]) + (n(f) === 3 ? '錐' : '柱'); };
  run('1K', (p, k, tag) => {
    const q = strip(p.q), nt = [...p.q.matchAll(/class="nt" data-([vl])="([\d.]+)"[^>]*>(\d+)cm/g)].map(m => ({ px: +m[2], cm: +m[3] })), sc = nt.length ? nt[0].px / nt[0].cm : 1;
    if (k !== '3-3') check(nt.every(n => near(n.px / n.cm, sc, sc * 0.02)), tag + ': 図の大きさと書いてある長さが合いません → ' + q);
    const want = (v) => check(near(val(p.at), v, 1e-4 * Math.max(1, v)), tag + ': 答えが合いません → ' + q + ' ⇒ ' + p.at + '（' + v.toFixed(3) + '）');
    const box = () => { const pt = [...p.q.match(/vf" d="M([^"]+)Z"/)[1].matchAll(/([\d.]+) ([\d.]+)/g)].map(m => [+m[1], +m[2]]), b = p.q.match(/vp"[^>]* r="([\d.]+)"/), pd = b ? null : [...p.q.match(/vp" d="M([^"]+)Z"/)[1].matchAll(/([\d.]+) ([\d.]+)/g)].map(m => +m[2]), sp = (l) => Math.max(...l) - Math.min(...l); return [sp(pt.map(x => x[0])) / sc, sp(pt.map(x => x[1])) / sc, b ? 2 * b[1] / sc : sp(pd) / sc]; };
    const close = (v) => check(near(val(p.at), v, v * 0.004), tag + ': 図から計算した答えと合いません → ' + q + ' ⇒ ' + p.at + '（' + v.toFixed(2) + '）');
    if (k === '1-0') check(nameOf(p.q) === p.at, tag + ': 立体の名前が合いません');
    if (k === '1-1') { const fs_ = p.q.match(/<(path|circle) class="nx vf"[\s\S]*?(?=<(?:path|circle) class="nx vf"|$)/g).map(nameOf), n = q.match(/^(\S+?)の投影図/)[1]; check(fs_.map((x, i) => (x === n ? 'アイウ'[i] : '')).join('') === p.at, tag + ': 選ぶ記号が合いません'); }
    if (k === '1-2') { const [, w, f] = q.match(/(立面図|平面図)の外側の形が(円|三角形|長方形|四角形)/), l = [...q.matchAll(/[ア-エ] ([^\s]+[柱錐球]|球)/g)].map(m => m[1]), g = (n) => (w === '平面図' ? (n === '球' ? '円' : n.replace(/[柱錐]/, '') === '円' ? '円' : n.replace(/[柱錐]/, '形')) : n === '球' ? '円' : /錐/.test(n) ? '三角形' : '長方形'); check(l.length === 4 && l.map((n, i) => (g(n) === f ? 'アイウエ'[i] : '')).filter(Boolean).join('，') === p.at, tag + ': 選ぶ記号が合いません → ' + q + ' ⇒ ' + p.at); }
    if (k === '2-0') close(vol(nameOf(p.q), ...box())); if (k === '2-1') close(sur(nameOf(p.q), ...box()));
    if (k === '2-2') check(/gans">.*<path class="nx/.test(p.q), tag + ': 答えの線がありません');
    if (k === '3-0') { const R = +(q.match(/半径 (\d+)cm/) || [])[1]; want(R ? (/表面積/.test(q) ? 4 * Math.PI * R * R : 4 / 3 * Math.PI * R ** 3) : Math.PI * nt[1].cm ** 2 * nt[0].cm / (/直角三角形/.test(q) ? 3 : 1)); }
    if (k === '3-1') { const [h2, h1, w] = nt.map(n => n.cm); want((/<circle class="nx vp"/.test(p.q) ? Math.PI * w * w / 4 : w * w) * (h1 + h2 / 3)); }
    if (k === '3-2') { const w = nt.find(n => !/data-l/.test(p.q) || n !== nt.find(z => near(z.px, +p.q.match(/data-l="([\d.]+)/)[1], 0.01))), l = nt.find(n => n !== w); want(180 * w.cm / l.cm); }
    if (k === '3-3') { const R = nt[0].cm / 2, hf = nameOf(p.q) === '半球'; want(/表面積/.test(q) ? (hf ? 3 : 4) * Math.PI * R * R : (hf ? 2 : 4) / 3 * Math.PI * R ** 3); }
  });
}

/* ---------- グラフの図と出題が合っているか ---------- */
section('グラフの範囲');
for (const id of ['1A', '1B', '2A', '3A']) for (const lv of [1, 2, 3]) UNIT_BY_ID[id].types[lv].forEach((name, t) => {
  for (let s = 0; s < 80; s++) {
    const p = makeProblem(id, lv, t, null, [s, 53], { int: true }, null), tag = id + ' LV' + lv + ' ' + name + ' #' + s;
    if (!p.fig) continue;
    const [, vx, vy, vw, vh] = p.fig.match(/viewBox="(-?[\d.]+) (-?[\d.]+) ([\d.]+) ([\d.]+)"/).map(Number), d = [...p.fig.matchAll(/class="gd" cx="(-?[\d.]+)" cy="(-?[\d.]+)"/g)].map(m => [+m[1], +m[2]]);
    check(d.every(q => q[0] >= 0 && q[1] >= 0 && q[0] <= vw + vx && q[1] <= vh + vy), tag + ': 答えに使う点が図の外にあります');
    if (/かく|読む|見て式|グラフの式/.test(name)) check(d.some(q => q[0] % 10 === 0 && q[1] % 10 === 0), tag + ': 目もりがちょうど読める点がありません');
    if (name === '反比例のグラフをかく') check(d.length >= 6 && d.every(q => q[0] % 10 === 0 && q[1] % 10 === 0), tag + ': 目もりの点が片側3つより少ないです（' + d.length + '）');
  }
});

/* ---------- 3b-2. 学ぶ順 ---------- */
section('学ぶ順');
{
  const ords = UNITS.map(u => u.ord);
  check(new Set(ords).size === UNITS.length && ords.every(x => Number.isInteger(x)), '学ぶ順のない単元、または重なりがあります');
  for (const u of UNITS.filter(x => x.g >= 1 && x.g <= 3)) check(CHAPTERS[u.g].some(([, ids]) => ids.includes(u.id)), `${u.id} が章の一覧（中${u.g}）にありません`);
  for (const g of [1, 2, 3]) for (const [k, ids] of CHAPTERS[g]) for (const id of ids) check(UNIT_BY_ID[id].g === g, `${k} の ${id} は中${g}の単元ではありません`);
  const st = { ...baseState(), level: '1', order: 'G', counts: { '1D': 1, D: 1, C: 1, I: 1, '1C': 1, '2C': 1, J: 1, '0A': 1 }, seed: 5 }, run = (ver) => buildProblems({ ...st, ver }).map(p => p.u).join();
  check(run(9) === '0A,D,C,I,1C,1D,J,2C', `版9の並びが学ぶ順ではありません：${run(9)}`);
  check(run(8) === 'C,D,I,J,0A,1C,2C,1D', `版8の並びが変わりました：${run(8)}`);
  // ステップ：中学は学年順。番号で書いた古いリンクは、同じトピックを指す
  const gs = STEPS.map(T => T.g % 6); check(gs.every((g, i) => !i || gs[i - 1] <= g), 'ステップ学習が学年順ではありません');
  for (const [ref, ver, key] of [['0.0', 6, 'j-sign'], ['3.0', 6, 'j-poly'], ['4.0', 7, 'e-order'], ['5.1', 7, 'j-sign'], ['8.0', 7, 'j-poly']]) { const r = stepFromRef(ref, ver); check(r && r.k === key, `古いステップのリンク ${ref}（版${ver}）が ${key} になりません`); }
}

/* ---------- 3c. おすすめセット ---------- */
section('おすすめセット');
for (const p of PRESETS) check(presetCats(p).length > 0 && presetCats(p).every(c => PRESET_CATS.some(x => x[0] === c)), `${p.name}: 分野がありません`);
for (const id of UNITS.filter(u => /文章題/.test(u.name)).map(u => u.id)) check(presetCats({ units: { [id]: 1 } }).includes('word'), `${id}: 文章題の分野に入っていません`);
for (const pr of PRESETS) {
  let st = null;
  try { st = { ...baseState(), ...presetState(pr) }; } catch (e) { check(false, e.message); continue; }
  const want = Object.values(pr.units).reduce((a, x) => a + (x.n || x), 0);
  check(want <= MAX_TOTAL, `「${pr.name}」：${want}問は多すぎます`);
  for (const seed of [11, 22, 33]) {
    const ps = buildProblems({ ...st, seed });
    check(ps.length === want && ps.every(p => p.form !== 'none'), `「${pr.name}」：問題が正しく作れません（${ps.length}/${want}問）`);
    // 型をしぼったセットは、その型だけが出る
    for (const [id, spec] of Object.entries(pr.units)) {
      if (!spec.types) continue;
      const u = UNIT_BY_ID[id];
      check(ps.filter(p => p.u === id).every(p => spec.types.includes(u.types[p.l][p.slot.t])), `「${pr.name}」：選んでいない型が出ます`);
    }
  }
  check(fromCode(toCode(st)) !== null, `「${pr.name}」：コードにできません`);
}

// 10枚まで：どの2枚も同じ並びにならず、コードを往復できる
{
  const st = { ...baseState(), counts: { A: 10, B: 10 }, seed: 777, ver: RULE_VER };
  const sets = [...Array(10)].map((_, v) => buildProblems(st, v).map(p => strip(p.q)).join('|'));
  check(new Set(sets).size === 10, '10枚の数ちがいプリントに同じものがあります');
  for (let v = 1; v < 10; v++) { const c = fromCode(toCode(st, v)); check(c && c.variant === v, `${v + 1}枚目のコードを読めません`); }
}

/* ---------- 3d. ステップ学習 ---------- */
section('ステップ学習');
for (let ti = 0; ti < STEPS.length; ti++) {
  const T = STEPS[ti];
  T.steps.forEach((step, si) => {
    const tag = `${T.topic} ステップ${si + 1}「${step.name}」`;
    let st = null;
    try { st = { ...baseState(), ...stepState(ti, si) }; } catch (e) { check(false, `${tag}：${e.message}`); return; }
    check(!!step.tip, `${tag}：ポイントがありません`);
    const want = Object.values(step.units).reduce((a, x) => a + (x.n || x), 0);
    for (const seed of [5, 6]) {
      const ps = buildProblems({ ...st, seed });
      check(ps.length === want && ps.every(p => p.form !== 'none'), `${tag}：問題が正しく作れません`);
      for (const [id, spec] of Object.entries(step.units)) {
        if (!spec.types) continue;
        const u = UNIT_BY_ID[id];
        check(ps.filter(p => p.u === id).every(p => spec.types.includes(u.types[p.l][p.slot.t])), `${tag}：ほかの型が出ます`);
      }
    }
    const ex = stepExample(ti, si);
    check(ex && ex.q && ex.a && ex.steps.length > 0, `${tag}：例題に途中式がありません`);
    check(fromCode(toCode(st)) !== null, `${tag}：コードにできません`);
  });
}
// 1回の問題数を変えたとき：合計がぴったりで、型・レベル・題名は変わらない
for (let ti = 0; ti < STEPS.length; ti++) STEPS[ti].steps.forEach((step, si) => {
  const base = stepState(ti, si), tag = `${STEPS[ti].topic} ステップ${si + 1}`;
  check(JSON.stringify(stepState(ti, si, stepCount(ti, si))) === JSON.stringify(base), `${tag}：おすすめと同じ数なのに設定が変わります`);
  for (const n of [1, 3, 5, 10, 17, 20, 30, 40]) {
    const st = { ...baseState(), ...stepState(ti, si, n), seed: 9 }, ss = buildSlots(st);
    const { counts: a, ...x } = stepState(ti, si, n), { counts: b, ...y } = base;
    check(ss.length === n && JSON.stringify(x) === JSON.stringify(y) && Object.keys(a).every(id => b[id]), `${tag}：${n}問にできません`);
    if (n >= Object.keys(b).length) check(Object.keys(a).length === Object.keys(b).length, `${tag}：${n}問にすると出ない単元があります`);
    const back = fromCode(toCode(st)); check(back && slotsKey({ ...st, ...back }) === slotsKey(st), `${tag}：${n}問のコードが読み直せません`);
  }
  const ps = buildProblems({ ...baseState(), ...stepState(ti, si, 40), seed: 9 });
  check(ps.length === 40 && ps.every(p => p.form !== 'none'), `${tag}：40問が正しく作れません`);
});
// 先に作った問題によって、中身が変わらない（一覧そのものを並べかえると変わってしまう）
{
  const jobs = [];
  for (const u of UNITS) if (!u.drill) for (const lv of [1, 2, 3]) u.types[lv].forEach((name, t) => { for (let s = 1; s <= 6; s++) jobs.push([u.id, lv, t, s, name]); });
  const make = ([id, lv, t, s]) => { const p = makeProblem(id, lv, t, null, [s, 77], { int: true }, null); return [p.q, p.fig || '', p.a, p.at].join('|'); };
  const first = jobs.map(make);
  for (let i = jobs.length - 1; i >= 0; i--) check(make(jobs[i]) === first[i], `${jobs[i][0]} LV${jobs[i][1]} ${jobs[i][4]}：作る順番で問題が変わります`);
}
// 版4：同符号・異符号の加法
for (let sd = 0; sd < 100; sd++) for (const n of [0, 3]) {
  const nums = (p) => strip(p.q).match(/[+−]\d+/g) || [];
  const p3 = makeProblem('A', 1, 3, null, [sd, 3], { int: true, n, ver: 4 }, null), s3 = nums(p3).map(x => x[0]);
  check(s3.length >= 2 && s3.every(x => x === s3[0]), `同符号の加法になっていません：${strip(p3.q)}`);
  const p4 = makeProblem('A', 1, 4, null, [sd, 3], { int: true, n, ver: 4 }, null), s4 = nums(p4).map(x => x[0]);
  check(s4.includes('+') && s4.includes('−') && p4.at !== '0', `異符号の加法になっていません：${strip(p4.q)} ⇒ ${p4.at}`);
}
// 版3以前のコードでは、新しい型は出ない
check(!buildProblems({ ...baseState(), counts: { A: 40 }, ver: 3 }).some(p => p.slot.t >= 3), '版3のコードに版4の型が出ます');
check(buildProblems({ ...baseState(), counts: { A: 40 }, ver: 4 }).some(p => p.slot.t >= 3), '版4のコードに新しい型が出ません');

/* ---------- 4. 再現テスト（同じコードから同じプリントができるか） ----------
 *  印刷したプリントのコードから同じ問題を作り直せることが前提なので、
 *  問題の作り方を変えて結果が変わったら知らせる。意図した変更なら --update で基準を作り直す。
 */
section('同じコードで同じプリント（再現）');
const SNAP_FILE = path.join(__dirname, 'snapshot.json');
const SNAP_CODES = [
  '1TG1-A5.B5.C5.D5-00001', '2FG1-E3.F3.G3.H3.I3.J3-0ABCD', '3TS1-K4.L4.M4.N4.O4.P4.Q4.R4-1Z2Y3',
  'MFG1-A4.I4.N4.R4-ZZZZZ', '2TG1-A5_1N.S5.T5.U5.V5-0OW5E', 'MTG1-SA_F41101.V8_242301-2BLHF',
  '1TG1-A6*6_7.J4*2.K4*2.Q4*4-3KQ1A', '2TG1-W5.X5.Y5.Z5-7KQ2P', 'RTG1-A10X2.N32.R21X3-5A41Y',
  '2TG1-A5.B5.J5-7KQ2P-B', '3TS1-O4.P4.Q4-1Z2Y3-D~2.1',
  '1TG1-AK*7_4-2JPPC', '1TG2-AK*7_4-2JPPC', '1TG2-A5.B5.C5.D5-00001',
  'MTG2-A5.B5.C5.D5-J9084', 'MTG3-A5.B5.C5.D5-J9084', '2TG3-AK*6_G-3KQ1A',
  '1TG3-AA-4STEP', '1TG4-AA-4STEP', '1TG4-AK_AO-4STEP',
];
const snapNow = {};
for (const code of SNAP_CODES) {
  const st = { ...baseState(), ...fromCode(code) };
  snapNow[code] = buildProblems(st).map(p => `${p.u}${p.l}-${p.slot.t} ${strip(p.q)} ⇒ ${p.at}`);
}
// すべての単元 × レベル × 型 を 2問ずつ、作成ルールの版ごとに（版1はそのままの名前、版2以降は「 v2」などを付ける）
for (let ver = 1; ver <= RULE_VER; ver++) {
  for (const u of UNITS) for (const lv of [1, 2, 3]) for (let t = 0; t < u.types[lv].length; t++) {
    snapNow[`${u.id} LV${lv} ${u.types[lv][t]}${ver > 1 ? ' v' + ver : ''}`] = [true, false].flatMap(int => [1, 2].map(s => {
      const p = makeProblem(u.id, lv, t, null, [s, 99], { int, ver }, null);
      return `${strip(p.q)}${p.gk ? `【${p.gk}】` : ''} ⇒ ${p.at}`;
    }));
  }
}
if (UPDATE || !fs.existsSync(SNAP_FILE)) {
  fs.writeFileSync(SNAP_FILE, JSON.stringify(snapNow, null, 1) + '\n');
  console.log(`再現テストの基準を ${path.relative(ROOT, SNAP_FILE)} に書き出しました。`);
} else {
  const saved = JSON.parse(fs.readFileSync(SNAP_FILE, 'utf8'));
  for (const key of Object.keys(snapNow)) {
    const a = saved[key] || [], b = snapNow[key];
    check(a.length === b.length, `${key}: 問題数が ${a.length} → ${b.length} に変わりました`);
    for (let i = 0; i < Math.max(a.length, b.length); i++) {
      check(a[i] === b[i], `${key} の ${i + 1}問目: 「${a[i]}」→「${b[i]}」に変わりました`);
    }
  }
}

/* ---------- B4に2枚 ---------- */
section('B4に2枚');
{
  const show = (r) => r.map(x => x.key + x.two.map(p => p || '-').join('')).join(' ');
  const is = (sets, same, v, want) => { const got = show(b4Pairs(sets, same, v)); check(got === want, `ならべ方がちがいます：${got}（正しくは ${want}）`); };
  is([{ key: 'q', pages: ['1', '2', '3'] }, { key: 'a', pages: ['x'] }], false, 1, 'q12 q3- ax-');          // 問題と解答をまぜない
  is([{ key: 'q', pages: ['1', '2'] }, { key: 'a', pages: ['x', 'y'] }], true, 1, 'q1- q2- axy');   // 右は白紙の計算用紙（問題だけ）
  is([{ key: 'q', pages: ['A', 'B'] }], false, 2, 'qAB');                                                     // 1枚ずつの版は、となりにならべる
  is([{ key: 'q', pages: ['A1', 'A2', 'A3', 'B1', 'B2', 'B3'] }], false, 2, 'qA1A2 qA3- qB1B2 qB3-');       // 版のかわり目で分ける
  is([], false, 1, '');
  // PDF：相互参照表の位置に、その番号のものが本当にあるか
  const img = { w: 2, h: 3, data: new Uint8Array([255, 216, 0, 255, 217]) };
  const parts = []; const B = ctx.Blob; ctx.Blob = class { constructor(p) { parts.push(...p.map(x => Buffer.from(x))); } };
  b4Pdf([img, img, img], [[0, 1], [2, null], [0, 0]]); ctx.Blob = B;
  const pdf = Buffer.concat(parts).toString('latin1'), at = +pdf.match(/startxref\n(\d+)/)[1];
  check(pdf.slice(at, at + 4) === 'xref', 'PDFの表の位置がちがいます');
  const rows = pdf.slice(at).match(/\d{10} 00000 n /g);
  check(rows.length === 11, 'PDFの部品の数がちがいます：' + rows.length);
  rows.forEach((r, i) => check(pdf.startsWith(`${i + 1} 0 obj`, +r.slice(0, 10)), `PDFの部品${i + 1}の位置がちがいます`));
  check((pdf.match(/MediaBox \[0 0 1031\.81 728\.50\]/g) || []).length === 3, 'PDFの用紙がB4横ではありません');
}

/* ---------- 例題と解説の表示（確認用） ---------- */
if (SHOW) {
  console.log('\n===== 例題と解説 =====');
  for (const u of UNITS) {
    if (SHOW !== 'all' && SHOW.toUpperCase() !== u.id) continue;
    for (const lv of [1, 2, 3]) for (let t = 0; t < u.types[lv].length; t++) {
      const p = makeProblem(u.id, lv, t, null, [1, 2, 3], { int: true }, null);
      console.log(`\n${u.id} LV${lv} ${u.types[lv][t]}｜${strip(p.q)} ⇒ ${strip(p.a)}   [${p.at}]`);
      for (const s of p.steps || []) console.log('    ' + strip(s));
    }
  }
}

/* ---------- まとめ ---------- */
console.log('');
let failed = 0;
for (const r of results) {
  const mark = r.fails.length ? '✗' : '✓';
  console.log(`${mark} ${r.name}：${r.checks - r.fails.length} / ${r.checks}`);
  for (const f of r.fails.slice(0, 12)) console.log('    - ' + f);
  if (r.fails.length > 12) console.log(`    …ほか ${r.fails.length - 12} 件`);
  failed += r.fails.length;
}
console.log(failed ? `\n${failed} 件の失敗があります。` : '\nすべて成功しました。');
process.exit(failed ? 1 : 0);
