import { useCatalog } from '../../context/CatalogContext';

// Shown only while there is nothing to show yet: friendly "waking up" message, or a retry button.
export default function CatalogStatus() {
  const { products, loading, error, slow, reload } = useCatalog();
  if (products.length) return null;
  if (loading) {
    return (
      <div className="section mt-10" role="status">
        <div className="rounded-2xl bg-brand-blush px-6 py-10 text-center">
          <div className="mx-auto mb-3 h-8 w-8 animate-spin rounded-full border-2 border-brand-gold border-t-brand-burgundy" />
          <p className="text-sm text-brand-dark/80">{slow ? 'Waking up our catalogue… the first visit after a quiet spell can take up to a minute. Thank you for waiting ♡' : 'Loading our collection…'}</p>
        </div>
      </div>
    );
  }
  if (error) {
    return (
      <div className="section mt-10" role="alert">
        <div className="rounded-2xl border border-brand-gold/40 bg-white px-6 py-10 text-center">
          <p className="font-serif text-xl text-brand-burgundy">We could not load the catalogue right now</p>
          <p className="mt-1 text-sm text-brand-dark/70">Please check your connection and try again.</p>
          <button onClick={reload} className="btn-primary mt-4">Try again</button>
        </div>
      </div>
    );
  }
  return null;
}
