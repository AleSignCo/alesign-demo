// Haina Mostrei (16 dec. 2026): stilurile celor două pagini, /m/<slug> (intrarea) și /m/<slug>?p=mostra (Mostra), plus paginile „a expirat” și „lucrăm deja împreună”.
// E doar prezentare: textele, datele, linkurile, formularul și calculul catalogului rămân în lib/mostra.js, lib/mostra-usa.js și lib/configurator.js.
// Totul stă sub o clasă-rădăcină pusă pe <body>: „intrare” sau „mostra”. Catalogul e stilizat pe clasele și stările pe care le mișcă scriptul lui
// (sel, on, anual, inc, off, wait, cond, cred, rec), fără să-i atingă marcajul.
// Fonturile sunt în public/mostra/ (DM Sans și Playfair Display, cu licențele OFL alături) și se servesc de la /mostra/….

const LATIN_EXT = 'U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF';
const LATIN = 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD';
const fata = (familie, stil, greutate, fisier, plaja) => `@font-face { font-family:'${familie}'; font-style:${stil}; font-weight:${greutate}; font-display:swap; src:url(/mostra/${fisier}.woff2) format('woff2'); unicode-range:${plaja}; }`;

export const CSS_FONTURI = [
  fata('DM Sans', 'normal', '400 800', 'dm-latin-ext', LATIN_EXT),
  fata('DM Sans', 'normal', '400 800', 'dm-latin', LATIN),
  fata('Playfair Display', 'italic', '500 700', 'playfair-i-latin-ext', LATIN_EXT),
  fata('Playfair Display', 'italic', '500 700', 'playfair-i-latin', LATIN),
  fata('Playfair Display', 'normal', '500 800', 'playfair-latin-ext', LATIN_EXT),
  fata('Playfair Display', 'normal', '500 800', 'playfair-latin', LATIN),
].join('\n  ');

// Fonturile de care are nevoie primul ecran, cerute din <head> ca textul să nu sară (diacriticele românești sunt în fișierele „ext”).
const preincarca = (f) => `<link rel="preload" href="/mostra/${f}.woff2" as="font" type="font/woff2" crossorigin>`;
export const PREINCARCA_INTRARE = ['dm-latin', 'dm-latin-ext'].map(preincarca).join('');
export const PREINCARCA_MOSTRA = ['dm-latin', 'dm-latin-ext', 'playfair-latin', 'playfair-latin-ext'].map(preincarca).join('');

// Culorile și literele, aceleași pe toate paginile Mostrei.
const TEMELIE = `
  .intrare, .mostra { --paper:#f5f1e8; --paper-deep:#eae2d4; --ink:#211f1c; --muted:#625c53; --line:#d8cec0; --night:#101010; --panel:#1b1918; --white:#faf6ef; --red:#ff474d; --print:#a42630; --cta:#c51e29;
    --sans:'DM Sans', Arial, sans-serif; --serif:'Playfair Display', Georgia, serif; --mono:ui-monospace, 'SFMono-Regular', Consolas, monospace; --gutter:clamp(24px, 5vw, 85px);
    margin:0; font-family:var(--sans); line-height:1.5; color:var(--ink); -webkit-font-smoothing:antialiased; text-size-adjust:100%; -webkit-text-size-adjust:100%; }
  .intrare *, .intrare *::before, .intrare *::after, .mostra *, .mostra *::before, .mostra *::after { box-sizing:border-box; }
  .intrare :is(h1, h2, p), .mostra :is(h1, h2, h3, h4, p, ul, dl, dt, dd) { margin:0; }
  .mostra ul { padding:0; }
  .intrare a, .mostra a { color:inherit; text-decoration:none; }
  .intrare button, .mostra button { font:inherit; color:inherit; cursor:pointer; }
  .mostra :is(input, textarea) { font:inherit; color:inherit; }
  .intrare :focus-visible, .mostra :focus-visible { outline:2px solid var(--red); outline-offset:3px; }
  .intrare .wrap, .mostra .wrap { width:min(calc(100% - var(--gutter) * 2), 1240px); margin-inline:auto; }
  .intrare .brand, .mostra .brand { display:inline-flex; align-items:center; gap:9px; font-weight:760; font-size:15px; letter-spacing:-.035em; white-space:nowrap; }
  .intrare .brand svg, .mostra .brand svg { width:31px; height:31px; flex:none; display:block; }
  .intrare .btn, .mostra .btn { display:inline-flex; align-items:center; justify-content:space-between; gap:20px; max-width:100%; min-height:48px; background:var(--cta); color:#fff; font-family:var(--sans); font-weight:760; font-size:14px; line-height:1.25;
    border:1px solid transparent; padding:10px 16px; border-radius:3px; cursor:pointer; text-align:left; transition:background .2s, color .2s, border-color .2s; }
  .intrare .btn:hover, .mostra .btn:hover { background:#a91821; }
  .mostra .btn .ar { font-size:18px; line-height:1; flex:none; }
  .mostra .btn.ghost { background:transparent; border-color:currentColor; color:inherit; }
  .mostra .btn.ghost:hover { background:#a4263010; border-color:var(--print); color:var(--print); }
  .mostra .btn[disabled] { opacity:.5; cursor:not-allowed; }
  @keyframes m-intra { from { transform:translateY(13px); opacity:0; } to { transform:none; opacity:1; } }
`;

