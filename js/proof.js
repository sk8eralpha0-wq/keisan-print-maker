'use strict';
/* =========================================================
 *  図形の証明（中2：三角形の合同 / 中3：三角形の相似）
 *  1つの場面（SC・SM）に、点の位置・仮定・証明の行をまとめて書き、そこから
 *    合同条件を答える → 仮定と結論 → 等しい辺や角を見つける → 穴うめ → 証明を書く
 *  の問題を作る。点の名前・左右の向き・三角形の順番・□の場所は、問題ごとに変える
 *    P：点 / S：線分 / on：仮定（下の say を見る） / T：2つの三角形（対応する順） / L：証明の行 [理由, 左, 右] / c：条件 / th：最後に言うこと
 *  角は3文字（AMB＝∠AMB）、辺は2文字で書く
 *  p.sc＝場面の名前（版8から。1枚の中で同じ場面をさける）、p.pf＝穴うめの本文、p.wr＝証明を書く問題のしるし、p.sa＝短い答え（例題の枠で使う）
 * ========================================================= */
const PC = {
  sss: ['3組の辺', 'がそれぞれ等しい'], sas: ['2組の辺とその間の角', 'がそれぞれ等しい'], asa: ['1組の辺とその両端の角', 'がそれぞれ等しい'],
  rha: ['直角三角形の斜辺と1つの鋭角', 'がそれぞれ等しい'], rhs: ['直角三角形の斜辺と他の1辺', 'がそれぞれ等しい'],
  s3: ['3組の辺の比', 'がすべて等しい'], s2: ['2組の辺の比とその間の角', 'がそれぞれ等しい'], aa: ['2組の角', 'がそれぞれ等しい'],
};
const PTIP = {
  sss: '仮定の2組の辺のほかに、もう1組の等しい辺をさがします', sas: '2組の辺と、その「間の角」が等しいことを言います', asa: '1組の辺と、その「両端の角」が等しいことを言います',
  rha: '直角三角形では、斜辺と1つの鋭角が等しければ合同です。まず 90° の角を書きます', rhs: '直角三角形では、斜辺と他の1辺が等しければ合同です。まず 90° の角を書きます',
  s3: '対応する3組の辺の比を、それぞれ求めます', s2: '2組の辺の比と、その「間の角」が等しいことを言います', aa: '等しい角を2組見つければ、相似と言えます',
};
const NOTG = { 共通: 1, 対頂角: 1, 錯角: 1, 同位角: 1 }; // 図から見つける理由
const isoP = (w, h) => ({ A: [0, h], B: [-w, 0], C: [w, 0] });
const foot = (p, a, b) => { const d = [b[0] - a[0], b[1] - a[1]], t = ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2); return midP(a, b, t); };
const meetP = (a, b, c, d) => { const u = [b[0] - a[0], b[1] - a[1]], v = [d[0] - c[0], d[1] - c[1]], z = u[0] * v[1] - u[1] * v[0]; return midP(a, b, ((c[0] - a[0]) * v[1] - (c[1] - a[1]) * v[0]) / z); };
const paraP = (r) => { const w = r.int(9, 11), h = r.int(6, 7), s = r.pick([2, 3]); return { A: [s, h], B: [0, 0], C: [w, 0], D: [s + w, h] }; };

