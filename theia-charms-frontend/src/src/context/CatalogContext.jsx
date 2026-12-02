import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { loadCatalog, INITIAL_SETTINGS } from '../services/api';

const Ctx = createContext(null);
export const useCatalog = () => useContext(Ctx);
const KEY = 'theia_catalog_v1';

function readCache() {
  try { const c = JSON.parse(localStorage.getItem(KEY)); return c?.data && Array.isArray(c.data.products) ? c.data : null; } catch { return null; }
}

export function CatalogProvider({ children }) {
  // Show the last catalogue this visitor saw immediately, then refresh it in the background.
  const [state, setState] = useState(() => { const c = readCache(); return c ? { ...c, loading: false, error: null } : { products: [], categories: [], banners: [], settings: INITIAL_SETTINGS, loading: true, error: null }; });
  const [slow, setSlow] = useState(false);
  const [attempt, setAttempt] = useState(0);

  const load = useCallback(() => {
    setState((s) => ({ ...s, error: null, loading: s.products.length === 0 }));
    const t = setTimeout(() => setSlow(true), 4000);
    loadCatalog()
      .then((d) => { setState({ ...d, loading: false, error: null }); try { localStorage.setItem(KEY, JSON.stringify({ t: Date.now(), data: d })); } catch { /* storage full or blocked */ } })
      .catch((e) => setState((s) => ({ ...s, loading: false, error: e.message || 'Could not load' })))
      .finally(() => { clearTimeout(t); setSlow(false); });
  }, []);
  useEffect(() => { load(); }, [load]);
  // if the server was still waking up, try again a few times by itself
  useEffect(() => {
    if (!state.error || state.products.length || attempt >= 3) return undefined;
    const t = setTimeout(() => { setAttempt((a) => a + 1); load(); }, 8000);
    return () => clearTimeout(t);
  }, [state.error, state.products.length, attempt, load]);

  const value = useMemo(() => ({ ...state, slow, reload: () => { setAttempt(0); load(); }, byId: Object.fromEntries(state.products.map((p) => [p.productId, p])) }), [state, slow, load]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
