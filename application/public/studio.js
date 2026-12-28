// Studio photo : le même moteur que l'Espace Groupe Cohesif (silhouettes, contrôle de netteté, décor, ombres, cache-plaque).
const APG = {}; // gabarits de prise de vue (repère 400 × 300)
{
  const q3 = 'M37 117 30 154 32 193 34 202 37 209 41 212 60 210 67 198 73 197 111 207 116 222 128 238 149 242 161 241 166 227 180 227 203 222 254 221 301 220 313 229 338 229 355 219 367 209 369 194 369 177 363 144 353 132 325 114 310 108 300 97 264 74 244 64 202 59 165 57 135 58 98 61 72 74 58 100Z';
  const avd = `<path d="${q3}"/><path d="M130 63 150 105 292 105M176 172 157 135M343 135 366 158"/><ellipse cx="55" cy="180" rx="15" ry="31"/><ellipse cx="146" cy="203" rx="24" ry="40"/><path d="M225 203h70v17h-70z"/>`;
  const ard = `<path d="${q3}"/><path d="M130 63 158 108 296 106M157 128l20 6-6 34M345 130l18 10 4 26"/><ellipse cx="55" cy="180" rx="15" ry="31"/><ellipse cx="146" cy="203" rx="24" ry="40"/><path d="M225 170h66v17h-66z"/>`;
  const cote = '<path d="M26 206V176c2-14 10-20 26-24l62-14 44-34c10-7 20-10 34-10h84c18 0 30 5 42 18l26 28c14 4 22 12 24 28l4 30c0 6-3 9-9 9h-20M88 207h178M26 206c2 3 6 5 12 5"/><path d="M128 138 164 110c6-5 12-6 20-6h20v34zM214 104h58c14 0 22 4 30 14l12 20H214z"/><circle cx="64" cy="204" r="24"/><circle cx="64" cy="204" r="12"/><circle cx="310" cy="204" r="24"/><circle cx="310" cy="204" r="12"/>';
  const face = '<path d="M92 226c-8 0-12-4-12-12v-48c0-14 6-24 18-30l24-46c5-9 12-12 24-12h108c12 0 19 3 24 12l24 46c12 6 18 16 18 30v48c0 8-4 12-12 12z"/><path d="M118 134 136 98c3-6 7-8 14-8h100c7 0 11 2 14 8l18 36z"/><path d="M86 226v18c0 4 2 6 6 6h20c4 0 6-2 6-6v-18M282 226v18c0 4 2 6 6 6h20c4 0 6-2 6-6v-18"/>';
  const mir = (s) => `<g transform="translate(400 0) scale(-1 1)">${s}</g>`;
  Object.assign(APG, {
    av_d: avd, av_g: mir(avd), ar_g: ard, ar_d: mir(ard), cote_g: cote, cote_d: mir(cote),
    avant: face + '<path d="M90 160c14-6 28-4 38 8l-34 6zM310 160c-14-6-28-4-38 8l34 6zM162 196h76v17h-76zM146 172h108"/>',
    arriere: face + '<path d="M84 150h22v34H82zM316 150h-22v34h24zM162 168h76v17h-76zM112 204h176"/>',
    poste: '<path d="M30 200V120c40-26 300-26 340 0v80"/><circle cx="135" cy="185" r="58"/><circle cx="135" cy="185" r="16"/><path d="M78 178h42M150 178h42M135 201v40M210 130h70v46h-70z"/>',
    compteur: '<path d="M40 210c0-90 60-130 160-130s160 40 160 130z"/><circle cx="125" cy="160" r="46"/><circle cx="275" cy="160" r="46"/><path d="M178 172h44v26h-44z" stroke-width="4"/>',
    sieges_av: '<path d="M60 250V130c0-14 8-20 20-20h70c12 0 20 6 20 20v120M230 250V130c0-14 8-20 20-20h70c12 0 20 6 20 20v120M90 110V84c0-8 4-12 12-12h26c8 0 12 4 12 12v26M260 110V84c0-8 4-12 12-12h26c8 0 12 4 12 12v26"/>',
    sieges_ar: '<path d="M40 240V130c0-14 8-20 20-20h280c12 0 20 6 20 20v110zM40 190h320M146 110v80M254 110v80M74 110V92h50v18M276 110V92h50v18"/>',
    coffre: '<path d="M70 240V120c0-12 6-18 18-18h224c12 0 18 6 18 18v120zM70 102 96 50h208l26 52M100 220h200v-70H100z"/>',
    moteur: '<path d="M60 230V130h280v100zM60 130 90 60h220l30 70M120 160h100v50H120zM250 160h50v40h-50z"/>',
    jante: '<circle cx="200" cy="150" r="108"/><circle cx="200" cy="150" r="74"/><circle cx="200" cy="150" r="16"/><path d="M200 134V76M200 166v58M184 150h-58M216 150h58"/>',
    dessous: '<path d="M30 130h340M60 130c0-34 50-34 50 0M290 130c0-34 50-34 50 0M110 130v24h180v-24M150 154v26h100v-26"/>',
    plaque: '<path d="M50 120h300v64H50zM76 120v64"/>',
    carte_grise: '<path d="M60 60h280v180H60zM84 90h110M84 116h160M84 142h130M84 168h180M84 194h100"/>',
    facture: '<path d="M130 30h140v240H130zM150 60h70M150 90h100M150 114h100M150 138h100M190 230h60"/>',
    defaut: '<circle cx="200" cy="150" r="80"/><path d="M200 40v40M200 220v40M90 150h40M270 150h40"/>', autre: '',
  });
}
const AP_CONSEIL = {
  av_g: 'Placez-vous devant, côté conducteur, à 4 ou 5 pas. On voit l’avant et tout le côté gauche.',
  cote_g: 'Bien en face des portes, téléphone à hauteur des poignées. La voiture entière dans le cadre.',
  ar_g: 'Reculez vers l’arrière, côté conducteur. On voit l’arrière et tout le côté gauche.',
  arriere: 'Pile derrière la voiture, plaque au centre.',
  ar_d: 'À l’arrière, côté passager. On voit l’arrière et tout le côté droit.',
  cote_d: 'Bien en face des portes, téléphone à hauteur des poignées. La voiture entière dans le cadre.',
  av_d: 'Devant, côté passager. On voit l’avant et tout le côté droit.',
  avant: 'Pile devant la voiture, plaque au centre.',
  poste: 'Porte conducteur ouverte : volant et tableau de bord.', compteur: 'Mettez le contact, puis approchez-vous : le kilométrage sera lu tout seul.',
  sieges_av: 'Depuis la porte ouverte, les deux sièges avant.', sieges_ar: 'Depuis la porte arrière, toute la banquette.', coffre: 'Coffre ouvert et vide.',
  moteur: 'Capot ouvert, moteur entier dans le cadre.', jante: 'Une roue de face, avec le flanc du pneu.', dessous: 'Accroupi, le bas de caisse et le dessous.',
  plaque: 'La plaque bien droite : l’immatriculation sera lue toute seule. Cette photo reste privée.', carte_grise: 'À plat, sans reflet : la fiche se remplit toute seule. Cette photo reste privée.',
  facture: 'La facture entière, à plat : elle sera lue toute seule. Elle reste privée.', defaut: 'Montrez le défaut de près. Un défaut montré rassure plus qu’un défaut découvert.', autre: 'La photo que vous voulez.',
};
const apSvg = (angle, cls = '') => `<svg viewBox="0 0 400 300" class="${cls}" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${APG[angle] || ''}</svg>`;
const apImg = (src) => new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ko(new Error('Photo illisible.')); i.src = src; });
const apToile = (w, h) => { const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); return c; };

