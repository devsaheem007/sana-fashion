import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, errMsg } from '../lib/api.js';
import ProductCard from '../components/ProductCard.jsx';
import { Reveal, Spinner, Seo, Icon } from '../components/ui.jsx';
import { useToast } from '../context/Providers.jsx';

function SectionHead({ eyebrow, title, link, to }) {
  return (
    <div className="mb-10 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
      <Reveal from="left">
        <p className="eyebrow">{eyebrow}</p>
        <h2 className="mt-3 font-serif text-display-md font-semibold">{title}</h2>
      </Reveal>
      {link && <Reveal from="right"><Link to={to} className="link-u text-[12px] font-semibold uppercase tracking-[0.18em]">{link}</Link></Reveal>}
    </div>
  );
}

function Grid({ items, cols = 'lg:grid-cols-4' }) {
  return (
    <div className={`grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 ${cols}`}>
      {items.map((p, i) => <Reveal key={p._id} from="bottom" delay={(i % 4) * 90}><ProductCard product={p} /></Reveal>)}
    </div>
  );
}

function CollectionTile({ title, sub, to, image, from = 'left', tall = true }) {
  return (
    <Reveal from={from}>
      <Link to={to} className="group relative block overflow-hidden bg-beige">
        <img src={image} alt="" loading="lazy" className={`w-full object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-[1.03] ${tall ? 'aspect-[4/5]' : 'aspect-[4/3]'}`} />
        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between p-6 sm:p-8">
          <div>
            <p className="eyebrow !text-ink/70">{sub}</p>
            <h3 className="mt-2 font-serif text-4xl font-semibold text-ink sm:text-5xl">{title}</h3>
          </div>
          <span className="flex h-12 w-12 items-center justify-center bg-ink text-ivory transition-transform group-hover:translate-x-1"><Icon name="arrow" /></span>
        </div>
      </Link>
    </Reveal>
  );
}

const TESTIMONIALS = [
  { q: 'The fit of the wool trousers is exactly what I had been searching for. They look even better in person.', n: 'Ayesha K.', c: 'Karachi' },
  { q: 'Beautifully finished pieces and packaging. Delivery to Lahore took two days and the sizing guide was accurate.', n: 'Hamza R.', c: 'Lahore' },
  { q: 'I order from Sana every season now. The quality is consistent and customer care actually replies.', n: 'Mariam S.', c: 'Islamabad' },
];

