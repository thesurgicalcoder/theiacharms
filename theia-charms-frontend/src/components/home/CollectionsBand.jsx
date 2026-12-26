import { Link } from 'react-router-dom';
import { siteImage } from '../../utils/images';
import Reveal from '../common/Reveal';

const COLS = [['minimal', 'Minimal Collection', '🤍'], ['festive', 'Festive Collection', '🪔'], ['gift', 'Gift Collection', '🎁'], ['daily', 'Daily Wear', '☀️']];
export default function CollectionsBand() {
  return (
    <section className="section mt-14">
      <div className="grid items-center gap-5 overflow-hidden rounded-3xl bg-gradient-to-r from-brand-deepwine via-brand-wine to-brand-burgundy p-4 ring-1 ring-brand-gold sm:p-5 lg:grid-cols-[250px_1fr] lg:p-6">
        <Reveal as="h2" direction="left" className="text-center font-script text-3xl leading-tight text-white sm:text-4xl lg:text-left lg:text-5xl">Explore Our Special Collections</Reveal>
        <div className="grid min-w-0 grid-cols-2 gap-3 lg:grid-cols-4">
          {COLS.map(([k, t, e], i) => {
            const img = siteImage(`col-${k}`);
            return (
              <Reveal key={k} delay={i * 60} className="min-w-0"><Link to={`/catalogue?collection=${k}`} className="group block overflow-hidden rounded-xl bg-white shadow">
                <div className="aspect-[3/2] overflow-hidden bg-brand-blush">
                  {img ? <img src={img} alt="" loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" /> : <div className="flex h-full items-center justify-center text-4xl">{e}</div>}
                </div>
                <p className="truncate px-2.5 py-2 text-xs text-brand-burgundy sm:px-3 sm:text-sm">{t} →</p>
              </Link></Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
