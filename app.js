'use strict';

/* =========================================================
   Einstellungen
   ========================================================= */
const KONFIG = {
  jahr: 2026,
  name: 'Baby',
  inhalte: 'tage',          // hier liegen die freigeschalteten Türchen (wird hochgeladen)
  entwuerfe: 'entwuerfe',   // deine Entwürfe (nur lokal, nie hochladen)
};

const params = new URLSearchParams(location.search);
// ?vorschau  → lädt Inhalte aus entwuerfe/ (nur lokal sinnvoll)
// ?tag=12    → tut so, als wäre heute der 12. Dezember
// ?reset     → vergisst, welche Türchen schon geöffnet wurden
const VORSCHAU = params.has('vorschau');

/* =========================================================
   Hilfsfunktionen
   ========================================================= */
const $ = (s) => document.querySelector(s);
const warte = (ms) => new Promise((r) => setTimeout(r, ms));

const speicher = {
  lesen(k, f) { try { const v = localStorage.getItem(k); return v == null ? f : JSON.parse(v); } catch { return f; } },
  schreiben(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* egal */ } },
  leeren() { try { Object.keys(localStorage).filter((k) => k.startsWith('advent-')).forEach((k) => localStorage.removeItem(k)); } catch { /* egal */ } },
};
if (params.has('reset')) speicher.leeren();

function el(tag, props = {}, ...kinder) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k === 'text') e.textContent = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const kind of kinder.flat()) if (kind != null && kind !== false) e.append(kind);
  return e;
}

function absaetze(text) {
  return String(text || '').split(/\n\s*\n/).map((a) => {
    const p = el('p');
    a.split('\n').forEach((zeile, i) => { if (i) p.append(el('br')); p.append(zeile); });
    return p;
  });
}

function zufall(seed) {
  let s = seed;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}

/* =========================================================
   Datum
   ========================================================= */
const LOKAL = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);

function berechneHeute() {
  // ?tag=… funktioniert nur lokal, damit online niemand vorspulen kann
  if (LOKAL && params.has('tag')) return Math.max(0, Math.min(24, parseInt(params.get('tag'), 10) || 0));
  const d = new Date(Date.now() - 4 * 60 * 60 * 1000); // 4 Uhr morgens ist der Tag schon da
  if (d < new Date(KONFIG.jahr, 11, 1)) return 0;
  if (d.getFullYear() === KONFIG.jahr && d.getMonth() === 11) return Math.min(d.getDate(), 24);
  return 24;
}
let heute = berechneHeute();
const offen = new Set(speicher.lesen('advent-offen', []));
// Nur lokal zum Testen: ?offen=12 tut so, als wären die Türchen 1–12 schon geöffnet
if (LOKAL && params.has('offen')) {
  const bis = parseInt(params.get('offen'), 10) || 0;
  offen.clear();
  for (let t = 1; t <= bis; t++) offen.add(t);
}
function merkeOffen(tag) { offen.add(tag); speicher.schreiben('advent-offen', [...offen]); }

/* =========================================================
   Szene aufbauen
   ========================================================= */
// Klassisch: Rot, Gold, Silber (Nummer auf hellen Kugeln dunkel)
const FARBEN_KUGEL = [['#b3202a', false], ['#d4a437', true], ['#c3c7cf', true], ['#8c1a22', false]];

const DRAUSSEN = [
  // s = Größe; die Fenster neben der Tür sind kleiner, damit offene Läden nicht in die Tür ragen
  { tag: 1, typ: 'fenster', x: 92, y: 600, s: 0.78 },
  { tag: 2, typ: 'fenster', x: 308, y: 600, s: 0.78 },
  { tag: 3, typ: 'fenster', x: 125, y: 470, s: 0.84 },
  { tag: 4, typ: 'fenster', x: 275, y: 470, s: 0.84 },
  { tag: 5, typ: 'fenster', x: 200, y: 350, s: 0.6 },
];

const KUGEL_REIHEN = [
  { y: 300, x: [265, 305] },
  { y: 395, x: [243, 285, 327] },
  { y: 495, x: [222, 264, 306, 348] },
  { y: 600, x: [201, 243, 285, 327, 369] },
];
const DRINNEN = [{ tag: 6, typ: 'stiefel', x: 178, y: 678, s: 0.9 }];
// Kleine Verschiebungen und Größenunterschiede, damit die Kugeln nicht wie ein Raster hängen
const KUGEL_VERSATZ = [
  [-3, 4, 1], [4, -6, 0.9],
  [-2, 6, 1.05], [3, -8, 0.92], [-1, 5, 1],
  [3, -4, 0.95], [-4, 9, 1.08], [5, -5, 0.9], [-2, 7, 1],
  [14, -4, 1], [-3, 8, 0.92], [2, -3, 1.08], [-6, 6, 0.95], [-16, -4, 0.95],
];
let kugelTag = 7;
KUGEL_REIHEN.forEach((r) => r.x.forEach((x) => {
  const [dx, dy, s] = KUGEL_VERSATZ[kugelTag - 7];
  const [farbe, hell] = FARBEN_KUGEL[kugelTag % FARBEN_KUGEL.length];
  DRINNEN.push({ tag: kugelTag, typ: 'kugel', x: x + dx + 16, y: r.y + dy, s, farbe, hell });
  kugelTag++;
}));
DRINNEN.push(
  { tag: 21, typ: 'schlittschuhe', x: 32, y: 280, s: 0.72 },
  { tag: 22, typ: 'socke', x: 58, y: 480, s: 0.78, farbe: '#b83a3a' },
  { tag: 23, typ: 'socke', x: 146, y: 480, s: 0.78, farbe: '#2f6b4f' },
  { tag: 24, typ: 'geschenk', x: 282, y: 712, s: 1.12 },
);