export default function Home() {
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  const toast = useToast();
  const [email, setEmail] = useState('');

  useEffect(() => { api.get('/home').then((r) => setD(r.data)).catch((e) => setErr(errMsg(e))); }, []);

  const subscribe = async (e) => {
    e.preventDefault();
    try { const r = await api.post('/newsletter', { email }); toast.success(r.data.message); setEmail(''); }
    catch (er) { toast.error(errMsg(er)); }
  };

  if (err) return <div className="container-page py-32 text-center"><h1 className="font-serif text-4xl">We could not load the store</h1><p className="mt-3 text-charcoal/70">{err}</p></div>;
  if (!d) return <Spinner />;

  return (
    <>
      <Seo title="" description="Sana Fashion: premium women's and men's clothing, shoes, bags and accessories. Delivery across Pakistan." />

      {/* 3–4. HERO */}
      <section className="container-page pt-6 sm:pt-10">
        <div className="grid items-end gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <Reveal from="left"><p className="eyebrow">Winter Edit 2026</p></Reveal>
            <Reveal from="left" delay={80}>
              <h1 className="mt-5 font-serif text-display-xl font-semibold">
                Dressed<br />for the <em className="font-medium italic">season</em><br />ahead.
              </h1>
            </Reveal>
            <Reveal from="bottom" delay={180}>
              <p className="mt-8 max-w-md text-[17px] leading-relaxed text-charcoal/80">Structured wool, soft knits and tailored silhouettes. Considered clothing designed to be worn on repeat.</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link to="/shop?collection=winter-edit-2026" className="btn btn-dark">Shop the edit</Link>
                <Link to="/shop?sort=newest" className="btn btn-light">New arrivals</Link>
              </div>
            </Reveal>
          </div>
          <Reveal from="right" className="lg:col-span-5">
            <Link to="/shop?collection=winter-edit-2026" className="block overflow-hidden bg-beige">
              <img src="/images/editorial/hero.jpg" alt="Winter Edit 2026 campaign" className="aspect-[4/5] w-full object-cover" />
            </Link>
          </Reveal>
        </div>
      </section>

      {/* 6. NEW ARRIVALS */}
      <section className="container-page mt-32">
        <SectionHead eyebrow="Just landed" title="New Arrivals" link="View all" to="/shop?sort=newest" />
        <Grid items={d.newArrivals.slice(0, 8)} />
      </section>

      {/* 8–10. DEPARTMENTS */}
      <section className="container-page mt-32">
        <SectionHead eyebrow="Shop by department" title="Women. Men. Accessories." />
        <div className="grid gap-4 md:grid-cols-3 md:gap-6">
          <CollectionTile title="Women" sub="Dresses, tops, tailoring" to="/shop?gender=women" image="/images/editorial/women.jpg" from="left" />
          <CollectionTile title="Men" sub="Shirts, trousers, outerwear" to="/shop?gender=men" image="/images/editorial/men.jpg" from="bottom" />
          <CollectionTile title="Accessories" sub="Bags, shoes, finishing touches" to="/shop?category=bags,accessories,shoes" image="/images/editorial/accessories.jpg" from="right" />
        </div>
      </section>

      {/* 7. BEST SELLERS */}
      <section className="container-page mt-32">
        <SectionHead eyebrow="Most loved" title="Best Sellers" link="Shop best sellers" to="/shop?sort=popular" />
        <Grid items={d.bestSellers.slice(0, 4)} />
      </section>

      {/* 11. SEASONAL COLLECTION */}
      {d.collection && (
        <section className="mt-32 bg-beige">
          <div className="container-page grid items-center gap-12 py-20 lg:grid-cols-2">
            <Reveal from="left">
              <img src={d.collection.slug === 'winter-edit-2026' ? '/images/editorial/winter.jpg' : (d.collection.image?.url || '/editorial/collection.svg')} alt={d.collection.name} loading="lazy" className="aspect-[4/5] w-full object-cover" />
            </Reveal>
            <Reveal from="right">
              <p className="eyebrow">{d.collection.season}</p>
              <h2 className="mt-4 font-serif text-display-lg font-semibold">{d.collection.name}</h2>
              <p className="mt-6 max-w-md text-[17px] leading-relaxed text-charcoal/80">{d.collection.description}</p>
              <Link to={`/shop?collection=${d.collection.slug}`} className="btn btn-dark mt-10">Explore the collection</Link>
            </Reveal>
          </div>
        </section>
      )}

      {/* Women / Men feature rows */}
      <section className="container-page mt-32">
        <SectionHead eyebrow="Women's collection" title="Tailored, fluid, effortless" link="Shop women" to="/shop?gender=women" />
        <Grid items={d.women} />
      </section>
      <section className="container-page mt-28">
        <SectionHead eyebrow="Men's collection" title="Sharp essentials" link="Shop men" to="/shop?gender=men" />
        <Grid items={d.men} />
      </section>
      <section className="container-page mt-28">
        <SectionHead eyebrow="Accessories collection" title="The finishing touch" link="Shop accessories" to="/shop?category=bags,accessories,shoes" />
        <Grid items={d.accessories} />
      </section>

      {/* 12. EDITORIAL CAMPAIGN */}
      <section className="container-page mt-32">
        <div className="grid gap-6 lg:grid-cols-12">
          <Reveal from="left" className="lg:col-span-7">
            <div className="relative overflow-hidden bg-beige">
              <img src="/images/editorial/campaign.jpg" alt="" loading="lazy" className="aspect-[5/4] w-full object-cover" />
              <h2 className="absolute left-6 top-6 max-w-[60%] font-serif text-display-md font-semibold text-ink sm:left-10 sm:top-10">Made slowly.<br />Worn for years.</h2>
            </div>
          </Reveal>
          <Reveal from="right" className="flex flex-col justify-end lg:col-span-5">
            <p className="eyebrow">The campaign</p>
            <p className="mt-4 text-[17px] leading-relaxed text-charcoal/80">Every Sana piece begins with the fabric. We choose fibres that age well, cut patterns that flatter, and finish seams so a garment holds up long after the season ends.</p>
            <Link to="/about" className="link-u mt-6 w-fit text-[12px] font-semibold uppercase tracking-[0.18em]">Our story</Link>
          </Reveal>
        </div>
      </section>

      {/* 13. PROMO BANNER */}
      <section className="mt-32 bg-ink text-ivory">
        <div className="container-page grid items-center gap-8 py-20 lg:grid-cols-[1fr_auto]">
          <Reveal from="left">
            <p className="eyebrow !text-taupe">Welcome offer</p>
            <h2 className="mt-3 font-serif text-display-md font-semibold !text-ivory">10% off your first order</h2>
            <p className="mt-4 max-w-lg text-ivory/75">Create an account and use code <b className="text-ivory">WELCOME10</b> at checkout on orders over PKR 3,000.</p>
          </Reveal>
          <Reveal from="right"><Link to="/register" className="btn btn-white">Create account</Link></Reveal>
        </div>
      </section>

      {/* 14. TESTIMONIALS */}
      <section className="container-page mt-32">
        <SectionHead eyebrow="Kind words" title="From our customers" />
        <div className="grid gap-px bg-beige md:grid-cols-3">
          {TESTIMONIALS.map((t, i) => (
            <Reveal key={t.n} from={i === 0 ? 'left' : i === 2 ? 'right' : 'bottom'} className="bg-ivory p-8 md:p-10">
              <p className="font-serif text-[26px] leading-snug text-ink">“{t.q}”</p>
              <p className="mt-8 text-[13px] font-semibold uppercase tracking-[0.18em]">{t.n}</p>
              <p className="text-[13px] text-taupe">{t.c}</p>
            </Reveal>
          ))}
        </div>
      </section>

      {/* 15. NEWSLETTER */}
      <section className="container-page mt-32">
        <Reveal from="bottom" className="mx-auto max-w-3xl text-center">
          <p className="eyebrow">The Sana letter</p>
          <h2 className="mt-4 font-serif text-display-md font-semibold">Be first to know.</h2>
          <p className="mx-auto mt-4 max-w-md text-charcoal/75">New collections, restocks and private offers. One considered email a month.</p>
          <form onSubmit={subscribe} className="mx-auto mt-8 flex max-w-lg border border-ink">
            <label htmlFor="home-news" className="sr-only">Email address</label>
            <input id="home-news" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Your email address" className="w-full bg-transparent px-5 py-4 outline-none placeholder:text-taupe" />
            <button className="bg-ink px-7 text-[12px] font-semibold uppercase tracking-[0.18em] text-ivory">Subscribe</button>
          </form>
        </Reveal>
      </section>

      {/* 16. SOCIAL */}
      <section className="container-page mt-32">
        <SectionHead eyebrow="@sanafashion" title="On Instagram" link="Follow us" to="/contact" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {[1, 2, 3, 4, 5, 6].map((n, i) => (
            <Reveal key={n} from={i % 2 ? 'bottom' : 'left'} delay={i * 60}>
              <Link to="/shop?sort=newest" className="block overflow-hidden bg-beige"><img src={`/images/editorial/look-${n}.jpg`} alt={`Look ${n}`} loading="lazy" className="aspect-[4/5] w-full object-cover transition-transform duration-700 hover:scale-105" /></Link>
            </Reveal>
          ))}
        </div>
      </section>
    </>
  );
}
