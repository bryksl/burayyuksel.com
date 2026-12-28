/* Turns a real screenshot into a fine pencil drawing: contour lines + light hatching. It is black; the site gives it the work's own colour. */
async function pencil(img, W, dark) {
  await img.decode(); const H = Math.round(W * img.naturalHeight / img.naturalWidth);
  const lay = b => { const c = new OffscreenCanvas(W, H), g = c.getContext('2d'); g.fillStyle = dark ? '#000' : '#fff'; g.fillRect(0, 0, W, H); g.filter = b ? `blur(${b}px)` : 'none'; g.drawImage(img, 0, 0, W, H); const d = g.getImageData(0, 0, W, H).data, o = new Float32Array(W * H); for (let i = 0; i < o.length; i++) o[i] = (.3 * d[i*4] + .59 * d[i*4+1] + .11 * d[i*4+2]) / 255; return o; };
  const a = lay(.7), b = lay(1.9), t = lay(5), c = document.createElement("canvas"); c.width = W; c.height = H;
  const g = c.getContext('2d'), im = g.createImageData(W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, e = dark ? a[i] - b[i] : b[i] - a[i];
    let v = Math.min(1, Math.max(0, (e - .012) * 16));
    const L = t[i], tone = dark ? (L > .1 ? Math.max(0, .62 - L) : 0) : Math.max(0, .72 - L);
    const h1 = Math.abs(((x + y) % 7) - 3) < 1 ? 1 : 0, h2 = Math.abs(((x - y + 7000) % 9) - 4) < 1 ? 1 : 0;
    v = Math.max(v, h1 * Math.min(.6, tone * 1.25), tone > .38 ? h2 * .4 : 0);
    if (x < 6 || y < 6 || x > W - 7) v = 0;
    v *= .82 + .18 * Math.random();
    im.data[i*4+3] = v * 255;
  }
  g.putImageData(im, 0, 0); return c;
}
