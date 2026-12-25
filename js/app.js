'use strict';
/* =========================================================
 *  画面・用紙レイアウト・コード・保存
 * ========================================================= */

/** 「画面で解く」（答え合わせ・学習の記録・苦手克服をふくむ）を使うか。
 *  塾の先生がプリントを作る用途に合わせて、いまは使わない。true にすると元にもどる */
const PRACTICE = false;

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const LV_DESC = {
  1: '基本：数が小さく、手順の少ない問題。授業の導入や確認に。',
  2: '標準：教科書の練習問題レベル。宿題や小テストに。',
  3: '発展：分数・小数・かっこ・応用形を含む問題。',
  L: 'LV1 と LV2 を半分ずつ出します。',
  H: 'LV2 と LV3 を半分ずつ出します。',
  J: 'LV1 と LV3 を半分ずつ出します。',
  M: 'LV1〜3 をまぜて出します（MIX。割合はそのつど変わります）。',
};
/** 計算スペース。b は基本の形（2列で1枚に10問） */
const SPACE = { b: { h: 44.4, rows: 5 }, d: { h: 14, rows: 15, drill: true }, s: { h: 21, rows: 10 }, m: { h: 37, rows: 6 }, l: { h: 55.5, rows: 4 } };

/* ---------- 状態 ---------- */
/** 小学の単元のまとまり（単元一覧の絞りこみに使う） */
const ELEM_GROUPS = [
  ['整数', ['0A', '0B', '0U']], ['小数', ['0C', '0D', '0T']], ['分数', ['0E', '0F', '0R']],
  ['式・くふう', ['0G', '0H', '0I', '0N', '0O']], ['筆算', ['0J', '0K', '0L']], ['数のしくみ', ['0M', '0P', '0Q', '0S']], ['図形', ['0V', '0W', '0X', '0Y']],
];
/** 単元一覧に出す単元（小学はまとまりで絞りこめる） */
const DEFAULT = {
  counts: {},
  level: '1', intOnly: true, order: 'G',
  cols: 2, space: 'b', paperSet: false, paperVer: 0, title: '計算プリント', ptitle: '', ptFor: [], keepTitle: false, meta: true, qr: true, gradeAns: false, remedy: null, expDetail: false, hint: 0, score: true, showAns: false,
  types: {}, cfgs: {}, terms: {}, tn: {},
  seed: 0, ver: RULE_VER, rerolls: {}, retry: null, variant: 0, variants: 1, step: null, stepN: null, stepTip: true,
  grade: 1, view: 'q', print: { q: true, a: true, e: false }, paper: 'a4', b4memo: false,
};
let state = load();
let problems = [];
/** 表示する版ごとの問題：[{ v, label, code, problems }] */
let sets = [];

function visibleUnits() {
  const us = UNITS.filter(u => u.g === state.grade).sort(byOrd);
  if (state.grade !== G_ELEM) return us;
  const groups = state.ugroup ? ELEM_GROUPS.filter(([k]) => k === state.ugroup) : ELEM_GROUPS;
  return groups.flatMap(([, ids]) => ids.map(id => UNIT_BY_ID[id]));
}
function load() {
  let s = {};
  try { s = JSON.parse(localStorage.getItem('kpm2-state') || '{}'); } catch (e) { /* ignore */ }
  const st = { ...structuredClone(DEFAULT), ...s };
  if (!st.seed) st.seed = newSeed();
  if (![0, 1, 2].includes(st.hint)) st.hint = 0;
  if (!(Number.isInteger(st.stepN) && st.stepN >= 1 && st.stepN <= MAX_TOTAL)) st.stepN = null;
  // 用紙は「2列で1枚に10問」が基本。前の版の設定は一度だけ基本に直し、ステップやセットが決めた用紙も持ちこさない（先生が選んだ形は残す）
  if (st.paperVer !== 1 || st.paperSet) Object.assign(st, { cols: 2, space: 'b', paperSet: false, paperVer: 1 });
  // 開いたときは、単元を何も選んでいない状態から始める（前回の選択・ステップ・類題は持ちこさない。用紙やレベルの設定は残す）
  // 共有リンク・保存したリンク（#c=…）で開いたときは、このあと applyHash がその選択を入れる
  Object.assign(st, { counts: {}, types: {}, cfgs: {}, terms: {}, tn: {}, retry: null, remedy: null, step: null, rerolls: {}, variant: 0, title: DEFAULT.title, ptitle: '', ptFor: [], showAns: false });
  for (const id of Object.keys(st.counts)) if (!UNIT_BY_ID[id]) delete st.counts[id];
  if (st.retry && st.retry.some(x => !UNIT_BY_ID[x.u])) st.retry = null;
  // 題名は入力しない（ステップ・おすすめセット・類題では自動でつく）。以前に入力した題名は戻す
  if (!st.step && !st.retry && !PRESETS.some(p => (p.title || p.name) === st.title)) st.title = DEFAULT.title;
  if (!['step', 'unit', 'quick'].includes(st.mode)) st.mode = st.step ? 'step' : 'unit';
  if (!ELEM_GROUPS.some(([k]) => k === st.ugroup)) st.ugroup = '';
  if (st.step) st.step = st.step.k ? stepFromRef(`${st.step.k}.${st.step.s}`) : stepFromRef(`${st.step.t}.${st.step.s}`, st.ver);
  return st;
}
function save() { try { localStorage.setItem('kpm2-state', JSON.stringify(state)); } catch (e) { /* ignore */ } }
function newSeed() { return 1 + Math.floor(Math.random() * (36 ** 5 - 2)); }

const visibleLevels = () => levelsOf(state.level);
/** 学年の表示：6 は小学校 */
const gradeName = (g) => (g === G_ELEM ? '小学' : '中' + g);

/* ---------- 用紙の描画 ---------- */
const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function metaText(problems) {
  const us = [...new Set(problems.map(p => p.u))].map(id => UNIT_BY_ID[id]);
  const grades = [...new Set(us.map(u => u.g || u.gl).filter(Boolean))].sort((a, b) => (a % G_ELEM) - (b % G_ELEM)).map(gradeName).join('・');
  const lvs = [...new Set(problems.map(p => p.l))].sort();
  const lvText = state.retry ? (state.remedy ? '対策' : '類題') : levelName(state.level);
  const names = us.length <= 3 ? us.map(u => u.name).join('・') : `${us.length}単元`;
  // 対策プリントは、下の学年にもどる問題が入ることがあるので、学年は書かない
  return `${state.retry && state.remedy ? '' : `${grades || '—'}　`}${lvText}${lvs.length > 1 && !state.retry && state.level === 'M' ? `（LV${lvs[0]}〜${lvs[lvs.length - 1]}）` : ''}　${names}　全${problems.length}問`;
}
/** 採点用のQR：スマホのカメラで読むと、このプリントの採点画面が開く。手元（localhost など）で作ったときも、公開しているページを開く */
const QR_BASE = location.protocol === 'https:' ? location.origin + location.pathname.replace(/index\.html$/, '') : 'https://sk8eralpha0-wq.github.io/keisan-print-maker/';
const qrCache = new Map();
function qrFor(code) {
  if (!qrCache.has(code)) { if (qrCache.size > 60) qrCache.clear(); qrCache.set(code, qrSvg(QR_BASE + '#g=' + code)); }
  const svg = qrCache.get(code);
  return svg ? `<div class="qr">${svg}</div>` : '';
}
function header(kind, S) {
  // 題名は印刷しない。解答・解説と A/B版の印、学年・レベル・単元の行だけ
  const { problems, code } = S;
  const isQ = kind === 'q';
  const right = isQ && state.score ? `<div class="score">/ ${problems.length}</div>` : '<div></div>';
  const fields = isQ
    ? `<div class="sh-fields">
         <div class="f">日付 <span class="u" style="width:9mm"></span>月<span class="u" style="width:9mm"></span>日</div>
         <div class="f">名前 <span class="u" style="width:48mm"></span></div>
       </div>`
    : `<div class="sh-fields"><div class="fcode">コード ${code}</div></div>`;
  const marks = ({ q: '<span class="kind ansmark">答え入り</span>', a: '<span class="kind">解答</span>', e: '<span class="kind">解説</span>' }[kind]) + (S.label ? `<span class="vlabel">${S.label}</span>` : '');
  // 題名（先生が入れたときだけ）。学年・レベルを出さない設定なら問題数だけ
  const ttl = state.ptitle ? `<span class="ptitle">${esc(state.ptitle)}</span>` : '';
  const meta = state.meta !== false ? metaText(problems) : `全${problems.length}問`;
  const qr = isQ && state.qr !== false ? qrFor(code) : '';
  return `<div class="sh${qr ? ' hasqr' : ''}">${qr}
      <div class="sh-top"><div class="sh-meta">${marks}${ttl}<span class="mtext">${meta}</span></div>${right}</div>${fields}
    </div>`;
}
function footer(S, page, pages) {
  return `<div class="sf"><span>コード：${S.code}</span><span>${page} / ${pages}</span></div>`;
}
function wrapPage(inner) { return `<div class="page-wrap"><div class="page">${inner}</div></div>`; }
function chunk(arr, n) { const out = []; for (let i = 0; i < arr.length; i += n) out.push(arr.slice(i, i + n)); return out.length ? out : [[]]; }

