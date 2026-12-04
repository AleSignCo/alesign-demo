// Oferta de lansare AleSystem (27 nov. 2026): pagina /oferta și PDF-ul /oferta.pdf, atașat emailului de lansare (setari.sistem_pdf_oferta_url).
// Prețurile sunt cele de listă din `pachete`; ofertele (Fondator, lista SISTEM, recomandare) sunt descrise ca reguli, fără prețuri personale (acelea sunt pe linkul fiecăruia).
import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import { fontBytes } from './pdf.js';

const URL_SB = process.env.SUPABASE_URL;
const KEY_SERV = process.env.SUPABASE_SERVICE_KEY;
const HS = () => ({ apikey: KEY_SERV, Authorization: `Bearer ${KEY_SERV}` });
const CODURI = ['prezenta', 'crestere', 'dominare', 'complete', 'lansare', 'relansare', 'an_crestere', 'fundatie'];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nr = (v) => Number(v || 0).toLocaleString('ro-RO', { minimumFractionDigits: 0, maximumFractionDigits: 0 });

// datele: pachetele din grilă + ofertele de lansare (reguli) + lansarea
export async function ofertaDate() {
  if (!URL_SB || !KEY_SERV) throw new Error('lipsesc SUPABASE_URL / SUPABASE_SERVICE_KEY');
  const [p, o, s] = await Promise.all([
    fetch(`${URL_SB}/rest/v1/pachete?select=cod,nume,subtitlu,pret,categorie,eticheta,descriere,include,ordine&cod=in.(${CODURI.join(',')})&activ=eq.true&order=ordine.asc`, { headers: HS() }).then((r) => r.json()),
    fetch(`${URL_SB}/rest/v1/oferte_lansare?select=cod,nume,de_la,pana_la,max_clienti,reduceri`, { headers: HS() }).then((r) => r.json()),
    fetch(`${URL_SB}/rest/v1/setari?select=cheie,valoare&cheie=in.(preturi_lansare_la,sistem_tally_url,firma_telefon,firma_email,sistem_url_baza)`, { headers: HS() }).then((r) => r.json()),
  ]);
  const set = Object.fromEntries((Array.isArray(s) ? s : []).map((x) => [x.cheie, x.valoare]));
  return normalizeaza({ pachete: Array.isArray(p) ? p : [], oferte: Array.isArray(o) ? o : [], setari: set });
}

export function normalizeaza({ pachete = [], oferte = [], setari = {} }) {
  const fond = oferte.find((x) => x.cod === 'FONDATOR_BF') || {}; const lista = oferte.find((x) => x.cod === 'LISTA_SISTEM') || {};
  const rf = fond.reduceri || {}; const rl = lista.reduceri || {};
  const lunare = pachete.filter((x) => x.categorie === 'lunar'); const anuale = pachete.filter((x) => x.categorie === 'combo'); const fundatie = pachete.find((x) => x.cod === 'fundatie');
  const red = (x) => (x && typeof x === 'object' ? x : {});
  return {
    lansare_la: setari.preturi_lansare_la || fond.de_la || '2026-11-27T20:00:00+02:00',
    pana_la: lista.pana_la || '2026-12-31T23:59:59+02:00',
    tally: setari.sistem_tally_url || '', baza: setari.sistem_url_baza || 'https://demo.alesign.net', telefon: setari.firma_telefon || '', email: setari.firma_email || 'info@alesign.net',
    lunare, anuale, fundatie,
    fondator: { locuri: Number(fond.max_clienti || 3), luni: Number(rf.luni || 12), lunar: red(rf.lunar), anual: Number(rf.anual || 20), cu_adus: Number(rf.lunar_cu_recomandare || 50), adus: Number(rf.adus || 20) },
    lista: { lunar: Number(rl.lunar || 10), anual: Number(rl.anual || 15), cu_adus: Number(rl.lunar_cu_recomandare || 20), adus: Number(rl.adus || 10), credit: Number(rl.anual_bonus_credit || 15) },
  };
}