const ZEICHNEN = {
  fenster: (t) => `
    <rect class="glow" x="-62" y="-64" width="124" height="128" fill="url(#glow)"/>
    <g class="beweg">
      <rect x="-36" y="-44" width="72" height="88" rx="5" fill="#f2ede2"/>
      <rect x="-36" y="-44" width="72" height="5" fill="#05081a" opacity=".25"/>
      <rect x="-30" y="-38" width="60" height="76" fill="#3a2618"/>
      <rect class="licht" x="-30" y="-38" width="60" height="76" fill="url(#fensterlicht)"/>
      <path d="M0 -38V38M-30 0H30" stroke="#f2ede2" stroke-width="3.5"/>
      <g class="laden laden-l">
        <rect x="-30" y="-38" width="30" height="76" fill="#2f5a45" stroke="#1d3a2b" stroke-width="1.5"/>
        <path d="M-26 -28h22M-26 -18h22M-26 -8h22M-26 2h22M-26 12h22M-26 22h22M-26 32h22" stroke="#1d3a2b" stroke-width="1.5"/>
        <path class="lamellen" d="M-26 -26h22M-26 -16h22M-26 -6h22M-26 4h22M-26 14h22M-26 24h22M-26 34h22" stroke="#ffd27a" stroke-width="1.6"/>
      </g>
      <g class="laden laden-r">
        <rect x="0" y="-38" width="30" height="76" fill="#2f5a45" stroke="#1d3a2b" stroke-width="1.5"/>
        <path d="M4 -28h22M4 -18h22M4 -8h22M4 2h22M4 12h22M4 22h22M4 32h22" stroke="#1d3a2b" stroke-width="1.5"/>
        <path class="lamellen" d="M4 -26h22M4 -16h22M4 -6h22M4 4h22M4 14h22M4 24h22M4 34h22" stroke="#ffd27a" stroke-width="1.6"/>
      </g>
      <path class="spalt" d="M0 -37V37" stroke="#ffcf73" stroke-width="1.6"/>
      <text class="nummer" y="-13" font-size="22">${t}</text>
      <path d="M-43 49 Q-44 40 -34 40 Q-20 36 -6 40 Q8 36 22 40 Q36 37 43 42 Q46 49 40 49Z" fill="#f7faff"/>
    </g>
    <rect class="treffer" x="-48" y="-52" width="96" height="108"/>`,

  rund: (t) => `
    <circle class="glow" r="58" fill="url(#glow)"/>
    <g class="beweg">
      <circle r="31" fill="#f2ede2"/>
      <circle r="25" fill="#16223f"/>
      <circle class="licht" r="25" fill="url(#fensterlicht)"/>
      <path class="licht" d="M0 -10 l3 7 7 1 -5 5 1.5 7 -6.5 -3.5 -6.5 3.5 1.5 -7 -5 -5 7 -1z" fill="#fff6d0"/>
      <path d="M0 -25V25M-25 0H25" stroke="#f2ede2" stroke-width="3"/>
      <circle class="deckel" r="25" fill="#2f5a45" stroke="#1d3a2b" stroke-width="1.5"/>
      <g class="lamellen deckel" fill="none" stroke="#ffd27a" stroke-width="1.6">
        <circle r="24"/><path d="M-17 -8h34M-20 0h40M-17 8h34M-10 16h20M-10 -16h20"/>
      </g>
      <text class="nummer fenster-nr" y="8" font-size="22">${t}</text>
    </g>
    <circle class="treffer" r="38"/>`,

  stiefel: (t) => `
    <circle class="glow" cx="8" cy="-8" r="62" fill="url(#glow2)"/>
    <g class="beweg">
      <path d="M-4 -40 v-16 q0 -10 9 -10 q9 0 9 8" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/>
      <path d="M-4 -40 v-16 q0 -10 9 -10 q9 0 9 8" stroke="#d63a3a" stroke-width="5" fill="none" stroke-dasharray="3 4" stroke-linecap="round"/>
      <path d="M-16 -30 h32 v32 q0 6 7 9 l16 5 q10 4 9 14 h-64 q-3 -6 0 -14z" fill="#c0392b"/>
      <path d="M-18 26 h66 v5 h-66z" fill="#3a2418"/>
      <rect x="-21" y="-42" width="42" height="15" rx="7" fill="#fbfbf7"/>
      <text class="nummer" y="-30.5" font-size="13" fill="#b03a2e">${t}</text>
    </g>
    <rect class="treffer" x="-32" y="-74" width="88" height="110"/>`,

  kugel: (t, o) => `
    <circle class="glow" r="32" fill="url(#glow2)"/>
    <g class="beweg">
      <line x1="0" y1="-27" x2="0" y2="-18" stroke="#d9c27a" stroke-width="1.2"/>
      <rect x="-4" y="-20" width="8" height="5" rx="1.5" fill="#d9b24a"/>
      <circle r="16" fill="${o.farbe}"/>
      <circle r="16" fill="url(#kugelglanz)"/>
      <text class="nummer${o.hell ? ' hell' : ''}" y="5" font-size="14">${t}</text>
    </g>
    <circle class="treffer" r="21"/>`,

  schlittschuhe: (t) => {
    const schuh = (x, y) => `
      <g transform="translate(${x} ${y})">
        <path d="M-12 0 h20 v26 q0 6 9 8 l9 3 q7 2 7 9 v4 h-45z" fill="#f4f1ea" stroke="#c9c2b3" stroke-width="1.5"/>
        <path d="M-6 6 l10 4 M-6 12 l10 4 M-6 18 l10 4" stroke="#b8442f" stroke-width="1.5"/>
        <path d="M-8 50 v4 M24 50 v4" stroke="#8c96a6" stroke-width="2.5"/>
        <path d="M-16 55 h46 q5 0 5 -5" stroke="#aeb8c8" stroke-width="3" fill="none" stroke-linecap="round"/>
      </g>`;
    return `
      <rect class="glow" x="-70" y="-30" width="140" height="180" fill="url(#glow2)"/>
      <ellipse cx="1" cy="3" rx="4" ry="2" fill="#000" opacity=".35"/>
      <circle r="3.6" fill="#9aa0aa"/>
      <circle cx="-1" cy="-1" r="1.2" fill="#e6e9ee"/>
      <g class="beweg">
        <path d="M0 0 L-26 56 M0 0 L12 66" stroke="#e9e2d0" stroke-width="1.5"/>
        ${schuh(-22, 56)}
        ${schuh(14, 66)}
        <circle cx="0" cy="26" r="12" fill="#f6e7c1" stroke="#c9a64a" stroke-width="1.5"/>
        <text class="nummer" y="30.5" font-size="12" fill="#7a3d12">${t}</text>
      </g>
      <rect class="treffer" x="-44" y="-6" width="96" height="134"/>`;
  },

  socke: (t, o) => `
    <rect class="glow" x="-50" y="-20" width="110" height="130" fill="url(#glow2)"/>
    <g class="beweg">
      <path d="M-14 0 h28 v52 q0 6 6 10 l10 6 q9 7 2 15 q-7 6 -17 2 l-26 -12 q-9 -5 -9 -15z" fill="${o.farbe}"/>
      <path d="M-6 20 h12 M-6 32 h12 M-6 44 h12" stroke="#fff" stroke-width="2" opacity=".45"/>
      <rect x="-18" y="-6" width="36" height="17" rx="6" fill="#fbfbf7"/>
      <text class="nummer" y="7.5" font-size="12" fill="#7a3d12">${t}</text>
    </g>
    <rect class="treffer" x="-24" y="-12" width="60" height="100"/>`,

  geschenk: (t) => `
    <rect class="glow" x="-95" y="-95" width="190" height="170" fill="url(#glow2)"/>
    <g class="beweg">
      <rect x="-52" y="-28" width="104" height="60" rx="4" fill="#b8322c"/>
      <rect x="-57" y="-43" width="114" height="18" rx="4" fill="#cf3f37"/>
      <rect x="-52" y="-28" width="104" height="60" rx="4" fill="url(#kaminschatten)" opacity=".35"/>
      <rect x="-7" y="-43" width="14" height="75" fill="url(#goldband)"/>
      <rect x="-52" y="-2" width="104" height="10" fill="url(#goldband)"/>
      <path d="M0 -43 q-30 -30 -36 -6 q4 13 36 6z M0 -43 q30 -30 36 -6 q-4 13 -36 6z" fill="url(#goldband)" stroke="#b88424" stroke-width="1.2"/>
      <path d="M0 -42 q-8 14 -16 22 M0 -42 q8 14 16 22" stroke="url(#goldband)" stroke-width="5" fill="none" stroke-linecap="round"/>
      <circle cy="-43" r="6.5" fill="url(#goldband)" stroke="#b88424" stroke-width="1"/>
      <path class="glanz" d="M-22 -58 l1.5 4 4 1.5 -4 1.5 -1.5 4 -1.5 -4 -4 -1.5 4 -1.5z" fill="#fff"/>
      <path class="glanz g2" d="M24 -54 l1.2 3 3 1.2 -3 1.2 -1.2 3 -1.2 -3 -3 -1.2 3 -1.2z" fill="#fff"/>
      <rect x="16" y="0" width="30" height="20" rx="3" fill="#fbf5e6"/>
      <text class="nummer" x="31" y="15" font-size="13" fill="#8f1f1f">${t}</text>
    </g>
    <rect class="treffer" x="-62" y="-76" width="124" height="112"/>`,
};

