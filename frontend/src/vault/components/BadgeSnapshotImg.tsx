import { useEffect, useRef, useState } from 'react';
import { snapshotEngine } from '../three/snapshotRenderer';
import type { FinishMode } from '../three/materials';

interface BadgeSnapshotImgProps {
  badgeId: string;
  finish: FinishMode;
  alt: string;
  className?: string;
}

export function BadgeSnapshotImg({
  badgeId,
  finish,
  alt,
  className = '',
}: BadgeSnapshotImgProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const cacheKey = `badge:${badgeId}:${finish}`;
  const [src, setSrc] = useState<string>(() => snapshotEngine.getCached(cacheKey) ?? '');
  const [inView, setInView] = useState<boolean>(() => Boolean(snapshotEngine.getCached(cacheKey)));

  useEffect(() => {
    const cached = snapshotEngine.getCached(cacheKey);
    if (cached) {
      setSrc(cached);
      setInView(true);
      return;
    }
    const node = ref.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { rootMargin: '180px' },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [cacheKey]);

  useEffect(() => {
    if (!inView || src) return;
    let alive = true;
    void snapshotEngine.getBadgeSnapshot(badgeId, finish).then((url) => {
      if (alive && url) setSrc(url);
    });
    return () => {
      alive = false;
    };
  }, [inView, badgeId, finish, src]);

  return (
    <div ref={ref} className={`relative flex items-center justify-center w-full h-full ${className}`}>
      {src ? (
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          className="w-full h-full object-contain select-none pointer-events-none transition-transform duration-200 ease-out"
          draggable={false}
        />
      ) : (
        <div
          className="w-20 h-20 rounded-full border border-[#d6dae2] flex items-center justify-center"
          aria-hidden="true"
        >
          <div className="w-10 h-10 border border-[#cbd0da] rotate-45" />
        </div>
      )}
    </div>
  );
}

interface TrophySnapshotImgProps {
  rank: 1 | 2 | 3;
  alt: string;
  className?: string;
}

export function TrophySnapshotImg({ rank, alt, className = '' }: TrophySnapshotImgProps) {
  const cacheKey = `trophy:${rank}`;
  const [src, setSrc] = useState<string>(() => snapshotEngine.getCached(cacheKey) ?? '');

  useEffect(() => {
    let alive = true;
    const cached = snapshotEngine.getCached(cacheKey);
    if (cached) {
      setSrc(cached);
      return;
    }
    void snapshotEngine.getTrophySnapshot(rank).then((url) => {
      if (alive && url) setSrc(url);
    });
    return () => {
      alive = false;
    };
  }, [rank, cacheKey]);

  return src ? (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      className={`w-full h-full object-contain select-none pointer-events-none ${className}`}
      draggable={false}
    />
  ) : (
    <div className={`w-16 h-16 border border-[#d6dae2] rotate-45 ${className}`} aria-hidden="true" />
  );
}