/** ステップ学習の「ポイント」と例題（問題用紙の1枚目の上） */
function stepBox() {
  if (state.retry && state.remedy && state.stepTip) { // 対策プリント：まちがえた型のポイント
    const tips = state.remedy.tips.map(r => stepFromRef(r)).filter(Boolean).map(x => STEPS[x.t].steps[x.s].tip);
    return tips.length ? `<div class="stepbox sb-tips"><div class="sb-row"><span class="sb-k">ポイント</span><span>${tips.map(t => `<span class="tipl">${esc(t)}</span>`).join('')}</span></div></div>` : '';
  }
  if (!state.step || !state.stepTip || state.retry) return '';
  const T = STEPS[state.step.t], s = T && T.steps[state.step.s];
  if (!s) return '';
  const ex = stepExample(state.step.t, state.step.s);
  return `<div class="stepbox${ex.fig ? ' sb-fig' : ''}${ex.wp ? ' sb-word' : ''}${ex.wf ? ' sb-wf' : ''}${ex.geo ? ' sb-word sb-geo' : ''}${ex.pr ? ' sb-pr' : ''}${ex.wd ? ' sb-wd' : ''}">${ex.wf ? `<div class="sbf">${ex.wf}</div>` : ''}${ex.fig ? `<span class="gfa">${ex.fig}</span>` : ''}
      <div class="sb-row"><span class="sb-k">ポイント</span><span>${esc(s.tip)}</span></div>
      <div class="sb-row"><span class="sb-k">例</span>${ex.steps.every(x => x.startsWith(op('=')))
        ? `<span class="sb-ex">${ex.q}${ex.steps.join('')}${op('=')}${ex.a}</span>` // ＝ でつながる計算は1行で
        : `<span class="sb-ex sb-flow">${[ex.q, ...ex.steps].map(x => `<span>${x}</span>`).join('')}<span class="sb-ans"><b>答</b>${ex.a}</span></span>`}</div>
    </div>`;
}
/** ドリルの答えの（　）の幅（mm）。答えの長さに合わせて広げる（連立方程式・√・分数など）。赤字の答えを出しても出さなくても同じ幅 */
function dboxW(p) {
  const n = String(p.a).replace(/<[^>]+>/g, '').replace(/\s+/g, '').length;
  return Math.min(70, Math.max(15, Math.round(n * 2.7 + 4)));
}
/** 用紙の1問の高さと行数。ドリル（答えだけ）で連立方程式など2行の問題があるときは、行を高くして行数を減らす */
/** 計算スペース「おまかせ」：問題の重さで決める（連立方程式・筆算は広い、途中式が多いほど広く） */
function autoSpace(problems) {
  if (!problems.length) return 'm';
  if (problems.some(p => /class="(sys|hs)/.test(p.q))) return 'l';
  // 途中式の数＋方程式・因数分解など、書いて考える単元の重み
  const W = { I: 1.5, F: 1.5, R: 1.5, M: 1, P: 1 };
  const avg = problems.reduce((s, p) => s + (p.steps || []).filter(x => !isDetailStep(x)).length + (W[p.u] || 0), 0) / problems.length;
  return avg <= 1.6 ? 's' : avg <= 3.5 ? 'm' : 'l';
}
function spaceFor(problems) {
  let key = state.space === 'a' ? autoSpace(problems) : state.space;
  // わり算の筆算は縦に長いので、基本の形でも1枚8問（広い）にする
  const hsd = problems.some(p => /class="hs[^"]*\bhsd\b/.test(p.q));
  if (key === 'b' && hsd) key = 'l';
  // グラフのある問題は、図の大きさがいるので「基本」（1枚10問）より せまくしない
  const gfig = problems.some(p => p.fig !== undefined);
  const wp = problems.some(p => p.wp || p.geo || p.nl); // 文章題・図形も、図と式を書く場所がいる
  if ((gfig || wp) && ['d', 's', 'm'].includes(key)) key = 'b';
  const sp = { ...SPACE[key], key, hsd, gfig, wp, auto: state.space === 'a' };
  // 文章題のヒントを入れるときは、書く場所がせまくならないように問題を減らす（考え方＝4段、穴うめか、文の中に図があるとき＝3段）
  const hn = hintOn(problems), hr = hn === 2 || problems.some(p => p.hint && /class="nline f(gr|mv|ov)/.test(p.q)) ? { h: 74, rows: 3 } : { h: 55.5, rows: 4 };
  if (hn && sp.rows > hr.rows && !problems.some(p => p.wr || p.pf || p.cx)) return { ...sp, ...hr, hn };
  // 証明は、□に手で書ける大きさと、8行ほど書く場所がいるので、1枚6問（3段）にする
  if (problems.some(p => p.wr || p.pf || p.cx)) return { ...sp, h: 74, rows: 3, wr: true };
  if (!sp.drill || !problems.some(p => String(p.q).includes('class="sys"'))) return sp;
  return { ...sp, h: 19, rows: Math.floor(sp.rows * sp.h / 19) };
}
/** 例題の枠の実際の高さ（mm） */
function boxHeight(html) {
  const el = document.createElement('div');
  el.className = 'page measure';
  el.style.cssText = 'position:absolute;left:-10000px;top:0;visibility:hidden;transform:none;height:auto';
  el.innerHTML = html + '<div style="height:100mm"></div>';
  document.body.appendChild(el);
  const h = el.firstElementChild.getBoundingClientRect().height / el.lastElementChild.getBoundingClientRect().height * 100;
  el.remove();
  return h;
}
/** 文章題のヒント（state.hint：1＝考え方、2＝考え方と式の穴うめ）。穴には、赤字で答えを出したときだけ式が入る */
const hintOn = (ps) => (state.hint && ps.some(p => p.hint) ? state.hint : 0);
function hintH(p) {
  const h = p.hint, lv = state.hint; if (!h || !lv) return '';
  const qs = lv === 2 ? h.qs.map(([l, b, open]) => `<span class="hq">${l}${open ? `　${open}` : `（<span class="hb"><span>${b}</span></span>）`}</span>`).join('') : '';
  return `<div class="phint"><div><b>ヒント</b>${h.tip}</div>${h.def && (lv === 2 || h.need) ? `<div><b>文字</b>${h.def}</div>` : ''}${qs ? `<div class="hqs">${qs}</div>` : ''}</div>`;
}
/** 文章題の答えにそえる方程式（まる付けのときに、式も見られるように） */
const eqnH = (p) => (p.eqn ? `<span class="weq">（式）${p.eqn}</span>` : '');
function renderQuestions(S) {
  const { problems } = S;
  const sp = spaceFor(problems), cols = +state.cols;
  const per = sp.rows * cols;
  // 例題の枠のぶん、1枚目は行を減らす
  const box = stepBox();
  // 問題を並べられる高さは約243mm。例題の枠（約21mm、途中式が → でつながる形は約30mm）が入りきらないときだけ、1枚目の行を減らす
  const boxH = box ? (box.includes('sb-fig') || box.includes('sb-tips') || sp.hn ? boxHeight(box) + 3 : box.includes('sb-flow') ? 30 : 21) : 0;
  // 基本の形では、例題の枠があっても10問のまま1枚に入れる（行の高さを少しつめる）
  const fit = box && sp.key === 'b' && !sp.hn ? Math.min(sp.h, (236 - boxHeight(box)) / sp.rows) : sp.h;
  const cut = box && (sp.key !== 'b' || sp.hn) ? Math.max(0, Math.ceil((sp.rows * sp.h + boxH - 243) / sp.h)) * cols : 0;
  const pages = cut && problems.length > per - cut ? [problems.slice(0, per - cut), ...chunk(problems.slice(per - cut), per)] : chunk(problems, per);
  return pages.map((ps, pi) => {
    let prev = '';
    // ドリル：指示文が全部同じなら上にまとめ、各問は「式 ＝（答え）」だけにする
    const compact = sp.drill || sp.key === 's' || (sp.key === 'l' && sp.hsd); // せまい・答えだけでは、同じ指示文を上に1回だけ書く
    // 指示文がひと続きのまとまり（4つまで）なら「(1)〜(14) は計算しなさい。」のように上にまとめて書く
    const runs = [];
    for (const p of problems) { const last = runs[runs.length - 1]; if (last && last.ins === p.ins) last.to = p.n; else runs.push({ ins: p.ins, from: p.n, to: p.n }); }
    const oneIns = compact && runs.length <= 4 && runs.every(x => x.ins);
    const insLead = !oneIns ? '' : runs.length === 1 ? runs[0].ins.replace(/<[^>]+>/g, '') + '　'
      : runs.map(x => `(${x.from})${x.to > x.from ? `〜(${x.to})` : ''} は${x.ins.replace(/<[^>]+>/g, '')}`).join('') + '　';
    const cells = ps.map((p, k) => {
      // 1列：直前と同じ指示文は省略／2列：各問に表示
      const showIns = !oneIns && (compact ? p.ins !== prev || k === 0 : cols === 2 || p.ins !== prev || k === 0);
      prev = p.ins;
      if (sp.drill) return `<div class="prob drill" data-i="${p.n - 1}" data-v="${S.v}">
          <div class="pnum">(${p.n})</div>
          <div class="pbody">${showIns && p.ins ? `<div class="pins">${p.ins}</div>` : ''}<div class="drow"><div class="pq">${p.q}</div><span class="dbox" style="--bw:${dboxW(p)}mm"><span class="pans">${p.a}</span></span></div></div>
          <button class="reroll no-print" title="この問題だけ作り直す" aria-label="${p.n}番を作り直す">↻</button>
        </div>`;
      if (p.pf || p.wr) return `<div class="prob hasp" data-i="${p.n - 1}" data-v="${S.v}">
          <div class="pnum">(${p.n})</div>
          <div class="pbody"><div class="pq">${p.q}</div>${p.pf ? `<div class="ppf"><div class="pfg">${p.wf}</div>${p.pf}</div>` : `<div class="pwr"><div class="pfg">${p.wf}</div><div class="pln">${'<i></i>'.repeat(9)}</div><div class="pans">${p.a}</div></div>`}</div>
          <button class="reroll no-print" title="この問題だけ作り直す" aria-label="${p.n}番を作り直す">↻</button>
        </div>`;
      return `<div class="prob${p.fig !== undefined ? ' hasg' : ''}${p.wp ? ' hasw' : ''}${p.wf ? ' hasf' : ''}${p.geo ? ' hasm' : ''}${p.wd ? ' haswd' : ''}" data-i="${p.n - 1}" data-v="${S.v}">
          <div class="pnum">(${p.n})</div>
          <div class="pbody">${showIns && p.ins ? `<div class="pins">${p.ins}</div>` : ''}<div class="pq">${p.q}</div>${hintH(p)}<div class="pans">${p.a}${eqnH(p)}</div>${p.wf ? `<div class="wfig">${p.wf}</div>` : ''}</div>
          <button class="reroll no-print" title="この問題だけ作り直す" aria-label="${p.n}番を作り直す">↻</button>
        </div>`;
    }).join('');
    // 行が余るページは、1問の高さを少し広げる（最大1.25倍。計算を書くスペースを増やす）
    const rowsUsed = Math.ceil(ps.length / cols), rowsAvail = sp.rows - (pi === 0 ? cut / cols : 0);
    // おまかせのときは、問題が少なければ用紙いっぱいまで広げる（最大2倍）
    const rowh = !sp.drill && rowsUsed < rowsAvail ? Math.min((sp.hn && box && pi === 0 ? Math.min(sp.h * rowsAvail, 236 - boxH) : sp.h * rowsAvail) / rowsUsed, sp.h * (sp.auto ? 2 : 1.25)) : pi === 0 ? (sp.hn && cut ? Math.min((236 - boxH) / rowsUsed, sp.h * 1.25) : fit) : sp.h; // ヒントがあるときは縮めず、1枚目の段を減らす
    const lead = pi === 0 ? box + `<p class="sh-lead">${insLead}${sp.drill ? '答えを（　）に書きましょう。' : problems.some(p => p.cx) ? '作図は、コンパスと定規を使います。かいた線は消さずに残しておきましょう。' : problems.some(p => p.draw) ? 'グラフは、通る点をはっきりとって、直線は定規でかきましょう。' : problems.every(p => p.wp) ? 'わからない数を文字で表して、方程式をつくりましょう。' : problems.every(p => p.pf || p.wr) ? (problems.some(p => p.wr) ? '図に、等しい辺や角の印をつけてから書きましょう。' : '□にあてはまる辺・角・ことばを書いて、証明を完成させましょう。') : problems.every(p => p.form === 'pf') ? '図をよく見て答えましょう。' : problems.every(p => p.gr) ? '求め方も書きましょう。' : '途中の式も書きましょう。'}${problems.some(p => p.u === '2F' && !/通り/.test(p.a)) ? 'どの場合が起こることも、同様に確からしいとします。' : ''}${problems.some(p => !p.gr && /<i>/.test(p.q)) ? '文字を含む分母・除数は0でないものとします。' : ''}</p>` : '';
    return wrapPage(header('q', S) + lead +
      `<div class="grid ${cols === 2 ? 'c2' : ''} ${compact ? 'compact' : ''}${sp.gfig && rowh < 42 ? ' tight' : ''}" style="--cols:${cols};--rowh:${rowh.toFixed(1)}mm">${cells}</div>` +
      footer(S, pi + 1, pages.length));
  }).join('');
}
function renderAnswers(S) {
  const { problems } = S;
  // かく問題の答えは図も出すので、1枚に15問まで
  const draw = problems.some(p => p.draw), per = draw || problems.some(p => p.wr || /class="gfa bxa/.test(p.a)) ? 15 : 42;
  const pages = chunk(problems, per);
  return pages.map((ps, pi) => {
    const rows = Math.max(1, Math.ceil(ps.length / 3));
    const cells = ps.map(p => `<div class="arow${p.draw ? ' adraw' : ''}"><div class="pnum">(${p.n})</div><div class="av">${p.a}${eqnH(p)}${p.draw ? `<span class="gfa">${p.fig}</span>` : ''}</div></div>`).join('');
    return wrapPage(header('a', S) + `<div class="agrid" style="grid-template-rows:repeat(${rows}, auto)">${cells}</div>` + footer(S, pi + 1, pages.length));
  }).join('');
}
/** くわしい解説で、操作のそばに出す「なぜそうするか」（左の言葉で見分ける。1問に同じものは1回だけ） */
const WHY = [
  [/移項して/, '移項：項を等号の反対側へ移すと、符号（＋と−）が変わります'],
  [/^両辺を.+でわって/, '等式は、両辺を同じ数や式（0でないもの）でわっても成り立ちます'],
  [/^(①の)?両辺に.+をかけて/, '等式は、両辺に同じ数をかけても成り立ちます。分母や小数をなくすとき、係数をそろえるときに使います'],
  [/^(かっこをはずして|分配法則で)/, 'a(b＋c)＝ab＋ac。かっこの前が − のときは、かっこの中の符号がすべて変わります'],
  [/^外側の積＝内側の積より/, 'a：b＝c：d ならば ad＝bc'],
  [/^同類項を集めて/, '文字の部分が同じ項（同類項）どうしをまとめます。数の項は数の項どうし'],
  [/^通分して/, '分母がちがうと、たしたりひいたりできません。分母をそろえてから分子を計算します'],
  [/^約分して/, '分母と分子を同じ数でわって、それ以上われない形にします'],
  [/^わる(数|式)の逆数をかけて/, '÷□ は ×（□の逆数）になおせます。わり算はかけ算にすると計算しやすくなります'],
  [/^代入して/, '文字に数をあてはめます。負の数を入れるときは、かっこをつけます'],
  [/^係数と文字に分けて/, '数どうし、文字どうしを、それぞれ計算します'],
  [/^共通因数/, 'すべての項にふくまれている数や文字を、かっこの外に出します'],
  [/^左辺を因数分解して/, 'AB＝0 ならば A＝0 または B＝0。かけて0になるのは、どちらかが0のときです'],
  [/^解の公式より/, 'ax²＋bx＋c＝0 の解は x＝(−b±√(b²−4ac))÷2a'],
  [/^平方根を考えて/, 'x²＝k ならば x＝±√k（＋と−の2つあります）'],
  [/^根号の中を簡単にして/, '√ の中の 2乗の因数は、外に出せます（√(a²b)＝a√b）'],
  [/^分母と分子に.+をかけて/, '分母に √ がない形にします（分母の有理化）'],
  [/^積が .+になる2数は/, '(x＋a)(x＋b)＝x²＋(a＋b)x＋ab。和が x の係数、積が数の項になる2数を見つけます'],
  [/^①を②に代入して/, '代入法：一方の式を他方に入れて、文字を1つ消します'],
  [/^\(a.*＝/, '乗法の公式（展開の公式）を、そのまま当てはめます'],
  [/^a².*＝\(/, '因数分解の公式を、そのまま当てはめます（展開の公式の逆）'],
  [/^小数を分数になおして/, '小数と分数がまざるときは、分数にそろえると正確に計算できます'],
];
/** 解説1問分：左の列に「何をしたか」、右の列に式をそろえて書く。くわしい解説では途中の式と理由も出す */
function explainItem(p) {
  const detail = state.expDetail;
  const row = (l, m, cls = '') => `<div class="el">${l}</div><div class="em ${cls}">${m}</div>`;
  const used = new Set();
  let prevDt = false;
  const steps = (p.wr ? p.steps.slice(0, 1) : p.steps || []).map(s => { // 証明を書く問題は、答えがそのまま解説になる
    if (s.startsWith('<i class="dh"></i>')) return detail ? `<div class="ewhy ehint">${s.slice(18)}</div>` : '';
    const isDt = s.startsWith('<i class="dt"></i>');
    if (isDt && !detail) return '';
    if (isDt) s = s.slice(18);
    const [l, body] = splitLbl(s);
    let why = '';
    const afterDt = prevDt; prevDt = isDt;
    if (detail && l && !isDt && !afterDt) { // 直前の途中の式に理由を書いたときは、くり返さない
      const w = WHY.find(([re]) => re.test(l.replace(/<[^>]+>/g, '')));
      if (w && !used.has(w[1])) { used.add(w[1]); why = `<div class="ewhy">${w[1]}</div>`; }
    }
    if (isDt && !body) return `<div class="ewhy edtn">${l}</div>`; // 式のない説明は、幅いっぱいに
    return row(l, body, isDt ? 'edt' : '') + why;
  }).join('');
  return `<div class="eitem"><div class="ehead"><span class="pnum">(${p.n})</span><span class="eins">${p.ins}</span></div>` +
    `<div class="ew">${row('', p.qe || p.q, 'eqq')}${p.wf ? `<div class="ewf${p.geo ? ' ewm' : ''}${p.wd ? ' ewd' : ''}">${p.wf}</div>` : ''}${p.fig !== undefined ? row('', `<span class="gfa">${p.fig}</span>`) : ''}${steps}${row('<b>答</b>', p.a, 'ea')}</div></div>`;
}
function renderExplain(S) {
  const { problems } = S;
  const items = problems.map(explainItem);
  // 実際の大きさを測って、2列に入らない問題は1行全体を使い、ページに詰める
  const box = document.createElement('div');
  box.className = 'page measure';
  box.style.cssText = 'position:absolute;left:-10000px;top:0;visibility:hidden;transform:none;height:auto';
  box.innerHTML = `<div class="elist">${items.join('')}</div><div id="mmProbe" style="height:100mm"></div>`;
  document.body.appendChild(box);
  const els = [...box.querySelectorAll('.eitem')];
  const wide = els.map(el => el.scrollWidth > el.clientWidth + 1);
  els.forEach((el, k) => { if (wide[k]) el.classList.add('wide'); el.style.alignSelf = 'start'; });
  const heights = els.map(el => el.getBoundingClientRect().height);
  const mm = box.querySelector('#mmProbe').getBoundingClientRect().height / 100;
  box.remove();
  const CAP = 240 * mm;
  const pages = [[]]; let used = 0;
  for (let k = 0; k < items.length;) {
    const pair = !wide[k] && k + 1 < items.length && !wide[k + 1];
    const idx = pair ? [k, k + 1] : [k];
    const h = Math.max(...idx.map(x => heights[x]));
    if (used + h > CAP && pages[pages.length - 1].length) { pages.push([]); used = 0; }
    for (const x of idx) pages[pages.length - 1].push(items[x].replace('class="eitem"', `class="eitem${wide[x] ? ' wide' : ''}"`));
    used += h; k += idx.length;
  }
  return pages.map((ps, pi) => wrapPage(header('e', S) + `<div class="elist">${ps.join('')}</div>` + footer(S, pi + 1, pages.length))).join('');
}

function renderSheets() {
  // A/B版：再練習プリント以外で、選んだ数だけ版を作る（同じ型の並びで数だけちがう）
  const base = state.variant || 0, n = state.retry ? 1 : Math.min(state.variants || 1, VLETTERS.length - base);
  sets = [...Array(n)].map((_, k) => {
    const v = base + k;
    return { v, label: n > 1 || v > 0 ? VLETTERS[v] + '版' : '', code: toCode(state, v), problems: buildProblems(state, v) };
  });
  problems = sets[0].problems;
  const code = toCode(state);
  if (practice.code !== code) { practice = { code, inputs: {}, res: {}, rec: {} }; savePractice(); }
  const empty = !problems.length;
  document.body.classList.toggle('is-empty', empty);
  const q = empty ? emptyHTML() : sets.map(renderQuestions).join(''), a = empty ? '' : sets.map(renderAnswers).join(''), e = empty ? '' : sets.map(renderExplain).join('');
  $('#sets').innerHTML =
    `<div class="set" data-set="q">${q}</div><div class="set" data-set="a">${a}</div><div class="set" data-set="e">${e}</div>` +
    (PRACTICE ? `<div class="set" data-set="p">${renderPractice()}</div>` : '');
  if (PRACTICE) updateScore();
  applyViewAndPrint();
  fitPages();
  const cnt = (k) => $(`.set[data-set="${k}"]`).querySelectorAll('.page').length;
  $('#cntQ').textContent = cnt('q') + '枚';
  $('#cntA').textContent = cnt('a') + '枚';
  $('#cntE').textContent = cnt('e') + '枚';
  if (PRACTICE) $('#cntP').textContent = problems.length + '問';
  $('#mTotal').textContent = problems.length;
  $('#mGo').disabled = $('#mPrint').disabled = !problems.length; mGoLabel();
  $('#codeText').textContent = toCode(state);
  const sp = spaceFor(problems), per = sp.rows * state.cols;
  const sheets = Math.ceil(Math.max(problems.length, 1) / per);
  const autoName = { b: '基本', s: 'せまい', m: 'ふつう', l: '広い' }[sp.key];
  $('#pageInfo').textContent = `${sp.hn ? `文章題のヒントを入れるので、1枚${per}問にしています。` : ''}${sp.auto && problems.length ? `おまかせで「${autoName}」にしています。` : ''}${['d', 's', 'm'].includes(state.space) && sp.gfig ? 'グラフの図を入れるので、「基本」の広さにしています。' : ''}${['d', 's', 'm'].includes(state.space) && sp.wp && !sp.gfig ? '文章題・図形の問題は、図と式を書く場所がいるので、「基本」の広さにしています。' : ''}${state.space === 'b' && sp.hsd ? 'わり算の筆算は書く行が多いので、1枚8問にしています。' : ''}${sp.wr ? '証明の問題は、書く行が多いので、1枚6問にしています。' : ''}問題用紙は1枚に${per}問まで入ります（いまは ${sets.length > 1 ? `${sets.length}種類 × ${sheets}枚` : `${sheets}枚`}）。`;
  $('#codeText').closest('.code-chip').classList.toggle('multi', sets.length > 1);
  $('#retryBanner').hidden = !state.retry;
  if (state.retry) {
    $('#retryInfo').textContent = `${problems.length}問`;
    $('#retryKind').textContent = state.remedy ? '対策プリント' : state.title === '苦手克服プリント' ? '苦手な型だけのプリント' : '類題プリント';
    $('#retryNote').textContent = (state.remedy && state.remedy.note) || '';
    $('#btnBackGrade').hidden = !(state.remedy && state.remedy.from);
  }
  history.replaceState(null, '', '#' + shareHash());
}
/** 単元を選んでいないときの案内 */
function emptyHTML() {
  const card = (go, icon, h, p) => `<button class="go-card" data-go="${go}"><span class="go-icon" aria-hidden="true">${icon}</span><b>${h}</b><small>${p}</small></button>`;
  return `<div class="empty">
      <h3>どんなプリントを作りますか？</h3>
      <div class="go-cards">
        ${card('step', '🪜', '苦手なところから練習する', 'ステップ学習で、基礎から少しずつ')}
        ${card('unit', '🧩', '問題を組み合わせる', '単元・型・問題数を自由に決める')}
        ${card('quick', '⚡', 'すぐにプリントを作る', 'おすすめセット・お気に入りから')}
        ${card('grade', '✓', '採点して対策プリントを作る', 'まちがえた問題に合わせて、自動で選びます')}
      </div>
      <p class="mini">選ぶと、ここにプリントが表示されます。<b>印刷</b> で印刷できます。</p>
    </div>`;
}
function applyViewAndPrint() {
  if (!PRACTICE && state.view === 'p') state.view = 'q';
  $$('.set').forEach(el => {
    el.classList.toggle('view', el.dataset.set === state.view);
    el.classList.toggle('print', !!state.print[el.dataset.set]);
  });
  $$('.page').forEach(p => p.classList.remove('lastp'));
  const pr = $$('.set.print .page');
  if (pr.length) pr[pr.length - 1].classList.add('lastp');
  document.body.classList.toggle('show-ans', !!state.showAns);
  document.body.classList.toggle('view-p', state.view === 'p');
  document.body.classList.toggle('view-e', state.view === 'e');
  $('#hintSel').hidden = state.view !== 'q' || !problems.some(p => p.hint);
  $$('#optHint button').forEach(b => { const on = +b.dataset.v === state.hint; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
}
function fitPages() {
  const pv = $('#preview');
  const avail = pv.clientWidth - (window.innerWidth <= 900 ? 20 : 40);
  const pageW = 210 * 96 / 25.4;
  const s = Math.min(1, Math.max(0.3, avail / pageW));
  document.documentElement.style.setProperty('--s', s.toFixed(4));
}

/* ---------- 左パネル ---------- */
const exampleCache = new Map();
const expanded = new Set();
function exampleOf(u) {
  const vl = visibleLevels(); let lv = state.level === 'M' ? 2 : vl[0];
  if (vl.length > 1 && !enabledTypes(state, u, lv).length) lv = vl.find(l => enabledTypes(state, u, l).length) || lv;
  const ts = enabledTypes(state, u, lv), t = ts.length ? ts[0] : 0, cfg = cfgOf(state, u);
  const tl = termList(state, u), n = tl ? tl[tl.length - 1] : 0;
  const key = `${u.id}${lv}${t}${state.intOnly}${cfg ? encodeCfg(u, cfg) : ''}n${n}`;
  if (!exampleCache.has(key)) { const p = makeProblem(u.id, lv, t, cfg, [4242, u.idx], { int: state.intOnly, n }); exampleCache.set(key, p.qe || p.q); } // 筆算は1行の式で
  return exampleCache.get(key);
}
/** 新しく選んだ単元の問題数。最初の1つは1枚ぶんの10問、2つ目からは n 問 */
const firstN = (n) => (total() ? n : 10);
function total() { return UNITS.reduce((s, u) => s + (state.counts[u.id] || 0), 0); }
function typeChips(u) {
  const lvs = visibleLevels();
  const m = maskOf(state, u);
  return lvs.map(lv => {
    return `<div class="trow">${lvs.length > 1 ? `<span class="tlv">LV${lv}</span>` : ''}<div class="chips">` +
      u.types[lv].map((name, t) => `<button class="chip ${(m >> typeBit(u, lv, t)) & 1 ? 'on' : ''}" data-act="type" data-bit="${typeBit(u, lv, t)}" data-lv="${lv}">${esc(name)}</button>`).join('') +
      '</div></div>';
  }).join('');
}
/** 型ごとの問題数を決める欄 */
function typeCounts(u) {
  const lvs = visibleLevels(), m = state.tn[u.id] || {};
  return lvs.map(lv => `<div class="tnl">${lvs.length > 1 ? `<span class="tlv">LV${lv}</span>` : ''}` + u.types[lv].map((name, t) => {
    const k = `${lv}-${t}`, n = m[k] || 0;
    return `<div class="tnr ${n ? 'on' : ''}"><span>${esc(name)}</span><div class="stepper sm"><button data-act="tnd" data-k="${k}" aria-label="${esc(name)}を1問減らす" ${n ? '' : 'disabled'}>−</button><input class="cnt tcnt" type="number" min="0" max="${MAX_TOTAL}" value="${n}" inputmode="numeric" data-k="${k}" aria-label="${esc(name)}の問題数"><button data-act="tni" data-k="${k}" aria-label="${esc(name)}を1問増やす">＋</button></div></div>`;
  }).join('') + '</div>').join('');
}
function termChips(u) {
  const T = u.terms, m = (state.terms[u.id] || 0) & termMaskFull(u);
  const chips = [];
  for (let k = T.min; k <= T.max; k++) chips.push(`<button class="chip ${(m >> (k - T.min)) & 1 ? 'on' : ''}" data-act="term" data-k="${k}">${k}${T.unit}</button>`);
  return `<div class="trow terms"><span class="tlbl">${T.label}</span><div class="chips">${chips.join('')}</div></div>
    <p class="tnote">${m ? '複数選ぶと混ぜて出題します。' : T.note}</p>`;
}
function drillOpts(u) {
  const c = cfgOf(state, u);
  return u.opts.map(o => {
    let ctl;
    if (o.kind === 'multi') ctl = `<div class="chips">${o.choices.map((ch, b) => `<button class="chip ${(optMask(c, o) >> b) & 1 ? 'on' : ''}" data-act="optm" data-key="${o.key}" data-b="${b}">${ch}</button>`).join('')}</div>`;
    else if (o.kind === 'range') ctl = `<div class="stepper sm"><button data-act="optr" data-key="${o.key}" data-d="-1" aria-label="${o.label}を減らす">−</button><b>${c[o.key]}</b><button data-act="optr" data-key="${o.key}" data-d="1" aria-label="${o.label}を増やす">＋</button></div>`;
    else ctl = `<div class="chips"><button class="chip ${c[o.key] ? 'on' : ''}" data-act="optb" data-key="${o.key}">${c[o.key] ? 'あり' : 'なし'}</button></div>`;
    return `<div class="orow"><span class="olbl" ${o.hint ? `title="${esc(o.hint)}"` : ''}>${o.label}${o.hint ? `<small>${o.hint}</small>` : ''}</span>${ctl}</div>`;
  }).join('');
}
function unitItem(u) {
  const n = state.counts[u.id] || 0;
  const open = expanded.has(u.id);
  let tbtn = '', body = '';
  if (u.drill) {
    tbtn = `<button class="tbtn ${open ? 'open' : ''}" data-act="exp" aria-expanded="${open}">条件を選ぶ</button>`;
    if (open) body = `<div class="uopts"><p class="udesc">${u.desc}</p>${drillOpts(u)}</div>`;
  } else {
    const lvs = visibleLevels();
    const all = lvs.reduce((s, l) => s + u.types[l].length, 0), on = lvs.reduce((s, l) => s + enabledTypes(state, u, l).length, 0);
    const tl = u.terms ? termList(state, u) : null;
    const byN = !!(state.tn && state.tn[u.id]);
    if (all > 1 || u.terms) {
      const tlab = tl ? `${tl.length > 2 ? `${tl[0]}〜${tl[tl.length - 1]}` : tl.join('・')}${u.terms.unit}` : '';
      const lab = [byN ? '型ごとに指定' : on < all ? `型 ${on}/${all}` : '', tlab].filter(Boolean).join('・') || (u.terms ? '型・数を選ぶ' : '型を選ぶ');
      tbtn = `<button class="tbtn ${open ? 'open' : ''} ${byN || on < all || tl ? 'part' : ''}" data-act="exp" aria-expanded="${open}" title="出す問題の型${u.terms ? 'や数の個数' : ''}をしぼったり、型ごとの問題数を決めたりします">${lab}</button>`;
      const tnote = on === all ? '押した型だけにしぼります（続けて押すと、型を足せます）' : `${on}種類の型から出します`;
      const how = all > 1 ? `<div class="seg small tnsw" role="group" aria-label="問題数の決め方"><button data-act="tnoff" class="${byN ? '' : 'on'}" aria-pressed="${!byN}">均等に出す</button><button data-act="tnon" class="${byN ? 'on' : ''}" aria-pressed="${byN}">型ごとに決める</button></div>` : '';
      const pick = byN ? `<p class="tnote">この単元は合計 <b>${n}問</b>${visibleLevels().length > 1 ? '' : '。レベルを2つ以上選ぶと、ちがうレベルの型もまぜて決められます'}</p>${typeCounts(u)}`
        : `<p class="tnote">${tnote}</p>${typeChips(u)}<div class="tfoot"><button class="link" data-act="tall" ${on === all ? 'disabled' : ''}>すべての型にもどす</button></div>`;
      if (open) body = `<div class="uopts">${how}${pick}${u.terms ? termChips(u) : ''}<div class="tfoot"><button class="link" data-act="exp">閉じる</button></div></div>`;
    }
  }
  return `<li class="unit ${n ? 'on' : ''} ${open ? 'open' : ''}" data-u="${u.id}">
      <button class="uname" data-act="toggle" aria-pressed="${!!n}">${u.name}${u.gl ? `<span class="gtag">中${u.gl}</span>` : ''}</button>
      <div class="stepper"><button data-act="dec" aria-label="${u.name}を1問減らす">−</button><input class="cnt" type="number" min="0" max="${MAX_TOTAL}" value="${n}" inputmode="numeric" aria-label="${u.name}の問題数" title="数字を直接入れることもできます"><button data-act="inc" aria-label="${u.name}を1問増やす">＋</button></div>
      <div class="umeta"><div class="ex" title="例題">例） ${exampleOf(u)}</div>${tbtn}</div>
      ${body}
    </li>`;
}
function renderPanel() {
  $$('#gradeTabs button').forEach(b => {
    const g = +b.dataset.g;
    b.classList.toggle('on', g === state.grade);
    const n = UNITS.filter(u => u.g === g).reduce((s, u) => s + (state.counts[u.id] || 0), 0);
    b.innerHTML = `${g ? gradeName(g) : 'テーマ別'}${n ? `<span class="dot">${n}</span>` : ''}`;
  });
  $('#unitsHint').textContent = state.grade === 0
    ? 'テーマをしぼった練習です。「条件を選ぶ」で、演算・数の種類・個数などを細かく決められます。'
    : '単元名を押すと選択／解除できます。「型を選ぶ」で、出す問題の形をしぼったり、型ごとの問題数を決めたりできます。';
  $('#panel').dataset.mode = state.mode;
  $$('#modeTabs button').forEach(b => b.classList.toggle('on', b.dataset.m === state.mode));
  const elem = state.grade === G_ELEM, cnt = (ids) => ids.reduce((s, id) => s + (state.counts[id] || 0), 0);
  $('#ugroups').hidden = !elem;
  if (elem) {
    $('#ugroups').innerHTML = [['', ELEM_GROUPS.flatMap(([, ids]) => ids)], ...ELEM_GROUPS].map(([k, ids]) =>
      `<button data-g="${k}" class="${state.ugroup === k ? 'on' : ''}">${k || 'すべて'}${cnt(ids) ? `<span class="dot">${cnt(ids)}</span>` : ''}</button>`).join('');
  }
  if (elem && !state.ugroup) {
    $('#units').innerHTML = ELEM_GROUPS.map(([k, ids]) => `<li class="ugroup">${k}</li>` + ids.map(id => unitItem(UNIT_BY_ID[id])).join('')).join('');
  } else if (CHAPTERS[state.grade]) { // 中学は、教科書の章の順に見出しをつける
    $('#units').innerHTML = CHAPTERS[state.grade].map(([k, ids]) => `<li class="ugroup">${k}</li>` + ids.map(id => unitItem(UNIT_BY_ID[id])).join('')).join('');
  } else $('#units').innerHTML = visibleUnits().map(unitItem).join('');
  $('#total').textContent = total();
  // 選んでいる単元の一覧（学年をまたいでも、ここで全体が見える）
  const chosen = UNITS.filter(u => state.counts[u.id] > 0).sort(byOrd);
  $('#selList').hidden = !chosen.length;
  $('#selList').innerHTML = chosen.map(u => `<span class="sel"><button class="sname" data-su="${u.id}" title="この単元を一覧で表示します"><i>${u.g ? gradeName(u.g) : 'テーマ'}</i>${esc(u.name)}</button><b>${state.counts[u.id]}問</b><button class="x" data-sx="${u.id}" aria-label="${esc(u.name)}の選択を解除">×</button></span>`).join('');
  // 解除ボタン：何も選んでいないときは押せない。ほかの学年などにも選択があるときだけ「表示中だけ解除」を出す
  const inView = visibleUnits().reduce((s, u) => s + (state.counts[u.id] || 0), 0);
  $('#btnClear').disabled = !total();
  $('#btnClearView').hidden = !(inView && inView < total());
  $$('#levels button').forEach(b => { const on = visibleLevels().includes(+b.dataset.lv); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  $('#lvDesc').textContent = LV_DESC[state.level];
  $('#optInt').checked = state.intOnly;
  { const sw = $('#optInt').closest('.switch'); sw.hidden = sw.nextElementSibling.hidden = state.grade === G_ELEM; } // 小学には方程式がない
  $$('#optCols button').forEach(b => b.classList.toggle('on', +b.dataset.v === +state.cols));
  $$('#optSpace button').forEach(b => b.classList.toggle('on', b.dataset.v === state.space));
  $$('#optOrder button').forEach(b => b.classList.toggle('on', b.dataset.v === state.order));
  $$('#optVariants button').forEach(b => b.classList.toggle('on', +b.dataset.v === (state.variants || 1)));
  $('#optVariants').classList.toggle('disabled', !!state.retry);
  $('#optScore').checked = state.score;
  if (document.activeElement !== $('#optTitle')) $('#optTitle').value = state.ptitle || '';
  { const T = state.step && STEPS[state.step.t], s = T && T.steps[state.step.s]; $('#optTitle').placeholder = s ? `例：${s.name}` : '例：分数の計算リハビリ①'; }
  $('#optKeepTitle').checked = !!state.keepTitle;
  $('#optMeta').checked = state.meta !== false;
  $('#optQr').checked = state.qr !== false;
  $('#btnUndo').disabled = !undoStack.length;
  $('#optTip').checked = state.stepTip !== false;
  $('#optTipRow').classList.toggle('dim', !state.step && !(state.retry && state.remedy));
  renderLadder();
  $('#optAns').checked = state.showAns;
  $('#optDetail').checked = !!state.expDetail;
  $$('#viewTabs button').forEach(b => b.classList.toggle('on', b.dataset.set === state.view));
  renderFavs();
}

/* ---------- 画面で解く ---------- */
/* 入力と判定結果は、同じプリント（コード）を開き直したときのために保存する */
const PKEY = 'kpm-practice', LKEY = 'kpm-log';
let practice = loadPractice();
function loadPractice() {
  try { const p = JSON.parse(localStorage.getItem(PKEY) || 'null'); if (p && p.code) return { inputs: {}, res: {}, rec: {}, ...p }; } catch (e) { /* ignore */ }
  return { code: '', inputs: {}, res: {}, rec: {} };
}
let savePTimer;
function savePractice() {
  clearTimeout(savePTimer);
  savePTimer = setTimeout(() => { try { localStorage.setItem(PKEY, JSON.stringify(practice)); } catch (e) { /* ignore */ } }, 200);
}
let lastInput = null;
const KEYS = [['x', 'x'], ['y', 'y'], ['a', 'a'], ['b', 'b'], ['²', '^2'], ['^', '^'], ['√', '√'], ['/', '/'], ['±', '±'], ['(', '('], [')', ')'], [',', ', '], ['=', '='], ['−', '-'], ['＜', '<'], ['＞', '>'], ['≦', '≦'], ['≧', '≧'], ['ア', 'ア'], ['イ', 'イ'], ['ウ', 'ウ'], ['エ', 'エ']];
function renderPractice() {
  const cards = problems.map((p, i) => {
    const val = practice.inputs[i] || '';
    return `<li class="pcard ${resClass(practice.res[i])}" data-i="${i}">
        <div class="pc-num">(${p.n})</div>
        <div class="pc-body">
          ${p.ins ? `<div class="pc-ins">${p.ins}</div>` : ''}
          <div class="pc-q">${p.q}</div>
          ${p.form === 'none' ? '' : `<div class="pc-in">
            <input class="pinput" data-i="${i}" value="${esc(val)}" placeholder="答えを入力" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="${p.n}番の答え">
            <button class="btn ghost sm" data-act="check">判定</button>
          </div>`}
          <div class="pc-prev" aria-live="polite">${prevHTML(val)}</div>
          <div class="pc-res">${resHTML(p, practice.res[i])}</div>
        </div>
      </li>`;
  }).join('');
  return `<div class="practice">
      <div class="pr-head">
        <div class="pr-title"><b>画面で解く</b><span id="prScore" class="pr-score"></span></div>
        <p class="pr-help">入力のしかた：分数は <code>3/4</code>、累乗は <code>x^2</code>（または ² ボタン）、√ は <code>√</code> ボタン、答えが2つ以上なら <code>,</code> で区切る（例：<code>x=2, y=-3</code>）。Enter で1問ずつ判定できます。</p>
        <div class="pr-actions">
          <button class="btn primary" data-act="checkAll">答え合わせ</button>
          <button class="btn accent" data-act="retryWrong" id="prRetry" hidden>まちがえた問題で再練習</button>
          <button class="btn ghost" data-act="clear">入力を消す</button>
          <button class="btn ghost" data-act="log">📊 学習の記録</button>
        </div>
      </div>
      <ol class="pr-list">${cards}</ol>
      <div class="keypad" role="toolbar" aria-label="入力補助">${KEYS.filter(([l]) => (/[＜＞]/.test(l) ? problems.some(p => /^(ineq|order|rel)$/.test(p.form)) : /[≦≧]/.test(l) ? problems.some(p => p.form === 'rel') : /[ア-エ]/.test(l) ? problems.some(p => /^(kana|sel)$/.test(p.form)) : true)).map(([l, v]) => `<button data-key="${esc(v)}" tabindex="-1">${l}</button>`).join('')}<button data-key="BS" tabindex="-1" aria-label="1文字消す">⌫</button></div>
    </div>`;
}
function prevHTML(val) {
  const r = previewAnswer(val);
  if (!r) return '';
  return r.err ? `<span class="perr">${esc(r.err)}</span>` : `<span class="plbl">読み取り</span><span class="pmath">${r.html}</span>`;
}
const resClass = (r) => (!r ? '' : r.ok ? 'ok' : r.close ? 'close' : 'ng');
function resHTML(p, r) {
  if (!r) return '';
  const exp = `<details><summary>${r.ok ? '解説を見る' : '答えと解説を見る'}</summary><div class="pc-exp">
      ${p.steps && p.steps.length ? `<div class="esteps">${p.steps.map(s => `<div>${s}</div>`).join('')}</div>` : ''}
      <div class="eans"><b>答</b>${p.a}</div></div></details>`;
  if (r.ok) return `<div class="verdict ok">✓ 正解！</div>${exp}`;
  if (r.empty) return `<div class="verdict ng">未回答</div>${exp}`;
  return `<div class="verdict ${r.close ? 'close' : 'ng'}">${r.close ? '△ おしい' : '✗ ちがいます'}</div>${r.msg ? `<p class="vmsg">${esc(r.msg)}</p>` : ''}${exp}`;
}
function checkOne(i) {
  const p = problems[i]; if (!p || p.form === 'none') return;
  const r = gradeAnswer(p.at, practice.inputs[i] || '', p.form, { mis: p.mis, u: p.u });
  practice.res[i] = r;
  // 学習の記録：1問につき最初の判定だけを残す
  if (!r.empty && !practice.rec[i]) { practice.rec[i] = 1; recordResult(p, r.ok); }
  savePractice();
  const card = $(`.pcard[data-i="${i}"]`);
  if (card) {
    card.className = 'pcard ' + resClass(practice.res[i]);
    card.querySelector('.pc-res').innerHTML = resHTML(p, practice.res[i]);
  }
  updateScore();
}
function updateScore() {
  const el = $('#prScore'); if (!el) return;
  const done = Object.keys(practice.res).length, ok = Object.values(practice.res).filter(r => r.ok).length;
  el.textContent = done ? `正解 ${ok} / ${problems.length}問${done < problems.length ? `（判定 ${done}問）` : ''}` : `全${problems.length}問`;
  $('#prRetry').hidden = !Object.values(practice.res).some(r => !r.ok);
}
$('#sets').addEventListener('input', (e) => {
  if (!e.target.classList.contains('pinput')) return;
  practice.inputs[+e.target.dataset.i] = e.target.value;
  e.target.closest('.pcard').querySelector('.pc-prev').innerHTML = prevHTML(e.target.value);
  savePractice();
});
$('#sets').addEventListener('focusin', (e) => { if (e.target.classList.contains('pinput')) lastInput = e.target; });
$('#sets').addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' || !e.target.classList.contains('pinput') || e.isComposing) return;
  e.preventDefault();
  const i = +e.target.dataset.i; checkOne(i);
  const next = $(`.pinput[data-i="${i + 1}"]`);
  if (next && practice.res[i] && practice.res[i].ok) next.focus();
});
$('#sets').addEventListener('mousedown', (e) => { if (e.target.closest('.keypad')) e.preventDefault(); });
$('#sets').addEventListener('click', (e) => {
  const kb = e.target.closest('.keypad button');
  if (kb) {
    const inp = lastInput && document.body.contains(lastInput) ? lastInput : $('.pinput');
    if (!inp) return;
    const k = kb.dataset.key, a = inp.selectionStart ?? inp.value.length, b = inp.selectionEnd ?? a;
    if (k === 'BS') { const from = a === b ? Math.max(0, a - 1) : a; inp.setRangeText('', from, b, 'end'); }
    else inp.setRangeText(k, a, b, 'end');
    practice.inputs[+inp.dataset.i] = inp.value; inp.focus();
    inp.closest('.pcard').querySelector('.pc-prev').innerHTML = prevHTML(inp.value);
    savePractice();
    return;
  }
  const b = e.target.closest('[data-act]'); if (!b || !b.closest('.practice')) return;
  const act = b.dataset.act;
  if (act === 'check') checkOne(+b.closest('.pcard').dataset.i);
  else if (act === 'checkAll') {
    problems.forEach((_, i) => checkOne(i));
    const ok = Object.values(practice.res).filter(r => r.ok).length;
    toast(`${problems.length}問中 ${ok}問 正解でした`);
  } else if (act === 'clear') {
    practice.inputs = {}; practice.res = {}; practice.rec = {}; savePractice();
    $('.set[data-set="p"]').innerHTML = renderPractice(); updateScore();
  } else if (act === 'log') {
    openLog();
  } else if (act === 'retryWrong') {
    const wrong = problems.filter((p, i) => practice.res[i] && !practice.res[i].ok);
    if (!wrong.length) return;
    const each = wrong.length * 2 <= MAX_TOTAL ? 2 : 1;
    snap();
    state.retry = wrong.flatMap(p => Array(each).fill(p.slot)).slice(0, MAX_TOTAL);
    state.seed = newSeed(); state.ver = RULE_VER; state.variant = 0; state.rerolls = {};
    if (!/（(再練習|類題)）$/.test(state.title)) state.title = (state.title || '計算プリント') + '（類題）';
    update();
    window.scrollTo({ top: 0 });
    toast(`まちがえた${wrong.length}問から、似た問題を${state.retry.length}問作りました`);
  }
});

/** 変更を反映。regen=true で問題を作り直す */
function update({ regen = true, panel = true, resetRerolls = false } = {}) {
  if (resetRerolls) state.rerolls = {};
  if (panel) renderPanel();
  if (regen) renderSheets(); else { applyViewAndPrint(); $('#codeText').textContent = toCode(state); }
  save();
}
/** 題名は、入れたときの単元と結びつける。ちがう内容のプリントに前の題名が残らないように、単元がすっかり変わったとき（1つも同じでない）と、
 *  おすすめセット・ステップを選んだとき（fresh）に外す。「使い続ける」がオンなら残す */
let droppedTitle = '';
function settleTitle(before, fresh) {
  droppedTitle = '';
  const ids = [...new Set(state.retry ? state.retry.map(x => x.u) : Object.keys(state.counts).filter(id => state.counts[id] > 0))];
  if (!state.ptitle) { state.ptFor = []; return; }
  if (!ids.length) return; // 何も選んでいない間は、題名をそのままにしておく
  const old = state.ptFor || [];
  if (!state.keepTitle && state.ptitle === before && old.length && (fresh || !ids.some(id => old.includes(id)))) {
    droppedTitle = state.ptitle; state.ptitle = ''; state.ptFor = [];
    if (!fresh) toast(`単元が変わったので、題名「${droppedTitle}」を外しました`, '元に戻す', undo);
    return;
  }
  if (!old.length || state.ptitle !== before) state.ptFor = ids;
}
const dropNote = () => (droppedTitle ? `（前の題名「${droppedTitle}」は外しました）` : '');
/** 出題条件を変えたとき（再練習モードは解除） */
function changeSettings(fn, fresh = false) {
  snap();
  const before = state.ptitle;
  state.step = null; // ステップ以外の方法で条件を変えたら、ステップ学習の表示は外す
  if (/^ステップ\d+　/.test(state.title) || PRESETS.some(p => (p.title || p.name) === state.title)) state.title = DEFAULT.title; // ステップの題名も外す（ステップを選び直すときは goStep が付け直す）
  fn();
  const off = syncTn(state);
  state.retry = null; state.remedy = null; settleTitle(before, fresh);
  state.ver = RULE_VER; // 条件を変えたら最新の版で作る
  update({ resetRerolls: true });
  if (off.length) toast('レベルを変えたので、型ごとの問題数の指定を外しました', '元に戻す', undo);
}

/* ---------- 元に戻す ---------- */
const undoStack = [];
/** 問題が変わる操作の前に、今の状態を覚えておく（30回まで） */
function snap() {
  undoStack.push(JSON.stringify(state));
  if (undoStack.length > 30) undoStack.shift();
}
function undo() {
  const s = undoStack.pop();
  if (!s) { toast('元に戻せる操作はありません'); return; }
  state = JSON.parse(s);
  update();
  toast('1つ前の状態に戻しました');
}

/* ---------- イベント ---------- */
/* ---------- 学習の記録 ---------- */
const HIST = 10; // 正答率は最近10回で見る
function logs() { try { return JSON.parse(localStorage.getItem(LKEY) || '{}'); } catch (e) { return {}; } }
function recordResult(p, ok) {
  const log = logs(), key = `${p.u}|${p.l}|${p.slot.t}`;
  const e = log[key] || { n: 0, ok: 0, h: '' };
  e.n++; if (ok) e.ok++;
  e.h = (e.h + (ok ? '1' : '0')).slice(-HIST);
  e.at = Date.now();
  if (p.slot.cfg) e.cfg = p.slot.cfg;
  log[key] = e;
  try { localStorage.setItem(LKEY, JSON.stringify(log)); } catch (err) { /* ignore */ }
}
function logRows() {
  return Object.entries(logs()).map(([key, e]) => {
    const [u, l, t] = key.split('|'), unit = UNIT_BY_ID[u];
    if (!unit || !unit.types[+l] || +t >= unit.types[+l].length) return null;
    const recent = e.h.length, good = [...e.h].filter(c => c === '1').length;
    return { key, u, l: +l, t: +t, unit, e, recent, good, rate: recent ? good / recent : 1,
      label: unit.drill ? `${unit.name}（LV${l}）` : `${unit.name}　LV${l}・${unit.types[l][t]}` };
  }).filter(Boolean);
}
const weakRows = () => logRows().filter(r => r.recent >= 2 && r.rate < 0.8).sort((a, b) => a.rate - b.rate || b.recent - a.recent);
function rateBar(r) {
  const pct = Math.round(r.rate * 100);
  return `<span class="bar"><span style="width:${pct}%" class="${pct < 50 ? 'lo' : pct < 80 ? 'mid' : 'hi'}"></span></span><span class="pct">${pct}%</span><span class="cnt">${r.good}/${r.recent}</span>`;
}
function openLog() {
  const rows = logRows(), weak = weakRows();
  const total = rows.reduce((s, r) => s + r.e.n, 0), ok = rows.reduce((s, r) => s + r.e.ok, 0);
  let html;
  if (!rows.length) html = '<p class="hint">まだ記録がありません。「画面で解く」で答えを判定すると、単元・型ごとの正答率がここにたまります。</p>';
  else {
    const byUnit = [...UNITS].sort(byOrd).map(u => ({ u, list: rows.filter(r => r.u === u.id).sort((a, b) => a.l - b.l || a.t - b.t) })).filter(g => g.list.length);
    html = `<p class="log-sum">これまでに <b>${total}</b> 問を判定、正解 <b>${ok}</b> 問（${Math.round(ok / total * 100)}%）</p>
      <h4>苦手な型 <small>最近${HIST}回の正答率が80%未満</small></h4>
      ${weak.length ? `<ul class="log-list">${weak.slice(0, 8).map(r => `<li><span class="lname">${esc(r.label)}</span>${rateBar(r)}</li>`).join('')}</ul>`
        : '<p class="hint">今のところ苦手な型はありません。この調子！</p>'}
      <details class="log-all"><summary>すべての記録（${rows.length}種類）</summary>
        ${byUnit.map(g => `<div class="lunit">${esc(g.u.name)}</div><ul class="log-list">${g.list.map(r => `<li><span class="lname">${g.u.drill ? 'LV' + r.l : `LV${r.l}・${esc(g.u.types[r.l][r.t])}`}</span>${rateBar(r)}</li>`).join('')}</ul>`).join('')}
      </details>`;
  }
  $('#logBody').innerHTML = html;
  $('#logWeak').disabled = !weak.length;
  $('#logWeak').textContent = weak.length ? `苦手な型で練習する（${Math.min(20, Math.max(weak.length * 2, 10))}問）` : '苦手な型で練習する';
  $('#logClear').hidden = !rows.length;
  $('#dlgLog').showModal();
}
$('#logWeak').addEventListener('click', () => {
  const weak = weakRows().slice(0, 8); if (!weak.length) return;
  const N = Math.min(20, Math.max(weak.length * 2, 10)), list = [];
  for (let k = 0; list.length < N; k++) { const r = weak[k % weak.length]; list.push({ u: r.u, l: r.l, t: r.t, cfg: r.unit.drill ? (r.e.cfg || drillDefaults(r.unit)) : null }); }
  list.sort((a, b) => UNIT_BY_ID[a.u].ord - UNIT_BY_ID[b.u].ord || a.l - b.l || a.t - b.t);
  state.retry = list; state.seed = newSeed(); state.ver = RULE_VER; state.variant = 0; state.rerolls = {};
  state.title = '苦手克服プリント'; state.view = 'p';
  $('#dlgLog').close();
  update();
  window.scrollTo({ top: 0 });
  toast(`苦手な${weak.length}種類の型から${list.length}問を作りました`);
});
$('#logClear').addEventListener('click', () => {
  if (!confirm('学習の記録をすべて消しますか？（元にはもどせません）')) return;
  localStorage.removeItem(LKEY); openLog(); toast('学習の記録を消しました');
});

/** 型 k の問題数を v にする。合計が40問をこえる分は入れない */
function setTypeCount(id, k, v, act = '') {
  const old = state.tn[id][k] || 0, max = old + MAX_TOTAL - total();
  v = Math.max(0, Math.floor(v || 0));
  if (v > max) { v = max; toast(`合計は${MAX_TOTAL}問までです${act ? '' : `（この型は${max}問まで）`}`); }
  if (v !== old) changeSettings(() => {
    if (v) state.tn[id][k] = v; else delete state.tn[id][k];
    const s = tnSum(tnList(state, UNIT_BY_ID[id])); if (s) state.counts[id] = s; else delete state.counts[id];
  }); else renderPanel();
  const el = $(`#units .unit[data-u="${id}"] ${act ? `[data-act="${act}"]` : '.tcnt'}[data-k="${k}"]`); // 続けて押せるように、同じボタンにもどす
  if (act && el && !el.disabled) el.focus({ preventScroll: true });
}
$('#units').addEventListener('click', (e) => {
  const btn = e.target.closest('button'); if (!btn || !btn.closest('.unit')) return;
  const id = btn.closest('.unit').dataset.u, u = UNIT_BY_ID[id], n = state.counts[id] || 0, act = btn.dataset.act;
  const room = MAX_TOTAL - total();
  if (!n && room <= 0 && ['toggle', 'type', 'tall', 'term', 'tnon', 'tni', 'optm', 'optr', 'optb'].includes(act)) { toast(`合計は${MAX_TOTAL}問までです。ほかの単元を減らしてから選んでください`); return; }
  if (act === 'exp') { expanded.has(id) ? expanded.delete(id) : expanded.add(id); renderPanel(); return; }
  if (act === 'tnon' || act === 'tnoff') {
    if ((act === 'tnon') === !!state.tn[id]) return;
    changeSettings(() => {
      if (act === 'tnon') { // 今のプリントと同じ内訳から始める
        if (!state.counts[id]) state.counts[id] = Math.max(1, Math.min(firstN(4), room));
        const m = {};
        for (const s of buildSlots({ ...state, retry: null, counts: { [id]: state.counts[id] } })) m[`${s.l}-${s.t}`] = (m[`${s.l}-${s.t}`] || 0) + 1;
        state.tn[id] = m; delete state.types[id];
      } else { // 選んでいた型はそのままで、均等にもどす
        const mk = (tnList(state, u) || []).reduce((s, x) => s | (1 << typeBit(u, x.l, x.t)), 0);
        delete state.tn[id];
        if (mk && mk !== fullMask(u)) state.types[id] = mk; else delete state.types[id];
      }
    });
    return;
  }
  if (act === 'tni' || act === 'tnd') { setTypeCount(id, btn.dataset.k, (state.tn[id][btn.dataset.k] || 0) + (act === 'tni' ? 1 : -1), act); return; }
  if (act === 'type' || act === 'tall') {
    let m = maskOf(state, u);
    if (act === 'tall') m = fullMask(u);
    else {
      // 表示中の型がすべて選ばれているとき（はじめ）は、押した型だけにしぼる。2つ目からは足したり外したりする
      const vis = visibleLevels().reduce((s, l) => u.types[l].reduce((x, _, t) => x | (1 << typeBit(u, l, t)), s), 0);
      if ((m & vis) === vis && vis !== 1 << +btn.dataset.bit) m = (m & ~vis) | (1 << +btn.dataset.bit);
      else m ^= 1 << +btn.dataset.bit;
      if (!(m & vis)) { toast('型は1つ以上選んでください'); return; }
      if (!m) { toast('型は1つ以上選んでください'); return; }
    }
    changeSettings(() => {
      if (m === fullMask(u)) delete state.types[id]; else state.types[id] = m;
      if (!state.counts[id]) state.counts[id] = Math.max(1, Math.min(firstN(4), room));
    });
    return;
  }
  if (act === 'term') {
    const k = +btn.dataset.k, m = ((state.terms[id] || 0) & termMaskFull(u)) ^ (1 << (k - u.terms.min));
    changeSettings(() => {
      if (m) state.terms[id] = m; else delete state.terms[id];
      if (!state.counts[id]) state.counts[id] = Math.max(1, Math.min(firstN(4), room));
    });
    return;
  }
  if (act === 'optm' || act === 'optr' || act === 'optb') {
    const c = cfgOf(state, u), o = u.opts.find(x => x.key === btn.dataset.key);
    if (act === 'optm') { const v = optMask(c, o) ^ (1 << +btn.dataset.b); if (!v) { toast(`${o.label}は1つ以上選んでください`); return; } c[o.key] = v; }
    else if (act === 'optr') c[o.key] = Math.min(o.max, Math.max(o.min, c[o.key] + +btn.dataset.d));
    else c[o.key] = c[o.key] ? 0 : 1;
    changeSettings(() => {
      state.cfgs[id] = c;
      if (!state.counts[id]) state.counts[id] = Math.max(1, Math.min(firstN(5), room));
    });
    return;
  }
  changeSettings(() => {
    if (act === 'toggle') {
      state.counts[id] = n ? 0 : Math.max(1, Math.min(firstN(u.drill ? 5 : 4), room));
      if (u.drill && !n) expanded.add(id);
    }
    else if (act === 'inc') { if (room > 0) state.counts[id] = n + 1; else toast('合計は40問までです'); }
    else if (act === 'dec') state.counts[id] = Math.max(0, n - 1);
    if (!state.counts[id]) delete state.counts[id];
  });
});
$('#gradeTabs').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  state.grade = +b.dataset.g; renderPanel(); save();
});
$('#ugroups').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  state.ugroup = b.dataset.g; renderPanel(); save();
});
$('#modeTabs').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  state.mode = b.dataset.m; renderPanel(); save();
  $('#panel').scrollTop = 0;
});
/** 単元の選択を解除する（ids がなければすべて）。まちがえて押したときのために「元に戻す」を出す */
function clearCounts(ids) {
  const before = { ...state.counts }, tn = structuredClone(state.tn);
  const n = Object.entries(before).filter(([id, v]) => v && (!ids || ids.includes(id))).length;
  if (!n) return;
  changeSettings(() => { state.counts = ids ? Object.fromEntries(Object.entries(before).filter(([id]) => !ids.includes(id))) : {}; });
  toast(`${n}単元の選択を解除しました`, '元に戻す', () => changeSettings(() => { state.counts = before; state.tn = tn; }));
}
$('#btnClear').addEventListener('click', () => clearCounts(null));
$('#btnClearView').addEventListener('click', () => clearCounts(visibleUnits().map(u => u.id)));
$('#quick').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  const N = +b.dataset.n;
  let ids = UNITS.filter(u => state.counts[u.id] > 0).map(u => u.id);
  if (!ids.length) ids = visibleUnits().map(u => u.id);
  changeSettings(() => {
    const base = Math.floor(N / ids.length), extra = N - base * ids.length;
    const lucky = new Set(new Rng(newSeed()).shuffle([...ids]).slice(0, extra));
    state.counts = {};
    for (const id of ids) { const c = base + (lucky.has(id) ? 1 : 0); if (c) state.counts[id] = c; }
    state.seed = newSeed(); state.ver = RULE_VER; state.variant = 0;
  });
  toast(`${ids.length}単元に合計${N}問を割り振りました`);
});
$('#levels').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  // 押したレベルを足す・外す。最後の1つは外さない
  const now = visibleLevels(), l = +b.dataset.lv, next = LVS.filter(x => now.includes(x) !== (x === l));
  if (!next.length) { toast('レベルは1つ以上選んでください'); return; }
  changeSettings(() => { state.level = Object.keys(LV_SETS).find(k => LV_SETS[k].join() === next.join()); });
});
$('#optInt').addEventListener('change', (e) => changeSettings(() => { state.intOnly = e.target.checked; }));
$('#optOrder').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  changeSettings(() => { state.order = b.dataset.v; });
});
$('#optVariants').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b || state.retry) return;
  // 版の数を変えたら A版から並べる
  if (state.variant) { state.rerolls = {}; state.variant = 0; }
  snap();
  state.variants = +b.dataset.v;
  update();
});
$('#optCols').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  snap();
  state.cols = +b.dataset.v; state.paperSet = false; update();
});
$('#optSpace').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  snap();
  state.space = b.dataset.v; state.paperSet = false;
  if (state.space === 'b') state.cols = 2; // 基本は2列で10問
  if (state.space === 'd' && +state.cols === 1) state.cols = 2; // ドリルは2列でたくさん
  update();
});
let titleTimer;
$('#optTitle').addEventListener('input', (e) => {
  state.ptitle = e.target.value.trim().slice(0, 30);
  state.ptFor = [...new Set(state.retry ? state.retry.map(x => x.u) : Object.keys(state.counts).filter(id => state.counts[id] > 0))];
  clearTimeout(titleTimer); titleTimer = setTimeout(() => update({ panel: false }), 250);
});
$('#optKeepTitle').addEventListener('change', (e) => { state.keepTitle = e.target.checked; save(); });
$('#optHint').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { state.hint = +b.dataset.v; update({ panel: false }); } });
$('#optDetail').addEventListener('change', (e) => { state.expDetail = e.target.checked; update({ panel: false }); });
$('#optMeta').addEventListener('change', (e) => { state.meta = e.target.checked; update({ panel: false }); });
$('#optQr').addEventListener('change', (e) => { state.qr = e.target.checked; update({ panel: false }); });
$('#btnUndo').addEventListener('click', undo);
/* スマホ：下のバーで設定とプリントを行き来する */
$('#mGo').addEventListener('click', () => { if (seeing()) window.scrollTo({ top: 0, behavior: 'smooth' }); else $('#preview').scrollIntoView({ behavior: 'smooth', block: 'start' }); });
$('#mPrint').addEventListener('click', () => openPrint());
/** プリントが画面に見えているか。見えているあいだは、行き来のボタンを「設定にもどる」にする */
const seeing = () => problems.length > 0 && $('#sets').getBoundingClientRect().top < window.innerHeight * .6;
const mGoLabel = () => { const t = seeing() ? '⚙ 設定にもどる' : 'プリントを見る ↓'; if ($('#mGo').textContent !== t) $('#mGo').textContent = t; };
for (const ev of ['scroll', 'resize']) window.addEventListener(ev, mGoLabel, { passive: true });
$('#btnPaper').addEventListener('click', () => {
  const c = $('#paperCard'); c.scrollIntoView({ behavior: 'smooth', block: 'start' });
  c.classList.remove('flash'); void c.offsetWidth; c.classList.add('flash');
});
/* 問題数を直接入れる */
$('#units').addEventListener('focusin', (e) => { if (e.target.classList.contains('cnt')) e.target.select(); });
$('#units').addEventListener('keydown', (e) => { if (e.target.classList.contains('cnt') && e.key === 'Enter') e.target.blur(); });
$('#units').addEventListener('change', (e) => {
  if (e.target.classList.contains('tcnt')) { setTypeCount(e.target.closest('.unit').dataset.u, e.target.dataset.k, +e.target.value); return; }
  if (!e.target.classList.contains('cnt')) return;
  const id = e.target.closest('.unit').dataset.u, n = state.counts[id] || 0;
  let v = Math.max(0, Math.floor(+e.target.value || 0));
  const max = n + MAX_TOTAL - total();
  if (v > max) { v = max; toast(`合計は${MAX_TOTAL}問までです（この単元は${max}問まで）`); }
  if (v === n) { e.target.value = n; return; }
  changeSettings(() => { if (v) state.counts[id] = v; else delete state.counts[id]; });
});
/* 選んでいる単元の一覧：名前で一覧を表示、×で解除 */
$('#selList').addEventListener('click', (e) => {
  const x = e.target.closest('[data-sx]');
  if (x) { clearCounts([x.dataset.sx]); return; }
  const b = e.target.closest('[data-su]'); if (!b) return;
  const u = UNIT_BY_ID[b.dataset.su];
  state.grade = u.g; state.ugroup = ''; renderPanel(); save();
  const li = $(`#units .unit[data-u="${u.id}"]`);
  if (li) { li.scrollIntoView({ block: 'center', behavior: 'smooth' }); li.classList.remove('flash'); void li.offsetWidth; li.classList.add('flash'); }
});
$('#optScore').addEventListener('change', (e) => { state.score = e.target.checked; update({ panel: false }); });
$('#optTip').addEventListener('change', (e) => { state.stepTip = e.target.checked; update({ panel: false }); });