function bauTueren(liste, ziel, extraKlasse) {
  $(ziel).innerHTML = liste.map((o) =>
    `<g class="tuer ${o.typ} ${extraKlasse}" data-tag="${o.tag}" transform="translate(${o.x} ${o.y})${o.s ? ` scale(${o.s})` : ''}" tabindex="0" role="button">${ZEICHNEN[o.typ](o.tag, o)}</g>`
  ).join('');
}

function bauDeko() {
  const r = zufall(7);
  let sterne = '';
  for (let i = 0; i < 220; i++) {
    const x = -900 + r() * 2200, y = -500 + r() * 1000;
    if (y > 560 || (Math.hypot(x - 322, y - 108) < 60)) continue;
    sterne += `<circle class="stern-punkt" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(0.5 + r() * 1.3).toFixed(2)}" fill="#fff" style="animation-delay:${(-r() * 3).toFixed(2)}s;animation-duration:${(2 + r() * 3).toFixed(2)}s"/>`;
  }
  $('#sterne').innerHTML = sterne;

  const farben = ['#ff5a5a', '#ffd25a', '#5ad1ff', '#7dff8a'];
  const warm = ['#ffd98a', '#ffe7b3'];
  const birnen = (punkte, warmweiss) => punkte.map(([x, y], i) =>
    `<circle class="birne" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${warmweiss ? 3 : 3.4}" fill="${warmweiss ? warm[i % 2] : farben[i % 4]}" style="animation-delay:${(i * 0.23).toFixed(2)}s"/>`).join('');
  // Punkte mit gleichem Abstand entlang eines Pfads, inklusive Anfang und Ende
  const entlang = (pfad, abstand) => {
    const laenge = pfad.getTotalLength();
    const n = Math.max(1, Math.round(laenge / abstand));
    return Array.from({ length: n + 1 }, (_, i) => { const p = pfad.getPointAtLength((laenge * i) / n); return [p.x, p.y]; });
  };
  const linie = (a, b, n) => Array.from({ length: n }, (_, i) => [a[0] + (b[0] - a[0]) * i / (n - 1), a[1] + (b[1] - a[1]) * i / (n - 1)]);
  const dachPunkte = [...linie([30, 416], [194, 266], 10), ...linie([206, 266], [370, 416], 10)];
  $('#lichter').innerHTML = birnen(dachPunkte);
  // Draht zwischen den Birnen, leicht durchhängend
  let draht = `M${dachPunkte[0][0]} ${dachPunkte[0][1]}`;
  for (let i = 1; i < dachPunkte.length; i++) {
    const [ax, ay] = dachPunkte[i - 1], [bx, by] = dachPunkte[i];
    draht += ` Q${((ax + bx) / 2).toFixed(1)} ${((ay + by) / 2 + 4).toFixed(1)} ${bx.toFixed(1)} ${by.toFixed(1)}`;
  }
  $('#lichterdraht').setAttribute('d', draht);

  // Lichter in der Türgirlande
  $('#tuerlichter').innerHTML = birnen(entlang($('#vordachpfad'), 14));

  // Lichterkette und Perlenkette um den Baum: Enden liegen innerhalb der Silhouette,
  // links etwas höher als rechts, damit es aussieht, als würde sie sich um den Baum wickeln
  const GIRLANDEN = [[282, 33, 296], [374, 48, 390], [464, 58, 480], [558, 61, 574]];
  const bx = 301;
  $('#baumlametta').innerHTML = GIRLANDEN.map(([y, hb, mitte]) =>
    `<path d="M${bx - hb} ${y - 4} Q${bx} ${2 * mitte - y} ${bx + hb} ${y + 4}"/>`).join('');
  const baum = [];
  document.querySelectorAll('#baumlametta path').forEach((p) => baum.push(...entlang(p, 13)));
  $('#baumlichter').innerHTML = birnen(baum, true);

  $('#girlandenlichter').innerHTML = birnen(entlang($('#girlandenpfad'), 13), true);

  // Schneedecke auf dem Dach mit weich hängender Unterkante
  const rs = zufall(11);
  const kante = (p, q, n) => {
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const d = [(q[0] - p[0]) / len, (q[1] - p[1]) / len], senk = [d[1], -d[0]];
    let s = '';
    for (let i = 1; i <= n; i++) {
      const a = [p[0] + (q[0] - p[0]) * (i - 1) / n, p[1] + (q[1] - p[1]) * (i - 1) / n];
      const b = [p[0] + (q[0] - p[0]) * i / n, p[1] + (q[1] - p[1]) * i / n];
      const beule = 2.5 + rs() * 5;
      const c = [(a[0] + b[0]) / 2 + senk[0] * beule * 2, (a[1] + b[1]) / 2 + senk[1] * beule * 2];
      s += ` Q${c[0].toFixed(1)} ${c[1].toFixed(1)} ${b[0].toFixed(1)} ${b[1].toFixed(1)}`;
    }
    return s;
  };
  $('#dachschnee-form').setAttribute('d',
    'M12 410 Q6 400 18 396 L195 236 Q200 231 205 236 L382 396 Q394 400 388 410 L378 414' +
    kante([378, 414], [200, 260], 10) + kante([200, 260], [22, 414], 10) + ' Q14 416 12 410Z');

  // Senkrechte Holzbretter an Wand und Giebel
  let bretter = '';
  for (let x = 64; x < 340; x += 12) {
    const yOben = Math.max(398, 272 + Math.abs(x - 200) * (128 / 144));
    if (Math.abs(x - 200) < 144) bretter += `M${x} ${(272 + Math.abs(x - 200) * (128 / 144)).toFixed(1)} V398 `;
    bretter += `M${x} ${yOben.toFixed(1)} V668 `;
  }
  $('#bretter').innerHTML = `<path d="${bretter}"/>`;

  // Glitzer im Schnee
  const rg = zufall(5);
  let glitzer = '';
  for (let i = 0; i < 26; i++) {
    const x = -60 + rg() * 520, y = 696 + rg() * 110;
    glitzer += `<circle class="stern-punkt" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(0.6 + rg() * 0.8).toFixed(2)}" fill="#fff" style="animation-delay:${(-rg() * 3).toFixed(2)}s;animation-duration:${(1.5 + rg() * 2.5).toFixed(2)}s"/>`;
  }
  $('#glitzer').innerHTML = glitzer;

  // Drinnen: Dielen in Perspektive
  let dielen = '';
  const fx = 200, fy = 430;
  for (let xb = -1600; xb <= 2000; xb += 70) {
    const x0 = fx + (xb - fx) * (652 - fy) / (1400 - fy);
    dielen += `M${x0.toFixed(1)} 652 L${xb} 1400 `;
  }
  [668, 692, 724, 766, 820, 890].forEach((y) => { dielen += `M-2000 ${y} H2400 `; });
  // Deckenbalken, die zum selben Fluchtpunkt laufen wie die Dielen
  let balken = '';
  const k = (232 + 300) / (fy - 232);
  for (let x = -260; x <= 660; x += 74) {
    const xo = x + (x - fx) * k, b0 = 7, b1 = 7 * (1 + k);
    balken += `<path d="M${x - b0} 232 L${x + b0} 232 L${(xo + b1).toFixed(1)} -300 L${(xo - b1).toFixed(1)} -300Z" fill="#55331c"/>`;
    balken += `<path d="M${x - b0} 232 L${(xo - b1).toFixed(1)} -300" stroke="#7a4e2c" stroke-width="1.5"/>`;
    balken += `<path d="M${x + b0} 232 L${(xo + b1).toFixed(1)} -300" stroke="#1c0f08" stroke-width="1.5"/>`;
  }
  $('#balken').innerHTML = balken;
  $('#dielen').innerHTML = `<path d="${dielen}" stroke="#1c0f07" stroke-width="1.2" opacity=".55" fill="none"/>`;

  // Drinnen: Tannenbaum mit Zweigspitzen und Nadeln
  const rb = zufall(3);
  const cx = 301;
  const ebenen = [[400, 660, 114], [320, 540, 100], [240, 430, 76], [175, 330, 54]];
  let baumSvg = '';
  ebenen.forEach(([oben, unten, hb]) => {
    const rand = (seite) => {
      let s = '';
      const k = 4;
      for (let i = 1; i <= k; i++) {
        const t = i / k;
        const x = cx + seite * hb * t, y = oben + (unten - oben) * t;
        if (i < k) s += ` L${x.toFixed(1)} ${y.toFixed(1)} L${(x - seite * 9).toFixed(1)} ${(y + 2).toFixed(1)}`;
        else s += ` L${x.toFixed(1)} ${y.toFixed(1)}`;
      }
      return s;
    };
    const links = rand(-1).split(' L').filter(Boolean).reverse().map((p) => 'L' + p).join(' ');
    let unterkante = '';
    const n = Math.round((2 * hb) / 17);
    for (let i = 1; i <= n; i++) {
      const xa = cx + hb - (2 * hb) * (i - 1) / n, xe = cx + hb - (2 * hb) * i / n;
      unterkante += ` Q${((xa + xe) / 2).toFixed(1)} ${(unten + 9 + rb() * 5).toFixed(1)} ${xe.toFixed(1)} ${(unten - 3).toFixed(1)}`;
    }
    baumSvg += `<path d="M${cx} ${oben}${rand(1)}${unterkante} ${links} Z" fill="url(#baumgruen)"/>`;
    // Nadelstriche
    let nadeln = '';
    for (let i = 0; i < 26; i++) {
      const t = 0.15 + rb() * 0.8, y = oben + (unten - oben) * t;
      const breite = hb * t * 0.85, x = cx + (rb() * 2 - 1) * breite;
      nadeln += `M${x.toFixed(1)} ${y.toFixed(1)} l${(x < cx ? -6 : 6)} 5 `;
    }
    baumSvg += `<path d="${nadeln}" stroke="#4f9a6c" stroke-width="1.4" stroke-linecap="round" opacity=".35" fill="none"/>`;
  });
  $('#baum').innerHTML = baumSvg;

  // Drinnen: Lichter an der Kamingirlande
  $('#simslichter').innerHTML = birnen(entlang($('#simspfad'), 15), true);

  // Drinnen: Schneeflocken vor dem Fenster
  const rf = zufall(9);
  let flocken = '';
  for (let i = 0; i < 18; i++) {
    flocken += `<circle class="flocke" cx="${(156 + rf() * 68).toFixed(1)}" cy="${(278 + rf() * 20).toFixed(1)}" r="${(0.8 + rf() * 1.2).toFixed(2)}" style="animation-delay:${(-rf() * 8).toFixed(2)}s;animation-duration:${(5 + rf() * 4).toFixed(2)}s"/>`;
  }
  $('#fensterflocken').innerHTML = flocken;
}

