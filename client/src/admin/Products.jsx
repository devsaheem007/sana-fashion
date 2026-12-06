import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Spinner } from '../components/ui.jsx';
import { useToast } from '../context/Providers.jsx';
import { api, errMsg, img, money } from '../lib/api.js';
import { PageHead, Table, useLoad } from './AdminShell.jsx';

export function ProductList() {
  const toast = useToast();
  const [q, setQ] = useState('');
  const [items, load, setItems] = useLoad('/admin/products', 'items');
  const del = async (p) => {
    if (!window.confirm(`Delete "${p.name}"? This cannot be undone.`)) return;
    try { await api.delete(`/admin/products/${p._id}`); toast.success('Product deleted'); load(); } catch (e) { toast.error(errMsg(e)); }
  };
  const flip = async (p, field) => {
    try { await api.put(`/admin/products/${p._id}`, { ...p, category: p.category?._id, brand: p.brand?._id, collectionRef: p.collectionRef?._id, [field]: !p[field] }); load(); } catch (e) { toast.error(errMsg(e)); }
  };
  if (!items) return <Spinner />;
  const shown = items.filter((p) => p.name.toLowerCase().includes(q.toLowerCase()));
  return (
    <div>
      <PageHead title="Products"><Link to="/admin/products/new" className="btn btn-dark btn-sm">Add product</Link></PageHead>
      <input className="field mb-4 max-w-sm" placeholder="Search products" aria-label="Search products" value={q} onChange={(e) => setQ(e.target.value)} />
      <Table head={['', 'Product', 'Category', 'Price', 'Stock', 'Featured', 'Published', '']} empty={shown.length ? '' : 'No products found.'}>
        {shown.map((p) => (
          <tr key={p._id}>
            <td className="px-4 py-2"><img src={img(p.images?.[0]?.url)} alt="" className="h-14 w-11 object-cover" /></td>
            <td className="px-4 py-2 font-medium text-ink">{p.name}</td>
            <td className="px-4 py-2">{p.category?.name}</td>
            <td className="px-4 py-2">{money(p.discountPrice || p.price)}{p.discountPrice ? <span className="ml-2 text-taupe line-through">{money(p.price)}</span> : null}</td>
            <td className={`px-4 py-2 ${p.totalStock <= 10 ? 'font-semibold text-alert' : ''}`}>{p.totalStock}</td>
            <td className="px-4 py-2"><input type="checkbox" className="h-4 w-4 accent-black" aria-label="Featured" checked={p.featured} onChange={() => flip(p, 'featured')} /></td>
            <td className="px-4 py-2"><input type="checkbox" className="h-4 w-4 accent-black" aria-label="Published" checked={p.published} onChange={() => flip(p, 'published')} /></td>
            <td className="whitespace-nowrap px-4 py-2"><Link className="underline underline-offset-4" to={`/admin/products/${p._id}`}>Edit</Link><button className="ml-4 text-alert underline underline-offset-4" onClick={() => del(p)}>Delete</button></td>
          </tr>
        ))}
      </Table>
    </div>
  );
}

const empty = { name: '', description: '', details: [], price: '', discountPrice: '', category: '', gender: 'unisex', brand: '', collectionRef: '', featured: false, bestSeller: false, published: true, variants: [], images: [] };