const ro = (d, opt) => new Date(d).toLocaleString('ro-RO', { timeZone: 'Europe/Bucharest', ...opt });
const ziLunga = (d) => ro(d, { day: 'numeric', month: 'long', year: 'numeric' });
const ora = (d) => ro(d, { hour: '2-digit', minute: '2-digit' });

// textele comune (pagină + PDF), în vocea lui Alexandru
export function texte(d) {
  const f = d.fondator, l = d.lista;
  const pr = (cod) => (f.lunar[cod] != null ? `−${f.lunar[cod]} %` : '');
  return {
    titlu: 'AleSystem Design',
    sub: 'Oferta de lansare',
    data: `${ziLunga(d.lansare_la)}, ora ${ora(d.lansare_la)}`,
    motto: 'Tu îți vezi de clienți.',
    ce: [
      'Am deschis AleSign în 2024, din pasiunea pentru marketing, și am învățat meseria făcând-o. Cu a doua pasiune, AI-ul, am construit AleSystem și îl rulez în fiecare zi pe firma mea.',
      'AleSystem e un sistem de boți care face marketingul firmei tale: site, logo, postări, Google, reclame, recenzii și raportul lunar. Lucrează în fiecare zi, iar eu verific tot ce pleacă.',
      'Tu alegi direcția site-ului și logoul, faci recepția site-ului și îmi trimiți ce lipsește pe pagina de pornire. Eu țin planul și răspund de tot ce se publică: 90 de zile cu rezultate sau banii înapoi, cu pragul scris în contract.',
    ],
    cum: [
      'Primești un link personal, cu prețurile tale.',
      'Alegi pachetul și îmi dai de știre dintr-un clic.',
      'Îți trimit contractul pe email, cu prețul din oferta ta. Semnezi pe pagină și plătești cu cardul sau prin transfer.',
      'În 2–3 zile găsești primul plan în spațiul tău, iar pe pagina de pornire îmi trimiți pozele și accesele. De acolo mă ocup eu: tu vezi ce se face și îmi scrii dacă vrei ceva altfel.',
    ],
    oferte: [
      { nume: `Fondator · ${f.locuri} locuri`, text: `Îi aleg eu de pe lista SISTEM, iar locurile le iau primii ${f.locuri} care plătesc. Încep cu Fundația, ${nr(d.fundatie ? d.fundatie.pret : 500)} lei, o singură dată: auditul și un apel de 30 de minute, landing page-ul și fișa Google pe 5 căutări locale, logoul (trei propuneri, dacă n-ai logo sau vrei altul) și postările primelor 30 de zile. Apoi ${f.luni} luni la preț de fondator: ${['prezenta', 'crestere', 'dominare', 'complete'].map((c) => `${(d.lunare.find((x) => x.cod === c) || {}).nume || c} ${pr(c)}`).join(', ')}; la pachetele plătite o singură dată, −${f.anual} %.` },
      { nume: 'Lista SISTEM', text: `Pentru toți cei de pe listă: −${l.lunar} % la abonamentele lunare și −${l.anual} % la pachetele plătite o singură dată, pentru comenzile făcute până pe ${ziLunga(d.pana_la)}.` },
      { nume: 'Recomandarea', text: `Primești un link personal de recomandare. Când cineva adus prin el plătește, reducerea ta la abonamentul lunar ajunge la ${f.cu_adus} % dacă ești Fondator, sau la ${l.cu_adus} % dacă ești pe listă, cât timp omul adus rămâne client. El primește −${f.adus} % la primul abonament dacă l-a adus un Fondator, sau −${l.adus} % dacă l-a adus cineva de pe listă.` },
    ],
    nota: 'Prețuri finale, în lei. Prețul tău, cu oferta aplicată, îl vezi pe linkul tău personal. Nu plătești nimic până nu semnezi.',
    contact: `${d.email}${d.telefon ? ` · ${d.telefon}` : ''} · alesign.net`,
  };
}