/* ======================= 合同の場面 ======================= */
const SC = {
  kite: (r) => ({ P: { A: [0, r.int(3, 5)], C: [0, -r.int(6, 8)], B: [-r.int(4, 5), 0] }, f: (p) => { p.D = [-p.B[0], 0]; }, S: 'AB BC CD DA AC', on: ['AB=AD', 'BC=DC'], T: ['ABC', 'ADC'], L: [['仮定', 'AB', 'AD'], ['仮定', 'BC', 'DC'], ['共通', 'AC', 'AC']], c: 'sss', th: ['ABC', 'ADC'] }),
  med: (r) => ({ P: { ...isoP(r.int(4, 6), r.int(7, 9)), M: [0, 0] }, S: 'AB BC CA AM', on: ['AB=AC', 'M:BC'], T: ['ABM', 'ACM'], L: [['仮定', 'AB', 'AC'], ['仮定', 'BM', 'CM'], ['共通', 'AM', 'AM']], c: 'sss', th: ['ABM', 'ACM'] }),
  bis: (r) => ({ P: { ...isoP(r.int(4, 6), r.int(7, 9)), D: [0, 0] }, S: 'AB BC CA AD', on: ['AB=AC', '∠BAD=CAD'], T: ['ABD', 'ACD'], L: [['仮定', 'AB', 'AC'], ['仮定', 'BAD', 'CAD'], ['共通', 'AD', 'AD']], c: 'sas', th: ['BD', 'CD'] }),
  perp: (r) => ({ P: { P: [0, r.int(6, 9)], A: [-r.int(4, 6), 0], M: [0, 0] }, f: (p) => { p.B = [-p.A[0], 0]; }, S: 'AB PM PA PB', on: ['AM=BM', 'PM⊥AB@M'], T: ['PAM', 'PBM'], L: [['仮定', 'AM', 'BM'], ['仮定', 'PMA', 'PMB', 90], ['共通', 'PM', 'PM']], c: 'sas', th: ['PA', 'PB'] }),
  fan: (r) => ({ P: { B: [-r.int(6, 8), 0], D: [r.int(3, 5), 0], A: [0, r.int(4, 5)] }, f: (p) => { p.C = [0, -p.A[1]]; }, S: 'AB BC CD DA BD', on: ['∠ABD=CBD', '∠ADB=CDB'], T: ['ABD', 'CBD'], L: [['仮定', 'ABD', 'CBD'], ['仮定', 'ADB', 'CDB'], ['共通', 'BD', 'BD']], c: 'asa', th: ['AB', 'CB'] }),
  mid2: (r) => ({ P: { O: [0, 0], A: [-r.int(5, 7), 4], B: [-r.int(4, 6), -4] }, f: (p) => { p.C = [-p.A[0], -4]; p.D = [-p.B[0], 4]; }, S: 'AC BD AB CD', on: ['AO=CO', 'BO=DO'], T: ['ABO', 'CDO'], L: [['仮定', 'AO', 'CO'], ['仮定', 'BO', 'DO'], ['対頂角', 'AOB', 'COD']], c: 'sas', th: ['AB', 'CD'] }),
  par: (r) => ({ P: { O: [0, 0], A: [-r.int(3, 6), 4], B: [r.int(4, 6), 4] }, f: (p) => { p.D = [-p.A[0], -4]; p.C = [-p.B[0], -4]; }, S: 'AB CD AD BC', on: ['AB∥CD', 'AO=DO'], T: ['ABO', 'DCO'], L: [['仮定', 'AO', 'DO'], ['対頂角', 'AOB', 'DOC'], ['錯角', 'BAO', 'CDO']], c: 'asa', th: ['BO', 'CO'] }),
  trap: (r) => ({ P: paraP(r), S: 'AB BC CD DA AC', on: ['AD∥BC', 'AD=BC'], T: ['ABC', 'CDA'], L: [['仮定', 'BC', 'DA'], ['錯角', 'ACB', 'CAD'], ['共通', 'AC', 'CA']], c: 'sas', th: ['AB', 'CD'] }),
  pdef: (r) => ({ P: paraP(r), S: 'AB BC CD DA AC', on: ['AB∥DC', 'AD∥BC'], T: ['ABC', 'CDA'], L: [['錯角', 'BAC', 'DCA'], ['錯角', 'ACB', 'CAD'], ['共通', 'AC', 'CA']], c: 'asa', th: ['AB', 'CD'] }),
  pdia: (r) => ({ P: paraP(r), f: (p) => { p.O = midP(p.A, p.C); }, S: 'AB BC CD DA AC BD', pre: '平行四辺形 ABCD で、', on: [], T: ['ABO', 'CDO'], L: [['対辺', 'AB', 'CD'], ['錯角', 'BAO', 'DCO'], ['錯角', 'ABO', 'CDO']], c: 'asa', th: ['AO', 'CO'] }),
  abis: (r) => ({ P: { O: [0, 0], P: [9, 0], A: pol([0, 0], 9 * Math.cos(rad(28)), 28) }, f: (p) => { p.B = [p.A[0], -p.A[1]]; }, S: 'OA OB OP PA PB', x: 'OA OB', on: ['∠AOP=BOP', 'PA⊥OA@A', 'PB⊥OB@B'], T: ['AOP', 'BOP'], L: [['仮定', 'OAP', 'OBP', 90], ['共通', 'OP', 'OP'], ['仮定', 'AOP', 'BOP']], c: 'rha', th: ['PA', 'PB'] }),
  aeq: (r) => ({ ...SC.abis(r), on: ['PA=PB', 'PA⊥OA@A', 'PB⊥OB@B'], L: [['仮定', 'OAP', 'OBP', 90], ['共通', 'OP', 'OP'], ['仮定', 'PA', 'PB']], c: 'rhs', th: ['AOP', 'BOP'] }),
  alt: (r) => ({ P: isoP(r.int(5, 6), r.int(8, 9)), f: (p) => { p.D = foot(p.B, p.A, p.C); p.E = foot(p.C, p.A, p.B); }, S: 'AB BC CA BD CE', on: ['AB=AC', 'BD⊥AC@D', 'CE⊥AB@E'], T: ['ABD', 'ACE'], L: [['仮定', 'ADB', 'AEC', 90], ['仮定', 'AB', 'AC'], ['共通', 'BAD', 'CAE']], c: 'rha', th: ['AD', 'AE'] }),
  alt2: (r) => ({ ...SC.alt(r), T: ['BCD', 'CBE'], L: [['仮定', 'BDC', 'CEB', 90], ['共通', 'BC', 'CB'], ['底角', 'BCD', 'CBE']], th: ['BD', 'CE'] }),
  mdis: (r) => ({ P: { ...isoP(r.int(5, 6), r.int(7, 8)), M: [0, 0] }, f: (p) => { p.D = foot(p.M, p.A, p.B); p.E = foot(p.M, p.A, p.C); }, S: 'AB BC CA MD ME', on: ['M:BC', 'MD=ME', 'MD⊥AB@D', 'ME⊥AC@E'], T: ['BMD', 'CME'], L: [['仮定', 'BDM', 'CEM', 90], ['仮定', 'BM', 'CM'], ['仮定', 'MD', 'ME']], c: 'rhs', th: ['DBM', 'ECM'] }),
  cut: (r) => { const t = r.pick([0.35, 0.45]); return { P: isoP(r.int(5, 6), r.int(8, 9)), f: (p) => { p.D = midP(p.B, p.A, t); p.E = midP(p.C, p.A, t); }, S: 'AB BC CA CD BE', on: ['AB=AC', 'BD=CE'], T: ['DBC', 'ECB'], L: [['仮定', 'BD', 'CE'], ['共通', 'BC', 'CB'], ['底角', 'DBC', 'ECB']], c: 'sas', th: ['CD', 'BE'] }; },
  cut2: (r) => ({ ...SC.cut(r), on: ['AB=AC', 'AD=AE'], T: ['ABE', 'ACD'], L: [['仮定', 'AB', 'AC'], ['仮定', 'AE', 'AD'], ['共通', 'BAE', 'CAD']], th: ['BE', 'CD'] }),
  pef: (r) => ({ P: paraP(r), f: (p) => { p.E = midP(p.B, p.D, 0.34); p.F = midP(p.D, p.B, 0.34); }, S: 'AB BC CD DA BD AE CF', pre: '平行四辺形 ABCD で、', on: ['BE=DF'], T: ['ABE', 'CDF'], L: [['対辺', 'AB', 'CD'], ['仮定', 'BE', 'DF'], ['錯角', 'ABE', 'CDF']], c: 'sas', th: ['AE', 'CF'] }),
  pperp: (r) => ({ P: paraP(r), f: (p) => { p.E = foot(p.A, p.B, p.D); p.F = foot(p.C, p.B, p.D); }, S: 'AB BC CD DA BD AE CF', pre: '平行四辺形 ABCD で、', on: ['AE⊥BD@E', 'CF⊥BD@F'], T: ['ABE', 'CDF'], L: [['仮定', 'AEB', 'CFD', 90], ['対辺', 'AB', 'CD'], ['錯角', 'ABE', 'CDF']], c: 'rha', th: ['AE', 'CF'] }),
  sq: (r) => { const t = r.pick([3, 4, 5]); return { P: { A: [0, 8], B: [0, 0], C: [8, 0], D: [8, 8], E: [t, 0], F: [8, t] }, S: 'AB BC CD DA AE BF', pre: '正方形 ABCD で、', on: ['BE=CF'], T: ['ABE', 'BCF'], L: [['正方形の辺', 'AB', 'BC'], ['仮定', 'BE', 'CF'], ['正方形の角', 'ABE', 'BCF', 90]], c: 'sas', th: ['AE', 'BF'] }; },
  eq2: (r) => { const s = r.pick([8, 9]), t = r.pick([5, 6]); return { P: { C: [0, 0], B: [-s, 0], D: [t, 0], A: pol([0, 0], s, 120), E: pol([0, 0], t, 60) }, S: 'AB BD CA CE DE AD BE', pre: '△ABC と △CDE は正三角形です。', on: [], T: ['ACD', 'BCE'], L: [['正三角形の辺', 'AC', 'BC'], ['正三角形の辺', 'CD', 'CE'], ['60°＋∠ACE', 'ACD', 'BCE']], c: 'sas', th: ['AD', 'BE'] }; },
};
/* ======================= 相似の場面 ======================= */
const triP = (r) => ({ A: [r.int(3, 6), 9], B: [0, 0], C: [r.int(9, 11), 0] });
const crossP = (r) => { const k = r.pick([1.4, 1.6]), a = [-r.int(3, 4), 3.4], b = [r.int(3, 4), 3.4]; return { O: [0, 0], A: a, B: b, D: [-a[0] * k, -a[1] * k], C: [-b[0] * k, -b[1] * k] }; };
const SM = {
  de: (r) => { const t = r.pick([0.45, 0.55, 0.6]); return { P: triP(r), f: (p) => { p.D = midP(p.A, p.B, t); p.E = midP(p.A, p.C, t); }, S: 'AB BC CA DE', on: ['DE∥BC'], T: ['ADE', 'ABC'], L: [['共通', 'DAE', 'BAC'], ['同位角', 'ADE', 'ABC']], c: 'aa' }; },
  hour: (r) => ({ P: crossP(r), S: 'AB CD AD BC', on: ['AB∥CD'], T: ['ABO', 'DCO'], L: [['対頂角', 'AOB', 'DOC'], ['錯角', 'BAO', 'CDO']], c: 'aa' }),
  alt: (r) => { const a = r.pick([100, 110, 118]); return { P: { B: [-6, 0], C: [6, 0], A: pol([0, 0], 6, a) }, f: (p) => { p.D = [p.A[0], 0]; }, S: 'AB BC CA AD', on: ['∠BAC=90', 'AD⊥BC@D'], T: ['ABC', 'DBA'], L: [['仮定', 'BAC', 'BDA', 90], ['共通', 'ABC', 'DBA']], c: 'aa' }; },
  alt2: (r) => ({ ...SM.alt(r), T: ['ABC', 'DAC'], L: [['仮定', 'BAC', 'ADC', 90], ['共通', 'ACB', 'DCA']] }),
  anti: (r) => { const k = r.pick([0.5, 0.58]); return { P: { A: [r.int(2, 3), 9], B: [0, 0], C: [r.int(9, 10), 0] }, f: (p) => { const b = dist(p.A, p.B), c = dist(p.A, p.C); p.D = midP(p.A, p.B, k * c / b); p.E = midP(p.A, p.C, k * b / c); }, S: 'AB BC CA DE', on: ['∠ABC=AED'], T: ['ABC', 'AED'], L: [['共通', 'BAC', 'EAD'], ['仮定', 'ABC', 'AED']], c: 'aa' }; },
  feet: (r) => ({ P: { A: [r.int(4, 5), 9], B: [0, 0], C: [r.int(10, 11), 0] }, f: (p) => { p.D = foot(p.B, p.A, p.C); p.E = foot(p.C, p.A, p.B); }, S: 'AB BC CA BD CE', on: ['BD⊥AC@D', 'CE⊥AB@E'], T: ['ABD', 'ACE'], L: [['仮定', 'ADB', 'AEC', 90], ['共通', 'BAD', 'CAE']], c: 'aa' }),
  rat: (r) => { const [m, n] = r.pick([[1, 2], [2, 3], [3, 4]]), u = r.int(2, 4), v = u + 1, O = [0, 0]; return { P: { O, A: pol(O, m * u, 142), C: pol(O, n * u, -38), B: pol(O, m * v, 218), D: pol(O, n * v, 38) }, S: 'AC BD AB CD', on: [], len: { AO: m * u, CO: n * u, BO: m * v, DO: n * v }, T: ['ABO', 'CDO'], L: [['仮定', 'AO', 'CO', [m, n]], ['仮定', 'BO', 'DO', [m, n]], ['対頂角', 'AOB', 'COD']], c: 's2' }; },
  rat2: (r) => { const [b, c, k] = r.pick([[12, 10, 1 / 2], [10, 8, 1 / 2], [16, 12, 1 / 2], [12, 8, 1 / 2], [14, 10, 1 / 2], [12, 9, 1 / 3], [15, 12, 1 / 3], [18, 15, 2 / 3]]), [m, n] = k === 1 / 2 ? [2, 1] : k === 1 / 3 ? [3, 1] : [3, 2], A = [0, 0]; return { P: { A, B: pol(A, b, 242), C: pol(A, c, 298), D: pol(A, c * k, 242), E: pol(A, b * k, 298) }, S: 'AB BC CA DE', on: [], len: { AB: b, AC: c, AD: c * k, AE: b * k }, T: ['ABC', 'AED'], L: [['仮定', 'AB', 'AE', [m, n]], ['仮定', 'AC', 'AD', [m, n]], ['共通', 'BAC', 'EAD']], c: 's2' }; },
  circ: (r) => { const a = r.int(130, 145), b = r.int(205, 220), c = r.int(318, 330), d = r.int(35, 55), O = [0, 0]; return { P: { A: pol(O, 6, a), B: pol(O, 6, b), C: pol(O, 6, c), D: pol(O, 6, d) }, f: (p) => { p.P = meetP(p.A, p.C, p.B, p.D); }, S: 'AC BD AB CD', cir: 6, pre: 'A、B、C、D は円周上の点です。', on: [], T: ['ABP', 'DCP'], L: [['対頂角', 'APB', 'DPC'], ['弧BCの円周角', 'BAP', 'CDP']], c: 'aa' }; },
  para: (r) => { const t = r.pick([0.5, 0.6, 0.7]); return { P: paraP(r), f: (p) => { p.E = midP(p.A, p.D, t); p.F = meetP(p.A, p.C, p.B, p.E); }, S: 'AB BC CD DA AC BE', pre: '平行四辺形 ABCD で、', on: [], T: ['AEF', 'CBF'], L: [['対頂角', 'AFE', 'CFB'], ['錯角', 'EAF', 'BCF']], c: 'aa' }; },
  sq: (r) => { const t = r.pick([3, 4, 5]); return { P: { A: [0, 8], B: [0, 0], C: [8, 0], D: [8, 8], E: [t, 0], F: [8, t * (8 - t) / 8] }, S: 'AB BC CD DA AE EF', pre: '正方形 ABCD で、', on: ['AE⊥EF@E'], T: ['ABE', 'ECF'], L: [['正方形の角', 'ABE', 'ECF', 90], ['90°−∠AEB', 'BAE', 'CEF']], c: 'aa' }; },
  arc: (r) => { const x = r.int(48, 58), d = r.pick([-22, -14, 14, 22]), O = [0, 0]; return { P: { A: [0, 6], B: pol(O, 6, 270 - x), C: pol(O, 6, 270 + x), D: pol(O, 6, 270 + d) }, f: (p) => { p.E = meetP(p.A, p.D, p.B, p.C); }, S: 'AB BC CA AD BD', cir: 6, pre: 'A、B、C、D は円周上の点です。', on: ['AB=AC'], T: ['ABE', 'ADB'], L: [['共通', 'BAE', 'DAB'], ['等しい弧の円周角', 'ABE', 'ADB']], c: 'aa' }; },
};

