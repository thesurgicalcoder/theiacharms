import { siteImage } from '../../utils/images';

export default function EnquireIcon({ className = 'h-5 w-5' }) {
  const src = siteImage('enquire') || '/images/enquire.png';
  return (
    <span className={`inline-flex shrink-0 items-center justify-center rounded-full bg-white p-0.5 ${className}`} aria-hidden="true">
      <img src={src} alt="" className="h-full w-full object-contain" />
    </span>
  );
}