/* ステップ学習 */
let ladderTopic = 0;
$('#stepTopic').innerHTML = STEPS.map((T, i) => `<option value="${i}">${gradeName(T.g)}　${esc(T.topic)}（${T.steps.length}ステップ）</option>`).join('');
function renderLadder(sync = true) {
  if (sync && state.step) ladderTopic = state.step.t; // 内容を選び直しているときは、今のステップに戻さない
  $('#stepTopic').value = ladderTopic;
  const T = STEPS[ladderTopic], cur = state.step && state.step.t === ladderTopic ? state.step.s : -1;
  $('#ladder').innerHTML = T.steps.map((s, i) => `<li><button data-s="${i}" class="${i === cur ? 'on' : ''}" title="${esc(s.tip)}"><span class="ln">${i + 1}</span>${esc(s.name)}</button></li>`).join('');
  $('#stepPrev').disabled = cur <= 0;
  $('#stepNext').disabled = cur >= T.steps.length - 1;
  $('#stepNext').textContent = cur < 0 ? 'ステップ1から始める ▶' : '次のステップ ▶';
  // 1回の問題数：ステップのプリントを出しているときは、その問題数を見せる
  const now = stepNow();
  $('#stepCnt').value = now; $('#stepDec').disabled = now <= 1; $('#stepInc').disabled = now >= MAX_TOTAL;
  $$('#stepNums button').forEach(b => b.classList.toggle('on', b.dataset.n ? state.stepN === +b.dataset.n : !state.stepN));
  const on = $('#ladder button.on'); if (on) on.scrollIntoView({ block: 'nearest' });
}
/** ステップのプリントを、今の一覧で見ているか */
const onStep = () => !!state.step && !state.retry && state.step.t === ladderTopic;
const stepNow = () => (onStep() ? total() : state.stepN || stepCount(ladderTopic, 0));
/** 1回の問題数を決める（null はおすすめの数）。次のステップにも同じ数を使う */
function setStepN(v) {
  if (v !== null) {
    v = Math.floor(+v || 0);
    if (v < 1 || v > MAX_TOTAL) { toast(`問題数は1〜${MAX_TOTAL}問で決められます`); v = v < 1 ? 1 : MAX_TOTAL; }
  }
  if (!onStep()) { state.stepN = v; renderLadder(false); save(); return; }
  const { t, s } = state.step;
  if (v === state.stepN && (v || stepCount(t, s)) === total()) { renderLadder(false); return; }
  changeSettings(() => { state.stepN = v; Object.assign(state, { types: {}, cfgs: {}, terms: {}, tn: {} }, stepState(t, s, v)); });
}
/** ステップ・セットの用紙：形が書いてあればその形、なければ基本（2列で10問）。先生が選んだ形は、1枚に10問以上入るならそのまま使う */
function setPaper(x) {
  if (x.space) Object.assign(state, { cols: x.cols || 2, space: x.space, paperSet: true });
  else if (state.paperSet || (state.space !== 'a' && SPACE[state.space].rows * state.cols < 10)) Object.assign(state, { cols: 2, space: 'b', paperSet: false });
}
function goStep(si) {
  const T = STEPS[ladderTopic]; if (!T.steps[si]) return;
  changeSettings(() => {
    Object.assign(state, { types: {}, cfgs: {}, terms: {} }, stepState(ladderTopic, si, state.stepN));
    const s = T.steps[si];
    // 筆算などは、ステップに書いた用紙の形にする
    setPaper(s);
    state.grade = T.g; state.seed = newSeed(); state.ver = RULE_VER; state.variant = 0;
    if (state.view === 'p') state.view = 'q';
  }, true);
  toast(`ステップ${si + 1}「${T.steps[si].name}」のプリントを作りました${dropNote()}`);
}
$('#stepTopic').addEventListener('change', (e) => { ladderTopic = +e.target.value; renderLadder(false); });
$('#ladder').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) goStep(+b.dataset.s); });
$('#stepNums').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) setStepN(b.dataset.n ? +b.dataset.n : null); });
$('#stepDec').addEventListener('click', () => setStepN(stepNow() - 1));
$('#stepInc').addEventListener('click', () => setStepN(stepNow() + 1));
$('#stepCnt').addEventListener('focus', (e) => e.target.select());
$('#stepCnt').addEventListener('keydown', (e) => { if (e.key === 'Enter') e.target.blur(); });
$('#stepCnt').addEventListener('change', (e) => setStepN(e.target.value));
$('#stepPrev').addEventListener('click', () => { if (state.step) goStep(state.step.s - 1); });
$('#stepNext').addEventListener('click', () => goStep(state.step && state.step.t === ladderTopic ? state.step.s + 1 : 0));
$('#optAns').addEventListener('change', (e) => { state.showAns = e.target.checked; update({ regen: false, panel: false }); });
$('#viewTabs').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  state.view = b.dataset.set; renderPanel(); applyViewAndPrint(); save();
});
$('#btnNew').addEventListener('click', () => {
  snap();
  state.seed = newSeed(); state.ver = RULE_VER; state.variant = 0; state.rerolls = {};
  update({ panel: false });
  toast('同じ条件で、別の問題にしました');
});
$('#sets').addEventListener('click', (e) => {
  const b = e.target.closest('.reroll'); if (!b) return;
  const pr = b.closest('.prob'), i = +pr.dataset.i, v = +pr.dataset.v;
  const key = v === (state.variant || 0) ? i : `${v}:${i}`;
  snap();
  state.rerolls[key] = (state.rerolls[key] || 0) + 1;
  update({ panel: false });
  const el = $(`.set[data-set="q"] .prob[data-i="${i}"][data-v="${v}"]`);
  if (el) el.classList.add('flash');
});
$('#sets').addEventListener('click', (e) => {
  const b = e.target.closest('.go-card'); if (!b) return;
  if (b.dataset.go === 'grade') { openGrade(''); return; }
  state.mode = b.dataset.go; renderPanel(); save();
  $('#panel').scrollTop = 0;
  const first = { step: '#stepTopic', unit: '#gradeTabs button.on', quick: '#presetGrades button.on' }[b.dataset.go];
  const el = $(first); if (el) { el.scrollIntoView({ block: 'nearest' }); el.focus({ preventScroll: true }); }
});
$('#btnExitRetry').addEventListener('click', () => {
  snap();
  state.retry = null; state.remedy = null; state.seed = newSeed(); state.ver = RULE_VER; state.variant = 0; state.title = ['苦手克服プリント', '対策プリント'].includes(state.title) ? '計算プリント' : state.title.replace(/（(再練習|類題)）$/, '');
  update({ resetRerolls: true });
});