/* ======================= 版8で足した場面 =======================
 *  版7までのコードは、上の SC・SM だけで作る（下の表は o.ver >= 8 のときだけ使う） */
const isoD = (r, d) => ({ ...isoP(r.int(4, 6), r.int(8, 9)), D: [0, d] });
const bisrP = (r) => { const b = r.int(7, 9), h = r.int(6, 8), A = [0, h], B = [-b, 0], D = [0, h * b / (b + Math.hypot(b, h))]; return { A, B, C: [0, 0], D, E: foot(D, A, B) }; };
const SC8 = {
  dart: (r) => ({ nr: 'D', P: isoD(r, r.pick([2.5, 3, 3.5])), S: 'AB AC BD CD AD', on: ['AB=AC', 'BD=CD'], T: ['ABD', 'ACD'], L: [['仮定', 'AB', 'AC'], ['仮定', 'BD', 'CD'], ['共通', 'AD', 'AD']], c: 'sss', th: ['BAD', 'CAD'] }),
  bisin: (r) => ({ nr: 'D', P: isoD(r, r.pick([2.5, 3, 3.5])), S: 'AB BC CA AD BD CD', on: ['AB=AC', '∠BAD=CAD'], T: ['ABD', 'ACD'], L: [['仮定', 'AB', 'AC'], ['仮定', 'BAD', 'CAD'], ['共通', 'AD', 'AD']], c: 'sas', th: ['BD', 'CD'] }),
  kite2: (r) => ({ ...SC.kite(r), on: ['AB=AD', '∠BAC=DAC'], L: [['仮定', 'AB', 'AD'], ['仮定', 'BAC', 'DAC'], ['共通', 'AC', 'AC']], c: 'sas', th: ['BC', 'DC'] }),
  bishi: (r) => ({ P: isoD(r, 0), S: 'AB BC CA AD', on: ['∠BAD=CAD', 'AD⊥BC@D'], T: ['ABD', 'ACD'], L: [['仮定', 'BAD', 'CAD'], ['仮定', 'ADB', 'ADC', 90], ['共通', 'AD', 'AD']], c: 'asa', th: ['AB', 'AC'] }),
  rad1: (r) => { const a = r.int(48, 62), O = [0, 0]; return { P: { O, A: pol(O, 6, 270 - a), B: pol(O, 6, 270 + a) }, f: (p) => { p.M = midP(p.A, p.B); }, S: 'OA OB AB OM', cir: 6, pre: 'A、B は円 O の周上の点です。', on: ['M:AB'], T: ['OAM', 'OBM'], L: [['円の半径', 'OA', 'OB'], ['仮定', 'AM', 'BM'], ['共通', 'OM', 'OM']], c: 'sss', th: ['AOM', 'BOM'] }; },
  rh: (r) => { const h = r.int(4, 5), w = r.int(6, 8); return { P: { A: [0, h], B: [-w, 0], C: [0, -h], D: [w, 0] }, S: 'AB BC CD DA BD', pre: 'ひし形 ABCD で、', on: [], T: ['ABD', 'CBD'], L: [['ひし形の辺', 'AB', 'CB'], ['ひし形の辺', 'AD', 'CD'], ['共通', 'BD', 'BD']], c: 'sss', th: ['ABD', 'CBD'] }; },
  rect2: (r) => { const w = r.int(9, 11), h = r.int(5, 7); return { P: { A: [0, h], B: [0, 0], C: [w, 0], D: [w, h] }, S: 'AB BC CD DA AC BD', pre: '長方形 ABCD で、', on: [], T: ['ABC', 'DCB'], L: [['長方形の対辺', 'AB', 'DC'], ['共通', 'BC', 'CB'], ['長方形の角', 'ABC', 'DCB', 90]], c: 'sas', th: ['AC', 'DB'] }; },
  par2: (r) => ({ ...SC.par(r), on: ['AB∥CD', 'AB=DC'], L: [['仮定', 'AB', 'DC'], ['錯角', 'BAO', 'CDO'], ['錯角', 'ABO', 'DCO']], th: ['AO', 'DO'] }),
  zed: (r) => { const a = r.int(6, 7), c = r.pick([1.5, 2]), x = r.int(2, 4), h = r.int(5, 6); return { P: { A: [-x, h], B: [-a, 0], C: [c, 0], D: [x, -h], E: [a, 0], F: [-c, 0] }, S: 'AB AC DE DF BE', on: ['AB∥DE', 'AB=DE', 'BC=EF'], T: ['ABC', 'DEF'], L: [['仮定', 'AB', 'DE'], ['仮定', 'BC', 'EF'], ['錯角', 'ABC', 'DEF']], c: 'sas', th: ['AC', 'DF'] }; },
  slide: (r) => { const t = r.int(5, 6), w = r.int(8, 9), x = r.int(3, 4), h = r.int(6, 7); return { P: { A: [x, h], B: [0, 0], C: [w, 0], D: [x + t, h], E: [t, 0], F: [w + t, 0] }, S: 'AB AC DE DF BF', on: ['AB∥DE', 'AC∥DF', 'BC=EF'], T: ['ABC', 'DEF'], L: [['仮定', 'BC', 'EF'], ['同位角', 'ABC', 'DEF'], ['同位角', 'ACB', 'DFE']], c: 'asa', th: ['AB', 'DE'] }; },
  pext: (r) => ({ P: paraP(r), f: (p) => { p.E = midP(p.C, p.D); p.F = [2 * p.E[0] - p.A[0], 0]; }, S: 'AB BF CD DA AF', pre: '平行四辺形 ABCD で、F は AE と BC の延長の交点です。', on: ['E:CD'], T: ['ADE', 'FCE'], L: [['仮定', 'DE', 'CE'], ['対頂角', 'AED', 'FEC'], ['錯角', 'ADE', 'FCE']], c: 'asa', th: ['AD', 'FC'] }),
  pdia2: (r) => { const t = r.pick([0.25, 0.3, 0.7]); return { P: paraP(r), f: (p) => { p.O = midP(p.A, p.C); p.E = midP(p.A, p.D, t); p.F = midP(p.C, p.B, t); }, S: 'AB BC CD DA AC EF', pre: '平行四辺形 ABCD で、EF は O を通ります。', on: ['O:AC'], T: ['AOE', 'COF'], L: [['仮定', 'AO', 'CO'], ['対頂角', 'AOE', 'COF'], ['錯角', 'OAE', 'OCF']], c: 'asa', th: ['OE', 'OF'] }; },
  rt2: (r) => { const w = r.int(9, 11), h = r.int(6, 7); return { P: { A: [0, h], B: [0, 0], C: [w, 0], D: [w, h] }, S: 'AB BC CD AC BD', on: ['AB⊥BC@B', 'DC⊥BC@C', 'AC=DB'], T: ['ABC', 'DCB'], L: [['仮定', 'ABC', 'DCB', 90], ['仮定', 'AC', 'DB'], ['共通', 'BC', 'CB']], c: 'rhs', th: ['AB', 'DC'] }; },
  mbd: (r) => ({ P: { M: [0, 0], A: pol([0, 0], 7, r.pick([58, 62, 66])), B: [-6, 0], C: [6, 0] }, f: (p) => { p.D = foot(p.B, p.M, p.A); p.E = foot(p.C, p.M, p.A); }, S: 'BC AD BD CE', on: ['M:BC', 'BD⊥AD@D', 'CE⊥AD@E'], T: ['BMD', 'CME'], L: [['仮定', 'BDM', 'CEM', 90], ['仮定', 'BM', 'CM'], ['対頂角', 'BMD', 'CME']], c: 'rha', th: ['BD', 'CE'] }),
  hl: (r) => ({ P: isoD(r, 0), S: 'AB BC CA AD', on: ['AB=AC', 'AD⊥BC@D'], T: ['ABD', 'ACD'], L: [['仮定', 'ADB', 'ADC', 90], ['仮定', 'AB', 'AC'], ['共通', 'AD', 'AD']], c: 'rhs', th: ['BD', 'CD'] }),
  bisr: (r) => ({ P: bisrP(r), S: 'AB BC CA BD DE', on: ['∠CBD=EBD', 'DC⊥BC@C', 'DE⊥AB@E'], T: ['BCD', 'BED'], L: [['仮定', 'BCD', 'BED', 90], ['共通', 'BD', 'BD'], ['仮定', 'CBD', 'EBD']], c: 'rha', th: ['CD', 'ED'] }),
  bisr2: (r) => ({ P: bisrP(r), S: 'AB BC CA BD DE', on: ['BC=BE', 'DC⊥BC@C', 'DE⊥AB@E'], T: ['BCD', 'BED'], L: [['仮定', 'BCD', 'BED', 90], ['共通', 'BD', 'BD'], ['仮定', 'BC', 'BE']], c: 'rhs', th: ['CBD', 'EBD'] }),
  rot: (r) => { const a = r.pick([30, 35, 55, 60]), A = [0, 0]; return { P: { A, B: pol(A, 8, a + 90), C: pol(A, 8, a) }, f: (p) => { p.D = [p.B[0], 0]; p.E = [p.C[0], 0]; }, S: 'AB CA BC DE BD CE', on: ['∠BAC=90', 'AB=AC', 'BD⊥DE@D', 'CE⊥DE@E'], T: ['ABD', 'CAE'], L: [['仮定', 'ADB', 'CEA', 90], ['仮定', 'AB', 'CA'], ['90°−∠BAD', 'ABD', 'CAE']], c: 'rha', th: ['BD', 'AE'] }; },
  rh2: (r) => { const a = r.int(62, 70), B = [0, 0], A = pol(B, 8, a); return { P: { A, B, C: [8, 0], D: [A[0] + 8, A[1]] }, f: (p) => { p.E = foot(p.A, p.B, p.C); p.F = foot(p.A, p.C, p.D); }, S: 'AB BC CD DA AE AF', pre: 'ひし形 ABCD で、', on: ['AE⊥BC@E', 'AF⊥CD@F'], T: ['ABE', 'ADF'], L: [['仮定', 'AEB', 'AFD', 90], ['ひし形の辺', 'AB', 'AD'], ['ひし形の対角', 'ABE', 'ADF']], c: 'rha', th: ['AE', 'AF'] }; },
  pside: (r) => { const t = r.pick([0.35, 0.4, 0.6]); return { P: paraP(r), f: (p) => { p.E = midP(p.A, p.B, t); p.F = midP(p.C, p.D, t); }, S: 'AB BC CD DA DE BF', pre: '平行四辺形 ABCD で、', on: ['AE=CF'], T: ['ADE', 'CBF'], L: [['対辺', 'AD', 'CB'], ['仮定', 'AE', 'CF'], ['対角', 'DAE', 'BCF']], c: 'sas', th: ['DE', 'BF'] }; },
  sq2: (r) => { const t = r.pick([3, 4, 5]); return { P: { A: [0, 8], B: [0, 0], C: [8, 0], D: [8, 8], E: [t, 0], F: [8, 8 - t] }, S: 'AB BC CD DA AE AF', pre: '正方形 ABCD で、', on: ['BE=DF'], T: ['ABE', 'ADF'], L: [['正方形の辺', 'AB', 'AD'], ['仮定', 'BE', 'DF'], ['正方形の角', 'ABE', 'ADF', 90]], c: 'sas', th: ['AE', 'AF'] }; },
  sq3: (r) => { const a = r.int(8, 9), t = r.pick([4, 5]); return { P: { A: [-a, a], B: [-a, 0], C: [0, 0], D: [0, a], E: [0, t], F: [t, t], P: [t, 0] }, nr: 'E', S: 'AB BP CD DA PF FE BE DP', pre: '四角形 ABCD と CPFE は正方形です。', on: [], T: ['BCE', 'DCP'], L: [['正方形の辺', 'BC', 'DC'], ['正方形の辺', 'CE', 'CP'], ['正方形の角', 'BCE', 'DCP', 90]], c: 'sas', th: ['BE', 'DP'] }; },
  eq3: (r) => { const t = r.pick([3, 3.5, 6]), C = [10, 0]; return { P: { A: pol([0, 0], 10, 60), B: [0, 0], C, D: [t, 0], E: pol(C, t, 120) }, S: 'AB BC CA AD BE', pre: '正三角形 ABC で、', on: ['BD=CE'], T: ['ABD', 'BCE'], L: [['正三角形の辺', 'AB', 'BC'], ['仮定', 'BD', 'CE'], ['正三角形の角', 'ABD', 'BCE']], c: 'sas', th: ['AD', 'BE'] }; },
  eq4: (r) => { const b = r.pick([6, 6.5]), c = r.pick([7, 7.5]), g = r.pick([60, 66, 72]), A = [0, 0]; return { P: { A, B: pol(A, b, 270 - g / 2), C: pol(A, c, 270 + g / 2), D: pol(A, b, 210 - g / 2), E: pol(A, c, 330 + g / 2) }, S: 'AB BC CA AD BD AE CE CD BE', pre: '△ABD と △ACE は正三角形です。', on: [], T: ['ADC', 'ABE'], L: [['正三角形の辺', 'AD', 'AB'], ['正三角形の辺', 'AC', 'AE'], ['60°＋∠BAC', 'DAC', 'BAE']], c: 'sas', th: ['CD', 'EB'] }; },
  iso2: (r) => ({ P: isoP(r.int(5, 6), r.int(8, 9)), f: (p) => { const a = dist(p.A, p.B), t = a / (a + dist(p.B, p.C)); p.D = midP(p.A, p.B, t); p.E = midP(p.A, p.C, t); }, S: 'AB BC CA CD BE', on: ['AB=AC', '∠ABE=EBC', '∠ACD=DCB'], T: ['DBC', 'ECB'], L: [['共通', 'BC', 'CB'], ['底角', 'DBC', 'ECB'], ['底角の半分', 'DCB', 'EBC']], c: 'asa', th: ['CD', 'BE'] }),
  rect: (r) => { const w = r.int(9, 11), h = r.int(6, 7); return { P: { A: [0, h], B: [0, 0], C: [w, 0], D: [w, h], E: [w / 2, 0] }, S: 'AB BC CD DA AE DE', pre: '長方形 ABCD で、', on: ['E:BC'], T: ['ABE', 'DCE'], L: [['長方形の対辺', 'AB', 'DC'], ['仮定', 'BE', 'CE'], ['長方形の角', 'ABE', 'DCE', 90]], c: 'sas', th: ['AE', 'DE'] }; },
  rad2: (r) => { const g = r.int(62, 80), a = r.int(140, 150), d = r.int(-14, -4), O = [0, 0]; return { P: { O, A: pol(O, 6, a), B: pol(O, 6, a + g), C: pol(O, 6, d + g), D: pol(O, 6, d) }, S: 'OA OB OC OD AB CD', cir: 6, pre: 'A、B、C、D は円 O の周上の点です。', on: ['AB=CD'], T: ['OAB', 'OCD'], L: [['円の半径', 'OA', 'OC'], ['円の半径', 'OB', 'OD'], ['仮定', 'AB', 'CD']], c: 'sss', th: ['AOB', 'COD'] }; },
};
const midT = (r) => ({ A: [r.int(2, 3), 8], B: [0, 0], C: [r.int(11, 13), 0] });
const extP = (r) => { const p = paraP(r), u = r.int(5, 7); p.E = [p.C[0] + u, 0]; p.F = meetP(p.A, p.E, p.C, p.D); return p; };
const bisP = (r, S, o) => { const x = r.int(50, 58), d = r.pick([-28, -18, 18, 28]), O = [0, 0]; return { P: { A: pol(O, 6, 90 + d), B: pol(O, 6, 270 - x), C: pol(O, 6, 270 + x), D: [0, -6] }, f: (p) => { p.E = meetP(p.A, p.D, p.B, p.C); }, S, cir: 6, pre: 'A、B、C、D は円周上の点です。', c: 'aa', ...o }; };
const SM8 = {
  ab: (r) => ({ P: midT(r), f: (p) => { p.D = midP(p.A, p.C, (dist(p.A, p.B) / dist(p.A, p.C)) ** 2); }, S: 'AB BC CA BD', on: ['∠ABD=ACB'], T: ['ABD', 'ACB'], L: [['共通', 'BAD', 'CAB'], ['仮定', 'ABD', 'ACB']], c: 'aa' }),
  rat3: (r) => { const [b, d, c, m, n] = r.pick([[6, 4, 9, 2, 3], [12, 8, 18, 2, 3], [4, 2, 8, 1, 2], [8, 4, 16, 1, 2], [6, 3, 12, 1, 2], [12, 9, 16, 3, 4], [10, 5, 20, 1, 2]]), A = [0, 0]; return { P: { A, B: pol(A, b, 235), C: pol(A, c, 305), D: pol(A, d, 305) }, S: 'AB BC CA BD', tl: 1, on: [], len: { AB: b, AC: c, AD: d }, T: ['ABD', 'ACB'], L: [['仮定', 'AB', 'AC', [m, n]], ['仮定', 'AD', 'AB', [m, n]], ['共通', 'BAD', 'CAB']], c: 's2' }; },
  rat4: (r) => { const [c, a, b, d, e, m, n] = r.pick([[12, 18, 15, 8, 10, 3, 2], [8, 16, 10, 4, 5, 2, 1], [6, 9, 12, 4, 8, 3, 2], [12, 16, 8, 9, 6, 4, 3], [6, 12, 8, 3, 4, 2, 1]]), x = (c * c + a * a - b * b) / (2 * a); return { P: { A: [x, Math.sqrt(c * c - x * x)], B: [0, 0], C: [a, 0], D: [d, 0] }, S: 'AB BC CA AD', tl: 1, on: [], len: { AB: c, BC: a, CA: b, BD: d, AD: e }, T: ['ABC', 'DBA'], L: [['仮定', 'AB', 'DB', [m, n]], ['仮定', 'BC', 'BA', [m, n]], ['仮定', 'CA', 'AD', [m, n]]], c: 's3' }; },
  midp: (r) => ({ P: triP(r), f: (p) => { p.D = midP(p.A, p.B); p.E = midP(p.A, p.C); }, S: 'AB BC CA DE', on: ['D:AB', 'E:AC'], T: ['ADE', 'ABC'], L: [['仮定', 'AD', 'AB', [1, 2]], ['仮定', 'AE', 'AC', [1, 2]], ['共通', 'DAE', 'BAC']], c: 's2' }),
  rt2: (r) => { const a = r.pick([75, 95, 105]), t = r.pick([0.5, 0.6]); return { P: { B: [-6, 0], C: [6, 0], A: pol([0, 0], 6, a) }, f: (p) => { p.D = midP(p.B, p.A, t); p.E = [p.D[0], 0]; }, S: 'AB BC CA DE', on: ['∠BAC=90', 'DE⊥BC@E'], T: ['ABC', 'EBD'], L: [['仮定', 'BAC', 'BED', 90], ['共通', 'ABC', 'EBD']], c: 'aa' }; },
  orth: (r) => ({ P: { A: [r.pick([4.5, 5, 6]), 9], B: [0, 0], C: [r.int(10, 11), 0] }, f: (p) => { p.D = foot(p.B, p.A, p.C); p.E = foot(p.C, p.A, p.B); p.F = meetP(p.B, p.D, p.C, p.E); }, S: 'AB BC CA BD CE', on: ['BD⊥AC@D', 'CE⊥AB@E'], T: ['BEF', 'CDF'], L: [['仮定', 'BEF', 'CDF', 90], ['対頂角', 'BFE', 'CFD']], c: 'aa' }),
  rot: (r) => { const a = r.pick([32, 38, 44]), A = [0, 0]; return { P: { A, B: pol(A, r.pick([6, 6.5]), a + 90), C: pol(A, r.pick([8.5, 9.5]), a) }, f: (p) => { p.D = [p.B[0], 0]; p.E = [p.C[0], 0]; }, S: 'AB CA BC DE BD CE', on: ['∠BAC=90', 'BD⊥DE@D', 'CE⊥DE@E'], T: ['ABD', 'CAE'], L: [['仮定', 'ADB', 'CEA', 90], ['90°−∠BAD', 'ABD', 'CAE']], c: 'aa' }; },
  eqd: (r) => { const t = r.pick([3, 4, 6, 7]), C = [10, 0]; return { P: { A: pol([0, 0], 10, 60), B: [0, 0], C, D: [t, 0], E: pol(C, t * (10 - t) / 10, 120) }, S: 'AB BC CA AD DE', pre: '正三角形 ABC で、∠ADE＝60° です。', on: [], T: ['ABD', 'DCE'], L: [['正三角形の角', 'ABD', 'DCE'], ['120°−∠ADB', 'BAD', 'CDE']], c: 'aa' }; },
  trap: (r) => { const x = r.int(2, 3), u = r.int(4, 6); return { P: { A: [x, 6], B: [0, 0], C: [r.int(10, 12), 0], D: [x + u, 6] }, f: (p) => { p.O = meetP(p.A, p.C, p.B, p.D); }, S: 'AB BC CD DA AC BD', on: ['AD∥BC'], T: ['ADO', 'CBO'], L: [['対頂角', 'AOD', 'COB'], ['錯角', 'DAO', 'BCO']], c: 'aa' }; },
  pext: (r) => ({ P: extP(r), S: 'AB BE CD DA AE', pre: '平行四辺形 ABCD で、E は BC の延長上の点、F は AE と CD の交点です。', on: [], T: ['ADF', 'ECF'], L: [['対頂角', 'AFD', 'EFC'], ['錯角', 'DAF', 'CEF']], c: 'aa' }),
  ext2: (r) => ({ ...SM8.pext(r), T: ['ABE', 'FCE'], L: [['共通', 'AEB', 'FEC'], ['同位角', 'ABE', 'FCE']] }),
  sec: (r) => { const Q = [-12, 0], cut = (a, k) => pol(Q, 12 * Math.cos(rad(a)) + k * Math.sqrt(36 - (12 * Math.sin(rad(a))) ** 2), a), a = r.int(15, 22), b = -r.int(12, 20); return { P: { P: Q, A: cut(a, -1), B: cut(a, 1), C: cut(b, -1), D: cut(b, 1) }, S: 'PB PD AD BC', cir: 6, pre: 'A、B、C、D は円周上の点です。', on: [], T: ['PAD', 'PCB'], L: [['共通', 'APD', 'CPB'], ['弧ACの円周角', 'ADP', 'CBP']], c: 'aa' }; },
  dia: (r) => { const a = r.pick([58, 66, 112, 120]); return { P: { A: [-6, 0], B: [6, 0], C: pol([0, 0], 6, a) }, f: (p) => { p.D = [p.C[0], 0]; }, S: 'AB BC CA CD', cir: 6, pre: 'AB は円の直径で、C は円周上の点です。', on: ['CD⊥AB@D'], T: ['ABC', 'ACD'], L: [['直径の円周角と仮定', 'ACB', 'ADC', 90], ['共通', 'BAC', 'CAD']], c: 'aa' }; },
  bisc: (r) => bisP(r, 'AB BC CA AD CD', { on: ['∠BAE=DAC'], T: ['ABE', 'ADC'], L: [['仮定', 'BAE', 'DAC'], ['弧ACの円周角', 'ABE', 'ADC']] }),
  bisc2: (r) => bisP(r, 'AB BC CA AD BD', { on: ['∠BAD=CAD'], T: ['ABD', 'BED'], L: [['共通', 'ADB', 'BDE'], ['等しい弧の円周角', 'BAD', 'EBD']] }),
  fold: (r) => { const [h, w, b] = r.pick([[8, 10, 6], [12, 13, 5], [12, 15, 9]]); return { P: { A: [0, h], B: [0, 0], C: [w, 0], D: [w, h], F: [b, 0], E: [w, (w - b) * b / h] }, S: 'AB BC CD DA AF FE AE', pre: '長方形 ABCD を AE で折ると、D が BC 上の F に重なりました。', on: [], T: ['ABF', 'FCE'], L: [['長方形の角', 'ABF', 'FCE', 90], ['90°−∠AFB', 'BAF', 'CFE']], c: 'aa' }; },
};

