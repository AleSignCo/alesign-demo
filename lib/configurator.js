// Configurator de pachete (Catalog v2): secțiunea „Pachetul potrivit” din Mostra, cu selecție multiplă și calcul live.
// Citește catalogul din RPC catalog_public(slug) (pachete, module, reguli, setări, blocare preț). Zero prețuri hardcodate.
// Regulile 1–20 din „Catalog AleSign v2” rulează în browser (UX) și sunt re-validate pe server (valideaza_linii).
// Valul 2 (SQL 93): regulile 21–39 din „Bot Website v5.1” rulează tot aici și pe server; mesajele vin din `reguli_combinare`, costurile clientului din `costuri_client`.
// 18 dec. 2026 (cerute de Alexandru): 1. la deschidere nu e ales niciun pachet; cel recomandat rămâne doar evidențiat, cu „Aleg …” ca la celelalte;
//   2. în „Ce ai ales”, fiecare rând ales de om are „Șterge”; 3. cu „Anual”, cardurile arată doar suma pe an, cu reducerea, iar coșul arată suma
//   fără reducere tăiată, suma plătită și cât economisești. Ce pleacă spre server (window.__selectie, window.__rezumatText) e neschimbat.

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const ron = (n) => Number(n || 0).toLocaleString('ro-RO', { maximumFractionDigits: 0 });
const dataRo = (d) => (d ? new Date(d).toLocaleDateString('ro-RO', { day: 'numeric', month: 'long' }) : '');

export const CSS_CONFIGURATOR = `
  .cfg-top { display:flex; justify-content:space-between; align-items:flex-end; gap:20px; flex-wrap:wrap; margin-top:34px; }
  .cfg-top .lead { margin:0; }
  .toggle { display:inline-flex; background:#fff; border:1px solid var(--line); border-radius:999px; padding:4px; gap:4px; }
  .toggle button { font:inherit; font-size:13.5px; font-weight:600; padding:9px 16px; border-radius:999px; border:0; background:transparent; color:var(--muted); cursor:pointer; transition:all .2s ease; }
  .toggle button.on { background:var(--ink); color:var(--ink-text); }
  .toggle button small { font-weight:500; opacity:.8; margin-left:4px; }
  .blocat { font-size:13px; color:var(--muted); margin-top:10px; }
  .blocat.exp { color:var(--accent); }
  .tiers4 { display:grid; grid-template-columns:repeat(4, 1fr); gap:16px; margin-top:26px; align-items:stretch; }
  .tier.sel { border-color:var(--text); box-shadow:0 0 0 2px var(--text) inset; }
  .tier.wait { opacity:.78; }
  .tier .start { font-size:12.5px; color:var(--accent); font-weight:600; margin:-8px 0 14px; }
  .tier .wl { font-size:12.5px; color:var(--muted); margin:-8px 0 14px; }
  .tier .gar { font-size:12px; color:var(--muted); line-height:1.5; margin:4px 0 16px; padding-top:12px; border-top:1px solid var(--line); }
  .starturi { margin:22px 0 0; font-size:13.5px; color:var(--muted); line-height:1.6; }
  .starturi b { color:var(--text); font-weight:600; }
  .starturi a { color:var(--text); font-weight:600; text-decoration:underline; text-underline-offset:3px; }
  .tier .p .an { display:none; }
  .anual .tier .p .lu { display:none; } .anual .tier .p .an { display:inline; }
  .tier .btn.on { background:var(--accent); } .tier .btn.on::after { background:var(--ink); }
  .tier .btn.on .ar { transform:rotate(90deg); }
  .cfg-grid { display:grid; grid-template-columns:1.25fr .75fr; gap:22px; margin-top:22px; align-items:start; }
  .cfg-left { display:grid; gap:18px; }
  .panel { background:var(--surface); border:1px solid var(--line); border-radius:22px; padding:26px 26px 22px; }
  .panel h3 { font-size:26px; margin-bottom:4px; }
  .panel > p { color:var(--muted); font-size:14.5px; max-width:60ch; margin-bottom:16px; }
  .mods { display:grid; grid-template-columns:1fr; gap:2px; }
  .mod { display:flex; align-items:center; gap:12px; padding:10px 10px; border-radius:12px; transition:background .2s ease; min-height:52px; }
  .mod:hover { background:#fff; }
  .mod input[type=checkbox] { width:18px; height:18px; accent-color:var(--text); flex:none; cursor:pointer; }
  .mod .t { flex:1; min-width:0; }
  .mod .t b { font-size:14.5px; font-weight:600; display:block; line-height:1.25; }
  .mod .t span { font-size:12.5px; color:var(--muted); display:block; max-width:52ch; }
  .mod .pr { font-size:13.5px; font-weight:600; white-space:nowrap; text-align:right; min-width:150px; }
  .mod .pr small { font-weight:500; color:var(--muted); }
  .mod .pr.inc { color:var(--muted); font-weight:500; }
  .mod .q { display:inline-flex; align-items:center; border:1px solid var(--line); border-radius:999px; background:#fff; margin-left:4px; }
  .mod .q button { font:inherit; width:26px; height:26px; border:0; background:transparent; cursor:pointer; color:var(--text); border-radius:999px; }
  .mod .q button:disabled { opacity:.35; cursor:default; }
  .mod .q i { font-style:normal; font-size:13px; font-weight:700; min-width:18px; text-align:center; }
  .mod.off { opacity:.55; }
  .mod .wl { font-size:11px; letter-spacing:.14em; text-transform:uppercase; color:var(--accent); font-weight:700; }
  .combos { display:grid; grid-template-columns:repeat(3, 1fr); gap:12px; }
  .combo { border:1px solid var(--line); background:#fff; border-radius:16px; padding:18px 18px 16px; cursor:pointer; transition:border-color .2s ease, transform .3s ease; position:relative; }
  .combo:hover { transform:translateY(-2px); }
  .combo.sel { border-color:var(--text); box-shadow:0 0 0 2px var(--text) inset; }
  .combo h4 { font-family:'Cormorant Garamond', serif; font-size:24px; font-weight:600; line-height:1.1; margin-bottom:4px; }
  .combo .sub { font-size:12.5px; color:var(--muted); min-height:34px; }
  .combo .pr { margin-top:10px; font-size:15px; font-weight:700; }
  .combo .pr s { color:var(--soft); font-weight:500; margin-left:6px; font-size:13px; }
  .rezumat { background:var(--ink); color:var(--ink-text); border-radius:22px; padding:28px 28px 24px; position:sticky; top:84px; }
  .rezumat .eyebrow { color:#b9b4aa; }
  .rezumat h3 { font-size:28px; margin:8px 0 14px; }
  .rezumat ul { list-style:none; display:grid; gap:9px; margin-bottom:18px; }
  .rezumat li { display:flex; justify-content:space-between; gap:14px; font-size:14px; color:#dcd7cc; border-bottom:1px dashed #2c2c2f; padding-bottom:8px; }
  .rezumat li b { font-weight:600; color:var(--ink-text); }
  .rezumat li small { display:block; color:#9b968c; font-size:12px; }
  .rezumat li.cond { color:#b9b4aa; font-size:13px; }
  .rezumat li.cred b { color:#7ee2a8; }
  .rezumat .tot { display:grid; gap:6px; padding-top:6px; }
  .rezumat .tot div { display:flex; justify-content:space-between; align-items:baseline; gap:12px; }
  .rezumat .tot b { font-family:'Cormorant Garamond', serif; font-size:38px; font-weight:600; line-height:1; }
  .rezumat .tot b small { font-size:16px; color:#b9b4aa; font-weight:500; }
  .rezumat .tot span { font-size:12.5px; color:#b9b4aa; letter-spacing:.06em; text-transform:uppercase; }
  .rezumat .tot .an { color:#7ee2a8; font-size:13px; }
  .rezumat .tot .pa { border-top:1px dashed #2c2c2f; padding-top:8px; margin-top:4px; }
  .rezumat .msg { display:grid; gap:8px; margin:16px 0 0; }
  .rezumat .msg p { font-size:13px; color:#cbc6bb; padding-left:14px; position:relative; animation:fadein .5s ease; }
  .rezumat .msg p::before { content:''; position:absolute; left:0; top:8px; width:6px; height:6px; border-radius:50%; background:var(--accent); }
  .rezumat .msg p.rec { color:#7ee2a8; cursor:pointer; text-decoration:underline; text-underline-offset:3px; }
  .rezumat .fr { margin-top:16px; padding-top:14px; border-top:1px solid #2c2c2f; font-size:12.5px; color:#9b968c; }
  .rezumat .fr b { color:#dcd7cc; font-weight:600; }
  .rezumat .btn { width:100%; justify-content:center; margin-top:18px; background:var(--accent); }
  .rezumat .btn::after { background:#fff; } .rezumat .btn:hover { color:var(--ink); }
  .rezumat .btn[disabled] { opacity:.5; cursor:not-allowed; transform:none; box-shadow:none; }
  .rezumat .gol { color:#9b968c; font-size:14px; margin-bottom:12px; }
  @keyframes fadein { from { opacity:0; transform:translateY(4px); } to { opacity:1; transform:none; } }
  @media (max-width: 1080px) { .tiers4 { grid-template-columns:repeat(2, 1fr); } }
  @media (max-width: 880px) { .tiers4, .cfg-grid, .combos { grid-template-columns:1fr; } .rezumat { position:static; } .mod { flex-wrap:wrap; } .mod .pr { min-width:0; } }
`;

