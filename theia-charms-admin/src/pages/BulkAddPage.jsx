import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/adminApi';
import { useToast } from '../context/ToastContext';
import { splitFile } from '../lib/splitImage';
import { fillRows } from '../lib/aiFill';
import { STYLE_LAYOUTS, MAX_IMAGES, nameFromFile } from '../lib/layouts';
import { ErrorBox, Modal, PageHeader, Spinner } from '../components/ui';

const MAX_ROWS = 50;
let seq = 0;
const newRow = (over = {}) => ({ id: ++seq, name: '', category: '', price: '', stock: 1, description: '', photos: [], uploaded: null, ...over });
const photo = (blob) => ({ key: ++seq, blob, url: URL.createObjectURL(blob) });
const looksGeneric = (n) => !n || /^(img|dsc|image|photo|whatsapp|screenshot|pxl|\d+)/i.test(n) || n.length < 3;
const isEmpty = (r) => !r.name.trim() && !r.photos.length && r.price === '' && !r.description.trim();

export default function BulkAddPage() {
  const toast = useToast();
  const [rows, setRows] = useState([newRow(), newRow(), newRow()]);
  const [cats, setCats] = useState([]); const [aiOn, setAiOn] = useState(false);
  const [mode, setMode] = useState('one'); // how pictures become products: one picture = one product, or one picture = styles of ONE product
  const [bulk, setBulk] = useState({ category: '', price: '', stock: '' });
  const [busy, setBusy] = useState(''); const [err, setErr] = useState(''); const [result, setResult] = useState(null);
  const [paste, setPaste] = useState(null); const pickRef = useRef();

  useEffect(() => { api.categories().then((r) => setCats(r.data.filter((c) => c.isActive))).catch((e) => setErr(e.message)); api.importStatus().then((r) => setAiOn(Boolean(r.data.aiEnabled))).catch(() => {}); }, []);
  const upd = (id, patch) => setRows((rs) => rs.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  const del = (id) => setRows((rs) => rs.filter((r) => r.id !== id));
  const room = () => MAX_ROWS - rows.filter((r) => !isEmpty(r)).length;

  const addPictures = async (list) => {
    const files = [...list].filter((f) => f.type.startsWith('image/'));
    if (!files.length) return;
    setErr(''); setBusy('Preparing pictures…');
    try {
      const made = [];
      for (const f of files) {
        const parts = mode === 'one' ? [f] : await splitFile(f, mode); // styles: the picture is cut, all parts go to ONE product
        const nm = nameFromFile(f.name);
        made.push(newRow({ name: looksGeneric(nm) ? '' : nm, photos: parts.slice(0, MAX_IMAGES).map(photo) }));
      }
      setRows((rs) => { const keep = rs.filter((r) => !isEmpty(r)); if (keep.length + made.length > MAX_ROWS) { setErr(`Only ${MAX_ROWS} products can be added at a time - the extra ones were left out.`); } return [...keep, ...made].slice(0, MAX_ROWS); });
    } catch (e) { setErr(e.message); } finally { setBusy(''); }
  };
  const addToRow = (id, list) => { const files = [...list].filter((f) => f.type.startsWith('image/')); setRows((rs) => rs.map((r) => (r.id === id ? { ...r, uploaded: null, photos: [...r.photos, ...files.map(photo)].slice(0, MAX_IMAGES) } : r))); };

  const applyBulk = () => setRows((rs) => rs.map((r) => (isEmpty(r) ? r : { ...r, ...(bulk.category && { category: bulk.category }), ...(bulk.price !== '' && { price: bulk.price }), ...(bulk.stock !== '' && { stock: bulk.stock }) })));

  const doPaste = () => { // Excel / Google Sheets columns: Name, Category, Price, Stock, Description
    const lines = paste.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const made = lines.map((l) => {
      const [name = '', category = '', price = '', stock = '', ...desc] = l.split('\t');
      const cat = cats.find((c) => c.name.toLowerCase() === category.trim().toLowerCase());
      return newRow({ name: name.trim(), category: cat ? cat._id : '', price: price.replace(/[^\d.]/g, ''), stock: stock.replace(/[^\d]/g, '') || 1, description: desc.join(' ').trim() });
    });
    setRows((rs) => [...rs.filter((r) => !isEmpty(r)), ...made].slice(0, MAX_ROWS)); setPaste(null); toast(`${made.length} rows added`);
  };

  const aiAll = async () => {
    const targets = rows.filter((r) => r.photos.length && !r.name.trim());
    if (!targets.length) return toast('Every row with a picture already has a name');
    setBusy('AI is writing names & descriptions…'); setErr('');
    const res = await fillRows(targets, (r) => r.photos.map((p) => p.blob),
      (r, d) => upd(r.id, { name: d.name || r.name, description: r.description || d.description, category: r.category || d.categoryId || '' }),
      { onProgress: (n) => setBusy(`AI is writing… ${n} / ${targets.length}`) });
    setBusy(''); toast(res.stopped ? `AI wrote ${res.done}. ${res.stopped}` : `AI wrote ${res.done} name(s). Please read them before saving.`);
  };
  const aiOne = async (r) => {
    setBusy('AI is writing…');
    const res = await fillRows([r], (x) => x.photos.map((p) => p.blob), (x, d) => upd(x.id, { name: d.name || x.name, description: d.description || x.description, category: x.category || d.categoryId || '' }), { overwrite: true });
    setBusy(''); if (res.stopped) toast(res.stopped, 'err'); else if (res.failed) toast('AI could not read this picture', 'err');
  };

  const filled = rows.filter((r) => !isEmpty(r));
  const problems = (r) => [!r.name.trim() && 'name', !r.category && 'category', (r.price === '' || !(Number(r.price) >= 0)) && 'price'].filter(Boolean);
  const blocked = filled.some((r) => problems(r).length);

  const save = async () => {
    setErr(''); setBusy('Saving…');
    try {
      const jobs = [];
      filled.forEach((r) => { if (!r.uploaded) r.photos.forEach((p) => jobs.push({ id: r.id, blob: p.blob })); });
      const byRow = new Map();
      for (let i = 0; i < jobs.length; i += 5) {
        setBusy(`Uploading photos ${Math.min(i + 5, jobs.length)} / ${jobs.length}…`);
        const grp = jobs.slice(i, i + 5);
        const up = await api.upload(grp.map((j, k) => new File([j.blob], `item-${j.id}-${i + k}.jpg`, { type: 'image/jpeg' })));
        grp.forEach((j, k) => byRow.set(j.id, [...(byRow.get(j.id) || []), up.data[k]]));
      }
      byRow.forEach((imgs, id) => upd(id, { uploaded: imgs })); // remembered, so a retry does not upload again
      setBusy('Adding products…');
      const items = filled.map((r) => ({ name: r.name, description: r.description, category: r.category, price: Number(r.price), stock: Number(r.stock), images: r.uploaded || byRow.get(r.id) || [] }));
      const r = await api.confirmImport(items);
      const failedIdx = new Set(r.data.failed.map((x) => x.index));
      setRows((rs) => { const keepIds = new Set(filled.filter((_, i) => failedIdx.has(i)).map((x) => x.id)); const left = rs.filter((x) => keepIds.has(x.id)); return left.length ? left : [newRow(), newRow(), newRow()]; });
      setResult(r.data);
    } catch (e) { setErr(e.message); } finally { setBusy(''); }
  };

  if (!cats.length && !err) return <Spinner />;
  const field = 'input !py-2';
  return (
    <>
      <PageHeader title="Add Many Products" subtitle="Add a whole batch in one go - from pictures, from an Excel sheet, or by typing in the list below.">
        <button className="btn-ghost" onClick={() => setPaste('')}>📋 Paste from Excel</button>
      </PageHeader>
      <ErrorBox error={err} />
      {result && (
        <div className="card mb-4"><p className="font-medium text-green-800">✅ {result.created.length} product(s) added: {result.created.map((c) => c.productId).join(', ')}. <Link to="/products" className="underline">View products</Link></p>
          {result.failed.length > 0 && <div className="mt-2 text-sm text-red-800"><p>{result.failed.length} could not be added (they stay below so you can fix them):</p>{result.failed.map((f) => <p key={f.index}>• {f.name || `Item ${f.index + 1}`}: {f.error}</p>)}</div>}</div>
      )}

      <div className="card mb-4 space-y-3">
        <div className="grid gap-3 md:grid-cols-[1fr_auto] md:items-end">
          <div><label className="label" htmlFor="mode">When I add pictures, each picture is…</label>
            <select id="mode" className={field} value={mode} onChange={(e) => setMode(e.target.value)}>
              <option value="one">one product (one row per picture)</option>
              {STYLE_LAYOUTS.map(([k, t]) => <option key={k} value={k}>a picture with {t} of ONE item (split into photos)</option>)}
            </select></div>
          <div><button className="btn-primary" onClick={() => pickRef.current.click()} disabled={Boolean(busy)}>📷 Add pictures (many at once)</button>
            <input ref={pickRef} type="file" hidden multiple accept="image/*" onChange={(e) => { addPictures(e.target.files); e.target.value = ''; }} /></div>
        </div>
        <div className="flex flex-wrap items-end gap-2 border-t border-[#F3E6E1] pt-3">
          <select className={`${field} !w-44`} value={bulk.category} onChange={(e) => setBulk({ ...bulk, category: e.target.value })} aria-label="Category for all"><option value="">Category for all…</option>{cats.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}</select>
          <input className={`${field} !w-28`} type="number" min="0" placeholder="Price for all ₹" value={bulk.price} onChange={(e) => setBulk({ ...bulk, price: e.target.value })} />
          <input className={`${field} !w-24`} type="number" min="0" placeholder="Stock" value={bulk.stock} onChange={(e) => setBulk({ ...bulk, stock: e.target.value })} />
          <button className="btn-ghost !py-2" onClick={applyBulk}>Apply to all rows</button>
          <button className="btn-ghost !py-2" disabled={!aiOn || Boolean(busy)} title={aiOn ? '' : 'Add a free GEMINI_API_KEY to the API to switch AI on'} onClick={aiAll}>✨ Write all names & descriptions with AI</button>
        </div>
        {busy && <p className="text-sm text-brand-burgundy" role="status">{busy}</p>}
      </div>

      <div className="space-y-3">
        {rows.map((r, n) => {
          const bad = isEmpty(r) ? [] : problems(r);
          return (
            <div key={r.id} className="card grid gap-3 !p-3 md:grid-cols-[190px_1fr]">
              <div>
                <p className="mb-1 text-xs text-brand-dark/50">#{n + 1}</p>
                <div className="grid grid-cols-3 gap-1">
                  {r.photos.map((p) => (
                    <div key={p.key} className="relative"><img src={p.url} alt="" className="aspect-square w-full rounded-lg object-cover" />
                      <button type="button" aria-label="Remove this photo" onClick={() => upd(r.id, { uploaded: null, photos: r.photos.filter((x) => x.key !== p.key) })} className="absolute right-0 top-0 rounded-bl bg-black/60 px-1 text-[10px] text-white">✕</button></div>
                  ))}
                  {r.photos.length < MAX_IMAGES && (
                    <label className="flex aspect-square cursor-pointer items-center justify-center rounded-lg border-2 border-dashed border-brand-gold/60 text-xl text-brand-gold hover:bg-brand-blush" title="Add photos to this product">＋
                      <input type="file" hidden multiple accept="image/*" onChange={(e) => { addToRow(r.id, e.target.files); e.target.value = ''; }} /></label>
                  )}
                </div>
              </div>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-[2fr_1.2fr_100px_80px]">
                <input className={`${field} ${bad.includes('name') && '!border-red-500'}`} placeholder="Product name *" value={r.name} onChange={(e) => upd(r.id, { name: e.target.value })} aria-label="Name" />
                <select className={`${field} ${bad.includes('category') && '!border-red-500'}`} value={r.category} onChange={(e) => upd(r.id, { category: e.target.value })} aria-label="Category"><option value="">Category *</option>{cats.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}</select>
                <input className={`${field} ${bad.includes('price') && '!border-red-500'}`} type="number" min="0" placeholder="Price ₹ *" value={r.price} onChange={(e) => upd(r.id, { price: e.target.value })} aria-label="Price" />
                <input className={field} type="number" min="0" placeholder="Stock" value={r.stock} onChange={(e) => upd(r.id, { stock: e.target.value })} aria-label="Stock" />
                <textarea rows={2} className={`${field} text-xs sm:col-span-2 lg:col-span-4`} placeholder="Description (optional)" value={r.description} onChange={(e) => upd(r.id, { description: e.target.value })} aria-label="Description" />
                <div className="flex items-center gap-2 sm:col-span-2 lg:col-span-4">
                  <button type="button" className="btn-ghost !py-1 !text-xs" disabled={!aiOn || !r.photos.length || Boolean(busy)} onClick={() => aiOne(r)}>✨ Write with AI</button>
                  <button type="button" className="btn-ghost !py-1 !text-xs text-red-700" onClick={() => del(r.id)}>Remove row</button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="card sticky bottom-3 z-20 mt-4 flex flex-wrap items-center gap-3">
        <button className="btn-ghost" onClick={() => setRows((rs) => [...rs, ...[1, 2, 3, 4, 5].map(() => newRow())].slice(0, MAX_ROWS + 5))}>+ Add 5 empty rows</button>
        <span className="text-sm text-brand-dark/60">{filled.length} product(s) ready{room() < 0 ? ' (maximum 50)' : ''}</span>
        {blocked && <span className="text-sm text-red-700">Fill the red fields (name, category and price are required - prices are never guessed).</span>}
        <button className="btn-primary ml-auto" disabled={!filled.length || blocked || Boolean(busy) || filled.length > MAX_ROWS} onClick={save}>Save {filled.length || ''} product{filled.length === 1 ? '' : 's'}</button>
      </div>

      {paste !== null && (
        <Modal title="Paste from Excel / Google Sheets" onClose={() => setPaste(null)}>
          <p className="mb-2 text-sm text-brand-dark/70">Copy cells with these columns in this order and paste them here: <b>Name, Category, Price, Stock, Description</b>. Photos can be added to each row afterwards.</p>
          <textarea className="input h-48 font-mono text-xs" value={paste} onChange={(e) => setPaste(e.target.value)} placeholder={'Pearl Studs\tEarrings\t299\t5\tSmall pearl studs'} />
          <div className="mt-4 flex justify-end gap-2"><button className="btn-ghost" onClick={() => setPaste(null)}>Cancel</button><button className="btn-primary" disabled={!paste.trim()} onClick={doPaste}>Add rows</button></div>
        </Modal>
      )}
    </>
  );
}
