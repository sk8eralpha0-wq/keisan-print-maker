'use strict';
/* =========================================================
 *  QRコードを作る（画面に依存しない。外部のライブラリは使わない）
 *  バイトモード、型番1〜20、誤り訂正 L / M
 * ========================================================= */
const QR_EC = {
  L: { bits: 1, len: [7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28], blk: [1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8] },
  M: { bits: 0, len: [10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26], blk: [1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16] },
};
const QR_MAX = 20;
/** 型番 v の、データと誤り訂正をあわせたバイト数 */
function qrCodewords(v) {
  let n = (16 * v + 128) * v + 64;
  if (v >= 2) { const a = Math.floor(v / 7) + 2; n -= (25 * a - 10) * a - 55; if (v >= 7) n -= 36; }
  return n >> 3;
}
const qrDataLen = (v, ec) => qrCodewords(v) - QR_EC[ec].len[v - 1] * QR_EC[ec].blk[v - 1];
const qrFits = (n, ec) => { for (let v = 1; v <= QR_MAX; v++) if (4 + (v < 10 ? 8 : 16) + n * 8 <= qrDataLen(v, ec) * 8) return v; return 0; };
/** 位置合わせの印の中心 */
function qrAlign(v) {
  if (v === 1) return [];
  const n = Math.floor(v / 7) + 2, size = v * 4 + 17, step = Math.ceil((size - 13) / (n * 2 - 2)) * 2, out = [6];
  for (let p = size - 7; out.length < n; p -= step) out.splice(1, 0, p);
  return out;
}
/** 0x11D の体でのかけ算 */
function qrMul(a, b) { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((b >>> i) & 1) * a; } return z; }
function qrEcc(data, n) {
  const g = Array(n).fill(0); g[n - 1] = 1;
  let root = 1;
  for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) { g[j] = qrMul(g[j], root); if (j + 1 < n) g[j] ^= g[j + 1]; } root = qrMul(root, 2); }
  const r = Array(n).fill(0);
  for (const b of data) { const f = b ^ r.shift(); r.push(0); g.forEach((c, i) => { r[i] ^= qrMul(c, f); }); }
  return r;
}
const QR_MASK = [(x, y) => (x + y) % 2, (x, y) => y % 2, (x) => x % 3, (x, y) => (x + y) % 3, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2,
  (x, y) => x * y % 2 + x * y % 3, (x, y) => (x * y % 2 + x * y % 3) % 2, (x, y) => ((x + y) % 2 + x * y % 3) % 2];
