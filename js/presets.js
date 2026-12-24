'use strict';
/* =========================================================
 *  おすすめセット（よく使うプリントの組み合わせ）
 *  units: { 記号: 問題数 } または { 記号: { n, types: [型の名前], terms: [項の数], cfg: {特化練習の条件} } }
 *  型の名前は、そのレベルの型の名前（MIX のときは全レベルで同じ名前の型）
 * ========================================================= */
const PRESETS = [
  // 小学校の計算（中学に入る前の確認・やり直し）
  { g: G_ELEM, name: '整数の計算 総復習', level: 'M', units: { '0A': 5, '0B': 5, '0G': 5, '0H': 5 } },
  { g: G_ELEM, name: '小数の計算 総復習', level: 'M', units: { '0C': 10, '0D': 10 } },
  { g: G_ELEM, name: '分数の計算 総復習', level: 'M', units: { '0E': 10, '0F': 10 } },
  { g: G_ELEM, name: '小学校の計算 総まとめ（中学入学前チェック）', title: '小学校の計算 総まとめ', level: 'M', units: { '0B': 2, '0C': 2, '0D': 3, '0E': 3, '0F': 3, '0G': 2, '0H': 3, '0I': 2 } },
  { g: G_ELEM, name: '数のしくみ 総復習（位・□・倍数約数・分数・比）', title: '数のしくみ 総復習', level: 'M', units: { '0M': 4, '0N': 4, '0Q': 4, '0R': 4, '0S': 4 } },
  { g: G_ELEM, name: 'がい数・計算のくふう 総復習', level: 'M', units: { '0O': 7, '0P': 7, '0T': 6 } },
  { g: G_ELEM, name: '筆算 総まとめ', level: 'M', space: 'l', units: { '0J': 2, '0K': 3, '0L': 3 } },
  { g: G_ELEM, name: '図形の角度と面積', level: '1', units: { '0V': 10, '0W': 10 } },
  { g: G_ELEM, name: '面積・円・体積のまとめ', level: '2', units: { '0W': 8, '0X': 6, '0Y': 6 } },
  // 中1（学ぶ順。まとめは最後）
  { g: 1, name: '数の大小と絶対値', level: 'M', units: { '1F': 20 } },
  { g: 1, name: '正負の数 加法・減法 小テスト', title: '正負の数の加法・減法 小テスト', level: '1', units: { A: 10 } },
  { g: 1, name: 'かっこのない加減（−5＋2 の形）', title: '正負の数の加法・減法', level: '1', units: { A: { n: 20, types: ['かっこなし'], terms: [2, 3, 4] } } },
  { g: 1, name: '正負の数 乗法・除法', level: '2', units: { B: 10 } },
  { g: 1, name: '累乗をふくむ計算', level: '2', units: { W: 10 } },
  { g: 1, name: '正負の数 四則 総まとめ', level: 'M', units: { A: 5, B: 5, C: 5, D: 5 } },
  { g: 1, name: '文字を使った式の表し方', level: 'M', units: { '1G': { n: 20, types: ['×をはぶく', '累乗で表す', '÷を分数で表す', '×と÷のまじった式', '＋−のまじった式', '( )のある式'] } } },
  { g: 1, name: '数量を式で表す（代金・速さ・割合・等式・不等式）', title: '数量を式で表す', level: '3', units: { '1G': 12 } },
  { g: 1, name: '文字式の計算', level: '2', units: { G: 10 } },
  { g: 1, name: '一次方程式 基本', level: '1', units: { I: 10 } },
  { g: 1, name: '一次方程式 テスト対策', level: 'M', units: { I: 15, F: 5 } },
  { g: 1, name: '一次方程式の文章題 基本', level: '1', units: { '1C': 10 } },
  { g: 1, name: '一次方程式の文章題 テスト対策', level: 'M', units: { '1C': 20 } },
  { g: 1, name: 'グラフ総まとめ（比例・反比例）', title: '比例・反比例のグラフ', level: 'M', units: { '1A': 10, '1B': 10 } },
  { g: 1, name: '比例・反比例の文章題', level: 'M', units: { '1I': 20 } },
  { g: 1, name: '作図 基本', level: '1', units: { '1J': 6 } },
  { g: 1, name: '作図 テスト対策', level: 'M', units: { '1J': 12 } },
  { g: 1, name: '投影図と回転体', level: 'M', units: { '1K': 20 } },
  { g: 1, name: 'おうぎ形と立体の基本', level: '1', units: { '1D': 8, '1E': 12 } },
  { g: 1, name: 'おうぎ形と立体 テスト対策', level: 'M', units: { '1D': 10, '1E': 10 } },
  { g: 1, name: 'データの活用 基本', level: 'M', units: { '1H': { n: 20, types: ['平均値', '中央値', '最頻値・範囲', '度数分布表を読む', 'ヒストグラムを読む', '相対度数'] } } },
  { g: 1, name: 'データの活用 テスト対策', level: 'M', units: { '1H': 20 } },
  // 計算たしかめミックス（数と式の総合プリント）と同じ組み立て
  { g: 1, name: '計算たしかめミックス対策（中1）', title: '計算たしかめミックス対策', level: 'M', units: {
    A: { n: 3, types: ['加法', '減法', 'かっこ付き', '小数', '分数と小数'] }, B: { n: 3, types: ['2けたの数の乗法', '除法', '÷で分数になる×'] },
    C: { n: 3, types: ['a−b÷(分数)', '{ }を含む', 'a×b²−c', '−a²＋b×c', '分数の四則', '分数×{ }', '累乗を含む四則'] }, D: { n: 1, types: ['累乗を含む加減', '(−1)ⁿを含む'] },
    G: { n: 6, types: ['数×文字式', '数×分数の係数の項', '文字式÷数', '( )±( )', '(分数の式)×数', '( )÷数', '( )÷分数', '分数×( )±分数×( )', '{ }を含む'] },
    I: { n: 4, types: ['ax＋b＝c', 'ax＋b＝cx＋d', 'かっこを含む', '両辺にかっこ', '小数を含む', '小数（xは左辺だけ）', '係数が分数', '分数×( )の方程式'] } } },
  // 中2
  { g: 2, name: '多項式の加法・減法', level: '2', units: { J: 10 } },
  { g: 2, name: '単項式の乗法・除法', level: '2', units: { K: 10 } },
  { g: 2, name: '単項式の乗除（累乗）', level: '2', units: { X: 10 } },
  { g: 2, name: '連立方程式 基本', level: '1', units: { N: 10 } },
  { g: 2, name: '連立方程式の文章題 テスト対策', level: 'M', units: { '2C': 20 } },
  { g: 2, name: 'グラフ総まとめ（一次関数）', title: '一次関数のグラフ', level: 'M', units: { '2A': 12, '2B': 8 } },
  { g: 2, name: '一次関数の文章題 基本', level: 'M', units: { '2H': { n: 20, types: ['一次関数の式をつくる', '式をつくって値を求める', '料金', '2つの値から式を求める', 'グラフを読む（水そう・ろうそく）', 'グラフを読む（途中で休む）', '2つの料金プラン'] } } },
  { g: 2, name: '一次関数の文章題 テスト対策', level: 'M', units: { '2H': 20 } },
  { g: 2, name: '平行線と角・多角形 テスト対策', level: 'M', units: { '2D': 20 } },
  { g: 2, name: '合同の証明 穴うめ', level: 'M', units: { '2E': { n: 12, types: ['穴うめ（共通な辺）', '穴うめ（対頂角・錯角）', '穴うめ（直角三角形）', '穴うめ（辺や角が等しい証明）'] } } },
  { g: 2, name: '合同の証明を書く', level: '3', units: { '2E': { n: 12, types: ['証明を書く（三角形の合同）', '証明を書く（辺や角が等しい）'] } } },
  { g: 2, name: '確率 基本', level: 'M', units: { '2F': { n: 20, types: ['さいころ1つ', '玉・くじを1つ', 'カードを1枚', '起こらない確率', '場合の数', '硬貨', 'さいころ2つ（和）'] } } },
  { g: 2, name: '確率 テスト対策', level: 'M', units: { '2F': 20 } },
  { g: 2, name: '四分位数と箱ひげ図', level: 'M', units: { '2G': 20 } },
  { g: 2, name: '中2 計算 総まとめ', level: 'M', units: { J: 5, K: 5, M: 5, N: 5 } },
  { g: 2, name: '計算たしかめミックス対策（中2）', title: '計算たしかめミックス対策', level: 'M', units: {
    K: { n: 5, types: ['乗法', '3文字の乗法', '除法', '乗除の混合', '÷が2つ', '(単項式)²', '( )²×単項式', '分数係数の乗除'] },
    J: { n: 7, types: ['( )±( )', '3つの( )の加減', '2次式の加減', 'k( )±m( )', '( )÷数', '分数×( )', '分数の式', '{ }を含む', '分数の式（3つ・3項）', '分数×( )±分数×( )'] },
    N: { n: 2, types: ['代入法 (y＝…)', '代入法 (x＝…)', '加減法', 'かっこを含む', '分数を含む', '小数を含む', '分子が式の分数'] } } },
  // 中3
  { g: 3, name: '展開・因数分解の公式', level: '2', units: { Z: 20 } },
  { g: 3, name: '因数分解 テスト対策', level: 'M', units: { P: 20 } },
  { g: 3, name: '平方根の意味', level: 'M', units: { '3G': 20 } },
  { g: 3, name: '平方根の計算', level: '2', units: { Q: 10, Y: 10 } },
  { g: 3, name: '二次方程式 基本', level: '1', units: { R: 10 } },
  { g: 3, name: '二次方程式の文章題 テスト対策', level: 'M', units: { '3B': 20 } },
  { g: 3, name: 'グラフ総まとめ（y＝ax²）', title: '関数 y＝ax² のグラフ', level: 'M', units: { '3A': 20 } },
  { g: 3, name: '関数 y＝ax² の文章題', level: 'M', units: { '3I': 20 } },
  { g: 3, name: '相似の証明 穴うめ', level: 'M', units: { '3F': { n: 12, types: ['穴うめ（共通な角）', '穴うめ（対頂角・錯角）', '穴うめ（円・正方形）', '穴うめ（辺の比の証明）'] } } },
  { g: 3, name: '相似と円周角 テスト対策', level: 'M', units: { '3C': 10, '3D': 10 } },
  { g: 3, name: '三平方の定理 テスト対策', level: 'M', units: { '3E': 20 } },
  { g: 3, name: '標本調査', level: 'M', units: { '3H': 20 } },
  { g: 3, name: '中3 計算 総まとめ', level: 'M', units: { O: 5, P: 5, Q: 5, R: 5 } },
  { g: 3, name: '中1〜中3 グラフ入試対策', title: 'グラフのまとめ', level: '3', units: { '1B': 5, '2A': 8, '3A': 7 } },
  { g: 3, name: '中1〜中3 関数の文章題 入試対策', title: '関数の文章題のまとめ', level: '3', units: { '1I': 4, '2H': 8, '3I': 8 } },
  { g: 3, name: '中1〜中3 方程式の文章題 入試対策', title: '方程式の文章題のまとめ', level: '3', units: { '1C': 6, '2C': 7, '3B': 7 } },
  { g: 3, name: '中1〜中3 図形の計算 入試対策', title: '図形の計算のまとめ', level: '2', units: { '1D': 3, '1E': 3, '2D': 4, '3C': 3, '3D': 3, '3E': 4 } },
  { g: 3, name: '合同・相似の証明を書く 入試対策', title: '図形の証明', level: '3', units: { '2E': { n: 6, types: ['証明を書く（三角形の合同）', '証明を書く（辺や角が等しい）'] }, '3F': { n: 6, types: ['証明を書く（三角形の相似）'] } } },
  { g: 3, name: '計算たしかめミックス対策（中3）', title: '計算たしかめミックス対策', level: 'M', units: {
    Q: { n: 6, types: ['√a×√b', '√a÷√b', '(a√b)²', '簡単にして加減', '2種類の√の加減', '√の乗除（3つ）', '√a(√b−√c)', '(√a＋√b)(√a−√b)', '(√a＋b)(√a＋c)', '展開して加える', '乗除と加減の混合', '(√a＋√b)²', '(a＋b√c)(a−b√c)', '( )÷√c', 'k√a( )±√a( )', '有理化を含む混合'] },
    O: { n: 6, types: ['単項式×多項式', '多項式÷単項式', '分数の単項式との乗除', '単項式×多項式の和', '単項式×多項式の和（2文字）', '(x＋a)(x＋b)', '(x＋a)²', '(x＋a)(x−a)', '(px＋qy)(px−qy)', '(px＋qy)²', '(x＋a)(y＋b)', '積−平方', '平方＋積'] },
    P: { n: 4, types: ['共通因数（いろいろ）', 'x²＋(a＋b)x＋ab', '平方の公式', '和と差の積', '共通因数＋公式', 'p²x²−q²y²', '平方の公式（分数）', '文字の共通因数＋公式'] },
    R: { n: 4, types: ['x²＝k', '(x＋a)²＝k', '因数分解で解く', 'x²＝ax', '解の公式（答えに√）', '解の公式 / 係数≠1', '展開して整理', '両辺に式（展開して整理）', '係数が分数'] } } },
];

