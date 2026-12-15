// Pagina de pornire a Mostrei (3 dec. 2026): se deschide la demo.alesign.net/m/<slug>, la fiecare firmă.
// 15 dec. 2026 (cerut de Alexandru): când firma are clip, clipul stă imediat sub titlu, nu pornește singur și poartă eticheta
//   „Alexandru · N sec” (durata adevărată a clipului); butonul „Deschide Mostra” e imediat sub el, ca omul să poată intra direct.
//   Cu clip, prezentarea scrisă dispare (o spune clipul) și rămâne un rând despre ce e în Mostră.
//   „Mostra rămâne deschisă până pe …” apare doar când termenul e fix (d.termen_fix): cât Mostra nu e trimisă, termenul se mută în fiecare noapte.
// Cât firma n-are clip urcat (Founder OS → cardul firmei → „Clipul de demo”), pagina are prezentarea scrisă și butonul Mostrei.
// Zero text generat per firmă: din bază vin doar numele, nota, recenziile și termenul Mostrei.

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const dataRo = (d) => (d ? new Date(d).toLocaleDateString('ro-RO', { day: 'numeric', month: 'long', timeZone: 'Europe/Bucharest' }) : '');
const nr = (v) => (v == null || v === '' ? '' : Number(v).toLocaleString('ro-RO'));
const deR = (n) => { n = Number(n || 0); return n % 100 === 0 || n % 100 >= 20 ? 'de ' : ''; };
// „4,9 stele din 515 recenzii pe Google”, doar când le avem pe amândouă
const nota = (d) => (d.rating && d.nr_recenzii ? `${String(d.rating).replace('.', ',')} stele din ${nr(d.nr_recenzii)} ${deR(d.nr_recenzii)}recenzii pe Google` : '');

// Textele paginii, la un loc: trec prin verificarea de scris (verificari/test-pornire.mjs)
export const TEXTE = {
  titlu: (firma) => `${firma} · de la AleSystem Design`,
  pentru: (firma) => `Pentru ${firma}`,
  h1: (firma) => (firma ? ['Am pregătit ceva pentru ', firma, '.'] : ['Am pregătit ceva pentru ', 'firma ta', '.']),
  // fără clip: mă prezint în scris
  despre: (firma) => `Sunt Alexandru, de la AleSign. Mă ocup de felul în care se văd online firmele locale care lucrează bine: site, fișa Google, postări. Mai jos e ce am pregătit doar pentru ${firma || 'firma ta'}.`,
  // cu clip: eticheta de pe clip și un singur rând sub buton
  clipEticheta: 'Alexandru',
  clipAria: 'Pornește clipul, cu sunet',
  clipEroare: 'Clipul nu pornește pe telefonul ăsta. Scrie-mi și ți-l trimit altfel.',
  subClip: 'În Mostră găsești ce am văzut când te-am căutat ca un client nou și site-ul de probă, făcut pe numele tău.',
  mostraTip: 'Mostra',
  mostraTitlu: (firma) => `Cum ar putea arăta ${firma || 'firma ta'} online`,
  mostraText: 'Ce am găsit când te-am căutat ca un client nou și site-ul de probă, făcut pe numele tău.',
  mostraButon: 'Deschide Mostra',
  valabil: (zi) => `Mostra rămâne deschisă până pe ${zi}.`,
  subsol: 'Întrebări? Răspunde la mesajul meu sau scrie-mi pe Instagram,',
};

const SAGEATA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></svg>';

