// Generates clearly-labelled placeholder artwork in public/placeholders.
// These are NOT product photographs; replace them via Admin → Media Library.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const out = join(process.cwd(), "public", "placeholders");
mkdirSync(out, { recursive: true });

const iron = "#3a3c37";
const label = (w, h) => `
  <g font-family="Georgia, serif" text-anchor="middle" fill="#6b6457">
    <text x="${w / 2}" y="${h - Math.round(h * 0.06)}" font-size="${Math.round(Math.min(w, h) * 0.032)}" letter-spacing="6">PLACEHOLDER IMAGE</text>
  </g>`;

const frame = (w, h, bgA, bgB, art) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
  <defs>
    <radialGradient id="bg" cx="50%" cy="42%" r="75%">
      <stop offset="0" stop-color="${bgA}"/><stop offset="1" stop-color="${bgB}"/>
    </radialGradient>
    <filter id="soft"><feGaussianBlur stdDeviation="${Math.round(w / 90)}"/></filter>
  </defs>
  <rect width="${w}" height="${h}" fill="url(#bg)"/>
  ${art}
  ${label(w, h)}
</svg>`;

const shadow = (cx, cy, rx, ry) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#000" opacity="0.18" filter="url(#soft)"/>`;

const items = {
  "bracelet.svg": frame(1200, 1500, "#efe8da", "#d9ceba", `${shadow(600, 1010, 330, 40)}
    <ellipse cx="600" cy="760" rx="300" ry="230" fill="none" stroke="${iron}" stroke-width="44"/>
    <ellipse cx="600" cy="760" rx="300" ry="230" fill="none" stroke="#5a5c55" stroke-width="10" stroke-dasharray="26 22"/>
    <rect x="300" y="740" width="28" height="44" fill="#efe8da"/>`),
  "ring.svg": frame(1200, 1500, "#f1ebdf", "#dbd1be", `${shadow(600, 1000, 260, 34)}
    <circle cx="600" cy="740" r="210" fill="none" stroke="${iron}" stroke-width="58"/>
    <circle cx="600" cy="740" r="210" fill="none" stroke="#62645c" stroke-width="8" stroke-dasharray="14 30"/>`),
  "knife.svg": frame(1200, 1500, "#eee7d9", "#d6cbb6", `${shadow(600, 1180, 220, 30)}
    <path d="M560 240 L640 240 L660 900 L540 900 Z" fill="#6a6c66"/>
    <path d="M600 240 L640 240 L660 900 L600 900 Z" fill="#8a8c85"/>
    <rect x="520" y="900" width="160" height="34" fill="${iron}"/>
    <rect x="555" y="934" width="90" height="250" rx="16" fill="#5b4632"/>`),
  "brooch.svg": frame(1200, 1500, "#f0e9dc", "#d8cdb9", `${shadow(600, 1020, 300, 36)}
    <circle cx="600" cy="740" r="230" fill="none" stroke="${iron}" stroke-width="36"/>
    <path d="M330 560 L870 920" stroke="${iron}" stroke-width="22" stroke-linecap="round"/>
    <circle cx="390" cy="740" r="38" fill="${iron}"/><circle cx="810" cy="740" r="38" fill="${iron}"/>`),
  "pendant.svg": frame(1200, 1500, "#efe8db", "#d9cfbb", `${shadow(600, 1080, 200, 30)}
    <path d="M600 240 C 560 380, 640 420, 600 520" stroke="#4a4c46" stroke-width="10" fill="none"/>
    <path d="M470 560 L730 560 L700 640 L630 640 L630 960 L570 960 L570 640 L500 640 Z" fill="${iron}"/>`),
  "detail.svg": frame(1200, 1500, "#e7dfcf", "#cfc3ad", `
    ${Array.from({ length: 9 }, (_, i) => `<path d="M${120 + i * 120} 300 Q ${180 + i * 120} 750 ${120 + i * 120} 1200" stroke="${iron}" stroke-opacity="${0.25 + (i % 3) * 0.2}" stroke-width="54" fill="none"/>`).join("")}`),
  "workshop.svg": frame(1600, 1200, "#d9cfbd", "#b9ad97", `${shadow(800, 900, 520, 50)}
    <path d="M430 700 L1170 700 L1130 760 L900 760 L900 860 L1000 900 L600 900 L700 860 L700 760 L470 760 Z" fill="${iron}"/>
    <path d="M1170 700 C1290 700 1340 650 1360 600 L1360 700 C1330 740 1270 760 1170 760 Z" fill="${iron}"/>`),
  "hero.svg": frame(2520, 1080, "#5c5a52", "#2a2b27", `
    <path d="M1500 640 L2240 640 L2200 700 L1970 700 L1970 800 L2070 840 L1670 840 L1770 800 L1770 700 L1540 700 Z" fill="#1d1e1b"/>
    <path d="M2240 640 C2360 640 2410 590 2430 540 L2430 640 C2400 680 2340 700 2240 700 Z" fill="#1d1e1b"/>
    <ellipse cx="1870" cy="610" rx="300" ry="26" fill="#c9783a" opacity="0.35" filter="url(#soft)"/>`).replace('fill="#6b6457"', 'fill="#b9ad97"'),
  "hero-mobile.svg": frame(1080, 1350, "#5c5a52", "#2a2b27", `
    <path d="M200 520 L880 520 L845 575 L640 575 L640 665 L730 700 L350 700 L440 665 L440 575 L235 575 Z" fill="#1d1e1b"/>
    <ellipse cx="540" cy="495" rx="260" ry="22" fill="#c9783a" opacity="0.35" filter="url(#soft)"/>`).replace('fill="#6b6457"', 'fill="#b9ad97"'),
};

for (const [name, svg] of Object.entries(items)) writeFileSync(join(out, name), svg);
console.log(`Wrote ${Object.keys(items).length} placeholder images to public/placeholders`);
