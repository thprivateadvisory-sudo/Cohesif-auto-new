// Analyse du bruit moteur, faite sur le téléphone. Aucun son n'est envoyé : seulement des mesures et l'image du spectre.
export function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let l = 2; l <= n; l <<= 1) { const a = -2 * Math.PI / l, wr = Math.cos(a), wi = Math.sin(a), d = l >> 1; for (let i = 0; i < n; i += l) { let r = 1, s = 0; for (let k = 0; k < d; k++) { const p = i + k, q = p + d, x = re[q] * r - im[q] * s, y = re[q] * s + im[q] * r; re[q] = re[p] - x; im[q] = im[p] - y; re[p] += x; im[p] += y; const t = r * wr - s * wi; s = r * wi + s * wr; r = t; } } }
}
export function spectres(x, N, pas) {
  const f = Float64Array.from({ length: N }, (_, i) => 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N)), l = [];
  for (let d = 0; d + N <= x.length; d += pas) { const re = new Float64Array(N), im = new Float64Array(N); for (let i = 0; i < N; i++) re[i] = x[d + i] * f[i]; fft(re, im); const m = new Float32Array(N / 2); for (let i = 0; i < N / 2; i++) m[i] = 10 * Math.log10((re[i] * re[i] + im[i] * im[i]) / (N * N / 16) + 1e-12); l.push(m); }
  return l;
}
function biquad(x, sr, type, f0) {
  const w = 2 * Math.PI * f0 / sr, c = Math.cos(w), al = Math.sin(w) / Math.SQRT2, a0 = 1 + al, k = type === 'bas' ? (1 - c) / 2 : (1 + c) / 2;
  const b0 = k / a0, b1 = (type === 'bas' ? 2 * k : -2 * k) / a0, b2 = k / a0, a1 = -2 * c / a0, a2 = (1 - al) / a0, y = new Float32Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) { const v = b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; }
  return y;
}
const bande = (x, sr, a, b) => biquad(biquad(biquad(biquad(x, sr, 'haut', a), sr, 'haut', a), sr, 'bas', b), sr, 'bas', b);
// Enveloppe ramenée à environ 1 000 points par seconde, sans sa valeur moyenne.
function enveloppe(x, sr) { const q = Math.max(1, Math.round(sr / 1000)), n = Math.floor(x.length / q), e = new Float32Array(n); for (let i = 0; i < n; i++) { let s = 0; for (let k = 0; k < q; k++) s += Math.abs(x[i * q + k]); e[i] = s / q; } const m = e.reduce((a, b) => a + b, 0) / n; for (let i = 0; i < n; i++) e[i] -= m; return { e, sr: sr / q }; }
// Rythme le plus net entre fMin et fMax : le plus court parmi les retours presque aussi forts que le meilleur.
function rythme({ e, sr }, fMin, fMax, d = 0, n = e.length) {
  const a = Math.max(2, Math.floor(sr / fMax)), b = Math.min(Math.ceil(sr / fMin), (n >> 1) - 1), c = new Float32Array(b + 2); let z = 0; for (let i = 0; i < n; i++) z += e[d + i] ** 2; if (!z) return null;
  for (let l = a - 1; l <= b + 1; l++) { let s = 0; for (let i = 0; i + l < n; i++) s += e[d + i] * e[d + i + l]; c[l] = s / z * n / (n - l); }
  let max = 0; const pics = []; for (let l = a; l <= b; l++) if (c[l] >= c[l - 1] && c[l] > c[l + 1]) { pics.push(l); max = Math.max(max, c[l]); }
  const p = pics.find((l) => c[l] >= 0.8 * max); if (!p || max <= 0) return null;
  const u = c[p - 1], v = c[p], w = c[p + 1], dl = (u - w) / (2 * (u - 2 * v + w)) || 0; return { f: sr / (p + dl), q: Math.min(1, v) };
}
// Force d'une fréquence dans l'enveloppe.
function force({ e, sr }, f) { let r = 0, i = 0; for (let k = 0; k < e.length; k++) { const w = 0.5 - 0.5 * Math.cos(2 * Math.PI * k / e.length), a = 2 * Math.PI * f * k / sr; r += e[k] * w * Math.cos(a); i += e[k] * w * Math.sin(a); } return Math.hypot(r, i) / e.length; }
const ar = (v, d = 0) => (v == null || !isFinite(v) ? null : Math.round(v * 10 ** d) / 10 ** d);

