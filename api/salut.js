// Vercel serverless: GET /api/salut → ce are nevoie pagina publică /salut ca să fie la zi, ca JSON:
//   clip     linkul semnat (6 ore) al clipului de prezentare, dacă e urcat în Storage la demo-video/<clientul intern>/clip.*
//   preturi  prețurile de azi ale pachetelor arătate pe pagină, din catalog_public (aceleași ca în Mostră și în ofertă)
//   oferte   oferta listei SISTEM și regula Fondator, din oferte_lansare, doar cât sunt active
// Orice lipsă înseamnă „fără bucata aceea”: pagina își ascunde singură clipul, prețul sau oferta. Nicio dată de vizitator nu trece pe aici.
import { clipPentru } from './mostra.js';

const URL_SB = process.env.SUPABASE_URL;
const KEY_SB = process.env.SUPABASE_KEY;
const KEY_SERV = process.env.SUPABASE_SERVICE_KEY;
const PACHETE = ['prezenta', 'crestere', 'lansare'];

export async function dateSalut({ f = fetch, url = URL_SB, anon = KEY_SB, cheie = KEY_SERV, acum = Date.now() } = {}) {
  const out = { clip: null, preturi: {}, oferte: {} };
  if (!url) return out;
  const hs = (k) => ({ apikey: k, Authorization: `Bearer ${k}`, 'Content-Type': 'application/json' });
  const json = async (r) => { if (!r || !r.ok) return null; try { return await r.json(); } catch { return null; } };
  // prețurile: catalogul public, fără slug (prețurile curente, neblocate pe nimeni)
  if (anon) {
    try {
      const c = await json(await f(`${url}/rest/v1/rpc/catalog_public`, { method: 'POST', headers: hs(anon), body: JSON.stringify({ p_slug: null }) }));
      for (const p of (c && c.pachete) || []) {
        if (!PACHETE.includes(p.cod) || !p.disponibil) continue;
        const pret = Number(p.pret);
        if (Number.isFinite(pret) && pret > 0) out.preturi[p.cod] = pret;
      }
    } catch { /* fără prețuri: pagina trimite la ofertă */ }
  }
  if (!cheie) return out;
  // ofertele active
  try {
    const o = await json(await f(`${url}/rest/v1/oferte_lansare?select=cod,activ,de_la,pana_la,inchisa_la,max_clienti,reduceri&cod=in.(LISTA_SISTEM,FONDATOR_BF)`, { headers: hs(cheie) }));
    const activa = (x) => x && x.activ && !x.inchisa_la && (!x.de_la || Date.parse(x.de_la) <= acum) && (!x.pana_la || Date.parse(x.pana_la) > acum);
    const proc = (v) => { const n = Number(v); return Number.isFinite(n) && n > 0 && n < 100 ? n : null; };
    const lista = (o || []).find((x) => x.cod === 'LISTA_SISTEM'); const fond = (o || []).find((x) => x.cod === 'FONDATOR_BF');
    if (activa(lista)) { const r = lista.reduceri || {}; if (proc(r.lunar)) out.oferte.lista = { lunar: proc(r.lunar), cu_recomandare: proc(r.lunar_cu_recomandare), pana_la: lista.pana_la || null }; }
    if (activa(fond)) {
      const r = fond.reduceri || {}; const l = (r.lunar && typeof r.lunar === 'object') ? r.lunar : {};
      const locuri = Number(fond.max_clienti); const luni = Number(r.luni);
      if (proc(l.prezenta) && proc(l.crestere) && locuri > 0 && luni > 0) out.oferte.fondator = { locuri, luni, prezenta: proc(l.prezenta), crestere: proc(l.crestere) };
    }
  } catch { /* fără oferte: pagina rămâne cu invitația simplă pe listă */ }
  // clipul: al clientului intern (AleSystem Design), urcat din Founder OS
  try {
    const s = await json(await f(`${url}/rest/v1/setari?cheie=eq.client_intern&select=valoare`, { headers: hs(cheie) }));
    const id = s && s[0] && String(s[0].valoare || '').trim();
    if (/^\d+$/.test(id || '')) { const c = await clipPentru(id, { f, url, cheie }); if (c && c.url) out.clip = { url: c.url }; }
  } catch { /* fără clip */ }
  return out;
}

export default async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  // linkul clipului ține 6 ore; răspunsul se poate ține 5 minute la margine, ca traficul dintr-un clip să nu lovească baza la fiecare vizită
  res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=300');
  try { res.status(200).send(JSON.stringify(await dateSalut())); }
  catch { res.status(200).send(JSON.stringify({ clip: null, preturi: {}, oferte: {} })); }
}