// HTML-ul secțiunii. `cat` = rezultatul catalog_public; `d` = datele Mostrei (ramura, firma, recomandat)
export function randeazaConfigurator(cat, d) {
  const P = cat.pachete || [];
  const lunare = P.filter((p) => p.in_mostra && p.categorie === 'lunar');
  const combos = P.filter((p) => p.in_mostra && p.categorie === 'combo');
  const unice = P.filter((p) => p.in_mostra && p.categorie === 'unic');
  const M = (cat.module || []).filter((m) => !m.doar_founder_os); // regula 26: Integrarea și ce e „doar din Founder OS” nu se bifează din Mostră
  const S = cat.setari || {};
  const red = Number(S.anual_reducere_procent || 15);
  const rec = d.recomandat || 'crestere';
  const bl = cat.blocat || {};
  const blocatTxt = bl.valabil ? `Prețurile de pe această pagină rămân valabile până pe <b>${esc(dataRo(bl.pana))}</b>.`
    : bl.expirat ? (cat.reguli?.pret_blocat || 'Prețurile de aici au fost valabile până pe {data}. Acum vezi prețurile de azi.').replace('{data}', dataRo(bl.pana))
    : `Prețurile de pe această pagină rămân valabile <b>${esc(String(S.pret_blocat_zile || 7))} zile</b> de la prima deschidere.`;

  // v5.1: rândul de garanții de pe fiecare card (bonusuri, nu reduceri) și datele de start pe produs
  const garantii = (p) => [
    `Preț fix, valabil ${esc(String(S.pret_blocat_zile || 7))} zile`, 'Termen scris', 'Domeniul e pe numele tău', 'Faptele le schimbi tu',
    // tranșele există doar la proiectele de site, de la 1.900 lei (lib/contract-text.js, transeDin)
    S.transe_active && Number(p.pret) >= 1900 && p.tip !== 'abonament' && ['website', 'refresh', 'signature', 'schita', 'cinematic', 'magazin', 'magazin_cinematic', 'reparatii', 'lansare', 'relansare', 'relaunch_signature'].includes(p.cod) ? 'Plătești restul la predare' : null,
    S.platitor_tva === false ? 'Preț final, fără TVA de adăugat' : null,
    p.cod === 'signature' ? 'Două direcții din care alegi; dacă nu te convinge niciuna, fac încă un set, iar dacă nici atunci, îți dau avansul înapoi' : null,
  ].filter(Boolean).join(' · ');
  const cin = P.find((p) => p.cod === 'cinematic');
  const aud = P.find((p) => p.cod === 'audit');
  const starturi = `<p class="starturi rv" style="--d:.2s"><b>Magazin online:</b> din martie 2027 · <b>Site cinematic:</b> ${cin && cin.start_din ? `următorul start ${esc(dataRo(cin.start_din))}` : 'după o Schiță, cu un singur proiect în lucru'} · <b>Răspunsurile pentru clienții tăi:</b> pe lista de așteptare; întâi vorbim 20 de minute. <a href="#vorbim">Vreau o discuție</a></p>`
    + ((d.ramura === 'site_slab' || d.ramura === 'site_bun') && aud ? `<p class="starturi rv" style="--d:.24s">Nu ești gata? <b>Auditul, ${ron(aud.pret)} lei</b>, se scade integral dacă lucrăm împreună în 30 de zile.</p>` : '');

  const tier = (p, i) => {
    const wait = !p.disponibil;
    const an = Math.round(Number(p.pret) * 12 * (100 - red) / 100);
    return `<div class="tier${p.cod === rec ? ' rec' : ''}${wait ? ' wait' : ''} rv" data-tier="${esc(p.cod)}" style="--d:${0.15 + i * 0.08}s">
      ${p.cod === rec && !wait ? `<span class="et">${esc(p.eticheta || 'Recomandat')}</span>` : ''}
      <h3>${esc(p.nume)}</h3>
      <div class="min" style="margin:0 0 10px">${esc(p.subtitlu || '')}</div>
      <div class="p"><b class="lu">${ron(p.pret)}</b><span class="lu">lei / lună</span><b class="an">${ron(an)}</b><span class="an">lei / an</span></div>
      <div class="min">cel puțin ${p.perioada_minima_luni} luni, apoi lunar</div>
      ${wait ? `<div class="wl">E pe lista de așteptare. Se deschide pe măsură ce cresc, iar eu te anunț.</div>` : p.start_din ? `<div class="start">Start din ${esc(dataRo(p.start_din))}</div>` : ''}
      <ul>${(p.include || []).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
      <p class="gar">${garantii(p)}</p>
      ${wait ? `<button class="btn ghost" type="button" data-wait="${esc(p.cod)}"><span>Anunță-mă când se deschide</span></button>`
             : `<button class="btn${p.cod === rec ? '' : ' ghost'}" type="button" data-alege="${esc(p.cod)}"><span>Aleg ${esc(p.nume)}</span><span class="ar">→</span></button>`}
    </div>`;
  };

  const modul = (m) => {
    const wl = m.lista_asteptare;
    const per = m.unitate === 'luna' ? '/ lună' : m.unitate === 'buc' ? '/ buc' : m.unitate === 'ora' ? '/ oră' : 'o dată';
    return `<label class="mod${wl ? ' off' : ''}" data-mod="${esc(m.cod)}">
      <input type="checkbox" data-mcheck="${esc(m.cod)}">
      <span class="t"><b>${esc(m.nume)}</b><span>${esc(m.descriere || '')}${m.nota ? ` · ${esc(m.nota)}` : ''}</span>${wl ? `<span class="wl">Listă de așteptare${m.disponibil_din ? ` · ${esc(m.disponibil_din)}` : ''}</span>` : ''}</span>
      <span class="pr" data-mpret="${esc(m.cod)}">${ron(m.pret)} <small>lei ${esc(per)}</small></span>
      ${m.cantitate_max > 1 ? `<span class="q"><button type="button" data-q="-" data-qm="${esc(m.cod)}">−</button><i data-qv="${esc(m.cod)}">1</i><button type="button" data-q="+" data-qm="${esc(m.cod)}">+</button></span>` : ''}
    </label>`;
  };

  const unic = (p) => `<label class="mod" data-unic="${esc(p.cod)}">
      <input type="checkbox" data-ucheck="${esc(p.cod)}">
      <span class="t"><b>${esc(p.nume)}</b><span>${esc(p.subtitlu || '')}${p.cod === 'signature' || p.cod === 'website' ? ` · ${esc(garantii(p))}` : ''}</span></span>
      <span class="pr" data-upret="${esc(p.cod)}">${ron(p.pret)} <small>lei${p.unitate === 'zi' ? ' / zi' : p.unitate === 'ora' ? ' / oră' : ''}</small></span>
    </label>`;

  const combo = (c) => `<div class="combo" data-combo="${esc(c.cod)}" role="button" tabindex="0">
      <h4>${esc(c.nume)}</h4><div class="sub">${esc(c.subtitlu || '')}</div>
      <div class="pr">${ron(c.pret)} lei${c.conditii?.separat ? `<s>${ron(c.conditii.separat)}</s>` : ''}</div>
    </div>`;

  return `<section class="pachete" id="pachete"><div class="wrap">
  <p class="eyebrow rv">Pachetul potrivit</p>
  <h2 class="h2 rv" style="--d:.08s">Cum am lucra împreună.</h2>
  <div class="cfg-top rv" style="--d:.14s">
    <p class="lead">Alege un pachet lunar sau construiește-ți unul din module. Orice bifezi, pagina calculează pe loc și îți explică ce se întâmplă. De tot ce apare în numele tău mă ocup eu, după regulile pe care le stabilim la început.</p>
    <div><div class="toggle" id="toggle-plata"><button type="button" class="on" data-plata="lunar">Lunar</button><button type="button" data-plata="anual">Anual <small>−${red}%</small></button></div></div>
  </div>
  <p class="blocat${bl.expirat ? ' exp' : ''} rv" style="--d:.18s">${blocatTxt}</p>
  <div class="tiers4" id="tiers">${lunare.map(tier).join('')}</div>
  ${starturi}
  <div class="cfg-grid">
    <div class="cfg-left">
      <div class="panel rv" style="--d:.1s" id="panel-module">
        <h3>Custom: alegi exact ce îți trebuie.</h3>
        <p id="module-lead">Bifează modulele. Peste un pachet lunar, modulele devin extra; fără pachet, construiești un Custom de la ${ron(S.custom_minim_lunar || 990)} lei pe lună, pe cel puțin ${esc(String(S.custom_min_luni || 3))} luni. Raportul lunar e inclus oricum.</p>
        <div class="mods">${M.map(modul).join('')}</div>
      </div>
      ${unice.length ? `<div class="panel rv" style="--d:.14s" id="panel-unice">
        <h3>O singură dată.</h3>
        <p>Servicii plătite o dată. La unele, prețul se scade din abonament; altele vin cu un abonament după ele.</p>
        <div class="mods">${unice.map(unic).join('')}</div>
      </div>` : ''}
      ${combos.length ? `<div class="panel rv" style="--d:.18s" id="panel-combo">
        <h3>Pachetele combinate.</h3>
        <p>Singurele oferte la care plătești mai puțin decât pe serviciile luate separat. Fiecare are deja un pachet lunar în el, așa că nu se adaugă peste altul.</p>
        <div class="combos">${combos.map(combo).join('')}</div>
      </div>` : ''}
    </div>
    <aside class="rezumat rv" style="--d:.2s" id="rezumat" aria-live="polite">
      <p class="eyebrow">Ce ai ales</p>
      <h3 id="rz-titlu">Nimic, deocamdată.</h3>
      <p class="gol" id="rz-gol">Alege un pachet sau bifează module și vezi aici totalul, pe loc.</p>
      <ul id="rz-linii"></ul>
      <div class="tot" id="rz-tot"></div>
      <div class="msg" id="rz-msg"></div>
      <div class="fr" id="rz-fr"></div>
      <a class="btn" href="#vorbim" id="rz-btn"><span>Vreau să vorbim despre asta</span><span class="ar">→</span></a>
    </aside>
  </div>
  <p class="nota" id="cfg-nota">${esc(S.platitor_tva ? 'Prețurile sunt fără TVA; TVA-ul se adaugă pe factură.' : (cat.reguli?.tva_text || 'Preț final, fără TVA de adăugat.'))} Abonamentele se pot opri la finalul perioadei minime, fără penalizări. Bugetul de reclame e separat de abonament și se plătește direct platformelor.</p>
</div></section>`;
}

