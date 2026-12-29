import logoUrl from '../../landing/assets/careerpluse-logo.jpg';

interface BrandProps {
  compact?: boolean;
  className?: string;
}

export function CareerPluseBrand({ compact = false, className = '' }: BrandProps) {
  return (
    <div className={`inline-flex items-center gap-2.5 ${className}`}>
      <img
        src={logoUrl}
        alt="CareerPluse"
        className="h-8 w-8 rounded-lg object-cover border border-black/10"
      />
      {!compact && (
        <div className="leading-tight">
          <div className="text-sm font-bold tracking-tight text-[#0d0f12]">CareerPluse</div>
          <div className="text-[10px] font-semibold uppercase tracking-widest text-[#6b7280]">
            Robotics &amp; IoT
          </div>
        </div>
      )}
    </div>
  );
}