/** おすすめセットを設定に直す（シードは含まない） */
function presetState(p) {
  const st = { counts: {}, types: {}, terms: {}, cfgs: {}, tn: {}, level: p.level, intOnly: true, order: 'G', title: p.title || p.name, variants: 1 };
  const lvs = p.level === 'M' ? LVS : [+p.level];
  for (const [id, spec0] of Object.entries(p.units)) {
    const u = UNIT_BY_ID[id], spec = typeof spec0 === 'number' ? { n: spec0 } : spec0;
    if (!u) throw new Error(`おすすめセット「${p.name}」：単元 ${id} がありません`);
    st.counts[id] = spec.n;
    if (spec.types) {
      let m = 0;
      for (const l of lvs) u.types[l].forEach((name, t) => { if (spec.types.includes(name)) m |= 1 << typeBit(u, l, t); });
      if (!m) throw new Error(`おすすめセット「${p.name}」：${u.name} に型 ${spec.types.join('・')} がありません`);
      st.types[id] = m;
    }
    if (spec.terms) st.terms[id] = spec.terms.reduce((m, k) => m | (1 << (k - u.terms.min)), 0);
    if (spec.cfg) st.cfgs[id] = { ...drillDefaults(u), ...spec.cfg };
  }
  return st;
}

/** おすすめセットの分野（絞り込み用）。セットにふくまれる単元で決める。いくつかの分野にまたがるセットは、それぞれに出す */
const PRESET_CATS = [['calc', '計算・式'], ['word', '文章題'], ['func', '関数'], ['geo', '図形'], ['data', 'データ']];
const UNIT_CATS = {
  word: ['1C', '2C', '3B', '1I', '2H', '3I'], func: ['1A', '1B', '2A', '2B', '3A', '1I', '2H', '3I'],
  geo: ['0V', '0W', '0X', '0Y', '1D', '1E', '1J', '1K', '2D', '2E', '3C', '3D', '3E', '3F'], data: ['1H', '2F', '2G', '3H'],
};
const unitCats = (id) => { const l = Object.keys(UNIT_CATS).filter(k => UNIT_CATS[k].includes(id)); return l.length ? l : ['calc']; };
const presetCats = (p) => [...new Set(Object.keys(p.units).flatMap(unitCats))];