// JS-ul paginii: motorul de reguli. Se inserează în <script> cu catalogul ca JSON.
export function scriptConfigurator(cat, d) {
  const date = { cat: { pachete: cat.pachete || [], module: cat.module || [], reguli: cat.reguli || {}, setari: cat.setari || {}, blocat: cat.blocat || {}, costuri: cat.costuri_client || {}, lead: cat.lead || null }, rec: d.recomandat || 'crestere', slug: d.slug || '', cu_site: !!d.cu_site };
  return `window.__CFG = ${JSON.stringify(date).replace(/</g, '\\u003c')};
(function(){
  var C = window.__CFG, cat = C.cat, P = {}, M = {}, R = cat.reguli || {}, S = cat.setari || {}, COST = cat.costuri || {}, LEAD = cat.lead || {};
  cat.pachete.forEach(function(p){ P[p.cod] = p; }); cat.module.forEach(function(m){ if (!m.doar_founder_os) M[m.cod] = m; });
  // valul 2 (regulile 21–39): un singur site nou; modulele de site; nivelul de Care; costurile clientului
  var SITE_NOU = ['website', 'signature', 'magazin', 'cinematic', 'magazin_cinematic'];
  var CER_SITE = ['pagina', 'pagina_signature', 'migrare', 'limba', 'limba_signature', 'integrare', 'moment', 'cereri', 'plata_site'];
  var CARE_PRET = M.care ? Number(M.care.pret) : 240, CARE_PLUS = (cat.module.filter(function(m){ return m.cod === 'care_plus'; })[0] || {}).pret || 590, CARE_MAG = (cat.module.filter(function(m){ return m.cod === 'care_magazin'; })[0] || {}).pret || 590;
  function nivelCare(coduri){ var are = function(l){ return coduri.some(function(c){ return l.indexOf(c) >= 0; }); };
    if (are(['magazin', 'magazin_cinematic', 'care_magazin', 'care_magazin_mare'])) return 'care_magazin';
    if (are(['moment', 'cinematic', 'integrare', 'care_plus'])) return 'care_plus';
    if (are(['website', 'signature', 'landing', 'pagina', 'pagina_signature', 'migrare', 'limba', 'limba_signature', 'plata_site', 'refresh', 'care'])) return 'care'; return null; }
  function siteNou(){ for (var i = 0; i < SITE_NOU.length; i++) if (st.unice[SITE_NOU[i]]) return SITE_NOU[i]; return null; }
  function zileDe(x){ return x ? (Date.now() - new Date(x).getTime()) / 86400000 : null; }
  var red = Number(S.anual_reducere_procent || 15), minLunar = Number(S.custom_minim_lunar || 990);
  var ron = function(n){ return Number(n || 0).toLocaleString('ro-RO', { maximumFractionDigits: 0 }); };
  var dataRo = function(x){ return x ? new Date(x).toLocaleDateString('ro-RO', { day: 'numeric', month: 'long' }) : ''; };
  var tpl = function(k, v){ var s = R[k] || ''; Object.keys(v || {}).forEach(function(z){ s = s.split('{' + z + '}').join(v[z]); }); return s; };
  var atr = function(s){ return String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;'); };
  // 18 dec.: cheie nouă, fiindcă selecțiile salvate până acum aveau și pachetul ales din oficiu, pe care omul nu l-a ales
  var KEY = 'sel2:' + C.slug;

  // starea: lunar = cod pachet lunar sau combo; module = {cod: cant}; unice = {cod: cant}; anual
  // La deschidere nu e ales nimic: C.rec (pachetul recomandat) e doar evidențiat în HTML. Rămâne ce a ales omul însuși la o vizită de dinainte.
  var st = { lunar: null, module: {}, unice: {}, anual: false, asteptare: {}, ultimSite: null };
  try { var sv = JSON.parse(localStorage.getItem(KEY) || 'null'); if (sv && typeof sv === 'object') st = Object.assign(st, sv); } catch (e) {}
  if (st.lunar && (!P[st.lunar] || !P[st.lunar].disponibil)) st.lunar = null;
  var msgs = [], pre = [], inRandare = false;
  var say = function(t, rec){ if (t) (inRandare ? msgs : pre).push({ t: t, rec: rec || null }); };

  function pachetLunar(){ var p = st.lunar ? P[st.lunar] : null; if (!p) return null; if (p.categorie === 'combo') { var a = p.conditii && (p.conditii.abonament_dupa || p.conditii.abonament); return a && P[a] ? P[a] : null; } return p; }
  function areCampanie(){ var p = pachetLunar(); return (p && p.module && p.module.campanie > 0) || (st.module.campanie > 0) || !!st.unice.campanie_lansare; }

  // normalizare: dependențe, exclusivități, cantități (regulile 4, 5, 6, 17)
  function normalizeaza(){
    var p = pachetLunar();
    Object.keys(st.module).forEach(function(c){ var m = M[c]; if (!m) { delete st.module[c]; return; } st.module[c] = Math.max(1, Math.min(Number(st.module[c]) || 1, m.cantitate_max || 1)); });
    Object.keys(st.unice).forEach(function(c){ var u = P[c]; if (!u || u.categorie !== 'unic') { delete st.unice[c]; return; } st.unice[c] = Math.max(1, Math.min(Number(st.unice[c]) || 1, 30)); });
    if (st.unice.refresh) { delete st.unice.refresh; } // regula 6: nu se bifează niciodată; apare „inclus”
    // regula 23: un singur site nou pe contract; rămâne cel bifat ultimul
    var siteuri = SITE_NOU.filter(function(c){ return st.unice[c]; });
    if (siteuri.length > 1) { var nou = st.ultimSite && st.unice[st.ultimSite] ? st.ultimSite : siteuri[siteuri.length - 1];
      siteuri.forEach(function(c){ if (c !== nou) { delete st.unice[c]; say(tpl('un_singur_site', { nou: P[nou].nume, vechi: P[c].nume })); } }); }
    // regula 28: pe Signature, paginile și limba sunt cele de Signature (și invers, când Signature pleacă)
    var sig = !!st.unice.signature;
    [['pagina', 'pagina_signature'], ['limba', 'limba_signature']].forEach(function(pr){ var de = sig ? pr[0] : pr[1], la = sig ? pr[1] : pr[0];
      if (st.module[de] && M[la]) { st.module[la] = Math.min(st.module[de], M[la].cantitate_max || 1); delete st.module[de]; if (sig) say(tpl('modul_signature', { modul: M[la].nume })); } });
    // regula 27: modulele de site cer un site găzduit de noi: unul nou din selecție, Refresh-ul inclus (abonament + site existent) sau un site deja la noi
    var areSite = !!siteNou() || (p && C.cu_site) || !!LEAD.site_la_noi;
    if (!areSite) { var cer = CER_SITE.filter(function(c){ return st.module[c] && M[c] && !M[c].lista_asteptare; });
      if (cer.length && P.website && P.website.disponibil) { st.unice.website = 1; st.ultimSite = 'website'; say(tpl('cere_site_al_nostru', { modul: M[cer[0]].nume, adaugat: P.website.nume })); } }
    cat.module.forEach(function(m){ if (!st.module[m.cod]) return;
      (m.cere || []).forEach(function(dep){ var inPachet = p && p.module && p.module[dep] > 0; if (!inPachet && !st.module[dep] && !(dep === 'campanie' && st.unice.campanie_lansare)) {
        st.module[dep] = 1; say(dep === 'campanie' ? tpl('landing_cere_campanie') : tpl('extra_cere_social')); } });
      (m.exclusiv || []).forEach(function(ex){ if (st.module[ex]) { delete st.module[ex]; say('Am scos „' + (M[ex] ? M[ex].nume : ex) + '”: nu merge împreună cu „' + m.nume + '”.'); } });
    });
    if (st.unice.landing && !areCampanie()) { if (p || Object.keys(st.module).length) { st.module.campanie = 1; } else { st.unice.campanie_lansare = 1; } say(tpl('landing_cere_campanie')); }
  }

  // liniile ofertei (ce ajunge la server) + totaluri (regula 2, 3, 7, 8, 12, 13, 14, 16)
  function calculeaza(){
    var linii = [], lunar = 0, unic = 0, p = pachetLunar(), pl = st.lunar ? P[st.lunar] : null;
    if (pl) {
      linii.push({ tip: 'pachet', cod: pl.cod, nume: pl.nume, cantitate: 1, pret_unitar: Number(pl.pret), recurent: pl.categorie !== 'combo', afis: pl.categorie === 'combo' ? ron(pl.pret) + ' lei o dată' : ron(pl.pret) + ' lei / lună', nota: pl.categorie === 'combo' ? 'apoi ' + (p ? p.nume : '') + ' lunar' : 'cel puțin ' + pl.perioada_minima_luni + ' luni' });
      if (pl.categorie === 'combo') unic += Number(pl.pret); else lunar += Number(pl.pret);
    }
    Object.keys(st.module).forEach(function(c){ var m = M[c], q = st.module[c]; if (!m) return;
      if (m.lista_asteptare) { linii.push({ tip: 'modul', cod: c, nume: m.nume, cantitate: 0, pret_unitar: 0, recurent: false, afis: 'listă de așteptare', nota: m.disponibil_din || '', asteptare: true }); say(tpl('lista_asteptare', { modul: m.nume, din: m.disponibil_din ? (/^(în|din|de la)( |$)/i.test(m.disponibil_din) ? m.disponibil_din : 'din ' + m.disponibil_din) : 'în curând' })); return; }
      var inclus = p && p.module && Number(p.module[c] || 0), extra = q - (inclus || 0);
      if (inclus && extra <= 0) { linii.push({ tip: 'inclus', cod: c, nume: m.nume + (q > 1 ? ' × ' + q : ''), cantitate: q, pret_unitar: 0, recurent: false, afis: 'inclus în ' + p.nume, inclus: true }); return; }
      var rec = m.unitate !== 'o_data', pretM = (p && (c === 'care_plus' || c === 'care_magazin')) ? Math.max(0, Number(m.pret) - CARE_PRET) : Number(m.pret), tot = pretM * extra; // regula 21
      if (m.cantitate_max > 1 && q >= m.cantitate_max && c.indexOf('pagina') === 0) say(tpl('pagini_maxim', { maxim: m.cantitate_max, treapta: c === 'pagina' ? 'Signature' : 'Schiță' })); // regula 28
      linii.push({ tip: 'modul', cod: c, nume: m.nume, cantitate: extra, pret_unitar: pretM, recurent: rec, afis: ron(tot) + (rec ? ' lei / lună' : ' lei o dată'), nota: (p && pretM !== Number(m.pret)) ? 'diferența față de Care-ul inclus' : (inclus ? inclus + ' inclus' + (inclus > 1 ? 'e' : '') + ' în ' + p.nume + ', ' + extra + ' extra' : (extra > 1 ? extra + ' × ' + ron(m.pret) : (p ? 'extra peste ' + p.nume : ''))) });
      if (rec) lunar += tot; else unic += tot;
      if (p && inclus === 0) say(tpl('custom_vs_fix', { modul: m.nume, pachet: p.nume, pret: ron(tot) }));
    });
    var sn = siteNou(), coduri = Object.keys(st.module).concat(Object.keys(st.unice)).concat(pl ? [pl.cod] : []), nivel = nivelCare(coduri);
    Object.keys(st.unice).forEach(function(c){ var u = P[c], q = st.unice[c]; if (!u) return; var tot = Number(u.pret) * q;
      // regula 24: Scale include Website nou, Complete include Signature (deci și Website nou)
      var inclusIn = p && p.conditii && p.conditii.site_inclus && c === sn && (c === 'website' || p.conditii.site_inclus === 'signature') ? p : null;
      if (inclusIn) { linii.push({ tip: 'inclus', cod: c, nume: u.nume, cantitate: 1, pret_unitar: 0, recurent: false, afis: 'inclus în ' + inclusIn.nume, inclus: true }); say(tpl('site_inclus_dispare', { pachet: inclusIn.nume })); return; }
      // regula 25: Signature peste Launch, Growth Year, Foundation, Relaunch sau Scale = diferența de catalog
      if (c === 'signature' && pl) { var up = pl.conditii && pl.conditii.upgrade && pl.conditii.upgrade.signature; if (!up && u.conditii && u.conditii.upgrade_peste) up = u.conditii.upgrade_peste[pl.cod];
        if (up) { linii.push({ tip: 'pachet', cod: 'signature', nume: 'Upgrade la Signature', cantitate: 1, pret_unitar: Number(up), recurent: false, afis: ron(up) + ' lei o dată', nota: 'peste ' + pl.nume + ': diferența de catalog' }); unic += Number(up); say(tpl('upgrade_signature', { peste: pl.nume, diferenta: ron(up) })); return; } }
      linii.push({ tip: 'pachet', cod: c, nume: u.nume, cantitate: q, pret_unitar: Number(u.pret), recurent: false, afis: ron(tot) + ' lei o dată', nota: q > 1 ? q + ' × ' + ron(u.pret) : '' });
      unic += tot;
      if (c === 'website' && nivel === 'care') say(p ? tpl('website_plus_abonament') : tpl('website_singur'));
    });
    // regula 25, „urci fără pierdere”: Website nou publicat în ultimele 6 luni (sau de la lansarea Signature) se scade integral din Signature sau Magazin
    if ((sn === 'signature' || sn === 'magazin') && LEAD.website_publicat_la && P.website && !(p && p.conditii && p.conditii.site_inclus)) {
      var luni = Number(S.urci_fara_pierdere_luni || 6), deLa = Math.max(new Date(LEAD.website_publicat_la).getTime(), S.signature_lansat_la ? new Date(S.signature_lansat_la).getTime() : 0);
      if (Date.now() < deLa + luni * 30.44 * 86400000) { linii.push({ tip: 'credit', cod: 'website', nume: 'Credit Website nou', cantitate: 1, pret_unitar: -Number(P.website.pret), recurent: false, afis: '−' + ron(P.website.pret) + ' lei', nota: 'urci fără pierdere', credit: true }); unic -= Number(P.website.pret); say(tpl('urci_fara_pierdere', { nou: P[sn].nume, diferenta: ron(Math.max(0, unic)) })); }
    }
    // regula 32: Auditul plătit în ultimele 30 de zile se scade integral, din orice serviciu
    if (LEAD.audit_platit_la && P.audit && !st.unice.audit && (unic > 0 || lunar > 0) && zileDe(LEAD.audit_platit_la) <= Number(S.audit_credit_zile || 30)) {
      linii.push({ tip: 'credit', cod: 'audit', nume: 'Credit Audit', cantitate: 1, pret_unitar: -Number(P.audit.pret), recurent: false, afis: '−' + ron(P.audit.pret) + ' lei', nota: 'plătit pe ' + new Date(LEAD.audit_platit_la).toLocaleDateString('ro-RO'), credit: true }); unic -= Number(P.audit.pret);
      say(tpl('credite_noi', { sursa: P.audit.nume, data: new Date(LEAD.audit_platit_la).toLocaleDateString('ro-RO'), suma: ron(P.audit.pret), tinta: 'prima factură' }));
    }
    if (p && C.cu_site && !sn) linii.push({ tip: 'inclus', cod: 'refresh', nume: 'Website Refresh', cantitate: 1, pret_unitar: 0, recurent: false, afis: 'gratuit la semnare', inclus: true });
    // regulile 21–22: un singur Care pe site, al piesei celei mai complexe
    if (nivel === 'care_plus' || nivel === 'care_magazin') { var nivelPret = nivel === 'care_plus' ? Number(CARE_PLUS) : Number(CARE_MAG), nume = nivel === 'care_plus' ? 'Care Plus' : 'Care Magazin', dif = Math.max(0, nivelPret - CARE_PRET);
      if (p) { if (!st.module.care_plus && !st.module.care_magazin) { linii.push({ tip: 'modul', cod: nivel, nume: nume, cantitate: 1, pret_unitar: dif, recurent: true, afis: ron(dif) + ' lei / lună', nota: 'diferența față de Care-ul inclus' }); lunar += dif; }
        say(tpl('care_nivel_abonament', { treapta: (M.integrare || {}).nume || 'treapta aleasă', nivel: nume, diferenta: ron(dif) })); }
      else if (!st.module.care_plus && !st.module.care_magazin) { linii.push({ tip: 'conditie', cod: nivel + '_publicare', nume: nume + ' de la publicare', afis: ron(nivelPret) + ' lei / lună', cond: true, nota: nivel === 'care_magazin' ? 'minimum 3 luni' : '' }); say(tpl('care_fara_abonament', { pret: ron(nivelPret) })); }
    } else if (nivel === 'care' && sn && !p) { // regula 22: Website nou și Signature fără abonament au Care 3 luni inclus, apoi 190
      linii.push({ tip: 'conditie', cod: 'care_luna_4', nume: 'Care din luna 4', afis: ron(CARE_PRET) + ' lei / lună', cond: true, nota: 'primele 3 luni incluse' }); if (sn !== 'website') say(tpl('care_fara_abonament', { pret: ron(CARE_PRET) }));
    }
    // regula 29: costurile clientului, pe linii „plătite de tine”, în afara totalului
    var costMin = 0, costMax = 0;
    coduri.filter(function(c, i, a){ return c !== 'landing' && COST[c] && a.indexOf(c) === i; }).sort().forEach(function(c){ linii.push({ tip: 'conditie', cod: 'cost_' + c, nume: 'Plătit de tine, separat', afis: COST[c].min_an || COST[c].max_an ? ron(COST[c].min_an) + ' până la ' + ron(COST[c].max_an) + ' lei / an' : 'la cost', cond: true, nota: COST[c].text }); costMin += Number(COST[c].min_an || 0); costMax += Number(COST[c].max_an || 0); });
    var buget = areCampanie() || (pl && pl.conditii && pl.conditii.buget_reclame);
    if (buget) { linii.push({ tip: 'conditie', cod: 'buget_reclame', nume: 'Buget de reclame, al tău', afis: 'min. ' + ron(S.buget_reclame_min || 1500) + ' lei / lună', cond: true }); say(tpl('buget_reclame')); }
    // regula 3: Custom ≥ pachet care îl include
    var recom = null;
    if (!pl && Object.keys(st.module).length) {
      var cand = cat.pachete.filter(function(x){ return x.categorie === 'lunar' && x.disponibil && x.module; }).sort(function(a, b){ return a.pret - b.pret; });
      for (var i = 0; i < cand.length; i++) { var x = cand[i], ok = true; Object.keys(st.module).forEach(function(c){ if (M[c] && M[c].lista_asteptare) return; if (!(Number(x.module[c] || 0) >= st.module[c])) ok = false; });
        if (ok && Number(x.pret) < lunar) { recom = { cod: x.cod, nume: x.nume, economie: lunar - Number(x.pret) }; break; } }
      if (recom) say(tpl('recomanda_pachet', { pachet: recom.nume, economie: ron(recom.economie) }), recom.cod);
    }
    var subMin = !pl && lunar > 0 && lunar < minLunar;
    if (subMin) say(tpl('minim_custom'));
    var anual = st.anual && pl && pl.categorie !== 'combo' && lunar > 0 ? Math.round(lunar * 12 * (100 - red) / 100) : null;
    if (anual) say(tpl('plata_anuala'));
    if (st.anual && unic > 0) say(tpl('anual_doar_lunar')); // regula 30
    var ab = pl ? pl : (lunar > 0 ? P.custom : null);
    // regula 38: „Primul an, tot”: plata o dată + abonamentul (sau Care-ul) pe 12 luni, minus lunile incluse, plus costurile clientului ca interval
    var primulAn = null;
    if (unic > 0 || lunar > 0) { var luniIncl = pl && pl.categorie === 'combo' ? Number((pl.conditii || {}).luni_incluse || 0) : 0, abPret = p ? Number(p.pret) : 0;
      primulAn = unic + (anual ? anual : lunar * 12) + (luniIncl > 0 ? abPret * (12 - luniIncl) : 0); // 18 dec.: cu plata anuală, anul se numără cu reducerea
      if (!p) { if (nivel === 'care' && sn) primulAn += CARE_PRET * 9; else if ((nivel === 'care_plus' || nivel === 'care_magazin') && !st.module.care_plus && !st.module.care_magazin) primulAn += (nivel === 'care_plus' ? Number(CARE_PLUS) : Number(CARE_MAG)) * 12; }
      say(tpl('primul_an', { suma: ron(primulAn), interval: costMax > 0 ? 'între ' + ron(costMin) + ' și ' + ron(costMax) + ' lei pe an' : 'fără alte costuri' })); }
    return { linii: linii, lunar: lunar, unic: unic, anual: anual, subMin: subMin, gol: !linii.filter(function(l){ return !l.cond; }).length, pachet: ab, abonament: p, recom: recom, buget: buget, primulAn: primulAn, costMin: costMin, costMax: costMax, nivel: nivel, siteNou: sn };
  }

  function salveaza(){ try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} }

  function randeaza(){
    inRandare = true; msgs = pre.slice(); pre = []; normalizeaza(); var r = calculeaza(); salveaza(); inRandare = false;
    document.getElementById('pachete').classList.toggle('anual', !!st.anual);
    document.querySelectorAll('[data-plata]').forEach(function(x){ x.classList.toggle('on', (x.getAttribute('data-plata') === 'anual') === !!st.anual); }); // și după o plată anuală salvată
    document.querySelectorAll('[data-tier]').forEach(function(el){ var on = el.getAttribute('data-tier') === st.lunar; el.classList.toggle('sel', on); var b = el.querySelector('[data-alege]'); if (b) { b.classList.toggle('on', on); b.firstElementChild.textContent = on ? 'Ales: ' + P[el.getAttribute('data-tier')].nume : 'Aleg ' + P[el.getAttribute('data-tier')].nume; } });
    document.querySelectorAll('[data-combo]').forEach(function(el){ el.classList.toggle('sel', el.getAttribute('data-combo') === st.lunar); });
    var p = r.abonament;
    cat.module.forEach(function(m){ var row = document.querySelector('[data-mod="' + m.cod + '"]'); if (!row) return; var cb = row.querySelector('input'); cb.checked = !!st.module[m.cod];
      var qv = row.querySelector('[data-qv]'); if (qv) qv.textContent = st.module[m.cod] || 1;
      var inc = p && p.module && Number(p.module[m.cod] || 0), pr = row.querySelector('[data-mpret]');
      if (m.lista_asteptare) { pr.innerHTML = '<small>nu intră în total</small>'; pr.classList.add('inc'); }
      else if (inc) { pr.innerHTML = (m.cantitate_max > 1 ? inc + ' inclus' + (inc > 1 ? 'e' : '') : 'inclus') + ' în ' + p.nume + (m.cantitate_max > inc ? '<br><small>în plus: ' + ron(m.pret) + ' lei' + (m.unitate === 'luna' ? ' / lună' : m.unitate === 'buc' ? ' / buc' : m.unitate === 'ora' ? ' / oră' : '') + '</small>' : ''); pr.classList.add('inc'); }
      else { pr.innerHTML = ron(m.pret) + ' <small>lei ' + (m.unitate === 'luna' ? '/ lună' : m.unitate === 'buc' ? '/ buc' : m.unitate === 'ora' ? '/ oră' : 'o dată') + '</small>'; pr.classList.remove('inc'); }
      var minus = row.querySelector('[data-q="-"]'), plus = row.querySelector('[data-q="+"]'); if (minus) minus.disabled = (st.module[m.cod] || 1) <= 1; if (plus) plus.disabled = (st.module[m.cod] || 1) >= (m.cantitate_max || 1);
    });
    document.querySelectorAll('[data-unic]').forEach(function(row){ var c = row.getAttribute('data-unic'); row.querySelector('input').checked = !!st.unice[c]; });
    // rezumat. „Șterge” doar pe ce a ales omul (pachetul, modulele, serviciile o dată); nu pe ce e inclus în pachet, pe credite sau pe condiții.
    // Cu plata anuală, rândurile lunare arată prețul pe an fără reducere; reducerea e o singură dată, jos.
    var sterge = function(l){ return l.cond || l.credit || l.inclus ? '' : l.tip === 'pachet' && l.cod === st.lunar ? 'lunar' : l.tip === 'modul' && st.module[l.cod] ? 'modul' : l.tip === 'pachet' && st.unice[l.cod] ? 'unic' : ''; };
    var ul = document.getElementById('rz-linii'); ul.innerHTML = r.linii.map(function(l){ var s = sterge(l); return '<li class="' + (l.cond ? 'cond' : l.credit ? 'cred' : '') + '"><span>' + l.nume + (l.nota ? '<small>' + l.nota + '</small>' : '') + '</span><b>' + (r.anual && l.recurent && l.pret_unitar > 0 ? ron(l.pret_unitar * l.cantitate * 12) + ' lei / an' : l.afis) + '</b>' + (s ? '<button type="button" class="sterge" data-sterge="' + s + '" data-cod="' + atr(l.cod) + '" aria-label="' + atr('Șterge ' + l.nume) + '">Șterge</button>' : '') + '</li>'; }).join('');
    document.getElementById('rz-gol').style.display = r.gol ? 'block' : 'none';
    document.getElementById('rz-titlu').textContent = r.gol ? 'Nimic, deocamdată.' : (r.pachet ? r.pachet.nume : 'Servicii o dată') + (r.pachet && r.pachet.cod === 'custom' ? ' · ' + Object.keys(st.module).length + ' module' : '');
    var tot = [];
    // plata anuală (doar partea lunară are reducere, regula 30): suma pe an fără reducere, tăiată, suma plătită și cât economisești, fără „lei / lună”
    if (r.anual) tot.push('<div class="intreg"><span>Fără reducere</span><b><s>' + ron(r.lunar * 12) + ' lei / an</s></b></div>', '<div class="an"><span>Plătit anual</span><b style="font-size:26px">' + ron(r.anual) + ' <small>lei / an</small></b></div>', '<p class="eco">Economisești ' + ron(r.lunar * 12 - r.anual) + ' lei (' + red.toLocaleString('ro-RO') + '%)</p>');
    else if (r.lunar > 0) tot.push('<div><span>Lunar</span><b>' + ron(r.lunar) + ' <small>lei / lună</small></b></div>');
    if (r.unic > 0) tot.push('<div><span>O dată</span><b>' + ron(r.unic) + ' <small>lei</small></b></div>');
    // „Primul an, tot” nu se mai arată când ar repeta suma plătită anual (fără nimic o dată și fără costuri ale tale)
    if (r.primulAn != null && !(r.anual && r.primulAn === r.anual && !(r.costMax > 0))) tot.push('<div class="pa" id="rz-primul-an"><span>Primul an, tot</span><b style="font-size:22px">' + ron(r.primulAn) + ' <small>lei' + (r.costMax > 0 ? ' + ' + ron(r.costMin) + ' până la ' + ron(r.costMax) + ' plătiți de tine' : '') + '</small></b></div>');
    document.getElementById('rz-tot').innerHTML = tot.join('');
    var mb = document.getElementById('rz-msg'); mb.innerHTML = msgs.filter(function(m, i, a){ return a.findIndex(function(z){ return z.t === m.t; }) === i; }).map(function(m){ return '<p' + (m.rec ? ' class="rec" data-rec="' + m.rec + '"' : '') + '>' + m.t + '</p>'; }).join('');
    var fr = [];
    if (r.lunar > 0) fr.push('<b>Garanția de 90 de zile.</b> La pornire scriem în contract ce numărăm (apeluri, formulare, programări) și pragul. Dacă după 90 de zile ești sub prag, îți dau înapoi abonamentul plătit în aceste 90 de zile.');
    if (r.lunar > 0 && !r.subMin && S.prima_luna_fara_risc) fr.push('<b>Prima lună fără risc.</b> Dacă în primele 30 de zile îmi spui că nu continui, minimul de luni se anulează și nu mai datorezi nimic. Ce am făcut în luna 1 rămâne al tău.');
    if (r.pachet && r.pachet.start_din) fr.push(tpl('capacitate', { data: dataRo(r.pachet.start_din) }));
    if (r.anual) fr.push('Prețul rămâne înghețat ' + (S.anual_inghetat_ani || 2) + ' ani.');
    document.getElementById('rz-fr').innerHTML = fr.join('<br><br>'); document.getElementById('rz-fr').style.display = fr.length ? 'block' : 'none';
    var btn = document.getElementById('rz-btn'); var blocat = r.gol || r.subMin; btn.toggleAttribute('disabled', blocat); btn.setAttribute('aria-disabled', blocat ? 'true' : 'false');
    // formularul primește selecția
    var h = document.querySelector('input[name=pachet]'); if (h) h.value = r.gol ? 'Fără selecție' : (r.pachet ? r.pachet.nume : r.linii.filter(function(l){ return l.tip === 'pachet'; }).map(function(l){ return l.nume; }).join(' + '));
    window.__selectie = r.gol ? null : { plata_anual: !!r.anual, linii: r.linii.filter(function(l){ return (l.tip === 'pachet' || l.tip === 'modul') && !l.asteptare && Number(l.cantitate) > 0; }).map(function(l){ return { tip: l.tip, cod: l.cod, cantitate: l.cantitate, pret_unitar: l.pret_unitar, recurent: l.recurent }; }) };
    window.__rezumatText = r.gol ? '' : r.linii.map(function(l){ return l.nume + ': ' + l.afis; }).join('; ') + (r.lunar ? ' · ' + ron(r.lunar) + ' lei/lună' : '') + (r.unic ? ' · ' + ron(r.unic) + ' lei o dată' : '') + (r.anual ? ' · anual ' + ron(r.anual) : '');
  }

  // evenimente
  document.querySelectorAll('[data-alege]').forEach(function(b){ b.addEventListener('click', function(){ var c = b.getAttribute('data-alege'), vechi = st.lunar;
    if (st.lunar === c) { st.lunar = null; } else { if (vechi && P[vechi]) say(P[vechi].categorie === 'combo' ? tpl('combo_vs_lunar', { combo: P[vechi].nume, pachet_inclus: (pachetLunar() || {}).nume || '', nou: P[c].nume }) : tpl('un_singur_lunar', { vechi: P[vechi].nume, nou: P[c].nume })); st.lunar = c; }
    randeaza(); }); });
  document.querySelectorAll('[data-combo]').forEach(function(el){ var go = function(){ var c = el.getAttribute('data-combo'), vechi = st.lunar; if (st.lunar === c) st.lunar = null; else { if (vechi && P[vechi]) say(tpl('combo_vs_lunar', { combo: P[c].nume, pachet_inclus: (P[P[c].conditii && (P[c].conditii.abonament_dupa || P[c].conditii.abonament)] || {}).nume || '', nou: P[c].nume })); st.lunar = c; } randeaza(); }; el.addEventListener('click', go); el.addEventListener('keydown', function(e){ if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } }); });
  document.querySelectorAll('[data-wait]').forEach(function(b){ b.addEventListener('click', function(){ var c = b.getAttribute('data-wait'); var t = document.getElementById('altceva'); if (t) { var s = 'Vreau să fiu anunțat când se deschide ' + P[c].nume + '.'; if (t.value.indexOf(s) < 0) t.value = (t.value ? t.value + '\\n' : '') + s; } b.firstElementChild.textContent = 'Notat. Te anunț eu.'; b.disabled = true; location.hash = '#vorbim'; }); });
  document.querySelectorAll('[data-mcheck]').forEach(function(cb){ cb.addEventListener('change', function(){ var c = cb.getAttribute('data-mcheck'); if (cb.checked) { st.module[c] = st.module[c] || 1; (M[c].exclusiv || []).forEach(function(ex){ if (st.module[ex]) { delete st.module[ex]; say('Am scos „' + (M[ex] ? M[ex].nume : ex) + '”: nu merge împreună cu „' + M[c].nume + '”.'); } }); } else delete st.module[c]; randeaza(); }); });
  document.querySelectorAll('[data-ucheck]').forEach(function(cb){ cb.addEventListener('change', function(){ var c = cb.getAttribute('data-ucheck'); if (cb.checked) { st.unice[c] = 1; if (SITE_NOU.indexOf(c) >= 0) st.ultimSite = c; } else delete st.unice[c]; randeaza(); }); });
  document.querySelectorAll('[data-qm]').forEach(function(b){ b.addEventListener('click', function(e){ e.preventDefault(); var c = b.getAttribute('data-qm'), m = M[c]; st.module[c] = Math.max(1, Math.min((st.module[c] || 1) + (b.getAttribute('data-q') === '+' ? 1 : -1), m.cantitate_max || 1)); randeaza(); }); });
  document.querySelectorAll('[data-plata]').forEach(function(b){ b.addEventListener('click', function(){ st.anual = b.getAttribute('data-plata') === 'anual'; document.querySelectorAll('[data-plata]').forEach(function(x){ x.classList.toggle('on', x === b); }); randeaza(); }); });
  document.getElementById('rz-msg').addEventListener('click', function(e){ var t = e.target.closest('[data-rec]'); if (!t) return; st.lunar = t.getAttribute('data-rec'); randeaza(); });
  // „Șterge” din coș: scoate rândul ca debifarea lui (pachetul trece înapoi pe „Aleg …”, modulul se debifează); focusul trece pe rândul următor
  document.getElementById('rz-linii').addEventListener('click', function(e){ var b = e.target.closest('[data-sterge]'); if (!b) return; var c = b.getAttribute('data-cod'), s = b.getAttribute('data-sterge'), i = [].indexOf.call(this.querySelectorAll('[data-sterge]'), b);
    if (s === 'lunar') { if (st.lunar === c) st.lunar = null; } else if (s === 'modul') delete st.module[c]; else delete st.unice[c];
    randeaza();
    var rest = this.querySelectorAll('[data-sterge]'), t = document.getElementById('rz-titlu'); if (rest.length) rest[Math.min(i, rest.length - 1)].focus(); else { t.setAttribute('tabindex', '-1'); t.focus(); } });
  document.getElementById('rz-btn').addEventListener('click', function(e){ if (this.hasAttribute('disabled')) e.preventDefault(); });
  randeaza();
})();`;
}