/* =========================================================
   Zustand anzeigen
   ========================================================= */
let szene = 'draussen';

// Das Haus wächst mit: je mehr Türchen offen sind, desto mehr Lichter und Deko
function zeigeFortschritt() {
  const anzahl = [...offen].filter((t) => t <= heute).length;
  document.querySelectorAll('.fortschritt[data-ab]').forEach((e) => e.classList.toggle('da', anzahl >= +e.dataset.ab));
  ['#lichter', '#tuerlichter', '#baumlichter', '#girlandenlichter', '#simslichter'].forEach((sel) => {
    const birnen = document.querySelectorAll(`${sel} .birne`);
    // Ein paar brennen schon am Anfang, am 24. alle
    const an = Math.ceil((birnen.length * (anzahl + 1)) / 25);
    // Gleichmäßig verteilt einschalten statt von links nach rechts (11 ist zu allen Längen teilerfremd)
    birnen.forEach((b, i) => b.classList.toggle('aus', ((i * 11) % birnen.length) >= an));
  });

  // Tag vor der Ankunft: Flugzeug am Himmel. Ab der Ankunft: zwei Paar Schuhe vor der Tür
  $('#flugzeug').style.display = heute === 18 ? '' : 'none';
  $('#schuhe').style.display = heute >= 19 ? '' : 'none';

  // Bilderrahmen zeigt das zuletzt geöffnete Foto
  const rahmen = speicher.lesen('advent-rahmen', null);
  const bild = $('#rahmenbild');
  if (rahmen && rahmen.src && rahmen.tag <= heute) {
    bild.setAttribute('href', rahmen.src);
    $('#rahmenherz').style.display = 'none';
    $('#bilderrahmen').classList.add('hat-bild');
  } else {
    bild.removeAttribute('href');
    $('#rahmenherz').style.display = '';
    $('#bilderrahmen').classList.remove('hat-bild');
  }
}