/* コピー・共有 */
async function copy(text, msg) {
  try { await navigator.clipboard.writeText(text); toast(msg); }
  catch (e) { window.prompt('コピーしてください', text); }
}
function shareHash() {
  const p = new URLSearchParams({ c: toCode(state), t: state.title, col: state.cols, sp: state.space, sc: state.score ? 1 : 0 });
  if (state.step && !state.retry) p.set('st', stepRef(state.step));
  if (state.retry && state.remedy) p.set('rm', state.remedy.tips.join('_'));
  if (state.ptitle) p.set('pt', state.ptitle);
  if (state.meta === false) p.set('mt', '0');
  if (state.expDetail) p.set('ed', '1');
  if (state.hint) p.set('hn', state.hint);
  if ((state.variants || 1) > 1 && !state.retry) {
    p.set('vn', state.variants);
    // B版以降の「1問だけ作り直し」も残す
    const extra = Object.entries(state.rerolls).filter(([k, n]) => /:/.test(k) && n > 0).map(([k, n]) => `${k}.${n}`).join(',');
    if (extra) p.set('vr', extra);
  }
  return p.toString();
}
$('#btnCopyCode').addEventListener('click', () => copy(toCode(state), 'コードをコピーしました'));
$('#btnShare').addEventListener('click', () => recordHist() || copy(location.href.split('#')[0] + '#' + shareHash(), '同じプリントを開けるリンクをコピーしました'));

