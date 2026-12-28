(() => {
  const jeton = document.currentScript.dataset.jeton, f = document.getElementById('f');
  document.getElementById('imprimer').addEventListener('click', async () => {
    // Les images chargées au défilement doivent l'être avant l'impression.
    await Promise.all([...document.images].map((i) => { i.loading = 'eager'; return i.complete ? 0 : new Promise((r) => { i.onload = i.onerror = r; }); }));
    print();
  });
  if (f) f.addEventListener('submit', async (e) => {
    e.preventDefault(); const b = f.querySelector('button'), r = document.getElementById('r'); b.disabled = true; r.textContent = 'Envoi…';
    try { const x = await fetch(`/api/p/${jeton}/contact`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.fromEntries(new FormData(f))) }), j = await x.json(); if (!x.ok) throw new Error(j.erreur); f.innerHTML = '<p class="merci" role="status"><b>Demande envoyée.</b> Cohesif Auto vous rappelle.</p>'; }
    catch (x) { b.disabled = false; r.textContent = x.message || 'L’envoi n’a pas marché. Réessayez.'; }
  });
})();
