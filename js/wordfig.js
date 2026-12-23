'use strict';
/* =========================================================
 *  文章題の図（テープ図・道のりの図・図形など）
 *  幅132 × 高さ（ふつう 68 まで）の SVG。4 が 1mm にあたる。
 *  わからない数は、文字の決め方を示す問題では x・y、自分で決める問題では「？」で書く（答えや式は書かない）。
 *  長さの割合は、実際の数とは合わせていない
 * ========================================================= */
const FW = 132;
const fEsc = (s) => String(s).replace(/[xy]/g, m => `<tspan class="wi">${m}</tspan>`);
/** 文字。o：a＝そろえ方（start / middle / end）、c＝クラス */
const fT = (x, y, s, a = 'middle', c = '') => `<text x="${x}" y="${y}" text-anchor="${a}"${c ? ` class="${c}"` : ''}>${fEsc(s)}</text>`;
const fL = (x1, y1, x2, y2, c = '') => `<path class="wl ${c}" d="M${x1} ${y1}L${x2} ${y2}"/>`;
const fR = (x, y, w, h, c = '') => `<rect class="wl ${c}" x="${x}" y="${y}" width="${w}" height="${h}"/>`;
const fP = (d, c = '') => `<path class="wl ${c}" d="${d}"/>`;
/** 矢印（先が三角） */
function fA(x1, y1, x2, y2, c = '') {
  const t = Math.atan2(y2 - y1, x2 - x1), p = (d) => `${(x2 - 6 * Math.cos(t + d)).toFixed(1)} ${(y2 - 6 * Math.sin(t + d)).toFixed(1)}`;
  return fL(x1, y1, x2, y2, c) + `<path class="wh2" d="M${x2} ${y2}L${p(0.42)}L${p(-0.42)}Z"/>`;
}
/** 長さを示す弧。up＝上がわ。文字の所は線を切る（「代金 510円」のすき間の線が、マイナスに見えないように） */
function fD(x1, x2, y, s, up = true) {
  const k = up ? -1 : 1, m = (x1 + x2) / 2, e = y + 6 * k;
  const w = s ? [...String(s)].reduce((n, c) => n + (c === ' ' ? 3 : /[\x21-\x7e]/.test(c) ? 6 : 9.8), 4) / 2 : 0;
  const l = Math.max(x1 + 9, m - w), r = Math.min(x2 - 9, m + w);
  return fP(`M${x1} ${y}Q${x1 + 3} ${e} ${x1 + 9} ${e}L${l} ${e}M${r} ${e}L${x2 - 9} ${e}Q${x2 - 3} ${e} ${x2} ${y}`, 'wd') + fT(m, e + 3.5, s);
}
/** テープ。parts：[幅, 上の行, 下の行, クラス] */
function fTape(x, y, h, parts) {
  let s = '';
  for (const [w, a, b, c] of parts) { s += fR(x, y, w, h, c || ''); if (a) s += fT(x + w / 2, y + (b ? h / 2 - 1.5 : h / 2 + 3.5), a); if (b) s += fT(x + w / 2, y + h / 2 + 9, b); x += w; }
  return s;
}
const fSvg = (h, s) => `<svg class="wsvg" viewBox="0 0 ${FW} ${h}" preserveAspectRatio="xMaxYMax meet" aria-hidden="true">${s}</svg>`;