/* 印刷 */
/** 赤字の答えが入った問題用紙を印刷しようとしているときだけ、どちらで印刷するかをきく（はじめは「消して印刷」） */
function ansGuard() {
  const on = state.showAns && $('#pQ').checked;
  $('#pAnsBox').hidden = !on;
  $('#pGo').textContent = !on ? '印刷画面を開く' : $('#dlgPrint input[name="pAns"]:checked').value === 'off' ? '答えを消して印刷画面を開く' : '答え入りで印刷画面を開く';
  paperGuard();
}
/** 用紙（A4 か、B4に2枚か）に合わせて、枚数の知らせとボタンを変える */
const IOS = () => document.documentElement.classList.contains('ios');
let b4File = null, b4Busy = 0;   // 作ったPDF（iPhone・iPad）と、作っている途中の番号
const b4List = () => b4Pairs(['q', 'a', 'e'].filter(k => $(`#p${k.toUpperCase()}`).checked).map(key => ({ key, pages: [...$(`.set[data-set="${key}"]`).querySelectorAll('.page')] })), state.b4memo, state.retry ? 1 : state.variants || 1);
function paperGuard() {
  const b4 = state.paper === 'b4';
  b4File = null; b4Busy++; $('#pGo').disabled = false;
  $('#dlgPrint').classList.toggle('b4', b4); $('#pB4').hidden = !b4;
  $$('#pPaper button').forEach(b => { const on = b.dataset.v === state.paper; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  $$('#pMemo button').forEach(b => { const on = !!b.dataset.v === state.b4memo; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  if (!b4) return;
  const L = b4List(), half = L.filter(x => x.key === 'q' && !x.two[1]).length;
  $('#pB4n').textContent = !L.length ? '印刷する内容を選んでください' : `B4横で ${L.length}枚。${half ? (state.b4memo ? '問題の右半分は、白紙の計算用紙になります。' : `問題の最後の1枚は、右半分が白紙です（計算用紙に使えます）。`) : ''}問題と解答は、別の用紙になります。`;
  if (IOS()) $('#pGo').textContent = 'B4のPDFを作る';
}
$('#pPaper').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { state.paper = b.dataset.v; save(); ansGuard(); } });
$('#pMemo').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { state.b4memo = !!b.dataset.v; save(); ansGuard(); } });
/** iPhone・iPad：B4のPDFを作り、できたらボタンを「印刷・保存する」に変える（共有の画面は、押したその場でしか開けないため） */
async function b4Ready(pairs) {
  const me = ++b4Busy, go = $('#pGo'); go.disabled = true;
  try {
    const blob = await b4MakePdf(pairs, (i, n) => { if (me === b4Busy) go.textContent = `作っています… ${i + 1} / ${n}`; });
    if (me !== b4Busy) return;
    b4File = new File([blob], `${(state.title || 'プリント').replace(/[\\/:*?"<>|]/g, '')}_B4.pdf`, { type: 'application/pdf' });
    go.textContent = '印刷・保存する';
  } catch (err) {
    if (me !== b4Busy) return;
    console.error(err); go.textContent = 'B4のPDFを作る'; $('#pB4n').textContent = 'PDFを作れませんでした。もう一度押すか、枚数をへらしてください。';
  }
  go.disabled = false;
}
async function b4Share() {
  if (navigator.canShare && navigator.canShare({ files: [b4File] })) {
    try { await navigator.share({ files: [b4File] }); } catch (err) { if (err.name !== 'AbortError') window.open(URL.createObjectURL(b4File)); }
  } else window.open(URL.createObjectURL(b4File));
}
$('#dlgPrint').addEventListener('close', () => { b4Busy++; });
$('#dlgPrint').addEventListener('change', ansGuard);
$('#btnPrint').addEventListener('click', () => openPrint());
/** 印刷する内容をきく。made：いま作ったプリントの知らせ（対策プリントを作った直後） */
function openPrint(made) {
  $('#pMade').hidden = !made; $('#pMade').textContent = made || ''; $('#pNo').textContent = made ? 'プリントを見る' : 'やめる';
  $('#pQ').checked = state.print.q; $('#pA').checked = state.print.a; $('#pE').checked = state.print.e;
  for (const k of ['q', 'a', 'e']) $(`#p${k.toUpperCase()}n`).textContent = $(`.set[data-set="${k}"]`).querySelectorAll('.page').length + '枚';
  $('#dlgPrint input[name="pAns"][value="off"]').checked = true;
  ansGuard();
  $('#dlgPrint').showModal();
}
// 印刷は、ボタンを押したその場で呼ぶ。iPhone の Safari は、それでも2回目から「自動的に印刷することは禁止」と確認を出す
// （アプリからは消せない。「許可」で進めることを、印刷する内容の画面に書いている）
$('#pGo').addEventListener('click', (e) => {
  e.preventDefault();
  const b4 = state.paper === 'b4', pdf = b4 && IOS();
  if (pdf && b4File) { b4Share(); return; }
  if (!pdf) $('#dlgPrint').close();
  state.print = { q: $('#pQ').checked, a: $('#pA').checked, e: $('#pE').checked };
  if (!state.print.q && !state.print.a && !state.print.e) { toast('印刷する内容を選んでください'); return; }
  if (state.showAns && state.print.q && $('#dlgPrint input[name="pAns"]:checked').value === 'off') { state.showAns = false; $('#optAns').checked = false; }
  applyViewAndPrint(); save(); recordHist(); b4Clear();
  if (pdf) { b4Ready(b4List()); return; }
  if (b4) b4Build(b4List());
  // iPhone は、印刷用の形に組み直すときに画面の位置がずれる。閉じたら元の場所にもどす
  const y = window.scrollY, back = () => { if (Math.abs(window.scrollY - y) > 4) window.scrollTo({ top: y, behavior: 'instant' }); };
  window.addEventListener('afterprint', () => { back(); setTimeout(back, 300); }, { once: true });
  window.print();
});

