/** Redimensionne et compresse une photo dans le navigateur avant l'envoi (économie de stockage et de données mobiles). */
export async function preparerImage(file: File, opts: { max: number; carre?: boolean; qualite?: number }): Promise<{ blob: Blob; ext: string }> {
  if (!file.type.startsWith('image/')) throw new Error('Ce fichier n’est pas une image.');
  const bmp: any = await charger(file);
  const w0 = bmp.naturalWidth ?? bmp.width, h0 = bmp.naturalHeight ?? bmp.height;
  let sx = 0, sy = 0, sw = w0, sh = h0;
  if (opts.carre) { const s = Math.min(w0, h0); sx = (w0 - s) / 2; sy = (h0 - s) / 2; sw = sh = s; }
  const k = Math.min(1, opts.max / Math.max(sw, sh));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(sw * k); canvas.height = Math.round(sh * k);
  canvas.getContext('2d')!.drawImage(bmp, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
  const q = opts.qualite ?? 0.82;
  let blob = await versBlob(canvas, 'image/webp', q), ext = 'webp';
  if (!blob || blob.type !== 'image/webp') { blob = await versBlob(canvas, 'image/jpeg', q); ext = 'jpg'; }
  if (!blob) throw new Error('Image illisible.');
  return { blob, ext };
}
async function charger(file: File): Promise<any> {
  if ('createImageBitmap' in window) { try { return await createImageBitmap(file, { imageOrientation: 'from-image' } as any); } catch {} }
  return new Promise((res, rej) => {
    const img = new Image(); const url = URL.createObjectURL(file);
    img.onload = () => { URL.revokeObjectURL(url); res(img); };
    img.onerror = () => rej(new Error('Image illisible.'));
    img.src = url;
  });
}
const versBlob = (c: HTMLCanvasElement, type: string, q: number) => new Promise<Blob | null>((r) => c.toBlob(r, type, q));