// pagina are culorile și fontul de pe /salut (negru, alb, roșu; Inter); PDF-ul de mai jos își are paleta lui
// pachetele lunare stau câte două pe rând (2 × 2), cele plătite o dată câte trei; pe telefon, unul sub altul
const STIL = `<style>
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;700;800&display=swap');
:root{--bg:#0A0A0A;--s:#141414;--s2:#1A1A1A;--b:#262626;--r:#FF2A2E;--rb:#E0161A;--rb2:#F21E22;--t:#FFFFFF;--d:#A3A3A3;--f:#8A8A8A}
*{box-sizing:border-box}html{scroll-behavior:smooth;overflow-x:clip}body{margin:0;background:var(--bg);color:var(--t);font-family:Inter,-apple-system,'Segoe UI',Arial,sans-serif;line-height:1.55;-webkit-font-smoothing:antialiased;overflow-x:clip}
.wrap{max-width:920px;margin:0 auto;padding:40px 16px 80px;position:relative;isolation:isolate}
.wrap::before{content:"";position:absolute;top:-90px;right:-70px;width:min(420px,95vw);height:min(420px,95vw);z-index:-1;pointer-events:none;background:radial-gradient(circle,rgba(255,42,46,.16),transparent 65%)}
.hero{min-height:72vh;display:flex;flex-direction:column;justify-content:center;gap:14px}
.eyebrow{color:var(--r);font-size:11px;letter-spacing:.2em;text-transform:uppercase;font-weight:700;margin:0}
h1{font-size:clamp(40px,8vw,72px);line-height:1.02;margin:0;font-weight:800;letter-spacing:-.03em}
h1 em,h2 em{font-style:normal;color:var(--r)}
h2{font-size:clamp(26px,4.4vw,38px);line-height:1.08;margin:80px 0 20px;font-weight:800;letter-spacing:-.025em}
.lead{font-size:clamp(17px,2.2vw,19px);color:var(--d);max-width:640px;margin:0 0 12px}
.lead b,.of p b,.pasi b,.card li b{color:var(--t);font-weight:700}
.motto{font-size:clamp(20px,3vw,26px);font-weight:800;letter-spacing:-.01em;margin:8px 0 0}
.line{width:72px;height:2px;background:var(--r);margin:22px 0 0}
.grid{display:grid;grid-template-columns:1fr;gap:14px}
@media (min-width:640px){.g4{grid-template-columns:repeat(2,1fr)}}
@media (min-width:760px){.g3{grid-template-columns:repeat(3,1fr)}}
.card{background:var(--s);border:1px solid var(--b);border-radius:18px;padding:22px;position:relative;transition:transform .35s ease,border-color .35s ease}
.card:hover{transform:translateY(-3px);border-color:rgba(255,42,46,.6)}
.card.rec{border-color:rgba(255,42,46,.55);background:linear-gradient(180deg,rgba(255,42,46,.1),rgba(255,42,46,0) 40%),var(--s)}
.card .tag{position:absolute;top:18px;right:18px;background:var(--rb);color:#fff;font-size:11px;font-weight:800;padding:4px 10px;border-radius:999px;letter-spacing:.08em;text-transform:uppercase}
.card h3{margin:0 0 4px;font-size:21px;letter-spacing:-.01em}.card .tag+h3{padding-right:120px}.card .sub{color:var(--d);font-size:14px;margin:0 0 16px;min-height:3.1em}
.pret{font-size:32px;font-weight:800;letter-spacing:-.02em;line-height:1.1}.pret span{font-size:13px;color:var(--f);font-weight:500;letter-spacing:0}
.card ul{list-style:none;padding:0;margin:16px 0 0;color:var(--d);font-size:14.5px}.card li{padding:7px 0 7px 18px;position:relative;border-top:1px solid var(--b)}.card li::before{content:'';position:absolute;left:0;top:16px;width:7px;height:7px;border-radius:50%;background:var(--r)}.card li b{font-weight:500}
.pasi{counter-reset:p;display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:14px}.pasi div{background:var(--s);border:1px solid var(--b);border-radius:16px;padding:18px;color:var(--d)}
.pasi div::before{counter-increment:p;content:counter(p);display:block;color:var(--r);font-weight:800;font-size:28px;line-height:1;margin-bottom:10px}
.of{display:grid;gap:12px}.of div{background:var(--s);border:1px solid var(--b);border-left:3px solid var(--r);padding:18px 20px;border-radius:14px}.of h3{margin:0 0 6px;font-size:18px;letter-spacing:-.01em}.of p{margin:0;color:var(--d)}
.cta{display:flex;gap:12px;flex-wrap:wrap;margin-top:32px}.btn{display:inline-flex;align-items:center;justify-content:center;min-height:52px;background:var(--rb);color:#fff;border:1.5px solid var(--rb);font-weight:700;padding:14px 22px;border-radius:14px;text-decoration:none;font-size:16px;transition:background .2s ease,transform .2s ease,border-color .2s ease}.btn:hover{background:var(--rb2);transform:translateY(-1px)}.btn2{background:transparent;color:var(--t);border-color:var(--b)}.btn2:hover{background:transparent;border-color:rgba(255,42,46,.6)}.btn:focus-visible{outline:2px solid #fff;outline-offset:3px}
.f{color:var(--f);font-size:13px}.nota{margin-top:40px;border-top:1px solid var(--b);padding-top:18px}
.rv{opacity:0;transform:translateY(16px);transition:opacity .7s ease,transform .7s ease}.rv.in{opacity:1;transform:none}
.hero>div{display:flex;flex-direction:column;gap:14px}.rezumat{display:none}
.ce{margin:80px 0 0}.ce h2{margin-top:0}h2[id]{scroll-margin-top:24px}
/* pe calculator: pagina se lățește la 1200 px; sus, lângă titlu, prețurile; 4 pachete lunare pe un rând, ofertele câte trei */
@media (min-width:1100px){
.wrap{max-width:1200px;padding:48px 32px 96px}
h2{margin-top:96px}.ce{margin-top:96px}
.hero{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);gap:64px;align-items:center}
.rezumat{display:block;background:var(--s);border:1px solid var(--b);border-radius:18px;padding:22px 24px}
.rezumat .eyebrow{margin:0 0 6px}.rezumat .eyebrow~.eyebrow{margin-top:20px}
.rz{display:flex;justify-content:space-between;align-items:baseline;gap:12px;padding:10px 0;border-top:1px solid var(--b);color:var(--t);text-decoration:none}
.rz span{font-weight:700}.rz b{font-weight:800;white-space:nowrap}.rz small{color:var(--f);font-weight:500;font-size:12px;margin-left:4px}.rz:hover span{color:var(--r)}
.rz i{font-style:normal;font-size:10px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:#fff;background:var(--rb);padding:3px 8px;border-radius:999px;margin-left:8px;vertical-align:2px}
.rezumat .leg{display:inline-block;margin-top:14px;padding:6px 0;color:var(--r);font-weight:700;font-size:14px;text-decoration:none}
.ce{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,2fr);gap:64px;align-items:start}
.g4{grid-template-columns:repeat(4,1fr)}.of{grid-template-columns:repeat(3,1fr)}
}
@media (prefers-reduced-motion:reduce){.rv{opacity:1;transform:none;transition:none}.card,.btn{transition:none}}
@media print{:root{--bg:#fff;--s:#fff;--b:#ddd;--t:#111;--d:#444;--f:#666}.wrap::before{display:none}.rv{opacity:1;transform:none}}
</style>`;
const SCRIPT = `<noscript><style>.rv{opacity:1;transform:none}</style></noscript><script>(()=>{const all=document.querySelectorAll('.rv');try{const io=new IntersectionObserver((es)=>{for(const e of es)if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}},{threshold:.12});all.forEach((el,i)=>{el.style.transitionDelay=(Math.min(i%6,5)*70)+'ms';io.observe(el)})}catch{}setTimeout(()=>all.forEach((el)=>el.classList.add('in')),1500)})();</script>`;