/* 再練習 */
let retryEach = 2;
$('#btnRetry').addEventListener('click', () => {
  $('#rCode').value = toCode(state); $('#rNums').value = ''; $('#rErr').textContent = '';
  $$('#rEach button').forEach(b => b.classList.toggle('on', +b.dataset.v === retryEach));
  $('#dlgRetry').showModal(); $('#rNums').focus();
});
$('#rEach').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  retryEach = +b.dataset.v; $$('#rEach button').forEach(x => x.classList.toggle('on', x === b));
});
$('#rGo').addEventListener('click', (e) => {
  const parsed = fromCode($('#rCode').value);
  const err = (m) => { e.preventDefault(); $('#rErr').textContent = m; };
  if (!parsed) return err('コードの形が正しくありません。プリント下部のコードをそのまま入力してください。');
  const src = { ...state, ...parsed };
  const slots = buildSlots(src);
  const nums = [...new Set(($('#rNums').value.match(/\d+/g) || []).map(Number))];
  if (!nums.length) return err('問題番号を入れてください（例：3, 7, 12）');
  const bad = nums.filter(n => n < 1 || n > slots.length);
  if (bad.length) return err(`このプリントは${slots.length}問です。${bad.join(', ')} 番はありません。`);
  const list = [];
  for (const n of nums) for (let k = 0; k < retryEach; k++) list.push({ ...slots[n - 1] });
  if (list.length > MAX_TOTAL) return err(`問題数が${MAX_TOTAL}問をこえます（${list.length}問）。1問につきの数を減らしてください。`);
  snap();
  state.retry = list; state.remedy = null; state.intOnly = parsed.intOnly;
  if (state.view === 'p') state.view = 'q'; state.seed = newSeed(); state.ver = RULE_VER; state.variant = 0; state.rerolls = {};
  if (!/（(再練習|類題)）$/.test(state.title)) state.title = (state.title || '計算プリント') + '（類題）';
  state.view = 'q';
  settleTitle(state.ptitle, false);
  update();
  toast(`${nums.length}問をもとに、類題を${list.length}問作りました${dropNote()}`);
});

