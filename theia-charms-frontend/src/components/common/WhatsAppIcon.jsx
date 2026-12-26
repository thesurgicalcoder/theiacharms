import { siteImage } from '../../utils/images';

export default function WhatsAppIcon({ className = 'h-5 w-5' }) {
  const src = siteImage('whatsapp') || '/images/whatsapp.png';
  return <img src={src} alt="" className={`${className} object-contain`} aria-hidden="true" />;
}
