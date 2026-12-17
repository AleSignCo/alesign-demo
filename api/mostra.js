// Vercel serverless: /m/<slug> → RPC mostra_date + mostra_vizualizare (blochează prețurile la prima deschidere) + catalog_public(slug) → pagina Mostrei.
// 3 dec. 2026: /m/<slug> deschide întâi pagina de pornire (sigla, câteva fraze, butonul Mostrei și, dacă firma are un clip filmat de
// Alexandru în Storage, la demo-video/<lead_id>/clip.*, butonul clipului). Mostra însăși e la /m/<slug>?p=mostra.
// 8 dec. 2026: PROGRAMARE_URL (variabilă în Vercel, adresa paginii de programat apeluri) ajunge în Mostră ca link; fără ea, nimic nu se schimbă.
// 15 dec. 2026: termenul Mostrei se scrie pe pagini doar când e fix (termenFix). Cât Mostra nu e trimisă, baza îl mută în fiecare noapte (SQL 168).
// 16 dec. 2026: pagina de pornire primește și nișa firmei (din același mostra_date), ca să aleagă poza din decor la firmele fără clip.
// 17 dec. 2026: Mostra primește observația validată de Alexandru (prim_contact.campuri), doar bucățile care au voie să ajungă la client
//   (observatiePentru), și nișa firmei. Site-ul care nu s-a deschis la test rămâne fără scor (null), nu „0 din 100”.
import { randeazaMostra, mostraExpirata, mostraDejaClient, termenPentru } from '../lib/mostra.js';
import { randeazaUsa } from '../lib/mostra-usa.js';

const URL_SB = process.env.SUPABASE_URL;
const KEY_SB = process.env.SUPABASE_KEY;
const KEY_SERV = process.env.SUPABASE_SERVICE_KEY;
const H = () => ({ apikey: KEY_SB, Authorization: `Bearer ${KEY_SB}`, 'Content-Type': 'application/json' });
const rpc = async (fn, body) => { const r = await fetch(`${URL_SB}/rest/v1/rpc/${fn}`, { method: 'POST', headers: H(), body: JSON.stringify(body) }); if (!r.ok) return null; const t = await r.text(); try { return t ? JSON.parse(t) : null; } catch { return null; } };

// Clipul firmei: cel mai nou fișier clip.mp4 / clip.mov / clip.webm din folderul leadului, cu un link semnat de 6 ore.
// Orice lipsă (cheia, găleata, fișierul) înseamnă „fără clip”: pagina de pornire rămâne doar cu butonul Mostrei.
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

// E termenul Mostrei fix? Oglinda condiției din mostra_tine_pregatite (SQL 168): cât firma n-a primit Mostra (mesajul necopiat, nicio secvență
// pornită) și e încă în lista de apeluri, termenul se mută în fiecare noapte, deci data de pe pagină n-ar fi adevărată.
// true = fix; false = se mută; null = n-am putut afla (cheia lipsește, baza nu răspunde): paginile nu scriu atunci nicio dată.
const IN_LISTA = ['Nou', 'Fără răspuns', 'Contactat', 'Interesat'];
export async function termenFix(leadId, { f = fetch, url = URL_SB, cheie = KEY_SERV } = {}) {
  if (!url || !cheie || !/^\d+$/.test(String(leadId || ''))) return null;
  try {
    const r = await f(`${url}/rest/v1/leaduri?id=eq.${leadId}&select=mostra_trimisa_la,secventa_pornita_la,status&limit=1`, { headers: { apikey: cheie, Authorization: `Bearer ${cheie}` } });
    if (!r.ok) return null;
    const l = (await r.json())[0];
    if (!l) return null;
    return !(l.mostra_trimisa_la == null && l.secventa_pornita_la == null && IN_LISTA.includes(l.status == null ? 'Nou' : l.status));
  } catch { return null; }
}