/* ---------- 採点 → 対策プリント ----------
 *  プリントのQR（…#g=コード）を読むか、コードを入れて開く。まちがえた問題を押すと × になり、対策プリントの中身がその場で決まる */
let G = null; // { code, src, slots, ps, bad: Set, n: 問題数（0＝おすすめ）, seed }
const gradeHash = () => '#g=' + G.code + (G.bad.size ? '&x=' + [...G.bad].map(i => i + 1).sort((a, b) => a - b).join('.') : '');
/** QRの中身（URL）でも、コードだけでも受け取る */
const codeIn = (t) => { const m = /[#&]g=([^&\s]+)/.exec(t) || /[#&]c=([^&\s]+)/.exec(t); let c = m ? m[1] : t; try { c = decodeURIComponent(c); } catch (e) { /* そのまま */ } return c.trim().toUpperCase(); };
function gradeFromHash(hash = location.hash) {
  if (!/^#g=/.test(hash)) return false;
  const bad = (/&x=([\d.]+)/.exec(hash) || [, ''])[1].split('.').filter(Boolean).map(n => +n - 1);
  openGrade(codeIn(hash), bad);
  return true;
}
/** code が空なら、コードの入力から */
function openGrade(code, bad = []) {
  const src = code && fromCode(code);
  G = null;
  if (src) {
    const st = { ...structuredClone(DEFAULT), ...src }, ps = buildProblems(st);
    if (ps.length) G = { code, src, slots: ps.map(p => p.slot), ps, bad: new Set(bad.filter(i => i >= 0 && i < ps.length)), n: 0, seed: newSeed() };
  }
  $('#gStart').hidden = !!G; $('#gMain').hidden = !G; $('#gFoot').hidden = !G;
  $('#gErr').textContent = code && !G ? 'このコードのプリントは開けませんでした。プリントの下に印刷されているコードを、そのまま入れてください。' : '';
  if (G) renderGrade(); else {
    $('#gCode').value = code || '';
    const list = hist().slice(0, 6), now = problems.length ? [{ c: toCode(state), d: metaText(problems), k: '表示中' }] : [];
    const items = [...now, ...list.map(h => ({ c: new URLSearchParams(h.hash).get('c'), d: h.name || h.desc, k: new Date(h.t).getMonth() + 1 + '/' + new Date(h.t).getDate() }))].filter((x, i, a) => a.findIndex(y => y.c === x.c) === i);
    $('#gRecent').innerHTML = items.length ? `<span class="mini">最近のプリントから選ぶ</span>` + items.map(x => `<button type="button" class="g-rec" data-c="${esc(x.c)}"><i>${x.k}</i><span>${esc(x.d)}</span></button>`).join('') : '';
  }
  if (!$('#dlgGrade').open) $('#dlgGrade').showModal();
  $('#gBody').scrollTop = 0;
  if (G) { document.activeElement.blur(); history.replaceState(null, '', gradeHash()); }
}
function renderGrade() {
  const us = [...new Set(G.ps.map(p => p.u))].map(id => UNIT_BY_ID[id].name);
  $('#gName').textContent = us.length > 3 ? `${us.slice(0, 2).join('・')} ほか${us.length - 2}単元` : us.join('・');
  $('#gCodeNow').textContent = G.code;
  $('#gAns').checked = !!state.gradeAns;
  $('#gList').innerHTML = G.ps.map((p, i) => {
    const q = p.qe || p.q;
    return `<li><button type="button" class="gi" data-i="${i}"><span class="gn">${p.n}</span><span class="gq">${q}</span><span class="ga"><span class="ga-in">${p.a}${p.draw && p.fig ? `<span class="gfa">${p.fig}</span>` : ''}</span></span><span class="gm" aria-hidden="true"></span></button></li>`;
  }).join('');
  renderMarks();
}
function renderMarks() {
  const n = G.ps.length, bad = [...G.bad];
  $('#dlgGrade').classList.toggle('show-ga', !!state.gradeAns);
  $$('#gList .gi').forEach((b, i) => { const x = G.bad.has(i); b.classList.toggle('ng', x); b.setAttribute('aria-pressed', x); b.setAttribute('aria-label', `${i + 1}番　${x ? 'まちがい' : '正解'}`); });
  $('#gScore').innerHTML = `<b>${n - bad.length}</b> / ${n}`;
  $('#gReset').disabled = !bad.length;
  const R = G.R = buildRemedy(G.slots, bad, G.n, G.seed);
  $$('#gNum button').forEach(b => b.classList.toggle('on', +b.dataset.n === G.n));
  $('#gPlan').innerHTML = !bad.length ? '<p class="g-none">まちがえた問題を押すと × になり、対策プリントの中身がここに出ます。</p>'
    : `<h4>対策プリントの中身</h4><ul>${R.groups.map(g => `<li><b>${esc(g.name)}</b><small>${g.total}問中${g.wrong}問まちがい</small><span class="g-flow">${g.nBase ? `<i>基礎</i>${esc(g.base)} ${g.nBase}問 → ` : ''}<i>同じ型</i>${g.nSame}問${g.why === 'care' ? '（ほかはできているので、同じ型だけ）' : g.why === 'baseok' ? '（基礎はできているので、同じ型だけ）' : ''}</span></li>`).join('')}</ul>${R.rest ? `<p class="g-none">ほかに${R.rest}種類あります。問題数をふやすと入ります。</p>` : ''}`;
  $('#gGo').disabled = !bad.length;
  $('#gGo').textContent = bad.length ? `対策プリントを作る（${R.list.length}問）` : '対策プリントを作る';
}
$('#btnGrade').addEventListener('click', () => openGrade(''));
$('#gOpen').addEventListener('click', () => { const c = codeIn($('#gCode').value); if (c) openGrade(c); else $('#gErr').textContent = 'コードを入れてください'; });
$('#gCode').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); $('#gOpen').click(); } });
$('#gRecent').addEventListener('click', (e) => { const b = e.target.closest('[data-c]'); if (b) openGrade(b.dataset.c); });
$('#gList').addEventListener('click', (e) => {
  const b = e.target.closest('.gi'); if (!b) return;
  const i = +b.dataset.i; if (!G.bad.delete(i)) G.bad.add(i);
  renderMarks(); history.replaceState(null, '', gradeHash());
});
$('#gReset').addEventListener('click', () => { G.bad.clear(); renderMarks(); history.replaceState(null, '', gradeHash()); $('#gBody').scrollTop = 0; });
$('#gAns').addEventListener('change', (e) => { state.gradeAns = e.target.checked; save(); renderMarks(); });
$('#gNum').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { G.n = +b.dataset.n; renderMarks(); } });
$('#gOther').addEventListener('click', () => openGrade(''));
$('#gClose').addEventListener('click', () => $('#dlgGrade').close());
$('#dlgGrade').addEventListener('close', () => { history.replaceState(null, '', '#' + shareHash()); });
$('#gGo').addEventListener('click', () => {
  if (!G || !G.R.list.length) return;
  const R = G.R, nb = R.groups.reduce((s, g) => s + g.nBase, 0);
  snap();
  state.retry = R.list; state.intOnly = G.src.intOnly;
  state.remedy = { tips: R.tips, note: `${G.bad.size}問のまちがい → ${nb ? `基礎${nb}問＋` : ''}同じ型${R.list.length - nb}問`, from: { code: G.code, bad: [...G.bad] } };
  state.seed = newSeed(); state.ver = RULE_VER; state.variant = 0; state.rerolls = {}; state.view = 'q'; state.showAns = false;
  state.title = '対策プリント'; setPaper({}); settleTitle(state.ptitle, false);
  $('#dlgGrade').close();
  update();
  if (window.innerWidth <= 900) $('#preview').scrollIntoView({ block: 'start' }); else window.scrollTo({ top: 0 });
  openPrint(`対策プリントを作りました（${R.list.length}問）${dropNote()}`);
});
$('#btnBackGrade').addEventListener('click', () => { const f = state.remedy && state.remedy.from; if (f) openGrade(f.code, f.bad); });

