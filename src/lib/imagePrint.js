/*
 * A line-art image as the print on the card stock: its dark lines become the card's ink on
 * a transparent ground, it is cropped to cover the card (turned a quarter for a landscape
 * card if the image is portrait), and it starts along one side of the card and fades out
 * across it, like the generated prints. Resolves to a blob URL.
 */

export const IMAGE_PRINT_DEFAULTS = {
  ink: '#edf1f7',
  alpha: 0.065,   // ink where the print is strongest
  side: 'auto',   // left, right, top, bottom (auto: right on landscape, top on portrait)
  reach: 0.85,    // how far across it runs before it has faded away
  crisp: 0.6,     // edge firming: 0 keeps the soft edges of an upscaled image, 1 is a hard line
};

const loadImage = (src) => new Promise((resolve, reject) => {
  const img = new Image();
  img.onload = () => resolve(img);
  img.onerror = reject;
  img.src = src;
});

export async function printImage(src, w, h, params = {}) {
  const p = { ...IMAGE_PRINT_DEFAULTS, ...params };
  let img;
  try { img = await loadImage(src); } catch { return null; }

  // the image, turned to lie along the card's long side, cropped to cover it
  const turn = (img.width < img.height) !== (w < h);
  const iw = turn ? img.height : img.width, ih = turn ? img.width : img.height;
  const k = Math.max(w / iw, h / ih);
  const layer = document.createElement('canvas');
  layer.width = w; layer.height = h;
  const g = layer.getContext('2d', { willReadFrequently: true });
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  g.save();
  g.translate(w / 2, h / 2);
  if (turn) g.rotate(Math.PI / 2);
  g.drawImage(img, (-img.width * k) / 2, (-img.height * k) / 2, img.width * k, img.height * k);
  g.restore();

  // dark lines → ink: darkness becomes opacity, colour becomes the card's ink. An image
  // scaled up past its own size has soft grey edges; `crisp` narrows the ramp from paper to
  // ink around the middle grey, so the lines come back sharp (re-inked rather than blurred)
  const n = parseInt(p.ink.slice(1), 16), r = (n >> 16) & 255, gr = (n >> 8) & 255, b = n & 255;
  const data = g.getImageData(0, 0, w, h);
  const px = data.data;
  const half = 0.5 * (1 - p.crisp * 0.85); // half the width of the ramp, in darkness
  const lo = 0.5 - half, hi = 0.5 + half;
  for (let i = 0; i < px.length; i += 4) {
    const dark = 1 - (0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]) / 255;
    const t = Math.max(0, Math.min(1, (dark - lo) / (hi - lo)));
    px[i] = r; px[i + 1] = gr; px[i + 2] = b;
    px[i + 3] = Math.round(255 * t * t * (3 - 2 * t));
  }
  g.putImageData(data, 0, 0);

  // fade out across the card, from the side it starts on
  const side = p.side === 'auto' ? (w >= h ? 'right' : 'top') : p.side;
  const [x0, y0, x1, y1] = side === 'left' ? [0, 0, w * p.reach, 0] : side === 'right' ? [w, 0, w * (1 - p.reach), 0]
    : side === 'top' ? [0, 0, 0, h * p.reach] : [0, h, 0, h * (1 - p.reach)];
  const fade = g.createLinearGradient(x0, y0, x1, y1);
  for (let i = 0; i <= 8; i++) { const t = i / 8; fade.addColorStop(t, `rgba(0,0,0,${(1 - t * t * (3 - 2 * t)).toFixed(3)})`); }
  g.globalCompositeOperation = 'destination-in';
  g.fillStyle = fade;
  g.fillRect(0, 0, w, h);

  // laid on a clear canvas at the ink's strength
  const out = document.createElement('canvas');
  out.width = w; out.height = h;
  const o = out.getContext('2d');
  o.globalAlpha = p.alpha;
  o.drawImage(layer, 0, 0);
  return new Promise((resolve) => out.toBlob((bl) => resolve(bl ? URL.createObjectURL(bl) : null), 'image/png'));
}