/* ======================= 場面から問題を作る ======================= */
const PNAMES = [null, { A: 'P', B: 'Q', C: 'R', D: 'S', E: 'T', F: 'U', P: 'A' }, { A: 'E', B: 'F', C: 'G', D: 'H', E: 'K', F: 'L' }, { A: 'S', B: 'T', C: 'U', D: 'V', E: 'W', F: 'X', P: 'Y' }]; // 4つ目は版8から
const an3 = (s) => (/^[A-Z]{3}$/.test(s) ? '∠' + s : s); // 3文字は角
/** 点の名前・左右・三角形の順番を決める */
function pScene(r, table, ids, more, o) {
  const v8 = o.ver >= 8, all = v8 ? { ...table, ...(table === SM ? SM8 : SC8) } : table; // 版8から、場面・点の名前・上下の向きがふえた
  const id = r.pick(v8 ? [...ids, ...more] : ids), s0 = all[id](r), nmI = r.int(0, v8 ? 3 : 2), flip = r.chance(0.5), swap = r.chance(0.5), up = v8 && r.chance(0.25);
  if (s0.f) s0.f(s0.P);
  const M = PNAMES[nmI], R = (s) => (M ? s.replace(/[A-Z]/g, c => M[c] || c) : s), sw = (a) => (swap ? [a[1], a[0]] : a);
  const sim = /^(aa|s[23])$/.test(s0.c), s = {
    id, sim, sc: v8 ? (table === SM ? 'SM.' : 'SC.') + id : '', tl: s0.tl || id === 'rat2', nr: R(s0.nr || ''), mk: sim ? '∽' : '≡', c: s0.c, cir: s0.cir, k: [id, nmI, +flip, +swap, ...(v8 ? [+up] : [])],
    P: Object.fromEntries(Object.entries(s0.P).map(([k, p]) => [R(k), [flip ? -p[0] : p[0], up ? -p[1] : p[1]]])),
    S: s0.S.split(' ').map(R), x: s0.x ? s0.x.split(' ').map(R) : [], pre: R(s0.pre || ''), on: s0.on.map(R), T: sw(s0.T.map(R)),
    len: s0.len ? Object.fromEntries(Object.entries(s0.len).map(([k, v]) => [R(k), v])) : null,
    L: s0.L.map(([w, a, b, v]) => { const [p, q] = sw([a, b]); return { w: R(w), a: R(p), b: R(q), v: Array.isArray(v) ? sw(v) : v }; }),
  };
  if (s0.th) s.th = sw(s0.th.map(R));
  else { const [t, u] = s.T; s.th = [[t[0] + t[1], u[0] + u[1]], [t[0] + t[2], u[0] + u[2]]]; } // 相似：対応する辺の比
  return s;
}
/** 仮定の言い方 */
const say = (g) => { let m; return (m = /^(\w):(\w+)$/.exec(g)) ? `${m[1]} は ${m[2]} の中点` : (m = /^∠(\w+)=(\w+)$/.exec(g)) ? `∠${m[1]}＝${m[2] === '90' ? '90°' : '∠' + m[2]}` : g.replace(/@.$/, '').replace('=', '＝'); };
const sayOn = (s) => s.pre + (s.tl ? Object.entries(s.len).map(([z, v]) => `${z}＝${v}cm`).join('、') + ' のとき、' : s.len ? '図の長さのとき、' : s.on.length ? (s.on.map(say).join('、') + ' のとき、').replace('中点 の', '中点の') : '');
const sayT = (s) => `△${s.T[0]}${s.mk}△${s.T[1]}`;
const sayTh = (s) => (s.sim ? s.th.map(z => z.join('：')).join('＝') : s.th.map(an3).join('＝'));
/** 証明の1行（blank(文字, 種類) で□にする） */
const NUMS = '①②③';
function lineOf(l, bl = (x) => x) {
  if (Array.isArray(l.v)) return `${l.a}：${l.b}＝${bl(l.v.join('：'), 'v')}`;
  return `${an3(l.a)}＝${bl(an3(l.b), 'b')}${l.v ? '＝90°' : ''}`;
}
/** 図。marks：仮定の印をつける */
function pFig(s, marks, o = {}) {
  const g = geo(o), P = s.P, c = s.cir ? [0, 0] : meanP(s.S.join('').split('').map(k => P[k]));
  if (s.cir) g.circ([0, 0], s.cir);
  s.S.forEach(z => { const [a, b] = [P[z[0]], P[z[1]]]; g.seg(a, s.x.includes(z) ? midP(a, b, 1.22) : b); });
  let nt = 0, na = 0;
  const mid = (z) => Object.values(P).some(p => { const a = P[z[0]], b = P[z[1]]; return dist(a, p) > 1e-6 && dist(b, p) > 1e-6 && Math.abs(dist(a, p) + dist(p, b) - dist(a, b)) < 1e-6; });
  const pairT = (a, b) => { if (mid(a) || dist(midP(P[a[0]], P[a[1]]), midP(P[b[0]], P[b[1]])) < 1e-6) return; nt++; // とちゅうに点のある辺は、どこからどこまでの印か分からなくなるので、つけない
    [a, b].forEach(z => g.tick(P[z[0]], P[z[1]], nt)); }, pairA = (a, b) => { na++; [a, b].forEach(z => { for (let i = 0; i < na; i++) g.ang(P[z[1]], P[z[0]], P[z[2]], '', { r: 11 + i * 2.6 }); }); };
  s.on.forEach(q => {
    let m;
    if ((m = /^(\w)(\w)⊥(\w)(\w)@(\w)$/.exec(q))) { const v = m[5], a = m[1] === v ? m[2] : m[1], b = m[3] === v ? m[4] : m[3]; g.right(P[v], P[a], P[b]); }
    else if ((m = /^∠(\w)(\w)(\w)=90$/.exec(q))) g.right(P[m[2]], P[m[1]], P[m[3]]);
    else if (!marks) return;
    else if ((m = /^(\w):(\w)(\w)$/.exec(q))) pairT(m[2] + m[1], m[3] + m[1]);
    else if ((m = /^∠(\w+)=(\w+)$/.exec(q))) pairA(m[1], m[2]);
    else if ((m = /^(\w\w)=(\w\w)$/.exec(q))) pairT(m[1], m[2]);
    else if ((m = /^(\w)(\w)∥(\w)(\w)$/.exec(q))) { const f = (a, b) => (P[a][0] < P[b][0] || (P[a][0] === P[b][0] && P[a][1] < P[b][1]) ? [P[a], P[b]] : [P[b], P[a]]); g.para(...f(m[1], m[2]), 0.76).para(...f(m[3], m[4]), 0.76); }
  });
  // 長さ：交わる形は、三角形の外がわの端よりに書く。重なる形（rat2）は図が混みあうので、問題文に書く
  if (s.len && !s.tl) for (const [z, v] of Object.entries(s.len)) { const a = P[z[0]], b = P[z[1]]; g.side(a, b, cm(v), [b[0], b[1] + (a[1] > b[1] ? -99 : 99)], { t: 0.4 }); }
  // 名前：外がわの点は中心の反対、内がわの点はすいている所に
  const deg = (k) => s.S.filter(z => { const a = P[z[0]], b = P[z[1]], p = P[k], L = dist(a, b); return Math.abs(dist(a, p) + dist(p, b) - L) < 1e-6 * L && dist(a, p) > 1e-6 && dist(b, p) > 1e-6; }).length;
  for (const k of Object.keys(P)) if (deg(k) >= 2 || s.nr.includes(k) || dist(P[k], c) < 1e-6) g.near(P[k], k); else g.name(P[k], c, k);
  return g.fig();
}
const pq = (k, t) => `<span class="wq" data-k="${k.join(',')}">${t}</span>`;
const pj = (t) => (TXT ? t : `<span class="gja">${t}</span>`);
/** 図のある短い問題 */
const pBase = (o) => lazyFig({ ins: '', q: pq(o.k, o.q), gk: o.k.join(','), gr: true, geo: true, a: TXT ? o.at : pj(o.a), form: o.form || 'pf', steps: [dh(o.tip), ...o.st.map(([l, e]) => lbl(l) + pj(e))], ...(o.ex || {}) }, o.fig);
const full = (c) => PC[c].join('');
const stepsOf = (s, th) => [...s.L.map((l, i) => [l.w === '仮定' ? '仮定から' : (/^対[辺角]$/.test(l.w) ? '平行四辺形の' : l.w === '底角' ? '二等辺三角形の' : '') + l.w + 'だから', `${lineOf(l)} …${NUMS[i]}`]), [s.sim ? '相似条件' : '合同条件', full(s.c)], ['よって', sayT(s)], ...(th ? [[s.sim ? '対応する辺の比は等しいから' : s.th[0].length === 3 ? '対応する角は等しいから' : '対応する辺は等しいから', sayTh(s)]] : [])];
const thWhy = (s) => (s.sim ? '相似な図形の対応する辺の比は等しいから、' : `合同な図形の対応する${s.th[0].length === 3 ? '角' : '辺'}は等しいから、`);
const logS = (s) => { if (geo.log) geo.scene = s; return s; }; // 確認用

