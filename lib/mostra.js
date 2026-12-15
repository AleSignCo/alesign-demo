// Mostra vie (Anexa v1.1, pasul 7) · v2 cu Catalog v2 (01.10.2026): pagina pe care o primește leadul după apel.
// demo.alesign.net/m/<slug> → deschidere (3 ramuri) · ce am văzut · demo · configurator de pachete (selecție multiplă, calcul live) · cum decurge · invitație + formular · prelungire · subsol.
// Șablon pe ramuri, zero text generat per lead. Catalogul (pachete, module, reguli, prețuri blocate) vine din RPC catalog_public(slug); niciun preț nu e scris aici.
// 3 dec. 2026 (cerute de Alexandru): 1. „Mulțumesc pentru discuție” apare doar când chiar am vorbit (d.vorbit); 2. cuvântul din căutare
//   („salon”, „barbershop”…) se ia întâi din numele firmei (termenPentru); 3. observația despre social, pe care n-am verificat-o, a ieșit:
//   rămân doar constatările adevărate, una, două sau trei; 4. la pachete se vede întâi un singur punct de pornire, iar catalogul întreg
//   se deschide din buton. Configuratorul e același: selecția și cererea merg ca înainte.
// 8 dec. 2026 (cerut de Alexandru): linkul spre pagina de programat apeluri, sub butonul formularului și în mesajul de mulțumire.
// 10 dec. 2026: „Vorbim 30 de minute” (era 15), cât are apelul pe pagina de programare.
// 15 dec. 2026: „valabil până pe …” se scrie sus și în subsol doar când termenul e fix (d.termen_fix); cât Mostra nu e trimisă, el se mută în fiecare noapte.
//   Adresa vine din variabila PROGRAMARE_URL a proiectului din Vercel (api/mostra.js); fără ea, Mostra arată ca înainte.
import { randeazaConfigurator, scriptConfigurator, CSS_CONFIGURATOR } from './configurator.js';

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const dataRo = (d) => (d ? new Date(d).toLocaleDateString('ro-RO', { day: 'numeric', month: 'long' }) : '');
const nr = (v) => (v == null || v === '' ? '' : Number(v).toLocaleString('ro-RO'));
const stele = (v) => String(v ?? '').replace('.', ',');
const deR = (n) => { n = Number(n || 0); return n % 100 === 0 || n % 100 >= 20 ? 'de ' : ''; };
// „4,8 stele din 120 de recenzii”, sau o formulare fără cifre când leadul nu are rating (leaduri mock / fișă fără recenzii)
const recenzii = (d) => (d.rating && d.nr_recenzii ? `${stele(d.rating)} stele din ${nr(d.nr_recenzii)} ${deR(d.nr_recenzii)}recenzii` : d.rating ? `${stele(d.rating)} stele` : 'recenzii bune');

export const FRAZA_PRELUNGIRE = 'Da, vreau să prelungesc acest termen cu 7 zile';