export function analyser(x, sr, { phase = 'ralenti', cylindres = 4, electrique = false } = {}) {
  let z = 0, sat = 0; for (const v of x) { z += v * v; if (Math.abs(v) > 0.985) sat++; }
  const o = { phase, duree_s: ar(x.length / sr, 1), niveau_db: ar(10 * Math.log10(z / x.length + 1e-12), 1), saturation_pct: ar(100 * sat / x.length, 2) };
  const mid = enveloppe(bande(x, sr, 250, 4000), sr), haut = bande(x, sr, 1500, Math.min(7000, sr * 0.4));
  if (!electrique) {
    const cyl = cylindres || 4, [r1, r2] = phase === 'ralenti' ? [550, 1300] : [1400, 3600], hz = (t) => t / 120 * cyl, R = rythme(mid, hz(r1), hz(r2));
    o.cylindres = cylindres || null; o.regime_confiance = !R || R.q < 0.12 ? 'aucune' : R.q < 0.3 ? 'faible' : R.q < 0.55 ? 'moyenne' : 'bonne';
    if (R && R.q >= 0.12) {
      o.regime_estime = Math.round(R.f * 120 / cyl / 10) * 10; o.regularite = ar(R.q, 2);
      const L = Math.round(mid.sr * 1.2), fs = []; for (let d = 0; d + L <= mid.e.length; d += L >> 1) { const w = rythme(mid, R.f * 0.75, R.f * 1.33, d, L); if (w) fs.push(w.f); }
      if (fs.length > 3) { const m = fs.reduce((a, b) => a + b) / fs.length; o.instabilite_pct = ar(100 * Math.sqrt(fs.reduce((a, b) => a + (b - m) ** 2, 0) / fs.length) / m, 1); }
      if (cyl > 1 && cylindres) { let s = 0; for (let k = 1; k < cyl; k++) s += force(mid, R.f * k / cyl) ** 2; o.rate_allumage = ar(Math.sqrt(s) / (force(mid, R.f) + 1e-9), 2); }
      const H = rythme(enveloppe(haut, sr), 4, 220); if (H && H.q > 0.3) o.chocs_par_tour = ar(H.f / (R.f * 2 / cyl), 2);
    }
  }
  let m2 = 0, m4 = 0; for (const v of haut) { const q = v * v; m2 += q; m4 += q * q; } o.chocs = ar(m4 / haut.length / (m2 / haut.length) ** 2, 1);
  // Sifflements : raies étroites, tenues dans le temps, au-dessus du fond voisin.
  const N = 8192, S = spectres(x, N, 4096), n = N / 2, moy = new Float32Array(n); for (const s of S) for (let i = 0; i < n; i++) moy[i] += s[i] / S.length;
  const fond = (s, i) => { const d = Math.max(6, Math.round(i * 0.08)), t = []; for (let k = Math.max(1, i - d); k <= Math.min(n - 1, i + d); k++) if (Math.abs(k - i) > 2) t.push(s[k]); t.sort((a, b) => a - b); return t[t.length >> 1]; }, raies = [];
  for (let i = Math.ceil(500 * N / sr); i < Math.min(n - 2, 13000 * N / sr); i++) { if (moy[i] < moy[i - 1] || moy[i] < moy[i + 1]) continue; const d = moy[i] - fond(moy, i); if (d < 9) continue; const tenue = S.filter((s) => Math.max(s[i - 1], s[i], s[i + 1]) - fond(s, i) > 6).length / S.length; if (tenue > 0.6) raies.push({ hz: Math.round(i * sr / N), db: ar(d, 1) }); }
  o.sifflements = raies.sort((a, b) => b.db - a.db).slice(0, 5);
  const niv = (a, b) => { let s = 0, k = 0; for (let i = Math.round(a * N / sr); i < Math.min(n, b * N / sr); i++, k++) s += 10 ** (moy[i] / 10); return 10 * Math.log10(s / k + 1e-12); };
  o.souffle_db = ar(niv(5000, 12000) - niv(100, 1000), 1);
  return o;
}

// Image du spectre : temps en largeur, fréquence en hauteur (échelle logarithmique, 40 Hz à 14 kHz).
export function dessiner(cv, x, sr) {
  const W = cv.width, H = cv.height, G = 44, B = 26, c = cv.getContext('2d'), S = spectres(x, 4096, Math.max(512, Math.floor((x.length - 4096) / (W - G)))), im = c.createImageData(W - G, H - B), fm = 40, fx = Math.min(14000, sr / 2.1);
  let max = -200; for (const s of S) for (let i = 4; i < s.length; i++) if (s[i] > max) max = s[i];
  const teinte = (t) => (t < 0.5 ? [11 + 36 * t, 18 + 122 * t, 32 + 288 * t] : [29 + 452 * (t - 0.5), 79 + 330 * (t - 0.5), 176 + 140 * (t - 0.5)]);
  for (let px = 0; px < W - G; px++) { const s = S[Math.min(S.length - 1, Math.floor(px * S.length / (W - G)))]; for (let py = 0; py < H - B; py++) { const f = fm * (fx / fm) ** (1 - py / (H - B)), k = f * 4096 / sr, i = Math.floor(k), v = s[i] + (s[Math.min(i + 1, s.length - 1)] - s[i]) * (k - i), [r, g, b] = teinte(Math.max(0, Math.min(1, (v - max + 75) / 75))), q = 4 * (py * (W - G) + px); im.data[q] = r; im.data[q + 1] = g; im.data[q + 2] = b; im.data[q + 3] = 255; } }
  c.fillStyle = '#0b1220'; c.fillRect(0, 0, W, H); c.putImageData(im, G, 0); c.fillStyle = '#cfd5df'; c.font = '12px system-ui, sans-serif'; c.textAlign = 'right';
  for (const f of [100, 300, 1000, 3000, 10000]) { const y = (H - B) * (1 - Math.log(f / fm) / Math.log(fx / fm)); c.fillText(f >= 1000 ? f / 1000 + ' kHz' : f + ' Hz', G - 5, y + 4); }
  c.textAlign = 'center'; const T = x.length / sr; for (let s = 2; s < T; s += 2) c.fillText(s + ' s', G + (W - G) * s / T, H - 8);
}
