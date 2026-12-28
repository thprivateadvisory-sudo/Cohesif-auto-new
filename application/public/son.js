// Écoute du moteur : enregistre le son brut, sans le nettoyage automatique du téléphone, puis le mesure ici même.
import { $, html, ico, mot } from './base.js';
import { analyser, dessiner } from './analyse.js';
const PHASES = [{ cle: 'ralenti', nom: 'Au ralenti', s: 10, texte: 'Laissez tourner le moteur sans toucher à rien.' }, { cle: 'accelere', nom: 'À 2 500 tours', s: 8, texte: 'Au point mort, frein à main serré, montez doucement à 2 500 tours et tenez.' }];

export async function ecouter({ cylindres, electrique }) {
  const Ctx = window.AudioContext || window.webkitAudioContext; if (!Ctx || !navigator.mediaDevices) throw new Error('Ce navigateur ne sait pas enregistrer. Essayez avec Chrome ou Safari à jour.');
  const ctx = new Ctx(); let flot;
  try { flot = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 } }); } catch { ctx.close(); throw new Error('Le micro est fermé. Autorisez-le dans les réglages du navigateur.'); }
  await ctx.resume(); await ctx.audioWorklet.addModule('/capteur.js');
  const noeud = new AudioWorkletNode(ctx, 'capteur', { numberOfOutputs: 0 }), av = ctx.createAnalyser(), src = ctx.createMediaStreamSource(flot); av.fftSize = 2048; src.connect(noeud); src.connect(av);
  let tampon = null; noeud.port.onmessage = (e) => { if (tampon) tampon.push(e.data); };
  const d = document.createElement('dialog'); d.className = 'ecoute'; document.body.append(d);
  const fin = () => { flot.getTracks().forEach((t) => t.stop()); ctx.close(); if (d.open) d.close(); d.remove(); };
  return new Promise((ok) => {
    const mesures = []; let i = 0, anim, stop = false;
    d.addEventListener('close', () => { stop = true; cancelAnimationFrame(anim); fin(); ok(mesures.length ? mesures : null); });
    const trace = () => { const c = $('canvas', d); if (!c) return; const x = c.getContext('2d'), t = new Float32Array(av.fftSize); av.getFloatTimeDomainData(t); x.clearRect(0, 0, c.width, c.height); x.strokeStyle = '#7fa6f5'; x.lineWidth = 3; x.beginPath(); for (let k = 0; k < c.width; k += 2) { const y = c.height / 2 * (1 - Math.max(-1, Math.min(1, t[Math.floor(k * t.length / c.width)] * 3))); if (k) x.lineTo(k, y); else x.moveTo(k, y); } x.stroke(); anim = requestAnimationFrame(trace); };
    const pret = () => { const p = PHASES[i]; cancelAnimationFrame(anim); d.innerHTML = html`<header><button type="button" class="rond" data-s="x" aria-label="Fermer">${ico('x')}</button><span>Écoute ${i + 1} sur ${PHASES.length}</span></header><div><h2>${p.nom}</h2><p>${i ? p.texte : 'Dehors si possible, jamais dans un garage fermé. Capot ouvert, téléphone à 50 cm du moteur, loin des courroies et du ventilateur.'}</p>${!i && html`<p>${p.texte}</p>`}<canvas width="640" height="180" aria-hidden="true"></canvas></div><footer>${i > 0 && html`<button type="button" class="btn sec" data-s="x">S’arrêter là</button>`}<button type="button" class="btn" data-s="go">Enregistrer ${p.s} secondes</button></footer>`; trace(); };
    const go = async () => {
      const p = PHASES[i]; $('footer', d).innerHTML = html`<p class="compte" role="status">${p.s}</p>`; tampon = [];
      for (let s = p.s; s > 0 && !stop; s--) { $('.compte', d).textContent = s; await new Promise((r) => setTimeout(r, 1000)); }
      if (stop) return; const l = tampon; tampon = null; const n = l.reduce((a, b) => a + b.length, 0), x = new Float32Array(n); let k = 0; for (const b of l) { x.set(b, k); k += b.length; }
      if (n < ctx.sampleRate * 3) { mot('Le micro n’a rien donné. Réessayez.', true); return pret(); }
      $('footer', d).innerHTML = '<p class="compte pt">Mesure du son…</p>'; await new Promise((r) => setTimeout(r, 60));
      const m = analyser(x, ctx.sampleRate, { phase: p.cle, cylindres, electrique }), c = document.createElement('canvas'); c.width = 900; c.height = 420; dessiner(c, x, ctx.sampleRate); m.image = c.toDataURL('image/jpeg', 0.85); mesures.push(m);
      i++; if (i < PHASES.length && !electrique) pret(); else d.close();
    };
    d.addEventListener('click', (e) => { const s = e.target.closest('[data-s]')?.dataset.s; if (s === 'x') d.close(); if (s === 'go') go(); });
    d.showModal(); pret();
  });
}