function aktualisiere() {
  document.querySelectorAll('.tuer[data-tag]').forEach((e) => {
    const t = +e.dataset.tag;
    const frei = t <= heute;
    const auf = frei && offen.has(t);
    e.classList.toggle('gesperrt', !frei);
    e.classList.toggle('offen', auf);
    e.classList.toggle('heute', frei && !auf && t === heute);
    e.classList.toggle('verfuegbar', frei && !auf && t !== heute);
    e.setAttribute('aria-label', `Türchen ${t}${frei ? (auf ? ' (schon geöffnet)' : '') : ' (noch verschlossen)'}`);
  });

  const haustuer = $('#haustuer');
  haustuer.classList.toggle('bereit', heute >= 6);
  haustuer.setAttribute('aria-label', heute >= 6 ? 'Haustür – hineingehen' : 'Haustür (öffnet sich an Nikolaus)');
  $('#stern').classList.toggle('leuchtet', heute >= 24);
  zeigeFortschritt();

  const tage = (n) => `${n} ${n === 1 ? 'Tag' : 'Tage'}`;
  $('#countdown').textContent =
    heute < 1 ? 'Ab dem 1. Dezember geht es los' :
    heute < 19 ? `Noch ${tage(19 - heute)} bis wir knuddeln` :
    heute === 19 ? 'Guten Flug, Baby ich liebe dich ❤️' :
    heute < 24 ? `Noch ${tage(24 - heute)} bis Heiligabend` :
    `Frohe Weihnachten, Baby ❤️`;

  // Drinnen steht unten der Zurück-Knopf, deshalb dort kein Tipp
  let tipp = '';
  if (heute < 1) tipp = 'Bald geht es los ❤️';
  else if (szene === 'draussen') {
    if (heute <= 5) tipp = offen.has(heute) ? '' : 'Tipp aufs Fenster';
    else tipp = 'Komm rein baby ❤️';
  }
  $('#tipp').textContent = tipp;
}

/* =========================================================
   Interaktion
   ========================================================= */
let toastTimer;
function toast(text) {
  const t = $('#toast');
  t.textContent = text;
  t.classList.add('zeigen');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('zeigen'), 2600);
}

function wackeln(e) {
  e.classList.remove('wackeln');
  void e.getBoundingClientRect();
  e.classList.add('wackeln');
  setTimeout(() => e.classList.remove('wackeln'), 500);
}

function schlafen(n) {
  if (n <= 1) return 'Morgen darfst du hier rein ❤️';
  return `Noch ${n} Mal schlafen ❤️`;
}

let beschaeftigt = false;

async function tuerGeklickt(e) {
  if (beschaeftigt) return;
  const tag = +e.dataset.tag;
  if (tag > heute) {
    wackeln(e);
    toast(heute < 1 ? 'Ab dem 1. Dezember ❤️' : schlafen(tag - heute));
    return;
  }
  beschaeftigt = true;
  const warSchonOffen = offen.has(tag);
  merkeOffen(tag);
  e.classList.add('oeffnet');
  aktualisiere();
  const r = e.getBoundingClientRect();
  if (!warSchonOffen) konfetti(r.left + r.width / 2, r.top + r.height / 2, 26);
  await warte(warSchonOffen ? 250 : 750);
  e.classList.remove('oeffnet');
  beschaeftigt = false;
  zeigeInhalt(tag, e);
}

async function reingehen() {
  if (beschaeftigt) return;
  const tuer = $('#haustuer');
  if (heute < 6) {
    wackeln(tuer);
    toast(heute < 1 ? 'Die Tür öffnet sich an Nikolaus 🎅' : `Die Tür öffnet sich an Nikolaus 🎅 – ${schlafen(6 - heute).replace(' ❤️', '')}`);
    return;
  }
  beschaeftigt = true;
  const draussen = $('#szene-draussen');
  const r = tuer.getBoundingClientRect();
  const s = draussen.getBoundingClientRect();
  draussen.style.transformOrigin = `${r.left - s.left + r.width / 2}px ${r.top - s.top + r.height * 0.6}px`;
  tuer.classList.add('auf');
  await warte(650);
  draussen.classList.add('zoom');
  $('#blitz').classList.add('an');
  await warte(900);
  wechsleSzene('drinnen', true);
  draussen.classList.remove('zoom');
  tuer.classList.remove('auf');
  await warte(150);
  $('#blitz').classList.remove('an');
  beschaeftigt = false;
}

function wechsleSzene(ziel, sofort) {
  szene = ziel;
  const d = $('#szene-draussen'), i = $('#szene-drinnen');
  if (sofort) { d.style.transition = i.style.transition = 'none'; }
  d.classList.toggle('aktiv', ziel === 'draussen');
  i.classList.toggle('aktiv', ziel === 'drinnen');
  if (sofort) { void d.getBoundingClientRect(); d.style.transition = i.style.transition = ''; }
  $('#schnee').classList.toggle('weg', ziel !== 'draussen');
  $('#zurueck').hidden = ziel !== 'drinnen';
  aktualisiere();
}

document.addEventListener('click', (ev) => {
  const tuer = ev.target.closest('.tuer[data-tag]');
  if (tuer) return tuerGeklickt(tuer);
  if (ev.target.closest('#haustuer')) return reingehen();
  const rahmen = ev.target.closest('#bilderrahmen.hat-bild');
  if (rahmen) {
    const r = speicher.lesen('advent-rahmen', null);
    if (r && r.tag <= heute) zeigeInhalt(r.tag, rahmen);
  }
});
document.addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape' && !$('#modal').hidden) return schliesseModal();
  if (ev.key !== 'Enter' && ev.key !== ' ') return;
  const t = document.activeElement;
  if (t && t.matches && t.matches('.tuer[data-tag]')) { ev.preventDefault(); tuerGeklickt(t); }
  else if (t && t.id === 'haustuer') { ev.preventDefault(); reingehen(); }
});
$('#zurueck').addEventListener('click', () => wechsleSzene('draussen'));

// Falls die Seite über Mitternacht offen bleibt
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') { heute = berechneHeute(); aktualisiere(); }
});

/* =========================================================
   Konfetti
   ========================================================= */
function konfetti(x, y, anzahl = 40) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const ebene = $('#konfetti');
  const farben = ['#ffcf6b', '#e0463c', '#ffffff', '#5ad1ff', '#6fd08c', '#ff8fb1'];
  for (let i = 0; i < anzahl; i++) {
    const w = Math.random() * Math.PI * 2, d = 60 + Math.random() * 140;
    const k = el('span', { class: 'konfetto' });
    k.style.cssText = `left:${x}px;top:${y}px;background:${farben[i % farben.length]};--dx:${Math.cos(w) * d}px;--dy:${Math.sin(w) * d + 80}px;--rot:${Math.random() * 720 - 360}deg;animation-delay:${Math.random() * 0.1}s`;
    ebene.append(k);
    setTimeout(() => k.remove(), 1500);
  }
}
function konfettiAn(e, n) { const r = e.getBoundingClientRect(); konfetti(r.left + r.width / 2, r.top + r.height / 2, n); }

