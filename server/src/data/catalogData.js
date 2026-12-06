// Sample catalog used by the seed script and the placeholder-image generator.
// Prices are in PKR. Replace everything with real products from the admin panel.

export const categories = [
  { name: "Women's Fashion", slug: 'womens-fashion', gender: 'women' },
  { name: "Men's Fashion", slug: 'mens-fashion', gender: 'men' },
  { name: 'Dresses', slug: 'dresses', gender: 'women', shape: 'dress' },
  { name: 'Tops', slug: 'tops', gender: 'women', shape: 'top' },
  { name: 'Shirts', slug: 'shirts', gender: 'men', shape: 'shirt' },
  { name: 'Trousers', slug: 'trousers', gender: 'unisex', shape: 'trousers' },
  { name: 'Jeans', slug: 'jeans', gender: 'unisex', shape: 'trousers' },
  { name: 'Jackets', slug: 'jackets', gender: 'unisex', shape: 'jacket' },
  { name: 'Shoes', slug: 'shoes', gender: 'unisex', shape: 'shoe' },
  { name: 'Bags', slug: 'bags', gender: 'unisex', shape: 'bag' },
  { name: 'Accessories', slug: 'accessories', gender: 'unisex', shape: 'accessory' },
];

export const brands = [
  { name: 'Sana Atelier', slug: 'sana-atelier' },
  { name: 'Sana Essentials', slug: 'sana-essentials' },
  { name: 'Sana Studio', slug: 'sana-studio' },
];

export const collections = [
  { name: 'Winter Edit 2026', slug: 'winter-edit-2026', season: 'Winter 2026', featured: true,
    description: 'Wool, structured tailoring and deep earth tones, designed for the colder months.' },
  { name: 'Everyday Linen', slug: 'everyday-linen', season: 'Summer 2026', featured: false,
    description: 'Breathable linen pieces for long, warm days.' },
];

const S = ['XS', 'S', 'M', 'L', 'XL'];
const N = ['40', '41', '42', '43', '44'];
const FS = ['One Size'];
const C = {
  ivory: ['Ivory', '#EFE9DD'], black: ['Black', '#1A1A1A'], taupe: ['Taupe', '#A69A8C'], sand: ['Sand', '#D8C9B0'],
  olive: ['Olive', '#6B6B47'], navy: ['Navy', '#1F2A44'], rust: ['Rust', '#A0522D'], indigo: ['Indigo', '#2F3E5C'],
  blush: ['Blush', '#E3C7BE'], charcoal: ['Charcoal', '#3A3A3A'], camel: ['Camel', '#B58A5A'], white: ['White', '#F4F2EE'],
};

