'use client';
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

interface RevealProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  distance?: 'none' | 'sm' | 'md';
  threshold?: number;
}

/**
 * One-shot scroll reveal using IntersectionObserver and compositor-only
 * transforms. Includes a safe fallback so content is never stuck hidden.
 */
export function Reveal({
  children,
  className = '',
  delay = 0,
  distance = 'md',
  threshold = 0.12,
}: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(() => prefersReducedMotion());

  useEffect(() => {
    if (visible) return;
    const node = ref.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold, rootMargin: '0px 0px -32px 0px' }
    );

    observer.observe(node);

    // Fallback in case layout jumps quickly or viewport height skips the threshold.
    const fallback = window.setTimeout(() => {
      const rect = node.getBoundingClientRect();
      if (rect.top < window.innerHeight * 1.15) {
        setVisible(true);
        observer.disconnect();
      }
    }, 900 + delay);

    return () => {
      observer.disconnect();
      window.clearTimeout(fallback);
    };
  }, [visible, threshold, delay]);

  const yOffset = distance === 'none' ? '0px' : distance === 'sm' ? '12px' : '20px';
  const style = {
    '--reveal-delay': `${delay}ms`,
    '--reveal-y': yOffset,
  } as CSSProperties;

  return (
    <div
      ref={ref}
      style={style}
      className={`reveal ${visible ? 'is-visible' : ''} ${className}`}
    >
      {children}
    </div>
  );
}

/**
 * Crisp midnight-teal scroll progress hairline pinned to the sticky header edge.
 */
export function ScrollProgressRail() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    let frame = 0;

    const update = () => {
      frame = 0;
      const doc = document.documentElement;
      const scrollable = doc.scrollHeight - window.innerHeight;
      if (scrollable <= 0) {
        setProgress(0);
        return;
      }
      const next = Math.min(1, Math.max(0, window.scrollY / scrollable));
      setProgress(next);
    };

    const onScroll = () => {
      if (!frame) {
        frame = window.requestAnimationFrame(update);
      }
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 bottom-[-1px] h-[1.5px] overflow-hidden"
    >
      <div
        className="h-full w-full origin-left bg-[#2C8B8E] transition-transform duration-75 ease-out"
        style={{ transform: `scaleX(${progress})` }}
      />
    </div>
  );
}

interface ParallaxMediaProps {
  src: string;
  alt: string;
  className?: string;
  imgClassName?: string;
  /** Maximum vertical parallax travel in pixels (default 28). */
  strength?: number;
  settle?: boolean;
}

/**
 * Clamped scroll-linked vertical parallax frame for atmospheric photography.
 * Automatically disables movement under prefers-reduced-motion.
 */
export function ParallaxMedia({
  src,
  alt,
  className = '',
  imgClassName = '',
  strength = 28,
  settle = false,
}: ParallaxMediaProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [offset, setOffset] = useState(0);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    let frame = 0;

    const update = () => {
      frame = 0;
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const viewportH = window.innerHeight || 1;
      // Normalized -1..1 as the container traverses the viewport.
      const center = rect.top + rect.height / 2;
      const ratio = (center - viewportH / 2) / (viewportH / 2 + rect.height / 2);
      const clamped = Math.max(-1, Math.min(1, ratio));
      setOffset(Number((clamped * strength * -1).toFixed(2)));
    };

    const onScroll = () => {
      if (!frame) {
        frame = window.requestAnimationFrame(update);
      }
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [strength]);

  return (
    <div ref={containerRef} className={`relative overflow-hidden ${className}`}>
      <div
        className={`h-[124%] w-full -top-[12%] relative will-change-transform ${
          settle ? 'animate-hero-media' : ''
        }`}
        style={{ transform: `translate3d(0, ${offset}px, 0)` }}
      >
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          className={`h-full w-full object-cover ${imgClassName}`}
        />
      </div>
    </div>
  );
}

/**
 * Tracks normalized scroll progress (0..1) while scrolling past a hero section.
 * Returns 0 when prefers-reduced-motion is enabled.
 */
export function useHeroScrollProgress(
  ref: { current: HTMLElement | null }
): number {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    let frame = 0;

    const update = () => {
      frame = 0;
      const el = ref.current;
      if (!el) return;
      const height = Math.max(320, el.offsetHeight * 0.92);
      const next = Math.min(1, Math.max(0, window.scrollY / height));
      setProgress(Number(next.toFixed(4)));
    };

    const onScroll = () => {
      if (!frame) {
        frame = window.requestAnimationFrame(update);
      }
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [ref]);

  return progress;
}

/**
 * Lightweight scroll-spy hook returning the active section ID for navbar underlines.
 */
export function useActiveSection(sectionIds: string[]): string {
  const [activeId, setActiveId] = useState('');

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;

    const visibleMap = new Map<string, number>();

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            visibleMap.set(entry.target.id, entry.intersectionRatio);
          } else {
            visibleMap.delete(entry.target.id);
          }
        }
        let bestId = '';
        let bestRatio = 0;
        for (const id of sectionIds) {
          const ratio = visibleMap.get(id) ?? 0;
          if (ratio > bestRatio) {
            bestRatio = ratio;
            bestId = id;
          }
        }
        if (bestId) {
          setActiveId(bestId);
        } else if (window.scrollY < 260) {
          setActiveId('');
        }
      },
      {
        rootMargin: '-25% 0px -45% 0px',
        threshold: [0.05, 0.25, 0.5],
      }
    );

    for (const id of sectionIds) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sectionIds.join(',')]);

  return activeId;
}
