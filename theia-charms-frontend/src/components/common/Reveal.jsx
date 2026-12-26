import { useEffect, useRef, useState } from 'react';

// Fades/slides its content in when it scrolls into view (once). Users who prefer reduced motion see everything at once.
const HIDDEN = { up: 'opacity-0 translate-y-4', left: 'opacity-0 -translate-x-5', right: 'opacity-0 translate-x-5', zoom: 'opacity-0 scale-95', fade: 'opacity-0' };
const noMotion = () => typeof window === 'undefined' || !('IntersectionObserver' in window) || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export default function Reveal({ as: Tag = 'div', direction = 'up', delay = 0, className = '', children, ...rest }) {
  const ref = useRef(null);
  const [shown, setShown] = useState(noMotion);
  useEffect(() => {
    if (shown) return undefined;
    const el = ref.current;
    if (!el) return undefined;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setShown(true); io.disconnect(); } }, { threshold: 0.02, rootMargin: '0px 0px -16px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [shown]);
  return (
    <Tag ref={ref} style={{ transitionDelay: shown ? `${delay}ms` : '0ms' }}
      className={`transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${shown ? 'translate-x-0 translate-y-0 scale-100 opacity-100' : HIDDEN[direction] || HIDDEN.up} ${className}`} {...rest}>
      {children}
    </Tag>
  );
}
