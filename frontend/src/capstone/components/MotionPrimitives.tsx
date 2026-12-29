import { ReactNode, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';

export const STUDIO_EASE = [0.16, 1, 0.3, 1] as const;

export const STUDIO_SPRING = {
  type: 'spring' as const,
  stiffness: 340,
  damping: 30,
  mass: 0.85,
};

export const VIEW_TRANSITION = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -8 },
  transition: { duration: 0.24, ease: STUDIO_EASE },
};

/**
 * Scroll-triggered entrance wrapper using GPU-composited transform + opacity.
 */
export function Reveal({
  children,
  delay = 0,
  y = 20,
  className = '',
}: {
  children: ReactNode;
  delay?: number;
  y?: number;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.14 }}
      transition={{ duration: 0.55, delay, ease: STUDIO_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Smooth animated horizontal progress bar.
 */
export function AnimatedProgressBar({
  value,
  tone = 'amber',
  heightClass = 'h-1.5',
}: {
  value: number;
  tone?: 'amber' | 'green' | 'ink';
  heightClass?: string;
}) {
  const clamped = Math.max(0, Math.min(100, value));
  const color =
    clamped >= 100 || tone === 'green'
      ? 'bg-[#15803D]'
      : tone === 'ink'
      ? 'bg-[#141413]'
      : 'bg-[#F2B705]';

  return (
    <div className={`${heightClass} w-full bg-[#ECEBE5] rounded-full overflow-hidden`}>
      <motion.div
        initial={{ scaleX: 0 }}
        animate={{ scaleX: clamped / 100 }}
        transition={{ duration: 0.65, ease: STUDIO_EASE }}
        style={{ transformOrigin: 'left center' }}
        className={`h-full w-full ${color} rounded-full`}
      />
    </div>
  );
}

/**
 * Subtle floating light-mode engineering particle field & animated connection lines.
 * Pure compositor transforms and SVG stroke-dashoffset for crisp 60fps ambience.
 */
export function AmbientSignalBackdrop({
  variant = 'hero',
}: {
  variant?: 'hero' | 'warehouse' | 'agriculture' | 'factory';
}) {
  const lineColor =
    variant === 'agriculture'
      ? 'rgba(21, 128, 61, 0.2)'
      : variant === 'warehouse'
      ? 'rgba(20, 20, 19, 0.11)'
      : variant === 'factory'
      ? 'rgba(180, 134, 0, 0.22)'
      : 'rgba(20, 20, 19, 0.1)';

  const particles =
    variant === 'agriculture'
      ? [
          { cx: '14%', cy: '22%', r: 3, d: 0 },
          { cx: '78%', cy: '18%', r: 2.5, d: 1.1 },
          { cx: '88%', cy: '66%', r: 3.5, d: 0.5 },
          { cx: '26%', cy: '78%', r: 2.5, d: 1.6 },
        ]
      : [
          { cx: '12%', cy: '26%', r: 3, d: 0 },
          { cx: '34%', cy: '14%', r: 2, d: 0.9 },
          { cx: '66%', cy: '20%', r: 2.5, d: 0.4 },
          { cx: '86%', cy: '32%', r: 3, d: 1.4 },
          { cx: '76%', cy: '76%', r: 2.5, d: 0.7 },
          { cx: '22%', cy: '72%', r: 2, d: 1.9 },
        ];

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {/* Subtle architectural radial glow */}
      <div
        className="absolute -top-24 -right-24 w-[520px] h-[520px] rounded-full opacity-60"
        style={{
          background:
            variant === 'agriculture'
              ? 'radial-gradient(circle, rgba(21,128,61,0.08) 0%, rgba(255,255,255,0) 70%)'
              : 'radial-gradient(circle, rgba(242,183,5,0.11) 0%, rgba(255,255,255,0) 70%)',
        }}
      />
      <div
        className="absolute -bottom-32 -left-24 w-[460px] h-[460px] rounded-full opacity-55"
        style={{
          background:
            'radial-gradient(circle, rgba(20,20,19,0.045) 0%, rgba(255,255,255,0) 70%)',
        }}
      />

      {/* Animated schematic signal lines */}
      <svg className="absolute inset-0 w-full h-full" preserveAspectRatio="none" viewBox="0 0 1200 640">
        <path
          d="M 40 160 C 260 120, 380 280, 620 220 S 960 100, 1160 180"
          fill="none"
          stroke={lineColor}
          strokeWidth="1.2"
          className="animate-signal-flow"
        />
        <path
          d="M 80 480 C 300 420, 480 540, 740 460 S 1020 380, 1180 440"
          fill="none"
          stroke="rgba(242, 183, 5, 0.28)"
          strokeWidth="1.2"
          className="animate-signal-flow"
          style={{ animationDuration: '3.6s' }}
        />
        {particles.map((p, idx) => (
          <motion.circle
            key={idx}
            cx={p.cx}
            cy={p.cy}
            r={p.r}
            fill={idx % 2 === 0 ? '#F2B705' : '#141413'}
            initial={{ opacity: 0.25 }}
            animate={{
              opacity: [0.22, 0.65, 0.22],
              y: [0, -8, 0],
            }}
            transition={{
              duration: 4.5 + idx * 0.6,
              repeat: Infinity,
              delay: p.d,
              ease: 'easeInOut',
            }}
          />
        ))}
      </svg>
    </div>
  );
}

/**
 * Mounts heavy WebGL children only when scrolled into view to keep frame rates silky smooth.
 */
export function ViewportMount({
  children,
  fallback,
  className = '',
}: {
  children: ReactNode;
  fallback: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
        }
      },
      { rootMargin: '160px 0px' }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <div ref={ref} className={className}>
      {visible ? children : fallback}
    </div>
  );
}
