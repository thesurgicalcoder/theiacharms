import { safeLink, siteImage } from '../../utils/images';

export const DEFAULT_INSTAGRAM_URL = 'https://www.instagram.com/twinklecollection.bayana';
export const resolveInstagramUrl = (url) => safeLink(url) || DEFAULT_INSTAGRAM_URL;

export default function InstagramIcon({ className = 'h-4 w-4' }) {
  const src = siteImage('instagram') || '/images/instagram.png';
  return <img src={src} alt="" className={`${className} shrink-0 object-contain`} aria-hidden="true" />;
}
