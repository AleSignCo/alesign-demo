// Pagina de pornire a Mostrei (3 dec. 2026): se deschide la demo.alesign.net/m/<slug>, la fiecare firmă.
// 15 dec. 2026 (cerut de Alexandru): când firma are clip, clipul stă imediat sub titlu, nu pornește singur și poartă eticheta
//   „Alexandru · N sec” (durata adevărată a clipului); butonul „Deschide Mostra” e imediat sub el, ca omul să poată intra direct.
//   Cu clip, prezentarea scrisă dispare (o spune clipul) și rămâne un rând despre ce e în Mostră.
//   „Mostra rămâne deschisă până pe …” apare doar când termenul e fix (d.termen_fix): cât Mostra nu e trimisă, termenul se mută în fiecare noapte.
// Cât firma n-are clip urcat (Founder OS → cardul firmei → „Clipul de demo”), pagina are prezentarea scrisă și butonul Mostrei.
// Zero text generat per firmă: din bază vin doar numele, nota, recenziile și termenul Mostrei.
// 16 dec. 2026 (designul aprobat de Alexandru): haina nouă stă în lib/mostra-stil.js. Pe ecran mare, textul e în stânga, iar în dreapta e cadrul
//   (clipul firmei sau, fără clip, decorul cu arc și orbită) cu butonul sub el. Textele, clipul și scriptul lui sunt cele de până acum.
//   Fără clip, în arc stă o poză din proiect, aleasă după felul firmei (public/lp/foto); la alt fel de firmă rămâne doar decorul.

import { CSS_INTRARE, PREINCARCA_INTRARE } from './mostra-stil.js';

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

// Poza din arcul de decor (doar la firmele fără clip): una dintre pozele deja folosite în proiect, după felul firmei, ca să o descrie.
// Felul se citește întâi din nume, apoi din nișă. Barbershopurile se recunosc și după „Men's”, „Men”, „Gentlemen”, „Bărbier”;
// „men” se caută ca un cuvânt întreg, ca „Elements” sau „Women” să nu treacă drept barbershop. Alt fel de firmă (restaurant, cabinet) → fără poză:
// în proiect nu e nicio poză care s-o descrie, iar una de salon ar spune altceva despre ea.
const fara = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[\u2019\u2018`]/g, "'");
export function pozaDecor(nisa, firma) {
  const n = fara(firma), f = fara(nisa);
  if (/barber|barbier|frizer|gentlem[ae]n|\bmen(?:'?s)?\b/.test(n) || /barber|frizer/.test(f)) return '/lp/foto/barber-scaune.jpg';
  if (/\bspa\b|masaj|massage|wellness|saun|float/.test(n) || /^(spa|wellness)$/.test(f)) return '/lp/foto/spa-lounge.jpg';
  if (/salon|coafor|coafur|hair|beauty|nail|unghi|manichiur/.test(n) || /^(beauty|salon)$/.test(f)) return '/lp/foto/salon-negru.jpg';
  return '';
}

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
  const poza = clip ? '' : pozaDecor(d.nisa, firma);
  // numele lungi primesc un titlu mai mic, ca butonul să rămână pe primul ecran al telefonului
  const lung = firma.length > 44 ? ' nume-f-lung' : firma.length > 22 ? ' nume-lung' : '';
  // „Pentru <b>Firma</b>”: același text, cu numele scos în evidență
  const pentru = T.pentru(firma), unde = firma ? pentru.lastIndexOf(firma) : -1;
  const pentruHtml = unde < 0 ? esc(pentru) : `${esc(pentru.slice(0, unde))}<b>${esc(firma)}</b>${esc(pentru.slice(unde + firma.length))}`;
  return `<!doctype html>
<html lang="ro">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#101010">
<title>${esc(T.titlu(firma || 'Mostra ta'))}</title>
${PREINCARCA_INTRARE}
<style>${CSS_INTRARE}</style>
</head>
<body class="intrare">
<header class="sus wrap">
  <span class="marca brand"><svg viewBox="0 0 56 56" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true"><circle cx="28" cy="28" r="20"/><circle cx="28" cy="28" r="5" fill="currentColor" stroke="none"/><circle cx="42.1" cy="13.9" r="6" fill="#ff2a2e" stroke="none"/></svg>AleSystem Design</span>
  ${firma ? `<span class="pt">${pentruHtml}</span>` : ''}
</header>
<main class="grila wrap${clip ? ' cu-clip' : ''}${lung}">
  <div class="intro">
    <h1>${esc(h1[0])}<em>${esc(h1[1])}${esc(h1[2])}</em></h1>
${clip ? `    ${stele ? `<div class="tip">${esc(T.mostraTip)} · ${esc(stele)}</div>` : ''}
  </div>
  <div class="cartus">
    <section class="film" id="clip">
      <button type="button" class="ecran" id="ecran" aria-label="${esc(T.clipAria)}">
        <video id="video" playsinline preload="metadata" src="${esc(clip.url)}#t=0.1"></video>
        <span class="peste" aria-hidden="true"><span class="rotund"><svg viewBox="0 0 24 24"><path d="M6 4l14 8-14 8z"/></svg></span></span>
        <span class="eticheta" id="clip-eticheta">${esc(T.clipEticheta)}</span>
      </button>
      <p class="eroare" id="clip-eroare">${esc(T.clipEroare)}</p>
    </section>
    <div class="panou">
      <a class="btn" href="${esc(mostraUrl)}">${esc(T.mostraButon)}${SAGEATA}</a>
      <p class="sub">${esc(T.subClip)}</p>
    </div>
  </div>` : `    <p class="lead">${esc(T.despre(firma))}</p>
    <div class="tip">${esc(T.mostraTip)}${stele ? ` · ${esc(stele)}` : ''}</div>
  </div>
  <div class="cartus">
    <div class="arta" aria-hidden="true"><div class="arc">${poza ? `<img src="${esc(poza)}" alt="" width="960" height="641" decoding="async">` : ''}</div><span class="orbita"></span></div>
    <section class="panou card">
      <h2>${esc(T.mostraTitlu(firma))}</h2>
      <p>${esc(T.mostraText)}</p>
      <a class="btn" href="${esc(mostraUrl)}">${esc(T.mostraButon)}${SAGEATA}</a>
    </section>
  </div>`}
</main>
<footer class="jos wrap">
  <span>${esc(T.subsol)} <a href="https://instagram.com/eusuntpav">@eusuntpav</a>. Alex</span>
  <span>${zi ? `<span class="valabil">${esc(T.valabil(zi))}</span>` : ''}AleSign&amp;Co · <a href="https://alesign.net">alesign.net</a></span>
</footer>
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
