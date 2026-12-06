import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, errMsg, money } from '../lib/api.js';
import ProductCard from '../components/ProductCard.jsx';
import { Reveal, Spinner, Empty, Seo, Icon } from '../components/ui.jsx';

const SORTS = [
  ['newest', 'Newest'],
  ['popular', 'Most popular'],
  ['price-asc', 'Price: low to high'],
  ['price-desc', 'Price: high to low'],
];

// a filter group that can be a list of checkboxes
function Group({ title, children, open: o = true }) {
  const [open, setOpen] = useState(o);
  return (
    <div className="border-b border-beige py-5">
      <button className="flex w-full items-center justify-between text-left text-[12px] font-semibold uppercase tracking-[0.18em]" onClick={() => setOpen(!open)} aria-expanded={open}>
        {title}<span className={`transition-transform ${open ? 'rotate-180' : ''}`}><Icon name="chevron" size={16} /></span>
      </button>
      {open && <div className="mt-4">{children}</div>}
    </div>
  );
}

export default function Shop() {
  const [sp, setSp] = useSearchParams();
  const [opts, setOpts] = useState(null);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [drawer, setDrawer] = useState(false);
  const [price, setPrice] = useState({ min: '', max: '' });

  const params = useMemo(() => Object.fromEntries(sp.entries()), [sp]);
  const list = (k) => (params[k] ? params[k].split(',') : []);

  useEffect(() => { api.get('/products/filters').then((r) => setOpts(r.data)).catch(() => {}); }, []);
  useEffect(() => { setPrice({ min: params.minPrice || '', max: params.maxPrice || '' }); }, [params.minPrice, params.maxPrice]);

  useEffect(() => {
    let live = true;
    setLoading(true);
    api.get('/products', { params: { ...params, limit: 12 } })
      .then((r) => { if (live) { setData(r.data); setErr(''); } })
      .catch((e) => live && setErr(errMsg(e)))
      .finally(() => live && setLoading(false));
    return () => { live = false; };
  }, [params]);

  useEffect(() => { document.body.classList.toggle('no-scroll', drawer); return () => document.body.classList.remove('no-scroll'); }, [drawer]);

  const update = (patch) => {
    const n = { ...params, ...patch };
    Object.keys(n).forEach((k) => (n[k] === '' || n[k] == null || (Array.isArray(n[k]) && !n[k].length)) && delete n[k]);
    if (!('page' in patch)) delete n.page;
    setSp(n);
  };
  const toggle = (key, val) => {
    const cur = list(key);
    update({ [key]: (cur.includes(val) ? cur.filter((x) => x !== val) : [...cur, val]).join(',') });
  };

  const active = ['category', 'brand', 'size', 'color', 'minPrice', 'maxPrice', 'inStock', 'gender', 'collection', 'search'].filter((k) => params[k]);
  const title = params.search ? `Results for “${params.search}”` : params.gender === 'women' ? 'Women' : params.gender === 'men' ? 'Men' : params.collection ? 'The Collection' : 'The Shop';

  const check = (key, value, label, extra) => (
    <label key={value} className="flex cursor-pointer items-center gap-3 py-1.5 text-[14px]">
      <input type="checkbox" className="h-4 w-4 accent-black" checked={list(key).includes(value)} onChange={() => toggle(key, value)} />
      {extra}{label}
    </label>
  );

  const Filters = (
    <>
      {opts && (
        <>
          <Group title="Category">
            {opts.categories.map((c) => check('category', c.slug, c.name))}
          </Group>
          <Group title="Brand" open={false}>{opts.brands.map((b) => check('brand', b.slug, b.name))}</Group>
          <Group title="Size">
            <div className="flex flex-wrap gap-2">
              {opts.sizes.map((s) => (
                <button key={s} onClick={() => toggle('size', s)} className={`min-w-[44px] border px-3 py-2 text-[13px] ${list('size').includes(s) ? 'border-ink bg-ink text-ivory' : 'border-beige hover:border-ink'}`}>{s}</button>
              ))}
            </div>
          </Group>
          <Group title="Color">
            <div className="grid gap-1">
              {opts.colors.map((c) => check('color', c.name, c.name, <span className="h-4 w-4 rounded-full border border-beige" style={{ background: c.hex }} />))}
            </div>
          </Group>
          <Group title="Price (PKR)">
            <div className="flex items-center gap-2">
              <input aria-label="Minimum price" type="number" min="0" placeholder={String(opts.priceRange.min)} value={price.min} onChange={(e) => setPrice({ ...price, min: e.target.value })} className="field !py-2.5" />
              <span>–</span>
              <input aria-label="Maximum price" type="number" min="0" placeholder={String(opts.priceRange.max)} value={price.max} onChange={(e) => setPrice({ ...price, max: e.target.value })} className="field !py-2.5" />
            </div>
            <button className="btn btn-light btn-sm mt-3 w-full" onClick={() => update({ minPrice: price.min, maxPrice: price.max })}>Apply price</button>
          </Group>
          <Group title="Availability">
            <label className="flex cursor-pointer items-center gap-3 py-1.5 text-[14px]">
              <input type="checkbox" className="h-4 w-4 accent-black" checked={params.inStock === 'true'} onChange={(e) => update({ inStock: e.target.checked ? 'true' : '' })} />
              In stock only
            </label>
          </Group>
        </>
      )}
    </>
  );

  return (
    <>
      <Seo title={title} description="Browse the full Sana Fashion collection: filter by category, size, color and price." />
      <section className="container-page pb-6 pt-10">
        <p className="eyebrow">Sana Fashion</p>
        <h1 className="mt-3 font-serif text-display-lg font-semibold">{title}</h1>
      </section>

      <div className="container-page">
        <div className="sticky top-[78px] z-30 flex items-center justify-between gap-3 border-y border-beige bg-ivory py-3">
          <div className="flex items-center gap-4">
            <button className="btn btn-light btn-sm lg:hidden" onClick={() => setDrawer(true)}><Icon name="filter" size={16} /> Filters{active.length ? ` (${active.length})` : ''}</button>
            <p className="text-[13px] text-charcoal/70" aria-live="polite">{data ? `${data.total} product${data.total === 1 ? '' : 's'}` : ' '}</p>
          </div>
          <label className="flex items-center gap-2 text-[13px]">
            <span className="hidden text-charcoal/70 sm:inline">Sort by</span>
            <select value={params.sort || 'newest'} onChange={(e) => update({ sort: e.target.value })} className="border border-beige bg-paper px-3 py-2.5 text-[13px] focus:border-ink focus:outline-none">
              {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </label>
        </div>

        <div className="grid gap-12 py-10 lg:grid-cols-[260px_1fr]">
          <aside className="hidden lg:block" aria-label="Filters">{Filters}</aside>

          <div>
            {active.length > 0 && (
              <div className="mb-6 flex flex-wrap items-center gap-2">
                {active.map((k) => (
                  <button key={k} onClick={() => update({ [k]: '' })} className="inline-flex items-center gap-2 border border-ink px-3 py-1.5 text-[12px]">
                    {k === 'inStock' ? 'In stock' : k === 'minPrice' ? `From ${money(params[k])}` : k === 'maxPrice' ? `Up to ${money(params[k])}` : params[k].replace(/,/g, ', ')}<Icon name="close" size={12} />
                  </button>
                ))}
                <button onClick={() => setSp({})} className="link-u ml-2 text-[12px] font-semibold uppercase tracking-[0.15em]">Clear all</button>
              </div>
            )}

            {loading && !data ? <Spinner /> : err ? (
              <Empty title="Something went wrong" text={err} />
            ) : data.items.length === 0 ? (
              <Empty title={params.search ? `No results for “${params.search}”` : 'No products match'} text={params.search ? 'Check the spelling or try a broader term.' : 'Try removing a filter or two.'} cta="Clear filters" to="/shop" />
            ) : (
              <>
                <div className={`grid grid-cols-2 gap-x-4 gap-y-10 transition-opacity sm:gap-x-6 xl:grid-cols-3 ${loading ? 'opacity-50' : ''}`}>
                  {data.items.map((p, i) => <Reveal key={p._id} from={i % 2 ? 'right' : 'left'} delay={(i % 3) * 80}><ProductCard product={p} /></Reveal>)}
                </div>
                {data.pages > 1 && (
                  <nav className="mt-16 flex items-center justify-center gap-2" aria-label="Pagination">
                    <button className="btn btn-light btn-sm" disabled={data.page <= 1} onClick={() => update({ page: String(data.page - 1) })}>Previous</button>
                    <span className="px-4 text-[13px]">Page {data.page} of {data.pages}</span>
                    <button className="btn btn-light btn-sm" disabled={data.page >= data.pages} onClick={() => update({ page: String(data.page + 1) })}>Next</button>
                  </nav>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {drawer && (
        <div className="fixed inset-0 z-[75] flex">
          <div className="flex h-full w-full max-w-[400px] flex-col bg-ivory">
            <div className="flex items-center justify-between border-b border-beige px-6 py-5">
              <h2 className="font-serif text-2xl">Filters</h2>
              <button onClick={() => setDrawer(false)} aria-label="Close filters"><Icon name="close" size={24} /></button>
            </div>
            <div className="flex-1 overflow-y-auto px-6 pb-6">{Filters}</div>
            <div className="grid grid-cols-2 gap-3 border-t border-beige p-5">
              <button className="btn btn-light" onClick={() => { setSp({}); }}>Clear</button>
              <button className="btn btn-dark" onClick={() => setDrawer(false)}>{data ? `Show ${data.total}` : 'Done'}</button>
            </div>
          </div>
          <button className="flex-1 bg-ink/50" aria-label="Close filters" onClick={() => setDrawer(false)} />
        </div>
      )}
    </>
  );
}
