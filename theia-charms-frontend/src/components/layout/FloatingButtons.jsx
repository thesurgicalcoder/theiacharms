import { useEffect, useState } from 'react';
import { useCatalog } from '../../context/CatalogContext';
import { generalEnquiryUrl } from '../../utils/whatsapp';
import WhatsAppIcon from '../common/WhatsAppIcon';

export default function FloatingButtons() {
  const { settings } = useCatalog();
  const [showTop, setShowTop] = useState(false);
  useEffect(() => { const f = () => setShowTop(window.scrollY > 500); window.addEventListener('scroll', f, { passive: true }); return () => window.removeEventListener('scroll', f); }, []);
  return (
    <div className="fixed bottom-5 right-4 z-40 flex flex-col items-center gap-3">
      {showTop && <button onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} aria-label="Back to top" className="btn-fill h-9 w-9 rounded-full bg-brand-burgundy text-white shadow-lg ring-1 ring-brand-gold hover:text-brand-deepwine" style={{ '--btn-fill': '#DFBD7E' }}>↑</button>}
      <div className="relative flex h-12 w-12 items-center justify-center">
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-full bg-[#25D366]/35 animate-waGlow" />
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-full bg-[#25D366]/45 animate-waPulse" />
        <a href={generalEnquiryUrl(settings?.whatsappPhone)} target="_blank" rel="noopener noreferrer" aria-label="Chat on WhatsApp" className="relative z-10 flex h-12 w-12 items-center justify-center overflow-hidden rounded-full shadow-xl transition duration-300 hover:scale-105"><WhatsAppIcon className="h-full w-full scale-[1.22]" /></a>
      </div>
    </div>
  );
}
