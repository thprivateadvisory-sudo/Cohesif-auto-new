const h = (v) => String(v).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// Renvoie true seulement si l'e-mail est bien parti.
export async function envoyerEmail(env, a, sujet, lignes) {
  if (!env.RESEND_API_KEY) return false;
  try {
    const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: 'Bearer ' + env.RESEND_API_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ from: env.EMAIL_FROM, reply_to: env.CONTACT, to: [a], subject: sujet, text: lignes.join('\n\n'), html: `<div style="font:16px/1.6 -apple-system,Segoe UI,Arial,sans-serif;color:#0b1220;max-width:560px">${lignes.map((l) => `<p>${h(l)}</p>`).join('')}<p style="color:#657086;font-size:14px">Cohesif Auto, Groupe Cohesif</p></div>` }) });
    if (!r.ok) console.error('email', r.status);
    return r.ok;
  } catch (e) { console.error('email', e.message); return false; }
}