// evidențierea din pagină (doar în HTML; PDF-ul folosește aceleași texte, fără ea): sumele și procentele ies în alb,
// la fel frazele din CHEIE. Dacă schimbi un text din `texte()`, schimbă și fraza de aici, altfel nu se mai evidențiază.
export const CHEIE = [
  'am construit AleSystem și îl rulez în fiecare zi pe firma mea',
  'un sistem de boți care face marketingul firmei tale',
  'eu verific tot ce pleacă',
  'Eu țin planul și răspund de tot ce se publică',
  '90 de zile cu rezultate sau banii înapoi, cu pragul scris în contract',
  'un link personal, cu prețurile tale',
  'dintr-un clic',
  'Semnezi pe pagină',
  'primul plan în spațiul tău',
];
const NUMERE = /(−?\d+ %|\d{1,3}(?:\.\d{3})* lei)/g;
const evid = (s, extra = []) => {
  let h = esc(s).replace(NUMERE, '<b>$1</b>');
  for (const f of [...CHEIE, ...extra]) { const e = esc(f); if (e) h = h.split(e).join(`<b>${e}</b>`); }
  return h;
};
// un rând din pachet: ce primești, în alb; precizarea de după prima virgulă sau paranteză, în gri
const punct = (x) => {
  const s = String(x ?? ''); const poz = [s.indexOf(', '), s.indexOf(' (')].filter((i) => i > 0);
  const i = poz.length ? Math.min(...poz) : s.length;
  return `<b>${esc(s.slice(0, i))}</b>${esc(s.slice(i)).replace(NUMERE, '<b>$1</b>')}`;
};

