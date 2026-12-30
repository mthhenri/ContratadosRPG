// Transforma qualquer foto em pontos de impressão, no aparelho de quem abriu. Devolve máscaras prontas para pintar com a cor da ficha.
const feitas = new Map(), graus = 22.5 * Math.PI / 180, COS = Math.cos(graus), SEN = Math.sin(graus);
const abreImg = u => new Promise((ok, x) => { const i = new Image(); i.onload = () => ok(i); i.onerror = x; i.src = u; });
function pontos(img, [cx, cy, cw, ch], w, h, passo, cinza) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.drawImage(img, cx, cy, cw, ch, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h), p = d.data, L = new Float32Array(w * h); for (let i = 0; i < L.length; i++) L[i] = (p[i * 4] * .3 + p[i * 4 + 1] * .59 + p[i * 4 + 2] * .11) / 255;
  // contraste: joga fora os 2% mais claros e mais escuros e puxa o meio da foto para o meio da escala
  const o = L.filter((_, i) => i % 37 === 0).sort(), a = o[Math.floor(o.length * .02)], b = Math.max(a + .05, o[Math.floor(o.length * .98)]), meio = Math.min(.8, Math.max(.12, (o[o.length >> 1] - a) / (b - a))), gama = Math.min(1.25, Math.max(.6, Math.log(.42) / Math.log(meio)));
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
    const v = Math.min(1, Math.max(0, (L[i] - a) / (b - a))) ** gama * cinza(x / w), U = (x * COS + y * SEN) / passo * 6.28318, V = (y * COS - x * SEN) / passo * 6.28318, k = (Math.cos(U) + Math.cos(V)) / 2;
    p[i * 4] = p[i * 4 + 1] = p[i * 4 + 2] = 255; p[i * 4 + 3] = v < .015 ? 0 : Math.max(0, Math.min(1, (k - 1 + 2 * v) * passo / 3.2 + .5)) * 255; }
  g.putImageData(d, 0, 0); return `url("${c.toDataURL('image/webp', .5)}")`;
}
export function reticula(url, avisa) {
  const f = feitas.get(url); if (f) return f; const r = {}; feitas.set(url, r);
  abreImg(url).then(i => { const W = i.naturalWidth, H = i.naturalHeight, ret = Math.min(H, W * 1.41), cw = ret / H < 1 ? W : Math.min(W, H / 1.05), x0 = (W - cw) / 2;
    r.ret = pontos(i, [x0, 0, cw, Math.min(H, cw * 1.41)], 660, Math.round(660 * Math.min(H, cw * 1.41) / cw), 7.8, () => 1);
    r.fx = pontos(i, [x0, Math.min(H * .1, H - cw * .42), cw, cw * .42], 1100, 462, 10, x => Math.min(1, Math.max(0, 1.15 - x * 1.15)) ** .8); avisa(); }).catch(() => {});
  return r;
}