/** 仮定と結論 */
const pHypo = (table, ids, more) => (r, o) => {
  const s = logS(pScene(r, table, ids, more, o)), on = s.on.map(say), con = r.chance(0.5) ? sayT(s) : sayTh(s);
  return pBase({ k: [...s.k, con], q: `「${on.join('、')} ならば ${con}」の仮定と結論を書きなさい。`, fig: () => pFig(s, 1), a: `仮定 ${on.join('、')}<br>結論 ${con}`, at: [...on, con].join('，'), tip: '「〇〇 ならば △△」の、〇〇 の部分を仮定、△△ の部分を結論といいます', st: [['「ならば」の前が仮定', on.join('、')], ['「ならば」の後が結論', con]], ex: { sc: s.sc, sa: pj(`仮定 ${on.join('、')}　結論 ${con}`) } });
};
/** 仮定のほかに等しい辺・角 */
const pFind = (table, ids, more) => (r, o) => {
  const s = logS(pScene(r, table, ids, more, o)), l = s.L.find(z => NOTG[z.w]), t = lineOf(l);
  return pBase({ k: s.k, q: `${sayOn(s)}△${s.T[0]} と △${s.T[1]} で、ほかに等しい${l.a.length === 3 ? '角' : '辺'}を1組、理由といっしょに書きなさい。`, fig: () => pFig(s, 1), a: `${t}（${l.w}）`, at: `${t}，${l.w}`, tip: '重なっている辺や角は「共通」、向かい合う角は「対頂角」、平行線があれば「錯角・同位角」が等しくなります', st: [[l.w + 'だから', t]], ex: { sc: s.sc } });
};
/** 穴うめ */
const pFill = (table, ids, more, th) => (r, o) => {
  const s = logS(pScene(r, table, ids, more, o)), n = s.L.length, can = [];
  s.L.forEach((l, i) => { if (Array.isArray(l.v)) can.push([i, 'v']); else if (l.w !== '共通') can.push([i, 'b']); if (NOTG[l.w] || l.w === '底角' || l.w === '対辺' || l.w === '対角') can.push([i, 'w']); });
  const on = new Set(), take = n === 2 ? 2 : th ? 2 : 3;
  for (const c of r.shuffle([...can])) { if (on.size >= Math.min(take, can.length)) break; if ([...on].some(z => z[0] === String(c[0]))) continue; on.add(c[0] + c[1]); } // 1行に□は1つ
  const ans = [], box = (t, w) => { ans.push(t); return `<span class="pbx" style="--w:${w}mm"><b>${'アイウエオ'[ans.length - 1]}</b><span class="pba">${t}</span></span>`; };
  const rows = s.L.map((l, i) => `<div>${NUMS[i]} ${lineOf(l, (t, k) => (on.has(i + k) ? box(t, 15) : t))}<span class="nw">（${on.has(i + 'w') ? box(l.w, 15) : l.w}）</span></div>`);
  const cw = Math.round(PC[s.c][0].length * 3 + 5), cond = `<div>${NUMS.slice(0, n)}より、${box(PC[s.c][0], cw)}<span class="nw">${PC[s.c][1]}から、</span></div>`;
  const lastB = th && !s.sim ? `${an3(s.th[0])}＝${box(an3(s.th[1]), 15)}` : sayTh(s);
  const pf = `<div>△${s.T[0]} と △${s.T[1]} で、</div>${rows.join('')}${cond}<div>${sayT(s)}</div>${th ? `<div>${thWhy(s)}<span class="nw">${lastB}</span></div>` : ''}`;
  return pBase({ k: [...s.k, [...on].sort().join('')], q: `${sayOn(s)}${th ? sayTh(s) : sayT(s)} の証明`, fig: () => pFig(s, 1, { W: 128, H: 90 }), a: `<span class="pal">${ans.map((t, i) => `<span class="nw">${'アイウエオ'[i]} ${t}</span>`).join('　')}</span>`, at: ans.join('，'), tip: PTIP[s.c], st: stepsOf(s, th), ex: { sc: s.sc, pf, sa: pj(th ? sayTh(s) : sayT(s)) } });
};
/** 証明を書く */
const pWrite = (table, ids, more, th) => (r, o) => {
  const s = logS(pScene(r, table, ids, more, o)), n = s.L.length;
  const m = [`△${s.T[0]} と △${s.T[1]} で、`, ...s.L.map((l, i) => `${NUMS[i]} ${lineOf(l)}（${l.w}）`), `${NUMS.slice(0, n).split('').join('、')}より、${full(s.c)}から、`, sayT(s), ...(th ? [thWhy(s) + sayTh(s)] : [])];
  return pBase({ k: s.k, q: `${sayOn(s)}${th ? sayTh(s) : sayT(s)} であることを証明しなさい。${th ? `（△${s.T[0]} と △${s.T[1]} で考える）` : ''}`, fig: () => pFig(s, 0, { W: 150, H: 110 }), a: `<span class="pmd">${m.map(t => `<span>${t}</span>`).join('')}</span>`, at: full(s.c), tip: PTIP[s.c], st: stepsOf(s, th), ex: { sc: s.sc, wr: true, sa: pj(th ? sayTh(s) : sayT(s)) } });
};

