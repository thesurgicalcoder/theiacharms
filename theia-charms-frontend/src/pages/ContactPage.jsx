import { useState } from 'react';
import { useCatalog } from '../context/CatalogContext';
import { useUI } from '../context/UIContext';
import { contactEnquiryUrl, generalEnquiryUrl } from '../utils/whatsapp';
import EnquireIcon from '../components/common/EnquireIcon';
import InstagramIcon, { resolveInstagramUrl } from '../components/common/InstagramIcon';

const EMPTY = { name: '', phone: '', address: '' };

export default function ContactPage() {
  const { settings } = useCatalog();
  const { notify } = useUI();
  const [form, setForm] = useState(EMPTY);

  const onChange = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const onSubmit = (e) => {
    e.preventDefault();
    const url = contactEnquiryUrl(form, settings?.whatsappPhone);
    if (!url.startsWith('http')) {
      notify('WhatsApp number is not configured yet.');
      return;
    }
    window.open(url, '_blank', 'noopener,noreferrer');
    notify('Opening WhatsApp with your details…');
    setForm(EMPTY);
  };

  const field = 'mt-1.5 w-full rounded-2xl border border-brand-gold/40 bg-brand-cream/40 px-4 py-2.5 text-sm outline-none transition focus:border-brand-burgundy focus:bg-white';

  return (
    <div className="section max-w-2xl py-12 sm:py-14">
      <div className="text-center">
        <h1 className="text-3xl text-brand-burgundy sm:text-4xl">Contact Us</h1>
        <div className="gold-rule" />
        <p className="mt-6 text-sm text-brand-dark/80 sm:text-base">📍 {settings?.address}</p>
        {settings?.email && <p className="mt-2 text-sm text-brand-dark/80 sm:text-base">✉️ {settings.email}</p>}
      </div>

      <form onSubmit={onSubmit} className="mt-8 space-y-4 rounded-3xl border border-brand-gold/30 bg-white p-5 shadow-sm sm:p-8">
        <h2 className="text-center font-serif text-2xl text-brand-burgundy">Send Your Details</h2>
        <div>
          <label htmlFor="contact-name" className="block text-xs font-medium uppercase tracking-wider text-brand-burgundy">Name</label>
          <input id="contact-name" type="text" required value={form.name} onChange={onChange('name')} placeholder="Enter your full name" className={field} />
        </div>
        <div>
          <label htmlFor="contact-phone" className="block text-xs font-medium uppercase tracking-wider text-brand-burgundy">Phone Number</label>
          <input id="contact-phone" type="tel" inputMode="tel" required pattern="[0-9+\-\s()]{7,20}" value={form.phone} onChange={onChange('phone')} placeholder="Enter your phone number" className={field} />
        </div>
        <div>
          <label htmlFor="contact-address" className="block text-xs font-medium uppercase tracking-wider text-brand-burgundy">Address</label>
          <textarea id="contact-address" rows={3} required value={form.address} onChange={onChange('address')} placeholder="Enter your full address" className={field} />
        </div>
        <button type="submit" className="btn-primary w-full"><EnquireIcon className="h-5 w-5" /> Submit on WhatsApp</button>
      </form>

      <div className="mt-8 flex flex-col items-center gap-4 text-center">
        <a href={generalEnquiryUrl(settings?.whatsappPhone)} target="_blank" rel="noopener noreferrer" className="btn-outline">
          <EnquireIcon className="h-5 w-5" /> Chat on WhatsApp
        </a>
        <a
          href={resolveInstagramUrl(settings?.instagramUrl)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 text-sm font-medium text-brand-burgundy underline-offset-4 hover:underline"
        >
          <InstagramIcon className="h-5 w-5" />
          <span>Follow us on Instagram</span>
        </a>
      </div>
    </div>
  );
}