export function ProductForm() {
  const { id } = useParams();
  const nav = useNavigate();
  const toast = useToast();
  const [f, setF] = useState(null);
  const [cats] = useLoad('/admin/categories', 'items');
  const [brands] = useLoad('/admin/brands', 'items');
  const [cols] = useLoad('/admin/collections', 'items');
  const [busy, setBusy] = useState(false);
  const [gen, setGen] = useState({ sizes: '', colors: '', stock: '10' }); // quick variant generator

  useEffect(() => {
    if (id === 'new') return setF(empty);
    api.get(`/admin/products/${id}`).then((r) => { const p = r.data.product; setF({ ...p, category: p.category?._id || '', brand: p.brand?._id || '', collectionRef: p.collectionRef?._id || '', discountPrice: p.discountPrice ?? '', details: p.details || [] }); }).catch((e) => toast.error(errMsg(e)));
  }, [id]); // eslint-disable-line

  if (!f || !cats || !brands || !cols) return <Spinner />;
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  const upload = async (e) => {
    const files = [...e.target.files];
    if (!files.length) return;
    const fd = new FormData(); files.forEach((x) => fd.append('images', x));
    try { const r = await api.post('/admin/upload', fd); setF({ ...f, images: [...f.images, ...r.data.images] }); toast.success('Images uploaded'); } catch (er) { toast.error(errMsg(er)); }
    e.target.value = '';
  };
  const move = (i, d) => { const a = [...f.images]; const j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; setF({ ...f, images: a }); };

  const generate = () => {
    const sizes = gen.sizes.split(',').map((s) => s.trim()).filter(Boolean);
    const colors = gen.colors.split(',').map((s) => s.trim()).filter(Boolean);
    if (!sizes.length || !colors.length) return toast.error('Enter sizes and colors separated by commas');
    const existing = new Map(f.variants.map((v) => [`${v.size}|${v.color}`, v]));
    const next = [];
    colors.forEach((c) => { const [name, hex] = c.split(':'); sizes.forEach((s) => next.push(existing.get(`${s}|${name.trim()}`) || { size: s, color: name.trim(), colorHex: hex?.trim() || '#222222', stock: Number(gen.stock) || 0 })); });
    setF({ ...f, variants: next });
  };
  const setVar = (i, k, v) => setF({ ...f, variants: f.variants.map((x, j) => (j === i ? { ...x, [k]: v } : x)) });

  const save = async (e) => {
    e.preventDefault();
    if (!f.variants.length) return toast.error('Add at least one size/color variant');
    setBusy(true);
    try {
      const body = { ...f, price: Number(f.price), discountPrice: f.discountPrice === '' ? null : Number(f.discountPrice), details: typeof f.details === 'string' ? f.details.split('\n').filter(Boolean) : f.details };
      if (id === 'new') await api.post('/admin/products', body); else await api.put(`/admin/products/${id}`, body);
      toast.success('Product saved'); nav('/admin/products');
    } catch (er) { toast.error(errMsg(er)); } finally { setBusy(false); }
  };

  return (
    <form onSubmit={save} className="max-w-4xl">
      <PageHead title={id === 'new' ? 'New product' : 'Edit product'}><Link to="/admin/products" className="btn btn-light btn-sm">Cancel</Link><button className="btn btn-dark btn-sm" disabled={busy}>{busy ? 'Saving…' : 'Save product'}</button></PageHead>
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="sm:col-span-2"><label className="label" htmlFor="pn">Name *</label><input id="pn" className="field" required value={f.name} onChange={set('name')} /></div>
        <div className="sm:col-span-2"><label className="label" htmlFor="pd">Description *</label><textarea id="pd" className="field min-h-[120px]" required value={f.description} onChange={set('description')} /></div>
        <div className="sm:col-span-2"><label className="label" htmlFor="pdt">Details (one per line)</label><textarea id="pdt" className="field min-h-[90px]" value={Array.isArray(f.details) ? f.details.join('\n') : f.details} onChange={(e) => setF({ ...f, details: e.target.value })} /></div>
        <div><label className="label" htmlFor="pp">Price (PKR) *</label><input id="pp" type="number" min="0" className="field" required value={f.price} onChange={set('price')} /></div>
        <div><label className="label" htmlFor="pdp">Discount price (PKR)</label><input id="pdp" type="number" min="0" className="field" value={f.discountPrice} onChange={set('discountPrice')} /></div>
        <div><label className="label" htmlFor="pc">Category *</label><select id="pc" className="field" required value={f.category} onChange={set('category')}><option value="">Select…</option>{cats.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}</select></div>
        <div><label className="label" htmlFor="pg">Department</label><select id="pg" className="field" value={f.gender} onChange={set('gender')}><option value="women">Women</option><option value="men">Men</option><option value="unisex">Unisex</option></select></div>
        <div><label className="label" htmlFor="pb">Brand</label><select id="pb" className="field" value={f.brand} onChange={set('brand')}><option value="">None</option>{brands.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}</select></div>
        <div><label className="label" htmlFor="pcol">Collection</label><select id="pcol" className="field" value={f.collectionRef} onChange={set('collectionRef')}><option value="">None</option>{cols.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}</select></div>
        <div className="flex flex-wrap gap-6 sm:col-span-2">
          {[['featured', 'Featured'], ['bestSeller', 'Best seller'], ['published', 'Published']].map(([k, l]) => <label key={k} className="flex items-center gap-2 text-[14px]"><input type="checkbox" className="h-4 w-4 accent-black" checked={!!f[k]} onChange={set(k)} /> {l}</label>)}
        </div>
      </div>

      <h2 className="mb-3 mt-12 font-serif text-2xl">Images</h2>
      <div className="flex flex-wrap gap-4">
        {f.images.map((im, i) => (
          <div key={im.url + i} className="w-28 text-center">
            <img src={img(im.url)} alt="" className="h-36 w-28 object-cover" />
            <div className="mt-1 flex justify-between text-[12px]"><button type="button" onClick={() => move(i, -1)} aria-label="Move earlier">←</button><button type="button" className="text-alert" onClick={() => setF({ ...f, images: f.images.filter((_, j) => j !== i) })}>Remove</button><button type="button" onClick={() => move(i, 1)} aria-label="Move later">→</button></div>
            {i === 0 && <p className="text-[11px] text-taupe">Main image</p>}
          </div>
        ))}
        <label className="flex h-36 w-28 cursor-pointer items-center justify-center border border-dashed border-taupe text-center text-[12px] text-charcoal/70 hover:border-ink">+ Upload<input type="file" accept="image/jpeg,image/png,image/webp" multiple className="hidden" onChange={upload} /></label>
      </div>
      <p className="mt-2 text-[12px] text-charcoal/60">JPG, PNG or WebP, up to 5MB each. Stored on Cloudinary when configured, otherwise on the server.</p>

      <h2 className="mb-3 mt-12 font-serif text-2xl">Variants &amp; inventory</h2>
      <div className="grid gap-3 border border-beige bg-paper p-4 sm:grid-cols-[1fr_1fr_100px_auto]">
        <input className="field" aria-label="Sizes" placeholder="Sizes: S, M, L" value={gen.sizes} onChange={(e) => setGen({ ...gen, sizes: e.target.value })} />
        <input className="field" aria-label="Colors" placeholder="Colors: Black:#111111, Ivory:#EFE9DD" value={gen.colors} onChange={(e) => setGen({ ...gen, colors: e.target.value })} />
        <input className="field" aria-label="Default stock" type="number" min="0" value={gen.stock} onChange={(e) => setGen({ ...gen, stock: e.target.value })} />
        <button type="button" className="btn btn-light btn-sm" onClick={generate}>Generate</button>
      </div>
      {f.variants.length > 0 && (
        <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[480px] text-[14px]"><thead><tr className="border-b border-ink text-left text-[11px] uppercase tracking-[0.15em]"><th className="py-2">Color</th><th>Size</th><th>Stock</th><th /></tr></thead>
          <tbody className="divide-y divide-beige">{f.variants.map((v, i) => (
            <tr key={i}><td className="py-2"><span className="mr-2 inline-block h-3.5 w-3.5 rounded-full border border-beige align-middle" style={{ background: v.colorHex }} />{v.color}</td><td>{v.size}</td><td><input type="number" min="0" aria-label={`Stock for ${v.color} ${v.size}`} className="field !w-24 !py-2" value={v.stock} onChange={(e) => setVar(i, 'stock', e.target.value)} /></td><td><button type="button" className="text-alert underline" onClick={() => setF({ ...f, variants: f.variants.filter((_, j) => j !== i) })}>Remove</button></td></tr>
          ))}</tbody></table></div>
      )}
    </form>
  );
}