// ── Intrarea: /m/<slug>, cu sau fără clip, și paginile de stare (expirat, client)
export const CSS_INTRARE = `
  ${CSS_FONTURI}
  ${TEMELIE}
  html:has(body.intrare) { background:#101010; }
  .intrare { color:var(--white); background:radial-gradient(ellipse at 84% 45%, #241719 0, transparent 53%), var(--night); min-height:100vh; min-height:100svh; display:flex; flex-direction:column; overflow-x:clip; }
  .intrare .sus { min-height:78px; border-bottom:1px solid #383130; display:flex; justify-content:space-between; gap:12px; align-items:center; padding-top:env(safe-area-inset-top); }
  .intrare .pt { font:11px/1.4 var(--mono); color:#c6bcb6; text-align:right; overflow-wrap:anywhere; min-width:0; }
  .intrare .pt::before { content:''; display:inline-block; width:6px; height:6px; background:var(--red); border-radius:50%; margin-right:12px; vertical-align:1px; }
  .intrare .pt b { color:var(--white); font-weight:600; }
  .intrare .grila { flex:1; display:grid; grid-template-columns:1.08fr .92fr; gap:clamp(28px, 6vw, 100px); align-items:center; padding-block:clamp(46px, 8vh, 110px); }
  .intrare .intro { min-width:0; animation:m-intra .65s both; }
  .intrare h1 { font-size:clamp(58px, 7.15vw, 113px); line-height:.95; font-weight:735; letter-spacing:-.083em; text-wrap:balance; overflow-wrap:anywhere; }
  .intrare h1 em { color:var(--red); font-style:normal; display:block; }
  .intrare .nume-lung h1 { font-size:clamp(46px, 5.4vw, 86px); }
  .intrare .nume-f-lung h1 { font-size:clamp(36px, 3.9vw, 62px); letter-spacing:-.06em; line-height:1; }
  .intrare .lead { font-size:clamp(15px, 1.55vw, 19px); max-width:49ch; margin-top:28px; color:#c5bdb4; }
  .intrare .tip { border-top:1px solid #413633; padding-top:13px; margin-top:34px; width:fit-content; max-width:100%; font:11px/1.5 var(--mono); color:#bcb0a8; }
  .intrare .tip::before { content:''; display:inline-block; width:4px; height:4px; background:var(--red); border-radius:50%; margin-right:13px; vertical-align:2px; }
  .intrare .cartus { min-width:0; position:relative; animation:m-intra .65s .1s both; }

  /* cadrul de decor: grilă, arc cu poză și orbită (firmele fără clip) */
  .intrare .arta { height:clamp(210px, 30vw, 390px); position:relative; border:1px solid #4b3837; overflow:hidden; display:grid; place-items:center;
    background-color:#171414; background-image:radial-gradient(ellipse at center, #51272970, transparent 70%), linear-gradient(#5c383535 1px, transparent 1px), linear-gradient(90deg, #5c383535 1px, transparent 1px); background-size:100% 100%, 32px 32px, 32px 32px; }
  .intrare .arta::before, .intrare .arta::after, .intrare .film::before, .intrare .film::after { content:'+'; position:absolute; top:8px; left:13px; color:#c88980; font:16px/1 var(--mono); z-index:3; pointer-events:none; }
  .intrare .arta::after, .intrare .film::after { inset:auto 13px 8px auto; }
  .intrare .arc { height:91%; aspect-ratio:.82; overflow:hidden; border-radius:50% 50% 3px 3px; border:1px solid #ab605a; box-shadow:0 10px 70px #0009; z-index:1; background:radial-gradient(ellipse at 50% 30%, #4a2a2b, #1c1616 70%); }
  .intrare .arc img { display:block; width:100%; height:100%; object-fit:cover; object-position:center 48%; filter:grayscale(1) sepia(.24) brightness(.82); }
  .intrare .orbita { position:absolute; border:1px solid #ff625e77; width:85%; height:50%; border-radius:50%; rotate:-20deg; z-index:2; pointer-events:none; }
  .intrare .orbita::after { content:''; position:absolute; right:13%; top:7%; width:10px; height:10px; background:var(--red); border-radius:50%; box-shadow:0 0 20px var(--red); }

  /* clipul firmei, în același cadru: nu pornește singur; primul cadru se vede din prima, cu butonul de pornire peste el */
  .intrare .film { position:relative; border:1px solid #4b3837; display:grid; place-items:center; padding:16px;
    background-color:#171414; background-image:radial-gradient(ellipse at center, #51272970, transparent 70%), linear-gradient(#5c383535 1px, transparent 1px), linear-gradient(90deg, #5c383535 1px, transparent 1px); background-size:100% 100%, 32px 32px, 32px 32px; }
  .intrare .ecran { position:relative; display:block; height:clamp(230px, 48vh, 460px); aspect-ratio:9 / 16; max-width:100%; margin:0 auto; border-radius:4px; overflow:hidden; background:#000; border:1px solid #ab605a; padding:0; cursor:pointer; box-shadow:0 10px 70px #0009; z-index:1; transition:height .3s ease; }
  .intrare .ecran.lat { height:auto; width:100%; aspect-ratio:16 / 9; }
  .intrare .film.pornit .ecran:not(.lat) { height:min(68vh, 560px); }
  .intrare .ecran video { position:absolute; inset:0; width:100%; height:100%; object-fit:contain; background:#000; display:block; }
  .intrare .ecran .peste { position:absolute; inset:0; display:grid; place-items:center; background:linear-gradient(180deg, rgba(16,16,16,.05), rgba(16,16,16,.5)); pointer-events:none; transition:opacity .25s ease; }
  .intrare .ecran .rotund { width:56px; height:56px; border-radius:50%; background:var(--red); display:grid; place-items:center; box-shadow:0 0 0 0 rgba(255,71,77,.55); animation:m-puls 2s infinite; }
  .intrare .ecran .rotund svg { width:23px; height:23px; margin-left:3px; fill:#170b0a; }
  @keyframes m-puls { 0% { box-shadow:0 0 0 0 rgba(255,71,77,.55); } 100% { box-shadow:0 0 0 16px rgba(255,71,77,0); } }
  .intrare .ecran .eticheta { position:absolute; left:8px; bottom:8px; max-width:calc(100% - 16px); background:rgba(16,16,16,.8); color:var(--white); font:600 11px/1.2 var(--mono); padding:6px 8px; border-radius:2px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; pointer-events:none; transition:opacity .25s ease; }
  .intrare .ecran.merge .peste, .intrare .ecran.merge .eticheta { opacity:0; }
  .intrare .eroare { display:none; color:#c6bab2; font-size:14px; max-width:34ch; text-align:center; position:relative; z-index:1; }
  .intrare .film.stricat .ecran { display:none; }
  .intrare .film.stricat .eroare { display:block; }
  .intrare .film.stricat, .intrare .cu-clip .film.stricat { padding:30px 36px; }

  .intrare .panou { padding:23px 24px 24px; background:#1d1818; border:1px solid #4b3837; border-top:0; }
  .intrare .panou h2 { font:600 clamp(22px, 2.4vw, 37px)/1.08 var(--serif); letter-spacing:-.035em; overflow-wrap:anywhere; }
  .intrare .panou p { color:#c6bab2; margin-top:10px; font-size:14px; max-width:45ch; }
  .intrare .panou .btn { margin-top:20px; width:100%; background:var(--red); color:#170b0a; }
  .intrare .panou .btn:hover { background:#ff696b; }
  .intrare .panou .btn svg { width:18px; height:18px; flex:none; }
  .intrare .cu-clip .panou .btn { margin-top:0; }
  .intrare .cu-clip .panou .sub { margin-top:12px; }
  .intrare .jos { padding-block:16px max(25px, env(safe-area-inset-bottom)); border-top:1px solid #383130; display:flex; justify-content:space-between; gap:12px 28px; flex-wrap:wrap; color:#b8aca5; font-size:12px; }
  .intrare .jos a { text-decoration:underline; text-underline-offset:3px; }
  .intrare .jos .valabil::after { content:' · '; }

  /* paginile de stare: Mostra a expirat, firma e deja client */
  .intrare .stare { flex:1; display:flex; flex-direction:column; justify-content:center; align-items:flex-start; padding-block:clamp(56px, 12vh, 120px); animation:m-intra .65s both; }
  .intrare .stare h1 { font-size:clamp(40px, 6vw, 84px); max-width:16ch; }
  .intrare .stare p { margin-top:24px; font-size:clamp(15px, 1.55vw, 19px); max-width:52ch; color:#c5bdb4; }
  .intrare .stare .btn { margin-top:28px; min-width:min(100%, 250px); min-height:52px; background:var(--red); color:#170b0a; font-size:15px; }
  .intrare .stare .btn:hover { background:#ff696b; }

  @media (max-width:900px) { .intrare .grila { gap:25px; } }
  @media (max-width:700px) {
    .intrare { --gutter:22px; }
    .intrare .brand { font-size:13px; } .intrare .brand svg { width:25px; height:25px; }
    .intrare .sus { min-height:55px; } .intrare .pt { font-size:10px; }
    .intrare .grila { display:block; padding-block:35px 26px; }
    .intrare h1 { font-size:clamp(43px, 11.5vw, 77px); max-width:12ch; line-height:.97; }
    .intrare .lead { margin-top:15px; font-size:14px; line-height:1.5; }
    .intrare .tip { margin-top:14px; padding-top:8px; font-size:9px; }
    .intrare .cartus { margin-top:19px; }
    .intrare .arta { height:clamp(65px, 15vh, 120px); }
    .intrare .arc { width:125px; height:150%; aspect-ratio:auto; align-self:start; }
    .intrare .orbita { width:65%; rotate:-11deg; }
    .intrare .panou { padding:12px 15px 15px; }
    .intrare .panou h2 { font-size:23px; max-width:22ch; }
    .intrare .panou p { font-size:12px; margin-top:5px; }
    .intrare .panou .btn { margin-top:10px; }
    .intrare .jos { font-size:10px; padding-block:12px max(20px, env(safe-area-inset-bottom)); }
    /* cu clip: clipul și butonul stau pe primul ecran al telefonului */
    .intrare .grila.cu-clip { padding-top:21px; }
    .intrare .cu-clip h1 { font-size:clamp(34px, 9.6vw, 60px); max-width:none; }
    .intrare .cu-clip .cartus { margin-top:13px; }
    .intrare .cu-clip .film { padding:10px; }
    .intrare .cu-clip .ecran { height:clamp(180px, calc(100svh - var(--ocupat, 372px)), 420px); }
    .intrare .nume-lung h1 { font-size:clamp(31px, 8.6vw, 54px); max-width:none; }
    .intrare .nume-f-lung h1 { font-size:clamp(24px, 6.6vw, 40px); max-width:none; letter-spacing:-.055em; line-height:1.02; }
    .intrare .cu-clip.nume-lung h1 { font-size:clamp(27px, 7.4vw, 46px); }
    .intrare .cu-clip.nume-lung { --ocupat:392px; }
    .intrare .cu-clip.nume-f-lung h1 { font-size:clamp(21px, 5.7vw, 34px); }
    .intrare .cu-clip.nume-f-lung { --ocupat:420px; }
    .intrare .nume-f-lung .lead { margin-top:11px; font-size:13px; }
    .intrare .cu-clip .panou { padding:10px 12px 12px; }
    .intrare .cu-clip .panou .sub { margin-top:9px; }
  }
  @media (max-width:365px) {
    .intrare { --gutter:16px; }
    .intrare h1 { font-size:41px; } .intrare .cu-clip h1 { font-size:33px; }
    .intrare .nume-lung h1 { font-size:30px; } .intrare .cu-clip.nume-lung h1 { font-size:26px; }
    .intrare .nume-f-lung h1 { font-size:23px; } .intrare .cu-clip.nume-f-lung h1 { font-size:20px; }
    .intrare .lead { font-size:13px; }
    .intrare .grila { padding-top:25px; }
    .intrare .arta { height:68px; }
    .intrare .panou h2 { font-size:21px; }
  }
  /* telefoane scunde (sau cu barele browserului la vedere): decorul se strânge, ca butonul să rămână pe primul ecran */
  @media (max-width:700px) and (max-height:700px) {
    .intrare .grila { padding-block:22px 20px; }
    .intrare .arta { height:52px; }
    .intrare .lead { margin-top:11px; }
    .intrare .tip { margin-top:11px; }
    .intrare .cartus { margin-top:14px; }
  }
  @media (prefers-reduced-motion:reduce) { .intrare *, .intrare *::before, .intrare *::after { animation:none !important; transition:none !important; } }
`;