/* ---------- 2つの三角形を見くらべる ---------- */
/** 三角形を回して（flip なら裏返して）右に置く */
const moveT = (p, a, flip, k = 1) => p.map(([x, y]) => { const u = (flip ? -x : x) * k, v = y * k; return [u * Math.cos(rad(a)) - v * Math.sin(rad(a)), u * Math.sin(rad(a)) + v * Math.cos(rad(a))]; });
/** 2つならべる図は、問題文の下に横長に置く（p.wd） */
const pairFig = (p, q, f) => { const dx = Math.max(...p.map(z => z[0])) - Math.min(...q.map(z => z[0])) + 0.7 * Math.max(...p.map(z => Math.abs(z[0] - p[1][0]))), d = Math.min(...p.map(z => z[1])) - Math.min(...q.map(z => z[1])), Z = q.map(z => [z[0] + dx, z[1] + d]), g = geo({ W: 300, H: 100 }).poly(p).poly(Z); [[p, 'ABC'], [Z, 'DEF']].forEach(([t, n]) => t.forEach((z, i) => g.name(z, meanP(t), n[i]))); f(g, p, Z); return g.fig(); };
/** 合同条件を答える */
function gCond(r) {
  const c = r.pick(['sss', 'sas', 'asa', 'rha', 'rhs']), rt = c[0] === 'r', B = rt ? r.pick([35, 40, 50, 55]) : r.int(42, 70), C = rt ? 90 : r.int(42, 70), tn = r.pick([0, -25, 25, 180, 155]), fl = r.chance(0.4); if (!rt && (Math.abs(B - C) < 6 || Math.abs(B + C - 90) < 5)) retry();
  const e = { AB: [0, 1], BC: [1, 2], CA: [2, 0] }, v = c === 'sss' ? ['AB', 'BC', 'CA'] : c === 'sas' ? ['AB', 'BC', 1] : c === 'asa' ? ['BC', 1, 2] : c === 'rha' ? ['AB', 1] : ['AB', r.pick(['BC', 'CA'])];
  return pBase({ k: [c, B, C, tn, +fl, v.join('')], q: '△ABC と △DEF は合同です。印をつけた所が等しいとき、合同条件を答えなさい。', fig: () => pairFig(triBC(B, C), moveT(triBC(B, C), tn, fl), (g, p, q) => { let nt = 0, na = 0; for (const z of v) if (typeof z === 'string') { nt++; for (const t of [p, q]) g.tick(t[e[z][0]], t[e[z][1]], nt); } else { na++; for (const t of [p, q]) for (let i = 0; i < na; i++) g.ang(t[z], t[(z + 1) % 3], t[(z + 2) % 3], '', { r: 11 + i * 2.6 }); } if (rt) for (const t of [p, q]) g.right(t[2], t[0], t[1]); }), a: full(c), at: full(c), tip: rt ? '直角三角形で、斜辺（90° の角に向かい合う辺）が等しいときは、直角三角形の合同条件を使います' : '印のついた辺と角の数を数えます。角は、辺の「間」か「両端」かを見ます', st: [['等しい所', c === 'sss' ? '辺が3組' : c === 'sas' ? '辺が2組と、その間の角' : c === 'asa' ? '辺が1組と、その両端の角' : c === 'rha' ? '90° の角と、斜辺と、1つの鋭角' : '90° の角と、斜辺と、ほかの1辺'], ['合同条件', full(c)]], ex: { wd: true } });
}
/** 合同な図形の対応する辺・角 */
function gCorr(r) {
  const ang = r.chance(0.5), tn = r.pick([0, -25, 25, 180, 160]), fl = r.chance(0.5), i = r.int(0, 2), nmS = ['AB', 'BC', 'CA'], nmD = ['DE', 'EF', 'FD'];
  if (ang) {
    const B = r.int(40, 75), C = r.int(40, 75), A = 180 - B - C, v = [A, B, C]; if (A < 38 || new Set(v).size < 3) retry();
    const j = [0, 1, 2].filter(z => z !== i), know = r.chance(0.5), sh = know ? [i, r.pick(j)] : j; // きく角をかくしたときは、三角形の内角の和も使う
    const st = know ? [[`∠${'DEF'[i]} に対応するのは ∠${'ABC'[i]}`, `${v[i]}°`]] : [[`∠${'DEF'[i]} に対応するのは ∠${'ABC'[i]}`, `180°−${v[j[0]]}°−${v[j[1]]}°＝${v[i]}°`]];
    return pBase({ k: ['a', A, B, i, tn, +fl, sh.join('')], q: `△ABC≡△DEF のとき、∠${'DEF'[i]} の大きさを求めなさい。`, fig: () => pairFig(triBC(B, C), moveT(triBC(B, C), tn, fl), (g, p) => sh.forEach(z => g.ang(p[z], p[(z + 1) % 3], p[(z + 2) % 3], v[z] + DEG))), a: `${v[i]}°`, at: String(v[i]), form: 'm-num', tip: '△ABC≡△DEF のとき、A と D、B と E、C と F が対応します', st, ex: { wd: true } });
  }
  const c = r.int(5, 9), a = r.int(6, 10), b = r.int(5, 9), v = [c, a, b]; if (new Set(v).size < 3 || Math.max(...v) > a + b + c - Math.max(...v) - 3) retry();
  const B = Math.acos((c * c + a * a - b * b) / (2 * a * c)) * 180 / Math.PI, T = triSAS(c, a, B);
  return pBase({ k: ['s', ...v, i, tn, +fl], q: `△ABC≡△DEF のとき、辺 ${nmD[i]} の長さを求めなさい。`, fig: () => pairFig(T, moveT(T, tn, fl), (g, p) => v.forEach((z, k) => g.side(p[k], p[(k + 1) % 3], cm(z), p[(k + 2) % 3]))), a: `${v[i]}cm`, at: String(v[i]), form: 'm-num', tip: '△ABC≡△DEF のとき、A と D、B と E、C と F が対応します', st: [[`${nmD[i]} に対応する辺は ${nmS[i]}`, `${v[i]}cm`]], ex: { wd: true } });
}
/** 相似条件を答える */
function sCond(r) {
  const c = r.pick(['s3', 's2', 'aa']), [m, n] = r.pick(c === 'aa' ? [[3, 4], [4, 5]] : c === 's2' ? [[2, 3], [3, 4]] : [[1, 2], [2, 3], [3, 4]]), u0 = r.shuffle([2, 3, 4, 5]).slice(0, 3), big = Math.max(...u0), ot = u0.filter(z => z !== big), u = [ot[0], big, ot[1]], tn = r.pick([0, 0, -20, 20]), fl = r.chance(0.3); if (Math.max(...u) >= u[0] + u[1] + u[2] - Math.max(...u)) retry();
  const B = c === 'aa' ? r.int(38, 58) : c === 's2' ? r.int(42, 72) : Math.acos((u[0] ** 2 + u[1] ** 2 - u[2] ** 2) / (2 * u[0] * u[1])) * 180 / Math.PI, C = r.int(38, 58); if (c === 'aa' && Math.abs(B - C) < 5) retry();
  const V = c === 's3' ? [0, 1, 2] : [0, 1], T = c === 'aa' ? triBC(B, C, 10 * m / n) : triSAS(u[0] * m, u[1] * m, B), k2 = n / m;
  return pBase({ k: [c, m, n, ...(c === 'aa' ? [B, C] : c === 's2' ? [u[0], u[1], B] : u), tn, +fl], q: '△ABC∽△DEF です。相似条件を答えなさい。', fig: () => pairFig(T, moveT(T, tn, fl, k2), (g, p, q) => { if (c === 'aa') for (const t of [p, q]) g.ang(t[1], t[2], t[0], B + DEG).ang(t[2], t[0], t[1], C + DEG); else { V.forEach(z => g.side(p[z], p[(z + 1) % 3], cm(u[z] * m), p[(z + 2) % 3]).side(q[z], q[(z + 1) % 3], cm(u[z] * n), q[(z + 2) % 3])); if (c === 's2') for (const t of [p, q]) g.ang(t[1], t[2], t[0], B + DEG); } }), a: full(c), at: full(c), tip: '辺の長さがわかるときは、対応する辺の比を求めます。角がわかるときは、等しい角を数えます', st: c === 'aa' ? [['等しい角', `∠B＝∠E＝${B}°、∠C＝∠F＝${C}°`], ['相似条件', full(c)]] : [...V.map(z => [`${['AB', 'BC', 'CA'][z]}：${['DE', 'EF', 'FD'][z]}`, `${u[z] * m}：${u[z] * n}＝${m}：${n}`]), ...(c === 's2' ? [['その間の角', `∠B＝∠E＝${B}°`]] : []), ['相似条件', full(c)]], ex: { wd: true } });
}

