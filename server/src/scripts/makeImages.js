// Generates simple, tasteful placeholder artwork (SVG) so the shop looks complete
// before real photography exists. Run: npm run images
// Output goes to ../client/public/products and ../client/public/editorial.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { products, categories, colorOf } from '../data/catalogData.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const pub = path.resolve(here, '../../../client/public');
fs.mkdirSync(path.join(pub, 'products'), { recursive: true });
fs.mkdirSync(path.join(pub, 'editorial'), { recursive: true });

const shapeOf = Object.fromEntries(categories.map((c) => [c.slug, c.shape]));

// Silhouettes drawn on an 800x1000 canvas, centered.
const SHAPES = {
  dress: (c) => `<path d="M340 190 q60 40 120 0 l40 60 -30 60 60 560 q-130 40 -260 0 l60 -560 -30 -60z" fill="${c}"/>`,
  top: (c) => `<path d="M300 240 l100 -40 100 40 90 80 -50 60 -50 -30 v360 h-180 v-360 l-50 30 -50 -60z" fill="${c}"/>`,
  shirt: (c) => `<path d="M290 230 l110 -40 110 40 100 100 -60 60 -40 -30 v420 h-220 v-420 l-40 30 -60 -60z" fill="${c}"/><path d="M400 190 v560" stroke="rgba(0,0,0,.18)" stroke-width="3"/>`,
  trousers: (c) => `<path d="M290 200 h220 l50 640 h-120 l-40 -420 -40 420 h-120z" fill="${c}"/>`,
  jacket: (c) => `<path d="M280 210 l120 -40 120 40 110 120 -60 70 -40 -30 v420 h-260 v-420 l-40 30 -60 -70z" fill="${c}"/><path d="M400 170 v570" stroke="rgba(0,0,0,.2)" stroke-width="3"/>`,
  shoe: (c) => `<path d="M170 620 q40 -200 160 -200 l60 80 q120 20 240 60 q60 20 60 70 v50 h-520z" fill="${c}"/><rect x="170" y="700" width="520" height="30" fill="rgba(0,0,0,.28)"/>`,
  bag: (c) => `<path d="M300 400 q0 -160 100 -160 t100 160" fill="none" stroke="${c}" stroke-width="22"/><rect x="230" y="400" width="340" height="360" rx="8" fill="${c}"/>`,
  accessory: (c) => `<rect x="190" y="440" width="420" height="44" rx="4" fill="${c}"/><rect x="420" y="430" width="70" height="64" fill="none" stroke="rgba(0,0,0,.35)" stroke-width="8"/>`,
};

const shade = (hex, amt) => {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.max(0, Math.min(255, v + amt));
  return `#${[(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => f(v).toString(16).padStart(2, '0')).join('')}`;
};

const label = (text) => `<text x="400" y="940" text-anchor="middle" font-family="Georgia,serif" font-size="22" letter-spacing="8" fill="#A69A8C">SANA FASHION</text>`;

function productSvg(shape, hex, variant) {
  const bg = variant === 0 ? '#EFEAE1' : '#E9E3DA';
  const fill = hex;
  const extra = variant === 1 ? `<circle cx="400" cy="500" r="330" fill="${shade(bg, -8)}"/>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000"><rect width="800" height="1000" fill="${bg}"/>${extra}${(SHAPES[shape] || SHAPES.top)(fill)}${label()}</svg>`;
}

let count = 0;
for (const p of products) {
  const [name, cat, , , , , colors] = p;
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  const hex = colorOf(colors[0])[1];
  for (let v = 0; v < 2; v++) {
    fs.writeFileSync(path.join(pub, 'products', `${slug}-${v + 1}.svg`), productSvg(shapeOf[cat], hex, v));
    count++;
  }
}

// ---- editorial / campaign artwork
const panel = (bg, fg, word, sub) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 1500"><rect width="1200" height="1500" fill="${bg}"/>
<circle cx="880" cy="520" r="360" fill="${shade(bg, -10)}"/>
<path d="M500 1500 q0 -700 160 -820 q120 100 160 820z" fill="${fg}" opacity=".9"/>
<text x="80" y="1380" font-family="Georgia,serif" font-size="140" fill="${fg === '#111111' ? '#111111' : '#F8F7F3'}" opacity=".0">${word}</text>
<text x="80" y="1430" font-family="Arial,sans-serif" font-size="26" letter-spacing="10" fill="${shade(bg, -90)}">${sub}</text></svg>`;

const editorial = {
  'hero': ['#E9E3DA', '#2A2622', 'Hero', 'WINTER EDIT 2026'],
  'women': ['#E3D6CB', '#6B4A3A', 'Women', 'WOMEN'],
  'men': ['#D5D3CB', '#2E3A3B', 'Men', 'MEN'],
  'accessories': ['#EAE1D2', '#7A5A33', 'Acc', 'ACCESSORIES'],
  'collection': ['#DDD6C9', '#4A4330', 'Col', 'THE COLLECTION'],
  'campaign': ['#CFC7BA', '#1F1C19', 'Cam', 'THE CAMPAIGN'],
  'promo': ['#222222', '#A69A8C', 'Promo', 'MEMBERS EDIT'],
  'about': ['#E9E3DA', '#A69A8C', 'About', 'OUR STORY'],
};
Object.entries(editorial).forEach(([k, v]) => fs.writeFileSync(path.join(pub, 'editorial', `${k}.svg`), panel(...v)));
const ig = [['#E9E3DA', '#8A7A66'], ['#D8CFC1', '#3C3328'], ['#EFE9DD', '#A0522D'], ['#CDC6BA', '#222222'], ['#E3D6CB', '#5B4B3C'], ['#DDD9CF', '#2F3E5C']];
ig.forEach((v, i) => fs.writeFileSync(path.join(pub, 'editorial', `look-${i + 1}.svg`), panel(v[0], v[1], '', `LOOK 0${i + 1}`)));

fs.writeFileSync(path.join(pub, 'favicon.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#111"/><text x="32" y="45" text-anchor="middle" font-family="Georgia,serif" font-size="38" fill="#F8F7F3">S</text></svg>`);
console.log(`Generated ${count} product images and ${Object.keys(editorial).length + ig.length} editorial images in client/public`);