/* =========================================================
   Modal mit Inhalt
   ========================================================= */
const modal = $('#modal');
const modalInhalt = $('#modal-inhalt');
let letzterFokus = null;

const karte = $('.modal-karte');

function oeffneModal(ausloeser) {
  // Das Fenster wächst aus dem angetippten Türchen heraus (und schrumpft beim Schließen dorthin zurück)
  if (ausloeser) {
    const r = ausloeser.getBoundingClientRect();
    karte.style.setProperty('--von-x', `${r.left + r.width / 2 - innerWidth / 2}px`);
    karte.style.setProperty('--von-y', `${r.top + r.height / 2 - innerHeight / 2}px`);
  }
  modal.hidden = false;
  karte.scrollTop = 0;
  void karte.getBoundingClientRect();
  requestAnimationFrame(() => modal.classList.add('zeigen'));
  setTimeout(() => $('.modal-zu').focus({ preventScroll: true }), 50);
}

// Nach unten wischen zum Schließen
(() => {
  let startY = null, dy = 0;
  karte.addEventListener('touchstart', (ev) => {
    startY = karte.scrollTop <= 0 && ev.touches.length === 1 ? ev.touches[0].clientY : null;
    dy = 0;
  }, { passive: true });
  karte.addEventListener('touchmove', (ev) => {
    if (startY == null) return;
    dy = ev.touches[0].clientY - startY;
    if (dy <= 0) { karte.classList.remove('ziehen'); karte.style.transform = ''; return; }
    ev.preventDefault();
    karte.classList.add('ziehen');
    karte.style.transform = `translateY(${dy * 0.8}px)`;
  }, { passive: false });
  karte.addEventListener('touchend', () => {
    if (startY == null) return;
    startY = null;
    karte.classList.remove('ziehen');
    karte.style.transform = '';
    if (dy > 110) schliesseModal();
  });
})();
function schliesseModal() {
  modal.classList.remove('zeigen');
  modal.querySelectorAll('video, audio').forEach((m) => m.pause());
  setTimeout(() => { modal.hidden = true; modalInhalt.replaceChildren(); }, 350);
  if (letzterFokus) letzterFokus.focus({ preventScroll: true });
}
$('.modal-zu').addEventListener('click', schliesseModal);
modal.addEventListener('click', (ev) => { if (ev.target === modal) schliesseModal(); });

async function ladeTag(tag) {
  const nn = String(tag).padStart(2, '0');
  const quellen = VORSCHAU ? [`${KONFIG.entwuerfe}/${nn}`, `${KONFIG.entwuerfe}/_demo`] : [`${KONFIG.inhalte}/${nn}`];
  for (const basis of quellen) {
    let antwort;
    try { antwort = await fetch(`${basis}/inhalt.json`, { cache: 'no-store' }); } catch { continue; }
    if (!antwort.ok) continue;
    const text = await antwort.text();
    try { return { daten: JSON.parse(text), basis }; }
    catch (err) { return { fehler: `Fehler in ${basis}/inhalt.json:\n${err.message}` }; }
  }
  return null;
}

async function zeigeInhalt(tag, ausloeser) {
  letzterFokus = ausloeser;
  modalInhalt.replaceChildren(el('div', { class: 'laden-anzeige' }, el('span', { class: 'spinner' })));
  oeffneModal(ausloeser);
  const ergebnis = await ladeTag(tag);

  if (!ergebnis) {
    modalInhalt.replaceChildren(el('div', { class: 'leer' },
      el('p', { class: 'gross', text: '🎁' }),
      el('h2', { id: 'm-titel', class: 'm-kopf', text: `Türchen ${tag}` }),
      el('p', { text: 'Dieses Türchen wird gerade noch liebevoll eingepackt … Schau später nochmal vorbei!' })));
    return;
  }
  if (ergebnis.fehler) {
    modalInhalt.replaceChildren(el('p', { class: 'fehler', text: ergebnis.fehler }));
    return;
  }
  const { daten, basis } = ergebnis;
  const ctx = { tag, basis, schluessel: `${tag}` };
  // Erstes Foto des Tages landet im Bilderrahmen im Wohnzimmer (nur wenn es das neueste ist)
  const foto = (daten.bloecke || []).find((b) => b.typ === 'bild' && b.src);
  const bisher = speicher.lesen('advent-rahmen', null);
  if (foto && (!bisher || bisher.tag <= tag)) {
    speicher.schreiben('advent-rahmen', { tag, src: pfad(foto.src, ctx) });
    zeigeFortschritt();
  }
  modalInhalt.replaceChildren(
    el('header', { class: 'm-kopf' },
      el('h2', { id: 'm-titel', text: daten.titel || '' })),
    ...renderBloecke(daten.bloecke || [], ctx),
  );
}

function pfad(src, ctx) {
  if (!src) return '';
  return /^(https?:)?\/\//.test(src) || src.startsWith('data:') ? src : `${ctx.basis}/${src}`;
}

function renderBloecke(liste, ctx) {
  return liste.map((b, i) => {
    const f = BLOECKE[b.typ];
    const id = `${ctx.schluessel}-${i}`;
    const knoten = f ? f(b, { ...ctx, schluessel: id }) : el('p', { class: 'fehler', text: `Unbekannter Block-Typ: "${b.typ}"` });
    knoten.classList.add('block');
    knoten.style.setProperty('--i', i);
    return knoten;
  });
}

/* =========================================================
   Bausteine für den Inhalt
   ========================================================= */
