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
// 16 dec. 2026 (designul aprobat de Alexandru): haina nouă stă în lib/mostra-stil.js. Aici s-a schimbat doar marcajul de care are nevoie:
//   fișa cu cifre (celule numite, inelul scorului), ancorele locurilor (loc-inceput, loc-vazut-N, loc-proba), clase în locul stilurilor puse pe
//   elemente și paginile „a expirat” / „lucrăm deja împreună”. Textele, datele, formularul și catalogul sunt neschimbate.
// 17 dec. 2026 (brieful lui Alexandru: aceeași haină, alt conținut). Când firma are o observație validată (d.obs, din prim_contact), aceleași
//   blocuri arată, în ordine: ce aș schimba și butonul „Vezi exemplul” (sub titlu), scrisoarea scurtă, observația ca singur punct din „Ce am văzut”,
//   site-ul de probă, o singură recomandare în caseta punctului de pornire și invitația „Discutăm propunerea”. Fără d.obs, pagina e cea de până acum.
//   La toate Mostrele: site-ul care nu s-a deschis la test nu mai e „0 din 100”, iar firmele de alt fel decât salon, barbershop sau spa
//   nu mai primesc site-ul de probă (e făcut doar pe cele trei șabloane). Niciun stil nou: lib/mostra-stil.js e neatins.
// 18 dec. 2026 (cerute de Alexandru, restul în lib/configurator.js): niciun pachet nu mai e ales la deschidere; „Aleg …”, pe carduri sau în caseta
//   punctului de pornire, alege pachetul, deschide catalogul strâns și aduce pe ecran serviciile care se pot adăuga.
import { randeazaConfigurator, scriptConfigurator } from './configurator.js';
import { CSS_MOSTRA, CSS_INTRARE, PREINCARCA_MOSTRA, PREINCARCA_INTRARE } from './mostra-stil.js';
import { pozaDecor } from './mostra-usa.js';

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
// ultima frază a scrisorii: ce găsește omul mai jos. Firmele de alt fel n-au site de probă (d.faraProba), deci nu le promit o mostră de direcție.
const maiJosSlab = (d) => (d.nObs ? ` Mai jos găsești ce am observat${d.faraProba ? '' : ' și o mostră de direcție'}.` : d.faraProba ? '' : ' Mai jos găsești o mostră de direcție.');
const maiJosBun = (d) => (d.nObs ? ` Mai jos ${d.nObs === 1 ? 'e' : 'sunt'} ${LUCRURI[d.nObs]} în locul tău${d.faraProba ? '' : ' și o mostră de direcție'}.` : d.faraProba ? '' : ' Mai jos e o mostră de direcție.');