// ── Mostra: /m/<slug>?p=mostra
export const CSS_MOSTRA = `
  ${CSS_FONTURI}
  ${TEMELIE}
  html { scroll-behavior:smooth; scroll-padding-top:95px; }
  html:has(body.mostra) { background:#111010; }
  .mostra { background:var(--paper); overflow-x:clip; }

  /* antet */
  .mostra .top { position:sticky; top:0; z-index:20; background:#171615; color:var(--white); border-bottom:1px solid #4a3d38; }
  .mostra .top .wrap { min-height:64px; display:flex; align-items:center; justify-content:space-between; gap:14px; }
  .mostra .valabil { font:11px/1.5 var(--mono); color:#c7beb4; text-align:right; min-width:0; overflow-wrap:anywhere; }
  .mostra .valabil b { color:var(--white); font-weight:650; }
  .mostra .top::after { content:''; position:absolute; inset:auto 0 -1px; height:2px; background:var(--red); transform-origin:left; transform:scaleX(0); }
  @supports (animation-timeline:scroll()) { .mostra .top::after { animation:m-citire linear both; animation-timeline:scroll(root block); } @keyframes m-citire { to { transform:scaleX(1); } } }

  /* secțiuni și titluri */
  .mostra section > .wrap { padding-block:clamp(55px, 8vw, 115px); }
  .mostra .eyebrow { color:var(--print); font:700 11px/1.45 var(--mono); letter-spacing:.115em; text-transform:uppercase; display:flex; align-items:center; gap:9px; margin-bottom:12px; }
  .mostra .eyebrow::before { content:''; height:1px; width:19px; flex:none; background:currentColor; }
  .mostra :is(h1, h2) { font:600 clamp(42px, 6.3vw, 92px)/.99 var(--serif); letter-spacing:-.066em; text-wrap:balance; overflow-wrap:anywhere; }
  .mostra .h2 { font-size:clamp(38px, 5.35vw, 74px); }
  .mostra .lead { font-size:clamp(16px, 1.6vw, 19px); color:var(--muted); max-width:65ch; margin-top:16px; }
  .mostra h3 { font-weight:700; line-height:1.12; letter-spacing:-.035em; }

  /* scrisoarea și fișa cu cifre */
  .mostra .scrisoare { background:radial-gradient(ellipse at 84% 0%, #e9dccd90, transparent 65%); }
  .mostra .scrisoare.cu-cifre > .wrap { display:grid; grid-template-columns:minmax(0, 1.55fr) minmax(260px, .65fr); column-gap:clamp(36px, 8vw, 126px); align-items:start; }
  .mostra .scrisoare.cu-cifre > .wrap > * { grid-column:1; }
  .mostra .scrisoare.cu-cifre > .wrap > .cifre { grid-column:2; grid-row:1 / span 4; align-self:center; }
  .mostra .scrisoare h1 { max-width:11ch; text-wrap:initial; }
  .mostra .scrisoare .text { margin-top:26px; max-width:61ch; }
  .mostra .scrisoare .text p { margin-top:14px; color:#514941; font-size:clamp(15px, 1.43vw, 18px); line-height:1.64; }
  .mostra .scrisoare .text p:first-child { font-weight:700; color:var(--ink); margin-top:0; }
  .mostra .semn { margin-top:24px; display:flex; flex-direction:column; align-items:flex-start; }
  .mostra .semn .nume { font:600 italic 31px/1.2 var(--serif); color:var(--print); letter-spacing:-.04em; transform:rotate(-4deg); }
  .mostra .semn .rol { font:11px/1.4 var(--mono); color:var(--muted); margin-top:6px; }
  .mostra .cifre { color:var(--white); background:radial-gradient(ellipse at 75% 80%, #46292a 0, transparent 67%), #1c1918; display:flex; flex-wrap:wrap; position:relative; border:1px solid #33231f; padding:19px; box-shadow:8px 8px 0 #dfd2c4; isolation:isolate; margin-top:34px; }
  .mostra .scrisoare.cu-cifre > .wrap > .cifre { margin-top:0; }
  .mostra .cifre::before, .mostra .cifre::after { content:'+'; position:absolute; color:var(--red); font:14px/1 var(--mono); top:5px; left:6px; }
  .mostra .cifre::after { inset:auto 6px 5px auto; }
  .mostra .cifre > div { flex:1 1 40%; padding:16px 12px; min-width:0; }
  .mostra .cifre > div + div:not(.c-site) { border-left:1px solid #4b3936; }
  .mostra .cifre > .c-site { flex-basis:100%; position:relative; min-height:97px; display:flex; flex-direction:column; justify-content:center; }
  .mostra .cifre > div + .c-site { border-top:1px solid #4b3936; }
  .mostra .cifre > .c-site.cu-inel { padding-right:clamp(80px, 9vw, 118px); }
  .mostra .cifre b { font:700 clamp(32px, 4.1vw, 64px)/1 var(--sans); letter-spacing:-.085em; display:block; color:#fff6ed; font-variant-numeric:tabular-nums; }
  .mostra .cifre b small { font-size:.38em; letter-spacing:-.035em; color:#d3c0b3; }
  .mostra .cifre div > span { display:block; font:11px/1.4 var(--mono); margin-top:5px; color:#dbccc2; }
  .mostra .dial { position:absolute; right:9px; top:50%; translate:0 -50%; width:clamp(62px, 7vw, 96px); height:auto; max-height:90%; transform:rotate(-90deg); fill:none; stroke:#59423c; stroke-width:5; }
  .mostra .dial .arc { stroke:var(--red); stroke-linecap:round; }
  .mostra .dial.bun .arc { stroke:#b4c9a1; }
  .mostra .cifre.in .arc { animation:m-inel .9s cubic-bezier(.2, .7, .2, 1) both; }
  @keyframes m-inel { from { stroke-dasharray:0 100; } }

  /* ce am văzut */
  .mostra .observ, .mostra .cum { border-top:1px solid var(--line); }
  .mostra .observ { background:#eee7db; }
  .mostra .obs { margin-top:32px; border-top:1px solid #b4a89a; }
  .mostra .obs article { display:grid; grid-template-columns:clamp(42px, 6vw, 90px) minmax(0, .8fr) minmax(0, 1.2fr); gap:clamp(10px, 3vw, 48px); align-items:start; border-bottom:1px solid #b4a89a; padding:24px 0; }
  .mostra .obs .n { font:600 clamp(34px, 5.7vw, 76px)/.92 var(--serif); letter-spacing:-.08em; color:var(--print); }
  .mostra .obs h3 { font:600 clamp(21px, 2.5vw, 38px)/1.13 var(--serif); letter-spacing:-.045em; max-width:16ch; overflow-wrap:anywhere; }
  .mostra .obs dl { display:grid; grid-template-columns:1fr .82fr; grid-template-rows:auto 1fr; grid-auto-flow:column; column-gap:20px; }
  .mostra .obs dt { font:700 10px/1.4 var(--mono); letter-spacing:.1em; text-transform:uppercase; color:#60574a; padding:2px 0 7px; }
  .mostra .obs dd { font-size:14px; line-height:1.6; color:#4d463e; }
  .mostra .obs dt:nth-of-type(2), .mostra .obs dt:nth-of-type(2) + dd { border-left:1px solid #c9baaa; padding-left:18px; }
  .mostra .obs dd.facem { color:var(--print); font-weight:740; }
  .mostra .obs article:target, .mostra .cifre:target, .mostra .cadru:target { outline:2px solid var(--print); outline-offset:5px; }

  /* site-ul de probă, în ramă de browser */
  .mostra .demo { background:radial-gradient(ellipse at 76% 100%, #352321, transparent 59%), #171615; color:var(--white); }
  .mostra .demo .eyebrow { color:#ff6d70; }
  .mostra .demo .lead { color:#d1c5ba; }
  .mostra .cadru { position:relative; margin-top:30px; background:#100e0e; border:1px solid #6a514b; border-radius:7px; overflow:hidden; box-shadow:0 20px 45px #0b09096e; }
  .mostra .cadru .badge { position:absolute; right:11px; top:9px; font:10px/1.3 var(--mono); padding:6px 8px; border:1px solid #aa5555; background:#35201e; color:#ffd8cf; border-radius:2px; z-index:1; }
  .mostra .bara { min-height:44px; display:flex; align-items:center; gap:6px; padding:8px 12px; font:11px/1.1 var(--mono); color:#beb0a9; border-bottom:1px solid #4a3834; }
  .mostra .bara i { width:7px; height:7px; border-radius:50%; background:#6b514a; display:block; flex:none; }
  .mostra .bara i:first-child { background:#f35b60; }
  .mostra .bara .url { margin-left:8px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; min-width:0; max-width:calc(100% - 250px); }
  .mostra .demo .ecran { position:relative; width:100%; aspect-ratio:16 / 10; overflow:hidden; background:#2a211d; }
  .mostra .demo .ecran::before { content:'Se încarcă mostra…'; position:absolute; inset:0; display:grid; place-items:center; color:#9a8a80; font:11px/1.4 var(--mono); letter-spacing:.06em; }
  .mostra .demo iframe { position:absolute; top:0; left:0; width:1280px; height:800px; border:0; background:#fff; transform-origin:0 0; transform:scale(var(--s, 1)); pointer-events:none; }
  .mostra .demo .sub { margin-top:19px; display:flex; align-items:center; justify-content:space-between; gap:20px; }
  .mostra .demo .sub p { font-size:14px; color:#d1c5ba; max-width:64ch; }
  .mostra .demo .sub b { color:var(--white); }
  .mostra .demo .sub .btn { white-space:nowrap; background:transparent; border-color:#9d8176; color:var(--white); }
  .mostra .demo .sub .btn:hover { background:#342420; }

  /* pachetele: punctul de pornire, recomandarea și catalogul */
  .mostra .pachete { background:#f8f4ec; }
  .mostra .pachete .de-aici, .mostra .pachete .tot-catalogul { display:none; }
  .mostra .pachete.restrans .de-aici { display:block; }
  .mostra .pachete.restrans .tot-catalogul { display:block; margin-block:18px 0; }
  .mostra .pachete.restrans :is(.cfg-top, .starturi, .cfg-grid, .tier:not(.rec)) { display:none; }
  .mostra .pachete.restrans.doar-pornire .tiers4 { display:none; }
  .mostra .cfg-top { display:flex; justify-content:space-between; gap:18px; align-items:center; margin-top:16px; }
  .mostra .cfg-top .lead { margin:0; }
  .mostra .toggle { display:inline-flex; background:#e7dfd2; border:1px solid #d8cdbf; padding:3px; white-space:nowrap; }
  .mostra .toggle button { min-height:44px; padding:8px 14px; background:none; border:0; font-weight:700; font-size:13px; color:var(--ink); }
  .mostra .toggle button.on { background:#211d1a; color:#fff; }
  .mostra .toggle small { color:inherit; font-size:10px; font-weight:600; margin-left:3px; }
  .mostra .blocat { margin-top:20px; margin-bottom:18px; font:11px/1.5 var(--mono); color:#61584e; }
  .mostra .blocat.exp { color:var(--print); }
  .mostra .pornire { background:#eadfd1; border:1px solid #d9c8b9; border-left:3px solid var(--print); display:flex; justify-content:space-between; align-items:center; gap:18px; padding:clamp(18px, 3vw, 36px); margin-bottom:18px; }
  .mostra .pornire > div:first-child { min-width:0; }
  .mostra .pornire h3 { font:600 clamp(26px, 3.5vw, 44px)/1.04 var(--serif); letter-spacing:-.05em; }
  .mostra .pornire p:not(.eyebrow):not(.gar) { margin-top:8px; color:var(--muted); max-width:66ch; }
  .mostra .pornire .gar { font:10px/1.5 var(--mono); color:#61584e; margin-top:14px; max-width:78ch; }
  .mostra .pornire .pret { min-width:max-content; text-align:right; display:grid; gap:5px; justify-items:end; }
  .mostra .pornire .pret b { font-weight:780; font-size:clamp(21px, 3.3vw, 39px); letter-spacing:-.055em; line-height:1.05; }
  .mostra .pornire .pret b small { font-size:.55em; letter-spacing:-.02em; }
  .mostra .pornire .pret > span { font:10px/1.4 var(--mono); color:var(--muted); }
  .mostra .pornire .pret .pas { margin-top:7px; }
  .mostra .tiers4 { display:grid; grid-template-columns:repeat(4, minmax(0, 1fr)); border:1px solid var(--line); }
  .mostra .tier { display:flex; flex-direction:column; align-items:flex-start; border-right:1px solid var(--line); min-width:0; padding:clamp(14px, 2vw, 25px); background:#fffaf2; gap:10px; position:relative; }
  .mostra .tier:last-child { border-right:0; }
  .mostra .tier h3 { font-size:clamp(22px, 2.8vw, 42px); overflow-wrap:anywhere; }
  .mostra .tier .min { font-size:13px; color:#6b6156; margin:0 !important; }
  .mostra .tier .p { margin-top:4px; display:flex; flex-direction:column; }
  .mostra .tier .p b { font:750 clamp(28px, 3.7vw, 52px)/.99 var(--sans); letter-spacing:-.075em; font-variant-numeric:tabular-nums; }
  .mostra .tier .p span { font:11px/1.45 var(--mono); margin-top:5px; }
  .mostra .tier .p .an { display:none; }
  .mostra .anual .tier .p .lu { display:none; }
  .mostra .anual .tier .p .an { display:block; }
  .mostra .tier ul { padding:12px 0 0; list-style:none; color:#554b42; font-size:13px; line-height:1.48; border-top:1px solid #c4b6a575; width:100%; display:grid; gap:7px; align-content:start; }
  .mostra .tier li { padding-left:14px; position:relative; }
  .mostra .tier li::before { content:'+'; position:absolute; left:0; color:var(--print); font-weight:800; }
  .mostra .tier .gar { font:10px/1.5 var(--mono); color:#61584e; margin-top:auto; padding-top:12px; }
  .mostra .tier .btn { width:100%; margin-top:2px; }
  .mostra .tier .btn.on { background:var(--print); border-color:var(--print); color:#fff; }
  .mostra .tier .btn.on .ar { transform:rotate(90deg); }
  .mostra .tier .et, .mostra .wl, .mostra .tier .start { font:700 10px/1.45 var(--mono); text-transform:uppercase; letter-spacing:.045em; }
  .mostra .tier .et { color:#ff9b94; background:#45292a; padding:5px 7px; }
  .mostra .wl { color:#775139; }
  .mostra .tier .start { color:var(--print); }
  .mostra .tier.rec { background:radial-gradient(ellipse at 100% 0, #4a2727, transparent 65%), #211b19; color:#fff1e7; }
  .mostra .tier.rec :is(.min, ul, .gar) { color:#ded0c4; }
  .mostra .tier.rec .start { color:#ff9b94; }
  .mostra .tier.rec li::before { color:#ff847b; }
  .mostra .tier.sel:not(.rec), .mostra .combo.sel { outline:2px solid var(--print); outline-offset:-2px; }
  .mostra .tier.rec .btn { background:var(--red); border-color:transparent; color:#201412; }
  .mostra .tier.rec .btn:hover { background:#ff696b; }
  .mostra .tier.rec .btn.ghost { background:transparent; border-color:currentColor; color:inherit; }
  .mostra .pachete.restrans .tiers4 { display:block; border:0; }
  .mostra .pachete.restrans .tier.rec { display:grid; grid-template-columns:minmax(200px, .7fr) minmax(0, 1.3fr); gap:8px 42px; padding:clamp(24px, 4vw, 48px); align-items:start; border:0; grid-template-rows:auto auto auto auto auto 1fr auto; }
  .mostra .restrans .tier.rec > :not(ul):not(.gar) { grid-column:1; }
  .mostra .restrans .tier.rec .et { justify-self:start; }
  .mostra .restrans .tier.rec h3 { font:600 clamp(38px, 5vw, 72px)/.95 var(--serif); letter-spacing:-.05em; }
  .mostra .restrans .tier.rec ul { grid-column:2; grid-row:1 / 7; border:0; padding-top:2px; grid-template-columns:1fr 1fr; gap:10px 15px; }
  .mostra .restrans .tier.rec .gar { grid-column:2; grid-row:7; margin-top:0; align-self:end; }
  .mostra .restrans .tier.rec .btn { grid-row:7; margin-top:6px; max-width:250px; align-self:end; }
  .mostra .restrans .tier.rec .p { margin:9px 0 5px; }
  .mostra .tot-catalogul .btn { width:100%; border-color:#af9e8d; padding-inline:18px; background:#eee4d8; color:var(--ink); }
  .mostra .tot-catalogul .btn:hover { background:#e6d9ca; border-color:var(--print); color:var(--ink); }
  .mostra .starturi { margin-top:14px; color:var(--muted); font-size:13px; line-height:1.6; }
  .mostra .starturi b { color:var(--ink); font-weight:700; }
  .mostra .starturi a, .mostra .prog a, .mostra .multumesc a { text-decoration:underline; color:var(--print); text-underline-offset:3px; font-weight:700; }
  .mostra .cfg-grid { margin-top:28px; display:grid; grid-template-columns:minmax(0, 1.6fr) minmax(250px, .75fr); gap:18px; align-items:start; }
  .mostra .cfg-left { display:grid; gap:15px; min-width:0; }
  .mostra .panel, .mostra .rezumat { border:1px solid var(--line); background:#fffaf2; padding:clamp(16px, 3vw, 28px); min-width:0; }
  .mostra .panel h3, .mostra .rezumat h3 { font:600 clamp(23px, 3vw, 36px)/1.08 var(--serif); letter-spacing:-.05em; }
  .mostra .panel > p { font-size:14px; color:var(--muted); margin-top:8px; max-width:70ch; }
  .mostra .mods { margin-top:14px; border-top:1px solid var(--line); }
  .mostra .mod { display:grid; grid-template-columns:19px minmax(0, 1fr) auto; gap:9px 11px; align-items:start; border-bottom:1px solid var(--line); padding:11px 0; cursor:pointer; font-size:14px; }
  .mostra .mod.off { background:#f5f0e8; padding-inline:7px; }
  .mostra .mod input, .mostra .acord input { width:17px; height:17px; accent-color:var(--print); margin:3px 0 0; flex:none; cursor:pointer; }
  .mostra .mod .t { display:grid; min-width:0; }
  .mostra .mod .t b { font-weight:700; line-height:1.3; }
  .mostra .mod .t span:not(.wl) { color:var(--muted); font-size:12px; }
  .mostra .mod .t .wl { margin-top:3px; }
  .mostra .mod .pr, .mostra .combo .pr { font-weight:740; color:var(--print); text-align:right; }
  .mostra .mod .pr { white-space:nowrap; }
  .mostra .mod .pr small { display:block; color:var(--muted); font-weight:500; }
  .mostra .mod .pr.inc { color:var(--muted); font-weight:500; font-size:13px; white-space:normal; max-width:17ch; }
  .mostra .mod .q { grid-column:3; display:flex; align-items:center; justify-content:flex-end; gap:7px; }
  .mostra .mod .q button { display:grid; place-items:center; width:36px; height:36px; border:1px solid var(--line); background:#fffdf8; font-weight:750; padding:0; }
  .mostra .mod .q button:disabled { opacity:.35; cursor:default; }
  .mostra .mod .q i { font:normal 11px/1 var(--mono); min-width:18px; text-align:center; }
  .mostra .combos { display:grid; grid-template-columns:repeat(3, minmax(0, 1fr)); gap:8px; margin-top:17px; }
  .mostra .combo { border:1px solid var(--line); padding:12px; cursor:pointer; min-width:0; background:#fffdf8; }
  .mostra .combo h4 { font:600 22px/1.1 var(--serif); letter-spacing:-.04em; }
  .mostra .combo .sub { font-size:12px; color:var(--muted); margin-block:5px 9px; }
  .mostra .combo .pr { text-align:left; font-size:14px; }
  .mostra .combo s { color:var(--muted); font-size:10px; font-weight:500; margin-left:5px; }
  .mostra .rezumat { position:sticky; top:78px; }
  .mostra .rezumat .eyebrow { margin-bottom:8px; }
  .mostra .rezumat .gol { font-size:14px; color:var(--muted); margin-top:8px; }
  .mostra .rezumat ul { list-style:none; display:grid; gap:8px; margin-top:12px; font-size:13px; }
  .mostra .rezumat li { display:flex; justify-content:space-between; gap:14px; border-bottom:1px dashed #cfc2b3; padding-bottom:8px; color:#4d463e; }
  .mostra .rezumat li b { font-weight:700; color:var(--ink); white-space:nowrap; }
  .mostra .rezumat li small { display:block; color:var(--muted); font-size:12px; }
  .mostra .rezumat li.cond { color:var(--muted); }
  .mostra .rezumat li.cred b { color:#2f6b47; }
  .mostra .rezumat .tot { display:grid; gap:6px; margin-top:10px; }
  .mostra .rezumat .tot div { display:flex; justify-content:space-between; align-items:baseline; gap:12px; }
  .mostra .rezumat .tot b { font:800 22px/1.05 var(--sans); letter-spacing:-.04em; color:var(--print); text-align:right; }
  .mostra .rezumat .tot b small { font-size:.55em; letter-spacing:0; color:var(--muted); font-weight:500; }
  .mostra .rezumat .tot span { font:10px/1.4 var(--mono); text-transform:uppercase; letter-spacing:.06em; color:var(--muted); }
  .mostra .rezumat .tot .an b { color:#2f6b47; }
  .mostra .rezumat .tot .pa { border-top:1px dashed #cfc2b3; padding-top:8px; margin-top:4px; }
  .mostra .rezumat .msg { display:grid; gap:8px; margin-top:14px; }
  .mostra .rezumat .msg p { font-size:13px; color:#4d463e; padding-left:14px; position:relative; }
  .mostra .rezumat .msg p::before { content:''; position:absolute; left:0; top:8px; width:5px; height:5px; border-radius:50%; background:var(--print); }
  .mostra .rezumat .msg p.rec { color:#2f6b47; cursor:pointer; text-decoration:underline; text-underline-offset:3px; }
  .mostra .rezumat .fr { margin-top:14px; font-size:12px; color:var(--muted); }
  .mostra .rezumat .fr:not(:empty) { padding-top:12px; border-top:1px solid var(--line); }
  .mostra .rezumat .fr b { color:var(--ink); font-weight:700; }
  .mostra .rezumat .btn { width:100%; margin-top:14px; }
  /* 18 dec.: „Șterge” sub prețul rândului ales; cu plata anuală, suma fără reducere tăiată și cât economisești */
  .mostra .rezumat li:has(> .sterge) { display:grid; grid-template-columns:minmax(0, 1fr) auto; gap:0 14px; align-items:start; }
  .mostra .rezumat li:has(> .sterge) > span { grid-row:span 2; }
  .mostra .rezumat .sterge { grid-column:2; justify-self:end; min-height:28px; padding:0 0 0 12px; background:none; border:0; font:700 10px/1.2 var(--mono); letter-spacing:.08em; text-transform:uppercase; color:var(--print); text-decoration:underline; text-underline-offset:3px; }
  .mostra .rezumat .sterge:hover { color:var(--ink); }
  .mostra .rezumat .tot .intreg b { font-size:15px; font-weight:600; color:var(--muted); }
  .mostra .rezumat .tot .eco { font-size:13px; font-weight:700; color:#2f6b47; text-align:right; }
  .mostra .nota { margin-top:18px; font-size:12px; color:var(--muted); }

  /* cum mergem mai departe */
  .mostra .cum { background:#eee7db; }
  .mostra .pasi { margin-top:32px; display:grid; grid-template-columns:repeat(3, minmax(0, 1fr)); border-top:1px solid #afa091; border-bottom:1px solid #afa091; counter-reset:p; }
  .mostra .pasi > div { border-right:1px solid #ccbeaf; padding:20px clamp(10px, 2.5vw, 26px) 24px; }
  .mostra .pasi > div:last-child { border-right:0; }
  .mostra .pasi > div:first-child { padding-left:0; }
  .mostra .pasi > div::before { counter-increment:p; content:'0' counter(p); display:block; font:600 35px/1 var(--serif); color:var(--print); margin-bottom:12px; letter-spacing:-.08em; }
  .mostra .pasi h3 { font:600 clamp(22px, 2.5vw, 33px)/1.1 var(--serif); letter-spacing:-.04em; }
  .mostra .pasi p { font-size:14px; margin-top:9px; color:var(--muted); }

  /* invitația și formularul */
  .mostra .invitatie { background:radial-gradient(ellipse at 36% 15%, #392622, transparent 56%), #1b1716; color:var(--white); }
  .mostra .invitatie .eyebrow { color:#ff7b7d; }
  .mostra .invit { display:grid; grid-template-columns:minmax(0, .83fr) minmax(0, 1fr); gap:clamp(24px, 6vw, 95px); align-items:start; }
  .mostra .invit > div { min-width:0; }
  .mostra .invit .text > p:not(.eyebrow) { margin-top:17px; font-size:16px; color:#d7c8bc; max-width:49ch; }
  .mostra .ales { border-top:1px solid #634741; margin-top:25px; padding-top:13px; display:grid; gap:4px; }
  .mostra .ales b { font:700 10px/1.3 var(--mono); text-transform:uppercase; letter-spacing:.1em; color:#ff8b88; }
  .mostra .ales span { font-size:14px; color:#e1d0c2; }
  .mostra #cerere, .mostra .multumesc { background:#f8f1e7; color:var(--ink); padding:clamp(18px, 3vw, 34px); border:1px solid #d6c0ae; }
  .mostra .f { display:grid; gap:6px; margin-bottom:14px; min-width:0; }
  .mostra .f > label { font-size:13px; font-weight:750; }
  .mostra .f :is(input:not([type=radio]), textarea) { width:100%; background:#fffaf2; border:1px solid #c9b9a8; padding:10px; min-height:44px; border-radius:2px; font-size:16px; }
  .mostra .f :is(input:not([type=radio]), textarea):focus { border-color:var(--ink); outline:2px solid var(--print); outline-offset:1px; }
  .mostra .f textarea { resize:vertical; }
  .mostra .row { display:grid; grid-template-columns:1fr 1fr; gap:12px; }
  .mostra .seg { display:flex; gap:3px; flex-wrap:wrap; position:relative; }
  .mostra .seg input { position:absolute; opacity:0; width:1px; height:1px; pointer-events:none; }
  .mostra .seg label { display:flex; align-items:center; padding:6px 10px; min-height:44px; border:1px solid #cabbab; font-size:12px; font-weight:500; cursor:pointer; background:#fffaf2; }
  .mostra .seg input:checked + label { background:#27211e; color:var(--white); border-color:#27211e; }
  .mostra .seg input:focus-visible + label { outline:2px solid var(--print); outline-offset:2px; }
  .mostra .acord { display:flex; align-items:flex-start; gap:8px; font-size:12px; color:#5a5149; cursor:pointer; }
  .mostra .invit form .btn { width:100%; margin-top:16px; }
  .mostra .eroare { display:none; color:var(--print); font-size:13px; font-weight:600; margin-top:12px; }
  .mostra .prog { margin-top:12px; font-size:12px; color:#5a5149; }
  .mostra .multumesc { display:none; }
  .mostra form.trimis { display:none; }
  .mostra form.trimis + .multumesc { display:block; }
  .mostra .multumesc h3 { font:600 clamp(26px, 3vw, 38px)/1.08 var(--serif); letter-spacing:-.05em; }
  .mostra .multumesc > p { margin-top:10px; font-size:15px; color:#4d463e; }

  /* prelungirea și subsolul */
  .mostra .prel { margin-top:28px; padding-top:18px; border-top:1px solid #5a433d; display:flex; align-items:center; justify-content:space-between; gap:15px; }
  .mostra .prel h3 { font-weight:750; font-size:17px; }
  .mostra .prel p { font-size:13px; margin-top:5px; color:#d7c8bc; max-width:62ch; }
  .mostra .prel .btn { color:#f4e9dc; border-color:#a37768; white-space:normal; flex:none; max-width:min(100%, 420px); }
  .mostra .prel .btn:hover { background:#342420; border-color:#d7a08f; color:#fff; }
  .mostra .prel.gata h3 { color:#b4c9a1; }
  .mostra footer { background:#111010; color:#bdb0a7; font-size:12px; }
  .mostra footer .wrap { padding-block:20px max(20px, env(safe-area-inset-bottom)); display:flex; align-items:center; gap:10px 28px; flex-wrap:wrap; }
  .mostra footer .as { display:flex; align-items:center; gap:5px; color:#f1e7dc; }
  .mostra footer .as svg { width:23px; height:23px; flex:none; }
  .mostra footer a { text-decoration:underline; text-underline-offset:3px; }

  /* mișcare scurtă: o intrare discretă; inelul se desenează o singură dată, când fișa ajunge pe ecran */
  .mostra .rv { opacity:0; transform:translateY(8px); transition:opacity .45s ease, transform .45s ease; transition-delay:min(var(--d, 0s), .18s); }
  .mostra .rv.in { opacity:1; transform:none; }

  @media (max-width:1080px) {
    .mostra .tiers4 { grid-template-columns:repeat(2, minmax(0, 1fr)); }
    .mostra .tier:nth-child(2n) { border-right:0; }
    .mostra .tier:nth-child(-n+2) { border-bottom:1px solid var(--line); }
  }
  @media (max-width:900px) {
    .mostra .scrisoare.cu-cifre > .wrap { column-gap:30px; grid-template-columns:minmax(0, 1.1fr) minmax(220px, .72fr); }
    .mostra .row { grid-template-columns:1fr; gap:0; }
    .mostra .invit { gap:24px; }
    .mostra .cfg-grid { grid-template-columns:1fr; }
    .mostra .rezumat { position:static; }
  }
  @media (max-width:880px) {
    /* aceeași trecere ca până acum: sub 880 px, site-ul de probă se vede la lățime de telefon */
    .mostra .demo .ecran { aspect-ratio:4 / 5; }
    .mostra .demo iframe { width:390px; height:844px; }
  }
  @media (max-width:700px) {
    .mostra { --gutter:22px; }
    .mostra section > .wrap { padding-block:52px; }
    .mostra .top .wrap { min-height:58px; }
    .mostra .brand { font-size:13px; } .mostra .brand svg { width:25px; height:25px; }
    .mostra .valabil { font-size:9px; max-width:23ch; display:-webkit-box; -webkit-box-orient:vertical; -webkit-line-clamp:4; overflow:hidden; }
    .mostra .scrisoare.cu-cifre > .wrap { display:block; }
    .mostra .scrisoare h1 { max-width:14ch; }
    .mostra .scrisoare .text { margin-top:19px; }
    .mostra .scrisoare .text p { margin-top:12px; }
    .mostra .semn { margin-top:18px; }
    .mostra .cifre, .mostra .scrisoare.cu-cifre > .wrap > .cifre { width:100%; padding:9px; box-shadow:5px 5px 0 #dfd2c4; margin-top:26px; }
    .mostra .cifre > div { padding:13px 10px; }
    .mostra .cifre > .c-site { min-height:74px; }
    .mostra .cifre > .c-site.cu-inel { padding-right:80px; }
    .mostra .cifre b { font-size:37px; }
    .mostra .cifre div > span { font-size:10px; }
    .mostra .dial { width:61px; }
    .mostra .obs { margin-top:20px; }
    .mostra .obs article { grid-template-columns:33px minmax(0, 1fr); gap:11px 12px; padding-block:17px; }
    .mostra .obs h3 { max-width:none; }
    .mostra .obs dl { grid-column:2; grid-template-columns:1fr; grid-template-rows:none; grid-auto-flow:row; }
    .mostra .obs dt:nth-of-type(2), .mostra .obs dt:nth-of-type(2) + dd { border-left:0; padding-left:0; }
    .mostra .obs dt { padding-bottom:3px; }
    .mostra .obs dt:nth-of-type(2) { padding-top:11px; }
    .mostra .obs dd { font-size:13px; }
    .mostra .cadru { margin-top:21px; display:grid; }
    .mostra .cadru .badge { position:static; display:block; border:0; border-bottom:1px solid #4a3834; border-radius:0; text-align:center; padding:5px; }
    .mostra .bara { grid-row:1; min-height:32px; font-size:9px; }
    .mostra .bara .url { max-width:none; }
    .mostra .demo .sub { display:grid; gap:11px; }
    .mostra .demo .sub .btn { width:100%; }
    .mostra .pornire, .mostra .prel { align-items:flex-start; flex-direction:column; }
    .mostra .pornire .pret { text-align:left; justify-items:start; min-width:0; }
    .mostra .cfg-top { display:grid; gap:12px; padding-bottom:12px; }
    .mostra .tiers4 { grid-template-columns:1fr; }
    .mostra .tier, .mostra .tier:nth-child(2n) { border-right:0; border-bottom:1px solid var(--line); }
    .mostra .tier:last-child { border-bottom:0; }
    .mostra .pachete.restrans .tier.rec { display:flex; gap:9px; }
    .mostra .restrans .tier.rec ul { grid-template-columns:1fr; border-top:1px solid #6a4c47; padding-top:12px; }
    .mostra .restrans .tier.rec .gar { margin-top:auto; }
    .mostra .restrans .tier.rec .btn { max-width:none; }
    .mostra .combos, .mostra .invit, .mostra .pasi { grid-template-columns:1fr; }
    .mostra .mod .pr.inc { max-width:13ch; }
    .mostra .rezumat .sterge { min-height:44px; min-width:44px; }
    .mostra .pasi > div, .mostra .pasi > div:first-child { border-right:0; border-bottom:1px solid #ccbeaf; padding:14px 0 17px; display:grid; grid-template-columns:32px minmax(0, 1fr); gap:6px 12px; }
    .mostra .pasi > div:last-child { border-bottom:0; }
    .mostra .pasi > div::before { grid-row:span 2; font-size:29px; margin:0; }
    .mostra .pasi p { margin:0; }
    .mostra .prel .btn { width:100%; max-width:none; }
  }
  @media (max-width:365px) {
    .mostra { --gutter:16px; }
    .mostra :is(h1, h2) { font-size:38px; }
    .mostra .h2 { font-size:36px; }
    .mostra .cifre b { font-size:32px; }
    .mostra .tier .btn { gap:6px; }
    .mostra .seg label { padding-inline:7px; }
  }
  @media (prefers-reduced-motion:reduce) {
    html { scroll-behavior:auto; }
    .mostra *, .mostra *::before, .mostra *::after { animation:none !important; transition:none !important; }
    .mostra .rv { opacity:1; transform:none; }
    .mostra .semn .nume { transform:rotate(-4deg); }
  }
`;