export function randeazaUsa(d = {}) {
  const firma = String(d.firma || '').trim();
  const T = TEXTE;
  const h1 = T.h1(firma);
  const stele = nota(d);
  // data se scrie doar când termenul e fix; termen_fix === false înseamnă „se mută în fiecare noapte” sau „nu știu”
  const zi = d.termen_fix === false ? '' : dataRo(d.expira_la);
  const mostraUrl = d.mostra_url || '?p=mostra';
  const clip = d.clip && d.clip.url ? d.clip : null;
  return `<!doctype html>
<html lang="ro">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#0A0A0A">
<title>${esc(T.titlu(firma || 'Mostra ta'))}</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;700;800&display=swap">
<style>
  /* aceeași haină ca demo.alesign.net/salut: alb, negru, roșu */
  :root { --bg:#0A0A0A; --s:#141414; --s2:#1A1A1A; --b:#262626; --r:#FF2A2E; --rb:#E0161A; --rb2:#F21E22; --t:#FFFFFF; --d:#A3A3A3; --f:#6B6B6B; }
  * { box-sizing: border-box; }
  html, body { overflow-x: hidden; }
  body { margin: 0; background: var(--bg); color: var(--t); font-family: Inter, -apple-system, 'Segoe UI', Arial, sans-serif; line-height: 1.55; -webkit-font-smoothing: antialiased; }
  .wrap { max-width: 760px; margin: 0 auto; padding: max(28px, env(safe-area-inset-top)) 16px 64px; position: relative; isolation: isolate; }
  .wrap::before { content: ""; position: absolute; top: -80px; right: -60px; width: min(380px, 90vw); height: min(380px, 90vw); z-index: -1; pointer-events: none; background: radial-gradient(circle, rgba(255,42,46,.16), transparent 65%); animation: plutire 10s ease-in-out infinite alternate; }
  @keyframes plutire { from { transform: translate(0,0); } to { transform: translate(-36px, 28px); } }
  .sus { display: flex; justify-content: space-between; align-items: center; gap: 12px; font-size: 11px; font-weight: 700; letter-spacing: .2em; text-transform: uppercase; }
  .marca { display: inline-flex; align-items: center; gap: 10px; color: var(--t); }
  .marca svg { width: 26px; height: 26px; flex: none; display: block; }
  .sus .pt { color: var(--d); text-align: right; overflow-wrap: anywhere; }
  h1 { font-size: clamp(32px, 8vw, 54px); line-height: 1.05; letter-spacing: -.025em; font-weight: 800; margin: 44px 0 14px; overflow-wrap: anywhere; }
  h1 em { font-style: normal; color: var(--r); }
  .linie { width: 72px; height: 2px; background: var(--r); margin: 0 0 18px; transform-origin: left; animation: creste .9s .2s ease both; }
  @keyframes creste { from { transform: scaleX(0); } to { transform: scaleX(1); } }
  .lead { font-size: clamp(17px, 2.4vw, 19px); color: var(--d); margin: 0 0 30px; max-width: 580px; }
  .card { background: var(--s); border: 1px solid var(--b); border-radius: 18px; padding: 18px; margin: 0 0 14px; transition: border-color .3s ease, transform .3s ease; }
  .card:hover { border-color: rgba(255,42,46,.6); }
  .tip { font-size: 11px; font-weight: 700; letter-spacing: .16em; text-transform: uppercase; color: var(--r); margin: 2px 0 6px; }
  .card h2 { font-size: clamp(19px, 2.8vw, 23px); line-height: 1.25; letter-spacing: -.01em; margin: 0 0 6px; font-weight: 800; overflow-wrap: anywhere; }
  .card p { margin: 0 0 14px; color: var(--d); font-size: 15px; }
  .btn { display: inline-flex; align-items: center; justify-content: center; gap: 9px; min-height: 48px; background: var(--rb); color: #fff; font: inherit; font-weight: 800; font-size: 15px; padding: 12px 18px; white-space: nowrap; border: 0; border-radius: 12px; text-decoration: none; cursor: pointer; transition: transform .2s ease, box-shadow .2s ease, background .2s ease; }
  .btn:hover { background: var(--rb2); transform: translateY(-1px); box-shadow: 0 12px 28px -8px rgba(255,42,46,.55); }
  .btn:focus-visible, .ecran:focus-visible { outline: 2px solid #fff; outline-offset: 3px; }
  .btn svg { width: 18px; height: 18px; flex: none; }
  .btn2 { background: #fff; color: #0A0A0A; }
  .btn2:hover { background: #fff; color: var(--rb); box-shadow: 0 12px 28px -10px rgba(255,255,255,.35); }
  /* clipul, imediat sub titlu: primul cadru se vede din prima, cu butonul de pornire peste el; nu pornește singur */
  /* înălțimea e ținută în frâu, ca butonul „Deschide Mostra” să rămână pe primul ecran al telefonului */
  .film { margin: 6px 0 16px; }
  .ecran { position: relative; display: block; height: min(46vh, 420px); aspect-ratio: 9 / 16; max-width: 100%; margin: 0 auto; border-radius: 16px; overflow: hidden; background: #000; border: 1px solid var(--b); padding: 0; cursor: pointer; transition: height .3s ease; }
  .ecran.lat { height: auto; width: 100%; aspect-ratio: 16 / 9; }
  .film.pornit .ecran:not(.lat) { height: min(68vh, 560px); }
  .ecran video { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; background: #000; display: block; }
  .ecran .peste { position: absolute; inset: 0; display: grid; place-items: center; background: linear-gradient(180deg, rgba(10,10,10,.05), rgba(10,10,10,.5)); pointer-events: none; transition: opacity .25s ease; }
  .ecran .rotund { width: 56px; height: 56px; border-radius: 50%; background: var(--rb); display: grid; place-items: center; box-shadow: 0 0 0 0 rgba(255,42,46,.55); animation: puls 2s infinite; }
  .ecran .rotund svg { width: 23px; height: 23px; margin-left: 3px; fill: #fff; }
  @keyframes puls { 0% { box-shadow: 0 0 0 0 rgba(255,42,46,.55); } 100% { box-shadow: 0 0 0 16px rgba(255,42,46,0); } }
  .ecran .eticheta { position: absolute; left: 10px; bottom: 10px; max-width: calc(100% - 20px); background: rgba(10,10,10,.78); color: #fff; font-size: 12.5px; font-weight: 700; line-height: 1.2; padding: 6px 10px; border-radius: 999px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; pointer-events: none; transition: opacity .25s ease; }
  .ecran.merge .peste, .ecran.merge .eticheta { opacity: 0; }
  .eroare { display: none; margin: 0; color: var(--d); font-size: 14px; }
  .film.stricat .ecran { display: none; }
  .film.stricat .eroare { display: block; }
  .intra { margin: 0 0 14px; }
  .intra .btn { width: 100%; min-height: 54px; font-size: 16px; }
  .sub { margin: 0; color: var(--d); font-size: 15px; max-width: 580px; }
  @media (max-width: 479px) { .sus .pt { display: none; } }
  .valabil { color: var(--f); font-size: 13px; margin: 14px 0 0; }
  .jos { margin-top: 36px; padding-top: 16px; border-top: 1px solid var(--b); color: var(--f); font-size: 13px; display: flex; flex-wrap: wrap; justify-content: space-between; gap: 8px 16px; }
  .jos a { color: var(--d); }
  @media (min-width: 640px) {
    .wrap { padding: 48px 24px 80px; }
    .card { padding: 22px; }
    .ecran { height: min(52vh, 480px); margin: 0; }
    .intra .btn { width: auto; min-width: 270px; }
  }
  @media (prefers-reduced-motion: reduce) {
    .wrap::before, .linie, .ecran .rotund { animation: none; }
    .card, .btn, .ecran { transition: none; }
  }
</style>
</head>
<body>
<main class="wrap">
  <div class="sus">
    <span class="marca"><svg viewBox="0 0 56 56" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true"><circle cx="28" cy="28" r="20"/><circle cx="28" cy="28" r="5" fill="currentColor" stroke="none"/><circle cx="42.1" cy="13.9" r="6" fill="#ff2a2e" stroke="none"/></svg>AleSystem Design</span>
    ${firma ? `<span class="pt">${esc(T.pentru(firma))}</span>` : ''}
  </div>

  <h1>${esc(h1[0])}<em>${esc(h1[1])}${esc(h1[2])}</em></h1>
  <div class="linie" aria-hidden="true"></div>
${clip ? `
  <section class="film" id="clip">
    <button type="button" class="ecran" id="ecran" aria-label="${esc(T.clipAria)}">
      <video id="video" playsinline preload="metadata" src="${esc(clip.url)}#t=0.1"></video>
      <span class="peste" aria-hidden="true"><span class="rotund"><svg viewBox="0 0 24 24"><path d="M6 4l14 8-14 8z"/></svg></span></span>
      <span class="eticheta" id="clip-eticheta">${esc(T.clipEticheta)}</span>
    </button>
    <p class="eroare" id="clip-eroare">${esc(T.clipEroare)}</p>
  </section>
  <p class="intra"><a class="btn btn2" href="${esc(mostraUrl)}">${esc(T.mostraButon)}${SAGEATA}</a></p>
  ${stele ? `<div class="tip">${esc(T.mostraTip)} · ${esc(stele)}</div>` : ''}
  <p class="sub">${esc(T.subClip)}</p>
  ${zi ? `<p class="valabil">${esc(T.valabil(zi))}</p>` : ''}
` : `
  <p class="lead">${esc(T.despre(firma))}</p>
  <section class="card">
    <div class="tip">${esc(T.mostraTip)}${stele ? ` · ${esc(stele)}` : ''}</div>
    <h2>${esc(T.mostraTitlu(firma))}</h2>
    <p>${esc(T.mostraText)}</p>
    <a class="btn btn2" href="${esc(mostraUrl)}">${esc(T.mostraButon)}${SAGEATA}</a>
    ${zi ? `<p class="valabil">${esc(T.valabil(zi))}</p>` : ''}
  </section>
`}
  <footer class="jos">
    <span>${esc(T.subsol)} <a href="https://instagram.com/eusuntpav">@eusuntpav</a>. Alex</span>
    <span>AleSign&amp;Co · <a href="https://alesign.net">alesign.net</a></span>
  </footer>
</main>
${clip ? `<script>
  (function () {
    var v = document.getElementById('video'), e = document.getElementById('ecran'), c = document.getElementById('clip'), t = document.getElementById('clip-eticheta');
    if (!v || !e) return;
    function stricat() { if (c) c.classList.add('stricat'); }
    function porneste() {
      if (c) c.classList.add('pornit');
      v.controls = true; v.muted = false;
      var p = v.play();
      if (p && p.catch) p.catch(function () {});
    }
    // clipul pornește doar la apăsare, cu sunet
    e.addEventListener('click', function () { if (v.paused) porneste(); else v.pause(); });
    v.addEventListener('playing', function () { e.classList.add('merge'); });
    v.addEventListener('pause', function () { e.classList.remove('merge'); });
    v.addEventListener('ended', function () { e.classList.remove('merge'); });
    v.addEventListener('error', stricat);
    function masoara() {
      if (masoara.gata || !v.videoWidth) return; masoara.gata = true;
      // clip filmat pe lat: ecranul se așază pe lat, pe toată lățimea
      if (v.videoWidth > v.videoHeight) e.classList.add('lat');
      // cadrul ia forma clipului, ca să nu rămână benzi negre
      if (v.videoHeight) e.style.aspectRatio = v.videoWidth + ' / ' + v.videoHeight;
      // eticheta: „Alexandru · 28 sec”, cu durata adevărată
      var s = Math.round(v.duration || 0);
      if (t && s > 1 && s < 600) t.textContent = t.textContent + ' \\u00b7 ' + (s < 100 ? s + ' sec' : Math.round(s / 60) + ' min');
    }
    v.addEventListener('loadedmetadata', masoara);
    // pagina se poate încărca după ce clipul a apucat să răspundă: prind și ce s-a întâmplat deja
    if (v.error) stricat(); else if (v.readyState >= 1) masoara();
  })();
</script>` : ''}
</body>
</html>`;
}
