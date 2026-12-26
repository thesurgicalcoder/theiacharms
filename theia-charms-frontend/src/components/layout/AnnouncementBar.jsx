import { useCatalog } from '../../context/CatalogContext';
import { generalEnquiryUrl } from '../../utils/whatsapp';
import WhatsAppIcon from '../common/WhatsAppIcon';
import InstagramIcon, { resolveInstagramUrl } from '../common/InstagramIcon';

export default function AnnouncementBar() {
  const { settings } = useCatalog();
  const lead = (settings?.announcement || '')
    .split('|')
    .map((s) => s.trim())
    .filter((s) => s && !/follow us on instagram|enquire on whatsapp/i.test(s))
    .join(' | ');
  const instagramUrl = resolveInstagramUrl(settings?.instagramUrl);

  return (
    <div className="bg-brand-burgundy px-4 py-2 text-center text-[11px] tracking-wide text-brand-goldlight sm:text-xs">
      <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
        {lead && (
          <>
            <span>{lead}</span>
            <span aria-hidden="true" className="opacity-60">|</span>
          </>
        )}
        <a
          href={instagramUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 underline-offset-2 transition hover:text-white hover:underline"
        >
          <InstagramIcon className="h-4 w-4" />
          <span>Follow Us on Instagram</span>
        </a>
        <span aria-hidden="true" className="opacity-60">|</span>
        <a
          href={generalEnquiryUrl(settings?.whatsappPhone)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 underline-offset-2 transition hover:text-white hover:underline"
        >
          <WhatsAppIcon className="h-4 w-4 shrink-0" />
          <span>Enquire on WhatsApp</span>
        </a>
      </div>
    </div>
  );
}