// Observația validată de Alexandru pentru firmă (prim_contact.campuri), pentru Mostra cu observație. La client ajung doar cele cinci bucăți
// de mai jos; ciorna mesajului, acțiunea, obstacolul, răspunsul, canalul și restul rândului rămân în bază. Mostra cu observație e doar la
// firmele cu `actiune` scrisă. Orice lipsă sau eroare (cheia, rândul, baza, un câmp gol) → null, iar Mostra rămâne cea de până acum.
const sir = (v) => (typeof v === 'string' ? v.trim() : '');
export async function observatiePentru(leadId, { f = fetch, url = URL_SB, cheie = KEY_SERV } = {}) {
  if (!url || !cheie || !/^\d+$/.test(String(leadId || ''))) return null;
  try {
    const r = await f(`${url}/rest/v1/prim_contact?lead_id=eq.${leadId}&select=campuri&limit=1`, { headers: { apikey: cheie, Authorization: `Bearer ${cheie}` } });
    if (!r.ok) return null;
    const rand = (await r.json())[0];
    const c = rand && rand.campuri;
    if (!c || typeof c !== 'object' || Array.isArray(c)) return null;
    const observatie = sir(c.observatie), schimbare = sir(c.schimbare);
    if (!sir(c.actiune) || !observatie || !schimbare) return null;
    const rc = c.recomandare && typeof c.recomandare === 'object' && !Array.isArray(c.recomandare) ? c.recomandare : null;
    const recomandare = rc ? { cod: sir(rc.cod), livrabil: sir(rc.livrabil), pastram: sir(rc.pastram), trebuie: sir(rc.trebuie) } : null;
    return { observatie, schimbare, loc: sir(c.loc), pastrez: sir(c.pastrez), recomandare: recomandare && (recomandare.cod || recomandare.livrabil) ? recomandare : null };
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

    // pagina de pornire: la fiecare firmă, cât omul n-a apăsat încă „Deschide Mostra”. Deschiderea linkului se numără aici, o singură dată.
    const dinUsa = String(req.query.p || '') === 'mostra';
    if (!dinUsa) {
      const [clip, fix] = await Promise.all([clipPentru(m.lead_id), termenFix(m.lead_id), rpc('mostra_vizualizare', { p_slug: slug })]);
      res.setHeader('Cache-Control', 'private, no-store');
      res.status(200).send(randeazaUsa({ firma: m.firma, nisa: m.nisa, rating: m.rating, nr_recenzii: m.nr_recenzii, expira_la: m.mostra_expira, termen_fix: fix === true, clip, mostra_url: `/m/${slug}?p=mostra` }));
      return;
    }

    // Mostra se deschide doar din pagina de pornire, unde linkul a fost deja numărat și prețurile blocate (mostra_vizualizare)
    const [cat0, fix, obs] = await Promise.all([rpc('catalog_public', { p_slug: slug }), termenFix(m.lead_id), observatiePentru(m.lead_id)]);
    const catalog = cat0 || { pachete: [], module: [], reguli: {}, setari: {}, blocat: {} };

    const scor = m.audit_scor == null ? null : Number(m.audit_scor);
    const ramura = !m.cu_site ? 'fara_site' : scor == null ? 'site_slab' : scor < 60 ? 'site_slab' : 'site_bun';
    const host = req.headers.host || 'demo.alesign.net';
    const d = {
      slug, firma: m.firma, nisa: m.nisa, zona: m.zona, rating: m.rating, nr_recenzii: m.nr_recenzii,
      termen: termenPentru(m.nisa, m.firma),
      // „Mulțumesc pentru discuție” doar când am vorbit: statusul „Interesat” îl pune Alexandru după apel
      vorbit: m.status === 'Interesat',
      // site care nu s-a deschis la test: fără scor (null); pagina scrie „nu s-a deschis”, nu „0 din 100”
      ramura, scor,
      probleme: Array.isArray(m.audit_probleme) ? m.audit_probleme : [],
      demo_url: `https://${host}/${m.demo_slug}`,
      expira_la: m.mostra_expira, termen_fix: fix === true, prelungita: !!m.mostra_prelungita,
      cu_site: !!m.cu_site,
      catalog,
      programare_url: process.env.PROGRAMARE_URL || '',
      // ramura decide ce recomand: fără site → Growth (cu Launch ca punct de pornire); site slab → Growth; site bun → Growth
      recomandat: 'crestere',
      // observația validată (sau null): cu ea, aceleași blocuri arată observația, schimbarea și recomandarea lui Alexandru
      obs,
    };
    if (ramura === 'site_slab' && scor == null) d.probleme = [{ vazut: 'Site-ul nu s-a încărcat când l-am testat.', costa: 'Cine a intrat în acel moment a dat de o pagină care nu se deschide.', facem: 'Îl repun pe picioare odată cu Website Refresh.' }, ...d.probleme];

    res.setHeader('Cache-Control', 'private, no-store');
    res.status(200).send(randeazaMostra(d));
  } catch (e) {
    res.status(500).send(`<p style="font-family:sans-serif">Eroare: ${String(e.message || e).replace(/</g, '&lt;')}</p>`);
  }
}