const WF = {
  /** 2つの部分に分かれたテープ（上に全体の1つ目、下に2つ目） */
  two: (a, b, top, bottom, w = 66) => fSvg(56, fD(2, 130, 14, top) + fTape(2, 16, 25, [[w, ...a, 'wf1'], [128 - w, ...b]]) + (bottom ? fD(2, 130, 43, bottom, false) : '')),
  /** ax＋b＝c */
  plus: (a, b, c, X) => { const w = 92 / a; return fSvg(48, fD(2, 130, 14, c) + fTape(2, 16, 18, [...Array(a).fill([w, X, '', 'wf1']), [36, b]]) + fD(2, 94, 36, `${a}倍`, false)); },
  /** ax−b＝c */
  minus: (a, b, c, X) => { const w = 128 / a; return fSvg(58, fD(2, 130, 14, `${a}倍`) + fTape(2, 16, 16, Array(a).fill([w, X, '', 'wf1'])) + fTape(2, 35, 16, [[94, c], [34, `ひく${b}`, '', 'wda']])); },
  /** a(x＋b)＝c */
  times: (a, b, c, X) => fSvg(36, fD(2, 62, 14, '1つ分') + fTape(2, 16, 18, [[36, X, '', 'wf1'], [24, b]]) + fT(67, 29, `の ${a}倍が ${c}`, 'start')),
  /** ax−b＝cx＋d */
  equal: (a, b, c, d, X) => { const w = 128 / a, r = 128 - c * w, e = Math.min(26, r / 2); return fSvg(40, fTape(2, 2, 16, Array(a).fill([w, X, '', 'wf1'])) + fTape(2, 22, 16, [...Array(c).fill([w, X, '', 'wf1']), [r - e, d], [e, b, '', 'wda']])); },
  ribbon: (n, T, c, X) => { const w = 104 / n; return fSvg(51, fD(2, 130, 14, `${T}cm`) + fTape(2, 16, 16, [...Array(n).fill([w, '', '', 'wf1']), [24, `${c}`]]) + fD(2, 2 + w, 34, '', false) + fT(2 + w / 2 + (n > 5 ? 6 : 0), 49.5, `${X}cm`) + fT(130, 49.5, `残り ${c}cm`, 'end')); },
  /** 長方形。l＝縦、b＝横、m＝中の文字 */
  rect: (l, b, m, m2) => fSvg(60, fR(44, 3, 76, 42, 'wf1') + fT(40, 28, l, 'end') + fT(82, 56, b) + fT(82, m2 ? 22 : 28, m) + (m2 ? fT(82, 35, m2) : '')),
  share: (u, p, b, q, c) => fSvg(62, fD(2, 97, 14, `全部の${u}数`) + fTape(2, 16, 18, [[63, `${p}${u}ずつ`, '', 'wf1'], [32, `余り${b}`]]) + fTape(2, 40, 18, [[95, `${q}${u}ずつ`, '', 'wf1'], [33, `不足${c}`, '', 'wda']]) + fL(97, 14, 97, 60, 'wda')),
  age: (who, f, c, k, X) => fSvg(52, fT(1, 27, who, 'start') + fTape(14, 14, 16, [[74, `${f}歳`, '', 'wf1'], [36, `+${X}年`]]) + fT(1, 47, '子', 'start') + fTape(14, 34, 16, [[28, `${c}歳`, '', 'wf1'], [36, `+${X}年`]]) + fT(81, 46, `の${k}倍が${who}`, 'start') + fT(14, 9, `${who}と子は、同じだけ年をとる`, 'start', 'ws')),
  seq: (l, note, n2) => fSvg(n2 ? 58 : 46, l.map((s, i) => fR(4 + i * 48, 8, 28, 20, 'wf1') + fT(18 + i * 48, 21.5, s) + (i ? fA(-14 + i * 48, 18, 2 + i * 48, 18) + fT(-7 + i * 48, 12, '+1') : '')).join('') + fT(66, 42, note) + (n2 ? fT(66, 54.5, n2) : '')),
  pair: (a, b, d, note) => fSvg(46, fR(12, 8, 34, 20, 'wf1') + fT(29, 21.5, a) + fA(48, 18, 84, 18) + fT(66, 13, `+${d}`) + fR(86, 8, 34, 20) + fT(103, 21.5, b) + fT(66, 42, note)),
  chase: (v, V, g, X) => fSvg(66, fT(4, 9, '家', 'start') + fT(128, 9, '追いつく', 'end') + fL(8, 12, 8, 64, 'wda') + fL(122, 12, 122, 64, 'wda') + fA(8, 25, 120, 25) + fL(48, 21, 48, 29) + fT(28, 21, `${g}分`) + fT(85, 21, `${X}分`) + fT(65, 36, `弟 分速${v}m`) + fA(8, 53, 120, 53) + fT(65, 49, `${X}分`) + fT(65, 64, `兄 分速${V}m`)),
  ratio: (a, b, p, q, g, X) => { const w = Math.max(38, Math.min(90, 128 * p / (p + q))); return fSvg(54, fD(2, 2 + w, 14, p) + fD(2 + w, 130, 14, q) + fTape(2, 16, 18, [[w, a, '', 'wf1'], [128 - w, b]]) + fT(2 + w / 2, 47, g) + fT(66 + w / 2, 47, X)); },
  trip: (pl, a, b, t, X) => fSvg(64, fR(2, 22, 18, 18, 'wf1') + fT(11, 34.5, '家') + fR(98, 22, 32, 18, 'wf1') + fT(114, 34.5, pl) + fA(23, 24, 95, 24) + fT(59, 18, `行き ${a}`) + fA(95, 40, 23, 40) + fT(59, 52, `帰り ${b}`) + fT(59, 35.5, X) + fT(66, 63, `合わせて ${t}`)),
  sale: (p, T, X) => fSvg(50, fD(2, 130, 14, `定価 ${X}円`) + fTape(2, 16, 26, [[88, '代金', `${T}円`, 'wf1'], [40, `${p}％`, '引き', 'wda']])),
  profit: (p, d, g, X) => fSvg(74, fD(2, 130, 14, '定価') + fTape(2, 16, 18, [[64, `原価 ${X}円`, '', 'wf1'], [64, `原価の${p}％`]]) + fTape(2, 38, 18, [[64, '原価', '', 'wf1'], [24, '利益'], [40, `${d}円引`, '', 'wda']]) + fD(66, 90, 57, '', false) + fT(78, 72.5, `${g}円`)),
  /** 食塩水。l：[濃さ, 重さ] を3つ（2つ目の濃さが空なら水） */
  salt: (l) => fSvg(52, l.map(([p, g], i) => { const x = 3 + i * 47; return `<path class="wfill" d="M${x} 13H${x + 32}V34H${x}Z"/>` + fP(`M${x} 6V34H${x + 32}V6`) + fL(x, 13, x + 32, 13) + fT(x + 16, 27, p) + fT(x + 16, 46, g) + (i ? fT(x - 7.5, 26, i === 1 ? '+' : '→') : ''); }).join('')),
  digit: (a, b, note) => fSvg(50, [[6, a, b], [82, b, a]].map(([x, s, t]) => fT(x + 11, 9, '十') + fT(x + 33, 9, '一') + fR(x, 12, 22, 20, 'wf1') + fR(x + 22, 12, 22, 20) + fT(x + 11, 25.5, s) + fT(x + 33, 25.5, t)).join('') + fA(54, 22, 78, 22) + fT(28, 45, 'もとの数') + fT(104, 45, note)),
  bench: (p, b, q, e) => { const row = (y, n, last) => [0, 1].map(i => fR(2 + i * 23, y, 21, 14, 'wf1') + fT(12.5 + i * 23, y + 10.5, `${n}人`)).join('') + fT(54, y + 9, '…') + fR(62, y, 21, 14, 'wf1') + fT(72.5, y + 10.5, `${last}人`); return fSvg(50, row(4, p, p) + fT(87, 10, 'すわれない', 'start', 'ws') + fT(87, 20, `${b}人`, 'start') + row(30, q, e) + fT(87, 40, '最後の1脚', 'start', 'ws')); },
  diff: (S, D, X, Y) => fSvg(50, fT(1, 17, '大', 'start') + fTape(14, 4, 18, [[86, X, '', 'wf1']]) + fT(1, 41, '小', 'start') + fTape(14, 28, 18, [[52, Y]]) + fL(66, 22, 66, 46, 'wda') + fL(100, 22, 100, 46, 'wda') + fT(83, 41, `差${D}`) + fT(130, 29, `和${S}`, 'end')),
  mult: (S, a, c, X, Y) => { const w = 84 / a, more = c > 0; return fSvg(50, fT(1, 17, '大', 'start') + (more ? fTape(14, 4, 18, [[104, X, '', 'wf1']]) : fTape(14, 4, 18, [[62, X, '', 'wf1'], [22, `-${-c}`.replace('-', MINUS), '', 'wda']])) + fT(1, 41, '小', 'start') + fTape(14, 28, 18, [[w, Y], ...Array(a - 1).fill([w, '', '', 'wda'])]) + (more ? fT(108, 41, `+${c}`) : '') + fT(130, more ? 41 : 26, more ? '' : `和${S}`, 'end')).replace('0 0 132 50', '0 0 132 62').replace('</svg>', (more ? fT(66, 60, `大と小の和は ${S}`) : fT(66, 60, `大は小の${a}倍より ${-c} 小さい`)) + '</svg>'); },
  price: (a, b, u, m, n, S, k, l, T) => fSvg(58, [[2, m, n, S], [31, k, l, T]].map(([y, i, j, s]) => fTape(1, y, 25, [[51, a, `${i}${u}`, 'wf1'], [40, b, `${j}${u}`]]) + fT(131, y + 16, `${s}円`, 'end')).join('')),
  road: (v, V, D, t, X, Y) => fSvg(60, fD(10, 122, 14, `${D}m`) + fL(10, 24, 122, 24) + [10, 62, 122].map(x => fL(x, 19, x, 29)).join('') + fT(36, 35, X) + fT(92, 35, Y) + fT(35, 46, `歩く 分速${v}`) + fT(97, 46, `走る 分速${V}`) + fT(66, 58, `合わせて ${t}分`)).replace('</svg>', fT(4, 28, '家') + fT(128, 28, '駅') + '</svg>'),
  ages: (who, k, n, j, X, Y) => { const w = 112 / k; return fSvg(60, fT(1, 15, '子', 'start') + fTape(14, 3, 16, [[w, Y]]) + fT(1, 35, who, 'start') + fTape(14, 23, 16, Array(k).fill([w, '', '', 'wf1'])) + fT(130, 15, `今は ${k}倍`, 'end') + fT(66, 54, `${n}年後は ${j}倍になる`)); },
  table: (T, p, q, d, X, Y) => fSvg(56, [2, 20, 38, 54].map(y => fL(2, y, 130, y, y === 20 ? '' : 'wd')).join('') + [30, 62, 94].map(x => fL(x, 2, x, 54, 'wd')).join('') + [['', '男子', '女子', '全体'], ['昨年', X, Y, `${T}人`], ['増減', p, q, d]].map((r, i) => r.map((s, j) => (s ? fT(j ? 14 + j * 32 : 16, 14.5 + i * 17.5, s) : '')).join('')).join('')),
  lake: (D, a, b) => fSvg(63, [[33, '反対方向', `${a}分で出会う`, 1], [99, '同じ方向', `${b}分で追いつく`, 0]].map(([x, s, t, o]) => fT(x, 9, s) + `<circle class="wl wf1" cx="${x}" cy="30" r="18"/>` + fT(x, 31, `${D}m`, 'middle', 'ws') + `<circle class="wh2" cx="${x}" cy="48" r="2"/>` + fA(x + 5, 50.5, x + 19, 43) + (o ? fA(x - 5, 50.5, x - 19, 43) + fT(x + 24, 43, 'A') + fT(x - 24, 43, 'B') : fA(x + 3, 43.5, x + 11.5, 39.5) + fT(x + 24, 43, 'A') + fT(x + 1, 43.5, 'B', 'end', 'ws')) + fT(x, 61.5, t, 'middle', 'ws')).join('')),
  train: (P1, a, P2, b, X) => fSvg(62, fL(2, 22, 130, 22) + fR(34, 22, 64, 6, 'wf1') + fR(4, 13, 30, 9, 'wda') + fR(98, 13, 30, 9) + fT(19, 9, '始め') + fT(113, 9, '終わり') + fD(34, 98, 30, `${P1}m`, false) + fA(34, 17.5, 94, 17.5) + fT(64, 13, `${a}秒`) + fD(98, 128, 30, '', false) + fT(113, 46, `${X}m`) + fT(66, 58, `トンネル ${P2}m は ${b}秒`)),
  path: (a, b, X) => fSvg(66, fR(24, 14, 96, 40, 'wf1') + `<path class="wroad" d="M74 14h10v40h-10ZM24 32h96v9H24Z"/>` + fP('M74 14V32H24M84 14V32H120M74 54V41H24M84 54V41H120') + fT(21, 37, `${a}m`, 'end') + fT(72, 64.5, `${b}m`) + fT(79, 11, `${X}m`)),
  square: (a, b, X) => fSvg(66, fR(34, 4, 48, 48, 'wda') + fR(34, 16, 74, 36, 'wf1') + fL(82, 16, 82, 52, 'wda') + fT(31, 13, `${a}cm`, 'end') + fT(58, 63, `${X}cm`) + fT(97, 63, `${b}cm`) + fT(110, 12, '長方形', 'middle', 'ws') + fL(31, 4, 31, 16, 'wd')),
  box: (h, l, b) => fSvg(64, fR(36, 3, 70, 46, 'wf1') + [[36, 3], [94, 3], [36, 37], [94, 37]].map(([x, y]) => fR(x, y, 12, 12, 'wcut')).join('') + fL(48, 15, 94, 15, 'wda') + fL(48, 37, 94, 37, 'wda') + fL(48, 15, 48, 37, 'wda') + fL(94, 15, 94, 37, 'wda') + fT(33, 30, l, 'end') + fT(71, 61, b) + fT(109, 12.5, `${h}cm`, 'start')),
  move: (L, S) => fSvg(66, fR(40, 6, 48, 48) + `<path class="wtri" d="M40 24L40 54L58 54Z"/>` + fA(35, 8, 35, 22) + fA(42, 59, 56, 59) + fT(35, 6, 'A', 'end') + fT(36, 62, 'B', 'end') + fT(92, 62, 'C', 'start') + fT(92, 10, 'D', 'start') + fT(31, 28, 'P', 'end') + fT(62, 63, 'Q') + `<circle class="wh2" cx="40" cy="24" r="1.8"/><circle class="wh2" cx="58" cy="54" r="1.8"/>` + fT(92, 31, '1辺', 'start') + fT(92, 43, `${L}cm`, 'start')),
  ball: (v, h) => fSvg(62, fL(6, 54, 118, 54) + fP('M30 54Q62 -40 94 54', '') + fL(20, 22, 104, 22, 'wda') + fA(99, 53, 99, 23) + fA(99, 23, 99, 53) + fT(102, 41, `${h}m`, 'start') + [[42.2, 22], [81.8, 22]].map(([x, y]) => `<circle class="wh2" cx="${x}" cy="${y}" r="3"/>`).join('') + fT(38, 49, `秒速${v}m`, 'start', 'ws')),
  match: () => { const p = [[30, 8], [58, 8], [58, 36], [30, 36]]; let s = ''; for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) s += fL(...p[i], ...p[j]); return fSvg(46, s + p.map(([x, y]) => `<circle class="wdot" cx="${x}" cy="${y}" r="5"/>`).join('') + fT(70, 16, '4チームなら', 'start') + fT(70, 30, '線は6本', 'start') + fT(70, 43, '（線＝試合）', 'start', 'ws')); },
};
