import { gridBoxes } from './layouts';

const toBlob = (c, q = 0.9) => new Promise((res) => c.toBlob(res, 'image/jpeg', q));

// Cuts a loaded picture into equal parts -> JPEG files, one per part (nothing is uploaded here).
async function cutBitmap(bmp, layout, base) {
  const out = [];
  for (const [i, b] of gridBoxes(layout).filter(Boolean).entries()) {
    const sx = Math.round(b.x * bmp.width); const sy = Math.round(b.y * bmp.height);
    const sw = Math.max(1, Math.round(b.w * bmp.width)); const sh = Math.max(1, Math.round(b.h * bmp.height));
    const k = Math.min(1, 1400 / Math.max(sw, sh));
    const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(sw * k)); c.height = Math.max(1, Math.round(sh * k));
    c.getContext('2d').drawImage(bmp, sx, sy, sw, sh, 0, 0, c.width, c.height);
    out.push(new File([await toBlob(c)], `${base}-style-${i + 1}.jpg`, { type: 'image/jpeg' }));
  }
  return out;
}
const baseName = (s) => (s || 'photo').replace(/\.[a-z0-9]+$/i, '').replace(/[^a-z0-9-]+/gi, '-').slice(0, 40) || 'photo';

export async function splitFile(file, layout) {
  const bmp = await createImageBitmap(file);
  try { return await cutBitmap(bmp, layout, baseName(file.name)); } finally { bmp.close?.(); }
}

// Same, for a picture that is already online (a pasted link or a photo already added). Works only if the picture's website allows copying (Cloudinary and this app's own photos do).
export async function splitUrl(url, layout) {
  let bmp;
  try {
    const img = new Image(); img.crossOrigin = 'anonymous';
    await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = url; });
    bmp = await createImageBitmap(img);
  } catch {
    throw new Error('This picture could not be opened for splitting - its website does not allow copying it. Download the picture and add it as a file instead.');
  }
  try { return await cutBitmap(bmp, layout, baseName(new URL(url).pathname.split('/').pop())); } finally { bmp.close?.(); }
}

// Smaller copy (max side 1024 px) for sending to the AI quickly.
export async function shrinkBlob(blob, max = 1024) {
  const bmp = await createImageBitmap(blob);
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(bmp.width * k)); c.height = Math.max(1, Math.round(bmp.height * k));
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height); bmp.close?.();
  return toBlob(c, 0.85);
}