// Contrôle rapide de la photo : netteté (variance du laplacien) et lumière.
function apControle(cv) {
  const w = 320, hh = Math.round(320 * cv.height / cv.width), c = apToile(w, hh), x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(cv, 0, 0, w, hh);
  const d = x.getImageData(0, 0, w, hh).data, g = new Float32Array(w * hh);
  let moy = 0; for (let i = 0; i < g.length; i++) { g[i] = 0.3 * d[4 * i] + 0.59 * d[4 * i + 1] + 0.11 * d[4 * i + 2]; moy += g[i]; }
  moy /= g.length;
  let s = 0, s2 = 0, n = 0;
  for (let y = 1; y < hh - 1; y++) for (let k = 1; k < w - 1; k++) { const i = y * w + k, l = 4 * g[i] - g[i - 1] - g[i + 1] - g[i - w] - g[i + w]; s += l; s2 += l * l; n++; }
  const net = s2 / n - (s / n) ** 2;
  if (moy < 38) return 'Photo très sombre. Cherchez plus de lumière.';
  if (moy > 232) return 'Photo trop claire. Évitez le soleil en face.';
  if (net < 45) return 'Photo peut-être floue. Tenez bien le téléphone.';
  return null;
}

// ---------- fond de studio ----------
const AP_FONDS = {
  clair: { nom: 'Studio clair', mur: ['#dfe3e8', '#f7f8fa', '#e9ecf0'], sol: ['#d3d8de', '#eef0f3'], ombre: '20,26,38', reflet: 0.10 },
  gris: { nom: 'Studio gris', mur: ['#6f7885', '#aeb5bf', '#8b939f'], sol: ['#5f6874', '#9aa2ad'], ombre: '8,12,20', reflet: 0.14 },
  nuit: { nom: 'Showroom nuit', mur: ['#0a1222', '#2a3a58', '#141f36'], sol: ['#070c17', '#26334d'], ombre: '0,0,0', reflet: 0.22 },
};
const AP_W = 1600, AP_H = 1200, AP_SOL = 0.83;
// Flou maison (trois passes de moyenne sur une image réduite) : le filtre du navigateur n'existe pas partout, notamment sur iPhone.
function apFlou(src, rayon) {
  const k = Math.max(1, rayon / 4), w = Math.ceil(src.width / k), hh = Math.ceil(src.height / k), R = Math.max(1, Math.round(rayon / k)), c = apToile(w, hh), x = c.getContext('2d', { willReadFrequently: true });
  x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, w, hh);
  const id = x.getImageData(0, 0, w, hh); let a = new Float32Array(id.data.length), b = new Float32Array(a.length);
  for (let i = 0; i < a.length; i += 4) { const al = id.data[i + 3] / 255; a[i] = id.data[i] * al; a[i + 1] = id.data[i + 1] * al; a[i + 2] = id.data[i + 2] * al; a[i + 3] = id.data[i + 3]; }
  const passe = (n, m, pn, pm) => { for (let l = 0; l < m; l++) for (let z = 0; z < 4; z++) { let t = 0; for (let q = -R; q <= R; q++) if (q >= 0 && q < n) t += a[l * pm + q * pn + z]; for (let q = 0; q < n; q++) { b[l * pm + q * pn + z] = t / (2 * R + 1); if (q + R + 1 < n) t += a[l * pm + (q + R + 1) * pn + z]; if (q - R >= 0) t -= a[l * pm + (q - R) * pn + z]; } } [a, b] = [b, a]; };
  for (let t = 0; t < 3; t++) { passe(w, hh, 4, 4 * w); passe(hh, w, 4 * w, 4); }
  for (let i = 0; i < a.length; i += 4) { const al = a[i + 3] / 255 || 1; id.data[i] = a[i] / al; id.data[i + 1] = a[i + 1] / al; id.data[i + 2] = a[i + 2] / al; id.data[i + 3] = a[i + 3]; }
  x.putImageData(id, 0, 0);
  const o = apToile(src.width, src.height), ox = o.getContext('2d'); ox.imageSmoothingQuality = 'high'; ox.drawImage(c, 0, 0, w * k, hh * k);
  return o;
}
function apDecor(fond) {
  const F = AP_FONDS[fond] || AP_FONDS.clair, c = apToile(AP_W, AP_H), x = c.getContext('2d'), hz = AP_H * 0.64;
  const rad = (cx, cy, r0, r1, a, b) => { const g = x.createRadialGradient(cx, cy, r0, cx, cy, r1); g.addColorStop(0, a); g.addColorStop(1, b); return g; };
  let g = x.createLinearGradient(0, 0, 0, hz - 70); F.mur.forEach((k, i) => g.addColorStop(i / 2, k)); x.fillStyle = g; x.fillRect(0, 0, AP_W, AP_H);
  g = x.createLinearGradient(0, hz - 70, 0, AP_H); g.addColorStop(0, F.mur[2]); g.addColorStop(0.28, F.sol[1]); g.addColorStop(1, F.sol[0]); x.fillStyle = g; x.fillRect(0, hz - 70, AP_W, AP_H);
  const lum = fond === 'nuit' ? '120,150,210' : '255,255,255';
  x.fillStyle = rad(AP_W / 2, AP_H * 0.42, 60, AP_W * 0.62, `rgba(${lum},${fond === 'nuit' ? 0.30 : 0.55})`, `rgba(${lum},0)`); x.fillRect(0, 0, AP_W, AP_H);
  x.fillStyle = rad(AP_W / 2, AP_H * 0.55, AP_W * 0.42, AP_W * 0.78, 'rgba(0,0,0,0)', `rgba(0,0,0,${fond === 'clair' ? 0.10 : 0.34})`); x.fillRect(0, 0, AP_W, AP_H);
  return c;
}
// Ne garde que la voiture (plus grand morceau), et mesure sa place : cadre, ligne des roues.
function apMasque(img) {
  const e = Math.min(1, 480 / img.width), w = Math.round(img.width * e), hh = Math.round(img.height * e), c = apToile(w, hh), x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(img, 0, 0, w, hh);
  const id = x.getImageData(0, 0, w, hh), d = id.data, lab = new Int32Array(w * hh), tailles = [0], pile = [];
  for (let i = 0; i < lab.length; i++) {
    if (lab[i] || d[4 * i + 3] < 110) continue;
    const k = tailles.length; let n = 0; lab[i] = k; pile.push(i);
    while (pile.length) {
      const j = pile.pop(), px = j % w; n++;
      for (const v of [px ? j - 1 : -1, px < w - 1 ? j + 1 : -1, j - w, j + w]) if (v >= 0 && v < lab.length && !lab[v] && d[4 * v + 3] >= 110) { lab[v] = k; pile.push(v); }
    }
    tailles.push(n);
  }
  if (tailles.length < 2) return null;
  const best = tailles.indexOf(Math.max(...tailles));
  let x0 = w, x1 = 0, y0 = hh, y1 = 0; const bas = new Array(w).fill(-1);
  for (let i = 0; i < lab.length; i++) if (lab[i] === best) { const px = i % w, py = (i / w) | 0; if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py; if (py > bas[px]) bas[px] = py; }
  // Morceaux parasites (passant, poteau) : effacés, avec une marge douce autour de la voiture.
  const m = apToile(w, hh), mx = m.getContext('2d'), mi = mx.createImageData(w, hh);
  for (let i = 0; i < lab.length; i++) if (lab[i] === best) mi.data[4 * i + 3] = 255;
  mx.putImageData(mi, 0, 0);
  // Ligne du sol : enveloppe basse de la silhouette, qui relie les points de contact des roues.
  const hull = [];
  for (let k = x0; k <= x1; k++) { if (bas[k] < 0) continue; const p = [k, bas[k]]; while (hull.length > 1) { const [a, b] = hull.slice(-2); if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) >= 0) hull.pop(); else break; } hull.push(p); }
  const bord = []; if (x0 <= 1) bord.push('à gauche'); if (x1 >= w - 2) bord.push('à droite'); if (y0 <= 1) bord.push('en haut'); if (y1 >= hh - 2) bord.push('en bas');
  return { e, masque: m, x0: x0 / e, x1: (x1 + 1) / e, y0: y0 / e, y1: (y1 + 1) / e, sol: hull.map(([a, b]) => [a / e, (b + 1) / e]), bas: bas.map((b, k) => [k / e, b / e]).filter((p) => p[1] >= 0), bord, part: Math.max(...tailles) / (w * hh) };
}
// Compose : décor, ombre au sol, reflet, voiture. Réglages : { fond, plaque: [[x1,y1],[x2,y2]] } (plaque en parts de l'image détourée).
function apStudio(img, reglages = {}) {
  const M = apMasque(img); if (!M || M.part < 0.04) return null;
  const F = AP_FONDS[reglages.fond] || AP_FONDS.clair, out = apDecor(reglages.fond), x = out.getContext('2d');
  // Voiture seule, bords parasites retirés, plaque cachée si demandé.
  const v = apToile(img.width, img.height), vx = v.getContext('2d');
  const mg = 2 / M.e; for (const [a, b] of [[0, 0], [mg, 0], [-mg, 0], [0, mg], [0, -mg], [mg, mg], [-mg, mg], [mg, -mg], [-mg, -mg]]) vx.drawImage(M.masque, a, b, img.width, img.height);
  vx.globalCompositeOperation = 'source-in'; vx.drawImage(img, 0, 0); vx.globalCompositeOperation = 'source-over';
  if (reglages.plaque) apPlaque(vx, reglages.plaque.map(([a, b]) => [a * img.width, b * img.height]));
  const lw = M.x1 - M.x0, lh = M.y1 - M.y0, s = Math.min((AP_W * 0.88) / lw, (AP_H * 0.62) / lh), dx = (AP_W - lw * s) / 2 - M.x0 * s, dy = AP_H * AP_SOL - M.y1 * s;
  const P = ([a, b], oy = 0) => [a * s + dx, b * s + dy + oy];
  const forme = (oy, flou, alpha) => {
    const o = apToile(AP_W, AP_H), x1 = o.getContext('2d'); x1.fillStyle = `rgb(${F.ombre})`; x1.beginPath();
    const haut = M.bas.filter((_, i) => i % 4 === 0);
    haut.forEach((p, i) => { const [a, b] = P([p[0], p[1]], -12); if (i) x1.lineTo(a, b); else x1.moveTo(a, b); });
    [...M.sol].reverse().forEach((p) => { const [a, b] = P(p, oy); x1.lineTo(a, b); });
    x1.closePath(); x1.fill(); x.save(); x.globalAlpha = alpha; x.drawImage(apFlou(o, flou), 0, 0); x.restore();
  };
  // Reflet léger du bas de la voiture dans le sol.
  const r = apToile(AP_W, AP_H), rx = r.getContext('2d'), ys = AP_H * AP_SOL;
  rx.save(); rx.translate(0, 2 * ys); rx.scale(1, -1); rx.drawImage(v, dx, dy, img.width * s, img.height * s); rx.restore();
  const fg = rx.createLinearGradient(0, ys, 0, ys + 130); fg.addColorStop(0, 'rgba(0,0,0,1)'); fg.addColorStop(1, 'rgba(0,0,0,0)');
  rx.globalCompositeOperation = 'destination-in'; rx.fillStyle = fg; rx.fillRect(0, 0, AP_W, AP_H);
  x.save(); x.globalAlpha = F.reflet; x.drawImage(apFlou(r, 5), 0, 0); x.restore();
  forme(34, 34, 0.42); forme(12, 13, 0.55); forme(4, 5, 0.6);
  x.imageSmoothingQuality = 'high'; x.drawImage(v, dx, dy, img.width * s, img.height * s);
  return { toile: out, bord: M.bord };
}
// Cache-plaque aux couleurs de Cohesif Auto, posé entre les deux bords touchés.
function apPlaque(x, [[x1, y1], [x2, y2]]) {
  if (x2 < x1) [x1, y1, x2, y2] = [x2, y2, x1, y1];
  const l = Math.hypot(x2 - x1, y2 - y1) * 1.04, hh = l * 0.225;
  x.save(); x.translate((x1 + x2) / 2, (y1 + y2) / 2); x.rotate(Math.atan2(y2 - y1, x2 - x1));
  x.beginPath(); x.roundRect(-l / 2, -hh / 2, l, hh, hh * 0.12); x.fillStyle = '#fff'; x.fill(); x.lineWidth = Math.max(1, hh * 0.05); x.strokeStyle = '#20242c'; x.stroke();
  x.fillStyle = '#0b1220'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `800 ${hh * 0.5}px Archivo, system-ui, sans-serif`; x.fillText('COHESIF AUTO', 0, hh * 0.04, l * 0.88); x.restore();
}
export { AP_CONSEIL, AP_FONDS, apSvg, apImg, apToile, apControle, apStudio };