const BLOECKE = {
  text(b) {
    if (b.stil !== 'geheim') return el('div', { class: 'b-text' }, absaetze(b.text));
    const box = el('div', { class: 'b-text geheim', title: 'Tippen zum Überspringen' });
    const ziel = el('span');
    const cursor = el('span', { class: 'cursor' });
    box.append(ziel, cursor);
    const voll = String(b.text || '');
    let i = 0, fertig = false;
    const tippe = () => {
      if (fertig || !box.isConnected && i > 0) return;
      ziel.textContent = voll.slice(0, ++i);
      if (i < voll.length) setTimeout(tippe, /[.,!?…\n]/.test(voll[i - 1]) ? 320 : 45);
    };
    box.addEventListener('click', () => { fertig = true; ziel.textContent = voll; });
    setTimeout(tippe, 900);
    return box;
  },

  brief(b) {
    const huelle = el('div', { class: 'brief' });
    const umschlag = el('button', { class: 'umschlag', type: 'button', 'aria-label': 'Brief öffnen' },
      el('span', { class: 'umschlag-klappe' }),
      el('span', { class: 'siegel', text: b.siegel || KONFIG.name[0] }),
      el('span', { class: 'umschlag-text', text: b.aufschrift || `Für ${KONFIG.name}` }));
    umschlag.addEventListener('click', async () => {
      huelle.classList.add('oeffnet');
      await warte(650);
      huelle.classList.add('auf');
    });
    huelle.append(
      umschlag,
      el('div', { class: 'briefpapier' },
        b.anrede && el('p', { text: b.anrede }),
        absaetze(b.text),
        b.gruss && el('p', { class: 'gruss', text: b.gruss })));
    return huelle;
  },

  bild(b, ctx) {
    const kipp = ((ctx.tag * 7 + ctx.schluessel.length * 3) % 7) - 3;
    return el('figure', { class: 'polaroid', style: `--kipp:${kipp}deg` },
      el('img', { src: pfad(b.src, ctx), alt: b.text || 'Foto', loading: 'lazy' }),
      b.text && el('figcaption', { text: b.text }));
  },

  video(b, ctx) {
    return el('div', { class: 'video-rahmen' },
      el('video', { src: pfad(b.src, ctx), poster: b.poster ? pfad(b.poster, ctx) : null, controls: true, playsinline: true, preload: 'metadata' }),
      b.text && el('p', { class: 'b-text-klein', text: b.text }));
  },

  audio(b, ctx) {
    return el('div', { class: 'b-audio' },
      el('audio', { src: pfad(b.src, ctx), controls: true, preload: 'metadata' }),
      b.text && el('p', { class: 'b-text-klein', text: b.text }));
  },

  link(b) {
    return el('div', { class: 'mitte' },
      el('a', { class: 'knopf', href: b.url, target: '_blank', rel: 'noopener', text: b.text || 'Öffnen' }));
  },

  gutschein(b, ctx) {
    const key = `advent-gutschein-${ctx.schluessel}`;
    const eingeloest = speicher.lesen(key, false);
    const karte = el('div', { class: 'gutschein' + (eingeloest ? ' eingeloest' : '') },
      el('h3', { text: b.titel || '' }),
      b.text && el('p', { class: 'g-text', text: b.text }),
      b.klein && el('p', { class: 'g-fein', text: b.klein }),
      el('div', { class: 'stempel', text: 'eingelöst' }));
    const danach = el('p', { class: 'hinweis-text', text: b.danach || '' });
    const knopf = el('button', { class: 'knopf', type: 'button', text: eingeloest ? 'Eingelöst ❤️' : (b.knopf || 'Jetzt einlösen') });
    knopf.addEventListener('click', () => {
      if (karte.classList.contains('eingeloest')) return;
      karte.classList.add('eingeloest');
      speicher.schreiben(key, true);
      knopf.textContent = 'Eingelöst ❤️';
      konfettiAn(knopf, 40);
    });
    return el('div', { class: 'b-gutschein' }, karte, knopf, b.danach && danach);
  },

  hinweis(b) {
    const kopf = b.nummer ? `Hinweis ${b.nummer}${b.von ? ' von ' + b.von : ''}` : 'Hinweis';
    return el('div', { class: 'hinweis' }, el('p', { class: 'h-kopf', text: kopf }), absaetze(b.text));
  },

  raetsel(b, ctx) {
    const key = `advent-raetsel-${ctx.schluessel}`;
    const norm = (s) => String(s).toLowerCase().normalize('NFKC').trim().replace(/\s+/g, ' ').replace(/[.!?]+$/, '');
    const loesungen = [].concat(b.loesung || []).map(norm);

    const input = el('input', { type: 'text', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', enterkeyhint: 'done', placeholder: b.platzhalter || 'Deine Antwort …', 'aria-label': 'Antwort' });
    const pruefen = el('button', { class: 'knopf', type: 'submit', text: 'Prüfen' });
    const meldung = el('p', { class: 'r-meldung', 'aria-live': 'polite' });
    const tippKnopf = b.tipp ? el('button', { type: 'button', class: 'knopf leise', hidden: true, text: 'Kleiner Tipp?' }) : null;
    const belohnung = el('div', { class: 'r-belohnung', hidden: true });
    const form = el('form', { class: 'raetsel' },
      el('div', { class: 'r-frage' }, absaetze(b.frage)),
      el('div', { class: 'r-zeile' }, input, pruefen),
      meldung, tippKnopf, belohnung);

    let versuche = 0;
    const geloest = (frisch) => {
      form.classList.add('geloest');
      input.value = [].concat(b.loesung)[0] || input.value;
      input.disabled = true;
      pruefen.hidden = true;
      if (tippKnopf) tippKnopf.hidden = true;
      meldung.textContent = b.richtig || 'Richtig! ❤️';
      if (b.belohnung) {
        belohnung.replaceChildren(...(Array.isArray(b.belohnung)
          ? renderBloecke(b.belohnung, { ...ctx, schluessel: ctx.schluessel + 'b' })
          : [el('div', { class: 'b-text' }, absaetze(b.belohnung))]));
        belohnung.hidden = false;
      }
      if (frisch) { speicher.schreiben(key, true); konfettiAn(input, 50); }
    };
    form.addEventListener('submit', (ev) => {
      ev.preventDefault();
      if (!input.value.trim()) return;
      if (loesungen.includes(norm(input.value))) return geloest(true);
      versuche++;
      meldung.textContent = versuche < 3 ? 'Hmm, nicht ganz … versuch\'s nochmal' : 'Fast! Denk nochmal nach 🙂';
      form.classList.remove('falsch'); void form.offsetWidth; form.classList.add('falsch');
      if (tippKnopf && versuche >= 2) tippKnopf.hidden = false;
    });
    if (tippKnopf) tippKnopf.addEventListener('click', () => { meldung.textContent = 'Tipp: ' + b.tipp; tippKnopf.hidden = true; });
    if (speicher.lesen(key, false)) geloest(false);
    return form;
  },

  quiz(b) {
    const fragen = b.fragen || [];
    const box = el('div', { class: 'quiz' });
    let idx = 0, punkte = 0;
    const zeige = () => {
      box.replaceChildren();
      if (idx >= fragen.length) {
        box.append(
          el('p', { class: 'q-zaehler', text: 'Ergebnis' }),
          el('p', { class: 'q-ergebnis', text: `${punkte} von ${fragen.length}` }),
          b.ende && el('div', { class: 'b-text' }, absaetze(b.ende)),
          el('button', { class: 'knopf leise', type: 'button', text: 'Nochmal spielen', onclick: () => { idx = 0; punkte = 0; zeige(); } }));
        if (punkte === fragen.length) konfettiAn(box, 60);
        return;
      }
      const f = fragen[idx];
      const liste = el('div', { class: 'q-antworten' });
      (f.antworten || []).forEach((a, i) => {
        liste.append(el('button', {
          type: 'button', class: 'q-antwort', text: a,
          onclick: (ev) => {
            if (liste.dataset.fertig) return;
            liste.dataset.fertig = '1';
            const richtig = i === f.richtig;
            if (richtig) punkte++;
            ev.currentTarget.classList.add(richtig ? 'richtig' : 'falsch');
            liste.children[f.richtig]?.classList.add('richtig');
            if (f.kommentar) box.append(el('p', { class: 'q-kommentar', text: f.kommentar }));
            box.append(el('button', { class: 'knopf', type: 'button', text: idx + 1 < fragen.length ? 'Weiter →' : 'Auswertung', onclick: () => { idx++; zeige(); } }));
          },
        }));
      });
      box.append(
        el('p', { class: 'q-zaehler', text: `Frage ${idx + 1} / ${fragen.length}` }),
        el('p', { class: 'q-frage', text: f.frage }),
        liste);
    };
    zeige();
    return box;
  },

  gluecksrad(b, ctx) {
    const key = `advent-rad-${ctx.schluessel}`;
    const felder = b.felder || [];
    const n = felder.length || 1;
    const gewinne = (b.gewinne || []).map((g) => ({
      ...g, index: typeof g.feld === 'number' ? g.feld : Math.max(0, felder.indexOf(g.feld)),
    }));
    const farben = ['#c8372f', '#f6ead0', '#2f6b4f', '#f6ead0', '#d9961e', '#f6ead0'];
    const R = 140, seg = 360 / n;
    const punkt = (w, r) => { const a = w * Math.PI / 180; return [(r * Math.sin(a)).toFixed(2), (-r * Math.cos(a)).toFixed(2)]; };
    let svg = '';
    felder.forEach((f, i) => {
      const [x1, y1] = punkt(i * seg, R), [x2, y2] = punkt((i + 1) * seg, R);
      const farbe = n % 2 === 1 && i === n - 1 ? '#3a52b8' : farben[i % farben.length];
      const hell = farbe === '#f6ead0';
      const label = String(f).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
      svg += `<path d="M0 0 L${x1} ${y1} A${R} ${R} 0 ${seg > 180 ? 1 : 0} 1 ${x2} ${y2}Z" fill="${farbe}" stroke="#fff8ea" stroke-width="2"/>`;
      svg += `<text transform="rotate(${(i + 0.5) * seg}) translate(0 ${-R * 0.6})" text-anchor="middle" dominant-baseline="middle" font-family="Nunito, sans-serif" font-weight="800" font-size="${n > 8 ? 11 : 13}" fill="${hell ? '#5a3a14' : '#fff'}">${label}</text>`;
    });
    const rad = el('div', { class: 'rad' });
    rad.innerHTML = `<div class="rad-zeiger"></div><svg class="rad-svg" viewBox="-150 -150 300 300"><circle r="148" fill="#b8862a"/>${svg}<circle r="20" fill="#f0c454" stroke="#b8862a" stroke-width="4"/></svg>`;
    const scheibe = rad.querySelector('.rad-svg');
    const ergebnisse = el('div', { 'aria-live': 'polite' });
    let winkel = 0, gedreht = 0;
    const knopf = el('button', { class: 'knopf', type: 'button', text: b.knopf || 'Drehen!' });
    const zielWinkel = (g) => (360 - (g.index + 0.5) * seg + 360) % 360;
    const zeigeGewinn = (nr) => {
      const g = gewinne[nr - 1];
      ergebnisse.append(el('div', { class: 'rad-gewinn' },
        el('p', { class: 'rad-titel', text: `${gewinne.length > 1 ? `Überraschung ${nr}: ` : ''}${felder[g.index]}` }),
        absaetze(g.text)));
    };
    const knopfStand = () => {
      if (gedreht < gewinne.length) { knopf.disabled = false; if (gedreht > 0) knopf.textContent = 'Nochmal drehen!'; }
      else { knopf.disabled = true; knopf.textContent = 'Alles gewonnen ❤️'; }
    };

    knopf.addEventListener('click', async () => {
      if (gedreht >= gewinne.length) return;
      knopf.disabled = true;
      const g = gewinne[gedreht];
      // Sofort speichern: Schließt sie das Türchen mitten im Drehen, zählt der Dreh trotzdem
      speicher.schreiben(key, gedreht + 1);
      const aktuell = ((winkel % 360) + 360) % 360;
      winkel += 360 * 5 + ((zielWinkel(g) - aktuell + 360) % 360) + (Math.random() - 0.5) * seg * 0.5;
      scheibe.style.transform = `rotate(${winkel}deg)`;
      await warte(4400);
      gedreht++;
      zeigeGewinn(gedreht);
      konfettiAn(rad, 50);
      knopfStand();
    });

    // Beim Wiederöffnen: bisherige Gewinne ohne Animation wiederherstellen
    gedreht = Math.min(Math.max(0, parseInt(speicher.lesen(key, 0), 10) || 0), gewinne.length);
    if (gedreht > 0) {
      for (let nr = 1; nr <= gedreht; nr++) zeigeGewinn(nr);
      winkel = zielWinkel(gewinne[gedreht - 1]);
      scheibe.style.transition = 'none';
      scheibe.style.transform = `rotate(${winkel}deg)`;
      requestAnimationFrame(() => requestAnimationFrame(() => { scheibe.style.transition = ''; }));
    }
    knopfStand();
    return el('div', { class: 'rad-block' }, rad, knopf, ergebnisse);
  },
};

/* =========================================================
   Schneefall
   ========================================================= */
function starteSchnee() {
  const canvas = $('#schnee');
  const ctx = canvas.getContext('2d');
  const wenig = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let flocken = [], b = 0, h = 0;
  const groesse = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    b = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = b * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const anzahl = Math.round((b * h) / (wenig ? 30000 : 7000));
    flocken = Array.from({ length: anzahl }, () => neu(true));
  };
  // Ein paar große, nahe Flocken davor geben der Szene Tiefe
  const neu = (irgendwo) => {
    const nah = Math.random() < 0.08;
    return {
      x: Math.random() * b, y: irgendwo ? Math.random() * h : -10,
      r: nah ? 3.5 + Math.random() * 3 : 0.6 + Math.random() * 2.2,
      v: nah ? 1.1 + Math.random() * 0.8 : 0.3 + Math.random() * 0.8,
      p: Math.random() * Math.PI * 2,
      a: nah ? 0.25 + Math.random() * 0.25 : 0.4 + Math.random() * 0.6,
    };
  };
  const schritt = () => {
    if (szene === 'draussen' && !document.hidden) {
      ctx.clearRect(0, 0, b, h);
      for (const f of flocken) {
        f.y += f.v * (1 + Math.min(f.r, 3) * 0.25);
        f.p += 0.01;
        f.x += Math.sin(f.p) * 0.35;
        if (f.y > h + 5) Object.assign(f, neu(false));
        ctx.globalAlpha = f.a;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = '#fff';
        ctx.fill();
      }
    }
    requestAnimationFrame(schritt);
  };
  addEventListener('resize', groesse);
  groesse();
  schritt();
}

/* =========================================================
   Start
   ========================================================= */
bauDeko();
bauTueren(DRAUSSEN, '#tueren-draussen', 'draussen-obj');
bauTueren(DRINNEN, '#tueren-drinnen', 'drinnen-obj');
document.querySelectorAll('#tueren-draussen .rund').forEach((e) => e.classList.add('fenster'));
wechsleSzene(params.has('drinnen') && heute >= 6 ? 'drinnen' : 'draussen', true);
starteSchnee();
