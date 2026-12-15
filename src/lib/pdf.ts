/** Fabrication de vrais fichiers PDF dans le navigateur (téléchargement et partage WhatsApp). */
export type BlocPdf =
  | { t: 'titre'; texte: string }
  | { t: 'paires'; lignes: [string, string][]; colonnes?: 1 | 2 | 3 }
  | { t: 'montant'; legende: string; valeur: string }
  | { t: 'liste'; lignes: { gauche: string; droite?: string; sous?: string }[] }
  | { t: 'images'; items: { url: string | null; legende: string }[] }
  | { t: 'texte'; texte: string }
  | { t: 'total'; lignes: { label: string; valeur: string; fort?: boolean }[] }
  | { t: 'signatures'; gauche: string; droite: string };

export type DocPdf = {
  fichier: string; titreDoc: string; reference?: string; date?: string; filigrane?: string;
  atelier: { nom: string; contact: string; logoUrl: string | null };
  blocs: BlocPdf[];
};

type RVB = [number, number, number];
const ENCRE: RVB = [20, 24, 56], GRIS: RVB = [102, 107, 138], TRAIT: RVB = [223, 224, 234], FOND: RVB = [244, 243, 239];

// Les polices PDF standard ne gèrent que le latin : on remplace les caractères typographiques courants.
const nettoyer = (s: unknown) => String(s ?? '')
  .replace(/[\u202f\u00a0]/g, ' ').replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"')
  .replace(/[\u2013\u2014]/g, '-').replace(/\u2026/g, '...').replace(/\u0153/g, 'oe').replace(/\u0152/g, 'OE')
  .replace(/\u20ac/g, 'EUR').replace(/\u2192/g, '->').replace(/[^\x20-\x7E\xA1-\xFF]/g, '');

async function imageEnJpeg(url: string, max: number): Promise<{ data: string; w: number; h: number } | null> {
  try {
    const rep = await fetch(url);
    if (!rep.ok) return null;
    const bmp = await createImageBitmap(await rep.blob());
    const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(bmp.width * k)); c.height = Math.max(1, Math.round(bmp.height * k));
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(bmp, 0, 0, c.width, c.height);
    return { data: c.toDataURL('image/jpeg', 0.82), w: c.width, h: c.height };
  } catch { return null; }
}