/** 文字列（半角）を QR の行列（true＝黒）にする。長すぎて入らなければ null */
function qrMatrix(text) {
  const bytes = [...unescape(encodeURIComponent(text))].map(c => c.charCodeAt(0));
  // 短いときは汚れに強い M、長いときはます目が細かくなりすぎないように L
  const vm = qrFits(bytes.length, 'M'), ec = vm && vm <= 7 ? 'M' : 'L', v = ec === 'M' ? vm : qrFits(bytes.length, 'L');
  if (!v) return null;
  const { len, blk, bits: ecBits } = QR_EC[ec], size = v * 4 + 17, cap = qrDataLen(v, ec), bits = [];
  const put = (x, n) => { for (let i = n - 1; i >= 0; i--) bits.push((x >>> i) & 1); };
  put(4, 4); put(bytes.length, v < 10 ? 8 : 16); bytes.forEach(b => put(b, 8));
  put(0, Math.min(4, cap * 8 - bits.length)); put(0, (8 - bits.length % 8) % 8);
  for (let p = 0xEC; bits.length < cap * 8; p ^= 0xEC ^ 0x11) put(p, 8);
  const data = []; for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  // ブロックに分けて誤り訂正をつけ、1バイトずつ順にならべる
  const nb = blk[v - 1], el = len[v - 1], raw = qrCodewords(v), short = nb - raw % nb, sl = Math.floor(raw / nb) - el, D = [], E = [];
  for (let i = 0, k = 0; i < nb; i++) { const n = sl + (i < short ? 0 : 1); D.push(data.slice(k, k + n)); E.push(qrEcc(D[i], el)); k += n; }
  const all = [];
  for (let i = 0; i <= sl; i++) D.forEach(d => { if (i < d.length) all.push(d[i]); });
  for (let i = 0; i < el; i++) E.forEach(e => all.push(e[i]));
  // 決まった模様
  const m = Array.from({ length: size }, () => Array(size).fill(false)), fn = m.map(r => r.slice());
  const set = (x, y, b) => { if (x < 0 || y < 0 || x >= size || y >= size) return; m[y][x] = !!b; fn[y][x] = true; };
  for (let i = 0; i < size; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  for (const [cx, cy] of [[3, 3], [size - 4, 3], [3, size - 4]]) for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const d = Math.max(Math.abs(dx), Math.abs(dy)); set(cx + dx, cy + dy, d !== 2 && d !== 4); }
  const al = qrAlign(v), last = al.length - 1;
  al.forEach((x, i) => al.forEach((y, j) => {
    if ((i === 0 && j === 0) || (i === 0 && j === last) || (i === last && j === 0)) return;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(x + dx, y + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
  }));
  const format = (mask) => {
    const d = ecBits << 3 | mask; let r = d;
    for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
    const f = (d << 10 | r) ^ 0x5412, b = (i) => (f >>> i) & 1;
    for (let i = 0; i <= 5; i++) set(8, i, b(i));
    set(8, 7, b(6)); set(8, 8, b(7)); set(7, 8, b(8));
    for (let i = 9; i < 15; i++) set(14 - i, 8, b(i));
    for (let i = 0; i < 8; i++) set(size - 1 - i, 8, b(i));
    for (let i = 8; i < 15; i++) set(8, size - 15 + i, b(i));
    set(8, size - 8, 1);
  };
  format(0);
  if (v >= 7) {
    let r = v; for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1F25);
    const f = v << 12 | r;
    for (let i = 0; i < 18; i++) { const a = size - 11 + i % 3, c = Math.floor(i / 3); set(a, c, (f >>> i) & 1); set(c, a, (f >>> i) & 1); }
  }
  // データを右下からジグザグに置く
  let i = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let k = 0; k < size; k++) for (let j = 0; j < 2; j++) {
      const x = right - j, y = ((right + 1) & 2) === 0 ? size - 1 - k : k;
      if (!fn[y][x] && i < all.length * 8) { m[y][x] = !!((all[i >>> 3] >>> (7 - (i & 7))) & 1); i++; }
    }
  }
  // いちばん読み取りやすいマスクを選ぶ
  const flip = (k) => { for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (!fn[y][x] && QR_MASK[k](x, y) === 0) m[y][x] = !m[y][x]; };
  let best = 0, low = Infinity;
  for (let k = 0; k < 8; k++) { flip(k); format(k); const s = qrPenalty(m); if (s < low) { low = s; best = k; } flip(k); }
  flip(best); format(best);
  return m;
}
function qrPenalty(m) {
  const n = m.length; let s = 0, dark = 0;
  const line = (get) => {
    let run = 0, prev = null, str = '';
    for (let i = 0; i < n; i++) { const c = get(i); str += c ? '1' : '0'; if (c === prev) { run++; if (run === 5) s += 3; else if (run > 5) s++; } else { prev = c; run = 1; } }
    for (let i = 0; i + 11 <= n; i++) { const w = str.slice(i, i + 11); if (w === '10111010000' || w === '00001011101') s += 40; }
  };
  for (let k = 0; k < n; k++) { line(i => m[k][i]); line(i => m[i][k]); }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { if (m[y][x]) dark++; if (x && y && m[y][x] === m[y - 1][x] && m[y][x] === m[y][x - 1] && m[y][x] === m[y - 1][x - 1]) s += 3; }
  return s + Math.floor(Math.abs(dark * 20 - n * n * 10) / (n * n)) * 10;
}
/** QR を SVG にする（まわりの余白は用紙の白を使う） */
function qrSvg(text) {
  const m = qrMatrix(text); if (!m) return '';
  let d = '';
  m.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (r[x]) { let w = 1; while (r[x + w]) w++; d += `M${x} ${y}h${w}v1h-${w}z`; x += w; } });
  return `<svg class="qrs" viewBox="0 0 ${m.length} ${m.length}" shape-rendering="crispEdges" role="img" aria-label="採点用のQRコード"><path d="${d}"/></svg>`;
}