// [name, categorySlug, gender, brand, price, discount|null, colors[], sizes[], best, featured, collection, description, details[]]
export const products = [
  ['Pleated Satin Midi Dress', 'dresses', 'women', 'sana-atelier', 14500, 11900, ['black', 'sand', 'rust'], S, true, true, 'winter-edit-2026',
    'A fluid midi dress cut from heavy satin with a softly pleated skirt and a clean square neckline. Designed to move well and hold its shape through a long evening.',
    ['Satin-finish polyester', 'Concealed side zip', 'Fully lined', 'Midi length, falls below the knee']],
  ['Linen Wrap Dress', 'dresses', 'women', 'sana-essentials', 9800, null, ['ivory', 'olive'], S, false, false, 'everyday-linen',
    'A relaxed wrap dress in breathable linen with an adjustable tie waist. Easy to wear from morning to night.',
    ['100% linen', 'Adjustable wrap waist', 'Machine washable']],
  ['Structured Column Dress', 'dresses', 'women', 'sana-atelier', 16800, 13500, ['black', 'navy'], S, true, false, 'winter-edit-2026',
    'A sharp column silhouette with a high neck and clean seams, made for formal occasions.',
    ['Stretch crepe', 'High neckline', 'Back vent for ease of movement']],
  ['Ribbed Knit Top', 'tops', 'women', 'sana-essentials', 4200, null, ['ivory', 'black', 'taupe'], S, true, false, null,
    'A close-fitting ribbed top with a square neck. A dependable layer in every season.',
    ['Cotton-blend rib knit', 'Fitted through the body', 'Cropped hip length']],
  ['Oversized Poplin Blouse', 'tops', 'women', 'sana-studio', 6400, 5400, ['white', 'blush'], S, false, true, null,
    'Crisp cotton poplin cut generously, with dropped shoulders and a long curved hem.',
    ['100% cotton poplin', 'Dropped shoulders', 'Mother-of-pearl style buttons']],
  ['Silk-Touch Cami', 'tops', 'women', 'sana-studio', 3900, null, ['black', 'sand'], S, false, false, null,
    'A slim camisole with a soft, fluid drape that layers under jackets or stands alone.',
    ['Satin-finish fabric', 'Adjustable straps', 'Bias cut']],
  ['Classic Oxford Shirt', 'shirts', 'men', 'sana-essentials', 5600, null, ['white', 'navy'], S, true, false, null,
    'A heavyweight Oxford cotton shirt with a button-down collar. Gets better with every wash.',
    ['100% Oxford cotton', 'Button-down collar', 'Regular fit']],
  ['Camp Collar Linen Shirt', 'shirts', 'men', 'sana-studio', 6200, 5200, ['sand', 'olive', 'ivory'], S, false, true, 'everyday-linen',
    'An open-collar short-sleeve shirt in washed linen. Light, cool and made for warm weather.',
    ['100% linen', 'Camp collar', 'Boxy fit']],
  ['Brushed Flannel Shirt', 'shirts', 'men', 'sana-atelier', 7400, null, ['rust', 'charcoal'], S, false, false, 'winter-edit-2026',
    'Soft brushed flannel with a relaxed shape and a double-stitched placket.',
    ['Brushed cotton flannel', 'Chest pocket', 'Regular fit']],
  ['Wide-Leg Wool Trousers', 'trousers', 'women', 'sana-atelier', 12800, 10900, ['charcoal', 'camel'], S, true, true, 'winter-edit-2026',
    'High-waisted trousers with a generous leg and a sharp pressed crease, in a wool blend.',
    ['Wool-blend suiting', 'High rise', 'Side pockets']],
  ['Tailored Pleat Trousers', 'trousers', 'men', 'sana-studio', 9600, null, ['black', 'taupe'], S, false, false, null,
    'Single-pleat trousers with a tapered leg, cut for clean lines at the ankle.',
    ['Cotton-viscose blend', 'Single pleat', 'Tapered leg']],
  ['Straight Leg Indigo Jeans', 'jeans', 'men', 'sana-essentials', 8900, 7500, ['indigo', 'black'], S, true, false, null,
    'Mid-weight denim in a straight cut. A dark, honest wash that works with everything.',
    ['100% cotton denim', 'Mid rise', 'Straight leg']],
  ['High-Rise Wide Jeans', 'jeans', 'women', 'sana-studio', 9200, null, ['indigo', 'white'], S, false, true, null,
    'A high-rise jean with a roomy leg that falls straight to the floor.',
    ['Rigid cotton denim', 'High rise', 'Wide leg']],
  ['Wool Overcoat', 'jackets', 'unisex', 'sana-atelier', 28500, 24500, ['camel', 'charcoal'], S, true, true, 'winter-edit-2026',
    'A long single-breasted overcoat in dense wool. Warm, structured and made to last for years.',
    ['Wool-blend', 'Notch lapel', 'Fully lined', 'Two front pockets']],
  ['Cropped Denim Jacket', 'jackets', 'women', 'sana-essentials', 8400, null, ['indigo', 'white'], S, false, false, null,
    'A boxy cropped jacket in sturdy denim with a classic trucker construction.',
    ['100% cotton denim', 'Cropped length', 'Button front']],
  ['Quilted Utility Jacket', 'jackets', 'men', 'sana-studio', 13400, 11200, ['olive', 'black'], S, false, false, 'winter-edit-2026',
    'A light quilted jacket with four pockets and a stand collar, easy to layer.',
    ['Quilted shell', 'Four pockets', 'Snap closure']],
  ['Leather Derby Shoes', 'shoes', 'men', 'sana-atelier', 18500, null, ['black', 'camel'], N, true, false, null,
    'Hand-finished leather derbies with a stacked heel and a durable sole.',
    ['Full-grain leather', 'Leather lining', 'Rubber-topped sole']],
  ['Minimal Leather Sneakers', 'shoes', 'unisex', 'sana-essentials', 12900, 10900, ['white', 'black'], N, true, true, null,
    'Low-top sneakers in smooth leather with a clean, unbranded profile.',
    ['Smooth leather upper', 'Cushioned insole', 'Cupsole']],
  ['Pointed Leather Flats', 'shoes', 'women', 'sana-studio', 10800, null, ['black', 'sand'], ['36', '37', '38', '39', '40'], false, false, null,
    'Slim pointed flats with a soft leather lining and a flexible sole.',
    ['Leather upper', 'Padded insole', 'Pointed toe']],
  ['Structured Leather Tote', 'bags', 'women', 'sana-atelier', 21500, 18500, ['black', 'camel'], FS, true, true, null,
    'A generous tote with a firm base and inner zip pocket, sized for a laptop.',
    ['Pebbled leather', 'Zip inner pocket', 'Fits a 14-inch laptop']],
  ['Everyday Crossbody', 'bags', 'unisex', 'sana-essentials', 9800, null, ['black', 'taupe', 'olive'], FS, false, false, null,
    'A compact crossbody with an adjustable strap and a magnetic flap.',
    ['Vegan leather', 'Adjustable strap', 'Magnetic closure']],
  ['Woven Wool Scarf', 'accessories', 'unisex', 'sana-atelier', 5200, null, ['camel', 'charcoal', 'rust'], FS, true, false, 'winter-edit-2026',
    'A wide woven scarf in soft wool with a brushed finish and fringed ends.',
    ['100% wool', '180 x 60 cm', 'Fringed ends']],
  ['Leather Belt', 'accessories', 'unisex', 'sana-essentials', 4600, 3900, ['black', 'camel'], ['S', 'M', 'L'], false, false, null,
    'A slim leather belt with a brushed metal buckle.',
    ['Genuine leather', '3 cm width', 'Brushed metal buckle']],
  ['Round Frame Sunglasses', 'accessories', 'unisex', 'sana-studio', 3800, null, ['black', 'camel'], FS, false, true, null,
    'Lightweight acetate frames with UV400 lenses.',
    ['Acetate frame', 'UV400 lenses', 'Includes soft case']],
];

export { C };
export const colorOf = (key) => C[key];
