import { useEffect, useState } from 'react';
import { getCachedThumbnail, subscribeThumbnail } from '../three/thumbnails';
import type { ComponentTypeId } from '../types/platform';

interface ComponentThumbnailProps {
  typeId: ComponentTypeId;
  alt: string;
  className?: string;
}

export function ComponentThumbnail({ typeId, alt, className = 'h-10 w-14' }: ComponentThumbnailProps) {
  const [url, setUrl] = useState<string | null>(() => getCachedThumbnail(typeId));

  useEffect(() => {
    setUrl(getCachedThumbnail(typeId));
    return subscribeThumbnail(typeId, (dataUrl) => {
      setUrl(dataUrl);
    });
  }, [typeId]);

  if (!url) {
    return (
      <div
        className={`flex shrink-0 items-center justify-center border border-[#E3E3DC] bg-[#F6F6F4] font-mono text-[8.5px] uppercase text-[#8E8E88] ${className}`}
        aria-label={alt}
      >
        3D
      </div>
    );
  }

  return (
    <img
      src={url}
      alt={alt}
      draggable={false}
      className={`shrink-0 border border-[#E3E3DC] bg-[#F6F6F4] object-contain ${className}`}
    />
  );
}
