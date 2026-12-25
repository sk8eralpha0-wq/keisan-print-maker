/* B4横の用紙1枚に、A4のプリントを2枚ならべる
   ・PC・Android：@page で B4横にして、そのまま印刷する
   ・iPhone・iPad：Safari は @page の大きさを無視するので、B4横のPDFを作って共有する */
const B4 = { w: 364, h: 257, k: .8633 };   // mm（JIS B4 横）と、A4 を半分におさめる倍率

/** A4の用紙を2枚ずつの組にする。問題と解答は同じ用紙にのせない。版（A版・B版）が2枚以上のときは、版のかわり目でも分ける。
    memo：問題を左に1枚ずつ置き、右半分は白紙（計算用紙）にする */
function b4Pairs(sets, memo, variants = 1) {
  const out = [];
  for (const { key, pages } of sets) {
    if (memo && key === 'q') { for (const p of pages) out.push({ key, two: [p, null] }); continue; }
    const per = key === 'q' && variants > 1 && pages.length % variants === 0 ? pages.length / variants : 1;
    const step = per > 1 ? per : pages.length;
    for (let s = 0; s < pages.length; s += step) {
      const g = pages.slice(s, s + step);
      for (let i = 0; i < g.length; i += 2) out.push({ key, two: [g[i], g[i + 1] || null] });
    }
  }
  return out;
}

/** 印刷用に、B4の用紙を body の最後に組み立てる */
function b4Build(pairs) {
  b4Clear();
  const box = document.createElement('div'); box.id = 'b4';
  for (const { key, two } of pairs) {
    const s = document.createElement('div'); s.className = 'b4s';
    for (const p of two) {
      const h = document.createElement('div'); h.className = 'b4h set print'; h.dataset.set = key;
      if (p) h.append(p.parentNode.cloneNode(true));
      s.append(h);
    }
    box.append(s);
  }
  const st = document.createElement('style'); st.id = 'b4size'; st.textContent = `@page { size: ${B4.w}mm ${B4.h}mm; margin: 0; }`;
  document.head.append(st); document.body.append(box); document.body.classList.add('b4');
}
function b4Clear() {
  for (const id of ['b4', 'b4size']) { const e = document.getElementById(id); if (e) e.remove(); }
  document.body.classList.remove('b4');
}

/* ---------- PDF（iPhone・iPad 用） ---------- */
/** 画面の幅で変わる書き方・印刷用の書き方をのぞいた、いまのスタイル */
function b4Css() {
  let s = '';
  for (const sh of document.styleSheets) for (const r of sh.cssRules) if (!/^@(media|page)/.test(r.cssText)) s += r.cssText + '\n';
  return s;
}
/** A4の用紙1枚を JPEG にする（B4に置いたとき約300dpi） */
async function b4Jpeg(page, key, css) {
  const W = 794, H = 1123, k = 2150 / W;
  const c = page.cloneNode(true); c.style.cssText += ';transform:none;box-shadow:none;margin:0';
  c.querySelectorAll('.reroll, .no-print').forEach(x => x.remove());
  const html = new XMLSerializer().serializeToString(c), cls = document.body.className.replace(/\bb4\b/, '');
  const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><style>${esc(css)}</style><foreignObject x="0" y="0" width="${W}" height="${H}"><body xmlns="http://www.w3.org/1999/xhtml" class="${cls}" style="margin:0;padding:0;background:#fff"><div class="set view" data-set="${key}" style="display:block">${html}</div></body></foreignObject></svg>`;
  const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  await img.decode();
  const cv = document.createElement('canvas'); cv.width = Math.round(W * k); cv.height = Math.round(H * k);
  const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height);
  g.scale(k, k); g.drawImage(img, 0, 0, W, H);
  const b = await new Promise(r => cv.toBlob(r, 'image/jpeg', .92));
  const out = { w: cv.width, h: cv.height, data: new Uint8Array(await b.arrayBuffer()) };
  cv.width = cv.height = 0;   // iPhone は、使い終わった絵のメモリをすぐに返さない
  return out;
}
/** JPEG を2枚ずつ置いた、B4横のPDF。sheets：[[左の番号, 右の番号か null], …] */
function b4Pdf(imgs, sheets) {
  const enc = new TextEncoder(), parts = [], pos = []; let len = 0;
  const put = (x) => { const u = typeof x === 'string' ? enc.encode(x) : x; parts.push(u); len += u.length; };
  const obj = (n, ...body) => { pos[n] = len; put(`${n} 0 obj\n`); body.forEach(put); put('\nendobj\n'); };
  const pt = (mm) => (mm * 72 / 25.4).toFixed(2), I = 3, P = I + imgs.length;
  put('%PDF-1.4\n%\u00e2\u00e3\n');
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  obj(2, `<< /Type /Pages /Count ${sheets.length} /Kids [${sheets.map((_, i) => `${P + i * 2} 0 R`).join(' ')}] >>`);
  imgs.forEach((m, i) => obj(I + i, `<< /Type /XObject /Subtype /Image /Width ${m.w} /Height ${m.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${m.data.length} >>\nstream\n`, m.data, '\nendstream'));
  const w = 210 * B4.k, h = 297 * B4.k, gap = (B4.w / 2 - w) / 2, low = (B4.h - h) / 2;
  sheets.forEach((two, i) => {
    const s = two.map((n, x) => n == null ? '' : `q ${pt(w)} 0 0 ${pt(h)} ${pt(gap + x * B4.w / 2)} ${pt(low)} cm /I${n} Do Q`).join('\n');
    const use = [...new Set(two.filter(n => n != null))].map(n => `/I${n} ${I + n} 0 R`).join(' ');
    obj(P + i * 2, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pt(B4.w)} ${pt(B4.h)}] /Resources << /XObject << ${use} >> >> /Contents ${P + i * 2 + 1} 0 R >>`);
    obj(P + i * 2 + 1, `<< /Length ${s.length} >>\nstream\n${s}\nendstream`);
  });
  const at = len, n = P + sheets.length * 2;
  put(`xref\n0 ${n}\n0000000000 65535 f \n` + Array.from({ length: n - 1 }, (_, i) => String(pos[i + 1]).padStart(10, '0') + ' 00000 n \n').join(''));
  put(`trailer\n<< /Size ${n} /Root 1 0 R >>\nstartxref\n${at}\n%%EOF\n`);
  return new Blob(parts, { type: 'application/pdf' });
}
/** 組にした用紙からPDFを作る。step(済んだ枚数, 全部の枚数) */
async function b4MakePdf(pairs, step) {
  const css = b4Css(), list = [], imgs = [];
  for (const { key, two } of pairs) for (const p of two) if (p && !list.some(x => x.p === p)) list.push({ p, key });
  for (const [i, x] of list.entries()) { step(i, list.length); imgs.push(await b4Jpeg(x.p, x.key, css)); }
  return b4Pdf(imgs, pairs.map(({ two }) => two.map(p => p ? list.findIndex(x => x.p === p) : null)));
}