const RAMURI = {
  fara_site: {
    eyebrow: 'O mostră pentru',
    scrisoare: (d) => [
      inceput(d, 'Cum am vorbit'),
      `Am căutat ${d.firma} cum ar face-o un client nou: pe Google, de pe telefon. Am găsit ${recenzii(d)}, ceea ce spune multe despre cum lucrezi. Doar că, după recenzii, clientul nu mai are unde să meargă: nu vede serviciile, prețurile sau cum arată locul. Și acolo se pierd oameni care erau deja convinși.`,
      `Google e primul loc unde te caută cineva. Al doilea sunt Instagram și TikTok, unde omul hotărăște dacă îi place ce vede. Te pot ajuta la amândouă. ${d.faraProba ? 'Am început cu primul: site-ul îl fac cu pozele și cu vorbele tale, după ce vorbim.' : `Am început cu primul: mai jos e cum ar putea arăta ${d.firma} online. E o mostră făcută din ce se vede public despre tine; site-ul adevărat îl fac cu pozele și cu vorbele tale.`}`,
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
    // site-ul care nu s-a deschis la test n-are scor (d.scor == null): scrisoarea spune ce s-a întâmplat, nu „0 din 100”
    scrisoare: (d) => (d.scor == null ? [
      inceput(d, 'Cum am promis'),
      `Am făcut ce face orice client nou înainte să sune: te-am căutat pe Google, de pe telefon. Recenziile arată foarte bine: ${recenzii(d)}. Apoi am apăsat pe site, din fișa ta de Google, și nu s-a deschis. Cine face la fel dă de o eroare și, de obicei, nu mai sună.`,
      `Îți refac site-ul și îl găzduiesc eu, ca linkul din fișa Google să ducă din nou undeva. Apoi mă ocup de locul unde oamenii aleg: Instagram și TikTok.${maiJosSlab(d)}`,
    ] : [
      inceput(d, 'Cum am promis'),
      `Am făcut ce face orice client nou înainte să sune: te-am căutat pe Google, de pe telefon. Recenziile arată foarte bine: ${recenzii(d)}. Apoi am deschis site-ul, și acolo lucrurile stau altfel: ${d.scor} din 100 la testele pe care le folosește Google ca să decidă pe cine arată primul. Un client care așteaptă prea mult sau nu găsește repede ce caută pe telefon pleacă, de obicei fără să sune.`,
      `Îți refac site-ul și îl găzduiesc eu: mai rapid, cu adresele vechi păstrate, ca Google să nu piardă nimic din ce știe deja despre tine. Dacă vrei să rămână unde e acum, îți spun exact ce e de reparat. Apoi mă ocup de locul unde oamenii aleg: Instagram și TikTok.${maiJosSlab(d)}`,
    ]),
    observatii: (d) => dinAudit(d),
    pornire: 'refresh', // Website Refresh, dăruit cu orice abonament
    recomandat: 'crestere',
  },
  site_bun: {
    eyebrow: 'O mostră pentru',
    scrisoare: (d) => [
      inceput(d, 'Cum am promis'),
      `Te-am căutat pe Google ca un client nou. Recenzii: ${recenzii(d)}. Site: ${d.scor} din 100. Rar văd o firmă din ${d.zona || 'zona ta'} cu amândouă în regulă, așa că nu îți scriu ca să îți vând un site. Ai deja unul bun.`,
      `Îți scriu pentru ce vine după Google: Instagram, TikTok, reclamele și mesajele care îi aduc pe clienți înapoi. Acolo se face diferența acum, iar din ce văd, ${d.firma} se ocupă de ele când are timp.${maiJosBun(d)}`,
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

// ── Mostra cu observație (17 dec. 2026). d.obs vine din api/mostra.js (observatiePentru): { observatie, schimbare, loc, pastrez, recomandare }.
// Observația continuă „mi-a atras atenția că …” (cu literă mică, fără punct), schimbarea continuă „se vede cum aș …” (începe cu verbul).
// Fără observație și schimbare, Mostra e cea de până acum.
const curat = (v) => (typeof v === 'string' ? v.trim() : '');
const faraPunct = (s) => s.replace(/[\s.]+$/, '');
function observatia(o) {
  if (!o || typeof o !== 'object') return null;
  const observatie = faraPunct(curat(o.observatie)), schimbare = faraPunct(curat(o.schimbare));
  if (!observatie || !schimbare) return null;
  const pastrez = curat(o.pastrez), r = o.recomandare && typeof o.recomandare === 'object' ? o.recomandare : null;
  return { observatie, schimbare, loc: curat(o.loc), pastrez: pastrez && !/[.!?…]$/.test(pastrez) ? `${pastrez}.` : pastrez,
    recomandare: r ? { cod: curat(r.cod), livrabil: curat(r.livrabil), pastram: curat(r.pastram), trebuie: curat(r.trebuie) } : null };
}
const scrisoareObs = (d, O) => [
  inceput(d, 'Cum am promis'),
  `M-am uitat la ${d.firma} cum s-ar uita un client nou.${O.pastrez ? ` ${O.pastrez} Asta aș păstra.` : ''}`,
  'Mai jos vezi unde m-am oprit și cum aș schimba eu acel loc. E o propunere demonstrativă: nimic din ce ai acum nu se schimbă.',
];
// singurul punct din „Ce am văzut”: observația, ca propoziție, și ce aș face eu
const punctObs = (O) => [{ vazut: `${O.observatie.charAt(0).toLocaleUpperCase('ro-RO')}${O.observatie.slice(1)}.`, facem: `Aș ${O.schimbare}.` }];
// Pachetul recomandat, doar dacă e în catalog și are preț; numele și prețul nu se scriu niciodată de mână.
function pachetObs(O, cat) {
  const cod = O.recomandare ? O.recomandare.cod : '';
  const P = cod ? (cat.pachete || []).find((p) => p.cod === cod) : null;
  return P && P.nume && Number(P.pret) > 0 ? P : null;
}
// Ce evidențiază și ce alege la deschidere catalogul: pachetul recomandat, când e unul care se alege acolo (lunar sau combinat); altfel niciunul.
// „niciunul” nu e cod de pachet: recomandarea prestabilită a ramurii (Growth) nu mai e nici evidențiată, nici aleasă din oficiu.
function codCatalog(O, cat) {
  const P = pachetObs(O, cat);
  return P && P.in_mostra && P.disponibil && (P.categorie === 'lunar' || P.categorie === 'combo') ? P.cod : 'niciunul';
}
// „Cu ce aș începe”: o singură recomandare, în caseta punctului de pornire. Fără pachet în catalog, prețul se stabilește după discuție.
// Pachetul pe care catalogul îl dă gratuit cu orice abonament (Website Refresh) apare ca în caseta lui de până acum: „Dăruit”, nu cu prețul de listă.
function recomandarea(O, cat, firma) {
  const r = O.recomandare;
  if (!r) return '';
  const P = pachetObs(O, cat);
  const rand = (t) => (t ? `<p>${esc(/[.!?…]$/.test(t) ? t : `${t}.`)}</p>` : '');
  let pret = '';
  if (P && P.conditii && P.conditii.gratuit_cu_abonament) pret = '<div class="pret"><b>Dăruit</b><span>inclus în orice abonament</span></div>';
  else if (P) {
    const lunar = P.unitate === 'luna' || P.categorie === 'lunar';
    const lei = lunar ? 'lei / lună' : P.unitate === 'zi' ? 'lei / zi' : P.unitate === 'ora' ? 'lei / oră' : 'lei';
    const sub = [lunar ? (Number(P.perioada_minima_luni) > 1 ? `cel puțin ${Number(P.perioada_minima_luni)} luni, apoi lunar` : '') : lei === 'lei' ? 'o dată' : '', P.disponibil ? '' : 'listă de așteptare'].filter(Boolean).join(' · ');
    pret = `<div class="pret"><b>${P.pret_de_la ? 'de la ' : ''}${Number(P.pret).toLocaleString('ro-RO')} <small>${lei}</small></b>${sub ? `<span>${esc(sub)}</span>` : ''}</div>`;
  }
  return `<div class="pornire rv" style="--d:.2s"><div><p class="eyebrow">Punctul de pornire pentru ${esc(firma)}</p><h3>${P ? esc(P.nume) : 'Stabilim după discuție.'}</h3>${rand(r.livrabil)}${rand(r.pastram && `Ce păstrăm: ${r.pastram}`)}${rand(r.trebuie && `Ce ne trebuie de la tine: ${r.trebuie}`)}</div>${pret}</div>`;
}

// v5.1: rândul de garanții pe card (bonusuri, nu reduceri); „Plătești restul când aprobi” doar cu tranșele pornite (setarea transe_active)
function garantiiPornire(P, cat) {
  const S = cat.setari || {};
  const r = [`Preț fix, valabil ${S.pret_blocat_zile || 7} zile`, 'Termen scris', 'Domeniul e pe numele tău', 'Faptele le schimbi tu',
    S.transe_active && Number(P.pret) >= 1900 ? 'Plătești restul la predarea site-ului sau în ziua 30' : null,
    S.platitor_tva === false ? 'Preț final, fără TVA de adăugat' : null].filter(Boolean).join(' · ');
  return `<p class="gar">${esc(r)}</p>`;
}

// Secțiunea pachetelor. La deschidere se vede un singur lucru: punctul de pornire al ramurii (Launch, la firmele fără site) sau pachetul
// recomandat. Restul catalogului (celelalte pachete, modulele, combo-urile) e același configurator, doar strâns; îl deschide butonul.
// Dacă punctul de pornire nu se poate alege (lipsește din catalog sau e pe lista de așteptare), se arată pachetul recomandat.
// Punctul de pornire stă singur pe pagină când e un pachet care se poate alege (Launch, la firmele fără site), nu la Refresh-ul dăruit.
function doarPornire(R, cat) {
  const P = (cat.pachete || []).find((p) => p.cod === R.pornire);
  return !!R.pornire && R.pornire !== 'refresh' && !!(P && P.disponibil);
}
// În Mostra cu observație (O): în locul punctului de pornire al ramurii stă recomandarea validată (sau nimic), niciun pachet nu e evidențiat
// din oficiu, iar catalogul întreg rămâne strâns, în spatele aceluiași buton.
function pachete(R, cat, dc, firma, O) {
  const cutie = O ? recomandarea(O, cat, firma) : pornire(R, cat, firma);
  const doarP = O ? true : !!cutie && doarPornire(R, cat);
  const areRec = (cat.pachete || []).some((p) => p.in_mostra && p.categorie === 'lunar' && p.cod === dc.recomandat);
  let h = randeazaConfigurator(cat, dc);
  if (!h.includes('<section class="pachete" id="pachete">') || !h.includes('<div class="tiers4" id="tiers">')) return h; // configurator schimbat: îl las cum e
  const strans = doarP || areRec;
  h = h.replace('<div class="tiers4" id="tiers">', `${cutie}<div class="tiers4" id="tiers">`);
  if (!strans) return h;
  h = h.replace('<section class="pachete" id="pachete">', `<section class="pachete restrans${doarP ? ' doar-pornire' : ''}" id="pachete">`);
  const spune = O && !cutie ? '' : `<p class="lead de-aici rv" style="--d:.14s">${doarP ? `De aici aș porni cu ${esc(firma)}.` : `Cu pachetul ăsta aș porni cu ${esc(firma)}.`} Celelalte pachete, cu prețurile lor, sunt la un clic mai jos.</p>`;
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
  return `<div class="pornire rv" style="--d:.2s"><div><p class="eyebrow">Punctul de pornire pentru ${esc(firma)}</p><h3>${esc(P.nume)}</h3><p>${esc(P.descriere || P.subtitlu || '')}${esc(sep)} Site-ul singur nu e de ajuns: în cele trei luni postez și țin la zi fișa Google, ca oamenii să dea de el.</p>${garantiiPornire(P, cat)}</div><div class="pret"><b>${Number(P.pret).toLocaleString('ro-RO')} <small>lei</small></b><span>o dată${P.disponibil ? '' : ' · listă de așteptare'}</span>${P.disponibil ? `<div class="pas"><button class="btn" type="button" data-combo-pornire="${esc(P.cod)}"><span>Aleg ${esc(P.nume)}</span><span class="ar">→</span></button></div>` : ''}</div></div>`;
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
  // observația validată de Alexandru (sau null): cu ea, aceleași blocuri arată observația, schimbarea și recomandarea lui
  const O = observatia(d.obs);
  // site-ul de probă e făcut doar pe șabloanele de salon, barbershop și spa (aceeași regulă ca poza din pagina de pornire): la alt fel de firmă nu se arată
  const faraProba = !pozaDecor(d.nisa, firma);
  const obs = O ? punctObs(O) : R.observatii(d);
  const paragrafe = O ? scrisoareObs({ ...d, firma }, O) : R.scrisoare({ ...d, nObs: obs.length, faraProba });
  const demoUrl = faraProba ? '' : d.demo_url || '';
  const scor = d.scor != null && ramura !== 'fara_site' ? Number(d.scor) : null;
  const recomandat = d.recomandat || R.recomandat;
  const rec = (cat.pachete || []).find((p) => p.cod === recomandat) || {};
  const dc = { ...d, recomandat: O ? codCatalog(O, cat) : recomandat };
  const fisa = cifre(d, scor, !!O);
  // „Vezi exemplul” duce la site-ul de probă doar când acolo e exemplul și secțiunea se arată; altfel la punctul din „Ce am văzut”
  const exemplu = O && O.loc === 'proba' && demoUrl ? '#loc-proba' : '#loc-vazut-1';

  return `<!doctype html>
<html lang="ro">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>${esc(firma)} · o mostră de la AleSystem Design</title>
${PREINCARCA_MOSTRA}
<style>${CSS_MOSTRA}</style>
</head>
<body class="mostra">

<header class="top"><div class="wrap">
  <a class="brand" href="https://alesign.net" target="_blank" rel="noopener">${MARCA}<span>AleSystem Design</span></a>
  ${expira ? `<div class="valabil">Pregătit pentru <b>${esc(firma)}</b>${cuTermen ? ` · valabil până pe <b>${dataRo(expira)}</b>` : ''}</div>` : ''}
</div></header>

<section class="scrisoare${fisa ? ' cu-cifre' : ''}"><div class="wrap">
  <p class="eyebrow rv">${esc(R.eyebrow)} ${esc(firma)}</p>
  <h1>${cuvinte('Bună, sunt Alexandru, de la AleSign.')}</h1>${O ? `
  <p class="lead">${esc(`Ce aș schimba: aș ${O.schimbare}.`)}</p>
  <p class="lead"><a class="btn" href="${exemplu}"><span>Vezi exemplul</span><span class="ar" aria-hidden="true">↓</span></a></p>` : ''}
  <div class="text">
    ${paragrafe.map((p, i) => `<p class="rv" style="--d:${0.35 + i * 0.12}s">${esc(p)}</p>`).join('\n    ')}
  </div>
  <div class="semn rv" style="--d:.8s"><span class="nume">Alexandru</span><span class="rol">AleSign&amp;Co</span></div>
  ${fisa}
</div></section>

${obs.length ? `<section class="observ"><div class="wrap">
  <p class="eyebrow rv">Ce am văzut</p>
  <h2 class="h2 rv" style="--d:.08s">Ce am văzut, ca un client nou.</h2>
  <p class="lead rv" style="--d:.14s">${obs.length === 1 ? 'Un lucru care mi-a atras atenția în primele minute. E același pe care îl vede orice client nou.' : `${obs.length === 2 ? 'Două' : 'Trei'} lucruri care mi-au atras atenția în primele minute. Sunt aceleași pe care le vede orice client nou.`}</p>
  <div class="obs obs-${obs.length}">
    ${obs.map((o, i) => `<article class="rv" id="loc-vazut-${i + 1}" style="--d:${0.1 + i * 0.12}s"><div class="n">0${i + 1}</div><h3>${esc(o.vazut)}</h3><dl>${o.costa ? `<dt>Ce te costă</dt><dd>${esc(o.costa)}</dd>` : ''}${o.facem ? `<dt>Ce fac eu</dt><dd class="facem">${esc(o.facem)}</dd>` : ''}</dl></article>`).join('\n    ')}
  </div>
</div></section>` : ''}

${demoUrl ? `<section class="demo"><div class="wrap">
  <p class="eyebrow rv">Mostra</p>
  <h2 class="h2 rv" style="--d:.08s">Așa ar putea arăta ${esc(firma)}.</h2>
  <p class="lead rv" style="--d:.14s">${O ? `E un exemplu făcut din ce se vede public despre ${esc(firma)}, ca să vezi schimbarea. Nu înlocuiește nimic din ce ai acum.` : `Nu e site-ul final, ci o mostră făcută din ce se vede public despre ${esc(firma)}, ca să vezi direcția. Site-ul adevărat îl construiesc cu pozele, serviciile și prețurile tale.`}</p>
  <div class="cadru rv" id="loc-proba" style="--d:.2s">
    <span class="badge">${O ? 'Mostră · nu este site-ul oficial' : 'Mostră · nu e site-ul final'}</span>
    <div class="bara"><i></i><i></i><i></i><span class="url">${esc(demoUrl.replace(/^https?:\/\//, ''))}</span></div>
    <div class="ecran"><iframe src="${esc(demoUrl)}" title="Mostră ${esc(firma)}" loading="lazy" scrolling="no" tabindex="-1"></iframe></div>
  </div>
  <div class="sub rv" style="--d:.1s">
    <p>${O ? '<b>Mostră — nu este site-ul oficial.</b> Pozele și textele sunt de probă. Într-o lucrare adevărată le folosesc pe ale tale.' : '<b>Ce se schimbă la site-ul final:</b> fotografii reale, texte scrise cu tine, programare online, domeniul tău.'}</p>
    <a class="btn" href="${esc(demoUrl)}" target="_blank" rel="noopener"><span>Deschide pe tot ecranul</span><span class="ar">→</span></a>
  </div>
</div></section>` : ''}

${pachete(R, cat, dc, firma, O)}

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
      <h2 class="h2 rv" style="--d:.08s">${O ? 'Discutăm propunerea.' : 'Îți propun o colaborare.'}</h2>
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
${scriptConfigurator(cat, !O && doarPornire(R, cat) ? { ...dc, recomandat: R.pornire } : dc) /* „rec” din date: ce se vede pe pagină; din 18 dec. nu mai e ales din oficiu */}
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
  var tc = document.getElementById('tot-catalogul');
  // catalogul întreg, cu rezumatul și totalul, se deschide din buton (și din „Aleg …”)
  function deschide(){ if (!sp || !sp.classList.contains('restrans')) return; sp.classList.remove('restrans'); sp.classList.remove('doar-pornire'); if (tc) { tc.setAttribute('aria-expanded', 'true'); tc.parentNode.style.display = 'none'; } scal(); }
  // 18 dec. 2026 (cerut de Alexandru): „Aleg …” alege pachetul și deschide serviciile de sub el, ca omul să vadă ce conține pachetul și ce poate adăuga.
  // Pagina se mută doar dacă lista nu e deja pe ecran, fără animație pentru cine a cerut mai puțină mișcare.
  function servicii(){ var m = document.getElementById('panel-module'), sus = document.querySelector('header.top'); if (!m) return; var r = m.getBoundingClientRect(), h = sus ? sus.getBoundingClientRect().bottom : 0;
    if (r.top >= h && r.top <= innerHeight * 2 / 3) return; m.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); }
  if (cp) cp.addEventListener('click', function(){
    var cod = cp.getAttribute('data-combo-pornire'), el = document.querySelector('[data-combo="' + cod + '"]'); if (!el) return;
    var ales = !!(window.__selectie && (window.__selectie.linii || []).some(function(l){ return l.cod === cod; }));
    // butonul doar alege (nu scoate ce e deja ales), apoi deschide catalogul la serviciile care se pot adăuga
    if (!ales) el.click();
    deschide(); servicii();
  });
  // butoanele „Aleg …” de pe carduri: după ce configuratorul a ales pachetul (butonul are „on”)
  if (sp) sp.addEventListener('click', function(e){ var b = e.target.closest('[data-alege]'); if (b && b.classList.contains('on')) { deschide(); servicii(); } });
  if (tc && sp) tc.addEventListener('click', function(){ deschide(); var t = document.getElementById('tiers'); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); });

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

// Inelul scorului: decor pentru cifra de alături, cu arcul cât scorul. Fără scor nu se desenează; „site: niciunul” nu e 0 din 100.
function inel(scor, bun) {
  const n = Math.max(0, Math.min(100, Number(scor)));
  if (!Number.isFinite(n)) return '';
  return `<svg class="dial${bun ? ' bun' : ''}" viewBox="0 0 100 100" aria-hidden="true" focusable="false"><circle cx="50" cy="50" r="44"/>${n > 0 ? `<circle class="arc" cx="50" cy="50" r="44" pathLength="100" stroke-dasharray="${n} 100"/>` : ''}</svg>`;
}

// În Mostra cu observație (doarRecenzii) fișa are doar stelele și recenziile: scorul site-ului nu apare. Site care nu s-a deschis la test
// (ramura site_slab, fără scor): o liniuță și „nu s-a deschis”, nu o cifră.
function cifre(d, scor, doarRecenzii = false) {
  const items = [];
  if (d.rating) items.push(`<div class="c-stele"><b data-n="${esc(d.rating)}">0</b><span>stele pe Google</span></div>`);
  if (d.nr_recenzii) items.push(`<div class="c-rec"><b data-n="${esc(d.nr_recenzii)}">0</b><span>recenzii</span></div>`);
  if (doarRecenzii) { /* fără celula site-ului */ }
  else if (scor != null) items.push(`<div class="c-site cu-inel"><b><span data-n="${scor}">0</span><small>/100</small></b><span>site, la testele Google</span>${inel(scor, d.ramura === 'site_bun')}</div>`);
  else if (d.ramura === 'fara_site') items.push(`<div class="c-site"><b>—</b><span>site: niciunul</span></div>`);
  else if (d.ramura === 'site_slab') items.push(`<div class="c-site"><b>—</b><span>site: nu s-a deschis</span></div>`);
  return items.length ? `<div class="cifre rv" id="loc-inceput" style="--d:.9s">${items.join('')}</div>` : '';
}

// lead care e deja client și apasă din nou pe linkul Mostrei: nu îi mai vindem nimic; îl trimitem la spațiul lui (linkul e în emailul lui) sau la Alexandru
export function mostraDejaClient({ firma = '' } = {}) {
  return `<!doctype html><html lang="ro"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><meta name="theme-color" content="#101010"><title>Lucrăm deja împreună</title>
${PREINCARCA_INTRARE}
<style>${CSS_INTRARE}</style></head>
<body class="intrare"><header class="sus wrap"><span class="brand" aria-hidden="true">${MARCA}</span></header>
<main class="stare wrap"><h1>${firma ? esc(firma) + ', lucrăm' : 'Lucrăm'} deja împreună.</h1><p>Mostra a fost prima noastră discuție. Acum ai spațiul tău: ce fac pentru tine, planul lunii și mesajele sunt acolo, la linkul din emailul meu. Dacă vrei ceva în plus față de ce avem în contract, scrie-mi și îți pregătesc o propunere.</p><a class="btn" href="mailto:info@alesign.net?subject=${encodeURIComponent('Spațiul meu · ' + firma)}">Scrie-mi</a></main></body></html>`;
}

export function mostraExpirata({ firma = '' } = {}) {
  return `<!doctype html><html lang="ro"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><meta name="theme-color" content="#101010"><title>Mostra a expirat</title>
${PREINCARCA_INTRARE}
<style>${CSS_INTRARE}</style></head>
<body class="intrare"><header class="sus wrap"><span class="brand" aria-hidden="true">${MARCA}</span></header>
<main class="stare wrap"><h1>Mostra${firma ? ` pentru ${esc(firma)}` : ''} a expirat.</h1><p>Termenul a trecut, dar propunerea rămâne valabilă. Scrie-mi și o redeschid în aceeași zi.</p><a class="btn" href="mailto:info@alesign.net?subject=${encodeURIComponent('Mostra ' + firma)}">Scrie-mi</a></main></body></html>`;
}
