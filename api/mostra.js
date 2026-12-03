// Vercel serverless: /m/<slug> → RPC mostra_date + mostra_vizualizare (blochează prețurile la prima deschidere) + catalog_public(slug) → pagina Mostrei.
// 3 dec. 2026: dacă firma are un clip filmat de Alexandru (Storage: demo-video/<lead_id>/clip.*), /m/<slug> deschide întâi ușa
// (sigla, câteva fraze, clipul și butonul spre Mostră); Mostra însăși e la /m/<slug>?p=mostra. Fără clip, totul merge ca până acum.
import { randeazaMostra, mostraExpirata, mostraDejaClient } from '../lib/mostra.js';
import { randeazaUsa } from '../lib/mostra-usa.js';

const URL_SB = process.env.SUPABASE_URL;
const KEY_SB = process.env.SUPABASE_KEY;
const KEY_SERV = process.env.SUPABASE_SERVICE_KEY;
const H = () => ({ apikey: KEY_SB, Authorization: `Bearer ${KEY_SB}`, 'Content-Type': 'application/json' });
const TERMEN = { beauty: 'salon', salon: 'salon', wellness: 'spa', spa: 'spa', barbershop: 'barbershop', frizerie: 'frizerie', horeca: 'restaurant', restaurant: 'restaurant', cafenea: 'cafenea', medical: 'clinică', clinica: 'clinică', dental: 'cabinet stomatologic', stomatologie: 'cabinet stomatologic', estetic: 'clinică de estetică', imobiliare: 'agenție imobiliară', fitness: 'sală de fitness' };
const rpc = async (fn, body) => { const r = await fetch(`${URL_SB}/rest/v1/rpc/${fn}`, { method: 'POST', headers: H(), body: JSON.stringify(body) }); if (!r.ok) return null; const t = await r.text(); try { return t ? JSON.parse(t) : null; } catch { return null; } };

// Clipul firmei: cel mai nou fișier clip.mp4 / clip.mov / clip.webm din folderul leadului, cu un link semnat de 6 ore.
// Orice lipsă (cheia, găleata, fișierul) înseamnă „fără clip”: Mostra se deschide direct, ca înainte.
export async function clipPentru(leadId, { f = fetch, url = URL_SB, cheie = KEY_SERV } = {}) {
  if (!url || !cheie || !/^\d+$/.test(String(leadId || ''))) return null;
  const hs = { apikey: cheie, Authorization: `Bearer ${cheie}`, 'Content-Type': 'application/json' };
  try {
    const l = await f(`${url}/storage/v1/object/list/demo-video`, { method: 'POST', headers: hs, body: JSON.stringify({ prefix: `${leadId}/`, limit: 20, sortBy: { column: 'updated_at', order: 'desc' } }) });
    if (!l.ok) return null;
    const lista = await l.json();
    const fis = (Array.isArray(lista) ? lista : []).find((x) => x && x.id && /^clip\.(mp4|mov|webm)$/i.test(String(x.name || '')));
    if (!fis) return null;
    const s = await f(`${url}/storage/v1/object/sign/demo-video/${leadId}/${fis.name}`, { method: 'POST', headers: hs, body: JSON.stringify({ expiresIn: 21600 }) });
    if (!s.ok) return null;
    const j = await s.json();
    return j && j.signedURL ? { url: `${url}/storage/v1${j.signedURL}`, nume: fis.name } : null;
  } catch { return null; }
}

export default async function handler(req, res) {
  const slug = String(req.query.slug || '').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 80);
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  if (!slug) { res.status(404).send(mostraExpirata({})); return; }
  if (!URL_SB || !KEY_SB) { res.status(500).send('<p style="font-family:sans-serif">Lipsesc variabilele SUPABASE_URL / SUPABASE_KEY.</p>'); return; }
  try {
    const m = await rpc('mostra_date', { p_slug: slug });
    if (!m || !m.lead_id) { res.status(404).send(mostraExpirata({})); return; }
    // clientul care apasă iar pe linkul Mostrei (SQL 26: mostra_date dă și statusul): fără configurator, fără cerere nouă; îl trimitem la spațiul lui
    if (m.status === 'Client') { res.setHeader('Cache-Control', 'private, no-store'); res.status(200).send(mostraDejaClient({ firma: m.firma })); return; }

    // ușa: doar când firma are clip și omul n-a apăsat încă „Deschide Mostra”. Deschiderea linkului se numără aici, o singură dată.
    const dinUsa = String(req.query.p || '') === 'mostra';
    const clip = dinUsa ? null : await clipPentru(m.lead_id);
    if (clip) {
      await rpc('mostra_vizualizare', { p_slug: slug });
      res.setHeader('Cache-Control', 'private, no-store');
      res.status(200).send(randeazaUsa({ firma: m.firma, rating: m.rating, nr_recenzii: m.nr_recenzii, expira_la: m.mostra_expira, clip, mostra_url: `/m/${slug}?p=mostra` }));
      return;
    }

    // întâi vizualizarea (fixează prețurile 7 zile de la prima deschidere), apoi catalogul cu prețurile blocate
    // (venit din ușă, linkul e deja numărat; mostra_vizualizare nu schimbă prețurile blocate la prima deschidere)
    if (!dinUsa) await rpc('mostra_vizualizare', { p_slug: slug });
    const catalog = (await rpc('catalog_public', { p_slug: slug })) || { pachete: [], module: [], reguli: {}, setari: {}, blocat: {} };

    const scor = m.audit_scor == null ? null : Number(m.audit_scor);
    const ramura = !m.cu_site ? 'fara_site' : scor == null ? 'site_slab' : scor < 60 ? 'site_slab' : 'site_bun';
    const host = req.headers.host || 'demo.alesign.net';
    const d = {
      slug, firma: m.firma, zona: m.zona, rating: m.rating, nr_recenzii: m.nr_recenzii,
      termen: TERMEN[String(m.nisa || '').toLowerCase()] || 'firmă',
      ramura, scor: scor == null && ramura === 'site_slab' ? 0 : scor,
      probleme: Array.isArray(m.audit_probleme) ? m.audit_probleme : [],
      demo_url: `https://${host}/${m.demo_slug}`,
      expira_la: m.mostra_expira, prelungita: !!m.mostra_prelungita,
      cu_site: !!m.cu_site,
      catalog,
      // ramura decide ce recomand: fără site → Growth (cu Launch ca punct de pornire); site slab → Growth; site bun → Growth
      recomandat: 'crestere',
    };
    if (ramura === 'site_slab' && scor == null) d.probleme = [{ vazut: 'Site-ul nu s-a încărcat când l-am testat.', costa: 'Cine a intrat în acel moment a dat de o pagină care nu se deschide.', facem: 'Îl repun pe picioare odată cu Website Refresh.' }, ...d.probleme];

    res.setHeader('Cache-Control', 'private, no-store');
    res.status(200).send(randeazaMostra(d));
  } catch (e) {
    res.status(500).send(`<p style="font-family:sans-serif">Eroare: ${String(e.message || e).replace(/</g, '&lt;')}</p>`);
  }
}
