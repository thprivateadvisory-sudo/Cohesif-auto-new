// La scène : la voiture détourée, ou sous sa housse tant qu'elle n'a pas de photo.
import { brut, html, ico } from './base.js';
const ADR = new Map();
// Voiture recadrée au plus près, gardée sur le téléphone pour s'afficher tout de suite.
async function detouree(p) {
  const k = `${p.id}-${p.v}`; if (ADR.has(k)) return ADR.get(k);
  const c = window.caches ? await caches.open('ca-scene').catch(() => null) : null, cle = `/_scene/${k}`; let b = c && await c.match(cle).then((r) => r && r.blob());
  if (!b) {
    const r = await fetch(`/api/photos/${p.id}/cut?v=${p.v}`); if (!r.ok) throw new Error('photo');
    const im = await createImageBitmap(await r.blob()), e = Math.min(1, 1100 / im.width), t = document.createElement('canvas'); t.width = Math.round(im.width * e); t.height = Math.round(im.height * e);
    const x = t.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, t.width, t.height); const d = x.getImageData(0, 0, t.width, t.height).data;
    let x0 = t.width, x1 = 0, y0 = t.height, y1 = 0; for (let y = 0; y < t.height; y += 2) for (let i = 0; i < t.width; i += 2) if (d[4 * (y * t.width + i) + 3] > 40) { if (i < x0) x0 = i; if (i > x1) x1 = i; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 - x0 < 50) throw new Error('vide');
    const s = document.createElement('canvas'); s.width = x1 - x0 + 2; s.height = y1 - y0 + 2; s.getContext('2d').drawImage(t, x0, y0, s.width, s.height, 0, 0, s.width, s.height);
    b = await new Promise((ok) => s.toBlob(ok, 'image/webp', 0.9)); c?.put(cle, new Response(b)).catch(() => {});
  }
  const u = URL.createObjectURL(b); ADR.set(k, u); return u;
}
export const oublierScene = () => { for (const u of ADR.values()) URL.revokeObjectURL(u); ADR.clear(); window.caches?.delete('ca-scene').catch(() => {}); };

const HOUSSE = brut(`<svg class="housse" viewBox="0 0 400 176" aria-hidden="true"><defs><linearGradient id="hs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="#d5e0fb"/><stop offset="1" stop-color="#9db6ee"/></linearGradient></defs>
<g fill="#0a1530"><circle cx="93" cy="146" r="26"/><circle cx="310" cy="146" r="26"/></g>
<path fill="url(#hs)" d="M10 154C5 128 10 106 42 99c28-6 58-8 76-22 26-24 56-42 104-43 46 0 76 16 102 44 22 4 48 9 60 23 11 14 10 34 6 53-6 5-13 5-18-1-6 6-15 6-21 0-6 5-14 5-20 0-7 5-16 5-22-1-7 6-17 6-24 0-8 6-18 6-26 0-8 6-19 6-27 0-8 6-18 5-26 0-8 5-18 5-25 0-8 6-17 5-24 0-8 5-17 5-24 0-7 6-16 6-23 0-7 5-16 5-22 0-7 5-15 5-21 0-6 5-13 5-17 2Z"/>
<g fill="none" stroke="#6f8fd8" stroke-linecap="round" stroke-width="2.4" opacity=".6"><path d="M118 77c-9 22-12 46-13 72M324 78c10 20 14 42 14 70M222 34c-8 34-10 72-7 114M160 48c-14 34-18 64-18 98M280 47c12 30 17 62 17 98M44 99c-10 14-13 30-12 46M382 104c5 14 4 28 1 42"/></g><path fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" d="M124 77c26-23 54-38 98-39 42 0 70 14 95 39" opacity=".9"/></svg>`);
export const plaque = (t) => (t ? html`<span class="plaque"><i>F</i><b>${t}</b><i></i></span>` : '');
export const auto = (v) => {
  const p = v.photo, pret = p && p.cut && ADR.get(`${p.id}-${p.v}`);
  return html`<div class="auto${p && !p.cut ? ' brute' : ''}">${!p ? HOUSSE : p.cut ? html`<img data-cut="${p.id}" data-v="${p.v}" ${pret ? brut(`src="${pret}"`) : ''} alt="" decoding="sync">` : html`<img src="/api/photos/${p.id}/${p.studio ? 'studio' : 'orig'}?v=${p.v}" alt="">`}</div>`;
};
export const poserAutos = (r) => r.querySelectorAll('img[data-cut]:not([src])').forEach((i) => detouree({ id: i.dataset.cut, v: i.dataset.v }).then((u) => { i.src = u; i.classList.add('arrive'); }).catch(() => { i.src = `/api/photos/${i.dataset.cut}/orig?v=${i.dataset.v}`; i.parentNode.classList.add('brute'); }));
export const segments = (l) => html`<div class="segs" aria-hidden="true">${l.map((c) => html`<i class="${c.etat}"></i>`)}</div>`;
export { ico };
