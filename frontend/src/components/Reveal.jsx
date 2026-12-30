import { useEffect, useRef, useState } from 'react';

/**
 * Fades its content in the first time it scrolls into view.
 * Content already on screen, and visitors who prefer reduced motion, get no animation.
 */
export default function Reveal({ children }) {
  const ref = useRef(null);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const el = ref.current;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion || el.getBoundingClientRect().top < window.innerHeight) return;

    setHidden(true);
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setHidden(false);
        observer.disconnect();
      },
      { rootMargin: '0px 0px -10% 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className={`reveal ${hidden ? 'reveal-hidden' : ''}`}>
      {children}
    </div>
  );
}