export async function genererPdf(d: DocPdf): Promise<Blob> {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
  const G = 15, D = 195, LARG = D - G, BAS = 280;
  let y = 15;
  const noir = (c: RVB) => doc.setTextColor(c[0], c[1], c[2]);
  const police = (style: 'normal' | 'bold', taille: number, c: RVB = ENCRE) => { doc.setFont('helvetica', style); doc.setFontSize(taille); noir(c); };
  const trait = (x1: number, x2: number, yy: number, c: RVB = TRAIT) => { doc.setDrawColor(c[0], c[1], c[2]); doc.setLineWidth(0.2); doc.line(x1, yy, x2, yy); };
  const place = (h: number) => { if (y + h > BAS) { doc.addPage(); y = 15; } };
  const lignes = (t: string, larg: number) => doc.splitTextToSize(nettoyer(t), larg) as string[];

  // En-tête : atelier à gauche, document à droite
  let xt = G;
  if (d.atelier.logoUrl) {
    const logo = await imageEnJpeg(d.atelier.logoUrl, 300);
    if (logo) { doc.addImage(logo.data, 'JPEG', G, y, 16, 16); xt = G + 20; }
  }
  police('bold', 15); doc.text(nettoyer(d.atelier.nom), xt, y + 6);
  police('normal', 9, GRIS); doc.text(lignes(d.atelier.contact, 95)[0] ?? '', xt, y + 11.5);
  police('bold', 14); doc.text(nettoyer(d.titreDoc), D, y + 5, { align: 'right' });
  if (d.reference) { police('bold', 11); doc.text(nettoyer(d.reference), D, y + 11, { align: 'right' }); }
  if (d.date) { police('normal', 9, GRIS); doc.text(nettoyer(d.date), D, y + 16, { align: 'right' }); }
  y += 21; trait(G, D, y); y += 7;

  for (const b of d.blocs) {
    if (b.t === 'titre') {
      place(14); y += 3; police('bold', 12); doc.text(nettoyer(b.texte), G, y + 3); y += 8;
    } else if (b.t === 'paires') {
      const cols = b.colonnes ?? 1; const lc = (LARG - (cols - 1) * 8) / cols;
      for (let i = 0; i < b.lignes.length; i += cols) {
        const rang = b.lignes.slice(i, i + cols);
        const vals = rang.map(([, v]) => lignes(v || '-', lc));
        const h = 5 + Math.max(...vals.map((v) => v.length)) * 4.6 + 2;
        place(h);
        rang.forEach(([l], j) => {
          const x = G + j * (lc + 8);
          police('normal', 8, GRIS); doc.text(nettoyer(l), x, y + 3);
          police('bold', 10.5); doc.text(vals[j], x, y + 8);
        });
        y += h;
      }
    } else if (b.t === 'montant') {
      place(30); doc.setFillColor(FOND[0], FOND[1], FOND[2]); doc.roundedRect(G, y, LARG, 25, 3, 3, 'F');
      police('normal', 9.5, GRIS); doc.text(nettoyer(b.legende), 105, y + 8, { align: 'center' });
      police('bold', 22); doc.text(nettoyer(b.valeur), 105, y + 19, { align: 'center' }); y += 31;
    } else if (b.t === 'liste') {
      for (const l of b.lignes) {
        const g = lignes(l.gauche, l.droite ? 120 : LARG);
        const h = g.length * 4.8 + (l.sous ? 4.6 : 0) + 3.5;
        place(h);
        police('bold', 10.5); doc.text(g, G, y + 4);
        if (l.droite) { police('normal', 9.5, GRIS); doc.text(nettoyer(l.droite), D, y + 4, { align: 'right' }); }
        if (l.sous) { police('normal', 9, GRIS); doc.text(lignes(l.sous, LARG)[0] ?? '', G, y + 4 + g.length * 4.8 - 0.4); }
        y += h; trait(G, D, y - 1.2);
      }
    } else if (b.t === 'images') {
      const cols = 4, esp = 4, cote = (LARG - esp * (cols - 1)) / cols;
      const imgs = await Promise.all(b.items.map((it) => (it.url ? imageEnJpeg(it.url, 700) : Promise.resolve(null))));
      for (let i = 0; i < b.items.length; i += cols) {
        const rang = b.items.slice(i, i + cols);
        const legs = rang.map((it) => lignes(it.legende || '', cote).slice(0, 3));
        const h = cote + Math.max(...legs.map((x) => x.length)) * 3.7 + 6;
        place(h);
        rang.forEach((_, j) => {
          const x = G + j * (cote + esp); const im = imgs[i + j];
          doc.setDrawColor(TRAIT[0], TRAIT[1], TRAIT[2]); doc.roundedRect(x, y, cote, cote, 1.5, 1.5, 'S');
          if (im) { const k = Math.min(cote / im.w, cote / im.h); const w = im.w * k, hh = im.h * k; doc.addImage(im.data, 'JPEG', x + (cote - w) / 2, y + (cote - hh) / 2, w, hh); }
          else { police('normal', 8, GRIS); doc.text('Sans photo', x + cote / 2, y + cote / 2, { align: 'center' }); }
          police('normal', 8, GRIS); doc.text(legs[j], x, y + cote + 4);
        });
        y += h;
      }
    } else if (b.t === 'texte') {
      police('normal', 10); const l = lignes(b.texte, LARG);
      for (const ligne of l) { place(5); doc.text(ligne, G, y + 4); y += 4.8; }
      y += 3;
    } else if (b.t === 'total') {
      place(b.lignes.length * 8 + 4);
      for (const l of b.lignes) {
        if (l.fort) { trait(G, D, y + 1); y += 3; }
        police(l.fort ? 'bold' : 'normal', l.fort ? 12 : 10.5, l.fort ? ENCRE : GRIS); doc.text(nettoyer(l.label), G, y + 4);
        police('bold', l.fort ? 13 : 10.5); doc.text(nettoyer(l.valeur), D, y + 4, { align: 'right' }); y += l.fort ? 8.5 : 6.5;
      }
      y += 3;
    } else if (b.t === 'signatures') {
      place(28); y += 16;
      trait(G, 85, y, GRIS); trait(125, D, y, GRIS);
      police('normal', 8.5, GRIS); doc.text(nettoyer(b.gauche), 50, y + 5, { align: 'center' }); doc.text(nettoyer(b.droite), 160, y + 5, { align: 'center' }); y += 10;
    }
  }

  const n = doc.getNumberOfPages();
  for (let i = 1; i <= n; i++) {
    doc.setPage(i);
    if (d.filigrane) { doc.setFont('helvetica', 'bold'); doc.setFontSize(80); doc.setTextColor(245, 190, 190); doc.text(nettoyer(d.filigrane), 48, 205, { angle: 30 }); }
    police('normal', 8, GRIS); doc.text(`Page ${i} / ${n}`, 105, 290, { align: 'center' });
  }
  return doc.output('blob');
}