// Pagina de programat apeluri: doar o adresă https întreagă; orice altceva (gol, http, text, spații) înseamnă „fără link”.
export function linkProgramare(v) {
  const s = String(v ?? '').trim();
  if (!/^https:\/\/[^\s"'<>`]+$/i.test(s)) return '';
  try { const u = new URL(s); return u.protocol === 'https:' && u.hostname.includes('.') ? u.href : ''; } catch { return ''; }
}

// Cuvântul cu care caută un client firma: întâi din numele ei (un barbershop trecut la „Beauty” nu e „salon”), apoi din nișă.
const fara = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
// Doar ce spune limpede numele (citit pe firmele din bază, 3 dec. 2026): „Beauty Clinic” rămâne salon, un coafor cu manichiură rămâne salon.
const DIN_NUME = [[/barber/, 'barbershop'], [/frizer/, 'frizerie'], [/coafor|coafur|hair/, 'salon'], [/nail|unghi|manichiur/, 'salon de manichiură'],
  [/masaj|massage/, 'salon de masaj'], [/\bspa\b/, 'spa']];
const DIN_NISA = { beauty: 'salon', salon: 'salon', wellness: 'spa', spa: 'spa', barbershop: 'barbershop', frizerie: 'frizerie', horeca: 'restaurant', restaurant: 'restaurant',
  cafenea: 'cafenea', medical: 'clinică', clinica: 'clinică', dental: 'cabinet stomatologic', stomatologie: 'cabinet stomatologic', estetic: 'clinică de estetică',
  imobiliare: 'agenție imobiliară', fitness: 'sală de fitness' };
export function termenPentru(nisa, firma) {
  const n = fara(firma);
  const dinNume = DIN_NUME.find(([re]) => re.test(n));
  return dinNume ? dinNume[1] : DIN_NISA[fara(nisa)] || 'firmă';
}
// primul rând al scrisorii: mulțumesc doar pentru o discuție care a avut loc
const inceput = (d, cum) => (d.vorbit ? `Mulțumesc pentru discuție. ${cum}, ți-am pregătit ceva concret.` : 'Îți scriu pentru că ți-am pregătit ceva concret.');
const LUCRURI = ['', 'un lucru pe care l-aș face', 'două lucruri pe care le-aș face', 'trei lucruri pe care le-aș face'];

const RAMURI = {
  fara_site: {
    eyebrow: 'O mostră pentru',
    scrisoare: (d) => [
      inceput(d, 'Cum am vorbit'),
      `Am căutat ${d.firma} cum ar face-o un client nou: pe Google, de pe telefon. Am găsit ${recenzii(d)}, ceea ce spune multe despre cum lucrezi. Doar că, după recenzii, clientul nu mai are unde să meargă: nu vede serviciile, prețurile sau cum arată locul. Și acolo se pierd oameni care erau deja convinși.`,
      `Google e primul loc unde te caută cineva. Al doilea sunt Instagram și TikTok, unde omul hotărăște dacă îi place ce vede. Te pot ajuta la amândouă. Am început cu primul: mai jos e cum ar putea arăta ${d.firma} online. E o mostră făcută din ce se vede public despre tine; site-ul adevărat îl fac cu pozele și cu vorbele tale.`,
    ],
    observatii: (d) => [
      { vazut: 'Fără site, în Google apari doar cu fișa de pe hartă.', costa: `La căutări ca „${d.termen || 'firmă'} ${d.zona || 'în zonă'}”, fișa ta stă singură lângă firme care au și fișă, și site.`, facem: 'Site și fișă Google lucrate pe serviciu și zonă.' },
      { vazut: 'Recenziile tale sunt excelente, dar nu duc nicăieri.', costa: 'Omul deja convins nu are unde să vadă prețuri și să programeze.', facem: 'Pagină de servicii și programare, legată de fișa Google.' },
    ],
    pornire: 'lansare', // combo din catalog (Launch): website nou + 3 luni Presence
    recomandat: 'crestere',
  },
  site_slab: {
    eyebrow: 'O mostră pentru',
    scrisoare: (d) => [
      inceput(d, 'Cum am promis'),
      `Am făcut ce face orice client nou înainte să sune: te-am căutat pe Google, de pe telefon. Recenziile arată foarte bine: ${recenzii(d)}. Apoi am deschis site-ul, și acolo lucrurile stau altfel: ${d.scor} din 100 la testele pe care le folosește Google ca să decidă pe cine arată primul. Un client care așteaptă prea mult sau nu găsește repede ce caută pe telefon pleacă, de obicei fără să sune.`,
      `Îți refac site-ul și îl găzduiesc eu: mai rapid, cu adresele vechi păstrate, ca Google să nu piardă nimic din ce știe deja despre tine. Dacă vrei să rămână unde e acum, îți spun exact ce e de reparat. Apoi mă ocup de locul unde oamenii aleg: Instagram și TikTok. ${d.nObs ? 'Mai jos găsești ce am observat și o mostră de direcție.' : 'Mai jos găsești o mostră de direcție.'}`,
    ],
    observatii: (d) => dinAudit(d),
    pornire: 'refresh', // Website Refresh, dăruit cu orice abonament
    recomandat: 'crestere',
  },
  site_bun: {
    eyebrow: 'O mostră pentru',
    scrisoare: (d) => [
      inceput(d, 'Cum am promis'),
      `Te-am căutat pe Google ca un client nou. Recenzii: ${recenzii(d)}. Site: ${d.scor} din 100. Rar văd o firmă din ${d.zona || 'zona ta'} cu amândouă în regulă, așa că nu îți scriu ca să îți vând un site. Ai deja unul bun.`,
      `Îți scriu pentru ce vine după Google: Instagram, TikTok, reclamele și mesajele care îi aduc pe clienți înapoi. Acolo se face diferența acum, iar din ce văd, ${d.firma} se ocupă de ele când are timp. ${d.nObs ? `Mai jos ${d.nObs === 1 ? 'e' : 'sunt'} ${LUCRURI[d.nObs]} în locul tău și o mostră de direcție.` : 'Mai jos e o mostră de direcție.'}`,
    ],
    observatii: (d) => dinAudit(d),
    pornire: null,
    recomandat: 'crestere',
  },
};

// Observațiile din Bot 2 (audit_probleme), cel mult trei. 3 dec. 2026: fără umplutura despre social, pe care n-am verificat-o;
// dacă auditul a găsit un singur lucru, se arată unul.
function dinAudit(d) {
  const p = Array.isArray(d.probleme) ? d.probleme.slice(0, 3) : [];
  const facem = d.ramura === 'site_bun' ? 'Se rezolvă în prima lună, inclus în abonament.' : 'Se rezolvă odată cu Website Refresh.';
  const out = p.map((x) => (typeof x === 'string' ? { vazut: x, facem } : { vazut: x.vazut || x.titlu || '', costa: x.costa || x.de_ce || '', facem: x.facem || facem }));
  return out.filter((x) => x.vazut).slice(0, 3);
}

// v5.1: rândul de garanții pe card (bonusuri, nu reduceri); „Plătești restul când aprobi” doar cu tranșele pornite (setarea transe_active)
function garantiiPornire(P, cat) {
  const S = cat.setari || {};
  const r = [`Preț fix, valabil ${S.pret_blocat_zile || 7} zile`, 'Termen scris', 'Domeniul e pe numele tău', 'Faptele le schimbi tu',
    S.transe_active && Number(P.pret) >= 1900 ? 'Plătești restul la predarea site-ului sau în ziua 30' : null,
    S.platitor_tva === false ? 'Preț final, fără TVA de adăugat' : null].filter(Boolean).join(' · ');
  return `<p style="margin-top:14px;font-size:12.5px;color:#b9b4aa;line-height:1.5">${esc(r)}</p>`;
}

// Secțiunea pachetelor. La deschidere se vede un singur lucru: punctul de pornire al ramurii (Launch, la firmele fără site) sau pachetul
// recomandat. Restul catalogului (celelalte pachete, modulele, combo-urile) e același configurator, doar strâns; îl deschide butonul.
// Dacă punctul de pornire nu se poate alege (lipsește din catalog sau e pe lista de așteptare), se arată pachetul recomandat.
// Punctul de pornire stă singur pe pagină când e un pachet care se poate alege (Launch, la firmele fără site), nu la Refresh-ul dăruit.
function doarPornire(R, cat) {
  const P = (cat.pachete || []).find((p) => p.cod === R.pornire);
  return !!R.pornire && R.pornire !== 'refresh' && !!(P && P.disponibil);
}
function pachete(R, cat, dc, firma) {
  const cutie = pornire(R, cat, firma);
  const doarP = !!cutie && doarPornire(R, cat);
  const areRec = (cat.pachete || []).some((p) => p.in_mostra && p.categorie === 'lunar' && p.cod === dc.recomandat);
  let h = randeazaConfigurator(cat, dc);
  if (!h.includes('<section class="pachete" id="pachete">') || !h.includes('<div class="tiers4" id="tiers">')) return h; // configurator schimbat: îl las cum e
  const strans = doarP || areRec;
  h = h.replace('<div class="tiers4" id="tiers">', `${cutie}<div class="tiers4" id="tiers">`);
  if (!strans) return h;
  h = h.replace('<section class="pachete" id="pachete">', `<section class="pachete restrans${doarP ? ' doar-pornire' : ''}" id="pachete">`);
  const spune = `<p class="lead de-aici rv" style="--d:.14s">${doarP ? `De aici aș porni cu ${esc(firma)}.` : `Cu pachetul ăsta aș porni cu ${esc(firma)}.`} Celelalte pachete, cu prețurile lor, sunt la un clic mai jos.</p>`;
  h = h.replace('<div class="cfg-top rv"', `${spune}<div class="cfg-top rv"`);
  const buton = `<div class="tot-catalogul rv" style="--d:.2s"><button class="btn ghost" type="button" id="tot-catalogul" aria-expanded="false" aria-controls="pachete"><span>Vezi toate pachetele și prețurile</span><span class="ar">↓</span></button></div>`;
  return h.replace('<div class="cfg-grid">', `${buton}<div class="cfg-grid">`);
}

// Caseta „punctul de pornire” pentru ramură, din catalog (nu din constante).
function pornire(R, cat, firma) {
  if (!R.pornire) return '';
  const P = (cat.pachete || []).find((p) => p.cod === R.pornire);
  if (!P) return '';
  if (R.pornire === 'refresh') {
    return `<div class="pornire rv" style="--d:.2s"><div><p class="eyebrow">Punctul de pornire pentru ${esc(firma)}</p><h3>Website Refresh, dăruit</h3><p>Site-ul tău, adus la nivelul recenziilor: viteză, mobil, programare. Nu îl plătești separat: e inclus în orice abonament de mai jos.</p></div><div class="pret"><b>Dăruit</b><span>inclus în orice abonament</span></div></div>`;
  }
  // „Separat ar fi …” doar dacă descrierea nu o spune deja
  const sep = P.conditii && P.conditii.separat && !/separat,? ar fi/i.test(P.descriere || '') ? ` Separat, ar fi ${Number(P.conditii.separat).toLocaleString('ro-RO')} lei.` : '';
  return `<div class="pornire rv" style="--d:.2s"><div><p class="eyebrow">Punctul de pornire pentru ${esc(firma)}</p><h3>${esc(P.nume)}</h3><p>${esc(P.descriere || P.subtitlu || '')}${esc(sep)} Site-ul singur nu e de ajuns: în cele trei luni postez și țin la zi fișa Google, ca oamenii să dea de el.</p>${garantiiPornire(P, cat)}</div><div class="pret"><b>${Number(P.pret).toLocaleString('ro-RO')} <small style="font-size:22px">lei</small></b><span>o dată${P.disponibil ? '' : ' · listă de așteptare'}</span>${P.disponibil ? `<div style="margin-top:12px"><button class="btn" type="button" data-combo-pornire="${esc(P.cod)}" style="background:var(--accent)"><span>Aleg ${esc(P.nume)}</span><span class="ar">→</span></button></div>` : ''}</div></div>`;
}

export function randeazaMostra(d, { preview = false } = {}) {
  const ramura = RAMURI[d.ramura] ? d.ramura : 'fara_site';
  const R = RAMURI[ramura];
  const cat = d.catalog || { pachete: [], module: [], reguli: {}, setari: {}, blocat: {} };
  const firma = d.firma || '';
  const azi = d.azi ? new Date(d.azi) : new Date();
  const expira = d.expira_la ? new Date(d.expira_la) : null;
  const zile = expira ? Math.ceil((expira - azi) / 86400000) : null;
  const poatePrelungi = zile != null && zile <= 2 && zile >= 0 && !d.prelungita;
  // data se scrie doar când termenul e fix; termen_fix === false înseamnă „se mută în fiecare noapte” sau „nu știu”
  const cuTermen = !!expira && d.termen_fix !== false;
  const prog = linkProgramare(d.programare_url);
  const aProg = (t) => `<a href="${esc(prog)}" target="_blank" rel="noopener">${t}</a>`;
  const obs = R.observatii(d);
  const paragrafe = R.scrisoare({ ...d, nObs: obs.length });
  const demoUrl = d.demo_url || '';
  const scor = d.scor != null && ramura !== 'fara_site' ? Number(d.scor) : null;
  const recomandat = d.recomandat || R.recomandat;
  const rec = (cat.pachete || []).find((p) => p.cod === recomandat) || {};
  const dc = { ...d, recomandat };

  return `<!doctype html>
<html lang="ro">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>${esc(firma)} · o mostră de la AleSystem Design</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500&family=Manrope:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>
  :root { --bg:#f5f2ec; --text:#141414; --muted:#6b675f; --soft:#a39e94; --surface:#fbf9f5; --line:#e2ddd3; --accent:#ff2a2e; --ink:#0c0c0d; --ink-text:#f4f1ea; }
  * { box-sizing:border-box; margin:0; padding:0; }
  html { scroll-behavior:smooth; }
  body { background:var(--bg); color:var(--text); font-family:Manrope, system-ui, sans-serif; line-height:1.65; -webkit-font-smoothing:antialiased; }
  a { color:inherit; text-decoration:none; }
  h1,h2,h3,h4,.serif { font-family:'Cormorant Garamond', Georgia, serif; font-weight:600; letter-spacing:-0.01em; line-height:1.08; }
  .wrap { width:min(1040px, 100% - 40px); margin:0 auto; }
  .eyebrow { font-size:11.5px; letter-spacing:.24em; text-transform:uppercase; font-weight:700; color:var(--muted); display:flex; align-items:center; gap:10px; }
  .eyebrow::before { content:''; width:6px; height:6px; border-radius:50%; background:var(--accent); }
  section { padding:88px 0; }
  section + section { border-top:1px solid var(--line); }
  .h2 { font-size:clamp(30px, 4vw, 44px); margin:14px 0 14px; }
  .lead { color:var(--muted); font-size:17px; max-width:60ch; }

  /* antet */
  header.top { position:sticky; top:0; z-index:20; background:color-mix(in srgb, var(--bg) 84%, transparent); backdrop-filter:blur(12px); border-bottom:1px solid var(--line); }
  header.top .wrap { display:flex; align-items:center; justify-content:space-between; height:64px; gap:16px; }
  .brand { display:flex; align-items:center; gap:10px; font-weight:700; font-size:14px; letter-spacing:.02em; }
  .brand svg { width:22px; height:22px; }
  .valabil { font-size:12.5px; color:var(--muted); }
  .valabil b { color:var(--text); font-weight:600; }

  /* scrisoare */
  .scrisoare { padding:96px 0 80px; }
  .scrisoare h1 { font-size:clamp(44px, 7vw, 84px); margin:18px 0 34px; max-width:12ch; }
  .scrisoare h1 .w { display:inline-block; }
  .scrisoare .text { max-width:66ch; }
  .scrisoare .text p { font-size:clamp(17px, 1.5vw, 19.5px); margin-bottom:20px; color:#2a2823; }
  .scrisoare .text p:first-child { font-family:'Cormorant Garamond', serif; font-size:clamp(24px, 2.6vw, 30px); font-weight:500; color:var(--text); line-height:1.3; }
  .semn { display:flex; align-items:center; gap:14px; margin-top:34px; }
  .semn .nume { font-family:'Cormorant Garamond', serif; font-style:italic; font-size:30px; font-weight:500; }
  .semn .rol { font-size:12.5px; color:var(--muted); letter-spacing:.06em; text-transform:uppercase; }
  .semn .rol::before { content:''; display:inline-block; width:22px; height:1px; background:var(--line); vertical-align:middle; margin-right:10px; }
  .cifre { display:flex; gap:44px; flex-wrap:wrap; margin-top:54px; padding-top:30px; border-top:1px solid var(--line); }
  .cifre div { min-width:120px; }
  .cifre b { font-family:'Cormorant Garamond', serif; font-size:44px; font-weight:600; display:block; line-height:1; }
  .cifre b small { font-size:20px; color:var(--soft); font-weight:500; }
  .cifre div > span { font-size:12.5px; color:var(--muted); letter-spacing:.08em; text-transform:uppercase; }

  /* observații */
  .obs { display:grid; grid-template-columns:repeat(3, 1fr); gap:18px; margin-top:38px; }
  @media (min-width: 881px) { .obs.obs-2 { grid-template-columns:repeat(2, 1fr); } .obs.obs-1 { grid-template-columns:minmax(0, 620px); } }
  .obs article { background:var(--surface); border:1px solid var(--line); border-radius:20px; padding:28px 26px 26px; position:relative; transition:transform .35s ease, box-shadow .35s ease; }
  .obs article:hover { transform:translateY(-3px); box-shadow:0 18px 40px -28px rgba(20,20,20,.35); }
  .obs .n { font-family:'Cormorant Garamond', serif; font-size:38px; line-height:1; color:var(--soft); font-weight:500; margin-bottom:16px; }
  .obs h3 { font-size:23px; margin-bottom:14px; line-height:1.2; }
  .obs dl { display:grid; gap:10px; }
  .obs dt { font-size:10.5px; letter-spacing:.2em; text-transform:uppercase; color:var(--muted); font-weight:700; }
  .obs dd { font-size:14.5px; color:#3b3833; margin-bottom:4px; }
  .obs dd.facem { color:var(--text); font-weight:600; }

  /* demo */
  .demo .cadru { margin-top:36px; background:var(--ink); border-radius:22px; padding:14px; position:relative; box-shadow:0 40px 80px -50px rgba(0,0,0,.6); }
  .demo .bara { display:flex; align-items:center; gap:8px; padding:4px 6px 12px; }
  .demo .bara i { width:10px; height:10px; border-radius:50%; background:#3a3a3d; display:block; }
  .demo .bara .url { margin-left:10px; font-size:12px; color:#8d8d92; font-family:ui-monospace, monospace; }
  .demo .ecran { position:relative; width:100%; aspect-ratio:16/10; border-radius:12px; overflow:hidden; background:#151516; }
  .demo .ecran::before { content:'Se încarcă mostra…'; position:absolute; inset:0; display:grid; place-items:center; color:#6f6f74; font-size:13px; letter-spacing:.08em; }
  .demo iframe { position:absolute; top:0; left:0; width:1280px; height:800px; border:0; background:#fff; transform-origin:0 0; transform:scale(var(--s, 1)); pointer-events:none; }
  .badge { position:absolute; top:-14px; left:28px; background:var(--accent); color:#fff; font-size:11px; letter-spacing:.2em; text-transform:uppercase; font-weight:700; padding:8px 14px; border-radius:999px; box-shadow:0 8px 20px -8px rgba(255,42,46,.7); }
  .demo .sub { display:flex; justify-content:space-between; gap:20px; align-items:center; margin-top:22px; flex-wrap:wrap; }
  .demo .sub p { color:var(--muted); font-size:14.5px; max-width:64ch; }
  .demo .sub p b { color:var(--text); }

  /* butoane */
  .btn { display:inline-flex; align-items:center; gap:12px; padding:15px 24px; border-radius:999px; background:var(--ink); color:var(--ink-text); font-weight:600; font-size:15px; border:0; cursor:pointer; position:relative; overflow:hidden; transition:transform .2s ease, box-shadow .2s ease; white-space:nowrap; font-family:inherit; }
  .btn::after { content:''; position:absolute; inset:0; background:var(--accent); transform:translateX(-101%); transition:transform .45s cubic-bezier(.7,0,.2,1); z-index:0; }
  .btn > * { position:relative; z-index:1; }
  .btn:hover { transform:translateY(-2px); box-shadow:0 14px 30px -16px rgba(0,0,0,.6); }
  .btn:hover::after { transform:translateX(0); }
  .btn .ar { display:inline-block; transition:transform .3s ease; }
  .btn:hover .ar { transform:translateX(4px); }
  .btn.ghost { background:transparent; color:var(--text); border:1px solid var(--line); }
  .btn.ghost::after { background:var(--ink); }
  .btn.ghost:hover { color:var(--ink-text); }
  .btn[disabled] { opacity:.5; cursor:not-allowed; }
  .lnk { position:relative; font-weight:600; padding-bottom:2px; }
  .lnk::after { content:''; position:absolute; left:0; bottom:0; width:100%; height:1px; background:currentColor; transform:scaleX(0); transform-origin:right; transition:transform .4s cubic-bezier(.7,0,.2,1); }
  .lnk:hover::after { transform:scaleX(1); transform-origin:left; }

  /* pachete */
  /* pachetele strânse: un singur punct de pornire; restul se deschide din buton */
  .pachete .de-aici, .pachete .tot-catalogul { display:none; }
  .pachete.restrans .de-aici { display:block; margin-top:14px; }
  .pachete.restrans .tot-catalogul { display:block; margin-top:26px; }
  .pachete.restrans .cfg-top, .pachete.restrans .starturi, .pachete.restrans .cfg-left, .pachete.restrans .tier:not(.rec) { display:none; }
  .pachete.restrans.doar-pornire .tiers4 { display:none; }
  .pachete.restrans .tiers4 { grid-template-columns:minmax(0, 440px); }
  .pachete.restrans .cfg-grid { display:none; }
  .pornire { margin-top:36px; background:var(--ink); color:var(--ink-text); border-radius:22px; padding:34px 36px; display:grid; grid-template-columns:1.3fr .7fr; gap:30px; align-items:center; }
  .pornire .eyebrow { color:#b9b4aa; }
  .pornire .eyebrow::before { background:var(--accent); }
  .pornire h3 { font-size:36px; margin:10px 0 8px; }
  .pornire p { color:#cbc6bb; font-size:15.5px; max-width:52ch; }
  .pornire .pret { text-align:right; }
  .pornire .pret b { font-family:'Cormorant Garamond', serif; font-size:56px; font-weight:600; line-height:1; display:block; }
  .pornire .pret > span { font-size:12.5px; color:#b9b4aa; letter-spacing:.08em; text-transform:uppercase; }
  .pornire .pret .btn span { font-size:inherit; color:inherit; letter-spacing:normal; text-transform:none; }
  .tier { background:var(--surface); border:1px solid var(--line); border-radius:22px; padding:30px 28px; display:flex; flex-direction:column; position:relative; transition:transform .35s ease, box-shadow .35s ease, border-color .35s ease; }
  .tier:hover { transform:translateY(-4px); box-shadow:0 24px 50px -34px rgba(20,20,20,.4); }
  .tier.rec { border-color:var(--text); }
  .tier .et { position:absolute; top:-13px; left:26px; background:var(--text); color:var(--bg); font-size:10.5px; letter-spacing:.2em; text-transform:uppercase; font-weight:700; padding:7px 12px; border-radius:999px; }
  .tier h3 { font-size:30px; margin-bottom:6px; }
  .tier .p { display:flex; align-items:baseline; gap:6px; margin:6px 0 4px; flex-wrap:wrap; }
  .tier .p b { font-family:'Cormorant Garamond', serif; font-size:44px; font-weight:600; line-height:1; }
  .tier .p span { color:var(--muted); font-size:13.5px; }
  .tier .min { font-size:12.5px; color:var(--soft); margin-bottom:18px; }
  .tier ul { list-style:none; display:grid; gap:9px; margin-bottom:26px; flex:1; }
  .tier li { font-size:14px; color:#3b3833; padding-left:18px; position:relative; }
  .tier li::before { content:''; position:absolute; left:0; top:10px; width:7px; height:7px; border-radius:50%; background:var(--accent); }
  .tier .btn { align-self:flex-start; }
  .nota { font-size:13px; color:var(--soft); margin-top:26px; }
  ${CSS_CONFIGURATOR}

  /* pași */
  .pasi { display:grid; grid-template-columns:repeat(3, 1fr); gap:32px; margin-top:38px; counter-reset:p; }
  .pasi div { border-top:2px solid var(--text); padding-top:20px; position:relative; }
  .pasi div::before { counter-increment:p; content:'0' counter(p); font-size:11.5px; letter-spacing:.2em; color:var(--muted); font-weight:700; display:block; margin-bottom:12px; }
  .pasi h3 { font-size:26px; margin-bottom:8px; }
  .pasi p { color:var(--muted); font-size:15px; }

  /* invitație */
  .invit { display:grid; grid-template-columns:1fr 1fr; gap:56px; align-items:start; }
  .invit .text p { color:var(--muted); font-size:17px; max-width:44ch; margin-top:14px; }
  .invit .ales { margin-top:18px; background:var(--surface); border:1px solid var(--line); border-radius:16px; padding:16px 18px; font-size:14px; color:var(--muted); }
  .invit .ales b { color:var(--text); display:block; font-size:15px; margin-bottom:4px; }
  form { background:var(--surface); border:1px solid var(--line); border-radius:22px; padding:30px; display:grid; gap:16px; }
  .f { display:grid; gap:6px; }
  .f label { font-size:11.5px; letter-spacing:.14em; text-transform:uppercase; font-weight:700; color:var(--muted); }
  .f input, .f textarea { font:inherit; font-size:15.5px; padding:13px 14px; border:1px solid var(--line); border-radius:12px; background:#fff; color:var(--text); outline:none; transition:border-color .2s ease, box-shadow .2s ease; width:100%; }
  .f input:focus, .f textarea:focus { border-color:var(--text); box-shadow:0 0 0 4px rgba(20,20,20,.06); }
  .row { display:grid; grid-template-columns:1fr 1fr; gap:14px; }
  .seg { display:flex; gap:6px; background:#fff; border:1px solid var(--line); border-radius:12px; padding:5px; }
  .seg label { flex:1; text-align:center; font-size:14px; font-weight:600; padding:9px 8px; border-radius:9px; cursor:pointer; color:var(--muted); transition:all .2s ease; text-transform:none; letter-spacing:0; }
  .seg input { display:none; }
  .seg input:checked + label { background:var(--ink); color:var(--ink-text); }
  .acord { display:flex; gap:12px; align-items:flex-start; font-size:13.5px; color:var(--muted); }
  .acord input { width:18px; height:18px; margin-top:2px; accent-color:var(--text); flex:none; }
  form .btn { justify-content:center; }
  .multumesc { display:none; background:var(--ink); color:var(--ink-text); border-radius:22px; padding:40px 34px; }
  .multumesc h3 { font-size:36px; margin-bottom:10px; }
  .multumesc p { color:#cbc6bb; font-size:16px; }
  form.trimis { display:none; } form.trimis + .multumesc { display:block; }
  .eroare { color:var(--accent); font-size:13.5px; display:none; }
  .prog { font-size:14px; color:var(--muted); text-align:center; line-height:1.5; }
  .prog a, .multumesc p a { font-weight:600; text-decoration:underline; text-decoration-thickness:1px; text-underline-offset:3px; padding:14px 0; }
  .prog a { color:var(--text); } .multumesc p a { color:var(--ink-text); }

  /* prelungire */
  .prel { margin-top:56px; border:1px solid var(--line); background:var(--surface); border-radius:22px; padding:28px 30px; display:grid; grid-template-columns:1fr auto; gap:24px; align-items:center; }
  .prel h3 { font-size:26px; margin-bottom:4px; }
  .prel p { color:var(--muted); font-size:15px; }
  .prel .btn { white-space:normal; text-align:left; }
  .prel.gata h3 { color:var(--text); }

  footer { border-top:1px solid var(--line); padding:34px 0 46px; font-size:13px; color:var(--muted); }
  footer .wrap { display:flex; justify-content:space-between; gap:18px; flex-wrap:wrap; align-items:center; }
  footer .as { display:flex; align-items:center; gap:8px; }
  footer .as svg { width:16px; height:16px; }

  /* animații */
  .rv { opacity:0; transform:translateY(16px); transition:opacity .8s cubic-bezier(.2,.7,.2,1), transform .8s cubic-bezier(.2,.7,.2,1); transition-delay:var(--d, 0s); }
  .rv.in { opacity:1; transform:none; }
  .scrisoare h1 .w { opacity:0; transform:translateY(18px) rotate(1deg); animation:w .9s cubic-bezier(.2,.7,.2,1) forwards; animation-delay:calc(.12s + var(--i) * .07s); }
  @keyframes w { to { opacity:1; transform:none; } }
  @media (prefers-reduced-motion: reduce) { .rv, .scrisoare h1 .w { opacity:1; transform:none; transition:none; animation:none; } .btn, .tier, .obs article { transition:none; } }

  @media (max-width: 880px) {
    section { padding:64px 0; }
    .scrisoare { padding:64px 0 56px; }
    .obs, .pasi { grid-template-columns:1fr; }
    .pornire, .invit, .prel { grid-template-columns:1fr; }
    .pornire .pret { text-align:left; }
    .row { grid-template-columns:1fr; }
    .valabil { display:none; }
    .demo .ecran { aspect-ratio:4/5; } .demo iframe { width:390px; height:844px; }
    .cifre { gap:26px; }
  }
</style>
</head>
<body>

<header class="top"><div class="wrap">
  <a class="brand" href="https://alesign.net" target="_blank" rel="noopener">${MARCA}<span>AleSystem Design</span></a>
  ${expira ? `<div class="valabil">Pregătit pentru <b>${esc(firma)}</b>${cuTermen ? ` · valabil până pe <b>${dataRo(expira)}</b>` : ''}</div>` : ''}
</div></header>

<section class="scrisoare"><div class="wrap">
  <p class="eyebrow rv">${esc(R.eyebrow)} ${esc(firma)}</p>
  <h1>${cuvinte('Bună, sunt Alexandru, de la AleSign.')}</h1>
  <div class="text">
    ${paragrafe.map((p, i) => `<p class="rv" style="--d:${0.35 + i * 0.12}s">${esc(p)}</p>`).join('\n    ')}
  </div>
  <div class="semn rv" style="--d:.8s"><span class="nume">Alexandru</span><span class="rol">AleSign&amp;Co</span></div>
  ${cifre(d, scor)}
</div></section>

${obs.length ? `<section class="observ"><div class="wrap">
  <p class="eyebrow rv">Ce am văzut</p>
  <h2 class="h2 rv" style="--d:.08s">Ce am văzut, ca un client nou.</h2>
  <p class="lead rv" style="--d:.14s">${obs.length === 1 ? 'Un lucru care mi-a atras atenția în primele minute. E același pe care îl vede orice client nou.' : `${obs.length === 2 ? 'Două' : 'Trei'} lucruri care mi-au atras atenția în primele minute. Sunt aceleași pe care le vede orice client nou.`}</p>
  <div class="obs obs-${obs.length}">
    ${obs.map((o, i) => `<article class="rv" style="--d:${0.1 + i * 0.12}s"><div class="n">0${i + 1}</div><h3>${esc(o.vazut)}</h3><dl>${o.costa ? `<dt>Ce te costă</dt><dd>${esc(o.costa)}</dd>` : ''}${o.facem ? `<dt>Ce fac eu</dt><dd class="facem">${esc(o.facem)}</dd>` : ''}</dl></article>`).join('\n    ')}
  </div>
</div></section>` : ''}

${demoUrl ? `<section class="demo"><div class="wrap">
  <p class="eyebrow rv">Mostra</p>
  <h2 class="h2 rv" style="--d:.08s">Așa ar putea arăta ${esc(firma)}.</h2>
  <p class="lead rv" style="--d:.14s">Nu e site-ul final, ci o mostră făcută din ce se vede public despre ${esc(firma)}, ca să vezi direcția. Site-ul adevărat îl construiesc cu pozele, serviciile și prețurile tale.</p>
  <div class="cadru rv" style="--d:.2s">
    <span class="badge">Mostră · nu e site-ul final</span>
    <div class="bara"><i></i><i></i><i></i><span class="url">${esc(demoUrl.replace(/^https?:\/\//, ''))}</span></div>
    <div class="ecran"><iframe src="${esc(demoUrl)}" title="Mostră ${esc(firma)}" loading="lazy" scrolling="no" tabindex="-1"></iframe></div>
  </div>
  <div class="sub rv" style="--d:.1s">
    <p><b>Ce se schimbă la site-ul final:</b> fotografii reale, texte scrise cu tine, programare online, domeniul tău.</p>
    <a class="btn" href="${esc(demoUrl)}" target="_blank" rel="noopener"><span>Deschide pe tot ecranul</span><span class="ar">→</span></a>
  </div>
</div></section>` : ''}

${pachete(R, cat, dc, firma)}

<section class="cum"><div class="wrap">
  <p class="eyebrow rv">Cum ar decurge</p>
  <h2 class="h2 rv" style="--d:.08s">Cum mergem mai departe.</h2>
  <div class="pasi">
    <div class="rv" style="--d:.1s"><h3>Vorbim 30 de minute.</h3><p>Îmi spui ce îți dorești, iar eu îți spun ce se poate face și în cât timp. Dacă nu suntem potriviți, îți spun și asta.</p></div>
    <div class="rv" style="--d:.2s"><h3>Pornim repede.</h3><p>Semnezi contractul online și plătești, apoi pe pagina de pornire îmi trimiți pozele și câteva răspunsuri despre firmă. În 3 zile lucrătoare primești planul pentru prima lună.</p></div>
    <div class="rv" style="--d:.3s"><h3>Mă ocup eu de tot.</h3><p>Postările, reclamele și răspunsurile la recenzii le scriu, le verific și le public eu, după regulile pe care le stabilim la început. Tu vezi totul în spațiul tău și primești raportul lunar. La abonamente ai garanția de 90 de zile: dacă nu se atinge pragul scris în contract, îți dau banii înapoi.</p></div>
  </div>
</div></section>

<section id="vorbim" class="invitatie"><div class="wrap">
  <div class="invit">
    <div class="text">
      <p class="eyebrow rv">Invitația</p>
      <h2 class="h2 rv" style="--d:.08s">Îți propun o colaborare.</h2>
      <p class="rv" style="--d:.14s">Prima parte am pregătit-o eu. Dacă îți place direcția, restul îl facem împreună. Lasă-mi datele tale, spune-mi când te pot suna și pe ce canal preferi să vorbim.</p>
      <div class="ales rv" style="--d:.18s" id="ales"><b id="ales-t">Ce ai ales</b><span id="ales-x">Nimic încă. Poți alege mai sus sau vorbim întâi.</span></div>
    </div>
    <div class="rv" style="--d:.2s">
      <form id="cerere" data-slug="${esc(d.slug || '')}"${preview ? ' data-preview="1"' : ''}>
        <input type="hidden" name="pachet" value="${esc(rec.nume || '')}">
        <div class="f"><label for="nume">Numele tău</label><input id="nume" name="nume" required autocomplete="name" placeholder="Cum să-ți spun"></div>
        <div class="row">
          <div class="f"><label for="telefon">Telefon</label><input id="telefon" name="telefon" required inputmode="tel" autocomplete="tel" placeholder="07xx xxx xxx"></div>
          <div class="f"><label for="email">Email</label><input id="email" name="email" type="email" required autocomplete="email" placeholder="nume@firma.ro"></div>
        </div>
        <div class="row">
          <div class="f"><label>Continuăm pe</label><div class="seg"><input type="radio" name="canal" id="c1" value="whatsapp" checked><label for="c1">WhatsApp</label><input type="radio" name="canal" id="c2" value="email"><label for="c2">Email</label></div></div>
          <div class="f"><label>Te pot suna</label><div class="seg"><input type="radio" name="interval" id="i1" value="dimineata" checked><label for="i1">Dimineața</label><input type="radio" name="interval" id="i2" value="dupa-amiaza"><label for="i2">După-amiaza</label><input type="radio" name="interval" id="i3" value="seara"><label for="i3">Seara</label></div></div>
        </div>
        <div class="f"><label for="altceva">Altceva? (opțional)</label><textarea id="altceva" name="altceva" rows="3" placeholder="Dacă vrei ceva ce nu e în listă sau ai o întrebare, scrie aici."></textarea></div>
        <label class="acord"><input type="checkbox" name="acord" required><span>Sunt de acord să primesc mesaje de la AleSign&amp;Co pe canalul ales, despre această propunere. Mă pot răzgândi oricând, cu un singur mesaj.</span></label>
        <button class="btn" type="submit"><span>Vreau să vorbim</span><span class="ar">→</span></button>
        <p class="eroare" id="eroare">Nu s-a trimis. Mai încearcă o dată; dacă nu merge nici acum, scrie-mi la info@alesign.net.</p>${prog ? `
        <p class="prog">Dacă vrei o oră exactă, ${aProg('alege ziua și ora din calendar')}.</p>` : ''}
      </form>
      <div class="multumesc"><h3>Mulțumesc, <span id="m-nume"></span>.</h3><p>Te sun <span id="m-interval"></span>.${prog ? ` Dacă preferi o oră exactă, ${aProg('alege ziua și ora din calendar')}.` : ''} Până atunci, Mostra rămâne aici; o poți răsfoi sau arăta cui vrei.</p></div>
    </div>
  </div>

  ${poatePrelungi || preview ? `<div class="prel rv" id="prel"${poatePrelungi ? '' : ' style="--d:.1s"'}>
    <div><h3 id="prel-t">${zile === 0 ? 'Termenul expiră azi.' : `Termenul expiră ${zile === 1 ? 'mâine' : `în ${zile} zile`}.`}</h3><p id="prel-p">Dacă mai ai nevoie de timp să te gândești sau să arăți Mostra cuiva, îl prelungesc cu 7 zile. Spune-mi doar:</p></div>
    <button class="btn ghost" id="prel-btn" type="button"><span>„${FRAZA_PRELUNGIRE}"</span></button>
  </div>` : ''}
</div></section>

<footer><div class="wrap">
  <div>AleSign&amp;Co · <a class="lnk" href="https://alesign.net" target="_blank" rel="noopener">alesign.net</a> · <a class="lnk" href="mailto:info@alesign.net">info@alesign.net</a></div>
  <div class="as">${MARCA}<span>Construit de AleSystem Design</span></div>
  <div>Pagină pregătită pentru ${esc(firma)}${cuTermen ? `, valabilă până pe ${dataRo(expira)}` : ''}. Google nu o arată în căutări.</div>
</div></footer>

<script>
${scriptConfigurator(cat, doarPornire(R, cat) ? { ...dc, recomandat: R.pornire } : dc) /* la prima deschidere e ales ce se vede pe pagină: punctul de pornire */}
(function(){
  var io = new IntersectionObserver(function(es){ es.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  document.querySelectorAll('.rv').forEach(function(el){ io.observe(el); });

  // mostra: iframe-ul e randat la lățime de desktop (sau telefon) și scalat în ramă
  function scal(){ document.querySelectorAll('.demo .ecran').forEach(function(e){ var f = e.querySelector('iframe'); if(!f) return; var w = innerWidth <= 880 ? 390 : 1280; f.style.setProperty('--s', (e.clientWidth / w).toString()); }); }
  scal(); addEventListener('resize', scal);

  // numere care cresc
  document.querySelectorAll('[data-n]').forEach(function(el){
    var end = parseFloat(el.getAttribute('data-n')), dec = (String(end).split('.')[1]||'').length, t0 = null;
    var o = new IntersectionObserver(function(es){ if(!es[0].isIntersecting) return; o.disconnect();
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) { el.textContent = end.toLocaleString('ro-RO'); return; }
      (function step(ts){ if(!t0) t0 = ts; var p = Math.min(1, (ts - t0) / 1100); var e = 1 - Math.pow(1 - p, 3); el.textContent = (end * e).toFixed(dec).replace('.', ','); if(p < 1) requestAnimationFrame(step); })(performance.now());
    }, { threshold: .6 }); o.observe(el);
  });

  // caseta „punctul de pornire” (combo) alege combo-ul în configurator
  var sp = document.getElementById('pachete');
  var cp = document.querySelector('[data-combo-pornire]');
  if (cp) cp.addEventListener('click', function(){
    var cod = cp.getAttribute('data-combo-pornire'), el = document.querySelector('[data-combo="' + cod + '"]'); if (!el) return;
    var strans = sp && sp.classList.contains('restrans');
    var ales = !!(window.__selectie && (window.__selectie.linii || []).some(function(l){ return l.cod === cod; }));
    // cât catalogul e strâns, butonul doar alege (nu scoate ce e deja ales) și duce la formular, unde scrie ce ai ales
    if (!strans || !ales) el.click();
    var unde = strans ? document.getElementById('vorbim') : el;
    setTimeout(function(){ (unde || el).scrollIntoView({ behavior: 'smooth', block: strans ? 'start' : 'center' }); }, 80);
  });

  // catalogul întreg, cu rezumatul și totalul, se deschide din buton
  var tc = document.getElementById('tot-catalogul');
  if (tc && sp) tc.addEventListener('click', function(){ sp.classList.remove('restrans'); sp.classList.remove('doar-pornire'); tc.setAttribute('aria-expanded', 'true'); tc.parentNode.style.display = 'none'; scal(); var t = document.getElementById('tiers'); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); });

  // rezumatul selecției lângă formular
  function ales(){ var x = document.getElementById('ales-x'); if (!x) return; x.textContent = window.__rezumatText || 'Nimic încă. Poți alege mai sus sau vorbim întâi.'; }
  ales(); document.getElementById('pachete').addEventListener('click', function(){ setTimeout(ales, 50); }); document.getElementById('pachete').addEventListener('change', function(){ setTimeout(ales, 50); });

  var f = document.getElementById('cerere');
  var trimitere = false;
  f.addEventListener('submit', function(ev){
    ev.preventDefault();
    if (trimitere) return; trimitere = true;
    var fd = new FormData(f), b = {}; fd.forEach(function(v, k){ b[k] = v; }); b.slug = f.getAttribute('data-slug'); b.acord = !!b.acord;
    b.selectie = window.__selectie || null; b.rezumat = window.__rezumatText || '';
    var btn = f.querySelector('button[type=submit]'); btn.disabled = true; btn.firstElementChild.textContent = 'Se trimite…';
    var done = function(){ document.getElementById('m-nume').textContent = (b.nume || '').split(' ')[0]; document.getElementById('m-interval').textContent = { dimineata: 'dimineața', 'dupa-amiaza': 'după-amiaza', seara: 'seara' }[b.interval] || 'curând'; f.classList.add('trimis'); f.nextElementSibling.scrollIntoView({ behavior: 'smooth', block: 'center' }); try { sessionStorage.setItem('cerere:' + b.slug, '1'); } catch (e) {} };
    var MOTIVE = { 'mostra expirata': 'Mostra asta a expirat. Scrie-mi la info@alesign.net și îți trimit una nouă în aceeași zi.', 'prea multe cereri': 'Am primit deja cererea ta azi. Îți răspund cât de repede pot; dacă e urgent, scrie-mi la info@alesign.net.', 'selectie invalida': 'Nu am putut salva selecția. Reîncarcă pagina și alege din nou, sau scrie-mi la info@alesign.net.', 'date lipsa': 'Verifică numele, telefonul, emailul și bifa de acord.' };
    var fail = function(motiv){ trimitere = false; btn.disabled = false; btn.firstElementChild.textContent = 'Vreau să vorbim'; var e = document.getElementById('eroare'); e.textContent = MOTIVE[motiv] || 'Nu s-a trimis. Mai încearcă o dată; dacă nu merge nici acum, scrie-mi la info@alesign.net.'; e.style.display = 'block'; };
    if (f.getAttribute('data-preview')) { setTimeout(done, 700); return; }
    fetch('/api/cerere', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) }).then(function(r){ if (r.ok) return done(); return r.json().then(function(j){ fail(j && j.motiv); }, function(){ fail(); }); }).catch(function(){ fail(); });
  });

  var pb = document.getElementById('prel-btn');
  if (pb) pb.addEventListener('click', function(){
    pb.disabled = true;
    var ok = function(data){ var box = document.getElementById('prel'); box.classList.add('gata'); document.getElementById('prel-t').textContent = 'Am prelungit cu 7 zile.'; document.getElementById('prel-p').textContent = 'Mostra e valabilă până pe ' + (data && data.pana_pe ? data.pana_pe : 'noua dată') + '. Ia-ți timpul de care ai nevoie.'; pb.remove(); };
    if (f.getAttribute('data-preview')) { setTimeout(function(){ ok({ pana_pe: '${esc(dataRo(expira ? new Date(expira.getTime() + 7 * 86400000) : new Date(azi.getTime() + 14 * 86400000)))}' }); }, 600); return; }
    fetch('/api/prelungire', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Alesign-Mostra': 'prelungire' }, body: JSON.stringify({ slug: f.getAttribute('data-slug'), mesaj: ${JSON.stringify(FRAZA_PRELUNGIRE)} }) }).then(function(r){ if (!r.ok) throw new Error('nu'); return r.json(); }).then(ok).catch(function(){ pb.disabled = false; document.getElementById('prel-p').textContent = 'Nu am putut prelungi de aici. Scrie-mi la info@alesign.net și rezolvăm pe loc.'; });
  });
})();
</script>
</body>
</html>`;
}

const MARCA = `<svg viewBox="0 0 56 56" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true"><circle cx="28" cy="28" r="20"/><circle cx="28" cy="28" r="5" fill="currentColor" stroke="none"/><circle cx="42.1" cy="13.9" r="6" fill="#ff2a2e" stroke="none"/></svg>`;

function cuvinte(s) { return s.split(' ').map((w, i) => `<span class="w" style="--i:${i}">${esc(w)}</span>`).join(' '); }

function cifre(d, scor) {
  const items = [];
  if (d.rating) items.push(`<div><b data-n="${esc(d.rating)}">0</b><span>stele pe Google</span></div>`);
  if (d.nr_recenzii) items.push(`<div><b data-n="${esc(d.nr_recenzii)}">0</b><span>recenzii</span></div>`);
  if (scor != null) items.push(`<div><b><span data-n="${scor}">0</span><small>/100</small></b><span>site, la testele Google</span></div>`);
  else if (d.ramura === 'fara_site') items.push(`<div><b>—</b><span>site: niciunul</span></div>`);
  return items.length ? `<div class="cifre rv" style="--d:.9s">${items.join('')}</div>` : '';
}

// lead care e deja client și apasă din nou pe linkul Mostrei: nu îi mai vindem nimic; îl trimitem la spațiul lui (linkul e în emailul lui) sau la Alexandru
export function mostraDejaClient({ firma = '' } = {}) {
  return `<!doctype html><html lang="ro"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Lucrăm deja împreună</title>
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@600&family=Manrope:wght@400;600&display=swap" rel="stylesheet">
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f5f2ec;color:#141414;font-family:Manrope,system-ui,sans-serif;text-align:center;padding:24px}h1{font-family:'Cormorant Garamond',serif;font-size:44px;margin:0 0 12px}p{color:#6b675f;max-width:46ch;margin:0 auto 22px}a{display:inline-block;padding:14px 24px;border-radius:999px;background:#0c0c0d;color:#f4f1ea;text-decoration:none;font-weight:600}</style></head>
<body><div><h1>${firma ? esc(firma) + ', lucrăm' : 'Lucrăm'} deja împreună.</h1><p>Mostra a fost prima noastră discuție. Acum ai spațiul tău: ce fac pentru tine, planul lunii și mesajele sunt acolo, la linkul din emailul meu. Dacă vrei ceva în plus față de ce avem în contract, scrie-mi și îți pregătesc o propunere.</p><a href="mailto:info@alesign.net?subject=${encodeURIComponent('Spațiul meu · ' + firma)}">Scrie-mi</a></div></body></html>`;
}

export function mostraExpirata({ firma = '' } = {}) {
  return `<!doctype html><html lang="ro"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Mostra a expirat</title>
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@600&family=Manrope:wght@400;600&display=swap" rel="stylesheet">
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f5f2ec;color:#141414;font-family:Manrope,system-ui,sans-serif;text-align:center;padding:24px}h1{font-family:'Cormorant Garamond',serif;font-size:44px;margin:0 0 12px}p{color:#6b675f;max-width:44ch;margin:0 auto 22px}a{display:inline-block;padding:14px 24px;border-radius:999px;background:#0c0c0d;color:#f4f1ea;text-decoration:none;font-weight:600}</style></head>
<body><div><h1>Mostra${firma ? ` pentru ${esc(firma)}` : ''} a expirat.</h1><p>Termenul a trecut, dar propunerea rămâne valabilă. Scrie-mi și o redeschid în aceeași zi.</p><a href="mailto:info@alesign.net?subject=${encodeURIComponent('Mostra ' + firma)}">Scrie-mi</a></div></body></html>`;
}
