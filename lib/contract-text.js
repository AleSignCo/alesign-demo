// Contractul de prestări servicii AleSign&Co · v3 (13.10.2026): linii multiple, totaluri separate, credite, tranșe, buget de reclame, plată anuală,
// indexare, prima lună fără risc, plus pachetul juridic (decizia 6 din v5.1): termenii de îndeplinire pe serviciu, statutul Clientului (firmă sau
// consumator, cu dreptul de retragere), licența transferabilă, găzduirea aleasă, exportul, DPA (Anexa 2), garanțiile, plafonul de răspundere, SLA.
// Un singur text, folosit de pagina /c/<slug> (HTML) și de PDF. Variabilele vin din contracte + setari (contract_date). Scris după lege, fără avocat (decizia lui Alex, 13 oct.).

const nr = (v) => Number(v || 0).toLocaleString('ro-RO', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
const dataRo = (d) => (d ? new Date(d).toLocaleDateString('ro-RO', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Bucharest' }) : '');
const gol = (v, alt = '[de completat]') => (v && String(v).trim() ? String(v).trim() : alt);

// Liniile contractului (din contracte.linii). Contractele vechi (fără linii) primesc o singură linie din pachet_nume + pret.
export function linii(d) {
  const L = Array.isArray(d.linii) && d.linii.length ? d.linii : [{ tip: 'pachet', cod: d.pachet_cod, nume: d.pachet_nume, cantitate: 1, pret_unitar: Number(d.pret || 0), recurent: d.tip === 'abonament', total: Number(d.pret || 0) }];
  return L.map((l) => {
    const cant = Number(l.cantitate || 1), pu = Number(l.pret_unitar || 0), total = l.total != null ? Number(l.total) : pu * cant;
    const unit = l.unitate === 'zi' ? 'zi' : l.unitate === 'ora' ? 'oră' : l.unitate === 'buc' ? 'buc' : null;
    let afis;
    if (l.tip === 'conditie') afis = l.cod === 'care_luna_4' ? `${nr(pu)} lei / lună, din luna 4` : l.cod === 'care_plus_publicare' || l.cod === 'care_magazin_publicare' ? `${nr(pu)} lei / lună, de la publicare` : String(l.cod || '').startsWith('cost_') ? `plătit de Client, separat: ${l.nota || ''}` : l.nota || '';
    else if (l.tip === 'inclus') afis = 'inclus, 0 lei';
    else if (l.tip === 'asteptare') afis = 'listă de așteptare, 0 lei';
    else if (l.tip === 'credit') afis = `${nr(total)} lei, o dată`;
    else afis = `${cant > 1 ? `${cant} ${unit || 'buc'} × ${nr(pu)} = ` : ''}${nr(total)} lei${l.recurent ? ' / lună' : ', o dată'}`;
    return { ...l, cantitate: cant, pret_unitar: pu, total, afis };
  });
}

export function totaluri(d) {
  const L = linii(d);
  const lunar = d.total_lunar != null ? Number(d.total_lunar) : L.filter((l) => l.recurent && ['pachet', 'modul', 'custom'].includes(l.tip)).reduce((s, l) => s + l.total, 0);
  const unic = d.total_unic != null ? Number(d.total_unic) : L.filter((l) => !l.recurent && ['pachet', 'modul', 'custom', 'credit'].includes(l.tip)).reduce((s, l) => s + l.total, 0);
  const anual = d.plata_anual && d.total_anual ? Number(d.total_anual) : null;
  const platitor = String((d.prestator || {}).platitor_tva) === 'true';
  const tva = platitor ? Number(d.tva_procent || 21) : 0;
  const cuTva = (p) => (platitor ? Math.round(p * (1 + tva / 100) * 100) / 100 : p);
  // v5.1 (regula 31): partea plătită o dată se plătește pe tranșe, după total; activ doar cu setarea transe_active = true (o validează Alexandru)
  const T = transeDin(d, L, unic);
  const unicAcum = T[0].suma;
  // prima plată: anual → total anual + o dată (sau prima tranșă); lunar → prima lună + o dată (sau prima tranșă); unic → o dată (sau prima tranșă)
  const prima = (anual != null ? anual : lunar) + unicAcum;
  return { linii: L, lunar, unic, anual, platitor, tva, prima, transe: T, unicAcum, primaCuTva: cuTva(prima), lunarCuTva: cuTva(lunar), unicCuTva: cuTva(unic), unicAcumCuTva: cuTva(unicAcum), anualCuTva: anual != null ? cuTva(anual) : null };
}

// „Primul an, tot” (regula 38): plata o dată + abonamentul pe 12 luni (minus lunile incluse într-un combo) sau Care-ul site-ului pe lunile neincluse
export function primulAnDin(d, t, careL4, careP) {
  if (!(t.unic > 0 || t.lunar > 0)) return null;
  const combo = t.linii.find((l) => l.tip === 'pachet' && l.nota && /după lunile incluse/.test(l.nota));
  const abon = t.lunar > 0 || !!combo;
  let suma = t.unic + t.lunar * 12;
  if (combo) { const luni = Number(d.luni_incluse || 3), abPret = Number(d.abonament_pret || 0); if (abPret > 0) suma += abPret * (12 - luni); }
  if (!abon) { if (careP) suma += Number(careP.pret_unitar || 0) * 12; else if (careL4) suma += Number(careL4.pret_unitar || 0) * 9; }
  return Math.round(suma * 100) / 100;
}

// Tranșele (Bot Website v5.1, „Plata pe porți”; pragul coborât la 1.900 pe 16 nov. 2026, hotărârea din facturi-ce-mai-trebuie.md):
// sub 1.900 integral; 1.900–19.999 50 / 50 (semnare, aprobarea site-ului);
// de la 20.000 40 / 30 / 30 (semnare, alegerea direcției, aprobarea site-ului); combo-urile 50 / 50, a doua la aprobare sau în ziua 30;
// Growth Year și plata anuală, integral. Fără setarea transe_active = true, totul rămâne integral, ca azi.
export const PRAG_TRANSE = 1900; // sub el, două facturi și două reamintiri nu merită: plata e integrală
export function transeDin(d, L, unic) {
  const integral = [{ procent: 100, suma: unic, cand: 'la semnare', poarta: null }];
  if (String(d.transe_active) !== 'true' || !(unic >= PRAG_TRANSE) || d.plata_anual) return integral;
  const coduri = (L || []).filter((l) => l.tip === 'pachet').map((l) => l.cod);
  // doar contractele cu un produs de site (Bot Website v5.1); restul catalogului rămâne cum era
  const SITE = ['website', 'refresh', 'signature', 'schita', 'cinematic', 'magazin', 'magazin_cinematic', 'reparatii', 'lansare', 'relansare', 'relaunch_signature'];
  const SITE_MODULE = ['pagina', 'migrare', 'limba', 'pagina_signature', 'limba_signature', 'integrare', 'moment'];
  const areSite = coduri.some((c) => SITE.includes(c)) || (L || []).some((l) => l.tip === 'modul' && SITE_MODULE.includes(l.cod));
  if (!areSite || coduri.includes('an_crestere')) return integral;
  // pragurile și procentele se iau pe prețul proiectului; creditele (Schița, Website nou, Audit) se scad din prima tranșă („Plata pe porți”)
  const brut = (L || []).filter((l) => !l.recurent && ['pachet', 'modul', 'custom'].includes(l.tip)).reduce((s, l) => s + Number(l.total || 0), 0);
  const credit = Math.max(0, brut - unic);
  const combo = (Array.isArray(d.combo_coduri) ? d.combo_coduri : ['lansare', 'relansare', 'relaunch_signature']).some((c) => c !== 'an_crestere' && coduri.includes(c));
  const atelier = coduri.some((c) => ['cinematic', 'magazin_cinematic'].includes(c));
  const parti = combo ? [[50, 'la semnare', null], [50, 'când Clientul aprobă site-ul sau în ziua 30 de la semnare, oricare vine mai întâi', 'C']]
    : brut < 20000 ? [[50, 'la semnare', null], [50, 'când Clientul aprobă site-ul', 'C']]
    : [[40, 'la semnare', null], [30, atelier ? 'când Clientul aprobă textele' : 'când Clientul alege direcția', atelier ? 'B' : 'A'], [30, 'când Clientul aprobă site-ul', 'C']];
  const T = parti.map(([procent, cand, poarta]) => ({ procent, suma: Math.round(brut * procent / 100), cand, poarta, ...(combo && poarta === 'C' ? { zi30: true } : {}) }));
  T[T.length - 1].suma = Math.round((brut - T.slice(0, -1).reduce((s, x) => s + x.suma, 0)) * 100) / 100;
  if (credit > 0) {
    let rest = credit;
    for (const x of T) { const scad = Math.min(rest, x.suma); x.suma -= scad; rest -= scad; if (scad > 0) x.credit = scad; if (!rest) break; }
  }
  const out = T.filter((x) => x.suma > 0);
  if (out.length < 2 || out[0].poarta) return integral;
  // coada (regula 35): startul la peste 10 zile lucrătoare de la semnare → rezervarea locului, 10 % din preț, la semnare, scăzută din tranșa 1,
  // iar tranșa 1 se plătește cu 10 zile lucrătoare înainte de start; la Atelier, rezervarea e chiar Schița (creditul ei)
  const start = d.start_la ? new Date(String(d.start_la).slice(0, 10) + 'T00:00:00Z') : null;
  const semnare = new Date(String(d.semnat_la || d.creat_la || new Date().toISOString()).slice(0, 10) + 'T00:00:00Z');
  if (start && zileLucratoareIntre(semnare, start) > 10 && !(atelier && credit > 0)) {
    const rez = Math.round(brut * 10 / 100);
    if (out[0].suma > rez) {
      out[0].suma -= rez; out[0].rezervare_scazuta = rez;
      const zi = inapoiZileLucratoare(start, 10);
      out[0].cand = `pe ${dataRo(zi)}, cu 10 zile lucrătoare înainte de data de start`; out[0].data = zi.toISOString().slice(0, 10);
      out.unshift({ procent: 10, suma: rez, cand: 'la semnare', poarta: null, rezervare: true });
    }
  }
  return out;
}

// planul tranșelor, pentru baza de date (transe_plan, SQL 57): sumele fără TVA + procentul de TVA, poarta, data fixă sau ziua 30
export function planTranse(d) {
  const T = totaluri(d);
  if (!T.transe || T.transe.length < 2) return [];
  return T.transe.map((x) => ({ procent: x.procent, suma: x.suma, tva_procent: T.platitor ? T.tva : 0, cand: x.cand, poarta: x.poarta || null, data: x.data || null, zi30: !!x.zi30, rezervare: !!x.rezervare, credit: x.credit || null }));
}

// zilele libere legale din România (Codul muncii, art. 139), ca public.zi_libera din baza de date (174, 29 nov. 2026):
// 1–2 ian., 6–7 ian., 24 ian., Vinerea Mare, prima și a doua zi de Paști și de Rusalii (după Paștele ortodox), 1 mai, 1 iunie, 15 aug., 30 nov., 1 dec., 25–26 dec.
export function ziLibera(d) {
  const y = d.getUTCFullYear(), md = (d.getUTCMonth() + 1) * 100 + d.getUTCDate();
  if ([101, 102, 106, 107, 124, 501, 601, 815, 1130, 1201, 1225, 1226].includes(md)) return true;
  const a = y % 4, b = y % 7, c = y % 19, x = (19 * c + 15) % 30, e = (2 * a + 4 * b - x + 34) % 7; // Paștele ortodox: Meeus, iulian + 13 zile
  const p = Date.UTC(y, Math.floor((x + e + 114) / 31) - 1, ((x + e + 114) % 31) + 1 + 13);
  return [-2, 0, 1, 49, 50].includes(Math.round((Date.UTC(y, d.getUTCMonth(), d.getUTCDate()) - p) / 864e5));
}

// zilele lucrătoare (luni–vineri, fără sărbătorile legale, ca public.zile_lucratoare din baza de date) între două date, fără prima
export function zileLucratoareIntre(a, b) {
  let n = 0; const d = new Date(a.getTime());
  while (d < b) { d.setUTCDate(d.getUTCDate() + 1); const z = d.getUTCDay(); if (z !== 0 && z !== 6 && !ziLibera(d)) n++; }
  return n;
}
export function inapoiZileLucratoare(b, n) {
  const d = new Date(b.getTime()); let k = 0;
  while (k < n) { d.setUTCDate(d.getUTCDate() - 1); const z = d.getUTCDay(); if (z !== 0 && z !== 6 && !ziLibera(d)) k++; }
  return d;
}

// Compatibil cu codul vechi (stripe.js, contract.js): „prețul” = prima plată.
export function pret(d) {
  const t = totaluri(d);
  const per = d.tip === 'abonament' ? (t.anual != null ? 'an' : 'lună') : 'o dată';
  const baza = d.tip === 'abonament' ? (t.anual != null ? t.anual : t.lunar) : t.unic;
  return { baza, tva: t.tva, total: t.primaCuTva, platitor: t.platitor, per, prima: t.prima,
    text: t.platitor ? `${nr(baza)} lei + TVA ${t.tva}% / ${per}` : `${nr(baza)} lei / ${per} (neplătitor de TVA)` };
}

// ——— Pachetul juridic (decizia 6 din v5.1; Alex, 13 oct.: fără avocat, dar totul legal) ———
// Termenii de îndeplinire pe serviciu (Bot Website v5.1, „Cum se livrează”). Termenul curge de la data de start și se mută cu zilele
// în care AleSign așteaptă materiale, accese sau asset-uri de la Client (articolul 5).
export const SERVICII = {
  audit: { termen: '3 zile lucrătoare', runde: null, separat: null },
  seo_pornire: { termen: '7 zile lucrătoare de la primirea informațiilor despre firmă', runde: '1 rundă', separat: null }, // 22 nov. 2026: SEO de pornire (harta căutărilor)
  reparatii: { termen: '7 zile lucrătoare de la primirea accesului de administrare și a backup-ului confirmat', runde: 'fără runde de design; raport „înainte / după”', separat: null },
  landing: { termen: '3 zile lucrătoare', runde: '1 rundă', separat: 'bugetul de reclame (minimum 1.500 lei / lună), plătit de Client direct platformelor' },
  refresh: { termen: '7 zile lucrătoare', runde: '1 rundă de design; faptele (prețuri, program, contact) se schimbă oricând', separat: 'domeniul, pe numele Clientului' },
  website: { termen: '10 zile lucrătoare', runde: '1 rundă de design; faptele (prețuri, program, contact) se schimbă oricând', separat: 'domeniul, pe numele Clientului; aplicația de programări, dacă o folosește' },
  pagina: { termen: '2 zile lucrătoare în plus la termenul site-ului; 3 zile lucrătoare pe un site deja publicat', runde: '1 rundă', separat: null },
  pagina_signature: { termen: '2 zile lucrătoare în plus la termenul site-ului; 5 zile lucrătoare pe un site deja publicat', runde: '1 rundă', separat: null },
  migrare: { termen: '5 zile lucrătoare în plus la termenul site-ului', runde: '1 rundă', separat: null },
  limba: { termen: '5 zile lucrătoare în plus la termenul site-ului', runde: '1 rundă', separat: 'corectura umană a traducerii, la cost, dacă Clientul o vrea' },
  limba_signature: { termen: '7 zile lucrătoare în plus la termenul site-ului', runde: '1 rundă', separat: 'corectura umană a traducerii, la cost, dacă Clientul o vrea' },
  signature: { termen: '15 zile lucrătoare', fondator: '25 de zile lucrătoare (Client fondator)', runde: '2 runde de design', separat: 'aplicația de programări; fonturile sau pozele stoc premium, la cost, pe numele Clientului' },
  moment: { termen: '10 zile lucrătoare de la primirea asset-ului (fotografie sau model 3D)', runde: '1 rundă', separat: 'asset-ul, la cost' },
  magazin: { termen: '25 de zile lucrătoare de la primirea acceselor', runde: '2 runde de design', separat: 'Shopify, programul de facturare și aplicațiile magazinului (aproximativ 190–510 lei / lună), comisioanele de plată și AWB-urile, pe contul Clientului; producția foto, la cost' },
  integrare: { termen: '10 zile lucrătoare de la primirea acceselor', runde: '1 rundă', separat: 'CRM-ul sau aplicația de programări a Clientului' },
  plata_site: { termen: '7 zile lucrătoare', runde: '1 rundă', separat: 'comisioanele procesatorului de plăți, pe contul Clientului' },
  schita: { termen: '7 zile lucrătoare', runde: '1 rundă', separat: null },
  cinematic: { termen: '25–30 de zile lucrătoare de la primirea asset-urilor, după Schiță', runde: '3 runde de design', separat: 'asset-urile (fotografie, 3D), la cost' },
  magazin_cinematic: { termen: '35–40 de zile lucrătoare de la primirea acceselor și a asset-urilor', runde: '3 runde de design', separat: 'ca la Magazin, plus asset-urile, la cost' },
  cereri: { termen: 'la activare', runde: null, separat: null },
  // 24 nov. 2026 (SQL 105): Logo, Brand kit și Brand (Strategie + Brand kit)
  // 25 nov. 2026 (lansare, S4): logoul generat. Alexandru aprobă setul de 3, Clientul alege unul, poate cere cel mult 2 seturi noi,
  // apoi 2 runde de corecturi din lista stabilită. Marca o depune Clientul la OSIM, pe numele lui.
  logo: { termen: '10 zile lucrătoare', runde: 'un set de 3 propuneri, din care Clientul alege una; cel mult 2 seturi noi, dacă nu alege niciuna; 2 runde de corecturi din lista stabilită (grosimea, spațierea, mărimea semnului, culoarea)', separat: 'înregistrarea mărcii la OSIM, depusă de Client pe numele lui, cu taxele oficiale plătite de el' },
  brand_kit: { termen: '15 zile lucrătoare', runde: '1 rundă pe identitate; la logo, un set de 3 propuneri, cel mult 2 seturi noi și 2 runde de corecturi din lista stabilită', separat: 'licențele comerciale ale fonturilor, dacă e nevoie, la cost, pe numele Clientului; înregistrarea mărcii la OSIM, depusă de Client pe numele lui, cu taxele oficiale plătite de el' },
  // 29 nov. 2026 (hotărârea 4, SQL 170–172): pachetele lucrate de Alexandru, direct cu Clientul
  branding_1la1: { termen: '30 de zile lucrătoare: întâlnirea de pornire în primele 3, Documentul de Strategie în 5, cele două direcții în 10, logoul în 20, fișierele, ghidul și aplicațiile în 27, dosarul pentru OSIM și actul de cesiune în 30', runde: 'alegerea uneia dintre cele două direcții; cel mult 3 runde de corecturi pe logoul desenat pe direcția aleasă', separat: 'numele firmei; aplicațiile peste cele 7 incluse (5 digitale și 2 pe suport fizic, ca fișiere gata de tipar); tiparul și producția; licențele comerciale ale fonturilor, dacă e nevoie, la cost, pe numele Clientului; înregistrarea mărcii la OSIM, depusă de Client pe numele lui, cu taxele oficiale plătite de el' },
  filmare_1la1: { termen: 'pentru fiecare zi de filmare: apelul de pregătire în 2 zile lucrătoare de la plată; planul cu 2 zile lucrătoare înainte de filmare; materialul sortat în 3 zile lucrătoare și 3 clipuri verticale montate, cu subtitrări, în 7 zile lucrătoare de la filmare', runde: 'o rundă de corecturi pe fiecare clip', separat: 'clipurile peste cele 3 incluse, pe ofertă; drumul în afara localității în care lucrează AleSign, la cost' },
  consultanta_1la1: { termen: 'pentru fiecare oră: ședința în cel mult 5 zile lucrătoare de la plată (sau de la ședința de dinainte), la ora stabilită cu Clientul; rezumatul scris în 2 zile lucrătoare de la ședință', runde: null, separat: null },
  brand: { termen: '20 de zile lucrătoare: întâi strategia, apoi brand kitul', runde: '1 rundă pe strategie și 1 pe identitate; la logo, un set de 3 propuneri, cel mult 2 seturi noi și 2 runde de corecturi din lista stabilită', separat: 'licențele comerciale ale fonturilor, dacă e nevoie, la cost, pe numele Clientului; înregistrarea mărcii la OSIM, depusă de Client pe numele lui, cu taxele oficiale plătite de el' },
};
// produsele care construiesc un site găzduit (abonamentele includ Refresh; Foundation și combo-urile includ Website nou)
const SITE_CONSTRUIT = ['website', 'refresh', 'signature', 'cinematic', 'landing', 'lansare', 'relansare', 'relaunch_signature', 'foundation', 'an_crestere'];
const MAGAZIN = ['magazin', 'magazin_cinematic'];
const ATELIER = ['cinematic', 'magazin_cinematic', 'schita'];
const LINIE_VITEZA = ['website', 'refresh', 'signature', 'landing', 'lansare', 'relansare', 'relaunch_signature', 'foundation'];
// 25 nov. 2026 (lansare): logoul generat de codul AleSign (planul din 24 nov., §4 și §7)
//   LOGO_MEREU: serviciul e chiar logoul sau îl conține fără condiție.
//   LOGO_DACA_NU_ARE: logoul se face doar dacă firma n-are logo sau Clientul cere altul; altfel se fac fișierele din logoul lui.
//   LOGO_OSIM: pachetele care includ dosarul pentru OSIM (logoul complet, brand kitul).
//   LOGO_1LA1: Branding 1:1, lucrat de Alexandru, păstrează cesiunea drepturilor de autor (clauza din 107).
const LOGO_MEREU = ['logo', 'brand_kit', 'brand', 'foundation'];
const LOGO_DACA_NU_ARE = ['fundatie', 'website', 'signature', 'relaunch_signature', 'lansare', 'relansare', 'an_crestere', 'prezenta', 'crestere', 'dominare', 'complete'];
const LOGO_OSIM = ['logo', 'brand_kit', 'brand', 'foundation', 'signature', 'relaunch_signature', 'relansare', 'an_crestere', 'dominare', 'complete'];
const LOGO_1LA1 = ['branding_1la1'];

// ce conține contractul: o singură privire pe linii, folosită de toate articolele
// Contractul de Fondator (lista SISTEM, FONDATOR_BF): oferta vine din contract_date → oferta (SQL 108); e „de Fondator” doar când e contractul Fundației
export function fondatorDin(d) {
  const o = d && d.oferta;
  if (!o || o.cod !== 'FONDATOR_BF' || !o.fondator) return null;
  const linii = Array.isArray(d.linii) ? d.linii : [];
  if (!linii.some((l) => l && l.cod === 'fundatie')) return null;
  const f = o.fondator;
  const liv = (f.fundatie && f.fundatie.livrare) || {};
  const ziLuna = (x) => (x ? new Date(x).toLocaleDateString('ro-RO', { day: 'numeric', month: 'long', timeZone: 'Europe/Bucharest' }) : '');
  return {
    prenume: o.prenume || '', persoana: o.persoana || '', firma: o.firma || d.firma || '', domeniu: o.domeniu || '', oras: o.oras || '',
    nr: Number(f.nr || 1), max: Number(f.max_clienti || 3), platiti: Number(f.platiti || 0), luni: Number(f.luni || 12),
    adusProcent: Number(f.adus_procent || 50), anualProcent: Number(f.anual_procent || 20),
    pret: Number((f.fundatie && f.fundatie.pret) || 500), include: (f.fundatie && Array.isArray(f.fundatie.include)) ? f.fundatie.include : [],
    // 29 nov. 2026 (SQL 161): livrarea Fundației se numără de la plată („N zile lucrătoare”); forma veche, cu două date, rămâne citită
    livrare: Number(liv.zile_lucratoare) > 0 ? `în ${Number(liv.zile_lucratoare)} zile lucrătoare de la plată` : liv.de_la && liv.pana_la ? `între ${ziLuna(liv.de_la)} și ${ziLuna(liv.pana_la)} ${new Date(liv.pana_la).getFullYear()}` : '',
    preturi: Array.isArray(f.preturi) ? f.preturi : [],
    linkRecomandare: o.link_recomandare || '', codRecomandare: o.cod_recomandare || '',
  };
}

// Garanția de 90 de zile (13 nov. 2026): există doar dacă pe contract e scris pragul (contracte.garantie = { prag, ce })
export function garantie90(d) {
  const g = d && d.garantie && typeof d.garantie === 'object' ? d.garantie : null;
  const prag = g ? Math.floor(Number(g.prag)) : 0;
  if (!g || !(prag > 0)) return null;
  return { prag, ce: String(g.ce || '').trim() || 'cererile pornite de pe site și măsurate de sistem: apeluri, mesaje pe WhatsApp, emailuri, programări și formulare trimise' };
}

export function profil(d) {
  const t = totaluri(d);
  const cod = (l) => String(l.cod || '');
  const pachete = t.linii.filter((l) => l.tip === 'pachet').map(cod);
  const module = t.linii.filter((l) => l.tip === 'modul').map(cod);
  const toate = [...pachete, ...module];
  const abon = d.tip === 'abonament' || t.lunar > 0;
  const are = (...c) => c.some((x) => toate.includes(x));
  const site = abon || are(...SITE_CONSTRUIT);
  const magazin = are(...MAGAZIN);
  const gazduire = ['alesign', 'client_vercel', 'client_fisiere'].includes(d.gazduire) ? d.gazduire : 'alesign';
  const care = are('care', 'care_plus', 'care_magazin', 'care_magazin_mare') || t.linii.some((l) => l.cod === 'care_luna_4') || (site && gazduire !== 'client_fisiere' && (abon || are('website', 'signature')));
  return {
    t, pachete, module, toate, abon, are, site, magazin, gazduire, care,
    pf: d.client_tip === 'persoana_fizica',
    signature: are('signature', 'relaunch_signature'),
    atelier: are(...ATELIER),
    viteza: are(...LINIE_VITEZA) && gazduire !== 'client_fisiere',
    reparatii: are('reparatii'),
    logo: are(...LOGO_MEREU, ...LOGO_DACA_NU_ARE, ...LOGO_1LA1), // contractul poate avea un logo
    logo1la1: are(...LOGO_1LA1), // 24 nov. 2026 (107): logo desenat de Alexandru, cu cesiunea drepturilor de autor
    logoGenerat: are(...LOGO_MEREU, ...LOGO_DACA_NU_ARE), // 25 nov. 2026: logo generat de codul AleSign
    logoConditionat: are(...LOGO_DACA_NU_ARE) && !are(...LOGO_MEREU), // doar dacă firma n-are logo sau cere altul
    logoOsim: are(...LOGO_OSIM), // dosarul pentru OSIM e inclus
    // 29 nov. 2026 (hotărârea 4): Filmare conținut și Consultanță 1:1; cine are doar ele nu primește pagina de pornire (SQL 172)
    filmare: are('filmare_1la1'), consultanta: are('consultanta_1la1'),
    faraPornire: toate.length > 0 && toate.every((x) => ['filmare_1la1', 'consultanta_1la1'].includes(x)),
    doar1la1Branding: toate.length > 0 && toate.includes('branding_1la1') && toate.every((x) => ['branding_1la1', 'filmare_1la1', 'consultanta_1la1'].includes(x)),
    fondator:!!d.fondator && are('signature', 'relaunch_signature', 'cinematic'),
    carePret: Number(d.care_pret || 240),
  };
}

export function clauze(d) {
  const FO = fondatorDin(d);
  const P = d.prestator || {};
  const C = d.client || {};
  const X = profil(d);
  const { t, abon, pf } = X;
  const min = Number(d.perioada_minima_luni || 0);
  const moduri = Array.isArray(d.plata_moduri) && d.plata_moduri.length ? d.plata_moduri : ['card', 'transfer'];
  const cuCard = moduri.includes('card') && String(d.stripe_activ) === 'true';
  const cum = cuCard ? 'cu cardul (prin Stripe) sau prin transfer bancar în maximum 5 zile lucrătoare de la semnare' : 'prin transfer bancar, în maximum 5 zile lucrătoare de la semnare';
  const idx = Number(d.indexare_procent || 10);
  const ani = Number(d.anual_inghetat_ani || 2);
  const tvaNota = t.platitor ? '' : ` AleSign nu este plătitor de TVA la data semnării${pf ? ', deci prețurile de mai sus sunt finale' : ''}; dacă devine, TVA se adaugă conform legii, cu notificare prealabilă.`;
  const credite = t.linii.filter((l) => l.tip === 'credit');
  const buget = t.linii.find((l) => l.tip === 'conditie' && l.cod === 'buget_reclame');
  const careL4 = t.linii.find((l) => l.tip === 'conditie' && l.cod === 'care_luna_4');
  const asteptare = t.linii.filter((l) => l.tip === 'asteptare');

  // ——— 4. Prețul și plata ———
  const pretP = [];
  if (abon) {
    pretP.push(`Abonamentul costă ${nr(t.lunar)} lei pe lună${t.platitor ? ` plus TVA ${t.tva}%` : ''}${t.unic > 0 ? `, la care se adaugă serviciile plătite o singură dată, în valoare totală de ${nr(t.unic)} lei${t.platitor ? ' plus TVA' : ''}` : t.unic < 0 ? `, din care se scade creditul de ${nr(-t.unic)} lei, o singură dată, pe prima factură` : ''}.${tvaNota}`);
    if (t.anual != null) pretP.push(`Clientul a ales plata anuală: ${nr(t.anual)} lei pe an${t.platitor ? ' plus TVA' : ''}, adică 12 luni cu o reducere de ${nr(Math.round(100 - (t.anual / (t.lunar * 12)) * 100))}% față de plata lunară, plătiți în avans. Prețul abonamentului rămâne neschimbat ${ani} ani de la data activării${d.pret_inghetat_pana ? ` (până pe ${dataRo(d.pret_inghetat_pana)})` : ''}, iar indexarea de la articolul 4.6 nu se aplică în această perioadă.`);
    else pretP.push(`Plata se face în avans, lunar. Prima lună${t.unic > 0 ? (t.transe.length > 1 ? `, împreună cu prima tranșă a serviciilor plătite o dată (${nr(t.unicAcum)} lei),` : ', împreună cu serviciile plătite o dată,') : ''} se plătește ${cum}. Lunile următoare se plătesc la aceeași zi a fiecărei luni${cuCard ? ': automat, dacă s-a ales cardul, sau pe baza facturii, în 5 zile lucrătoare de la emitere, dacă s-a ales transferul' : ', pe baza facturii, în 5 zile lucrătoare de la emitere'}.`);
  } else {
    pretP.push(`Prețul serviciilor este de ${nr(t.unic)} lei${t.platitor ? ` plus TVA ${t.tva}%` : ''}, plătit o singură dată.${tvaNota}`);
    if (t.transe.length > 1) pretP.push(`Plata se face în ${t.transe.length} tranșe: ${t.transe.map((x, i) => `${i + 1}) ${nr(x.suma)} lei ${x.rezervare ? `la semnare, ca rezervare a locului (10% din preț)` : `${x.cand} (${x.procent}% din preț${x.rezervare_scazuta ? ', minus rezervarea' : ''}${x.credit ? `, minus creditul de ${nr(x.credit)} lei` : ''})`}`).join('; ')}. Prima tranșă se plătește ${cum}.`);
    else pretP.push(`Plata se face integral, ${cum}.${d.start_la ? '' : ' Lucrul începe în ziua în care plata este confirmată.'}`);
  }
  if (t.transe.length > 1) {
    pretP.push(`Fiecare tranșă următoare se cere pe email, cu link de plată, în ziua în care se ajunge la momentul ei, și se plătește în 5 zile lucrătoare. Site-ul se publică pe domeniul Clientului doar după plata integrală.`);
    pretP.push(pf
      ? `Dacă Clientul oprește proiectul după termenul de retragere (articolul 15), plătește doar etapele începute; tranșele plătite pentru etapele neîncepute i se restituie în bani, în 14 zile, sau, dacă preferă, devin credit pe orice serviciu AleSign, valabil 6 luni. Clientul primește tot ce a aprobat până atunci: brief-ul și direcțiile, în PDF, și textele aprobate.`
      : `Clientul poate opri proiectul oricând, printr-un email (denunțare unilaterală, articolul 1276 din Codul civil; părțile convin ca dreptul să poată fi exercitat și după începerea lucrului). Prețul opririi sunt tranșele deja plătite: nu se restituie în bani, ci devin credit, valabil 6 luni, pe orice serviciu AleSign. Tranșele la care proiectul nu a ajuns nu se mai datorează. Clientul primește tot ce a aprobat până atunci: brief-ul și direcțiile, în PDF, și textele aprobate.${t.transe[0].rezervare ? ' Dacă oprirea are loc înainte de data de start, rezervarea devine credit în aceleași condiții.' : ''}`);
    if (X.signature) pretP.push(`Garanția direcției: Clientul alege dintre două direcții de design. Dacă nu îl convinge niciuna, AleSign propune încă un set. Dacă nici acesta nu îl convinge, proiectul se oprește, iar AleSign restituie integral sumele plătite pentru site, în 10 zile lucrătoare.`);
    pretP.push(`Dacă Clientul nu aprobă site-ul în 30 de zile de la prezentarea lui, proiectul se închide, iar tranșele plătite rămân la AleSign${pf ? ' pentru munca făcută până atunci' : ''}; previzualizarea rămâne disponibilă în aceste 30 de zile, iar o rundă nouă de lucru se ofertează separat. Dacă AleSign oprește proiectul din motive care țin de AleSign, Clientul primește tot ce s-a lucrat, iar tranșele plătite pentru etapele neîncepute se restituie integral.`);
  }
  if (d.start_la) pretP.push(`Data de start a lucrului este ${dataRo(d.start_la)}. Termenele din Anexa 1 curg de la ea și se mută cu zilele în care AleSign așteaptă materiale, accese sau aprobări de la Client.`);
  pretP.push(`Prima plată este de ${nr(t.prima)} lei${t.platitor ? ` plus TVA, adică ${nr(t.primaCuTva)} lei` : ''}.`);
  if (credite.length) pretP.push(`Creditele din Anexa 1 (${credite.map((l) => `${l.nume}: ${nr(-l.total)} lei`).join('; ')}) se scad o singură dată, din ${t.transe.length > 1 ? 'prima tranșă' : 'prima factură'}, și nu se restituie în bani.`);
  // valul 2 (regulile 21–22): Care Plus sau Care Magazin de la publicare; cu abonament, diferența de nivel apare ca linie lunară
  const careP = t.linii.find((l) => l.tip === 'conditie' && (l.cod === 'care_plus_publicare' || l.cod === 'care_magazin_publicare'));
  if (careP) pretP.push(`De la publicare, site-ul intră în serviciul ${careP.cod === 'care_magazin_publicare' ? 'Care Magazin (test zilnic de cumpărare, facturi și AWB verificate, tema și aplicațiile la zi), minimum 3 luni' : 'Care Plus (găzduire, integrările verificate zilnic, test trimestrial pe telefonul de referință)'}, ${nr(careP.pret_unitar)} lei pe lună${t.platitor ? ' plus TVA' : ''}, facturat lunar; un singur serviciu Care pe site, cel al piesei celei mai complexe.`);
  // valul 2 (regula 38): „Primul an, tot”, ca interval, separat de total
  const costuri = t.linii.filter((l) => l.tip === 'conditie' && String(l.cod || '').startsWith('cost_'));
  const primulAn = primulAnDin(d, t, careL4, careP);
  if (primulAn != null) pretP.push(`Primul an, tot: ${nr(primulAn)} lei${t.platitor ? ' plus TVA' : ''} (serviciile plătite o dată, plus ${abon ? 'abonamentul' : 'serviciul Care'} pe 12 luni, minus lunile incluse)${costuri.length ? `, plus costurile plătite de Client direct furnizorilor, estimate între ${nr(costuri.reduce((s2, l) => s2 + Number((l.interval_an || {}).min || 0), 0))} și ${nr(costuri.reduce((s2, l) => s2 + Number((l.interval_an || {}).max || 0), 0))} lei pe an (${costuri.map((l) => l.nota).join('; ')})` : ''}.`);
  if (careL4) pretP.push(`Din a 4-a lună de la publicarea site-ului, Clientul intră automat în serviciul Care (găzduire, viteză, securitate, actualizări, backup), ${nr(careL4.pret_unitar)} lei pe lună, plătit lunar, pe bază de factură, cu posibilitatea de a renunța oricând cu preaviz de 30 de zile. Dacă între timp Clientul ia un abonament, Care este inclus în el.`);
  if (buget) pretP.push(`Bugetul de reclame nu este inclus în prețurile de mai sus: este al Clientului, se plătește de Client direct platformelor (Meta, Google, TikTok) și este de minimum ${nr(d.buget_reclame_min || 1500)} lei pe lună pentru fiecare lună cu campanii active. Fără buget, campaniile nu pot rula, iar restul serviciilor continuă normal.`);
  pretP.push(`Pentru fiecare plată AleSign emite factură, transmisă pe email${pf ? '' : ' și, unde legea o cere, prin sistemul național e-Factura'}. Facturile se găsesc și în spațiul Clientului, la „Contract și facturi”.`);
  pretP.push(`Dacă o plată întârzie mai mult de 10 zile, AleSign poate suspenda serviciile până la plată, cu o notificare pe email; site-ul rămâne online încă 30 de zile, iar nimic nu se șterge 90 de zile. Dacă întârzie mai mult de 30 de zile, AleSign poate înceta contractul${pf ? '' : ', iar sumele datorate pentru perioada minimă rămân scadente'}.`);
  if (abon) pretP.push(`4.6. Prețul abonamentului se indexează cu ${idx}% o dată pe an, la fiecare aniversare a datei activării, cu o notificare pe email cu 30 de zile înainte${t.anual != null ? ', după perioada cu preț înghețat' : ''}. Clientul care nu acceptă indexarea poate înceta contractul la data ei, fără alte costuri.`);

  // ——— 3. Durata ———
  const durataP = abon
    ? [
        `Contractul intră în vigoare la data primei plăți („data activării”)${min ? ` și se încheie pe o perioadă minimă de ${min} ${min === 1 ? 'lună' : 'luni'}. După perioada minimă, se prelungește automat` : ' și se prelungește automat'}, lună de lună, până când una dintre părți îl încetează cu un preaviz de 30 de zile, transmis pe email sau din spațiul Clientului („Încheie colaborarea”).`,
        d.prima_luna_fara_risc
          ? `Prima lună fără risc: în primele 30 de zile de la activare, Clientul poate înceta contractul printr-un simplu email, fără să dea vreun motiv; nu mai datorează alte sume. În acest caz perioada minimă nu se mai aplică, plata primei luni rămâne făcută, iar materialele de conținut livrate în această lună (postări, texte, rapoarte) rămân ale Clientului; site-ul inclus în abonament urmează regula de la articolul 14. ${t.anual != null ? 'La plata anuală, AleSign restituie în 10 zile lucrătoare diferența dintre suma plătită și prețul unei luni la tarif lunar. ' : ''}După ziua 30, se aplică perioada minimă de mai sus.`
          : null,
        min && !pf ? `${d.prima_luna_fara_risc ? 'După prima lună, ' : ''}Clientul poate încheia contractul înainte de finalul perioadei minime doar plătind lunile rămase din perioada minimă.` : null,
        min && pf ? `Clientul consumator poate înceta contractul oricând, cu preaviz de 30 de zile, fără penalități; site-ul inclus în abonament urmează regula de la articolul 14.` : null,
      ].filter(Boolean)
    : [
        `Contractul intră în vigoare la data plății${pf ? ' (cu regula de început de la articolul 15)' : ''} și se încheie la livrarea serviciilor din Anexa 1: pentru site, la publicarea pe domeniu după aprobarea Clientului (articolul 5); pentru celelalte servicii, la livrarea confirmată pe email de Client sau, în lipsa unui răspuns, la 5 zile lucrătoare după ce AleSign anunță livrarea.${d.abonament_cod && d.abonament_nume ? ` Dacă oferta conține și luni de abonament (${d.abonament_nume}), acestea încep la activare și, după lunile incluse, abonamentul continuă lunar la prețul din catalog, cu aceleași reguli de încetare ca la articolul 14.` : ''}`,
        X.care ? `Serviciul Care și găzduirea (articolul 9) continuă după livrare, lună de lună, până la încetarea lor cu preaviz de 30 de zile.` : null,
      ].filter(Boolean);

  // ——— 5. Termenele și acceptarea ———
  const termP = [
    `Termenul fiecărui serviciu, numărul rundelor de revizii și ce plătește Clientul separat sunt scrise, serviciu cu serviciu, în Anexa 1. Termenele se socotesc în zile lucrătoare (luni–vineri, fără zilele de sărbătoare legală), curg de la data de start${d.start_la ? '' : ' (ziua confirmării plății, dacă nu s-a stabilit alta)'} și se mută cu zilele în care AleSign așteaptă materiale, accese, aprobări sau asset-uri de la Client.`,
    X.faraPornire
      ? `Dacă ${X.filmare && X.consultanta ? 'ziua filmării sau ora ședinței nu se stabilește' : X.filmare ? 'ziua filmării nu se stabilește' : 'ora ședinței nu se stabilește'} în 14 zile de la plată, din cauza Clientului, AleSign îi propune prima dată liberă. La 30 de zile, serviciul intră în pauză${pf ? '' : ', iar suma plătită devine credit, valabil 6 luni'}. La 90 de zile, serviciul se închide, iar Clientul primește tot ce i s-a predat până atunci.`
      : `Dacă materialele nu vin, AleSign trimite un memento la 2 și la 5 zile. La 14 zile, proiectul iese din programul de lucru și reintră la prima dată liberă, comunicată Clientului. La 30 de zile, proiectul intră în pauză${pf ? '' : ', iar sumele plătite devin credit, valabil 6 luni'}. La 90 de zile, proiectul se închide, iar Clientul primește tot ce a aprobat până atunci.`,
    X.site || X.magazin
      ? `Acceptarea site-ului: nimic nu se publică pe domeniul Clientului fără aprobarea lui. Site-ul se aprobă doar din butonul „Aprob site-ul” din spațiul Clientului, confirmat cu un cod unic trimis pe emailul din contract (articolul 18). Un „ok” pe email sau pe WhatsApp nu ține loc de aprobare. Aprobarea înseamnă acceptarea lucrării; defectele descoperite după aceea intră în garanția de la articolul 11.`
      : `Acceptarea: livrarea se confirmă pe email sau din spațiul Clientului. Dacă, în 5 zile lucrătoare de la anunțul livrării, Clientul nu trimite observații, livrarea se consideră acceptată.`,
    // 24 nov. 2026 (107): Legea 8/1996, art. 47 alin. (2): comanda unei opere viitoare are termen de predare și termen de acceptare
    X.logo1la1 ? `Acceptarea logoului: Clientul alege una dintre direcții și trimite corecturile în cel mult 5 zile lucrătoare de la fiecare predare. Lipsa răspunsului mută termenul, nu obligațiile de plată. Fișierele finale se consideră acceptate dacă, în 5 zile lucrătoare de la predarea lor, Clientul nu trimite observații.` : null,
    // 29 nov. 2026 (hotărârea 4): ce cuprinde Branding 1:1, cum se ține ziua de filmare și ședința de consultanță
    X.logo1la1 ? `Branding 1:1 cuprinde trei întâlniri cu Alexandru, la Client sau online: pornirea (90 de minute), din care AleSign scrie Documentul de Strategie; alegerea uneia dintre cele două direcții de identitate (45 de minute); predarea (30 de minute). Pe direcția aleasă, Clientul are cel mult trei runde de corecturi pe logo. Numele firmei nu face parte din serviciu.` : null,
    X.filmare ? `Ziua de filmare se stabilește cu Clientul la apelul de pregătire și ține până la 6 ore, la o singură adresă; o a doua adresă intră doar dacă încape în cele 6 ore. Clientul poate muta ziua o singură dată, anunțând cu cel puțin 48 de ore înainte; o mutare anunțată mai târziu sau a doua mutare face ca ziua să se socotească ținută. Dacă AleSign mută ziua, Clientul nu plătește nimic în plus. Materialul sortat se predă printr-un link valabil 30 de zile, iar AleSign îl păstrează încă 6 luni.` : null,
    X.consultanta ? `Ședința de consultanță se ține online, pe Google Meet, 60 de minute, la ora stabilită cu Clientul, și se înregistrează doar cu acordul lui; înregistrarea pleacă odată cu rezumatul. Clientul poate muta ședința o singură dată, cu cel puțin 24 de ore înainte; dacă lipsește fără să anunțe, ora se socotește ținută. Prețul consultanței nu se scade din serviciile cumpărate ulterior.` : null,
    // 25 nov. 2026 (lansare): alegerea logoului generat, în pagina „Logoul tău” din spațiul Clientului
    X.logoGenerat ? `${X.logoConditionat ? 'Alegerea logoului, dacă firma Clientului nu are logo sau Clientul cere unul nou' : 'Alegerea logoului'}: AleSign îi arată Clientului, în spațiul lui, un set de trei propuneri. ${X.logoOsim
      ? 'În cel mult 5 zile lucrătoare de la fiecare set, Clientul alege una sau cere un set nou, spunând de ce; seturile noi sunt cel mult două, iar dacă nici după ele Clientul nu alege, Alexandru stabilește cu el, pe email, cum continuă lucrul. Pe propunerea aleasă, Clientul are două runde de corecturi din lista stabilită (grosimea, spațierea, mărimea semnului, culoarea); o cerere în afara listei o vede întâi Alexandru.'
      : 'Clientul alege una dintre ele în cel mult 5 zile lucrătoare și primește fișierele de bază ale propunerii alese. Dacă nu-l convinge niciuna, spune de ce, iar Alexandru stabilește cu el, pe email, cum continuă lucrul.'} Alegerea finală se confirmă cu un cod unic trimis pe emailul din contract (articolul 18). Lipsa răspunsului mută termenul, nu obligațiile de plată.${X.logoConditionat ? ' Dacă firma are deja un logo și Clientul îl păstrează, AleSign pregătește din el fișierele de folosire, iar logoul nu se schimbă.' : ''}` : null,
    `O rundă de revizii înseamnă o listă de modificări trimisă o dată, pe aceeași versiune. Faptele (prețuri, program, telefon, adresă, echipă) se schimbă oricând, fără să consume o rundă. Rundele în plus, textele noi și secțiunile noi se ofertează separat, înainte de lucru.`,
    X.atelier ? `La proiectele Atelier, Alexandru lucrează personal pe proiect. Dacă lipsește peste 14 zile, Clientul alege: așteaptă, cu termenul mutat, sau oprește proiectul și primește tot ce s-a făcut, iar tranșele pentru etapele neîncepute îi revin integral.` : null,
  ].filter(Boolean);

  // ——— 6. Ce face AleSign ———
  const aleP = [
    `Livrează serviciile din Anexa 1 la termenele de acolo, cu grija unui profesionist.`,
    `Răspunde mesajelor Clientului în cel mult o zi lucrătoare, pe email sau WhatsApp.`,
    X.care ? `Pe durata serviciului Care: timpul de reacție la o problemă este de cel mult 4 ore lucrătoare (luni–vineri, 09:00–18:00). În afara acestui program, sistemul automat de monitorizare revine singur la ultima versiune bună a site-ului și îl alertează pe Alexandru; nu există gardă umană în weekend. Un formular sau o programare care nu mai funcționează se tratează ca incident critic. AleSign promite timp de reacție, nu un procent de disponibilitate.` : null,
    abon ? `Trimite lunar un raport scurt, pe înțelesul Clientului: ce s-a făcut, ce a produs, ce urmează.` : null,
    `Păstrează confidențiale informațiile primite de la Client (accese, date despre clienți, cifre) și le folosește doar pentru acest contract, și după încetarea lui.`,
    `Publică în numele Clientului doar materiale care au trecut de verificările automate și de aprobarea lui Alexandru, în limitele mandatului de la articolul 2. Corectează sau retrage un material în cel mult o zi lucrătoare de la cererea Clientului.`,
    `Lucrează cu accese date de Client prin roluri de partener sau prin autorizare (OAuth), niciodată cu parolele lui. Cheile de acces se păstrează criptat și se revocă la încetarea contractului sau la cererea Clientului.`,
    `Ține evidența fiecărei generări, aprobări, publicări și fiecărui acces (cine, când, ce versiune), pe durata contractului și 12 luni după.`,
  ].filter(Boolean);

  // ——— 7. Ce face Clientul ———
  const cliP = [
    X.faraPornire
      ? `Răspunde la întrebările din mailul de pornire și stabilește cu AleSign ${X.filmare && X.consultanta ? 'ziua filmării și ora ședinței' : X.filmare ? 'ziua filmării' : 'ora ședinței'}; pentru aceste servicii nu e nevoie de pagina de pornire.`
      : X.doar1la1Branding
        ? `Transmite materialele necesare (fotografii cu locul, logoul de acum, dacă există, și materialele tipărite pe care le folosește) în cel mult 5 zile lucrătoare de la activare, prin pagina de pornire primită pe email.`
        : `Transmite materialele și accesele necesare (fotografii, logo, acces la fișa Google, domeniu, informații despre servicii și prețuri) în cel mult 5 zile lucrătoare de la activare, prin pagina de pornire primită pe email. Termenele din Anexa 1 curg de la primirea lor.`,
    X.filmare ? `La filmare, obține acordul persoanelor care apar în cadre (echipa, clienții prezenți) și spune din timp ce nu se filmează.` : null,
    `Decide ce accese acordă. Unde lipsește un acces, AleSign livrează materialele, dar nu le publică și nu raportează din contul respectiv.`,
    `Spune în scris, la început, ce nu vrea să apară niciodată în numele lui și anunță din timp orice schimbare de prețuri, program, servicii sau echipă; AleSign lucrează cu ultimele informații primite.`,
    X.site || X.magazin ? `La alegerea direcției și la recepția site-ului răspunde în cel mult 2 zile lucrătoare. Lipsa răspunsului decalează termenele, nu obligațiile de plată.` : null,
    `Răspunde de legalitatea și adevărul informațiilor pe care le furnizează (prețuri, promoții, autorizații, titluri profesionale) și declară că are drepturile asupra imaginilor și a logoului trimise, inclusiv acordul persoanelor care apar în imagini.`,
    X.site || X.magazin ? `Înregistrează domeniul pe numele său (AleSign îl ghidează) și îl reînnoiește la timp; AleSign îl anunță cu 30, 14, 7 și 1 zi înainte de expirare, dacă data e cunoscută.` : null,
    X.magazin ? `Este comerciantul: contul Shopify, contul de plăți, programul de facturare și contul de curierat sunt pe numele lui, iar banii din vânzări intră direct la el. AleSign construiește și întreține tema, nu vinde în numele Clientului.` : null,
    buget ? `Pune la dispoziție bugetul de reclame și accesul la conturile de reclame (sau le creează cu ajutorul AleSign), în numele ${pf ? 'său' : 'firmei sale'}.` : null,
    `Nu solicită servicii în afara Anexei 1 fără un acord scris; ce e în plus se ofertează separat, înainte de lucru.`,
  ].filter(Boolean);

  // ——— 8. Proprietatea și licența ———
  const propP = [
    X.site || X.magazin
      ? `După plata integrală, Clientul primește o licență perpetuă, gratuită și transferabilă odată cu ${pf ? 'activitatea' : 'firma'} sau cu domeniul, pe tot site-ul livrat, inclusiv pe componentele de șablon sau de kit, în forma livrată. Textele, imaginile create special pentru Client și conținutul site-ului devin proprietatea Clientului după plata integrală. Până atunci, rămân ale AleSign.`
      : `Materialele livrate special pentru Client (texte, imagini create, rapoarte, strategii${X.filmare ? ', filmări și clipuri' : ''}) devin proprietatea Clientului după plata lor integrală. Până atunci, rămân ale AleSign.`,
    X.filmare && (X.site || X.magazin) ? `Filmările și clipurile făcute pentru Client devin proprietatea lui după plata lor integrală. Până atunci, rămân ale AleSign.` : null,
    // 25 nov. 2026 (lansare): logoul generat de codul AleSign. Un semn făcut fără contribuție creativă umană poate să nu fie operă
    // protejată (Legea 8/1996, art. 1 și 7), deci contractul nu promite o cesiune de drepturi de autor: transferă ce are AleSign,
    // promite exclusivitatea și trimite la marcă (Legea 84/1998). Cesiunea de mai jos rămâne doar pentru Branding 1:1.
    X.logoGenerat ? `${X.logoConditionat ? 'Logoul, dacă AleSign îl face (firma Clientului nu are logo sau Clientul cere unul nou)' : 'Logoul'}: AleSign face logoul cu un program propriu, din informațiile despre firma Clientului, iar Alexandru verifică fiecare set de propuneri înainte să ajungă la Client. După plata integrală, AleSign îi transferă Clientului toate drepturile pe care le are asupra logoului ales, pentru orice folosință, pe orice suport și în orice mediu, pe toată durata lor și pentru toate teritoriile, inclusiv dreptul de a-l înregistra ca marcă; prețul transferului e cuprins în prețul serviciului. AleSign se obligă să nu folosească pentru altcineva logoul ales și nici celelalte propuneri pe care i le-a arătat Clientului și să nu le dea altcuiva, oricât ar trece de la încetarea contractului; singura excepție e portofoliul, în condițiile de la finalul acestui articol. Un logo făcut astfel poate să nu fie protejat prin drept de autor, iar AleSign nu promite această protecție: protecția deplină o dă înregistrarea logoului ca marcă. ${X.logoOsim ? 'AleSign pregătește pentru Client dosarul de depunere la OSIM: clasele de produse și servicii, căutarea numelui în TMview și în baza OSIM, semnalele de risc, pașii depunerii online și taxele, cu data la care au fost verificate. Cererea de înregistrare o depune Clientul, în nume propriu, și tot el plătește taxele oficiale; AleSign nu îl reprezintă în fața OSIM. Căutarea scade riscul unei asemănări cu o marcă existentă, dar nu ține loc de o opinie juridică.' : 'Dosarul de depunere la OSIM nu e inclus în acest contract. Dacă vrea să înregistreze logoul ca marcă, Clientul depune cererea în nume propriu și plătește taxele oficiale; AleSign nu îl reprezintă în fața OSIM.'}${X.logoConditionat ? ' Dacă firma Clientului are deja un logo și îl păstrează, drepturile asupra lui rămân ale Clientului, iar AleSign îl folosește doar ca să facă fișierele cerute de acest contract.' : ''}` : null,
    X.logo1la1 ? `Logoul: după plata integrală, AleSign cedează Clientului, în exclusivitate, drepturile patrimoniale de autor asupra logoului ales: reproducerea, distribuirea, comunicarea publică și adaptarea lui, pe orice suport și în orice mediu (tipărit, digital, online, pe produse, pe fațade), inclusiv dreptul de a-l înregistra ca marcă. Cesiunea e valabilă pe toată durata de protecție prevăzută de lege și pentru toate teritoriile, iar prețul ei e cuprins în prețul serviciului. AleSign garantează că are de la autorul logoului drepturile pe care le cedează. Exclusivitatea are o singură excepție: AleSign poate arăta logoul în portofoliul său, în condițiile de la finalul acestui articol. Drepturile morale rămân ale autorului, cum cere legea; AleSign garantează că autorul nu cere ca numele lui să apară pe logo sau lângă el și că e de acord cu adaptările de care Clientul are nevoie ca să-l folosească (mărimea, culorile pe fundal, formatul fișierului). Variantele de lucru pe care Clientul nu le-a ales rămân ale AleSign. Căutarea în OSIM și TMview scade riscul unei asemănări cu o marcă existentă, dar nu ține loc de o opinie juridică; înregistrarea mărcii o hotărăște Clientul, pe numele și pe cheltuiala lui.` : null,
    `Sistemul AleSystem Design, agenții automatizați, șabloanele și kitul, procesele și know-how-ul rămân proprietatea AleSign. AleSign păstrează dreptul de a refolosi componentele generale pentru alți clienți, dar nu identitatea Clientului (numele, logoul, textele, fotografiile lui).`,
    X.signature ? `Exclusivitatea de design (Signature): timp de 12 luni de la publicare, AleSign nu folosește direcția de design aleasă de Client (paleta, tipografia și compoziția kitului, în configurația lui) pentru un alt client din aceeași nișă${d.nisa ? ` (${d.nisa})` : ''} și din aceeași localitate${d.localitate ? ` (${d.localitate})` : ''}.` : null,
    `Conținutul generat cu ajutorul inteligenței artificiale: AleSign transferă Clientului toate drepturile pe care le are asupra lui. Legea nu garantează protecția prin drept de autor a unui conținut generat automat, iar AleSign nu promite această protecție. AleSign verifică originalitatea față de sursele cunoscute și folosește doar imagini, fonturi și asset-uri pentru care există licență.`,
    `Licențele terților (fonturi, poze stoc premium, modele 3D, aplicații) se cumpără pe numele Clientului, la cost, iar lista lor se predă la plecare. Unde o licență nu se poate transfera, relicențierea e pe cheltuiala Clientului.`,
    `AleSign poate menționa Clientul și lucrarea în portofoliul său, fără date confidențiale. Clientul poate cere oricând, pe email, să nu apară${X.fondator ? '; la clienții fondatori, studiul de caz și jurnalul construcției se publică doar cu acordul lor scris' : ''}.`,
  ].filter(Boolean);

  // ——— 9. Găzduirea, domeniul, accesele, exportul ———
  const gazP = [];
  if (X.site || X.magazin) {
    if (X.magazin) gazP.push(`Magazinul stă pe Shopify, în contul Clientului, cu AleSign colaborator. Clientul editează singur produsele, prețurile, stocul și bannerele.`);
    if (X.site) {
      if (X.gazduire === 'alesign') gazP.push(`Găzduirea aleasă: la AleSign. Site-ul stă pe infrastructura Vercel, în contul AleSign, pe domeniul Clientului. Găzduirea face parte din serviciul Care (${nr(X.carePret)} lei pe lună${t.platitor ? ' plus TVA' : ''}): găzduire, certificat de securitate, viteză, actualizări, backup, monitorizare și revenire automată la ultima versiune bună. Lunile de Care incluse în ofertă (Anexa 1) nu se plătesc separat; după ele, Care continuă pe factură lunară, poate fi oprit cu preaviz de 30 de zile și este inclus în orice abonament.`);
      else if (X.gazduire === 'client_vercel') gazP.push(`Găzduirea aleasă: pe contul Vercel al Clientului (planul Pro, aproximativ 20 USD pe lună, plătit de Client direct către Vercel), cu AleSign membru al echipei lui. AleSign publică acolo, iar Care (${nr(X.carePret)} lei pe lună${t.platitor ? ' plus TVA' : ''}) rămâne disponibil, cu aceleași garanții.`);
      else gazP.push(`Găzduirea aleasă: la Client, ca fișiere. La publicare, AleSign predă fișierele complete ale site-ului (build-ul), cu instrucțiunile de publicare și de DNS. În această variantă nu se aplică serviciul Care, garanția de viteză și monitorizarea, iar formularul de contact trimite mesajele direct pe emailul Clientului. Garanția pentru defecte (articolul 11) acoperă fișierele predate, nemodificate. Clientul poate trece oricând la găzduirea AleSign, cu Care.`);
    }
    gazP.push(`Domeniul este și rămâne al Clientului, înregistrat pe numele lui. Dacă un domeniu a fost cumpărat de AleSign în numele Clientului, i se transferă gratuit, la cerere.`);
    gazP.push(`Exportul: oricând pleacă, Clientul primește în cel mult 30 de zile build-ul complet, conținutul în format JSON, sursele site-ului său și pozele, plus o mutare asistată gratuită pe contul său Vercel. Cu exportul: domeniul scos din proiectul AleSign, cu instrucțiunile DNS; formularul trecut pe emailul Clientului; cererile primite prin site exportate, apoi șterse; lista licențelor terților; accesele revocate. Spațiul Clientului rămâne arhivat 12 luni.`);
    gazP.push(`Un singur termen, de 30 de zile: la încetare, găzduirea de către AleSign continuă 30 de zile, timp în care Clientul alege între „rămân pe Care” (site-ul rămâne online pe Care ${nr(X.carePret)} lei pe lună, pe factură) și export. După 30 de zile fără alegere, găzduirea se oprește, iar exportul rămâne disponibil.`);
  } else {
    gazP.push(`Contractul nu include găzduirea unui site. Conturile create pentru Client (de exemplu, fișa Google sau conturile de reclame) sunt pe numele lui, iar accesele AleSign se revocă la încetare.`);
    gazP.push(`La încetare, AleSign predă Clientului, în cel mult 30 de zile de la cerere, materialele livrate și accesele conturilor create pe numele lui.`);
  }

  // ——— 10. Datele personale ———
  const dateP = [
    `Fiecare parte respectă Regulamentul (UE) 2016/679 (GDPR). Pentru datele de contact ale Clientului (contract, facturi, comunicări), AleSign este operator și le păstrează cât cere legea contabilă și fiscală.`,
    `Pentru datele clienților Clientului la care AleSign ajunge prin servicii (mesaje din formulare, cereri, liste de newsletter, cereri de recenzii, comentarii), Clientul este operatorul, iar AleSign este persoana împuternicită: prelucrează datele doar pe instrucțiunile Clientului, în condițiile din Anexa 2 (Acordul de prelucrare a datelor), parte din acest contract.`,
    `Datele de sănătate nu intră în niciun formular, chat sau modul construit de AleSign (articolul 9 din GDPR). Pe site-urile din domeniul medical, formularul cere doar numele, telefonul și intervalul preferat.`,
    `Dacă AleSign află de un incident de securitate care atinge datele clienților Clientului, îl anunță pe Client în cel mult 24 de ore, ca acesta, în calitate de operator, să poată notifica autoritatea (ANSPDCP) în 72 de ore, unde legea o cere.`,
  ];

  // ——— 11. Garanțiile ———
  const garP = garantii(d, X);

  // ——— 12. Răspunderea ———
  const raspP = [
    `Răspunderea totală a AleSign pentru orice prejudiciu legat de acest contract se limitează la sumele plătite de Client în ultimele 12 luni. AleSign nu răspunde pentru pierderi indirecte (profit nerealizat, clienți pierduți) și nici pentru efectele deciziilor platformelor terțe (Google, Meta, TikTok, Shopify, furnizori de găzduire) asupra conturilor Clientului.`,
    `Limitările de mai sus nu se aplică prejudiciilor cauzate cu intenție sau din culpă gravă (articolul 1355 din Codul civil)${pf ? ' și nici drepturilor pe care legea le dă consumatorului și care nu pot fi limitate prin contract' : ''}.`,
    `${garantie90(d) && abon ? 'În afara pragului din garanția de 90 de zile (articolul 11), ' : ''}AleSign nu promite un anumit număr de clienți, vânzări, locul în Google, un procent de disponibilitate sau oameni de gardă în weekend. Promite ce scrie în Anexa 1, la termen și la calitatea descrisă, și timpul de reacție de la articolul 6.`,
    `Niciuna dintre părți nu răspunde pentru neexecutarea cauzată de forță majoră (articolul 1351 din Codul civil), notificată celeilalte părți în 5 zile de la apariție. Dacă forța majoră durează peste 30 de zile, oricare parte poate înceta contractul.`,
  ];

  // ——— 13. Ce nu facem ———
  const nuP = [
    `AleSign nu publică și nu construiește: afirmații false sau care nu se pot dovedi („cel mai bun din oraș”, rezultate garantate), recenzii sau testimoniale inventate, conținut care încalcă drepturile altcuiva, imitații ale altor firme sau persoane, colectarea de date fără temei legal, publicitate pentru alcool, tutun sau jocuri de noroc.`,
    `În domeniile reglementate (medical și stomatologic, estetic, cosmetice, suplimente, juridic, financiar), materialele respectă regulile profesiei și ale publicității din domeniu: nu promit rezultate, nu folosesc superlative nedovedite, nu arată „înainte / după” decât cu acordul scris al persoanei și trec, fiecare, prin aprobarea lui Alexandru. Pentru suplimente, servicii juridice sau financiare, Clientul confirmă că afirmațiile îi aparțin și sunt permise în profesia lui.`,
    `AleSign poate refuza o cerere care contravine legii, acestui articol sau regulilor platformelor, fără penalitate. Refuzul se motivează pe email și vine, unde se poate, cu o formulare permisă. Refuzul unei cereri nu afectează restul contractului.`,
  ];

  // ——— 14. Încetarea ———
  const incP = [
    abon ? `Oricare parte poate înceta contractul ${min && !pf ? 'după perioada minimă' : 'oricând'}, cu preaviz de 30 de zile, pe email sau din spațiul Clientului („Încheie colaborarea”, confirmat cu un cod trimis pe emailul din contract), fără alt motiv.` : `Contractul încetează la livrare, conform articolului 3. Serviciul Care, dacă există, se încheie cu preaviz de 30 de zile, pe email sau din spațiul Clientului.`,
    `Oricare parte poate înceta contractul imediat dacă cealaltă își încalcă grav obligațiile și nu remediază în 10 zile de la notificare.`,
    abon && X.site ? `Site-ul inclus în abonament devine al Clientului, cu licența de la articolul 8, după perioada minimă${min ? ` de ${min} ${min === 1 ? 'lună' : 'luni'}` : ''}. Dacă abonamentul se încheie mai devreme (inclusiv în prima lună), Clientul păstrează site-ul plătind prețul lui de catalog (Website Refresh 1.200 lei, Website nou 3.900 lei, Signature 9.900 lei); altfel, site-ul nou se retrage, iar dacă site-ul vechi era găzduit de AleSign, acesta revine online.` : null,
    `La neplata unui abonament: memento la 7 zile, suspendarea lucrului nou la 14 zile, Care pus pe pauză la 30 de zile; nimic nu se șterge 90 de zile. O dispută de plată deschisă la bancă oprește lucrul nou și publicarea pe acel contract până la soluționare.`,
    `La încetare, serviciile prestate până atunci rămân plătite, accesele AleSign se revocă, iar predarea și exportul se fac conform articolului 9.`,
  ].filter(Boolean);

  // ——— 15. Statutul Clientului și dreptul de retragere ———
  const retP = pf
    ? [
        `Clientul încheie contractul ca persoană fizică, consumator. Informațiile cerute de Ordonanța de urgență nr. 34/2014 (prestatorul, serviciile, prețul total, plata, termenele, durata, încetarea, reclamațiile) sunt cele din acest contract și din Anexa 1.`,
        `Dreptul de retragere: Clientul se poate retrage din contract în 14 zile de la încheierea lui (data semnării). Nu trebuie să dea vreun motiv și nu plătește nimic pentru retragere. Se retrage prin funcția „Mă retrag din contract” de pe pagina contractului, printr-un email la ${gol(P.email, 'info@alesign.net')} sau folosind formularul din Anexa 3. Ajunge ca declarația să fie trimisă înainte de expirarea termenului. AleSign confirmă primirea pe email, imediat.`,
        `Lucrul începe după expirarea termenului de retragere, cu excepția cazului în care Clientul cere expres, la semnare, să înceapă mai devreme. Dacă a cerut asta și se retrage, plătește doar contravaloarea serviciilor prestate până la data retragerii, proporțional cu prețul total. Dacă serviciul a fost prestat integral înainte de expirarea termenului, la cererea expresă a Clientului și cu confirmarea că știe că astfel pierde dreptul de retragere, retragerea nu mai este posibilă.`,
        `În caz de retragere, AleSign restituie toate sumele primite (minus, după caz, contravaloarea de mai sus) în cel mult 14 zile de la data la care a fost informat, folosind aceeași metodă de plată, fără comisioane pentru Client.`,
        `Clientul beneficiază de garanția legală de conformitate pentru conținutul și serviciile digitale (Ordonanța de urgență nr. 141/2021), pe lângă garanțiile de la articolul 11.`,
      ]
    : [
        `Clientul încheie contractul ca profesionist, în scopul activității sale${C.cui ? ` (CUI ${C.cui})` : ''}. Prevederile despre dreptul de retragere al consumatorilor (Ordonanța de urgență nr. 34/2014) nu se aplică.`,
      ];

  // ——— 16. Modificări, comenzi suplimentare, cesiune ———
  const modP = [
    `Contractul, cu anexele lui, reprezintă întregul acord al părților și înlocuiește orice discuție anterioară. Modificările se fac în scris, pe email sau printr-un act adițional acceptat online, cu acordul ambelor părți.`,
    abon ? `Un serviciu în plus pe un abonament activ se adaugă printr-o comandă suplimentară, paralelă, care nu închide și nu schimbă abonamentul. Trecerea pe alt abonament se face printr-un act de schimbare de pachet, de la data următoarei facturi.` : `Un serviciu în plus se adaugă printr-o comandă suplimentară, cu prețul și termenul ei, fără să schimbe acest contract.`,
    `Contractul, accesele și licența trec la altă ${pf ? 'persoană' : 'firmă'} (de exemplu, la vânzarea afacerii) doar printr-un act adițional semnat de toate părțile; la cesiune, cheile de acces și linkul spațiului se reemit.`,
  ];

  // ——— 17. Comunicări, lege, litigii ———
  const legeP = [
    `Comunicările oficiale dintre părți se fac pe email, la adresele din articolul 1, și se consideră primite în ziua lucrătoare următoare trimiterii. Reclamațiile se trimit la ${gol(P.email, 'info@alesign.net')}; AleSign răspunde în cel mult 5 zile lucrătoare.`,
    pf
      ? `Contractul este guvernat de legea română. Orice neînțelegere se rezolvă întâi prin discuție directă, în 15 zile. Clientul consumator se poate adresa și Autorității Naționale pentru Protecția Consumatorilor, inclusiv procedurii de soluționare alternativă a litigiilor (SAL), la reclamatiisal.anpc.ro, precum și instanțelor competente potrivit legii, inclusiv celor de la domiciliul său.`
      : `Contractul este guvernat de legea română. Orice neînțelegere se rezolvă întâi prin discuție directă, în 15 zile; dacă nu se ajunge la o soluție, de instanțele competente de la sediul AleSign.`,
    `Dacă o clauză devine nulă sau inaplicabilă, restul contractului rămâne valabil, iar părțile o înlocuiesc cu o clauză permisă, cât mai apropiată de intenția inițială.`,
  ];

  // ——— 18. Semnarea electronică și aprobările cu cod ———
  const semnP = [
    `Părțile convin că acest contract se poate semna electronic, pe pagina pusă la dispoziție de AleSign: prin scrierea numelui${pf ? '' : ' reprezentantului'}, bifarea acordului și apăsarea butonului „Semnez”. Semnătura este înregistrată cu data, ora și adresa IP, iar contractul semnat se trimite pe email ambelor părți. O astfel de semnătură electronică are efecte juridice și nu poate fi respinsă doar pentru că este în formă electronică (Regulamentul (UE) nr. 910/2014, art. 25). Părțile pot semna și clasic, pe hârtie, cu același efect.`,
    `Aprobările din spațiul Clientului care au efecte în contract („Aprob site-ul”, „Încheie colaborarea” și alegerea finală a logoului) se confirmă cu un cod unic, trimis pe emailul din contract și valabil un timp scurt. Introducerea codului are valoarea unei semnături electronice a Clientului pentru acel act și se înregistrează cu data, ora și adresa IP.`,
  ];

  const parti = pf
    ? `${gol(C.denumire, '[numele și prenumele]')}, cu domiciliul în ${gol(C.adresa)}, email ${gol(C.email)}${C.telefon ? `, telefon ${C.telefon}` : ''}, persoană fizică, în calitate de beneficiar (numit în continuare „Clientul”),`
    : `${gol(C.denumire, '[firma clientului]')}, cu sediul în ${gol(C.adresa)}, CUI ${gol(C.cui)}${C.regcom ? `, înregistrată la Registrul Comerțului sub nr. ${C.regcom}` : ''}, reprezentată de ${gol(C.reprezentant, '[reprezentant]')}, email ${gol(C.email)}${C.telefon ? `, telefon ${C.telefon}` : ''}, în calitate de beneficiar (numit în continuare „Clientul”),`;

  const sec = [
    ['Părțile', [
      `${gol(P.denumire, 'AleSign&Co SRL')}, cu sediul în ${gol(P.adresa)}, CUI ${gol(P.cui)}, înregistrată la Registrul Comerțului sub nr. ${gol(P.regcom)}, email ${gol(P.email, 'info@alesign.net')}, reprezentată de ${gol(P.reprezentant, 'Alexandru-Vlad Pavăl')}, în calitate de prestator (numit în continuare „AleSign”),`,
      `și`,
      parti,
      `au convenit încheierea prezentului contract de prestări servicii, în condițiile de mai jos.`,
    ]],
    ['Ce facem și cum lucrăm', [
      FO ? `Clientul este unul dintre cei ${FO.max} Fondatori aleși de Alexandru de pe lista SISTEM (Fondatorul nr. ${FO.nr}${FO.domeniu ? `, ${FO.domeniu}` : ''}${FO.oras ? `, ${FO.oras}` : ''}). Prin acest contract, AleSign îi construiește „Fundația”: ${FO.include.length ? FO.include.join(', ').replace(/^./, (m) => m.toLowerCase()) : 'serviciile din Anexa 1'}${FO.livrare ? `, livrate ${FO.livrare}` : ''}, descrise linie cu linie în Anexa 1.`
         : `AleSign prestează pentru Client serviciile din oferta „${d.pachet_nume}”, descrise linie cu linie în Anexa 1, cu termenele de îndeplinire ale fiecăruia.`,
      FO ? `Locul de Fondator se confirmă la plata Fundației. Locurile sunt ${FO.max} și se ocupă în ordinea plății. Dacă la momentul plății Clientului toate cele ${FO.max} locuri sunt deja plătite, AleSign restituie integral suma în cel mult 3 zile lucrătoare, pe aceeași cale, iar Clientul rămâne pe oferta listei SISTEM (−10 % la abonamentele lunare, −15 % la cele anuale, pentru comenzile de până pe 31 decembrie 2026).` : null,
      FO ? null : d.descriere ? `Detalii convenite pentru acest contract: ${d.descriere}` : null,
      asteptare.length ? `Serviciile marcate „listă de așteptare” în Anexa 1 (${asteptare.map((l) => l.nume).join(', ')}) nu fac obiectul acestui contract și nu se facturează; când devin disponibile, AleSign le propune Clientului printr-un act adițional.` : null,
      `Rolurile: Clientul rămâne titularul afacerii, al conturilor și al datelor clienților săi și stabilește, la început, direcția și regulile (ce servicii și ce prețuri se comunică, ce nu vrea să apară niciodată în numele lui). AleSign răspunde de execuție, de la plan până la publicare.`,
      `Mandatul de publicare: prin semnarea contractului, Clientul împuternicește AleSign să pregătească și să publice în numele lui materialele din Anexa 1 (postări, reclame, emailuri, răspunsuri la recenzii, actualizări ale fișei Google), fără o aprobare separată pentru fiecare material, în limitele informațiilor și regulilor primite de la Client. Clientul vede în spațiul lui tot ce este programat și tot ce s-a publicat și poate cere oricând schimbarea sau retragerea unui material; AleSign o face în cel mult o zi lucrătoare. Reclamele se lansează doar în limita bugetului lunar scris în Anexa 1; orice depășire cere acordul scris al Clientului. Mandatul poate fi retras oricând, în scris; de la retragere, AleSign livrează materialele fără să le publice.`,
      `Rămân la decizia Clientului doar momentele care îl angajează direct: alegerea direcției de design sau a numelui, acolo unde Anexa 1 o prevede, și recepția site-ului (articolul 5).`,
      `AleSign lucrează prin sistemul său AleSystem Design, cu agenți automatizați bazați pe inteligență artificială, și prin munca echipei sale. Fiecare material trece prin verificări automate și prin aprobarea lui Alexandru înainte de publicare. Un asistent automat pus pe site-ul Clientului se prezintă ca atare din primul mesaj, iar o imagine generată care poate fi luată drept fotografie reală se marchează ca ilustrativă.`,
      `Serviciile sunt de marketing digital, construcție și întreținere de prezență online și automatizare a comunicării cu clienții. ${garantie90(d) && abon ? 'În afara pragului din garanția de 90 de zile (articolul 11), ' : ''}AleSign nu garantează un anumit număr de clienți, vânzări sau poziții în Google; garantează că livrează ce scrie în Anexa 1, la timp și la calitatea descrisă.`,
    ].filter(Boolean)],
    ...(FO ? [['Oferta de Fondator', [
      `Odată cu Fundația, Clientul primește oferta de Fondator: prețurile de fondator din Anexa 1 („Prețurile tale de fondator”), valabile ${FO.luni} luni de la prima lună de abonament, pentru oricare dintre abonamentele de acolo. Oferta este personală: a Clientului, pentru firma din acest contract, și nu se transferă.`,
      `Abonamentul se alege de Client după Fundație, printr-un contract separat, la prețurile de fondator. Fundația nu obligă Clientul la niciun abonament; dacă nu alege unul, contractul se încheie odată cu livrarea Fundației, fără alte sume de plată.`,
      `Clientul are un link personal de recomandare${FO.linkRecomandare ? ` (${FO.linkRecomandare})` : ''}. Când un client nou adus prin el plătește primul abonament, abonamentul lunar al Clientului coboară la ${100 - FO.adusProcent} % din prețul de listă (coloana „cu client adus” din Anexa 1) cât timp cel adus rămâne client; cel adus primește, la rândul lui, o reducere la primul abonament. Reducerea se aplică singură din luna următoare și se oprește singură dacă cel adus renunță.`,
      `AleSign anunță Clientul pe email la fiecare loc de Fondator plătit și la închiderea ofertei. Prețurile de listă și restul ofertelor se pot schimba oricând; prețurile de fondator ale Clientului rămân cele din Anexa 1 pe toată durata celor ${FO.luni} luni.`,
    ]]] : []),
    ['Durata', durataP],
    ['Prețul și plata', pretP],
    ['Termenele de îndeplinire și acceptarea', termP],
    ['Ce face AleSign', aleP],
    ['Ce face Clientul', cliP],
    ['Proprietatea și licența', propP],
    [X.site || X.magazin ? 'Găzduirea, domeniul, accesele și exportul' : 'Conturile, accesele și predarea', gazP],
    ['Datele personale', dateP],
    ['Garanțiile', garP],
    ['Răspunderea', raspP],
    ['Ce nu facem și domeniile reglementate', nuP],
    ['Încetarea', incP],
    [pf ? 'Clientul consumator și dreptul de retragere' : 'Statutul Clientului', retP],
    ['Modificări, comenzi suplimentare și cesiune', modP],
    ['Comunicări, lege, litigii', legeP],
    ['Semnarea electronică și aprobările cu cod', semnP],
  ];
  return sec.map(([titlu, p], i) => ({ titlu: `${i + 1}. ${titlu}`, p }));
}

// Garanțiile 1–12 (Bot Website v5.1, „Garanții”), doar cele care se aplică liniilor contractului
export function garantii(d, X = profil(d)) {
  const { t, are } = X;
  const g = [];
  const siteTreapta = X.site || X.magazin || X.atelier;
  const G = garantie90(d);
  if (G && X.abon) {
    const buget = Number(d.buget_reclame_min || 0) > 0;
    g.push(`90 de zile cu rezultate sau banii înapoi: părțile numără ${G.ce}. Pragul este de ${nr(G.prag)} în primele 90 de zile de la activare. Numărătoarea se face din sistemul de măsurare instalat de AleSign, iar Clientul o vede în raportul lunar. Dacă la finalul celor 90 de zile numărul măsurat este sub prag, Clientul poate cere, în 15 zile, restituirea abonamentului plătit pentru aceste 90 de zile, iar AleSign îl restituie în 10 zile lucrătoare. Cererea de restituire încheie contractul la data ei: nu se mai cere preaviz, iar lunile rămase din perioada minimă nu se mai plătesc.`);
    g.push(`Garanția de 90 de zile se aplică dacă abonamentul a fost plătit la zi și a rămas activ toate cele 90 de zile, dacă materialele și accesele au fost date în cel mult 5 zile lucrătoare de la activare, dacă site-ul și măsurarea de pe el au rămas active${buget ? ' și dacă bugetul de reclame din Anexa 1 a fost plătit platformelor' : ''}. Nu se restituie bugetul de reclame, plătit direct platformelor, și nici serviciile plătite o singură dată (site, identitate), care rămân ale Clientului. Dacă Clientul încetează contractul înainte de ziua 90, garanția nu se aplică, iar sumele plătite nu se restituie.`);
  }
  if (t.transe.length > 1) g.push(`Plătești restul când aprobi: ultima tranșă se cere la aprobarea site-ului, iar site-ul nu se publică până când Clientul nu apasă „Aprob site-ul”.`);
  if (X.signature && t.transe.length < 2) g.push(`Garanția direcției: Clientul alege dintre două direcții de design. Dacă nu îl convinge niciuna, AleSign propune încă un set. Dacă nici acesta nu îl convinge, proiectul se oprește, iar AleSign restituie integral sumele plătite pentru site, în 10 zile lucrătoare.`);
  if (X.signature && t.transe.length > 1) g.push(`Garanția direcției, în condițiile de la articolul 4.`);
  if (are('cinematic', 'magazin_cinematic')) g.push(`La Atelier, garanția direcției este Schița: Clientul vede direcțiile înainte să cumpere proiectul.`);
  if (siteTreapta && !X.reparatii) g.push(`Termenul, scris: pentru fiecare 5 zile lucrătoare de întârziere din vina AleSign, Clientul primește o lună de Care gratuită, la nivelul treptei, cel mult 3${X.gazduire === 'client_fisiere' ? ' (la site-ul găzduit de Client, contravaloarea ei, ca credit pe orice serviciu AleSign)' : ''}. Termenul se mută cu zilele în care AleSign așteaptă materiale, accese sau asset-uri.`);
  if (siteTreapta && !X.reparatii) g.push(`12 luni pentru defecte de funcționare, cu sau fără Care: AleSign repară gratuit. Sunt excluse conținutul schimbat de Client în afara formularelor puse la dispoziție de AleSign, funcțiile noi, platformele terților (Shopify și aplicațiile lui, aplicațiile de programări) și site-urile mutate pe altă găzduire sau modificate de alții.`);
  if (X.reparatii) g.push(`Reparații: 30 de zile de garanție pe reparațiile făcute. Înainte de lucru se confirmă un backup, iar la final Clientul primește raportul „înainte / după”, cu aceleași verificări măsurate.`);
  if (X.viteza) g.push(`Viteza: la predare, scorul PageSpeed pe mobil este peste 90 pe domeniul Clientului (mediana a 3 rulări). Dacă scade din cauza codului AleSign, AleSign repară în 5 zile lucrătoare. Sunt excluse conținutul și scripturile adăugate la cererea Clientului.`);
  if (siteTreapta && !X.reparatii) g.push(`Dovada: la predare, Clientul primește raportul verificărilor automate trecute de site (accesibilitate, viteză, securitate, conformitate legală, SEO tehnic, funcționare).`);
  if (X.magazin) g.push(`Comanda reală înainte de lansare: Clientul plasează o comandă cu cardul său pe magazinul încă protejat cu parolă, iar AleSign o rambursează; urmează 14 zile de supraveghere zilnică a comenzilor, facturilor și AWB-urilor.`);
  if (are('website')) g.push(`Urci fără pierdere: ce a plătit Clientul pe Website nou se scade integral din Signature sau Magazin, dacă trece la ele în 6 luni de la publicare.`);
  if (are('audit')) g.push(`Auditul se scade integral din orice serviciu AleSign cumpărat în 30 de zile.`);
  if (are('schita')) g.push(`Schița se scade integral din proiectul pe care îl recomandă (cel mult 50% din prețul proiectului), dacă proiectul se semnează în 30 de zile de la livrarea ei.`);
  if (d.dev_rezerva === true && (X.site || X.magazin)) g.push(`Continuitatea: dacă Alexandru lipsește, o persoană numită (dezvoltatorul de rezervă) preia Care-ul site-ului Clientului în cel mult 48 de ore. Exportul este disponibil oricând.`);
  if (X.fondator && X.signature) g.push(`Client fondator Signature: încă 6 luni de Care, gratuit, migrarea gratuită pe versiunea următoare a kitului și jurnalul construcției, publicat doar cu acordul Clientului.`);
  if (X.fondator && are('cinematic')) g.push(`Client fondator Cinematic: 3 luni de Care Plus, gratuit.`);
  g.push(`Garanțiile de mai sus sunt bonusuri, nu reduceri de preț, și se adaugă drepturilor pe care Clientul le are prin lege.`);
  return g;
}

export function anexa(d) {
  const X = profil(d);
  const { t, abon } = X;
  const include = (Array.isArray(d.include) ? d.include : []).filter((x) => !t.linii.some((l) => l.nume === x)); // fără dubluri cu liniile
  // termenii pe serviciu: fiecare linie cu treapta ei din „Cum se livrează”
  const servicii = [];
  for (const l of t.linii.filter((x) => ['pachet', 'modul'].includes(x.tip))) {
    const s = SERVICII[l.cod];
    if (!s) continue;
    servicii.push({ serviciu: l.nume, termen: X.fondator && s.fondator ? s.fondator : s.termen, runde: s.runde || '—', separat: s.separat || '—' });
  }
  const generic = abon
    ? [
        'Ziua 1–3 de la primirea materialelor: apel de pornire (15 minute), plan de lucru pentru prima lună.',
        X.site ? 'Site-ul (Refresh sau cel inclus în pachet) intră în lucru la termenul din tabelul de mai sus; fișa Google se pune la punct în primele 10 zile lucrătoare.' : null,
        'Ziua 10–30: primele materiale, publicate după verificarea lui Alexandru; Clientul le vede în spațiul lui.',
        // 29 nov. 2026 (SQL 159): ceasul contractului pornește în ziua plății; prima lună are toate postările din ofertă (nu mai e proporțională)
        include.some((x) => /postări/i.test(String(x))) ? 'Lunile abonamentului se numără din ziua plății: fiecare ține până în aceeași zi a lunii următoare, iar postările din ofertă se livrează toate în fiecare lună, începând cu prima.' : null,
        'Ziua 30 și apoi lunar: raportul lunar, în maximum 2 minute de citit.',
      ].filter(Boolean)
    : servicii.length
      ? []
      : [
          'Ziua 1–3 de la primirea materialelor: apel de pornire (15 minute) și confirmarea structurii.',
          'Ziua 4–15: lucrul și prima versiune, pe care Clientul o vede în spațiul lui.',
          'Până în ziua 20: o rundă de corecturi, dacă e nevoie, și livrarea.',
          'La final: predarea materialelor și a acceselor.',
        ];
  const totText = [
    t.lunar > 0 ? `Total lunar: ${nr(t.lunar)} lei${t.platitor ? ' + TVA' : ''}` : null,
    t.anual != null ? `Total anual (plată în avans): ${nr(t.anual)} lei${t.platitor ? ' + TVA' : ''}` : null,
    t.unic !== 0 ? `Total o dată: ${nr(t.unic)} lei${t.platitor ? ' + TVA' : ''}` : null,
    `Prima plată: ${nr(t.prima)} lei${t.platitor ? ` + TVA = ${nr(t.primaCuTva)} lei` : ''}`,
  ].filter(Boolean);
  const gaz = X.site ? { alesign: 'Găzduirea: la AleSign (Vercel AleSign, domeniul Clientului), prin serviciul Care.', client_vercel: 'Găzduirea: pe contul Vercel al Clientului, cu AleSign membru.', client_fisiere: 'Găzduirea: la Client, ca fișiere predate (fără Care).' }[X.gazduire] : null;
  const FO = fondatorDin(d);
  const fondatorPreturi = FO ? FO.preturi.map((p) => ({ nume: p.nume, anual: p.categorie === 'combo', lista: Number(p.lista), fondator: Number(p.fondator), procent: Number(p.procent), cu_adus: p.cu_adus != null ? Number(p.cu_adus) : null })) : [];
  return {
    titlu: FO ? `Anexa 1 · Fundația și prețurile tale de fondator` : `Anexa 1 · Oferta „${d.pachet_nume}” și termenii de îndeplinire`,
    fondator: FO, fondator_preturi: fondatorPreturi,
    linii: t.linii, totaluri: totText, include, servicii, termene: generic, gazduire: gaz,
    fondator_nota: FO ? `Prețurile de fondator sunt în lei, pe lună (lunare) sau pe an (anuale, plătite în avans), prețuri finale; valabile ${FO.luni} luni de la prima lună de abonament, pentru Fondatorul nr. ${FO.nr}, firma ${FO.firma || 'din contract'}. „Cu client adus”: cât plătește Clientul pe lună cât timp un client adus prin linkul lui rămâne client.` : '',
    nota: `Termenele se socotesc în zile lucrătoare și curg de la data de start${d.start_la ? ` (${dataRo(d.start_la)})` : ''}; se mută cu zilele în care AleSign așteaptă materiale, accese, aprobări sau asset-uri de la Client (articolul 5).${X.pf && !d.incepere_acord_la ? ' La Clientul consumator care nu a cerut începerea imediată, data de start este ziua de după termenul de retragere (articolul 15).' : ''} Liniile marcate „inclus” nu se facturează separat; liniile „listă de așteptare” nu fac obiectul contractului.`,
  };
}

// Anexa 2 (DPA, art. 28 GDPR) și, la consumator, Anexa 3 (formularul de retragere)
export const SUBIMPUTERNICITI = [
  ['Anthropic', 'modelele de inteligență artificială care scriu și verifică textele', 'SUA'],
  ['Vercel', 'găzduirea site-urilor și a paginilor AleSign', 'SUA, cu servere în UE'],
  ['Supabase', 'baza de date, fișierele și autentificarea', 'SUA (furnizorul); regiunea proiectului'],
  ['n8n', 'automatizările (fluxurile de lucru)', 'Germania'],
  ['Google', 'emailul (Gmail), fișa Google a Clientului', 'UE / SUA'],
  ['Brevo', 'trimiterea newsletterelor și, de când pornește Funnelul de cereri, a mesajelor către cei care au trimis o cerere pe site (confirmarea, reamintirea programării și, doar cu acordul lor, cererea de recenzie)', 'Franța'],
  ['Stripe', 'plățile cu cardul', 'Irlanda / SUA'],
  ['GitHub', 'codul site-urilor', 'SUA'],
  ['Oblio', 'facturile AleSign', 'România'],
  ['Meta', 'doar la campaniile de reclame ale Clientului', 'Irlanda / SUA'],
  ['serviciul de monitorizare și cel de raportare a erorilor', 'disponibilitatea site-ului și erorile tehnice, fără conținutul mesajelor', 'numele lor se comunică pe email înainte de folosire'],
];

export function anexe(d) {
  const P = d.prestator || {};
  const C = d.client || {};
  const pf = d.client_tip === 'persoana_fizica';
  const out = [];
  out.push({
    titlu: 'Anexa 2 · Acordul de prelucrare a datelor (art. 28 din Regulamentul (UE) 2016/679)',
    p: [
      `Părțile: Clientul, ca operator, și AleSign, ca persoană împuternicită. Acordul se aplică în măsura în care serviciile din Anexa 1 implică date personale ale clienților, pacienților, abonaților sau vizitatorilor Clientului și durează cât contractul, plus perioada de predare.`,
      `Ce date și ale cui: vizitatorii site-ului care trimit formularul sau o cerere (nume, telefon, email, mesajul, intervalul preferat), abonații newsletterului (email, nume, dovada consimțământului), clienții cărora li se cere o recenzie (nume, email sau telefon), persoanele care comentează pe paginile Clientului. Nu se prelucrează date de sănătate sau alte categorii speciale de date.`,
      `Scopul: transmiterea cererilor către Client, trimiterea newsletterelor și a cererilor de recenzii doar către persoanele care au acceptat, răspunsurile automate, confirmarea cererii și reamintirea programării (de când pornește Funnelul de cereri), rapoartele agregate. AleSign nu folosește datele în alt scop, nu le vinde și nu antrenează modele de inteligență artificială pe ele. Mesajele din formulare nu trec prin modelele de inteligență artificială; excepția este un asistent sau un răspuns automat cerut de Client, doar cu câmpurile necesare.`,
      `Sub-împuterniciții de mai jos sunt autorizați de Client prin acest acord. AleSign anunță pe email, cu cel puțin 15 zile înainte, orice sub-împuternicit nou sau înlocuit; Clientul se poate opune motivat, iar dacă nu se găsește o soluție, poate înceta serviciul afectat fără costuri. AleSign impune fiecăruia obligații de protecție a datelor cel puțin egale cu cele din acest acord.`,
      `Transferul în afara Spațiului Economic European (în special în SUA) se face doar către furnizori certificați în cadrul EU-U.S. Data Privacy Framework sau pe baza clauzelor contractuale standard aprobate de Comisia Europeană, după caz.`,
      `Securitatea: acces doar pentru persoanele care au nevoie, cu autentificare în doi pași pe conturile principale; chei și tokenuri păstrate criptat; conexiuni criptate; jurnalul accesărilor; backup; date fictive la testare. Persoanele care au acces la date sunt obligate la confidențialitate.`,
      `Incidentele: AleSign anunță Clientul în cel mult 24 de ore de la aflarea unui incident care atinge datele, cu ce se știe (ce date, câte persoane, ce s-a făcut) și îl ajută la notificarea către ANSPDCP (72 de ore) și, unde e cazul, către persoanele vizate.`,
      `Drepturile persoanelor: AleSign ajută Clientul să răspundă cererilor de acces, rectificare, ștergere, restricționare, portabilitate și opoziție, de regulă în 5 zile lucrătoare de la cerere. Dezabonarea funcționează în orice email trimis.`,
      `La încetare: AleSign predă Clientului datele (export) și le șterge în cel mult 90 de zile, cu excepția celor pe care legea îl obligă să le păstreze (contracte, facturi). La cerere, confirmă ștergerea în scris.`,
      `Verificarea: AleSign pune la dispoziția Clientului, la cerere, informațiile necesare pentru a demonstra respectarea acestui acord.`,
    ],
    lista: SUBIMPUTERNICITI.map(([n, ce, unde]) => `${n}: ${ce} (${unde})`),
  });
  if (pf) out.push({
    titlu: 'Anexa 3 · Formularul de retragere',
    p: [
      `Se completează și se trimite doar dacă Clientul dorește să se retragă din contract. Retragerea se poate face și direct, din funcția „Mă retrag din contract” de pe pagina contractului.`,
      `Către ${gol(P.denumire, 'AleSign&Co SRL')}, ${gol(P.adresa)}, email ${gol(P.email, 'info@alesign.net')}:`,
      `Prin prezenta vă notific că mă retrag din contractul ${d.numar || '[numărul]'} privind prestarea serviciilor „${d.pachet_nume || ''}”, încheiat la data de ${d.semnat_la ? dataRo(d.semnat_la) : '[data]'}.`,
      `Numele: ${gol(C.denumire, '[numele și prenumele]')}. Adresa: ${gol(C.adresa)}. Semnătura (doar pe hârtie): ____________. Data: ____________.`,
    ],
  });
  return out;
}

export function antet(d) {
  return { numar: d.numar || '', data: dataRo(d.semnat_la || d.trimis_la || new Date()), titlu: 'Contract de prestări servicii' };
}