/* おすすめセット */
let presetGrade = null, presetCat = '';
function renderPresets() {
  const gs = [G_ELEM, 1, 2, 3];
  if (!gs.includes(presetGrade)) presetGrade = gs.includes(state.grade) ? state.grade : 1;
  $('#presetGrades').innerHTML = gs.map(g => `<button data-g="${g}" class="${g === presetGrade ? 'on' : ''}">${gradeName(g)}</button>`).join('');
  const here = PRESETS.filter(p => p.g === presetGrade), cats = PRESET_CATS.map(([k, l]) => [k, l, here.filter(p => presetCats(p).includes(k)).length]).filter(c => c[2]);
  const cat = cats.some(c => c[0] === presetCat) ? presetCat : ''; // この学年にない分野なら「すべて」
  $('#presetCats').innerHTML = [['', 'すべて', here.length], ...cats].map(([k, l, n]) => `<button data-c="${k}" class="${k === cat ? 'on' : ''}" aria-pressed="${k === cat}">${l}<small>${n}</small></button>`).join('');
  $('#presetCards').innerHTML = PRESETS.map((p, i) => {
    if (p.g !== presetGrade || (cat && !presetCats(p).includes(cat))) return '';
    const n = Object.values(p.units).reduce((s, x) => s + (x.n || x), 0), k = Object.keys(p.units).length;
    const names = Object.keys(p.units).map(id => UNIT_BY_ID[id] && UNIT_BY_ID[id].name).filter(Boolean);
    return `<button class="pcard-s" data-i="${i}" title="${esc(names.join('・'))}"><b>${esc(p.name)}</b><small>${n}問・${levelName(p.level)}・${k > 1 ? `${k}単元` : esc(names[0] || '')}</small></button>`;
  }).join('');
}
$('#presetGrades').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; presetGrade = +b.dataset.g; renderPresets(); });
$('#presetCats').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; presetCat = b.dataset.c; renderPresets(); });
$('#presetCards').addEventListener('click', (e) => {
  const b = e.target.closest('[data-i]'); if (!b) return;
  const p = PRESETS[+b.dataset.i]; if (!p) return;
  changeSettings(() => {
    Object.assign(state, presetState(p));
    setPaper(p);
    state.grade = p.g; state.seed = newSeed(); state.ver = RULE_VER; state.variant = 0;
    if (state.view === 'p') state.view = 'q';
  }, true);
  toast(`おすすめセット「${p.name}」で作りました${dropNote()}`);
});
renderPresets();

/* お気に入り：kind 'set'＝設定だけ（開くたびに新しい問題）、'print'＝このプリントそのまま */
const FKEY = 'kpm2-favs';
function favs() { try { return JSON.parse(localStorage.getItem(FKEY) || '[]'); } catch (e) { return []; } }
function saveFavs(list) { localStorage.setItem(FKEY, JSON.stringify(list)); renderFavs(); }
function renderFavs() {
  $('#favs').innerHTML = favs().map((f, i) =>
    `<span class="fav ${f.kind === 'print' ? 'fixed' : ''}"><button data-i="${i}" title="${esc(f.desc)}${f.kind === 'print' ? '（いつも同じ問題）' : '（開くたびに新しい問題）'}">${f.kind === 'print' ? '<i class="pin">同</i>' : ''}${esc(f.name)}</button><button class="x" data-x="${i}" aria-label="${esc(f.name)}を削除">×</button></span>`).join('');
}
const favSettings = () => ({ counts: state.counts, types: state.types, cfgs: state.cfgs, terms: state.terms, tn: state.tn, level: state.level, intOnly: state.intOnly, order: state.order, cols: state.cols, space: state.space, title: state.title, ptitle: state.ptitle, meta: state.meta, hint: state.hint, score: state.score, variants: state.variants });
$('#btnFavSave').addEventListener('click', () => {
  if (!total() && !state.retry) { toast('単元を選んでから保存してください'); return; }
  $('#favName').value = `${state.title} ${problems.length}問`.slice(0, 20);
  $('#favErr').textContent = '';
  $$('input[name="favKind"]').forEach(r => { r.checked = r.value === (state.retry ? 'print' : 'set'); r.disabled = !!state.retry && r.value === 'set'; });
  $('#dlgFav').showModal(); $('#favName').select();
});
$('#favGo').addEventListener('click', (e) => {
  const name = $('#favName').value.trim();
  if (!name) { e.preventDefault(); $('#favErr').textContent = '名前を入れてください'; return; }
  const kind = $('input[name="favKind"]:checked').value;
  const f = { name, kind, desc: metaText(problems) };
  if (kind === 'print') f.hash = shareHash(); else f.s = structuredClone(favSettings());
  const list = favs(), at = list.findIndex(x => x.name === name);
  if (at >= 0) {
    if (!confirm(`「${name}」はすでにあります。上書きしますか？`)) { e.preventDefault(); return; }
    list[at] = f;
  } else list.push(f);
  saveFavs(list); toast(at >= 0 ? `「${name}」を上書きしました` : 'お気に入りに保存しました');
});
function openFav(f) {
  if (f.kind === 'print') {
    snap();
    location.hash = f.hash;
    if (applyHash()) { if (state.view === 'p') state.view = 'q'; update(); toast(`「${f.name}」を開きました（保存したときと同じ問題）`); }
    else toast('このお気に入りは開けませんでした');
    return;
  }
  changeSettings(() => { Object.assign(state, { types: {}, cfgs: {}, terms: {}, tn: {}, variants: 1, ptitle: '', meta: true, paperSet: false }, structuredClone(f.s)); state.seed = newSeed(); state.ver = RULE_VER; state.variant = 0; });
  toast(`「${f.name}」を読み込みました（問題は新しく作成）`);
}
$('#favs').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  const list = favs();
  if (b.dataset.x !== undefined) {
    const f = list[+b.dataset.x];
    if (!confirm(`「${f.name}」を削除しますか？`)) return;
    list.splice(+b.dataset.x, 1); saveFavs(list); return;
  }
  const f = list[+b.dataset.i]; if (f) openFav(f);
});
/* 共有：お気に入りを文字にして受け渡す */
const FAV_HEAD = '計算プリント お気に入り:';
$('#btnFavShare').addEventListener('click', () => {
  const list = favs();
  $('#favText').value = list.length ? FAV_HEAD + btoa(unescape(encodeURIComponent(JSON.stringify(list)))) : '';
  $('#favText').placeholder = list.length ? '' : 'まだお気に入りがありません。受け取った文字をここに貼りつけてください。';
  $('#favShareErr').textContent = '';
  $('#dlgFavShare').showModal();
});
$('#favCopy').addEventListener('click', () => { if ($('#favText').value) copy($('#favText').value, 'お気に入りの共有用の文字をコピーしました'); });
$('#favImport').addEventListener('click', () => {
  const t = $('#favText').value.trim(), err = (m) => { $('#favShareErr').textContent = m; };
  let got;
  try { got = JSON.parse(decodeURIComponent(escape(atob(t.slice(t.indexOf(':') + 1).replace(/\s+/g, ''))))); } catch (e) { got = null; }
  if (!t.startsWith(FAV_HEAD) || !Array.isArray(got)) return err('読み込めませんでした。受け取った文字をすべて、そのまま貼りつけてください。');
  const ok = got.filter(f => f && typeof f.name === 'string' && (f.kind === 'print' ? typeof f.hash === 'string' : f.s && typeof f.s === 'object'));
  const list = favs(); let add = 0, skip = 0;
  for (const f of ok) {
    if (list.some(x => x.name === f.name && JSON.stringify(x.s || x.hash) === JSON.stringify(f.s || f.hash))) { skip++; continue; }
    let name = f.name.slice(0, 20), k = 2;
    while (list.some(x => x.name === name)) name = `${f.name.slice(0, 17)}(${k++})`;
    list.push({ name, kind: f.kind === 'print' ? 'print' : 'set', desc: String(f.desc || ''), ...(f.kind === 'print' ? { hash: f.hash } : { s: f.s }) });
    add++;
  }
  saveFavs(list);
  $('#dlgFavShare').close();
  toast(add ? `${add}件のお気に入りを追加しました${skip ? `（同じもの${skip}件は省略）` : ''}` : 'すでに同じお気に入りがあります');
});

/* 作成の記録：印刷したり共有したりしたプリントを、同じ問題で開き直せるように20件まで残す */
const HKEY = 'kpm-hist';
function hist() { try { return JSON.parse(localStorage.getItem(HKEY) || '[]'); } catch (e) { return []; } }
function recordHist() {
  if (!problems.length) return;
  const h = shareHash(), key = new URLSearchParams(h).get('c');
  const list = hist().filter(x => new URLSearchParams(x.hash).get('c') !== key);
  list.unshift({ hash: h, desc: metaText(problems), name: state.ptitle || '', t: Date.now() });
  try { localStorage.setItem(HKEY, JSON.stringify(list.slice(0, 20))); } catch (e) { /* ignore */ }
  renderHist();
}
function renderHist() {
  const list = hist();
  const when = (t) => { const d = new Date(t); return `${d.getMonth() + 1}/${d.getDate()} ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; };
  $('#hist').innerHTML = list.length ? list.map((x, i) => `<li><button data-h="${i}" title="${esc(x.desc)}"><span class="hwhen">${when(x.t)}</span><span class="hname">${esc(x.name || x.desc)}</span></button><button class="x" data-hx="${i}" aria-label="この記録を消す">×</button></li>`).join('')
    : '<li class="hnone">印刷・共有したプリントがここに残ります</li>';
}
$('#hist').addEventListener('click', (e) => {
  const list = hist(), x = e.target.closest('[data-hx]');
  if (x) { list.splice(+x.dataset.hx, 1); localStorage.setItem(HKEY, JSON.stringify(list)); renderHist(); return; }
  const b = e.target.closest('[data-h]'); if (!b) return;
  const h = list[+b.dataset.h]; if (!h) return;
  snap();
  location.hash = h.hash;
  if (applyHash()) { if (state.view === 'p') state.view = 'q'; update(); toast('前に作ったプリントを開きました（同じ問題）'); }
  else toast('このプリントは開けませんでした');
});
renderHist();

/* トースト */
let toastTimer;
/** お知らせを出す。label・fn があれば、押せるボタン（例：元に戻す）をつけて少し長く出す */
function toast(msg, label, fn) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  if (label) {
    const b = document.createElement('button'); b.className = 'toast-act'; b.textContent = label;
    b.addEventListener('click', () => { t.classList.remove('show'); fn(); });
    t.append(b);
  }
  t.classList.toggle('act', !!label);
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), label ? 6000 : 2200);
}

/* URL から読み込み */
function applyHash() {
  if (!location.hash) return false;
  const p = new URLSearchParams(location.hash.slice(1));
  const parsed = p.get('c') && fromCode(p.get('c'));
  if (!parsed) return false;
  Object.assign(state, parsed);
  if (p.has('t')) state.title = p.get('t');
  state.remedy = state.retry && p.has('rm') ? { tips: p.get('rm').split('_').filter(r => stepFromRef(r)).slice(0, 3) } : null;
  if (!state.retry) state.title = ['苦手克服プリント', '対策プリント'].includes(state.title) ? '計算プリント' : state.title.replace(/（(再練習|類題)）$/, '');
  if (p.has('col')) state.cols = p.get('col') === '2' ? 2 : 1;
  if (['a', 'b', 'd', 's', 'm', 'l'].includes(p.get('sp'))) state.space = p.get('sp');
  if (p.has('sc')) state.score = p.get('sc') === '1';
  state.ptitle = (p.get('pt') || '').slice(0, 30); state.ptFor = []; settleTitle(state.ptitle, false);
  if (p.has('mt')) state.meta = p.get('mt') !== '0';
  state.hint = { 1: 1, 2: 2 }[p.get('hn')] || 0;
  if (p.has('ed')) state.expDetail = p.get('ed') === '1';
  state.step = stepFromRef(p.get('st'), state.ver);
  // リンクのプリントの問題数が今の設定とちがうときは、次のステップもその数にそろえる
  if (state.step && !state.retry) { const n = total(), rec = stepCount(state.step.t, state.step.s); if (n && n !== (state.stepN || rec)) state.stepN = n === rec ? null : n; }
  state.variants = Math.min(VLETTERS.length - (state.variant || 0), Math.max(1, +p.get('vn') || 1));
  for (const e of (p.get('vr') || '').split(',')) { const m = /^([1-3]):(\d+)\.(\d+)$/.exec(e); if (m) state.rerolls[`${m[1]}:${m[2]}`] = +m[3]; }
  return true;
}
window.addEventListener('hashchange', () => {
  if (gradeFromHash()) return;
  if (location.hash.slice(1) === shareHash()) return;
  if (applyHash()) update();
});

let fitTimer;
window.addEventListener('resize', () => { clearTimeout(fitTimer); fitTimer = setTimeout(fitPages, 80); });

/* キーボード：Ctrl/⌘+P で印刷ダイアログ */
window.addEventListener('keydown', (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'p' && !$('#dlgPrint').open) {
    e.preventDefault(); $('#btnPrint').click();
  }
  // ⌘Z / Ctrl+Z：入力欄の中では、文字の取り消しにまかせる
  if ((e.metaKey || e.ctrlKey) && !e.shiftKey && e.key.toLowerCase() === 'z' && !e.target.closest('input, textarea, select, dialog')) {
    e.preventDefault(); undo();
  }
});

// iPhone・iPad（iPad は Mac と名のるので、タッチの数でも見分ける）
if (/iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1)) document.documentElement.classList.add('ios');
if (!PRACTICE) $('#viewTabs .ptab').remove();
{ const g = location.hash; applyHash(); update(); gradeFromHash(g); }