export function randeazaOferta(d) {
  const t = texte(d);
  const card = (p, per) => `<div class="card rv${p.eticheta ? ' rec' : ''}">${p.eticheta ? `<span class="tag">${esc(p.eticheta)}</span>` : ''}<h3>${esc(p.nume)}</h3><p class="sub">${esc(p.subtitlu || '')}</p><div class="pret">${nr(p.pret)} <span>lei${per}</span></div><ul>${(Array.isArray(p.include) ? p.include : []).map((x) => `<li>${punct(x)}</li>`).join('')}</ul></div>`;
  const extra = [ziLunga(d.pana_la), `primii ${d.fondator.locuri} care plătesc`, `${d.fondator.luni} luni la preț de fondator`];
  // trei pachete stau pe un rând; orice alt număr, câte două pe rând, ca să nu rămână unul singur dedesubt
  const grila = (n) => (n === 3 ? 'g3' : 'g4');
  // pe calculator, lângă titlu: pachetele și prețurile lor, cu legătură spre card (pe telefon e ascuns, cardurile vin oricum imediat)
  const rand = (p, per, spre) => `<a class="rz" href="#${spre}"><span>${esc(p.nume)}${p.eticheta ? `<i>${esc(p.eticheta)}</i>` : ''}</span><b>${nr(p.pret)} lei<small>${per}</small></b></a>`;
  const rezumat = d.lunare.length || d.anuale.length ? `<aside class="rezumat rv" aria-label="Pachetele și prețurile">${d.lunare.length ? `<p class="eyebrow">Abonamentele lunare</p>${d.lunare.map((p) => rand(p, 'pe lună', 'lunare')).join('')}` : ''}${d.anuale.length ? `<p class="eyebrow">Pachetele plătite o singură dată</p>${d.anuale.map((p) => rand(p, 'o dată', 'o-data')).join('')}` : ''}<a class="leg" href="#lunare">Vezi ce include fiecare ↓</a></aside>` : '';
  return `<!doctype html><html lang="ro"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>${esc(t.titlu)} · ${esc(t.sub)}</title>${STIL}</head><body><div class="wrap">
<section class="hero"><div><p class="eyebrow rv">${esc(t.sub)} · ${esc(t.data)}</p><h1 class="rv">${esc(t.titlu).replace(/ (\S+)$/, ' <em>$1</em>')}</h1><p class="lead rv">${evid(t.ce[1])}</p><p class="motto rv">${esc(t.motto)}</p><div class="line rv"></div></div>${rezumat}</section>
<section class="ce"><h2 class="rv">Ce e <em>AleSystem</em></h2><div>${t.ce.map((x) => `<p class="lead rv">${evid(x)}</p>`).join('')}</div></section>
<h2 class="rv" id="lunare">Abonamentele <em>lunare</em></h2><div class="grid ${grila(d.lunare.length)}">${d.lunare.map((p) => card(p, ' pe lună')).join('')}</div>
<h2 class="rv" id="o-data">Pachetele plătite <em>o singură dată</em></h2><div class="grid ${grila(d.anuale.length)}">${d.anuale.map((p) => card(p, ', o singură dată')).join('')}</div>
<h2 class="rv">Ofertele <em>de lansare</em></h2><div class="of">${t.oferte.map((o) => `<div class="rv"><h3>${esc(o.nume)}</h3><p>${evid(o.text, extra)}</p></div>`).join('')}</div>
<h2 class="rv">Cum <em>merge</em></h2><div class="pasi">${t.cum.map((x) => `<div class="rv">${evid(x)}</div>`).join('')}</div>
<div class="cta rv">${d.tally ? `<a class="btn" href="${esc(d.tally)}">Intră pe lista SISTEM</a>` : ''}<a class="btn btn2" href="/oferta.pdf">Descarcă PDF-ul</a></div>
<p class="f nota rv">${esc(t.nota)}<br>${esc(t.contact)}</p>
</div>${SCRIPT}</body></html>`;
}