/* ======================= 単元一覧（証明） ======================= */
const pu = (id, g, name, T) => ({ id, g, name, form: 'pf', gen: (r, lv, o) => T[lv][o.t || 0][1](r, o), types: Object.fromEntries([1, 2, 3].map(l => [l, T[l].map(x => x[0])])) });
const S_COM = ['kite', 'med', 'bis', 'perp', 'fan'], S_PAR = ['mid2', 'par', 'trap', 'pdef', 'pdia'], S_RT = ['abis', 'aeq', 'alt', 'alt2', 'mdis'], S_TH = ['med', 'bis', 'mid2', 'par', 'trap', 'pdia', 'abis', 'aeq', 'cut', 'cut2', 'pef', 'pperp', 'sq', 'eq2'];
// 版8で足した場面（版7までの並びを変えると、配ったプリントの問題が変わるので、別の表にする）
const N_COM = ['dart', 'bisin', 'kite2', 'bishi', 'rad1', 'rh', 'rect2'], N_PAR = ['par2', 'zed', 'slide', 'pext', 'pdia2'], N_RT = ['rt2', 'mbd', 'hl', 'bisr', 'bisr2', 'rot', 'rh2'];
const N_TH = ['dart', 'bisin', 'kite2', 'rad1', 'zed', 'slide', 'pext', 'pdia2', 'rt2', 'mbd', 'hl', 'bisr', 'rot', 'rh2', 'pside', 'sq2', 'sq3', 'eq3', 'eq4', 'iso2', 'rect', 'rad2'];
const PROOF_UNITS = [
  pu('2E', 2, '三角形の合同と証明', {
    1: [['合同な図形の辺・角', gCorr], ['合同条件を答える', gCond], ['仮定と結論', pHypo(SC, ['kite', 'med', 'bis', 'perp', 'fan', 'mid2', 'par', 'trap', 'cut', 'cut2'], ['dart', 'bisin', 'kite2', 'bishi', 'par2', 'zed', 'slide', 'rt2', 'hl', 'bisr', 'bisr2'])], ['等しい辺・角を見つける', pFind(SC, ['kite', 'med', 'bis', 'perp', 'fan', 'mid2', 'cut2'], ['dart', 'bisin', 'kite2', 'bishi', 'rt2', 'hl', 'bisr', 'bisr2', 'mbd', 'rad1'])]],
    2: [['穴うめ（共通な辺）', pFill(SC, S_COM, N_COM)], ['穴うめ（対頂角・錯角）', pFill(SC, S_PAR, N_PAR)], ['穴うめ（直角三角形）', pFill(SC, S_RT, N_RT)]],
    3: [['穴うめ（辺や角が等しい証明）', pFill(SC, S_TH, N_TH, 1)], ['証明を書く（三角形の合同）', pWrite(SC, [...S_COM, ...S_PAR, ...S_RT], [...N_COM, ...N_PAR, ...N_RT])], ['証明を書く（辺や角が等しい）', pWrite(SC, S_TH, N_TH, 1)]] }),
  pu('3F', 3, '三角形の相似と証明', {
    1: [['相似条件を答える', sCond], ['等しい角を見つける', pFind(SM, ['alt', 'alt2', 'anti', 'feet', 'rat', 'rat2'], ['ab', 'rat3', 'rt2', 'orth', 'midp'])]],
    2: [['穴うめ（共通な角）', pFill(SM, ['de', 'alt', 'alt2', 'anti', 'feet', 'rat2'], ['ab', 'rat3', 'midp', 'rt2', 'ext2'])], ['穴うめ（対頂角・錯角）', pFill(SM, ['hour', 'rat', 'circ', 'para'], ['trap', 'pext', 'orth'])]],
    3: [['穴うめ（円・正方形）', pFill(SM, ['circ', 'arc', 'sq'], ['sec', 'dia', 'bisc', 'bisc2', 'fold', 'eqd', 'rot'])], ['穴うめ（辺の比の証明）', pFill(SM, ['de', 'hour', 'alt', 'anti', 'feet', 'circ', 'para'], ['ab', 'trap', 'pext', 'ext2', 'orth', 'rt2', 'rot', 'sec', 'bisc'], 1)], ['証明を書く（三角形の相似）', pWrite(SM, ['de', 'hour', 'alt', 'alt2', 'anti', 'feet', 'rat', 'rat2', 'circ', 'para', 'sq', 'arc'], Object.keys(SM8))]] }),
];
for (const u of PROOF_UNITS) { u.idx = UNITS.length; UNITS.push(u); UNIT_BY_ID[u.id] = u; }