// PDF-ul: pagini întunecate, auriu, Manrope; A4
export async function ofertaPdf(d) {
  const t = texte(d);
  const pdf = await PDFDocument.create(); pdf.registerFontkit(fontkit);
  pdf.setTitle('AleSystem Design - Oferta de lansare'); pdf.setAuthor('AleSign&Co'); pdf.setLanguage('ro');
  const fb = await Promise.all([fontBytes('Manrope', 400), fontBytes('Manrope', 800)]);
  const ok = fb.every(Boolean);
  const F = ok ? { r: await pdf.embedFont(fb[0], { subset: true }), b: await pdf.embedFont(fb[1], { subset: true }) } : { r: await pdf.embedFont(StandardFonts.Helvetica), b: await pdf.embedFont(StandardFonts.HelveticaBold) };
  const T = ok ? (s) => String(s ?? '') : (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[„”]/g, '"').replace(/·/g, '-').replace(/−/g, '-');
  const W = 595.28, H = 841.89, M = 54, LW = W - 2 * M;
  const bg = rgb(0.051, 0.059, 0.078), s1 = rgb(0.082, 0.094, 0.129), line = rgb(0.153, 0.173, 0.22), gold = rgb(0.788, 0.635, 0.153), ink = rgb(0.949, 0.945, 0.929), dim = rgb(0.608, 0.631, 0.69), f = rgb(0.357, 0.376, 0.439);
  let page, y;
  const newPage = () => {
    page = pdf.addPage([W, H]); page.drawRectangle({ x: 0, y: 0, width: W, height: H, color: bg });
    page.drawText('AleSystem Design', { x: M, y: H - 36, size: 9, font: F.b, color: gold });
    const r = T(t.sub); page.drawText(r, { x: W - M - F.r.widthOfTextAtSize(r, 8), y: H - 36, size: 8, font: F.r, color: f });
    y = H - 80;
  };
  const wrap = (text, font, size, width) => { const out = []; let cur = ''; for (const w of T(text).split(/\s+/)) { const x = cur ? `${cur} ${w}` : w; if (font.widthOfTextAtSize(x, size) > width && cur) { out.push(cur); cur = w; } else cur = x; } if (cur) out.push(cur); return out; };
  const need = (h) => { if (y - h < M) newPage(); };
  const para = (text, { font = F.r, size = 10.5, color = dim, after = 8, width = LW, x = M, lh = 1.45 } = {}) => { const ls = wrap(text, font, size, width); need(ls.length * size * lh); for (const l of ls) { page.drawText(l, { x, y, size, font, color }); y -= size * lh; } y -= after; };
  const h2 = (text) => { need(70); y -= 22; page.drawText(T(text), { x: M, y, size: 20, font: F.b, color: ink }); y -= 14; page.drawLine({ start: { x: M, y }, end: { x: M + 70, y }, thickness: 1.2, color: gold }); y -= 20; };

  // coperta
  newPage(); y = H - 300;
  page.drawText(T(`${t.sub} · ${t.data}`).toUpperCase(), { x: M, y, size: 9, font: F.b, color: gold }); y -= 44;
  page.drawText('AleSystem', { x: M, y, size: 52, font: F.b, color: ink }); y -= 54; page.drawText('Design', { x: M, y, size: 52, font: F.b, color: ink }); y -= 40;
  para(t.ce[1], { size: 13, color: dim, width: LW - 60, after: 14, lh: 1.5 });
  para(t.motto, { font: F.b, size: 17, color: ink, after: 0 });
  page.drawLine({ start: { x: M, y: y - 12 }, end: { x: M + 110, y: y - 12 }, thickness: 1.2, color: gold });
  page.drawText(T(t.contact), { x: M, y: M, size: 9, font: F.r, color: f });

  // ce e
  newPage(); h2('Ce e AleSystem'); for (const x of t.ce) para(x, { size: 12, color: ink, after: 10, lh: 1.5 });
  h2('Cum merge'); t.cum.forEach((x, i) => { need(40); page.drawText(String(i + 1), { x: M, y, size: 18, font: F.b, color: gold }); const ls = wrap(x, F.r, 11, LW - 30); let yy = y; for (const l of ls) { page.drawText(l, { x: M + 28, y: yy, size: 11, font: F.r, color: dim }); yy -= 16; } y = yy - 10; });

  // pachete
  const cardPdf = (p, per) => {
    const inc = Array.isArray(p.include) ? p.include : [];
    const h = 78 + inc.length * 14; need(h + 10);
    page.drawRectangle({ x: M, y: y - h + 10, width: LW, height: h, color: s1, borderColor: line, borderWidth: 0.6 });
    page.drawText(T(p.nume), { x: M + 16, y: y - 14, size: 16, font: F.b, color: ink });
    if (p.eticheta) { const e = T(p.eticheta).toUpperCase(); const ew = F.b.widthOfTextAtSize(e, 7.5) + 12; page.drawRectangle({ x: W - M - 16 - ew, y: y - 18, width: ew, height: 13, color: gold }); page.drawText(e, { x: W - M - 10 - ew, y: y - 14.5, size: 7.5, font: F.b, color: bg }); }
    page.drawText(T(p.subtitlu || ''), { x: M + 16, y: y - 30, size: 9.5, font: F.r, color: dim });
    const pr = `${nr(p.pret)} lei`; page.drawText(pr, { x: M + 16, y: y - 54, size: 20, font: F.b, color: ink });
    page.drawText(T(per), { x: M + 16 + F.b.widthOfTextAtSize(pr, 20) + 6, y: y - 54, size: 9, font: F.r, color: f });
    let yy = y - 74; for (const x of inc) { page.drawCircle({ x: M + 20, y: yy + 3, size: 2, color: gold }); page.drawText(T(x), { x: M + 30, y: yy, size: 9, font: F.r, color: dim }); yy -= 14; }
    y = y - h - 2;
  };
  newPage(); h2('Abonamentele lunare'); for (const p of d.lunare) cardPdf(p, 'pe lună');
  newPage(); h2('Pachetele plătite o singură dată'); for (const p of d.anuale) cardPdf(p, 'o singură dată');

  // oferte + nota
  h2('Ofertele de lansare');
  for (const o of t.oferte) { need(70); page.drawRectangle({ x: M, y: y - 2, width: 2.5, height: 14, color: gold }); page.drawText(T(o.nume), { x: M + 12, y, size: 12.5, font: F.b, color: ink }); y -= 18; para(o.text, { x: M + 12, width: LW - 12, size: 10, after: 12 }); }
  y -= 6; need(50); page.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: 0.6, color: line }); y -= 16;
  para(t.nota, { size: 9, color: f, after: 4 }); para(t.contact, { size: 9, color: f, after: 0 });
  return Buffer.from(await pdf.save());
}
